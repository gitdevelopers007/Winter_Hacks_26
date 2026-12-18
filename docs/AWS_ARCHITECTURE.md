# PardaSutra — AWS Cloud & IoT Architecture (`docs/AWS_ARCHITECTURE.md`)

> **Preservation Guarantee:** All existing AWS components (`aws_pipeline.py`, `handlers/lambda_handlers.py`, `infra/template.yaml`, `infra/state_machine.asl.json`) are **preserved and extended** — nothing is removed, downgraded, or replaced.

## AWS Services Used & Load-Bearing Roles
| AWS Service | Role in PardaSutra | Local Verification vs Live Cloud |
|---|---|---|
| **AWS IoT Core** | MQTT ingest for shed edge gateways (`pardasutra/+/+/telemetry`) routing to `AlertProcessorFunction` | Defined in `infra/template.yaml` (IoT TopicRule); requires live AWS account & X.509 device certs |
| **AWS Lambda** | `handlers.lambda_handlers.alert_processor_handler(event, context)` validates gas/env readings independently of cameras & writes alerts | **Verified HTTP 200** locally via `infra/validate_infra.py` |
| **Amazon API Gateway** | REST interface (`POST /api/lambda/alerts`) routing authenticated web/edge requests | Defined in `infra/template.yaml` |
| **Amazon DynamoDB** | `AlertsTable` with `ConditionExpression="attribute_not_exists(pk)"` and 15-min time-bucketed deduplication | **Executed via `moto`** in pytest & FastAPI runtime |
| **Amazon S3** | `EvidenceBucket` (AES-256 encrypted) storing annotated OpenCV PNG heatmap snapshots | **Executed via `moto`** (`put_object`) |
| **Amazon SNS** | `CriticalAlertsTopic` fan-out for critical `CO`/`NH₃`/`CO₂` and clustering precursor alerts | **Executed via `moto`** (`sns.publish`) |
| **Amazon SQS + AWS Step Functions** | Durable `.waitForTaskToken` escalation: `NotifyShedSupervisor` → `Catch SupervisorTimeout` → `EscalateFarmOwner` | **Executed via `moto`** (`execute_state_machine=True`) |
| **Amazon CloudWatch** | Lambda error/invocation logs & alarm (`AlertProcessorErrorAlarm`) | Defined in `infra/template.yaml` |
| **Amazon Cognito** *(Cloud Template Optional)* | User authentication for live farm deployments (`PardaSutraUserPool`) | Documented in `AWS_DEPLOYMENT.md` & `AWS_INTEGRATION_STATUS.md` |

## Edge-to-Cloud Event Flow
1. Shed gateway collects **zone Temp/RH (`SHT31`)**, **gas (`ZE07-CO`, `ZE03-NH3`, `SCD41`)**, and **OpenCV 4-zone metrics**.
2. Edge runs `safety_kernel.py` locally first (so gas alarms never wait for the internet!).
3. During connectivity outages, `offline_spool.py` buffers events durably in SQLite on disk with 15-min idempotency keys.
4. On reconnect, events publish to **AWS IoT Core / API Gateway** → **Lambda** → **DynamoDB** (conditional dedup) + **S3** (evidence PNG) + **SNS** + **Step Functions** escalation.
