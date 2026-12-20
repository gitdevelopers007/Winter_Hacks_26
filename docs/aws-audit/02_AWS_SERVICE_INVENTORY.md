# 02 — AWS Service Inventory

| Service | Purpose | Source Files | Local / IaC Status | Cloud Status |
|---|---|---|---|---|
| **AWS Lambda** | Alert processing & scheduled weather ingest | `backend/handlers/lambda_handlers.py`, `infra/template.yaml:14,128` | `alert_processor_handler` implemented; `WeatherIngestFunction` handler **missing** | Unverified |
| **Amazon API Gateway** | HTTP trigger `/api/lambda/alerts` | `infra/template.yaml:30-34` | Defined as SAM `Api` event | Unverified |
| **Amazon DynamoDB** | Alerts ledger (`pk`) + Weather cache (`farm_id`, `forecast_ts`, TTL) | `backend/pardasutra/aws_pipeline.py:45,74,128`, `infra/template.yaml:43,108` | `AlertsTable` tested in `moto`; `WeatherForecastsTable` IaC only | Unverified |
| **Amazon S3** | Compressed heatmap evidence PNGs | `backend/pardasutra/aws_pipeline.py:46,81,105`, `infra/template.yaml:54` | Tested in `moto` (`SSE AES256` in IaC) | Unverified |
| **Amazon SNS** | Alert publishing topic | `backend/pardasutra/aws_pipeline.py:47,85,150`, `infra/template.yaml:62` | Tested in `moto` (no real email/SMS subscribers) | Unverified |
| **Amazon SQS** | Escalation queue for `.waitForTaskToken` | `backend/pardasutra/aws_pipeline.py:48,86`, `infra/template.yaml:65` | Tested in `moto` | Unverified |
| **AWS Step Functions** | Supervisor → Farm Owner timeout escalation | `infra/state_machine.asl.json`, `backend/pardasutra/aws_pipeline.py:49,99` | Tested in `moto` | Unverified |
| **AWS IoT Core** | MQTT ingest rule `pardasutra/+/+/telemetry` | `infra/template.yaml:81-89` | IaC definition only (no MQTT client in code) | Unverified |
| **Amazon EventBridge** | Hourly weather schedule `rate(1 hour)` | `infra/template.yaml:140-146` | IaC definition only | Unverified |
| **Amazon CloudWatch** | Lambda error alarm | `infra/template.yaml:92-105` | IaC definition only | Unverified |
| **AWS IAM** | Execution role in `moto` & SAM policies | `backend/pardasutra/aws_pipeline.py:50,87`, `infra/template.yaml:35-41` | Partial (`WeatherIngestFunction` needs policies) | Unverified |
| **Amazon Cognito** | User authentication | Docs only (`SettingsPage.tsx`) | **Not implemented** | Not deployed |
| **Secrets Manager / Amplify / CloudFront / ECS / EC2 / ECR** | Optional prod infra | Docs / roadmap only | **Not implemented** | Not deployed |
