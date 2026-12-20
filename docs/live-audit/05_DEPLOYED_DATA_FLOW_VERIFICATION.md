# 05 — Deployed Data Flow Verification

```mermaid
flowchart LR
    U[Visitor Browser] --> AMP["AWS Amplify Hosting (CloudFront)\nhttps://pardasutra.amplify.app/"]
    AMP -->|"GET /dashboard, /weather, ..."| F404["HTTP 404 (Missing SPA Rewrite)"]
    AMP -->|"SPA fetch (VITE_API_BASE_URL)"| BE["FastAPI Host\nhttps://54-252-42-215.sslip.io"]
    BE -->|"Core /api/* (200 OK)"| MOTO["DemoFarmStore + OpenCV + moto AWS"]
    BE -->|"/api/weather/*, /api/mobile/overview"| B404["HTTP 404 Not Found (Older Backend)"]
```

- **Farm Overview, Temp, Humidity, CO, Chicks, Devices, Alerts:** Served from hosted FastAPI (`DemoFarmStore` + `moto` in-memory AWS). Explicitly labeled `DEMO DATA — NOT LIVE HARDWARE`.
- **Behaviour / CV Heatmap:** Real OpenCV inference running on hosted FastAPI (`102.5ms`, 763 KB PNG base64).
- **Weather Forecast & Mobile Overview:** **Broken on live site** (`404 {"detail":"Not Found"}` from older backend).
- **External Notifications (Email / SMS / Push):** Not active (`moto` SNS only; mobile push banner is client-side simulation).
- **Authentication:** Not implemented.
