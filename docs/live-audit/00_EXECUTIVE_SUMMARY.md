# 00 — Executive Summary: Live PardaSutra AWS Audit

**Live URL:** `https://pardasutra.amplify.app/`  
**Audit Date:** December 20, 2026 (strictly read-only; zero deployments or mutations performed)

## Direct Answers to the 8 Core Questions

1. **Is PardaSutra hosted on AWS Amplify?** **YES.** `GET https://pardasutra.amplify.app/` returns HTTP `200` with headers `server: CloudFront` and `x-amplify-cache: Miss`, serving the latest 14-section React/Vite SPA. **However, direct deep links (`/dashboard`, `/monitoring`, `/weather`, `/mobile-preview`, `/alerts`, `/settings`) return HTTP `404` because Amplify SPA rewrite rules are missing.**
2. **Is the website connected to a real AWS backend?** **YES to a hosted backend (`https://54-252-42-215.sslip.io`), NO to live AWS data services.** Live `/settings` explicitly reports **`AWS execution mode: moto`** and **`Data source: Demo data`**.
3. **Which AWS services are verified?** **AWS Amplify Hosting (CloudFront)** is verified live serving the frontend; the hosted FastAPI server (`54-252-42-215.sslip.io`) runs **`moto` in-memory AWS** for DynamoDB/S3/SNS/SQS/Step Functions. No AWS CLI/credentials exist on this workstation to verify AWS account resources directly.
4. **Which services are only in local code / IaC?** `AlertProcessorFunction` (Lambda), `WeatherIngestFunction` (EventBridge hourly — **missing `lambda_handler`**), `AlertsTable`, `WeatherForecastsTable`, `EvidenceBucket`, `CriticalAlertsTopic`, `EscalationQueue`, `EscalationStateMachine`, `TelemetryIoTRule` (IoT Core), `AlertProcessorErrorAlarm` (CloudWatch). Cognito is **not implemented**.
5. **Which displayed information is simulated?** All farm telemetry, chick counts, zone temps/RH, CO/NH₃/CO₂ readings, device statuses, alerts, and mobile push banners (`DEMO DATA — NOT LIVE HARDWARE`).
6. **Which data flows are genuinely operational?** `/` 3D WebGL scene; SPA navigation to `/dashboard`, `/monitoring` (live OpenCV 763 KB PNG), `/alerts` (live `moto` counters & notes), `/reports` (live CSV URL), `/settings`. **Broken live:** `/weather` and `/mobile-preview` hang because the hosted backend returns `404` for `/api/weather/*` and `/api/mobile/overview`.
7. **Biggest integration gap:** (a) **Hosted backend (`54-252-42-215.sslip.io`) is running an older build without `/api/weather/*` & `/api/mobile/overview`**, (b) **Amplify lacks SPA rewrite rules (`200 /index.html`)**, and (c) **backend still runs `PARDASUTRA_AWS_MODE=moto` instead of `live` deployed SAM resources**.
8. **Exact next actions:** (1) Add Amplify SPA rewrite rule, (2) redeploy latest backend code onto `54-252-42-215.sslip.io` so `/weather` and `/mobile-preview` stop returning `404`, (3) fix `WeatherIngestFunction` missing handler + IAM policies in `infra/template.yaml`, and (4) run `sam deploy` in `ap-south-1` and switch backend to `PARDASUTRA_AWS_MODE=live`.
