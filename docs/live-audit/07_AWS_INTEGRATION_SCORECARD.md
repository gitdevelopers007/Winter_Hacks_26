# 07 — AWS Integration Scorecard

| Component | Local Code | AWS Resource | Deployed | Website Connected | E2E Tested | Final Status |
|---|---|---|---|---|---|---|
| **Amplify Hosting** | Remote env | CloudFront/Amplify | **Yes** | **Yes** (`/` 200) | Partial (deep links 404) | **Level 4 — Website integrated** |
| **FastAPI Host (`sslip.io`)** | `api.py` | EC2/IP host | **Yes** | **Yes** (older build) | Partial (`/weather` 404) | **Level 4 — Website integrated** |
| **Lambda** | Partial (`Weather` missing) | IaC only | Unverified | **No** | **No** | **Level 2 — Locally implemented** |
| **API Gateway** | SAM `Api` event | IaC only | Unverified | **No** | **No** | **Level 2 — Locally implemented** |
| **DynamoDB** | `moto` + IaC | IaC only | Unverified | **No** (`moto` RAM) | **No** | **Level 2 — Locally implemented** |
| **S3** | `moto` + IaC | IaC only | Unverified | **No** (`moto` RAM) | **No** | **Level 2 — Locally implemented** |
| **IoT Core** | IaC rule only | IaC only | Unverified | **No** | **No** | **Level 1 — Documented/IaC** |
| **Cognito** | None | None | **No** | **No** | **No** | **Level 0 — Not found** |
| **SNS** | `moto` + IaC | IaC only | Unverified | **No** (`moto` RAM) | **No** | **Level 2 — Locally implemented** |
| **EventBridge** | IaC rule only | IaC only | Unverified | **No** | **No** | **Level 1 — Documented/IaC** |
| **CloudWatch** | IaC alarm only | IaC only | Unverified | **No** | **No** | **Level 1 — Documented/IaC** |
| **Weather integration** | `weather.py` | IaC only | **No** (404 live) | **No** (hangs live) | **No** | **Level 2 — Locally implemented** |
| **Computer vision** | `cv_engine.py` | Hosted FastAPI | **Yes** (on backend) | **Yes** (`/monitoring` PNG) | **Yes** (demo feed) | **Level 4 — Website integrated** |
