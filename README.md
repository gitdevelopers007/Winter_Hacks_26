# PardaSutra — Smart Poultry Behaviour, Winter Stress & Environmental Safety Platform

> **WeMakeDevs × AWS Winter Hacks 2026 (Bharat Builds Tour)** — A light-theme AgriTech SaaS web application combining **4-zone OpenCV density + Farnebäck optical flow**, an **AST-isolated independent gas safety kernel (`CO`, `NH₃`, `CO₂`, `RH`)**, **durable offline SQLite spooling**, and **AWS serverless infrastructure (`Lambda`, `DynamoDB`, `S3`, `SNS`, `SQS`, `Step Functions .waitForTaskToken`, `IoT Core`, `CloudWatch`)**.

![PardaSutra Dashboard Overview](docs/screenshots/v2_dashboard.png)

---

## Why PardaSutra Exists

During North Indian winter brooding (Days 1–14), curtains (*parda*) are sealed to keep chicks warm, creating two overlooked risks:
1. **Localized cold drafts:** A single thermometer can look normal while a curtain leak drives chicks into one corner with collapsing movement.
2. **Independent gas hazards:** Faulty combustion heaters emit odorless **carbon monoxide (CO)** regardless of whether an overhead camera can see the flock.

> **Honest Competitor Disclosure:** PardaSutra does **not** claim *"no competitors exist."* Related commercial systems include **Farm4AI (Italy)**, **Lagaam (India)**, **FLOX (`WO2023286031A1`, UK)**, **Fancom eYeNamic (NL)**, **Faromatics ChickenBoy (AGCO)**, and **Livestockify (India)**. PardaSutra focuses on an explainable, cautious **zone-persistence × temperature correlation** paired with a strictly **camera-independent gas safety kernel** and offline-first edge buffering.

---

## Application Routes (10-Page Light-Theme SaaS)

| Route | Purpose |
|---|---|
| `/` | Public AgriTech landing page with problem, 4-step workflow, and AWS architecture overview |
| `/dashboard` | Farm overview KPIs, 4-zone status cards, 24h Recharts trends, and recent alerts |
| `/monitoring` | Live scenario simulator, OpenCV heatmap overlay, and real photo upload (`POST /api/upload/frame`) |
| `/zones` | Interactive 2×2 logical shed zone grid and sensor coverage |
| `/analytics` | Zone occupancy vs. movement comparison & temp correlation (*observation, not proof of causation*) |
| `/environment` | Independent CO, NH₃, CO₂, temperature, and humidity monitoring with configurable thresholds |
| `/alerts` | Incident lifecycle (`OPEN` → `ACKNOWLEDGED` → `RESOLVED`), notes, audit trail, offline spool replay & Step Functions escalation |
| `/devices` | Fleet inventory for cameras, probes, gas sensors, and edge gateways |
| `/reports` | Daily summary KPIs and working CSV export (`/api/reports/export.csv`) |
| `/settings` | Honest data-source disclosure, AWS integration matrix, and reference thresholds |

---

## System Architecture

```mermaid
flowchart LR
    CAM["Overhead Camera\n(Demo Sequence / Uploaded JPG-PNG)"] --> CV["OpenCV 4-Zone Engine\n(Occupancy Density + Farneback Flow)"]
    SENS["Zone Temp/RH & Gas\n(Simulated Aviagen/Cobb Streams)"] --> SK

    subgraph EDGE["Local Shed Edge (Offline-Safe)"]
        CV --> FUSE["Rule-Based Fusion\n(Dwell + Temp Delta)"]
        SK["AST-Isolated Safety Kernel\n(Zero cv2 Imports: CO/NH3/CO2/RH)"] --> FUSE
        FUSE --> SPOOL[("Persistent SQLite Outbox\n(15-min Idempotency Bucket)")]
    end

    SPOOL -->|Sync / Replay| IOT["AWS IoT Core\n(TelemetryIoTRule)"]
    IOT --> LAMBDA["AWS Lambda Handler\n(handlers.lambda_handlers)"]
    LAMBDA --> DDB[("Amazon DynamoDB\n(Conditional Dedup)")]
    FUSE -.->|Evidence PNG| S3[("Amazon S3\nAnnotated Heatmap")]
    LAMBDA --> SNS["Amazon SNS\nCritical Alerts"]
    LAMBDA --> SFN["AWS Step Functions\n(.waitForTaskToken:\nSupervisor → Farm Owner)"]
    DDB --> UI["10-Route AgriTech SaaS Console"]
```

---

## Screenshots

| Public Landing Page (`/`) | Mobile Responsive Dashboard (`390×844`) |
|---|---|
| ![Landing Page](docs/screenshots/v2_landing.png) | ![Mobile Dashboard](docs/screenshots/v2_mobile_dashboard.png) |

---

## Quickstart

### 1. Backend Tests (`pytest` + AST + Hypothesis 250 examples)
```powershell
cd backend
..\.venv\Scripts\python.exe -m pytest -v
```

### 2. AWS SAM IaC & Lambda Validation
```powershell
.venv\Scripts\python.exe infra\validate_infra.py
```

### 3. Frontend Build
```powershell
cd frontend
npm install
npm run build
```

### 4. Run Integrated Platform
```powershell
cd backend
..\.venv\Scripts\python.exe -m uvicorn pardasutra.api:create_app --factory --host 127.0.0.1 --port 8770
```
Open `http://127.0.0.1:8770`.

### 5. Deploy to Live AWS (`ap-south-1`)
```bash
cd infra
sam build --use-container
sam deploy --guided --region ap-south-1
```

---

## Key Documentation
- [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md) — Automated test, build, infra & E2E evidence
- [`docs/AWS_ARCHITECTURE.md`](docs/AWS_ARCHITECTURE.md) / [`docs/AWS_DEPLOYMENT.md`](docs/AWS_DEPLOYMENT.md) / [`docs/AWS_INTEGRATION_STATUS.md`](docs/AWS_INTEGRATION_STATUS.md)
- [`docs/INTELLIGENCE_AND_SENSOR_FUSION.md`](docs/INTELLIGENCE_AND_SENSOR_FUSION.md)
- [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md)
- [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md)

## Honest Disclosures
- **Simulated Data:** Demo telemetry, device heartbeats, and default overhead sequences are explicitly labeled **`DEMO DATA — NOT LIVE HARDWARE`**. Judges can upload real overhead `.jpg`/`.png` frames on `/monitoring`.
- **Safety Disclaimer:** Prototype thresholds are for **decision support only** — **NOT** a UL/EN-certified life-safety gas detector.
- **AWS Local Mode:** No live AWS credentials exist on this workstation; AWS SDK calls run locally via **`moto`** (`PARDASUTRA_AWS_MODE=moto`), while `infra/template.yaml` defines `Lambda`, `DynamoDB`, `S3`, `SNS`, `SQS`, `Step Functions`, `TelemetryIoTRule` (`AWS::IoT::TopicRule`), and `AlertProcessorErrorAlarm` (`AWS::CloudWatch::Alarm`).
- **AI Tool Disclosure:** Developed with **Antigravity** for architecture, scaffolding, and UI implementation; all tests, OpenCV analysis, AWS `moto` flows, and Playwright E2E checks were executed and verified directly.
