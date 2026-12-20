# 03 — Local vs. AWS Implementation Matrix

| Service | Local code | Local config | IaC definition | AWS deployed | E2E tested | Final status |
|---|---|---|---|---|---|---|
| **AWS Lambda** (`AlertProcessor`) | `alert_processor_handler` exists | `PARDASUTRA_AWS_MODE` | `infra/template.yaml:14` | Unverified | Local handler tested | Status 6 — Ready to deploy |
| **AWS Lambda** (`WeatherIngest`) | **Missing `lambda_handler`** | Missing `PARDASUTRA_AWS_MODE` | `infra/template.yaml:128` | Unverified | Not tested | Status 6 (defect: missing handler & policies) |
| **API Gateway** | SAM `Api` event | None | `infra/template.yaml:30` | Unverified | Not tested | Status 6 — Infrastructure defined |
| **DynamoDB** (`AlertsTable`) | Real `boto3` `put_item` + `ConditionExpression` | `ALERTS_TABLE` | `infra/template.yaml:43` | Unverified | Tested via `moto` | Status 5 & 6 |
| **DynamoDB** (`WeatherForecastsTable`) | **Not wired in `weather.py`** | `WEATHER_TABLE` (IaC) | `infra/template.yaml:108` | Unverified | Not tested | Status 6 — Infrastructure defined |
| **Amazon S3** | Real `boto3` `put_object` | `EVIDENCE_BUCKET` | `infra/template.yaml:54` | Unverified | Tested via `moto` | Status 5 & 6 |
| **Amazon SNS** | Real `boto3` `publish` | `SNS_TOPIC_ARN` | `infra/template.yaml:62` | Unverified | Tested via `moto` | Status 5 & 6 |
| **Amazon SQS** | Real `boto3` queue | `ESCALATION_QUEUE_URL` | `infra/template.yaml:65` | Unverified | Tested via `moto` | Status 5 & 6 |
| **Step Functions** | Real `boto3` state machine | `STATE_MACHINE_ARN` | `infra/template.yaml:70` | Unverified | Tested via `moto` | Status 5 & 6 |
| **AWS IoT Core** | No MQTT client code | None | `infra/template.yaml:81` | Unverified | Not tested | Status 6 — Infrastructure defined |
| **EventBridge** | None | None | `infra/template.yaml:140` | Unverified | Not tested | Status 6 — Infrastructure defined |
| **CloudWatch** | None | None | `infra/template.yaml:92` | Unverified | Not tested | Status 6 — Infrastructure defined |
| **Amazon Cognito** | None | None | None | Unverified | Not tested | Status 1 — Documentation only |

*Note: All UI farm telemetry (`DemoFarmStore`) and simulated mobile push banners are explicitly labeled `DEMO DATA` / `DEMO PREVIEW ONLY`.*
