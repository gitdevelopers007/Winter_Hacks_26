# 10 — IoT & Camera Readiness Audit

## Current Reality
- **Physical sensors:** **None connected.** All `SHT31`, `ZE07-CO`, `ZE03-NH3`, `SCD41` readings are simulated (`DemoFarmStore` / `scenarios.py`).
- **AWS IoT Core:** `TelemetryIoTRule` (`SELECT * FROM 'pardasutra/+/+/telemetry'`) is defined in `infra/template.yaml:81-89`, but no IoT Thing, X.509 certificate, policy, or MQTT publisher script exists yet.
- **Camera & CV:** OpenCV (`backend/pardasutra/cv_engine.py`) runs **locally inside Python** on synthetic sequences or user-uploaded `.jpg`/`.png` files (`POST /api/upload/frame`).

## Hardware-to-AWS Path (When Ready)
`Sensor (SHT31 / ZE07-CO / SCD41) → ESP32 / Raspberry Pi Edge → MQTT over TLS (X.509 Cert) → AWS IoT Core → TelemetryIoTRule → AlertProcessorFunction (Lambda) → DynamoDB + SNS → Dashboard`

*Keep CV processing on the local edge gateway (Raspberry Pi 5) and upload only compact JSON telemetry + compressed evidence PNG snapshots to S3 — never stream continuous raw video to the cloud.*
