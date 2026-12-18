# PardaSutra — AWS Deployment Guide (`docs/AWS_DEPLOYMENT.md`)

## Prerequisites
- AWS CLI v2 configured for `ap-south-1` (Mumbai)
- AWS SAM CLI
- Docker (for `sam build --use-container` Python 3.13 Lambda packaging)

## Step 1 — Build & Deploy Serverless Stack
```bash
cd infra
sam validate --lint
sam build --use-container
sam deploy --guided --region ap-south-1
```

## Step 2 — Configure Runtime Environment Variables
Never put AWS access keys in frontend code or commit `.env` to Git. Use IAM roles or server-side environment variables:
```bash
PARDASUTRA_AWS_MODE=live
ALERTS_TABLE=<AlertsTable stack output>
EVIDENCE_BUCKET=<EvidenceBucket stack output>
SNS_TOPIC_ARN=<CriticalAlertsTopic ARN>
ESCALATION_QUEUE_URL=<EscalationQueue URL>
STATE_MACHINE_ARN=<EscalationStateMachine ARN>
PARDASUTRA_SPOOL_DB=/var/lib/pardasutra/offline_spool.db
```

## Step 3 — Subscribe Notification Endpoints & Device Provisioning
1. Confirm an email/SMS subscription on `CriticalAlertsTopic` in Amazon SNS (note: SMS in India requires TRAI DLT registration for production sender IDs).
2. Register each physical edge gateway as an AWS IoT Core Thing with X.509 certificate and least-privilege publish policy scoped strictly to `pardasutra/{farm_id}/{shed_id}/telemetry`.
3. Enable CloudWatch alarm actions on `AlertProcessorErrorAlarm` to notify operations.
