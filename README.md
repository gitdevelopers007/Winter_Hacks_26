# PardaSutra — Smarter Poultry Monitoring. Safer Flocks.

Live Demo: https://pardasutra.amplify.app/

[Visit PardaSutra Live](https://pardasutra.amplify.app/)  
**Event:** WeMakeDevs × AWS Winter Hacks 2026 (Bharat Builds Tour)  
**Repository:** [https://github.com/spandanareddib/Winter_Hacks_26](https://github.com/spandanareddib/Winter_Hacks_26)

> An explainable, AWS-architected poultry brooding monitoring and early-warning platform combining a **4-zone OpenCV density + Farnebäck optical-flow engine**, an **AST-isolated, camera-independent gas safety kernel (`CO`, `NH₃`, `CO₂`, `RH`)**, **360° real-time Three.js WebGL shed visualization**, **Open-Meteo weather intelligence**, an **interactive web-based Mobile Companion preview**, and **durable offline SQLite spooling**.

![PardaSutra Hero](docs/screenshots/v6_landing_hero.png)

---

## Live Deployment Status (Verified December 20, 2026)

- **Frontend Hosting:** [https://pardasutra.amplify.app/](https://pardasutra.amplify.app/) is live on **AWS Amplify Hosting (CloudFront)**. Direct deep links (`/`, `/dashboard`, `/monitoring`, `/weather`, `/mobile-preview`, `/alerts`, `/settings`) all return **HTTP `200`**.
- **Hosted Backend:** Live FastAPI backend is reachable over HTTPS and reports:
  - `/api/health` → `{"status":"ok","aws_mode":"live","pending_offline_events":0,"data_source":"DEMO_DATA"}`
  - `/api/weather/advisories` → HTTP `200` (IMD honestly marked `NOT_CONFIGURED`)
  - `/api/weather/risk` → HTTP `200` (Open-Meteo forecast risk assessment, `is_official_government_warning: false`)
  - `/api/mobile/overview` → HTTP `200`
  - `/api/aws/stats` → HTTP `200`
- **Local Full-Stack Mode:** Running locally (`http://127.0.0.1:8770`) defaults to `PARDASUTRA_AWS_MODE=moto` (in-memory AWS emulation, no AWS credentials required).
- **Remaining Local/Repo Gaps:** `infra/template.yaml:131` (`WeatherIngestFunction`) references a missing `handlers.lambda_handlers.lambda_handler` and needs DynamoDB/SNS IAM policies; FastAPI CORS allows `*` (`backend/pardasutra/api.py:97`); Amazon Cognito auth is not yet implemented.

---

## Why PardaSutra Exists

During North Indian winter brooding (Days 1–14), poultry curtains (*parda*) are sealed to retain warmth, introducing two critical failure modes:

1. **Localized cold drafts:** A single shed thermometer can read normal while a curtain leak drives chicks into one corner with reduced movement.
2. **Independent gas hazards:** Faulty combustion heaters emit odorless **carbon monoxide (CO)** regardless of camera visibility or chick clustering.

> **Honest Competitor Disclosure:** PardaSutra does **not** claim *"no competitors exist."* Related commercial systems include Farm4AI (Italy), Lagaam (India), FLOX (`WO2023286031A1`, UK), Fancom eYeNamic (NL), Faromatics ChickenBoy (AGCO), and Livestockify (India). PardaSutra focuses on an explainable **zone-persistence × temperature correlation** paired with a **camera-independent gas safety kernel** and offline-first edge buffering.

---

## Implemented Features (12 Routes)

| Route | Description | Data Status |
|---|---|---|
| `/` | 14-section editorial landing page with interactive **360° Three.js WebGL poultry farm**, 4 product pillars, Weather Intelligence spotlight, Mobile preview, and AWS SVG architecture diagram | Interactive WebGL + Demo |
| `/dashboard` | Farm KPIs, 4-zone status grid, 24h Recharts trends, and recent alerts | `DEMO DATA` |
| `/monitoring` | Scenario simulator (`Normal`, `Cold draft`, `CO leak`), OpenCV heatmap overlay, and real `.jpg`/`.png` upload (`POST /api/upload/frame`) | Demo + Real OpenCV upload |
| `/zones` | Interactive 2×2 shed zone grid and sensor coverage | `DEMO DATA` |
| `/analytics` | Zone occupancy vs. movement comparison and temperature correlation (*observation, not proof of causation*) | `DEMO DATA` |
| `/environment` | Independent CO, NH₃, CO₂, temperature, and humidity monitoring with configurable thresholds | `DEMO DATA` |
| `/weather` | Outdoor farm-location forecast (**Open-Meteo CC-BY 4.0** with 15-min RAM cache + deterministic fallback), cold-weather risk assessment, and IMD marked `NOT_CONFIGURED` | Live Open-Meteo / Fallback |
| `/mobile-preview` | Interactive **web-based** farmer mobile app prototype (5 tabs, simulated OS push banner, shared alert state — **not** a native iOS/Android app) | `DEMO DATA` (Web Prototype) |
| `/alerts` | Incident lifecycle (`OPEN` → `ACKNOWLEDGED` → `RESOLVED`), notes, offline spool replay, and Step Functions escalation simulation | Local `moto` / SQLite |
| `/devices` | Fleet inventory for cameras, temp/RH probes, gas sensors, and edge gateways | `DEMO DATA` |
| `/reports` | Daily summary KPIs and CSV export (`/api/reports/export.csv`) | Backend-generated CSV |
| `/settings` | Honest data-source disclosure, AWS integration mode, and reference thresholds | Live status readout |

---

## Screenshots

| Dashboard Overview (`/dashboard`) | 3D Digital Twin — CO Leak (`/`) |
|---|---|
| ![Dashboard](docs/screenshots/v2_dashboard.png) | ![3D CO Leak](docs/screenshots/v3_3d_co_leak.png) |

| 3D Overhead Camera View (`/`) | Weather Intelligence (`/weather`) |
|---|---|
| ![3D Overhead](docs/screenshots/v4_3d_overhead.png) | ![Weather Intelligence](docs/screenshots/v5_weather.png) |

| Mobile Companion Preview (`/mobile-preview`) | Mobile Responsive Dashboard (`390×844`) |
|---|---|
| ![Mobile Preview](docs/screenshots/v5_mobile_preview.png) | ![Mobile Dashboard](docs/screenshots/v2_mobile_dashboard.png) |

---

## System Architecture

```mermaid
flowchart LR
    CAM["Overhead Camera\n(Demo Sequence / Uploaded JPG-PNG)"] --> CV["OpenCV 4-Zone Engine\n(Occupancy Density + Farneback Flow)"]
    SENS["Zone Temp/RH & Gas\n(Simulated Streams)"] --> SK

    subgraph EDGE["Local Shed Edge (Offline-Safe)"]
        CV --> FUSE["Rule-Based Fusion\n(Dwell + Temp Delta)"]
        SK["AST-Isolated Safety Kernel\n(Zero cv2 Imports: CO/NH3/CO2/RH)"] --> FUSE
        FUSE --> SPOOL[("Persistent SQLite Outbox\n(15-min Idempotency Bucket)")]
    end

    SPOOL -->|Sync / Replay| IOT["AWS IoT Core\n(TelemetryIoTRule)"]
    IOT --> LAMBDA["AWS Lambda\n(alert_processor_handler)"]
    LAMBDA --> DDB[("Amazon DynamoDB\n(AlertsTable)")]
    FUSE -.->|Evidence PNG| S3[("Amazon S3\n(EvidenceBucket)")]
    LAMBDA --> SNS["Amazon SNS\n(CriticalAlertsTopic)"]
    LAMBDA --> SFN["AWS Step Functions\n(.waitForTaskToken)"]
    EB["EventBridge\n(rate 1 hour)"] -.->|IaC Defined| WL["WeatherIngestFunction\n(Handler pending)"]
    DDB --> UI["12-Route React/Vite SPA\n(AWS Amplify Hosting)"]
```

---

## Tech Stack

- **Frontend:** React 19, TypeScript 5.7, Vite 6, React Router 7, Three.js (`0.187`), GSAP (`3.15`), Motion (`15.0`), Recharts (`3.11`), Lucide React
- **Backend:** Python 3.13+, FastAPI, Uvicorn, Pydantic v2, OpenCV (`cv2`), NumPy, SQLite, `boto3`, `moto`
- **Weather:** Open-Meteo API (CC-BY 4.0) with 15-minute in-memory cache and deterministic fallback
- **AWS IaC (`infra/template.yaml`):** SAM (`AWS::Serverless::Function`, `DynamoDB`, `S3`, `SNS`, `SQS`, `Step Functions`, `AWS::IoT::TopicRule`, `AWS::CloudWatch::Alarm`, EventBridge `Schedule`)
- **Testing:** `pytest`, Hypothesis (property-based testing), Python AST isolation check, Playwright E2E

---

## Project Structure

```text
pardasutra/
├── backend/
│   ├── handlers/          # AWS Lambda handlers (alert_processor_handler)
│   ├── pardasutra/        # FastAPI app, OpenCV engine, safety kernel, AWS pipeline, weather, spool
│   ├── tests/             # pytest suite + AST safety check + Hypothesis tests
│   ├── pyproject.toml     # Python >=3.13 project & pytest config
│   └── requirements.txt   # Lambda runtime dependencies (pydantic, boto3)
├── frontend/
│   ├── src/
│   │   ├── components/    # BroodingShed3D.tsx (Three.js), Shell.tsx
│   │   ├── context/       # FarmContext.tsx
│   │   ├── pages/         # 12 route components
│   │   ├── api.ts         # Backend API client
│   │   ├── types.ts       # Shared TypeScript interfaces
│   │   └── index.css      # Design system tokens & responsive layout
│   ├── package.json       # Vite / React scripts (dev, build)
│   └── vite.config.ts
├── infra/
│   ├── template.yaml      # AWS SAM template (ap-south-1)
│   ├── state_machine.asl.json
│   └── validate_infra.py  # Local IaC & Lambda validation script
├── poc/                   # Standalone CV/safety proof-of-concept
├── tests_e2e/             # Playwright end-to-end tests
├── docs/
│   ├── aws-audit/         # 17-doc AWS implementation audit & deployment roadmap
│   ├── live-audit/        # 10-doc live Amplify & backend audit
│   ├── final-review/      # Final hackathon cleanup, QA & submission reports
│   └── screenshots/       # Verified desktop, mobile, 3D, weather & mobile-preview captures
├── .env.example           # Environment variable reference (safe placeholders only)
├── .gitignore
├── LICENSE
└── README.md
```

---

## Local Setup & Verification

### Prerequisites
- Python `>=3.13` with virtual environment (`.venv/`)
- Node.js `>=18` and `npm`

### 1. Environment Variables
Copy `.env.example` to `.env` if overriding defaults (never commit `.env`):
```bash
cp .env.example .env
```
By default, the backend runs safely in `PARDASUTRA_AWS_MODE=moto` (no AWS credentials required locally).

### 2. Backend Tests (`pytest` + AST + Hypothesis)
```powershell
cd backend
..\.venv\Scripts\python.exe -m pytest -v
```

### 3. AWS SAM IaC Validation
```powershell
.venv\Scripts\python.exe infra\validate_infra.py
```

### 4. Frontend Build
```powershell
cd frontend
npm install
npm run build
```

### 5. Run Full-Stack Locally
```powershell
cd backend
..\.venv\Scripts\python.exe -m uvicorn pardasutra.api:create_app --factory --host 127.0.0.1 --port 8770
```
Open `http://127.0.0.1:8770`.

### 6. Deploy AWS Backend (Optional — Requires AWS CLI & SAM CLI)
```bash
cd infra
sam build --use-container
sam deploy --guided --region ap-south-1
```
> **Note:** Before deploying `WeatherIngestFunction`, implement `handlers.lambda_handlers.lambda_handler` (or update the `Handler:` property in `infra/template.yaml:131`) and attach least-privilege IAM policies for `WeatherForecastsTable`, `AlertsTable`, and `CriticalAlertsTopic`.

---

## Key Documentation

- [`docs/submission/PROJECT_OVERVIEW.md`](docs/submission/PROJECT_OVERVIEW.md) — Problem, solution, target users & impact
- [`docs/submission/SYSTEM_ARCHITECTURE.md`](docs/submission/SYSTEM_ARCHITECTURE.md) — Frontend, backend, CV, weather & AWS data flows
- [`docs/submission/AWS_IMPLEMENTATION.md`](docs/submission/AWS_IMPLEMENTATION.md) — Evidence-based AWS service status
- [`docs/submission/TECHNICAL_LIMITATIONS.md`](docs/submission/TECHNICAL_LIMITATIONS.md) — Simulation boundaries, hardware needs & limitations
- [`docs/submission/FINAL_EXAMINER_REPORT.md`](docs/submission/FINAL_EXAMINER_REPORT.md) — Consolidated Phase 2 examiner audit
- [`docs/final-review/FINAL_SUBMISSION_REPORT.md`](docs/final-review/FINAL_SUBMISSION_REPORT.md) — Phase 1 cleanup & QA summary
- [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md) — FastAPI endpoint reference

---

## Honest Disclosures & Limitations

- **Simulated Telemetry:** Demo sensor streams, device heartbeats, and default overhead frames are labeled **`DEMO DATA — NOT LIVE HARDWARE`**. Real overhead `.jpg`/`.png` frames can be uploaded and analyzed with OpenCV on `/monitoring`.
- **Not a Certified Life-Safety Device:** Thresholds are for **decision support only**, not a UL/EN-certified gas detector.
- **Mobile Companion:** `/mobile-preview` is an interactive **web prototype**, not a released native iOS or Android application.
- **Weather Providers:** Live forecasts use **Open-Meteo (CC-BY 4.0)** with deterministic fallback; official **IMD** warnings are honestly marked `NOT_CONFIGURED`.
- **AWS Mode:** No live AWS credentials exist on this workstation, so local runs default to **`moto` mode**. The deployed hosted backend currently reports `aws_mode: "live"` via `/api/health`; Amazon Cognito authentication is not yet implemented, and API CORS currently uses `*` (planned for tightening before production).
- **AI Tool Disclosure:** Developed with AI coding assistance (**Antigravity**) for architecture, scaffolding, and UI iteration; all automated tests, OpenCV analysis, AWS `moto` flows, and Playwright checks are executed and verified directly.

## Future Improvements

1. Complete `WeatherIngestFunction` handler + IAM policies in `infra/template.yaml:131` and reconcile `VITE_API_BASE_URL` (`frontend/src/api.ts`) with remote commit `6d0d19b`.
2. Add Amazon Cognito User Pool authentication, restrict FastAPI CORS origins (replacing `*`), and split the main frontend JS bundle (`1.71 MB`).
3. Integrate physical ESP32/Pi 5 MQTT sensors over AWS IoT Core and conduct field validation on real brooding sheds.
4. Register official IMD weather advisory API access and evaluate a native mobile app built on the shared `/api/mobile/overview` contract.
