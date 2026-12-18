# PardaSutra — REST API Documentation (`docs/API_DOCUMENTATION.md`)

Base URL (local): `http://127.0.0.1:8770`

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service status, AWS mode (`moto`/`live`), offline queue count, data source label |
| `GET` | `/api/farms` | Farm registry (`PardaSutra Demonstration Farm`, `DEMO DATA — NOT LIVE HARDWARE`) |
| `GET` | `/api/sheds?farm_id=...` | Sheds (`Shed 01`, `Shed 02`) with status, bird count, zone count |
| `GET` | `/api/zones?shed_id=...` | Zone grid (`A`–`D`) mapping cameras, sensors, current temp/RH, chick distribution & alerts |
| `GET` | `/api/devices?shed_id=...` | Complete device/sensor inventory (cameras, SHT31, ZE07-CO, ZE03-NH3, SCD41, Edge Gateway) |
| `GET` | `/api/telemetry?shed_id=...&zone_id=...&limit=24` | Deterministic 24h time-series telemetry (`temp_c`, `rh_pct`, `co_ppm`, `nh3_ppm`, `co2_ppm`, `occupancy_pct`, `movement_index`) |
| `GET` | `/api/behaviour?shed_id=...` | Behaviour event log & correlation observations (explicit uncertainty tags) |
| `GET` | `/api/alerts?severity=...&status=...` | Alert & incident queue combining deterministic farm incidents + live evaluated alerts |
| `POST` | `/api/alerts/{alert_id}/acknowledge` | Marks alert `ACKNOWLEDGED` and appends audit trail entry |
| `POST` | `/api/alerts/{alert_id}/resolve` | Marks alert `RESOLVED` and appends audit trail entry |
| `POST` | `/api/alerts/{alert_id}/notes` | Appends incident note (`{"note": "...", "author": "..."}`) to audit trail |
| `GET` | `/api/incidents` | Alias returning alerts with incident timeline & notes |
| `GET` | `/api/reports/summary?shed_id=...` | Daily summary, uptime %, alert counts by severity, zone snapshots |
| `GET` | `/api/reports/export.csv?shed_id=...` | Downloads real CSV export (`text/csv`) of shed telemetry & alert summary |
| `GET` | `/api/scenarios` | Preserved live OpenCV / Gas Safety evaluation scenarios |
| `POST` | `/api/evaluate` | Preserved real OpenCV + AST-isolated safety kernel + SQLite spool / AWS pipeline runner |
| `POST` | `/api/upload/frame` | Real `.jpg`/`.png` overhead poultry photo upload → 4-zone occupancy heatmap |
| `POST` | `/api/spool/replay` | Replays durable SQLite outbox into DynamoDB/S3/SNS idempotently |
| `POST` | `/api/escalation/start` | Starts AWS Step Functions `.waitForTaskToken` (`SHED_SUPERVISOR` → `FARM_OWNER`) |
| `POST` | `/api/escalation/{id}/timeout` | Triggers ASL `Catch SupervisorTimeout` escalation to `FARM_OWNER` |
| `POST` | `/api/escalation/{id}/ack` | Completes active task token (`SUCCEEDED`) |
| `GET` | `/api/aws/stats` | Live AWS pipeline counts (`DynamoDB`, `S3`, `SNS`, `SQS/SFN`, `Offline Spool`) |
