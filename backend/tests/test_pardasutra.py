"""Comprehensive TDD, AST isolation, Hypothesis fuzzing, AWS moto & API tests for PardaSutra."""

from __future__ import annotations

import ast
from pathlib import Path

from fastapi.testclient import TestClient
from hypothesis import given, settings
from hypothesis import strategies as st

from pardasutra.api import create_app
from pardasutra.cv_engine import analyze_overhead_sequence, generate_brooding_sequence
from pardasutra.models import AlertCategory, AlertSeverity, GasReading, ZoneReading
from pardasutra.offline_spool import OfflineEventSpool
from pardasutra.safety_kernel import evaluate_independent_gas_safety, fuse_behavior_and_environment
from pardasutra.scenarios import get_scenario_telemetry


def test_safety_kernel_has_zero_imports_from_cv_or_opencv():
    path = Path(__file__).resolve().parents[1] / "pardasutra" / "safety_kernel.py"
    tree = ast.parse(path.read_text(encoding="utf-8"))
    imports: list[str] = []
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            imports.extend(a.name for a in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module:
            imports.append(node.module)
    forbidden = [m for m in imports if "cv2" in m or "cv_engine" in m]
    assert forbidden == []


def test_benign_feed_rush_does_not_trigger_false_piling_alert():
    flock_age, zones, gas, ts = get_scenario_telemetry("benign_feed_rush")
    bg, frames, dwell = generate_brooding_sequence("benign_feed_rush")
    cv_res = analyze_overhead_sequence(scenario_id="benign_feed_rush", background=bg, frames=frames, dwell_by_zone=dwell)
    alerts = fuse_behavior_and_environment(
        shed_id="SHED-1",
        flock_age_days=flock_age,
        camera_occluded=cv_res.camera_occluded,
        zone_cv=cv_res.zones,
        zone_readings=zones,
        gas=gas,
        observed_at_utc=ts,
    )
    assert cv_res.zones["Z1"].occupancy_pct > 10.0
    assert cv_res.zones["Z1"].optical_flow > 2.5
    assert alerts == []


def test_cold_draft_z2_cluster_triggers_explainable_cold_alert():
    flock_age, zones, gas, ts = get_scenario_telemetry("cold_draft_cluster")
    bg, frames, dwell = generate_brooding_sequence("cold_draft_cluster")
    cv_res = analyze_overhead_sequence(scenario_id="cold_draft_cluster", background=bg, frames=frames, dwell_by_zone=dwell)
    alerts = fuse_behavior_and_environment(
        shed_id="SHED-1",
        flock_age_days=flock_age,
        camera_occluded=cv_res.camera_occluded,
        zone_cv=cv_res.zones,
        zone_readings=zones,
        gas=gas,
        observed_at_utc=ts,
    )
    cold = [a for a in alerts if a.category == AlertCategory.COLD_CLUSTERING_PRECURSOR]
    assert len(cold) == 1
    assert cold[0].zone_id == "Z2"
    assert "25.8" in cold[0].explanation_en


def test_occluded_camera_still_fires_independent_critical_co_alarm():
    flock_age, zones, gas, ts = get_scenario_telemetry("occluded_camera_co")
    bg, frames, dwell = generate_brooding_sequence("occluded_camera_co")
    cv_res = analyze_overhead_sequence(scenario_id="occluded_camera_co", background=bg, frames=frames, dwell_by_zone=dwell)
    alerts = fuse_behavior_and_environment(
        shed_id="SHED-1",
        flock_age_days=flock_age,
        camera_occluded=cv_res.camera_occluded,
        zone_cv=cv_res.zones,
        zone_readings=zones,
        gas=gas,
        observed_at_utc=ts,
    )
    co_alerts = [a for a in alerts if a.category == AlertCategory.CO_HAZARD]
    assert cv_res.camera_occluded is True
    assert len(co_alerts) == 1
    assert co_alerts[0].severity == AlertSeverity.CRITICAL
    assert co_alerts[0].independent_of_cv is True


@settings(max_examples=250, deadline=None)
@given(
    co=st.floats(min_value=0.0, max_value=200.0, allow_nan=False, allow_infinity=False),
    nh3=st.floats(min_value=0.0, max_value=100.0, allow_nan=False, allow_infinity=False),
    co2=st.floats(min_value=400.0, max_value=8000.0, allow_nan=False, allow_infinity=False),
    cam_occluded=st.booleans(),
)
def test_hypothesis_gas_safety_never_suppressed_by_camera_state(co: float, nh3: float, co2: float, cam_occluded: bool):
    gas = GasReading(co_ppm=co, nh3_ppm=nh3, co2_ppm=co2)
    zones = [ZoneReading(zone_id=z, temp_c=30.5, rh_pct=58.0) for z in ("Z1", "Z2", "Z3", "Z4")]
    alerts = fuse_behavior_and_environment(
        shed_id="SHED-HYP",
        flock_age_days=4,
        camera_occluded=cam_occluded,
        zone_cv={},
        zone_readings=zones,
        gas=gas,
    )
    if co >= 50.0:
        assert any(a.category == AlertCategory.CO_HAZARD and a.severity == AlertSeverity.CRITICAL for a in alerts)
    if nh3 >= 20.0:
        assert any(a.category == AlertCategory.NH3_HAZARD and a.severity == AlertSeverity.CRITICAL for a in alerts)
    if co2 >= 5000.0:
        assert any(a.category == AlertCategory.CO2_HAZARD and a.severity == AlertSeverity.CRITICAL for a in alerts)


def test_offline_sqlite_spool_is_idempotent():
    spool = OfflineEventSpool(":memory:")
    try:
        assert spool.enqueue("k1", {"a": 1}, "2026-12-19T20:00:00Z") is True
        assert spool.enqueue("k1", {"a": 1}, "2026-12-19T20:00:00Z") is False
        assert spool.count() == 1
        spool.ack("k1")
        assert spool.count() == 0
    finally:
        spool.close()


def test_api_offline_replay_dedup_s3_and_sfn_escalation(tmp_path):
    app = create_app(aws_mode="moto", spool_db_path=tmp_path / "spool.db")
    with TestClient(app) as client:
        # 1. Cold draft while OFFLINE -> buffered in SQLite spool
        r_off = client.post("/api/evaluate", json={"scenario_id": "cold_draft_cluster", "network_online": False})
        assert r_off.status_code == 200
        assert r_off.json()["pending_offline_events"] == 1

        # 2. Reconnect replay -> persists ONCE to DynamoDB + S3 + SNS
        rep1 = client.post("/api/spool/replay").json()
        assert rep1["replayed"] == 1
        assert rep1["deduped"] == 0

        # 3. Evaluate exact same cold draft online -> DynamoDB ConditionExpression deduplicates!
        client.post("/api/evaluate", json={"scenario_id": "cold_draft_cluster", "network_online": True})
        stats = client.get("/api/aws/stats").json()
        assert stats["ddb_alerts_count"] == 1
        assert len(stats["s3_evidence_keys"]) == 1
        assert stats["sns_published_count"] == 1

        # 4. Critical CO leak with camera occluded -> Step Functions Supervisor -> Owner escalation
        r_co = client.post("/api/evaluate", json={"scenario_id": "occluded_camera_co", "network_online": True})
        co_alert = next(a for a in r_co.json()["alerts"] if a["category"] == "CO_HAZARD")
        esc = client.post("/api/escalation/start", json={"alert_id": co_alert["alert_id"]}).json()
        assert esc["status"] == "WAITING_FOR_ACK"
        esc2 = client.post(f"/api/escalation/{esc['session_id']}/timeout").json()
        assert esc2["status"] == "ESCALATED_TO_OWNER"
        esc3 = client.post(f"/api/escalation/{esc['session_id']}/ack").json()
        assert esc3["status"] == "ACKNOWLEDGED"


def test_humidity_out_of_range_and_stale_age_trigger_warnings():
    zones = [
        ZoneReading(zone_id="Z1", temp_c=31.0, rh_pct=32.0, sensor_online=True, sensor_age_seconds=10),
        ZoneReading(zone_id="Z2", temp_c=31.0, rh_pct=58.0, sensor_online=True, sensor_age_seconds=250),
    ]
    gas = GasReading(co_ppm=1.0, nh3_ppm=2.0, co2_ppm=1200.0)
    alerts = evaluate_independent_gas_safety(
        shed_id="SHED-1",
        gas=gas,
        zone_readings=zones,
        flock_age_days=4,
    )
    cats = {a.category for a in alerts}
    assert AlertCategory.HUMIDITY_OUT_OF_RANGE in cats
    assert AlertCategory.SENSOR_FAULT in cats


def test_upload_real_image_endpoint_returns_heatmap(tmp_path):
    import base64
    import cv2
    import numpy as np

    img = np.full((240, 320, 3), 120, dtype=np.uint8)
    cv2.circle(img, (80, 60), 25, (245, 245, 245), -1)
    _, buf = cv2.imencode(".png", img)
    b64 = base64.b64encode(buf.tobytes()).decode("ascii")

    app = create_app(aws_mode="moto", spool_db_path=tmp_path / "upload_spool.db")
    with TestClient(app) as client:
        res = client.post("/api/upload/frame", json={"image_base64": b64})
        assert res.status_code == 200
        body = res.json()
        assert body["frame_source"] == "UPLOADED_IMAGE"
        assert body["zones"]["Z1"]["occupancy_pct"] > 5.0
        assert len(body["heatmap_png_base64"]) > 100


def test_farm_management_rest_routes_and_alert_lifecycle(tmp_path):
    app = create_app(aws_mode="moto", spool_db_path=tmp_path / "rest_spool.db")
    with TestClient(app) as client:
        farms = client.get("/api/farms")
        assert farms.status_code == 200
        assert len(farms.json()) >= 1
        assert farms.json()[0]["data_source"] == "DEMO_DATA"

        sheds = client.get("/api/sheds?farm_id=FARM-01")
        assert sheds.status_code == 200
        assert len(sheds.json()) >= 2

        zones = client.get("/api/zones?shed_id=SHED-01")
        assert zones.status_code == 200
        assert len(zones.json()) == 4

        devices = client.get("/api/devices?shed_id=SHED-01")
        assert devices.status_code == 200
        assert len(devices.json()) >= 4

        telemetry = client.get("/api/telemetry?shed_id=SHED-01&limit=12")
        assert telemetry.status_code == 200
        assert len(telemetry.json()) == 12

        behaviour = client.get("/api/behaviour?shed_id=SHED-01")
        assert behaviour.status_code == 200
        assert len(behaviour.json()) >= 1

        alerts = client.get("/api/alerts")
        assert alerts.status_code == 200
        items = alerts.json()
        assert len(items) >= 1
        aid = items[0]["alert_id"]

        ack = client.post(f"/api/alerts/{aid}/acknowledge")
        assert ack.status_code == 200
        assert ack.json()["status"] == "ACKNOWLEDGED"

        note = client.post(f"/api/alerts/{aid}/notes", json={"note": "Checked curtain latch", "author": "Manager"})
        assert note.status_code == 200
        assert any(n["note"] == "Checked curtain latch" for n in note.json()["notes"])

        res = client.post(f"/api/alerts/{aid}/resolve")
        assert res.status_code == 200
        assert res.json()["status"] == "RESOLVED"

        summary = client.get("/api/reports/summary?shed_id=SHED-01")
        assert summary.status_code == 200
        assert summary.json()["shed_id"] == "SHED-01"

        csv_res = client.get("/api/reports/export.csv?shed_id=SHED-01")
        assert csv_res.status_code == 200
        assert "text/csv" in csv_res.headers.get("content-type", "")
        assert "timestamp_utc" in csv_res.text

        # Non-existent alert returns 404
        assert client.post("/api/alerts/NO-SUCH-ALERT/acknowledge").status_code == 404


def test_weather_intelligence_and_mobile_sync_routes(tmp_path):
    app = create_app(aws_mode="moto", spool_db_path=tmp_path / "wx_spool.db")
    with TestClient(app) as client:
        adv = client.get("/api/weather/advisories")
        assert adv.status_code == 200
        assert adv.json()["status"] == "NOT_CONFIGURED"

        # Trigger upcoming cold demo scenario -> creates weather pre-alert visible in mobile & desktop
        demo = client.post("/api/weather/demo/upcoming_cold")
        assert demo.status_code == 200
        assert demo.json()["risk"]["is_official_government_warning"] is False

        wx_alerts = client.get("/api/weather/alerts").json()
        assert len(wx_alerts) >= 1

        notifs = client.get("/api/notifications").json()
        assert len(notifs) >= 1
        nid = notifs[0]["notification_id"]
        assert client.patch(f"/api/notifications/{nid}/read").json()["read"] is True

        ov = client.get("/api/mobile/overview")
        assert ov.status_code == 200
        assert "weather" in ov.json() and "risk" in ov.json()

        # Update farm weather settings
        put_res = client.put(
            "/api/farms/FARM-01/weather-settings",
            json={"city": "Karnal", "latitude": 29.6857, "longitude": 76.9905},
        )
        assert put_res.status_code == 200
        assert put_res.json()["city"] == "Karnal"

        # Independent CO alert fires regardless of weather
        co_demo = client.post("/api/weather/demo/independent_co")
        assert co_demo.status_code == 200
        alerts = client.get("/api/alerts").json()
        assert any(a["category"] == "CO_HAZARD" and a["severity"] == "CRITICAL" for a in alerts)


def test_live_alert_source_device_mapping(tmp_path):
    from pardasutra.store import DemoFarmStore

    store = DemoFarmStore()
    cases = [
        ("ALT-T-CO", "SHED-1", "SHED", "CO_HAZARD", True, False, "ZE07-CO-01"),
        ("ALT-T-NH3", "SHED-1", "SHED", "NH3_HAZARD", True, False, "ZE03-NH3-01"),
        ("ALT-T-CO2", "SHED-1", "SHED", "CO2_HAZARD", True, False, "SCD41-CO2-01"),
        ("ALT-T-CAM", "SHED-1", "SHED", "CAMERA_OCCLUDED", False, True, "CAM-01"),
        ("ALT-T-GASF", "SHED-1", "SHED", "SENSOR_FAULT", True, False, "ZE07-CO-01 / ZE03-NH3-01"),
        ("ALT-T-ZF3", "SHED-1", "Z3", "SENSOR_FAULT", True, False, "SHT31-01C"),
        ("ALT-T-RH2", "SHED-2", "Z2", "HUMIDITY_OUT_OF_RANGE", True, False, "SHT31-02B"),
        ("ALT-T-COLD", "SHED-1", "Z2", "COLD_CLUSTERING_PRECURSOR", False, True, "CAM-01 + SHT31-01B"),
        ("ALT-T-WXPRE", "SHED-01", "ALL", "WEATHER_PRE_ALERT", True, False, "WEATHER_FORECAST"),
        ("ALT-T-WXIND", "SHED-01", "B", "WEATHER_INDOOR_TEMP", True, False, "WEATHER_FORECAST + SHT31-01B"),
        ("ALT-T-WXCMB", "SHED-01", "B", "COMBINED_ENV_BEHAVIOUR", False, True, "WEATHER_FORECAST + CAM-01 + SHT31-01B"),
    ]
    for aid, shed_id, zone_id, category, indep, cam, expected_source in cases:
        store.register_live_alert(
            {
                "alert_id": aid,
                "shed_id": shed_id,
                "zone_id": zone_id,
                "category": category,
                "severity": "WARNING",
                "title_en": category,
                "explanation_en": "test",
                "action_en": "inspect",
                "observed_at_utc": "2026-12-20T00:00:00Z",
                "independent_of_cv": indep,
                "triggered_by_camera": cam,
            }
        )
        saved = next(a for a in store.list_alerts() if a["alert_id"] == aid)
        assert saved["source_device"] == expected_source, f"{aid}: expected {expected_source}, got {saved['source_device']}"

    # Verify via live FastAPI scenario evaluation
    app = create_app(aws_mode="moto", spool_db_path=tmp_path / "src_spool.db")
    with TestClient(app) as client:
        r_fault = client.post("/api/evaluate", json={"scenario_id": "sensor_fault_offline", "network_online": True})
        assert r_fault.status_code == 200
        fault_alert = next(
            a for a in client.get("/api/alerts").json() if a["category"] == "SENSOR_FAULT" and a["zone_id"] == "Z3"
        )
        assert fault_alert["source_device"] == "SHT31-01C"

        r_co = client.post("/api/evaluate", json={"scenario_id": "occluded_camera_co", "network_online": True})
        assert r_co.status_code == 200
        alerts = client.get("/api/alerts").json()
        assert next(a for a in alerts if a["category"] == "CO_HAZARD" and a["alert_id"].startswith("ALT-CO-"))["source_device"] == "ZE07-CO-01"
        assert next(a for a in alerts if a["category"] == "NH3_HAZARD")["source_device"] == "ZE03-NH3-01"
        assert next(a for a in alerts if a["category"] == "CO2_HAZARD")["source_device"] == "SCD41-CO2-01"
        assert next(a for a in alerts if a["category"] == "CAMERA_OCCLUDED")["source_device"] == "CAM-01"


def test_evaluate_uses_normalized_shed_and_zone_display_labels(tmp_path):
    app = create_app(aws_mode="moto", spool_db_path=tmp_path / "label_spool.db")
    with TestClient(app) as client:
        r_fault = client.post("/api/evaluate", json={"scenario_id": "sensor_fault_offline", "network_online": True})
        assert r_fault.status_code == 200
        body = r_fault.json()
        assert body["shed_id"] == "SHED-01"
        fault = next(a for a in body["alerts"] if a["category"] == "SENSOR_FAULT")
        assert fault["shed_id"] == "SHED-01"
        assert fault["zone_id"] == "Z3"
        assert "Zone C" in fault["title_en"]
        assert "Z3" not in fault["title_en"]
        assert "ज़ोन C" in fault["title_hi"]

        r_cold = client.post("/api/evaluate", json={"scenario_id": "cold_draft_cluster", "network_online": True})
        assert r_cold.status_code == 200
        cold = next(a for a in r_cold.json()["alerts"] if a["category"] == "COLD_CLUSTERING_PRECURSOR")
        assert cold["shed_id"] == "SHED-01"
        assert cold["zone_id"] == "Z2"
        assert "Zone B" in cold["title_en"]
        assert "Z2" not in cold["title_en"]
        assert "ज़ोन B" in cold["title_hi"]

        scenarios = client.get("/api/scenarios").json()
        titles = " ".join(s["title"] for s in scenarios)
        assert "Zone A" in titles and "Zone B" in titles and "Zone C" in titles
        assert "Z1" not in titles and "Z2" not in titles and "Z3" not in titles

