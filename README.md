# PardaSutra — Winter Brooding Behavior & Independent Gas Safety System

> **WeMakeDevs × AWS Winter Hacks 2026 (Bharat Builds Tour)** — Explainable Days 1–14 winter brooding early-warning system combining **4-zone OpenCV density + Farnebäck optical flow**, **independent Aviagen/Cobb gas safety (`CO`, `NH₃`, `CO₂`, `RH`)**, **durable offline SQLite spooling**, **AWS (`DynamoDB`, `S3`, `SNS`, `SQS`, `Step Functions .waitForTaskToken`)**, and a **100% bilingual English / हिंदी Farmer Console**.

![PardaSutra Cold Draft Alert](docs/screenshots/01_cold_draft_z2_alert.png)

---

## Why PardaSutra Exists (Honest Problem & Competitor Positioning)

During North Indian winter brooding (Days 1–14), curtains (*parda*) are sealed to keep chicks warm (`~30–32°C`), creating two deadly risks:
1. **Localized cold drafts:** A central thermometer reads normal while a curtain leak drives chicks into one corner with collapsing movement.
2. **Silent heater CO buildup:** Malfunctioning coal/gas/diesel brooders emit odorless **carbon monoxide (CO)** regardless of camera visibility.

> **Honest Competitor Disclosure:** PardaSutra does **not** claim *"no competitors exist."* Direct and adjacent commercial systems include **Farm4AI (Italy)**, **Lagaam — Poultry Farm AI (India)**, **FLOX (`flox.ai`, UK, patent `WO2023286031A1`)**, **Fancom eYeNamic + Lumina (NL)**, **Faromatics ChickenBoy (AGCO)**, and **Livestockify (India)**.  
> **PardaSutra's narrow wedge:** (1) Explainable **zone-persistence × multi-zone temperature correlation** suppressing high-motion feeding rushes, (2) an **AST-isolated independent gas life-safety kernel** (CO/NH₃/CO₂ never gated by the camera), and (3) **offline-first bilingual Hindi/English farmer UX** targeting Indian SMB brooding economics.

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

    SPOOL -->|Sync / Replay| LAMBDA["AWS Lambda Handler\n(handlers.lambda_handlers)"]
    LAMBDA --> DDB[("Amazon DynamoDB\n(Conditional Dedup)")]
    FUSE -.->|Evidence PNG| S3[("Amazon S3\nAnnotated Heatmap")]
    LAMBDA --> SNS["Amazon SNS\nCritical Alerts"]
    LAMBDA --> SFN["AWS Step Functions\n(.waitForTaskToken:\nSupervisor → Farm Owner)"]
    DDB --> UI["Bilingual EN/हिंदी Farmer Console"]
```

---

## Screenshots

| Benign Feed Rush Suppressed (No False Alarm) | Occluded Camera + Independent CO 55 ppm + SFN Escalation |
|---|---|
| ![Feed Rush Suppressed](docs/screenshots/02_benign_feed_rush_suppressed.png) | ![CO Escalation](docs/screenshots/03_occluded_co_and_sfn_escalation.png) |

---

## Quickstart

### Prerequisites
- Python **3.13+** (with `opencv-python` / `numpy`)
- Node.js **20+**

### 1. Backend Setup & Tests
```powershell
cd backend
..\.venv\Scripts\python.exe -m pytest -v
```

### 2. Frontend Build
```powershell
cd frontend
npm install
npm run build
```

### 3. Run Integrated Farmer Console
```powershell
cd backend
..\.venv\Scripts\python.exe -m uvicorn pardasutra.api:app --host 127.0.0.1 --port 8770
```
Open `http://127.0.0.1:8770`.

### 4. Validate AWS SAM IaC & Lambda Handler + Playwright E2E
```powershell
.\.venv\Scripts\python.exe infra\validate_infra.py
python tests_e2e\test_playwright_pardasutra.py
```

### 5. Deploy to Live AWS (`ap-south-1`)
```bash
cd infra
sam build --use-container
sam deploy --guided --region ap-south-1
```

---

## Honest Disclosures (Mandatory Transparency)
- **Simulated Sensors & Demo Video:** Sensor readings (`SHT31`, `SCD41`, `ZE03-NH3`, `ZE07-CO`) are explicitly labeled **simulated** following **Aviagen (Ross) & Cobb-Vantress** brooding targets. Default multi-frame clips are **synthetic overhead demo sequences** (tagged `SYNTHETIC DEMO VIDEO`); judges can also click **`Upload Shed Photo`** (`POST /api/upload/frame`) to run live OpenCV occupancy heatmaps on real `.jpg`/`.png` poultry images.
- **Safety Disclaimer:** Prototype thresholds are for **decision support only** — **NOT** a UL/EN-certified life-safety gas detector.
- **AWS Local Mode:** Runs real `boto3` SDK calls via `moto` (`PARDASUTRA_AWS_MODE=moto`) locally because this workstation has no AWS CLI / SAM CLI / Docker credentials; SAM IaC (`infra/template.yaml`) and `(event, context)` Lambda adapter (`backend/handlers/lambda_handlers.py`) are verified for cloud parity.
- **AI Tool Disclosure:** Developed with **Antigravity** (research synthesis, architecture review, TDD scaffolding, UI polish) with all tests, OpenCV analysis, AWS `moto` flows, and Playwright E2E checks deterministically executed and verified.
