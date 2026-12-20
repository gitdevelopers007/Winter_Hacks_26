# Initial Project Review — PardaSutra

**Date:** December 20, 2026  
**Repository:** `C:\Users\sadab\.gemini\antigravity\scratch\pardasutra`  
**Primary Remote (`winter-hacks-26`):** `https://github.com/spandanareddib/Winter_Hacks_26.git`  
**Live URL:** `https://pardasutra.amplify.app/`  
**Mode:** Read-only initial audit completed before any cleanup or documentation edits.

---

## 1. Repository Architecture Overview

| Layer | Technology | Entry Point(s) |
|---|---|---|
| **Frontend** | React 19, TypeScript 5.7, Vite 6, React Router 7, Three.js (`0.187`), GSAP (`3.15`), Motion (`15.0`), Recharts (`3.11`), Lucide | `frontend/src/App.tsx`, `frontend/src/main.tsx` |
| **Backend** | Python 3.13+, FastAPI, Uvicorn, Pydantic v2, OpenCV (`cv2`), NumPy, `boto3`, `moto` (local mock) | `backend/pardasutra/api.py` (`create_app`) |
| **CV & Safety** | 4-zone density + Farnebäck optical flow (`cv_engine.py`); AST-isolated camera-independent gas safety kernel (`safety_kernel.py`) | `backend/pardasutra/cv_engine.py`, `safety_kernel.py` |
| **Weather** | Open-Meteo CC-BY 4.0 live forecast + 15-min RAM cache + deterministic fallback (IMD marked `NOT_CONFIGURED`) | `backend/pardasutra/weather.py` |
| **Offline Persistence** | SQLite outbox spooling with 15-minute idempotency buckets | `backend/pardasutra/offline_spool.py` |
| **AWS IaC** | AWS SAM (`infra/template.yaml`), Step Functions ASL (`infra/state_machine.asl.json`), validator (`infra/validate_infra.py`) | `infra/` |
| **Tests** | `pytest` + Hypothesis property tests + AST isolation check (`backend/tests/test_pardasutra.py`); Playwright E2E (`tests_e2e/`) | `backend/tests/`, `tests_e2e/` |
| **Docs & Media** | 20 top-level docs, 17 `docs/aws-audit/` docs, 10 `docs/live-audit/` docs, 18 screenshots in `docs/screenshots/` | `docs/` |

---

## 2. What Already Works

- **12-route Light-Theme AgriTech SPA:** `/`, `/dashboard`, `/monitoring`, `/zones`, `/analytics`, `/environment`, `/weather`, `/mobile-preview`, `/alerts`, `/devices`, `/reports`, `/settings`.
- **Interactive 360° Three.js WebGL Poultry Farm Digital Twin:** `frontend/src/components/BroodingShed3D.tsx` with pasture terrain, windbreak trees, feeders/drinker line, PoE turret camera, bounded overhead scan beam, grounded gas sensor, 36 animated chicks, 3 scenarios, and unrestricted orbit controls.
- **FastAPI Backend & Offline Spool:** Scenario simulation, real `.jpg`/`.png` upload (`POST /api/upload/frame`), alert lifecycle (`OPEN` → `ACKNOWLEDGED` → `RESOLVED`), notes, CSV export, offline spool replay, Step Functions escalation simulation, weather intelligence, and mobile companion overview.
- **AWS SAM Template & Lambda Handler:** `AlertProcessorFunction`, `AlertsTable`, `EvidenceBucket`, `CriticalAlertsTopic`, `EscalationQueue`, `EscalationStateMachine`, `TelemetryIoTRule`, `AlertProcessorErrorAlarm`, `WeatherForecastsTable`, and `WeatherIngestFunction`.
- **Clean Secret Posture:** Zero hardcoded AWS access keys (`AKIA...`), secret keys, or tokens found in `backend/` or `frontend/src/`. Zero `console.log`, `TODO`, `FIXME`, `HACK`, or `XXX` leftovers in source files.

---

## 3. What Is Incomplete or Has Known Issues

