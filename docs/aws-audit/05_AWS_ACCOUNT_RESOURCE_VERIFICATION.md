# 05 — AWS Account Resource Verification

**Status:** **Partially verified via AWS CloudShell (`Account: 6276****7779`, Region: `ap-southeast-2`) and live HTTPS checks. Local workstation has no AWS CLI/credentials.**

## Local Workstation Evidence
- `aws --version`: `NOT INSTALLED`
- `sam --version`: `NOT INSTALLED`
- `docker --version`: `NOT INSTALLED`
- `%USERPROFILE%\.aws\credentials`: `NOT_FOUND`
- `%USERPROFILE%\.aws\config`: `NOT_FOUND`

## Verified Live AWS Resources (CloudShell + Live HTTP Checks)

| Resource / Service | Identifier (Redacted) | Region | Verification Evidence |
|---|---|---|---|
| **AWS Amplify** | `pardasutra` (`https://pardasutra.amplify.app/`) | Amplify Hosting | `200 OK`; bundle `index-CCerusED.js` verified to contain `54-252-42-215.sslip.io` |
| **Amazon EC2** | `i-0d67defcb3b9248c6` (`t3.micro`, `54.252.42.215`) | `ap-southeast-2` | Running FastAPI (`uvicorn` on `:8770`) + Caddy HTTPS (`https://54-252-42-215.sslip.io/api/health` -> `200 OK`, `aws_mode: "moto"`) |
| **EC2 Security Group** | `pardasutra-api-sg` (`sg-03474cdccfedf07ce`) | `ap-southeast-2` | Verified via `aws ec2 describe-security-groups` (ports `22`, `80`, `443`, `8770` open to `0.0.0.0/0`) |
| **CloudFormation Stack** | `pardasutra-stack` (`6276****7779`) | `ap-southeast-2` | `sam deploy` completed (`Successfully created/updated stack - pardasutra-stack in ap-southeast-2`) |
| **API Gateway** | `ServerlessRestApi` (`mwmbrp44x3`) | `ap-southeast-2` | `https://mwmbrp44x3.execute-api.ap-southeast-2.amazonaws.com/Prod/api/lambda/alerts` |
| **AWS Lambda** | `AlertProcessorFunction` | `ap-southeast-2` | Created in `pardasutra-stack` changeset |
| **Amazon DynamoDB** | `AlertsTable` | `ap-southeast-2` | `CREATE_COMPLETE` in `pardasutra-stack` |
| **Amazon S3** | `EvidenceBucket` + SAM managed bucket | `ap-southeast-2` | `CREATE_COMPLETE` in `pardasutra-stack` |
| **Amazon SNS** | `CriticalAlertsTopic` | `ap-southeast-2` | `CREATE_COMPLETE` in `pardasutra-stack` |
| **Amazon SQS** | `EscalationQueue` | `ap-southeast-2` | Created in `pardasutra-stack` changeset |
| **AWS Step Functions** | `EscalationStateMachine` | `ap-southeast-2` | Created in `pardasutra-stack` changeset |
| **AWS IoT Core** | `TelemetryIoTRule` | `ap-southeast-2` | Created in `pardasutra-stack` changeset (no physical device connected) |
| **Amazon CloudWatch** | `AlertProcessorErrorAlarm` | `ap-southeast-2` | Created in `pardasutra-stack` changeset |

## Defined Locally, Not Yet Deployed in `ap-southeast-2`
- `WeatherForecastsTable` (`infra/template.yaml:108-125`) — added in commit `d7504e6` after `pardasutra-stack` was deployed.
- `WeatherIngestFunction` + `HourlyWeatherSchedule` (`infra/template.yaml:128-146`) — not deployed; also blocked by handler mismatch (`handlers.lambda_handlers.lambda_handler` does not exist in `backend/handlers/lambda_handlers.py`).
- **Amazon Cognito** — not defined in `infra/template.yaml` and not deployed.
