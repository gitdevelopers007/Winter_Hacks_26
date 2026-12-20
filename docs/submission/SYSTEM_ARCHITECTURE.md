# System Architecture — PardaSutra

**Live Demo:** [Visit PardaSutra Live](https://pardasutra.amplify.app/)

## 1. Frontend Architecture (`frontend/src/`)
- **Stack:** React 19, TypeScript 5.7, Vite 6, React Router 7, Three.js (`0.187`), GSAP (`3.15`), Motion (`15.0`), Recharts (`3.11`), Lucide React.
- **Hosting:** AWS Amplify Hosting (CloudFront) at `https://pardasutra.amplify.app/`. Verified December 20, 2026: direct GET to `/`, `/dashboard`, `/monitoring`, `/weather`, `/mobile-preview`, `/alerts`, and `/settings` all return **HTTP `200`**.
- **12 Routes:** `/` (14-section landing + 3D digital twin), `/dashboard`, `/monitoring`, `/zones`, `/analytics`, `/environment`, `/weather`, `/mobile-preview`, `/alerts`, `/devices`, `/reports`, `/settings`.
- **State & API:** `FarmContext.tsx` coordinates shared farm/shed/alert state; `api.ts` calls backend REST endpoints (`/api/*`). *Note:* Remote commit `6d0d19b` adds `VITE_API_BASE_URL` env support for Amplify builds; local `api.ts` uses relative `/api/*` paths.

## 2. Backend Services (`backend/`)
- **Framework:** FastAPI (`pardasutra/api.py`, `create_app` factory) served via Uvicorn (Python `>=3.13`, Pydantic v2).
- **Hosted Endpoint:** `https://54-252-42-215.sslip.io` — verified December 20, 2026 returning HTTP `200` on `/api/health` (`aws_mode: "live"`, `data_source: "DEMO_DATA"`), `/api/weather/advisories`, `/api/weather/risk`, `/api/mobile/overview`, and `/api/aws/stats`.
- **Modules:**
  - `cv_engine.py`: 4-zone (`Z1`–`Z4`) background-difference occupancy density + Farnebäck optical flow + annotated PNG heatmap encoding. Accepts synthetic scenarios or real uploaded `.jpg`/`.png` frames (`POST /api/upload/frame`).
  - `safety_kernel.py`: Camera-independent gas & RH evaluation grounded in Aviagen (Ross) / Cobb-Vantress brooding ranges (`CO`: warn `>=10 ppm`, critical `>=50 ppm`; `NH3`: warn `>=10 ppm`, critical `>=20 ppm`; `CO2`: warn `>=3000 ppm`, critical `>=5000 ppm`; `RH`: Days 1–3 `60–70%`, Days 4+ `45–65%`; stale sensor `>180s`). Zero `cv2` imports (verified by AST test).
  - `weather.py`: Live Open-Meteo (CC-BY 4.0) forecast fetcher with 15-minute in-memory cache, deterministic demo scenario fallback, and IMD advisory stub honestly marked `NOT_CONFIGURED`.
  - `offline_spool.py`: Persistent SQLite outbox with 15-minute idempotency buckets for offline-safe replay.
  - `aws_pipeline.py`: Unified `boto3` client wrapper supporting `PARDASUTRA_AWS_MODE=moto` (local emulation) and `live` (deployed AWS `ap-south-1`).

## 3. Data Flow Diagram

```mermaid
flowchart LR
    CAM["Overhead Frame\n(Synthetic / Uploaded JPG-PNG)"] --> CV["cv_engine.py\n(4-Zone Density + Farneback Flow)"]
    SENS["Gas & Temp/RH Streams\n(DEMO DATA)"] --> SK["safety_kernel.py\n(AST-Isolated: Zero cv2 Imports)"]
    WX["Open-Meteo API\n(CC-BY 4.0, 15m cache)"] --> WXS["weather.py\n(Cold-Weather Risk)"]

    CV --> FUSE["Rule-Based Fusion\n(Dwell >=180s + Temp Drop >=2.5C)"]
    SK --> FUSE
    FUSE --> SPOOL[("SQLite Offline Outbox\n(15m Idempotency)")]

    SPOOL -->|Replay / Sync| AWS["PardaSutraAwsPipeline (boto3)\nDynamoDB + S3 + SNS + SQS + SFN"]
    WXS --> API["FastAPI REST API"]
    AWS --> API
    API --> UI["12-Route React/Vite SPA\n(AWS Amplify Hosting)"]
```

## 4. Security & Reliability Notes
- **Secrets:** Zero hardcoded AWS keys/tokens found in `backend/` or `frontend/src/`. Root `.env.example` holds placeholders only.
- **Dependencies:** `npm audit --json` reports **`0` vulnerabilities** across `175` total packages (`56` prod, `114` dev).
- **CORS:** `allow_origins=["*"]` at `backend/pardasutra/api.py:97` (`allow_credentials=False`).
- **Auth:** No Cognito/JWT auth implemented yet (public hackathon demo).
