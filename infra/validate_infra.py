"""Structural & runtime validator for PardaSutra AWS SAM template, Lambda handler & ASL."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import yaml

INFRA_DIR = Path(__file__).resolve().parent
BACKEND_DIR = INFRA_DIR.parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from handlers.lambda_handlers import alert_processor_handler


def _loader():
    loader = yaml.SafeLoader
    for tag in ("!Ref", "!Sub", "!GetAtt"):
        loader.add_constructor(
            tag,
            lambda l, node: {tag: l.construct_scalar(node) if isinstance(node, yaml.ScalarNode) else None},
        )
    return loader


def main() -> None:
    assert (BACKEND_DIR / "requirements.txt").exists(), "Missing backend/requirements.txt"
    asl = json.loads((INFRA_DIR / "state_machine.asl.json").read_text(encoding="utf-8"))
    assert asl["StartAt"] == "NotifyShedSupervisor"
    assert asl["States"]["NotifyShedSupervisor"]["Resource"].endswith("sqs:sendMessage.waitForTaskToken")
    assert any(c["Next"] == "EscalateFarmOwner" for c in asl["States"]["NotifyShedSupervisor"]["Catch"])

    sam = yaml.load((INFRA_DIR / "template.yaml").read_text(encoding="utf-8"), Loader=_loader())
    for res in (
        "AlertProcessorFunction",
        "AlertsTable",
        "EvidenceBucket",
        "CriticalAlertsTopic",
        "EscalationQueue",
        "EscalationStateMachine",
    ):
        assert res in sam["Resources"], f"Missing SAM resource: {res}"
    assert sam["Resources"]["AlertProcessorFunction"]["Properties"]["Handler"] == "handlers.lambda_handlers.alert_processor_handler"

    # Execute actual Lambda (event, context) handler against CO spike payload
    resp = alert_processor_handler(
        {
            "body": json.dumps(
                {
                    "shed_id": "SHED-1",
                    "flock_age_days": 4,
                    "gas_reading": {"co_ppm": 60.0, "nh3_ppm": 5.0, "co2_ppm": 1800.0},
                    "zone_readings": [{"zone_id": "Z1", "temp_c": 30.5, "rh_pct": 58.0}],
                    "persist": False,
                }
            )
        },
        None,
    )
    assert resp["statusCode"] == 200
    body = json.loads(resp["body"])
    assert body["alert_count"] >= 1
    assert any(a["category"] == "CO_HAZARD" and a["severity"] == "CRITICAL" for a in body["alerts"])
    print("PARDASUTRA_INFRA_VALID: SAM template, requirements.txt, ASL & Lambda handler HTTP 200 verified")


if __name__ == "__main__":
    main()
