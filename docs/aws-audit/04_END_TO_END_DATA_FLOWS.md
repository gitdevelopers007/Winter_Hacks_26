# 04 — End-to-End Data Flows (Current Local State)

```mermaid
flowchart LR
    U[Browser] --> FE[React/Vite SPA]
    FE -->|/api/*| API[Local FastAPI Backend]
    API --> STORE[In-Memory DemoFarmStore]
    API --> CV[Local OpenCV cv_engine.py]
    API --> WX[Open-Meteo API / Cache / Demo]
    API --> SPOOL[Local SQLite offline_spool.db]
    API --> MOTO[boto3 -> moto in-memory AWS]
```

- **Workflow A (Website loading):** Browser fetches built `frontend/dist` from local FastAPI (`http://127.0.0.1:8770`) and calls `/api/farms`, `/api/zones`, `/api/alerts`, `/api/telemetry`.
- **Workflow B (Sensor telemetry):** Simulated deterministically in `DemoFarmStore` and `scenarios.py`. No physical MQTT sensor publishes to AWS IoT Core yet.
- **Workflow C (Camera / CV):** Runs in local Python (`cv_engine.py`) using OpenCV on synthetic sequences or user-uploaded JPG/PNG (`POST /api/upload/frame`).
- **Workflow D (Alerts):** Safety kernel evaluates rules → `offline_spool.db` (if offline) → `boto3` into `moto` (DynamoDB/S3/SNS/SQS/Step Functions) → synced in `DemoFarmStore` to both desktop and `/mobile-preview`.
- **Workflow E (Weather):** Local FastAPI fetches live **Open-Meteo** (free, no key) with 15-min RAM cache, falls back to demo scenario if unreachable. **Not yet wired to `WeatherForecastsTable` or EventBridge.**
- **Workflow F (Mobile preview):** Shares `/api/mobile/overview` & `/api/alerts` with desktop; OS push banner is purely client-side simulation.
