# Source Code Cleanup Report — PardaSutra

**Date:** December 20, 2026

## 1. Automated Source Hygiene Checks

| Check | Scope | Result |
|---|---|---|
| Hardcoded AWS keys / secrets (`AKIA...`, `aws_secret_access_key`, `SECRET_KEY`) | `backend/`, `frontend/src/` | **0 matches** |
| Debug `console.log` statements | `frontend/src/` | **0 matches** |
| Unresolved `TODO` / `FIXME` / `HACK` / `XXX` markers | `backend/`, `frontend/src/` | **0 matches** |
| `os.getenv` / `os.environ` inventory | `backend/` | **8 clean references** (documented in `.env.example`) |
| `import.meta.env` usage | `frontend/src/` | **0 matches** locally (see note below) |

## 2. Changes Made

1. **Added root [`.env.example`](../../.env.example):** Lists all backend AWS/spool variables (`PARDASUTRA_AWS_MODE`, `AWS_REGION`, `PARDASUTRA_SPOOL_DB`, `ALERTS_TABLE`, `WEATHER_TABLE`, `EVIDENCE_BUCKET`, `SNS_TOPIC_ARN`, `ESCALATION_QUEUE_URL`, `STATE_MACHINE_ARN`) plus `VITE_API_BASE_URL` for deployed SPA builds — safe placeholders only, zero real secrets.
2. **Tightened [`.gitignore`](../../.gitignore):** Added `.env.*` with `!.env.example`, `.coverage`, `htmlcov/`, and editor directories (`.vscode/`, `.idea/`, `*.swp`, `*.swo`).
3. **Preserved all functional source code:** No deletions or risky refactors to `backend/`, `frontend/src/`, `infra/`, `poc/`, or `tests_e2e/`.

## 3. Notable Findings Left Intentionally Untouched

- **`frontend/src/api.ts` vs. remote commit `6d0d19b`:** Remote commit `6d0d19b` (`add api base url env support for deployment`) added `VITE_API_BASE_URL` handling in `frontend/src/api.ts` and `frontend/src/pages/ReportsPage.tsx`. Local `api.ts` currently uses relative `/api/*` paths. Left untouched during this cleanup pass so no unrequested runtime behavior changes are introduced; reconcile before next production deploy.
- **`backend/pardasutra/api.py` CORS:** Wildcard `allow_origins=["*"]` remains flagged as a security hardening item prior to public production deployment.
- **`infra/template.yaml:131`:** `WeatherIngestFunction` references `handlers.lambda_handlers.lambda_handler` (missing handler) and lacks IAM write/publish policies; documented for fix before `sam deploy`.
