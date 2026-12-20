# 01 — Local Project Audit

## Stack Summary
- **Frontend:** React 19, TypeScript, Vite 6, `react-router-dom`, `recharts`, `lucide-react`, `motion`, `gsap`, `three` (`frontend/package.json`).
- **Backend:** Python 3.13, FastAPI, Uvicorn, Pydantic, OpenCV (`cv2`), NumPy, `boto3`, `moto`, `hypothesis`, `pytest` (`backend/pyproject.toml`, `backend/requirements.txt`).
- **Local Persistence:** `OfflineEventSpool` (SQLite at `backend/data/offline_spool.db`) + in-memory `DemoFarmStore` (`backend/pardasutra/store.py`).
- **IaC:** AWS SAM template at `infra/template.yaml` + Step Functions ASL at `infra/state_machine.asl.json` + validation script `infra/validate_infra.py`.
- **CI/CD / Docker:** No `Dockerfile`, `docker-compose.yml`, `samconfig.toml`, `cdk.json`, Terraform `.tf`, or `.github/workflows/` present.

## Environment Variables Referenced (Names Only — No Secret Values)
- `PARDASUTRA_AWS_MODE` (`moto` default, `live` for AWS)
- `PARDASUTRA_SPOOL_DB` (optional SQLite path override)
- `ALERTS_TABLE`, `EVIDENCE_BUCKET`, `SNS_TOPIC_ARN`, `ESCALATION_QUEUE_URL`, `STATE_MACHINE_ARN`, `WEATHER_TABLE`, `ALERTS_TOPIC_ARN`
- `VITE_API_BASE_URL` (supported in remote deployment commit `6d0d19b`)
