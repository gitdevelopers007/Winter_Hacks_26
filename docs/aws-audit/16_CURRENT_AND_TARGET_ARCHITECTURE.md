# 16 — Current vs. Target Online Architecture

## Current Local Architecture (Verified Today)
```mermaid
flowchart LR
    B[Browser] --> F["FastAPI Localhost :8770\n(serves frontend/dist)"]
    F --> S["DemoFarmStore (RAM)\n+ SQLite offline_spool.db"]
    F --> CV["OpenCV cv_engine.py"]
    F --> WX["Open-Meteo / Cache / Demo"]
    F --> M["boto3 -> moto (In-Memory AWS)"]
```

## Target Online AWS Architecture
```mermaid
flowchart LR
    U[Farmer Browser] --> AMP["AWS Amplify / S3+CloudFront\n(HTTPS Frontend)"]
    AMP -->|VITE_API_BASE_URL| API["FastAPI on App Runner / ECS\n+ Cognito JWT Auth"]
    IOT["Sensors (ESP32 / Pi 5)"] -->|MQTT TLS| CORE["AWS IoT Core\nTelemetryIoTRule"]
    EB["EventBridge\n(rate 1 hour)"] --> WL["WeatherIngestFunction\n(Lambda)"]
    CORE --> AL["AlertProcessorFunction\n(Lambda)"]
    WL --> WT[("DynamoDB\nWeatherForecastsTable (TTL)")]
    AL --> AT[("DynamoDB\nAlertsTable")]
    API --> AT
    API --> WT
    API --> S3[("S3 EvidenceBucket\n(AES256)")]
    AL --> SNS["Amazon SNS\n(Email / SMS Opt-in)"]
    AL --> SFN["Step Functions\n(.waitForTaskToken)"]
    AL --> CW["CloudWatch Logs & Alarms"]
    WL --> CW
```
