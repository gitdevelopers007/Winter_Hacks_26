# Technical Limitations & Honest Disclosures — PardaSutra

**Date:** December 20, 2026

## 1. Simulation & Data Boundaries
- **Simulated Farm Hardware:** All shed temperatures, humidity readings, gas values (`CO`, `NH₃`, `CO₂`), device heartbeats, and default camera sequences are **deterministic simulated data** explicitly labeled `DEMO DATA — NOT LIVE HARDWARE`. No physical sensors or live CCTV cameras are connected.
- **Synthetic Default CV Frames:** `cv_engine.py:34-74` generates synthetic elliptical chick frames for scenario demos (`benign_feed_rush`, `cold_draft_cluster`, `occluded_camera_co`, `normal_brooding`). Judges can upload real `.jpg`/`.png` overhead images on `/monitoring` (`POST /api/upload/frame`) to exercise the actual OpenCV analysis pipeline.
- **Web Mobile Prototype:** `/mobile-preview` is an interactive **web-based simulation** of the farmer mobile experience with simulated OS-style push banners — it is **not** a released native iOS or Android application.
- **Weather Providers:** Live outdoor forecasts use **Open-Meteo (CC-BY 4.0)** with deterministic demo fallback; official **IMD (India Meteorological Department)** warnings are honestly marked `NOT_CONFIGURED`.

## 2. Domain & Computer Vision Limitations
- **Observation vs. Causation:** Zone occupancy density and optical flow indicate *spatial clustering and reduced movement*; they cannot definitively prove cold stress, disease, or mortality without human inspection and environmental cross-checking.
- **Not a Life-Safety Certified Detector:** Thresholds referenced from Aviagen (Ross) / Cobb-Vantress guidelines are for **decision support only**. PardaSutra is **not** a UL/EN-certified gas detector and must not replace certified safety alarms.
- **Single-Threshold Heuristic CV:** `cv_engine.py` uses fixed `DENSE_OCCUPANCY_PCT = 8.0` and `STATIC_FLOW_THRESHOLD = 1.6` tuned for the `640×480` demo background. Real poultry sheds vary widely in lighting, litter color, shadows, feeders, and camera mounting height — requiring calibration or a trained density model.
- **Single-Zone Gas Assumption:** `safety_kernel.py` evaluates gas readings at shed level (`zone_id="SHED"`); localized gas pockets near a specific brooder require multi-sensor placement.

## 3. Infrastructure, Security & Engineering Limitations
- **Incomplete IaC Handler:** `infra/template.yaml:131` (`WeatherIngestFunction`) references `handlers.lambda_handlers.lambda_handler`, which does not exist yet, and lacks IAM policies for `WeatherForecastsTable`, `AlertsTable`, and `CriticalAlertsTopic`.
- **No Authentication & Open CORS:** Amazon Cognito is not implemented; `backend/pardasutra/api.py:97` uses `allow_origins=["*"]` (safe only for a public non-PII demo, must be restricted before production).
- **Local vs. Remote `api.ts` Divergence:** Remote commit `6d0d19b` adds `VITE_API_BASE_URL` env support in `frontend/src/api.ts` and `ReportsPage.tsx`; local `api.ts` uses relative `/api/*` paths. Reconcile before redeploying frontend from local.
- **Frontend Bundle Size:** `dist/assets/index-DL0noAiX.js` is `1,710.92 kB` (`491.52 kB` gzip) because Three.js, Recharts, GSAP, and Motion share one main chunk. Code-splitting via `manualChunks` is recommended.
- **Hosted Backend Hostname:** The deployed API runs behind `https://54-252-42-215.sslip.io` (public IP DNS helper) rather than a custom domain or API Gateway custom URL.

## 4. Field Validation Still Required
1. Real brooding-shed camera trials across varied lighting, dust haze, and chick ages (Days 1–14).
2. Electrochemical gas sensor calibration, drift testing, and response-time verification (`ZE07-CO`, `ZE03-NH3`, NDIR `CO2`).
3. Farmer usability testing in low-connectivity rural environments with bilingual Hindi/English alert clarity.
4. Security hardening: Cognito auth, strict CORS allowlist, WAF/rate limiting, and CloudWatch operational dashboards.
