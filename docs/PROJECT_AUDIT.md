# PardaSutra — Repository Audit (`docs/PROJECT_AUDIT.md`)

**Audit Date:** December 19, 2026 (`23:43 IST`)  
**Repository:** `C:\Users\sadab\.gemini\antigravity\scratch\pardasutra` (Git `HEAD`: `dca0154`)

## 1. Existing Assets & Working Components (PRESERVED)
| Path | Purpose | Status |
|---|---|---|
| `backend/pardasutra/models.py` | Pydantic v2 domain models (`ZoneReading`, `GasReading`, `CvAnalysisResult`, `SafetyAlert`, `EscalationSession`) | Working |
| `backend/pardasutra/safety_kernel.py` | **AST-isolated** Aviagen/Cobb independent gas safety (`CO`, `NH₃`, `CO₂`, `RH`, sensor staleness) + deterministic behavior×temp fusion | Working (`0` `cv2` imports verified) |
| `backend/pardasutra/cv_engine.py` | OpenCV 4-zone occupancy heatmap (`COLORMAP_JET`), Farnebäck optical flow, lens occlusion check, and real uploaded-image handler (`analyze_uploaded_image`) | Working |
| `backend/pardasutra/offline_spool.py` | Thread-safe persistent SQLite outbox (`INSERT OR IGNORE`) | Working |
| `backend/pardasutra/aws_pipeline.py` | Real `boto3` integration (`DynamoDB` `ConditionExpression`, `S3` evidence PNGs, `SNS` publish, `SQS` + `Step Functions .waitForTaskToken`) running locally via `moto` | Working (`mode=moto` / `live`) |
| `backend/handlers/lambda_handlers.py` | Valid `(event, context)` AWS Lambda adapter (`alert_processor_handler`) | Verified HTTP 200 |
| `infra/template.yaml` & `infra/state_machine.asl.json` | AWS SAM template + Step Functions ASL | Verified |
| `backend/tests/test_pardasutra.py` | 9 pytest tests incl. AST check + 250 Hypothesis fuzz examples | **9/9 passing** |

## 2. Gaps Addressed by This Master Build
1. **Single-page UI -> Full Multi-Page AgriTech SaaS:** Upgrading from a dark single-screen developer console to a **premium light-theme forest-green/warm-neutral** 10-route SaaS platform (`/`, `/dashboard`, `/monitoring`, `/environment`, `/zones`, `/analytics`, `/alerts`, `/devices`, `/reports`, `/settings`).
2. **REST API Expansion:** Adding `/api/farms`, `/api/sheds`, `/api/zones`, `/api/devices`, `/api/telemetry`, `/api/behaviour`, `/api/alerts`, `/api/alerts/{id}/acknowledge`, `/api/alerts/{id}/resolve`, `/api/alerts/{id}/notes`, `/api/incidents`, `/api/reports/summary`, and `/api/reports/export.csv` while preserving all existing `/api/evaluate`, `/api/upload/frame`, `/api/spool/replay`, `/api/escalation/*`, and `/api/aws/stats` routes.
3. **Deterministic Multi-Shed Demo Model:** Adding **`PardaSutra Demonstration Farm`** (`Shed 01`, `Shed 02`, Zones `A`, `B`, `C`, `D`) clearly labeled **`DEMO DATA — NOT LIVE HARDWARE`**, keeping simulation separate from production telemetry.
4. **Extended AWS SAM Documentation & IoT/Cognito Readiness:** Preserving existing Lambda/DynamoDB/S3/SNS/SQS/Step Functions resources and extending `infra/template.yaml` cleanly with CloudWatch alarms, Cognito/IoT Core configuration templates, and honest status reporting (`AWS_INTEGRATION_STATUS.md`).

## 3. Non-Negotiable Preservation Rules
- Zero deletion or replacement of existing AWS pipelines (`aws_pipeline.py`, `lambda_handlers.py`, `infra/template.yaml`, `state_machine.asl.json`).
- Zero `cv2` imports inside `safety_kernel.py`.
- Zero AWS credentials or secrets in frontend code or Git.
