# 04 — AWS Service-by-Service Verification

| Service | Local Code / IaC | Live Account Verified? | Live Site Using Real Service? |
|---|---|---|---|
| **Amplify Hosting** | Remote env `VITE_API_BASE_URL` | **Yes (via HTTP headers)** | **Yes** (serves static SPA; missing SPA rewrite) |
| **EC2 / Host (`54-252-42-215.sslip.io`)** | FastAPI `api.py` | **Reachable via HTTPS** | **Yes** (older build, `PARDASUTRA_AWS_MODE=moto`) |
| **Lambda** | `alert_processor_handler` exists; `WeatherIngestFunction` handler **missing** | Unable to verify | **No** |
| **API Gateway** | SAM `Api` event (`/api/lambda/alerts`) | Unable to verify | **No** |
| **DynamoDB** | `moto` in `aws_pipeline.py`; `AlertsTable` + `WeatherForecastsTable` in IaC | Unable to verify | **No** (`moto` RAM only) |
| **S3** | `moto` in `aws_pipeline.py`; `EvidenceBucket` in IaC | Unable to verify | **No** (`moto` RAM only) |
| **SNS** | `moto` in `aws_pipeline.py`; `CriticalAlertsTopic` in IaC | Unable to verify | **No** (`moto` RAM only) |
| **SQS & Step Functions** | `moto` in `aws_pipeline.py`; ASL + queue in IaC | Unable to verify | **No** (`moto` RAM only) |
| **IoT Core** | `TelemetryIoTRule` in IaC only | Unable to verify | **No** |
| **EventBridge** | Hourly rule in IaC only | Unable to verify | **No** |
| **CloudWatch** | `AlertProcessorErrorAlarm` in IaC only | Unable to verify | **No** |
| **Cognito** | **Not implemented** | Unable to verify | **No** |
