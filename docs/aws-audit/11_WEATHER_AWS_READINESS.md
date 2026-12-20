# 11 — Weather Intelligence AWS Readiness Audit

- **Provider:** **Open-Meteo** (`https://api.open-meteo.com/v1/forecast`, CC-BY 4.0 attribution, free non-commercial tier, **no API key needed**, zero secrets exposed in frontend!).
- **Official Advisories:** **IMD** (`https://api.imd.gov.in`) is honestly marked `NOT_CONFIGURED` (requires registration). No fake government warnings are shown.
- **Where Requests Run Today:** Backend FastAPI (`backend/pardasutra/weather.py`) with 15-min RAM cache + deterministic fallback demo scenario.
- **AWS Gap:** `infra/template.yaml:108-146` defines `WeatherForecastsTable` (DynamoDB + TTL) and `WeatherIngestFunction` (`rate(1 hour)` EventBridge schedule), **but**:
  1. `handlers.lambda_handlers.lambda_handler` does not exist yet!
  2. `WeatherIngestFunction` lacks `DynamoDBCrudPolicy`, `SNSPublishMessagePolicy`, and `PARDASUTRA_AWS_MODE: live`.
  3. `weather.py` does not yet persist snapshots into DynamoDB.
