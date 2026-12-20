# 06 — Localhost vs. Online Website (Beginner-Friendly Guide)

## Why working on `http://127.0.0.1:8770` ≠ working online on AWS
Right now, **everything** runs on your own laptop:
- **Frontend:** Built static files (`frontend/dist`) served by your local Python server.
- **Backend API:** FastAPI (`uvicorn`) listening only on `127.0.0.1` (nobody on the internet can reach it).
- **AWS Services:** Simulated in RAM inside Python using **`moto`**. When you restart the server, `moto` starts completely empty.
- **Database:** `DemoFarmStore` (RAM) + `backend/data/offline_spool.db` (local SQLite file).

## What happens when PardaSutra goes online
```
Farmer Browser → Hosted Frontend (Amplify / S3+CloudFront / Vercel)
              → HTTPS API URL (VITE_API_BASE_URL → API Gateway / Backend Host)
              → Real AWS Lambda / FastAPI Container
              → Real DynamoDB, S3, SNS, Step Functions, IoT Core, EventBridge
```
When moving online you must: (1) deploy the backend & SAM stack, (2) set `PARDASUTRA_AWS_MODE=live`, (3) point `VITE_API_BASE_URL` to your HTTPS backend URL, (4) lock down CORS to your public domain, (5) configure Cognito auth & SNS subscribers, and (6) keep API keys off the frontend.
