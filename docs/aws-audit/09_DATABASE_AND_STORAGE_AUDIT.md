# 09 — Database & Storage Audit

| Data Category | Current Local Storage | Defined AWS Storage | Gap |
|---|---|---|---|
| User accounts | None | None | Add Cognito User Pool |
| Farms, Sheds, Zones, Devices | RAM (`DemoFarmStore`) | None | Add DynamoDB entity table(s) |
| Sensor telemetry (24h) | RAM (`DemoFarmStore`) | None | Add DynamoDB time-series table w/ TTL (or Timestream) |
| Behaviour events | RAM (`DemoFarmStore`) | None | Persist in DynamoDB |
| Alerts & incidents | RAM + `moto` DynamoDB | `AlertsTable` (`pk` hash key) | Add GSI for status/shed queries & wire FastAPI |
| Weather forecasts | RAM 15-min cache (`weather.py`) | `WeatherForecastsTable` (`farm_id`, `forecast_ts`, TTL) | Wire `WeatherIngestFunction` |
| Offline queue | SQLite `backend/data/offline_spool.db` | Intended edge-local buffer | Keep on edge gateway |
| Camera evidence PNGs | Base64 + `moto` S3 | `EvidenceBucket` (AES256) | Add lifecycle expiration & pre-signed URLs |
| CSV reports | Generated on-the-fly | None | Optionally archive in S3 |
