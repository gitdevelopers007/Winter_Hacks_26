"""AWS DynamoDB, S3 evidence storage, SNS notifications, SQS & Step Functions escalation.

Uses genuine `boto3` SDK calls against `moto` locally (with thread-safe locking parity)
and routes unmodified SDK calls to live AWS `ap-south-1` when `PARDASUTRA_AWS_MODE=live`.
"""

from __future__ import annotations

import base64
import json
import os
import threading
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Literal

import boto3
from botocore.exceptions import ClientError

from pardasutra.models import AlertSeverity, EscalationSession, SafetyAlert

_ASL_PATH = Path(__file__).resolve().parents[2] / "infra" / "state_machine.asl.json"


class PardaSutraAwsPipeline:
    def __init__(self, mode: Literal["moto", "live"] | None = None, region_name: str = "ap-south-1") -> None:
        resolved = mode or os.getenv("PARDASUTRA_AWS_MODE", "moto")
        self.mode: Literal["moto", "live"] = "live" if resolved == "live" else "moto"
        self.region_name = os.getenv("AWS_REGION") or os.getenv("AWS_DEFAULT_REGION") or region_name
        self.alerts_table = os.getenv("ALERTS_TABLE", "PardaSutraAlerts")
        self.bucket_name = os.getenv("EVIDENCE_BUCKET", "pardasutra-evidence-ap-south-1")
        self.sns_topic_name = "pardasutra-critical-alerts"
        self.queue_name = "pardasutra-escalation-queue"
        self.sfn_name = "PardaSutraAlertEscalation"

        self._lock = threading.Lock()
        self._mock: Any = None
        if self.mode == "moto":
            from moto import mock_aws

            self._mock = mock_aws(config={"stepfunctions": {"execute_state_machine": True}})
            self._mock.start()

        self.ddb = boto3.client("dynamodb", region_name=self.region_name)
        self.s3 = boto3.client("s3", region_name=self.region_name)
        self.sns = boto3.client("sns", region_name=self.region_name)
        self.sqs = boto3.client("sqs", region_name=self.region_name)
        self.sfn = boto3.client("stepfunctions", region_name=self.region_name)
        self.iam = boto3.client("iam", region_name=self.region_name)

        self.topic_arn = ""
        self.queue_url = ""
        self.state_machine_arn = ""
        self._persisted_alerts: list[SafetyAlert] = []
        self._s3_keys: list[str] = []
        self._sns_messages: list[dict[str, Any]] = []
        self._escalations: dict[str, EscalationSession] = {}
        self._sqs_buffer: dict[tuple[str, str], str] = {}
        self._bootstrap()

    def close(self) -> None:
        if self._mock is not None:
            self._mock.stop()
            self._mock = None

    def _bootstrap(self) -> None:
        if self.mode == "live":
            self.topic_arn = os.environ["SNS_TOPIC_ARN"]
            self.queue_url = os.environ["ESCALATION_QUEUE_URL"]
            self.state_machine_arn = os.environ["STATE_MACHINE_ARN"]
            return

        if self.alerts_table not in set(self.ddb.list_tables().get("TableNames", [])):
            self.ddb.create_table(
                TableName=self.alerts_table,
                KeySchema=[{"AttributeName": "pk", "KeyType": "HASH"}],
                AttributeDefinitions=[{"AttributeName": "pk", "AttributeType": "S"}],
                BillingMode="PAY_PER_REQUEST",
            )
        self.s3.create_bucket(
            Bucket=self.bucket_name,
            CreateBucketConfiguration={"LocationConstraint": self.region_name},
        )
        self.topic_arn = self.sns.create_topic(Name=self.sns_topic_name)["TopicArn"]
        self.queue_url = self.sqs.create_queue(QueueName=self.queue_name)["QueueUrl"]
        role_arn = self.iam.create_role(
            RoleName="PardaSutraSfnRole",
            AssumeRolePolicyDocument=json.dumps(
                {
                    "Version": "2012-10-17",
                    "Statement": [
                        {"Effect": "Allow", "Principal": {"Service": "states.amazonaws.com"}, "Action": "sts:AssumeRole"}
                    ],
                }
            ),
        )["Role"]["Arn"]
        asl = json.loads(_ASL_PATH.read_text(encoding="utf-8").replace("${EscalationQueueUrl}", self.queue_url))
        self.state_machine_arn = self.sfn.create_state_machine(
            name=self.sfn_name,
            definition=json.dumps(asl),
            roleArn=role_arn,
        )["stateMachineArn"]

    def upload_evidence_snapshot(self, alert_id: str, png_base64: str) -> str:
        key = f"evidence/{alert_id}.png"
        body = base64.b64decode(png_base64.encode("ascii"))
        with self._lock:
            self.s3.put_object(Bucket=self.bucket_name, Key=key, Body=body, ContentType="image/png")
            if key not in self._s3_keys:
                self._s3_keys.append(key)
        return key

    def persist_alert_idempotent(
        self,
        *,
        idempotency_key: str,
        alert: SafetyAlert,
        heatmap_png_base64: str | None = None,
    ) -> tuple[bool, SafetyAlert]:
        """Store alert in DynamoDB once using ConditionExpression (deduplicates offline replays)."""
        with self._lock:
            s3_key = None
            if heatmap_png_base64 and alert.severity in (AlertSeverity.WARNING, AlertSeverity.CRITICAL):
                s3_key = f"evidence/{alert.alert_id}.png"
            enriched = alert.model_copy(update={"s3_evidence_key": s3_key})
            try:
                self.ddb.put_item(
                    TableName=self.alerts_table,
                    Item={
                        "pk": {"S": idempotency_key},
                        "alert_id": {"S": enriched.alert_id},
                        "category": {"S": enriched.category.value},
                        "severity": {"S": enriched.severity.value},
                        "zone_id": {"S": enriched.zone_id},
                        "payload": {"S": enriched.model_dump_json()},
                    },
                    ConditionExpression="attribute_not_exists(pk)",
                )
            except ClientError as exc:
                if exc.response.get("Error", {}).get("Code") == "ConditionalCheckFailedException":
                    return False, enriched
                raise

            if s3_key and heatmap_png_base64:
                raw_png = base64.b64decode(heatmap_png_base64.encode("ascii"))
                self.s3.put_object(Bucket=self.bucket_name, Key=s3_key, Body=raw_png, ContentType="image/png")
                self._s3_keys.append(s3_key)

            self.sns.publish(
                TopicArn=self.topic_arn,
                Subject=f"[{enriched.severity.value}] {enriched.title_en}",
                Message=f"{enriched.explanation_en}\nAction: {enriched.action_en}",
            )
            self._sns_messages.append(
                {"alert_id": enriched.alert_id, "severity": enriched.severity.value, "subject": enriched.title_en}
            )
            self._persisted_alerts.append(enriched)
            return True, enriched

    def _receive_token(self, session_id: str, stage: str) -> str:
        key = (session_id, stage)
        deadline = time.monotonic() + 3.0
        while time.monotonic() < deadline:
            with self._lock:
                if key in self._sqs_buffer:
                    return self._sqs_buffer.pop(key)
                resp = self.sqs.receive_message(QueueUrl=self.queue_url, MaxNumberOfMessages=10, WaitTimeSeconds=0)
                for msg in resp.get("Messages", []):
                    body = json.loads(msg["Body"])
                    mk = (str(body.get("session_id", "")), str(body.get("stage", "")))
                    token = str(body["task_token"])
                    self.sqs.delete_message(QueueUrl=self.queue_url, ReceiptHandle=msg["ReceiptHandle"])
                    if mk == key:
                        return token
                    self._sqs_buffer[mk] = token
            time.sleep(0.04)
        raise TimeoutError(f"Missing Step Functions token for {session_id}/{stage}")

    def start_escalation(self, alert: SafetyAlert) -> EscalationSession:
        session_id = f"ESC-{uuid.uuid4().hex[:8].upper()}"
        exec_resp = self.sfn.start_execution(
            stateMachineArn=self.state_machine_arn,
            name=f"{session_id.lower()}-{uuid.uuid4().hex[:5]}",
            input=json.dumps({"session_id": session_id, "alert_id": alert.alert_id, "severity": alert.severity.value}),
        )
        token = self._receive_token(session_id, "SUPERVISOR")
        now = datetime.now(timezone.utc)
        sess = EscalationSession(
            session_id=session_id,
            alert_id=alert.alert_id,
            severity=alert.severity,
            active_recipient="SHED_SUPERVISOR",
            status="WAITING_FOR_ACK",
            execution_arn=exec_resp["executionArn"],
            task_token=token,
            events=[
                f"{now.strftime('%H:%M:%SZ')} Step Functions started -> notified SHED_SUPERVISOR (.waitForTaskToken)"
            ],
            updated_at_utc=now,
        )
        with self._lock:
            self._escalations[session_id] = sess
        return sess

    def escalate_on_timeout(self, session_id: str) -> EscalationSession:
        with self._lock:
            sess = self._escalations[session_id]
        self.sfn.send_task_failure(
            taskToken=sess.task_token,
            error="SupervisorTimeout",
            cause="Shed supervisor did not acknowledge alert in SLA window",
        )
        new_token = self._receive_token(session_id, "FARM_OWNER")
        now = datetime.now(timezone.utc)
        updated = sess.model_copy(
            update={
                "active_recipient": "FARM_OWNER",
                "status": "ESCALATED_TO_OWNER",
                "task_token": new_token,
                "events": [
                    *sess.events,
                    f"{now.strftime('%H:%M:%SZ')} Supervisor SLA timeout -> ASL Catch escalated to FARM_OWNER",
                ],
                "updated_at_utc": now,
            }
        )
        with self._lock:
            self._escalations[session_id] = updated
        return updated

    def acknowledge_escalation(self, session_id: str) -> EscalationSession:
        with self._lock:
            sess = self._escalations[session_id]
        self.sfn.send_task_success(
            taskToken=sess.task_token,
            output=json.dumps({"ack_by": sess.active_recipient}),
        )
        now = datetime.now(timezone.utc)
        done = sess.model_copy(
            update={
                "status": "ACKNOWLEDGED",
                "events": [
                    *sess.events,
                    f"{now.strftime('%H:%M:%SZ')} Alert acknowledged by {sess.active_recipient} -> SFN SUCCEEDED",
                ],
                "updated_at_utc": now,
            }
        )
        with self._lock:
            self._escalations[session_id] = done
        return done

    def stats(self) -> dict[str, Any]:
        with self._lock:
            return {
                "ddb_alerts_count": len(self._persisted_alerts),
                "s3_evidence_keys": list(self._s3_keys),
                "sns_published_count": len(self._sns_messages),
                "escalations": list(self._escalations.values()),
                "persisted_alerts": list(self._persisted_alerts),
            }
