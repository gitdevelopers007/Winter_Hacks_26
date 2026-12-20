# Testing and QA Report — PardaSutra

**Date:** December 20, 2026  
**Environment:** Windows local workstation, Python `3.13.3` (`.venv`), Node/Vite `6.4.6`, local FastAPI daemon at `http://127.0.0.1:8770`

## 1. Executed Verification Results

| Check | Command | Exit Code | Result |
|---|---|---|---|
| **Backend Tests (`pytest`)** | `..\.venv\Scripts\python.exe -m pytest -v` (in `backend/`) | `0` | **11 passed, 1 warning in 7.65s** (warning: `anyio` `_pytest.python.CallSpec2` deprecation notice) |
| **AWS SAM IaC & Lambda Validation** | `.venv\Scripts\python.exe infra\validate_infra.py` | `0` | **`PARDASUTRA_INFRA_VALID: SAM template, requirements.txt, ASL & Lambda handler HTTP 200 verified`** |
| **Frontend Production Build** | `npm run build` (`tsc && vite build`, in `frontend/`) | `0` | **`✓ 2684 modules transformed`, `✓ built in 8.81s`** (0 TS errors; 1 chunk-size advisory: `dist/assets/index-DL0noAiX.js` is `1,710.92 kB` / `491.52 kB` gzip due to Three.js/Recharts/GSAP/Motion) |
| **Playwright E2E Suite** | `.venv\Scripts\python.exe tests_e2e\test_playwright_full.py` | `0` | **`E2E_PASS: All 10 routes, alert lifecycle, SFN escalation, CSV link, mobile overflow=0, console_errors=0`** (`37s`) |

## 2. Backend Tests Covered (`backend/tests/test_pardasutra.py`)

- `test_safety_kernel_has_zero_imports_from_cv_or_opencv` (AST isolation check)
- `test_benign_feed_rush_does_not_trigger_false_piling_alert`
- `test_cold_draft_z2_cluster_triggers_explainable_cold_alert`
- `test_occluded_camera_still_fires_independent_critical_co_alarm`
- `test_hypothesis_gas_safety_never_suppressed_by_camera_state` (property-based)
- `test_offline_sqlite_spool_is_idempotent`
- `test_api_offline_replay_dedup_s3_and_sfn_escalation`
- `test_humidity_out_of_range_and_stale_age_trigger_warnings`
- `test_upload_real_image_endpoint_returns_heatmap`
- `test_farm_management_rest_routes_and_alert_lifecycle`
- `test_weather_intelligence_and_mobile_sync_routes`

## 3. Known QA Notes & Untested Scope

- **E2E Coverage Gap:** `tests_e2e/test_playwright_full.py` covers the original 10 core routes; `/weather` and `/mobile-preview` are tested at the API layer in `pytest` (`test_weather_intelligence_and_mobile_sync_routes`) and verified visually via `docs/screenshots/v5_weather.png` and `docs/screenshots/v5_mobile_preview.png`.
- **Live Cloud Hosting Issues (Unresolved on AWS):**
  - Direct deep links on `https://pardasutra.amplify.app/` return HTTP `404` due to missing Amplify SPA rewrite rules.
  - Hosted backend (`https://54-252-42-215.sslip.io`) runs an older build without `/api/weather/*` and `/api/mobile/overview` (`404`).
- **AWS Live Mode Not Tested:** `PARDASUTRA_AWS_MODE=live` could not be tested on this workstation because `aws`/`sam`/`docker` CLIs and AWS credentials are not configured locally.
- **Bundle Optimization Opportunity:** Splitting Three.js and Recharts via `manualChunks` / dynamic `import()` would reduce the main JS bundle size (`1.71 MB` → `<500 kB`).
