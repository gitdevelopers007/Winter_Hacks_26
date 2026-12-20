# 06 — Security & Deployment Findings

| Severity | Finding | Evidence | Fix |
|---|---|---|---|
| **High** | Direct deep-link routes return HTTP `404` | `GET /dashboard`, `/monitoring`, `/weather`, `/mobile-preview`, `/alerts`, `/settings` | Add Amplify SPA rewrite (`200 /index.html`) |
| **High** | Frontend/backend version skew breaks `/weather` & `/mobile-preview` | FastAPI `404 {"detail":"Not Found"}` at `54-252-42-215.sslip.io` | Redeploy latest backend commit (`d7504e6+`) |
| **High** | No authentication & wildcard CORS (`*`) | `backend/pardasutra/api.py:94` | Add Cognito JWT & restrict CORS to `https://pardasutra.amplify.app` |
| **Medium** | `sslip.io` raw public IP hostname | `https://54-252-42-215.sslip.io` | Replace with owned HTTPS domain or API Gateway / App Runner URL |
| **Medium** | `WeatherIngestFunction` handler mismatch | `infra/template.yaml:131` | Implement `weather_ingest_handler` & IAM policies before `sam deploy` |
| **Pass** | HTTPS active on both Amplify & backend; zero secrets in JS bundle | Bundle inspection (`assets/index-DFWEsaB0.js`) | Keep secrets strictly server-side |