1. **Live Amplify SPA Rewrite Missing:** Direct `GET` to `/dashboard`, `/monitoring`, `/weather`, `/mobile-preview`, `/alerts`, and `/settings` on `https://pardasutra.amplify.app/` returns HTTP `404` (requires a `200 Rewrite` rule to `/index.html` in Amplify Console).
2. **Live Backend Version Skew:** `https://54-252-42-215.sslip.io` runs an older backend build without `/api/weather/*` or `/api/mobile/overview` (returns FastAPI `404`), causing those two pages to stall on loading placeholders on the live site.
3. **Local `api.ts` vs. Remote Commit `6d0d19b`:** Remote commit `6d0d19b` (`add api base url env support for deployment`) modified `frontend/src/api.ts` and `ReportsPage.tsx` on `winter-hacks-26/main` to read `VITE_API_BASE_URL`, whereas the current local `frontend/src/api.ts` uses relative `/api/*` paths. Left untouched during this cleanup to avoid unrequested code behavior changes; flagged for the user to reconcile before redeploying.
4. **`infra/template.yaml:131` Handler Mismatch:** `WeatherIngestFunction` points to `handlers.lambda_handlers.lambda_handler`, which does not yet exist in `backend/handlers/lambda_handlers.py` (only `alert_processor_handler` exists), and lacks IAM policies for `WeatherForecastsTable` / `AlertsTable` / `CriticalAlertsTopic`.
5. **AWS Live Mode Not Active:** Workstation has no `aws`/`sam`/`docker` CLI or credentials configured; backend runs in `PARDASUTRA_AWS_MODE=moto` (in-memory AWS emulation). Cognito auth is not implemented; CORS allows `*`.
6. **Missing Root `.env.example`:** No root `.env.example` file exists documenting required environment variable names.
7. **Outdated Root `README.md`:** Root `README.md` still describes 10 routes instead of 12, omits the prominent `https://pardasutra.amplify.app/` live URL, omits the 3D WebGL farm, Weather Intelligence (`/weather`), and Mobile Companion (`/mobile-preview`), and links older screenshots.

---

## 4. Duplication & Clutter Assessment

- **Tracked files:** Clean overall — no `node_modules/`, `dist/`, `.venv/`, `*.db`, or `.env` files are tracked in Git.
- **Documentation volume:** `docs/` holds thorough audit trails (`aws-audit/` 17 files, `live-audit/` 10 files) and design/research docs. These are valuable hackathon evidence and should be preserved, not deleted.
- **Screenshots (`docs/screenshots/`):** Contains 18 PNGs spanning iterations `01_*.png`–`04_*.png` (legacy v1), `v2_*.png`, `v3_*.png`, `v4_*.png`, `v5_*.png`, and `v6_landing_hero.png`. We will preserve existing screenshots referenced by prior docs/reports so no markdown links break, and feature the latest verified screenshots (`v6_landing_hero.png`, `v2_dashboard.png`, `v3_3d_co_leak.png`, `v4_3d_overhead.png`, `v5_weather.png`, `v5_mobile_preview.png`, `v2_mobile_dashboard.png`) prominently in `README.md`.
- **`.gitignore`:** Solid baseline, but can be tightened to ignore `.env.*` (except `!.env.example`), editor folders (`.vscode/`, `.idea/`), and coverage/temp artifacts without ignoring project files.

---

## 5. What Must Be Preserved (Zero Removals)

- All AWS code and IaC: `backend/pardasutra/aws_pipeline.py`, `backend/handlers/lambda_handlers.py`, `infra/template.yaml`, `infra/state_machine.asl.json`, `infra/validate_infra.py`.
- All 12 frontend routes, Three.js 3D scene (`BroodingShed3D.tsx`), Weather Intelligence (`/weather`), Mobile Companion (`/mobile-preview`).
- All existing audit docs in `docs/aws-audit/` and `docs/live-audit/`.
- Public Git history on `winter-hacks-26` (strictly post-Dec 17, 2026 commits, no force-push).
