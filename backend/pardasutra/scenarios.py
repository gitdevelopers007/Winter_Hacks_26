"""Deterministic winter brooding scenarios with transparently labeled simulated sensor readings."""

from __future__ import annotations

from datetime import datetime, timezone

from pardasutra.models import GasReading, ZoneReading

SCENARIO_CATALOG = [
    {
        "scenario_id": "normal_brooding",
        "title": "Normal Day-4 Brooding (Baseline)",
        "description": "Uniform chick spread, healthy 30.5-31.0°C floor temps, clean air (CO 2 ppm, NH3 4 ppm).",
    },
    {
        "scenario_id": "benign_feed_rush",
        "title": "Benign Feeding Rush in Zone A (Must Suppress Alarm)",
        "description": "High density around Zone A feed pan with HIGH optical flow & brief 45s dwell -> NO false piling alert.",
    },
    {
        "scenario_id": "cold_draft_cluster",
        "title": "Cold Draft in Zone B (Sustained Static Huddle)",
        "description": "Curtain gap drops Zone B temp to 25.8°C (-4.9°C vs mean). Low-motion cluster persists 6 min -> AMBER alert + heatmap.",
    },
    {
        "scenario_id": "occluded_camera_co",
        "title": "Camera Occluded + Heater CO Leak (55 ppm)",
        "description": "Lens completely dust-blinded while ZE07-CO spikes to 55 ppm -> RED independent CO alarm fires immediately.",
    },
    {
        "scenario_id": "sensor_fault_offline",
        "title": "Zone C SHT31 Sensor Fault / Stale Data",
        "description": "Zone C probe drops offline while gas readings stay nominal -> explicit SENSOR_FAULT warning (never silent safe).",
    },
]


def get_scenario_telemetry(scenario_id: str) -> tuple[int, list[ZoneReading], GasReading, datetime]:
    ts = datetime(2026, 12, 19, 20, 30, tzinfo=timezone.utc)
    if scenario_id == "cold_draft_cluster":
        return (
            4,
            [
                ZoneReading(zone_id="Z1", temp_c=30.8, rh_pct=58.0, is_simulated=True),
                ZoneReading(zone_id="Z2", temp_c=25.8, rh_pct=63.5, is_simulated=True),
                ZoneReading(zone_id="Z3", temp_c=30.6, rh_pct=57.0, is_simulated=True),
                ZoneReading(zone_id="Z4", temp_c=30.9, rh_pct=58.2, is_simulated=True),
            ],
            GasReading(co_ppm=4.0, nh3_ppm=7.0, co2_ppm=2150.0, is_simulated=True),
            ts,
        )
    if scenario_id == "occluded_camera_co":
        return (
            4,
            [
                ZoneReading(zone_id="Z1", temp_c=30.4, rh_pct=61.0, is_simulated=True),
                ZoneReading(zone_id="Z2", temp_c=30.2, rh_pct=60.5, is_simulated=True),
                ZoneReading(zone_id="Z3", temp_c=30.1, rh_pct=61.2, is_simulated=True),
                ZoneReading(zone_id="Z4", temp_c=30.3, rh_pct=60.8, is_simulated=True),
            ],
            GasReading(co_ppm=55.0, nh3_ppm=14.0, co2_ppm=3450.0, is_simulated=True),
            ts,
        )
    if scenario_id == "sensor_fault_offline":
        return (
            4,
            [
                ZoneReading(zone_id="Z1", temp_c=30.5, rh_pct=58.0, is_simulated=True),
                ZoneReading(zone_id="Z2", temp_c=30.4, rh_pct=57.5, is_simulated=True),
                ZoneReading(zone_id="Z3", temp_c=0.0, rh_pct=0.0, sensor_online=False, is_stale=True, sensor_age_seconds=420, is_simulated=True),
                ZoneReading(zone_id="Z4", temp_c=30.6, rh_pct=58.5, is_simulated=True),
            ],
            GasReading(co_ppm=3.0, nh3_ppm=5.0, co2_ppm=1800.0, is_simulated=True),
            ts,
        )
    if scenario_id == "benign_feed_rush":
        return (
            4,
            [
                ZoneReading(zone_id="Z1", temp_c=30.9, rh_pct=58.0, is_simulated=True),
                ZoneReading(zone_id="Z2", temp_c=30.7, rh_pct=57.5, is_simulated=True),
                ZoneReading(zone_id="Z3", temp_c=30.6, rh_pct=57.0, is_simulated=True),
                ZoneReading(zone_id="Z4", temp_c=30.8, rh_pct=58.0, is_simulated=True),
            ],
            GasReading(co_ppm=2.0, nh3_ppm=4.0, co2_ppm=1750.0, is_simulated=True),
            ts,
        )
    # normal_brooding default
    return (
        4,
        [
            ZoneReading(zone_id="Z1", temp_c=30.7, rh_pct=58.0, is_simulated=True),
            ZoneReading(zone_id="Z2", temp_c=30.6, rh_pct=58.5, is_simulated=True),
            ZoneReading(zone_id="Z3", temp_c=30.5, rh_pct=57.8, is_simulated=True),
            ZoneReading(zone_id="Z4", temp_c=30.8, rh_pct=58.2, is_simulated=True),
        ],
        GasReading(co_ppm=2.0, nh3_ppm=4.0, co2_ppm=1650.0, is_simulated=True),
        ts,
    )
