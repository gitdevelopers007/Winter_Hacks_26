"""Structural validator for PardaSutra AWS SAM template & Step Functions ASL."""

from __future__ import annotations

import json
from pathlib import Path

import yaml

INFRA_DIR = Path(__file__).resolve().parent


def _loader():
    loader = yaml.SafeLoader
    for tag in ("!Ref", "!Sub", "!GetAtt"):
        loader.add_constructor(tag, lambda l, node: {tag: l.construct_scalar(node) if isinstance(node, yaml.ScalarNode) else None})
    return loader


def main() -> None:
    asl = json.loads((INFRA_DIR / "state_machine.asl.json").read_text(encoding="utf-8"))
    assert asl["StartAt"] == "NotifyShedSupervisor"
    assert asl["States"]["NotifyShedSupervisor"]["Resource"].endswith("sqs:sendMessage.waitForTaskToken")
    assert any(c["Next"] == "EscalateFarmOwner" for c in asl["States"]["NotifyShedSupervisor"]["Catch"])

    sam = yaml.load((INFRA_DIR / "template.yaml").read_text(encoding="utf-8"), Loader=_loader())
    for res in ("AlertProcessorFunction", "AlertsTable", "EvidenceBucket", "CriticalAlertsTopic", "EscalationQueue", "EscalationStateMachine"):
        assert res in sam["Resources"], f"Missing SAM resource: {res}"
    print("PARDASUTRA_INFRA_VALID: SAM template + Step Functions ASL verified")


if __name__ == "__main__":
    main()
