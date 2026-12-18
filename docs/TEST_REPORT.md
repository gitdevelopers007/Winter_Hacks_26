# PardaSutra v2 — Test & Verification Report

**Date:** December 19, 2026  
**Repository:** `C:\Users\sadab\.gemini\antigravity\scratch\pardasutra`

## 1. Automated Verification Summary

| Check | Command | Result | Details |
|---|---|---|---|
| Backend Unit, AST, Fuzz & API Tests | `.venv\Scripts\python.exe -m pytest -v backend/tests/test_pardasutra.py` | **PASS (10/10)** | 17.04s; 1 deprecation warning from `anyio` (`_pytest.python.CallSpec2`). |
| AWS Infrastructure & Lambda Parity | `.venv\Scripts\python.exe infra\validate_infra.py` | **PASS** | `PARDASUTRA_INFRA_VALID: SAM template, requirements.txt, ASL & Lambda handler HTTP 200 verified` |
| Frontend TypeScript + Vite Build | `npm run build` (`frontend/`) | **PASS** | Clean `tsc` + `vite build` (rebuilt after `.btn.menu-btn` desktop cascade fix). |
| Playwright E2E (10 routes + Mobile) | `python tests_e2e/test_playwright_full.py` | **PASS** | All 10 routes (`/`, `/dashboard`, `/monitoring`, `/zones`, `/analytics`, `/environment`, `/alerts`, `/devices`, `/reports`, `/settings`), alert acknowledge + Step Functions escalation, CSV export link, mobile `390×844` overflow `= 0`, `console_errors = 0`, `page_errors = 0`. |

## 2. Verified Backend Test Cases (`backend/tests/test_pardasutra.py`)

1. `test_safety_kernel_has_zero_imports_from_cv_or_opencv` — AST enforces zero `cv2` / `cv_engine` imports in `safety_kernel.py`.
2. `test_benign_feed_rush_does_not_trigger_false_piling_alert` — High optical flow suppresses false piling alert.
3. `test_cold_draft_z2_cluster_triggers_explainable_cold_alert` — Cold Zone Z2 cluster emits explainable `25.8°C` alert.
4. `test_occluded_camera_still_fires_independent_critical_co_alarm` — Blinded camera never suppresses `CRITICAL` CO alert (`independent_of_cv=True`).
5. `test_hypothesis_gas_safety_never_suppressed_by_camera_state` — 250 Hypothesis property-based examples across CO/NH₃/CO₂/occlusion.
6. `test_offline_sqlite_spool_is_idempotent` — Durable SQLite outbox deduplicates identical keys.
7. `test_api_offline_replay_dedup_s3_and_sfn_escalation` — Offline buffer → replay → DynamoDB dedup → S3 evidence → SNS publish → Step Functions `WAITING_FOR_ACK` → `ESCALATED_TO_OWNER` → `ACKNOWLEDGED`.
8. `test_humidity_out_of_range_and_stale_age_trigger_warnings` — `HUMIDITY_OUT_OF_RANGE` and stale `SENSOR_FAULT` checks.
9. `test_upload_real_image_endpoint_returns_heatmap` — `POST /api/upload/frame` decodes PNG/JPG and computes occupancy + heatmap.
10. `test_farm_management_rest_routes_and_alert_lifecycle` — Verified `/api/farms`, `/api/sheds`, `/api/zones`, `/api/devices`, `/api/telemetry`, `/api/behaviour`, `/api/alerts`, `acknowledge`, `notes`, `resolve`, `/api/reports/summary`, `/api/reports/export.csv`, and `404` on unknown alert ID.

## 3. Screenshots Inspected & Visual Fix

- Inspected `docs/screenshots/v2_landing.png`, `docs/screenshots/v2_dashboard.png`, and `docs/screenshots/v2_mobile_dashboard.png`.
- **Issue found & fixed:** `.btn { display: inline-flex }` overrode `.menu-btn { display: none }` on desktop, causing mobile hamburger/close buttons to appear on desktop. Fixed via `.btn.menu-btn` specificity in `frontend/src/index.css`.
- **Note:** `tests_e2e/test_playwright_full.py` threw a post-pass `WinError 32` while unlinking `e2e_spool.db` after `proc.terminate()` on Windows; wrapped cleanup in `try/except OSError`.

## 4. Untested / Cloud-Pending Items

- Live `ap-south-1` AWS deployment (`sam deploy`), real AWS IoT Core MQTT device publishing (`pardasutra/+/+/telemetry`), CloudWatch alarm firing, Cognito user pool authentication, and real SMS/WhatsApp delivery via SNS have **not** been executed in this environment because no AWS CLI, SAM CLI, Docker, or live credentials are configured locally. All AWS SDK workflows execute locally via `moto` (`PARDASUTRA_AWS_MODE=moto`).
