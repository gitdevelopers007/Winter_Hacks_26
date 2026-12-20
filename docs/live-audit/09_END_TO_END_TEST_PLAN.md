# 09 — End-to-End Verification Test Plan

1. **Test 1 — Amplify SPA Rewrite:** `GET https://pardasutra.amplify.app/dashboard` and `/weather` return HTTP `200` (not `404`).
2. **Test 2 — Live Backend Version Parity:** `GET https://54-252-42-215.sslip.io/api/weather/advisories` and `/api/mobile/overview` return HTTP `200` (not `404`).
3. **Test 3 — Live AWS Mode Check:** `https://pardasutra.amplify.app/settings` shows `AWS execution mode: live` (after switching from `moto`).
4. **Test 4 — DynamoDB & S3 Persistence:** Trigger one test alert and confirm the row persists in `AlertsTable` and PNG appears in `EvidenceBucket` **across a backend restart**.
5. **Test 5 — IoT Core MQTT Ingest:** Publish a test payload to `pardasutra/SHED-01/Z2/telemetry` in AWS IoT Core MQTT test client and inspect `AlertProcessorFunction` CloudWatch Logs.
6. **Test 6 — EventBridge Weather Schedule:** Verify `WeatherIngestFunction` logs hourly invocations and writes TTL records to `WeatherForecastsTable`.
7. **Test 7 — SNS Opt-In Delivery:** Confirm one designated email subscriber receives a test critical alert email.
8. **Test 8 — Auth & CORS:** Confirm unauthenticated requests to protected routes return `401` and browser requests from `https://pardasutra.amplify.app` succeed with restricted CORS.
