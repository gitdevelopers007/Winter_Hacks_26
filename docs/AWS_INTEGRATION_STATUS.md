# PardaSutra — Honest AWS Integration Status (`docs/AWS_INTEGRATION_STATUS.md`)

**Last Updated:** December 19, 2026 (`23:43 IST`)

| Component | Code / IaC Present | Tested Locally | Live `ap-south-1` Deployed | Notes |
|---|---|---|---|---|
| AWS Lambda (`alert_processor_handler`) | **Yes** (`backend/handlers/lambda_handlers.py`) | **Yes (HTTP 200)** | No (local env lacks AWS CLI/creds) | Valid `(event, context)` contract verified |
| Amazon DynamoDB (`AlertsTable`) | **Yes** (`infra/template.yaml` + `aws_pipeline.py`) | **Yes (`moto`)** | No | `ConditionExpression` + 15-min bucket dedup tested |
| Amazon S3 (`EvidenceBucket`) | **Yes** (`AES256`, `aws_pipeline.py`) | **Yes (`moto`)** | No | Stores annotated OpenCV PNG snapshots |
| Amazon SNS (`CriticalAlertsTopic`) | **Yes** | **Yes (`moto`)** | No | SMS/email delivery requires live subscription |
| Amazon SQS + Step Functions (`.waitForTaskToken`) | **Yes** (`state_machine.asl.json`) | **Yes (`moto`)** | No | Supervisor → Timeout `Catch` → Farm Owner ACK verified |
| AWS IoT Core TopicRule | **Yes** (`infra/template.yaml`) | Schema check only | No | Requires physical MQTT edge device + X.509 cert |
| Amazon CloudWatch Alarm | **Yes** (`infra/template.yaml`) | Schema check only | No | Logs & error alarm configured in SAM |
| Amazon Cognito Auth | Planned / Documented | No | No | Demo app runs openly without blocking hackathon judges |

> **Transparency:** This workstation has no `aws` CLI, `sam` CLI, Docker, or IAM credentials. No cloud deployment is claimed as live.
