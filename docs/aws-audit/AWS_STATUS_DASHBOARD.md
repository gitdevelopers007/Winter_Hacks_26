# PardaSutra — AWS Status Dashboard (Read This First)

**Audit Date:** December 20, 2026  
**Repository:** `C:\Users\sadab\.gemini\antigravity\scratch\pardasutra`  
**Environment Checked:** Windows local workstation (`aws`: NOT installed, `sam`: NOT installed, `docker`: NOT installed, `~/.aws/credentials`: NOT_FOUND, `~/.aws/config`: NOT_FOUND).

> **Honest Bottom Line:** PardaSutra has **real `boto3` AWS SDK integration tested locally via `moto`**, plus a **SAM template (`infra/template.yaml`)**, but **ZERO resources have been verified as deployed in a live AWS account from this environment**.

## Domain Completion Summary

| Area | Current Status | Where It Runs Today |
|---|---|---|
| Frontend Hosting | Local Vite build (`frontend/dist`) served by FastAPI | Localhost (`http://127.0.0.1:8770`) |
| Backend Deployment | FastAPI app (`backend/pardasutra/api.py`) | Localhost (`uvicorn`) |
| API Integration | Frontend calls `/api/*` REST endpoints | Local FastAPI |
| Database | In-memory `DemoFarmStore` + SQLite offline spool (`offline_spool.db`); DynamoDB via `moto` | Local RAM / SQLite / `moto` |
| AWS IoT Core | Defined in `infra/template.yaml` (`TelemetryIoTRule`) only | Not deployed / no physical device |
| Camera / CV Processing | OpenCV 4-zone density & optical flow (`cv_engine.py`) | Local Python backend |
| Weather Intelligence | Live Open-Meteo fetch + demo fallback (`weather.py`) | Local Python backend (EventBridge Lambda handler missing!) |
| Authentication | **Not implemented** (no Cognito user pool or JWT middleware) | Open local access |
| Notifications | In-app + simulated mobile banners; SNS via `moto` | Local / `moto` (no real SMS/email) |
| Security | Zero hardcoded AWS secrets; CORS `*` needs tightening for prod | Needs prod hardening |
| Monitoring | `AlertProcessorErrorAlarm` defined in `infra/template.yaml` | Not deployed |

## Critical Findings Found by Audit
1. **Handler mismatch in `infra/template.yaml:131`:** `WeatherIngestFunction` specifies `handlers.lambda_handlers.lambda_handler`, but `backend/handlers/lambda_handlers.py` only defines `alert_processor_handler`.
2. **Missing IAM policies on `WeatherIngestFunction`:** Needs `DynamoDBCrudPolicy` for `WeatherForecastsTable` & `AlertsTable` plus `SNSPublishMessagePolicy` and `PARDASUTRA_AWS_MODE: live`.
3. **No AWS CLI / SAM / Docker / credentials** installed locally — AWS account inspection could not be performed.
