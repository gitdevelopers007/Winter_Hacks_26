# 08 — Backend & API Deployment

## Current State
- `backend/pardasutra/api.py` is a **FastAPI** server (not yet containerized or deployed online).
- `backend/handlers/lambda_handlers.py` defines `alert_processor_handler` for AWS Lambda (`infra/template.yaml:18`).
- **Defect found:** `WeatherIngestFunction` in `infra/template.yaml:131` points to `handlers.lambda_handlers.lambda_handler`, which **does not exist yet**.

## Endpoint Inventory
| Endpoint Group | Local FastAPI | Cloud SAM / API GW | Auth |
|---|---|---|---|
| `/api/farms`, `/api/sheds`, `/api/zones`, `/api/devices`, `/api/telemetry`, `/api/behaviour` | Implemented (`DemoFarmStore`) | Not wired | None |
| `/api/alerts`, `/api/alerts/{id}/acknowledge|resolve|notes`, `/api/incidents` | Implemented | Partial (`/api/lambda/alerts` POST only) | None |
| `/api/evaluate`, `/api/upload/frame`, `/api/spool/replay`, `/api/escalation/*`, `/api/aws/stats` | Implemented (`OpenCV` + `moto`) | Not wired | None |
| `/api/weather/*`, `/api/farms/{id}/weather-settings`, `/api/notifications`, `/api/mobile/overview` | Implemented (`Open-Meteo` + cache) | Not wired | None |
| `/api/reports/summary`, `/api/reports/export.csv` | Implemented | Not wired | None |

## Practical Recommendation
Keep OpenCV (`cv_engine.py`) and FastAPI on a small container service (**AWS App Runner / ECS Fargate / EC2**), while deploying **event-driven alert processing, IoT ingestion, and scheduled weather ingest** as lightweight **AWS Lambda** functions via `infra/template.yaml`.
