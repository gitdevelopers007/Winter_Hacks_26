# AWS Implementation Evidence — PardaSutra

**Date:** December 20, 2026  
**Region:** `ap-south-1`  
**Honesty Rule:** Credit is given only for what is backed by direct code or live HTTP verification.

## 1. Service-by-Service Evidence Matrix

| AWS Service | Status Category | Evidence | What It Actually Does |
|---|---|---|---|
| **AWS Amplify Hosting (CloudFront)** | **Deployed & Live** | `GET https://pardasutra.amplify.app/` and deep links (`/dashboard`, `/monitoring`, `/weather`, `/mobile-preview`, `/alerts`, `/settings`) all return HTTP `200` | Hosts the static React/Vite SPA with working SPA rewrite routing. |
| **Amazon DynamoDB** (`AlertsTable`) | **Implemented (`boto3`) + Live-Mode Backend** | `backend/pardasutra/aws_pipeline.py:128-143`, `infra/template.yaml:43-52`; live `/api/health` reports `aws_mode: "live"`, `/api/aws/stats` returns `{"ddb_alerts_count":0,...}` | Idempotent alert persistence via `ConditionExpression="attribute_not_exists(pk)"`. Runs against `moto` locally. |
| **Amazon S3** (`EvidenceBucket`) | **Implemented (`boto3`) + Live-Mode Backend** | `backend/pardasutra/aws_pipeline.py:105-112,145-148`, `infra/template.yaml:54-61` | Stores annotated OpenCV PNG heatmap snapshots (`evidence/{alert_id}.png`) with `AES256` SSE configured in SAM. |
| **Amazon SNS** (`CriticalAlertsTopic`) | **Implemented (`boto3`) + Live-Mode Backend** | `backend/pardasutra/aws_pipeline.py:150-157`, `infra/template.yaml:62-63` | Publishes `[SEVERITY] title` alerts with explanation and recommended action. |
| **Amazon SQS** (`EscalationQueue`) | **Implemented (`boto3`) + Live-Mode Backend** | `backend/pardasutra/aws_pipeline.py:161-178`, `infra/template.yaml:65-68` | Buffers Step Functions `.waitForTaskToken` escalation messages (`VisibilityTimeout: 60`). |
| **AWS Step Functions** (`EscalationStateMachine`) | **Implemented (`boto3` + ASL)** | `infra/state_machine.asl.json`, `backend/pardasutra/aws_pipeline.py:180+`, `infra/template.yaml:70-78` | Supervisor → Farm Owner escalation workflow using `.waitForTaskToken`. Tested locally via `moto` and `pytest`. |
| **AWS Lambda** (`AlertProcessorFunction`) | **Implemented + SAM IaC (Not Invoked Directly by SPA)** | `backend/handlers/lambda_handlers.py:24-58`, `infra/template.yaml:14-41`; verified HTTP `200` by `infra/validate_infra.py` | Evaluates gas/zone telemetry independently of camera state and optionally persists alerts. |
| **AWS IoT Core** (`TelemetryIoTRule`) | **IaC Defined Only (No Live Hardware)** | `infra/template.yaml:81-89` (`SELECT * FROM 'pardasutra/+/+/telemetry'`) | Routes MQTT shed telemetry into `AlertProcessorFunction`. No physical ESP32/Pi 5 device connected. |
| **Amazon CloudWatch** (`AlertProcessorErrorAlarm`) | **IaC Defined Only** | `infra/template.yaml:92-105` | Alarm on `AWS/Lambda` `Errors >= 1` over `300s`. |
| **EventBridge + DynamoDB** (`WeatherIngestFunction` / `WeatherForecastsTable`) | **IaC Defined — Incomplete Handler** | `infra/template.yaml:108-146` | **Defect:** Line `131` points to `handlers.lambda_handlers.lambda_handler` (does not exist in `backend/handlers/lambda_handlers.py`) and lacks DynamoDB/SNS IAM policies. Live weather currently runs inside FastAPI `weather.py`. |
| **Amazon Cognito** | **Not Implemented (Planned)** | No Cognito config in `infra/template.yaml` or `frontend/src/` | Public hackathon demo has no user login flow yet. |

## 2. Workstation Verification Boundary
- No `aws`, `sam`, or `docker` CLI credentials are configured on this local workstation, so AWS account IAM/table/bucket state cannot be directly inspected from here.
- Local execution uses `PARDASUTRA_AWS_MODE=moto` (real `boto3` SDK calls against `moto` in-memory emulation).
- The hosted FastAPI endpoint (`https://54-252-42-215.sslip.io/api/health`) explicitly reports `"aws_mode": "live"` and `"data_source": "DEMO_DATA"`.
