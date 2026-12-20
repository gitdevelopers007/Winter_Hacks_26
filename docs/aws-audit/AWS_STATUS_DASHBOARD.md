# PardaSutra — AWS Status Dashboard (Read This First)

**Audit Date:** December 20, 2026  
**Repository:** `C:\Users\Jayasimha\.gemini\antigravity\scratch\Winter_Hacks_26`  
**Local Workstation:** `aws` CLI: NOT installed, `sam` CLI: NOT installed, `docker` CLI: NOT installed.  
**Cloud Verification (via AWS CloudShell + HTTP checks):** Account `6276****7779`, Region `ap-southeast-2` (Sydney), plus AWS Amplify (`https://pardasutra.amplify.app/`).

> **Honest Bottom Line:**
> - **Frontend Hosting (AWS Amplify)** is **live** (`https://pardasutra.amplify.app/`, `200 OK`, wired to `VITE_API_BASE_URL=https://54-252-42-215.sslip.io`).
> - **FastAPI + OpenCV Backend (Amazon EC2 + Caddy HTTPS)** is **live** (`https://54-252-42-215.sslip.io/api/health`, `200 OK`), currently running in **`aws_mode: "moto"`** (in-memory AWS emulation + local SQLite spool).
> - **SAM Stack (`pardasutra-stack` in `ap-southeast-2`)** was **deployed** (14 initial CloudFormation resources: `AlertProcessorFunction`, `ServerlessRestApi` `mwmbrp44x3`, `AlertsTable`, `EvidenceBucket`, `CriticalAlertsTopic`, `EscalationQueue`, `EscalationStateMachine`, `TelemetryIoTRule`, `AlertProcessorErrorAlarm`), **but** the newly added `WeatherForecastsTable` & `WeatherIngestFunction` in `infra/template.yaml:108-146` have **not** been deployed yet and have a handler mismatch.

## Domain Completion Summary

| Area | Current Status | Where It Runs Today |
|---|---|---|
| Frontend Hosting | **Deployed & Live** (`AWS Amplify`, `VITE_API_BASE_URL` configured) | `https://pardasutra.amplify.app/` |
| Backend Deployment | **Deployed & Live** (`Amazon EC2` `t3.micro` + Caddy HTTPS) + SAM `AlertProcessorFunction` (`Lambda`) | `https://54-252-42-215.sslip.io` (FastAPI) & `ap-southeast-2` Lambda |
| API Integration | Frontend calls `VITE_API_BASE_URL` (`/api/*`) on EC2; SAM `ServerlessRestApi` (`mwmbrp44x3`) deployed separately | Live EC2 FastAPI (Amplify-connected) + SAM API Gateway (unconnected to UI) |
| Database | EC2 uses `DemoFarmStore` + SQLite (`offline_spool.db`) + `moto`; live DynamoDB `AlertsTable` & S3 `EvidenceBucket` exist in `pardasutra-stack` | Local/EC2 RAM & SQLite (`moto`); live DynamoDB/S3 unused by EC2 |
| AWS IoT Core | `TelemetryIoTRule` defined & deployed in `pardasutra-stack` | No physical MQTT edge device or X.509 cert provisioned |
| Camera / CV Processing | OpenCV 4-zone density & optical flow (`cv_engine.py`) | Running on EC2 FastAPI backend (not Lambda) |
| Weather Intelligence | Live Open-Meteo fetch + demo fallback (`backend/pardasutra/weather.py`) | Local/EC2 FastAPI (EventBridge Lambda not deployed yet) |
| Authentication | **Not implemented** (no Cognito user pool or JWT middleware) | Open access |
| Notifications | In-app + simulated mobile preview banners; `CriticalAlertsTopic` (`SNS`) exists in `pardasutra-stack` | In-app / `moto` (no verified SMS/email SNS subscriptions) |
| Security | Zero hardcoded AWS secrets; EC2 uses `allow_origins=["*"]`, SSH/8770 open to `0.0.0.0/0` | Needs production hardening |
| Monitoring | `AlertProcessorErrorAlarm` deployed in `pardasutra-stack`; EC2 logs to `/tmp/pardasutra.log` | CloudWatch on Lambda only; no EC2 CloudWatch agent |

## Critical Findings Found by Audit
1. **Handler mismatch in `infra/template.yaml:131`:** `WeatherIngestFunction` specifies `handlers.lambda_handlers.lambda_handler`, but `backend/handlers/lambda_handlers.py` only defines `alert_processor_handler` (lines 24-58).
2. **Missing IAM policies on `WeatherIngestFunction` (`infra/template.yaml:128-146`):** Needs `DynamoDBCrudPolicy` for `WeatherForecastsTable` & `AlertsTable`, `SNSPublishMessagePolicy`, and `PARDASUTRA_AWS_MODE: live`.
3. **EC2 Backend still runs in `moto` mode (`aws_mode: "moto"`):** The live EC2 FastAPI server (`54.252.42.215`) is not yet pointed at the live `pardasutra-stack` DynamoDB/S3/SNS/SQS/StepFunctions resources in `ap-southeast-2` (and `aws_pipeline.py:29` defaults `region_name` to `ap-south-1`).
4. **EC2 Backend needs `git pull` for latest weather/mobile commits:** Commits `d7504e6`, `ca2ed4f`, `d093bbf` were synced to GitHub after the EC2 instance was launched.
