# Weather Intelligence AWS Architecture

```
EventBridge Hourly Schedule (rate(1 hour))
  → AWS Lambda (WeatherIngestFunction)
    → Open-Meteo Forecast API (configured farm lat/lon)
    → PardaSutra Rule-Based Cold-Weather Risk Assessment
    → Amazon DynamoDB (WeatherForecastsTable w/ TTL + AlertsTable)
    → Amazon SNS (CriticalAlertsTopic — requires real opt-in)
    → API Gateway → /api/weather/*, /api/notifications, /api/mobile/overview
```

- All existing SAM resources (`AlertProcessorFunction`, `TelemetryIoTRule`, `AlertProcessorErrorAlarm`, `S3`, `SQS`, `Step Functions`) are preserved untouched in `infra/template.yaml`.
- Added: `WeatherForecastsTable` (`AWS::DynamoDB::Table` with `expires_at` TTL) and `WeatherIngestFunction` (`AWS::Serverless::Function` with `HourlyWeatherSchedule`).
- Note: Local runtime executes against `moto` (`PARDASUTRA_AWS_MODE=moto`) because no live AWS credentials are present on this workstation.
