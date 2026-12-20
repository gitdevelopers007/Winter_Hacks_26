# 08 — AWS Completion Roadmap (Prioritized)

1. **Immediate (5 min — AWS Amplify Console):** Add SPA rewrite rule (`</^[^.]+$|\.(?!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json)$)([^.]+$)/>` → `/index.html`, `200 Rewrite`) so refreshing `/dashboard`, `/weather`, `/mobile-preview`, etc. never returns `404`.
2. **Immediate (10 min — Hosted Backend `54.252.42.215`):** Pull latest `Winter_Hacks_26` (`main`) and restart FastAPI so `/api/weather/*` and `/api/mobile/overview` stop returning `404`.
3. **Code Fix (Antigravity):** Add `weather_ingest_handler` + IAM policies (`DynamoDBCrudPolicy`, `SNSPublishMessagePolicy`, `PARDASUTRA_AWS_MODE: live`) in `backend/handlers/lambda_handlers.py` and `infra/template.yaml`, and add an env-configurable CORS allowlist (`ALLOWED_ORIGINS=https://pardasutra.amplify.app`).
4. **Live AWS Stack (`ap-south-1`):** Run `sam build --use-container && sam deploy --guided --region ap-south-1`, switch the hosted backend from `PARDASUTRA_AWS_MODE=moto` to `live` using the deployed ARNs/table names, and subscribe a test email to `CriticalAlertsTopic`.
5. **Later Production Hardening:** Add Amazon Cognito User Pool auth, custom API domain (replacing `sslip.io`), S3 30-day lifecycle rule, `$5/mo` AWS Budget alert, IMD API registration, and real ESP32/Pi 5 MQTT sensors.
