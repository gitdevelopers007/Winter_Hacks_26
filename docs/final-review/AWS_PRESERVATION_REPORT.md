# AWS Preservation Report — PardaSutra

**Date:** December 20, 2026  
**Guarantee:** Zero AWS components, IaC templates, SDK integrations, or deployment files were removed, disabled, replaced, or downgraded during this cleanup.

## 1. Preserved AWS Components

| Component | File(s) | Status |
|---|---|---|
| **AWS Lambda Handler** (`alert_processor_handler`) | `backend/handlers/lambda_handlers.py`, `infra/template.yaml` | Preserved intact; verified HTTP `200` by `infra/validate_infra.py` |
| **AWS Pipeline (`boto3` / `moto` / `live`)** | `backend/pardasutra/aws_pipeline.py` | Preserved intact; tested via `pytest` |
| **DynamoDB Tables** (`AlertsTable`, `WeatherForecastsTable`) | `infra/template.yaml` | Preserved intact (`PAY_PER_REQUEST`, TTL on `WeatherForecastsTable`) |
| **Amazon S3** (`EvidenceBucket`) | `infra/template.yaml` | Preserved intact (`AES256` SSE) |
| **Amazon SNS** (`CriticalAlertsTopic`) | `infra/template.yaml` | Preserved intact |
| **Amazon SQS** (`EscalationQueue`) | `infra/template.yaml` | Preserved intact (`VisibilityTimeout: 60`) |
| **AWS Step Functions** (`EscalationStateMachine`) | `infra/template.yaml`, `infra/state_machine.asl.json` | Preserved intact (`.waitForTaskToken` escalation) |
| **AWS IoT Core** (`TelemetryIoTRule`) | `infra/template.yaml` | Preserved intact (`SELECT * FROM 'pardasutra/+/+/telemetry'`) |
| **Amazon CloudWatch** (`AlertProcessorErrorAlarm`) | `infra/template.yaml` | Preserved intact |
| **EventBridge Weather Schedule** (`WeatherIngestFunction`) | `infra/template.yaml` | Preserved intact (note known missing `lambda_handler` + IAM policies) |
| **AWS Audit Suites** | `docs/aws-audit/` (17 docs), `docs/live-audit/` (10 docs) | Preserved intact |

## 2. Environment Variable Safety

- Added root [`.env.example`](../../.env.example) with variable names and safe placeholder values only.
- Verified zero hardcoded AWS credentials (`AKIA...`, secret keys, session tokens) exist in `backend/` or `frontend/src/`.
- Confirmed local execution defaults safely to `PARDASUTRA_AWS_MODE=moto`.

## 3. Known Gaps (Honest Disclosure — Not Modified Here)

1. **`WeatherIngestFunction` (`infra/template.yaml:131`):** References `handlers.lambda_handlers.lambda_handler`, which is not yet implemented, and lacks DynamoDB/SNS IAM policies.
2. **Live Amplify Hosting:** Missing SPA rewrite rule (`200 Rewrite` → `/index.html`) causes HTTP `404` on direct deep links.
3. **Hosted Backend (`54-252-42-215.sslip.io`):** Runs an older build lacking `/api/weather/*` and `/api/mobile/overview`, and uses `moto` mode.
4. **Auth & CORS:** Amazon Cognito is not yet implemented; FastAPI CORS uses `*`.
