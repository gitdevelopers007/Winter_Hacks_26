"""Thin AWS Lambda adapter entrypoints matching (event, context) for SAM deployment."""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from typing import Any

from pardasutra.aws_pipeline import PardaSutraAwsPipeline
from pardasutra.models import GasReading, ZoneReading
from pardasutra.safety_kernel import evaluate_independent_gas_safety

_PIPELINE: PardaSutraAwsPipeline | None = None


def _get_pipeline() -> PardaSutraAwsPipeline:
    global _PIPELINE
    if _PIPELINE is None:
        _PIPELINE = PardaSutraAwsPipeline(mode=os.getenv("PARDASUTRA_AWS_MODE", "moto"))  # type: ignore[arg-type]
    return _PIPELINE


def alert_processor_handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    """Evaluate incoming gas/zone telemetry independently of camera state and persist alerts."""
    raw_body = event.get("body")
    payload = json.loads(raw_body) if isinstance(raw_body, str) else event
    shed_id = str(payload.get("shed_id", "SHED-1"))
    flock_age_days = int(payload.get("flock_age_days", 4))
    gas = GasReading.model_validate(payload["gas_reading"])
    zones = [ZoneReading.model_validate(z) for z in payload.get("zone_readings", [])]
    ts = datetime.now(timezone.utc)
    alerts = evaluate_independent_gas_safety(
        shed_id=shed_id,
        gas=gas,
        zone_readings=zones,
        flock_age_days=flock_age_days,
        observed_at_utc=ts,
    )
    bucket_15m = ts.strftime("%Y%m%d%H") + f"{(ts.minute // 15) * 15:02d}"
    persist_enabled = bool(payload.get("persist", False))
    if persist_enabled and alerts:
        pipe = _get_pipeline()
        for alert in alerts:
            idem_key = f"{shed_id}#{alert.zone_id}#{alert.category.value}#{bucket_15m}"
            pipe.persist_alert_idempotent(idempotency_key=idem_key, alert=alert)

    return {
        "statusCode": 200,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps(
            {
                "shed_id": shed_id,
                "alert_count": len(alerts),
                "alerts": [a.model_dump(mode="json") for a in alerts],
            }
        ),
    }


def lambda_handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    """Scheduled EventBridge handler for hourly weather ingestion & risk persistence."""
    import boto3
    from pardasutra.store import DemoFarmStore
    from pardasutra.weather import WeatherService

    store = DemoFarmStore()
    weather = WeatherService(store)
    farm_id = str((event or {}).get("farm_id", "FARM-01"))
    forecast = weather.get_forecast(farm_id=farm_id)
    now = datetime.now(timezone.utc)
    expires_at = int(now.timestamp()) + 7 * 24 * 3600

    weather_table = os.getenv("WEATHER_TABLE")
    if weather_table:
        ddb = boto3.client("dynamodb", region_name=os.getenv("AWS_REGION", "ap-southeast-2"))
        ddb.put_item(
            TableName=weather_table,
            Item={
                "farm_id": {"S": farm_id},
                "forecast_ts": {"S": now.isoformat()},
                "expires_at": {"N": str(expires_at)},
                "source": {"S": str(forecast.get("data_source", "UNKNOWN"))},
                "payload": {"S": json.dumps(forecast, default=str)},
            },
        )

    return {
        "statusCode": 200,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps({"farm_id": farm_id, "forecast_ts": now.isoformat(), "stored": bool(weather_table)}),
    }
