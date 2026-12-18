# PardaSutra — System Architecture (`docs/ARCHITECTURE.md`)

```mermaid
flowchart LR
    subgraph EDGE["Poultry Shed Edge Layer"]
        CAM["Overhead Cameras\n(Demo Sequences / Uploaded JPG-PNG)"] --> CV["cv_engine.py\nOpenCV 4-Zone Density + Farneback Flow"]
        SENS["Environmental Sensors\n(SHT31 T/RH, ZE07-CO, ZE03-NH3, SCD41 CO2)"] --> SK["safety_kernel.py\nAST-Isolated Independent Safety Rules"]
        CV --> FUSE["Rule-Based Fusion\n(Dwell + Temp Delta)"]
        SK --> FUSE
        FUSE --> SPOOL[("offline_spool.py\nPersistent SQLite Outbox")]
    end

    subgraph CLOUD["AWS Serverless & Storage Layer (SAM IaC + moto Local Parity)"]
        IOT["AWS IoT Core / API Gateway"] --> LAMBDA["handlers/lambda_handlers.py\nalert_processor_handler"]
        LAMBDA --> DDB[("Amazon DynamoDB\nConditional Dedup Alerts")]
        FUSE -.-> S3[("Amazon S3\nEvidence Heatmap PNGs")]
        LAMBDA --> SNS["Amazon SNS\nCritical Alerts"]
        LAMBDA --> SFN["AWS Step Functions\n.waitForTaskToken\nSupervisor → Farm Owner"]
        LAMBDA --> CW["Amazon CloudWatch\nLogs & Alarms"]
    end

    subgraph WEB["PardaSutra Web Application (FastAPI + React 19 SaaS)"]
        API["api.py REST Plane\n/api/farms /sheds /zones /devices\n/telemetry /behaviour /alerts /incidents /reports"]
        UI["10-Route Light-Theme AgriTech UI\nRecharts • Lucide • EN/हिंदी • Responsive"]
    end

    SPOOL --> API
    API --> DDB
    API --> UI
```

## Module Ownership & Boundaries
- **`backend/pardasutra/safety_kernel.py`:** Pure domain safety rules (Aviagen/Cobb thresholds); **zero `cv2` imports** enforced by AST unit test.
- **`backend/pardasutra/cv_engine.py`:** OpenCV occupancy density, Farnebäck optical flow, lens-occlusion detection, heatmap PNG rendering, and real uploaded-image processing.
- **`backend/pardasutra/store.py`:** Deterministic demo farm repository (**`PardaSutra Demonstration Farm`**, Shed 01 & Shed 02, Zones A–D, 24h time-series telemetry, devices, behaviour events, alert lifecycle with Acknowledge / Resolve / Incident Notes audit trail, and CSV export builder).
- **`backend/pardasutra/aws_pipeline.py` & `infra/`:** Preserved DynamoDB, S3, SNS, SQS, Step Functions `.waitForTaskToken`, CloudWatch log/alarm definitions, and valid `(event, context)` Lambda adapter.
- **`frontend/src/`:** Modular React 19 + TypeScript + Recharts + React Router 10-route light-theme AgriTech SaaS platform.
