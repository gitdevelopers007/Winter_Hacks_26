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
