# 12 — Authentication & Notification Readiness Audit

## Authentication
- **Current status:** **Not implemented.** Neither Amazon Cognito nor any JWT middleware exists in `backend/pardasutra/api.py` or `frontend/`.
- **Required for production:** Add an Amazon Cognito User Pool + App Client, JWT verification middleware in FastAPI / API Gateway Authorizer, and farm-scoped authorization (`user_id → farm_id`).

## Notifications (Three Distinct Layers)
| Layer | Status | Evidence |
|---|---|---|
| **In-app (Desktop + `/mobile-preview`)** | **Working locally** | Shared `DemoFarmStore` + `/api/notifications` + simulated OS banners |
| **External Email / SMS (AWS SNS)** | **Implemented in `moto` only** | `aws_pipeline.py:150` publishes to `CriticalAlertsTopic`; zero verified subscribers |
| **Native Mobile Push (FCM / APNs)** | **Not implemented** | No native Android/iOS app exists (explicitly labeled `DEMO PREVIEW ONLY`) |
