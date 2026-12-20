# 15 — Step-by-Step AWS Completion Runbook

## Stage 1 — Local Prerequisites & Account Access
1. Install **AWS CLI v2**, **AWS SAM CLI**, and **Docker Desktop** on your machine.
2. Create an IAM user/SSO profile (do **not** use root credentials) and run `aws configure` targeting **`ap-south-1`** (Mumbai).
3. Verify identity: `aws sts get-caller-identity`.

## Stage 2 — Fix IaC Defect Before Deploying (Antigravity / Repo)
1. Add `weather_ingest_handler(event, context)` in `backend/handlers/lambda_handlers.py` and update `infra/template.yaml:131` to match.
2. Add `DynamoDBCrudPolicy`, `SNSPublishMessagePolicy`, and `PARDASUTRA_AWS_MODE: live` to `WeatherIngestFunction`.

## Stage 3 — Deploy Backend Serverless Stack (AWS SAM)
```powershell
cd infra
sam build --use-container
sam deploy --guided --region ap-south-1
```
*Note: Only run `sam deploy` after reviewing the changeset and confirming expected costs (DynamoDB on-demand, Lambda free tier).*

## Stage 4 — Configure S3, DynamoDB & SNS Subscribers
- In **AWS Console → Amazon S3**, verify `EvidenceBucket` has **Block all public access = ON** and add a 30-day lifecycle expiration rule.
- In **AWS Console → Amazon SNS → Topics → CriticalAlertsTopic**, add an **Email** subscription and confirm the opt-in email.

## Stage 5 — Connect Real IoT Hardware (Optional — Can Test via MQTT Test Client First)
- In **AWS Console → AWS IoT Core → Test → MQTT test client**, publish a sample JSON message to `pardasutra/SHED-01/Z2/telemetry` and verify `AlertProcessorFunction` logs in **CloudWatch**.
- Later, register an IoT Thing, download X.509 certificates, and flash your ESP32 / Raspberry Pi 5 gateway.

## Stage 6 — Verify Weather EventBridge Schedule
- In **AWS Console → Amazon EventBridge → Rules**, locate `<stack>-hourly-weather-ingest` (`rate(1 hour)`) and verify invocations appear in `WeatherIngestFunction` CloudWatch Logs and `WeatherForecastsTable`.

## Stage 7 — Deploy FastAPI + Frontend Online
- Containerize FastAPI (`backend/`) and deploy to **AWS App Runner** (or ECS Fargate) with `PARDASUTRA_AWS_MODE=live` and restricted CORS.
- Connect your GitHub repo (`spandanareddib/Winter_Hacks_26`) to **AWS Amplify Hosting** (root `frontend/`, build `npm ci && npm run build`, output `dist`, env var `VITE_API_BASE_URL=https://<your-api-url>`).

## Stage 8 — End-to-End Verification Checklist
- [ ] Public Amplify HTTPS URL loads `/`, `/dashboard`, `/weather`, `/mobile-preview`.
- [ ] MQTT message on `pardasutra/+/+/telemetry` triggers `AlertProcessorFunction` → item written to `AlertsTable` → email received via SNS.
- [ ] EventBridge triggers `WeatherIngestFunction` → item written to `WeatherForecastsTable`.
- [ ] CloudWatch displays clean logs with zero unhandled errors.
