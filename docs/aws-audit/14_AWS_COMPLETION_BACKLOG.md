# 14 — AWS Completion Backlog

- **Category A — Already Working Locally:** `boto3` DynamoDB/S3/SNS/SQS/Step Functions via `moto`, AST-isolated gas safety kernel, OpenCV 4-zone density & photo upload, SQLite offline spool, Open-Meteo live fetch + cache, 12-route React UI, interactive 3D farm, simulated mobile companion.
- **Category B — Local Code Complete, Cloud Deployment Required:** `AlertProcessorFunction`, `AlertsTable`, `EvidenceBucket`, `CriticalAlertsTopic`, `EscalationQueue`, `EscalationStateMachine`, `TelemetryIoTRule`, `AlertProcessorErrorAlarm`.
- **Category C — Cloud Resource Exists, Integration Incomplete:** None verified (AWS CLI unavailable locally).
- **Category D — Partially Implemented:** `WeatherIngestFunction` (missing `handlers.lambda_handlers.lambda_handler` + IAM policies + `PARDASUTRA_AWS_MODE: live`), `WeatherForecastsTable` (not yet written to by `weather.py`).
- **Category E — Not Implemented:** Amazon Cognito auth, CORS lockdown for prod domain, FastAPI container hosting (`Dockerfile` / App Runner), real IoT MQTT publisher client, verified SNS email/SMS subscribers.
- **Category F — Blocked (Needs External Access / Hardware):** Live AWS account verification & `sam deploy` (no AWS CLI/SAM/Docker/credentials on this workstation), IMD official cold-wave advisories (`api.imd.gov.in` credentials), physical ESP32/Pi + calibrated sensors.
