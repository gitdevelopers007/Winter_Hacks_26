"""Deterministic farm, shed, zone, device, 24h telemetry & incident store for PardaSutra.

Every record carries explicit `data_source = "DEMO_DATA"` labeling so simulated
demonstration data is never misrepresented as live hardware telemetry.
"""

from __future__ import annotations

import csv
import io
import threading
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any


class DemoFarmStore:
    """Thread-safe deterministic demo repository backing the multi-page AgriTech SaaS UI."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self.base_ts = datetime(2026, 12, 19, 23, 30, tzinfo=timezone.utc)
        self.farms = [
            {
                "farm_id": "FARM-01",
                "name": "PardaSutra Demonstration Farm",
                "location": "Hisar, Haryana (North India)",
                "timezone": "Asia/Kolkata",
                "status": "WARNING",
                "shed_count": 2,
                "zone_count": 8,
                "total_chicks": 12000,
                "data_source": "DEMO_DATA",
                "label": "DEMO DATA — NOT LIVE HARDWARE",
                "last_updated_utc": self.base_ts.isoformat(),
            }
        ]
        self.sheds = [
            {
                "shed_id": "SHED-01",
                "farm_id": "FARM-01",
                "name": "Shed 01 — Brooder North",
                "flock_age_days": 4,
                "chick_count": 6200,
                "status": "WARNING",
                "zone_ids": ["A", "B", "C", "D"],
                "data_source": "DEMO_DATA",
            },
            {
                "shed_id": "SHED-02",
                "farm_id": "FARM-01",
                "name": "Shed 02 — Brooder South",
                "flock_age_days": 6,
                "chick_count": 5800,
                "status": "NORMAL",
                "zone_ids": ["A", "B", "C", "D"],
                "data_source": "DEMO_DATA",
            },
        ]
        self.zones = [
            {
                "zone_key": "SHED-01-A",
                "shed_id": "SHED-01",
                "zone_id": "A",
                "name": "Zone A — North-West Feed",
                "status": "NORMAL",
                "status_label": "Normal",
                "temp_c": 30.8,
                "rh_pct": 58.0,
                "estimated_chicks": 1480,
                "occupancy_pct": 6.4,
                "movement_index": 5.8,
                "has_camera": True,
                "has_temp_rh": True,
                "has_gas": True,
                "active_alerts": 0,
                "camera_id": "CAM-01",
                "data_source": "DEMO_DATA",
            },
            {
                "zone_key": "SHED-01-B",
                "shed_id": "SHED-01",
                "zone_id": "B",
                "name": "Zone B — North-East Curtain",
                "status": "WARNING",
                "status_label": "Cold condition suspected",
                "temp_c": 25.8,
                "rh_pct": 63.5,
                "estimated_chicks": 2120,
                "occupancy_pct": 12.6,
                "movement_index": 0.5,
                "has_camera": True,
                "has_temp_rh": True,
                "has_gas": True,
                "active_alerts": 1,
                "camera_id": "CAM-01",
                "data_source": "DEMO_DATA",
            },
            {
                "zone_key": "SHED-01-C",
                "shed_id": "SHED-01",
                "zone_id": "C",
                "name": "Zone C — South-West Brooder",
                "status": "NORMAL",
                "status_label": "Normal",
                "temp_c": 30.6,
                "rh_pct": 57.0,
                "estimated_chicks": 1340,
                "occupancy_pct": 5.9,
                "movement_index": 4.9,
                "has_camera": True,
                "has_temp_rh": True,
                "has_gas": False,
                "active_alerts": 0,
                "camera_id": "CAM-01",
                "data_source": "DEMO_DATA",
            },
            {
                "zone_key": "SHED-01-D",
                "shed_id": "SHED-01",
                "zone_id": "D",
                "name": "Zone D — South-East Drinker",
                "status": "INFO",
                "status_label": "Elevated crowding indicator",
                "temp_c": 30.9,
                "rh_pct": 58.2,
                "estimated_chicks": 1260,
                "occupancy_pct": 9.1,
                "movement_index": 7.6,
                "has_camera": True,
                "has_temp_rh": True,
                "has_gas": False,
                "active_alerts": 0,
                "camera_id": "CAM-01",
                "data_source": "DEMO_DATA",
            },
            {
                "zone_key": "SHED-02-A",
                "shed_id": "SHED-02",
                "zone_id": "A",
                "name": "Zone A — Feed Line",
                "status": "NORMAL",
                "status_label": "Normal",
                "temp_c": 29.8,
                "rh_pct": 55.0,
                "estimated_chicks": 1460,
                "occupancy_pct": 6.1,
                "movement_index": 5.1,
                "has_camera": True,
                "has_temp_rh": True,
                "has_gas": True,
                "active_alerts": 0,
                "camera_id": "CAM-02",
                "data_source": "DEMO_DATA",
            },
            {
                "zone_key": "SHED-02-B",
                "shed_id": "SHED-02",
                "zone_id": "B",
                "name": "Zone B — Center Brooder",
                "status": "NORMAL",
                "status_label": "Normal",
                "temp_c": 29.9,
                "rh_pct": 54.0,
                "estimated_chicks": 1480,
                "occupancy_pct": 6.3,
                "movement_index": 5.4,
                "has_camera": True,
                "has_temp_rh": True,
                "has_gas": False,
                "active_alerts": 0,
                "camera_id": "CAM-02",
                "data_source": "DEMO_DATA",
            },
            {
                "zone_key": "SHED-02-C",
                "shed_id": "SHED-02",
                "zone_id": "C",
                "name": "Zone C — Exhaust Wall",
                "status": "WARNING",
                "status_label": "Sensor offline",
                "temp_c": None,
                "rh_pct": None,
                "estimated_chicks": 1420,
                "occupancy_pct": 6.0,
                "movement_index": 4.8,
                "has_camera": True,
                "has_temp_rh": False,
                "has_gas": False,
                "active_alerts": 1,
                "camera_id": "CAM-02",
                "data_source": "DEMO_DATA",
            },
            {
                "zone_key": "SHED-02-D",
                "shed_id": "SHED-02",
                "zone_id": "D",
                "name": "Zone D — East Curtain",
                "status": "NORMAL",
                "status_label": "Normal",
                "temp_c": 29.6,
                "rh_pct": 56.0,
                "estimated_chicks": 1440,
                "occupancy_pct": 6.2,
                "movement_index": 5.0,
                "has_camera": True,
                "has_temp_rh": True,
                "has_gas": False,
                "active_alerts": 0,
                "camera_id": "CAM-02",
                "data_source": "DEMO_DATA",
            },
        ]
        self.devices = [
            {"device_id": "GW-PI5-01", "type": "Edge Gateway", "shed_id": "SHED-01", "zone_id": "ALL", "status": "ONLINE", "signal": "4G (-72 dBm)", "battery": "AC Mains", "last_seen_utc": self.base_ts.isoformat(), "notes": "Simulated gateway"},
            {"device_id": "CAM-01", "type": "Overhead Camera", "shed_id": "SHED-01", "zone_id": "A-D", "status": "ONLINE", "signal": "PoE LAN", "battery": "AC Mains", "last_seen_utc": self.base_ts.isoformat(), "notes": "Synthetic demo stream"},
            {"device_id": "SHT31-01A", "type": "Temperature/RH Sensor", "shed_id": "SHED-01", "zone_id": "A", "status": "ONLINE", "signal": "RS-485", "battery": "AC Mains", "last_seen_utc": self.base_ts.isoformat(), "notes": "Simulated SHT31"},
            {"device_id": "SHT31-01B", "type": "Temperature/RH Sensor", "shed_id": "SHED-01", "zone_id": "B", "status": "ONLINE", "signal": "RS-485", "battery": "AC Mains", "last_seen_utc": self.base_ts.isoformat(), "notes": "Simulated SHT31"},
            {"device_id": "SHT31-01C", "type": "Temperature/RH Sensor", "shed_id": "SHED-01", "zone_id": "C", "status": "ONLINE", "signal": "RS-485", "battery": "AC Mains", "last_seen_utc": self.base_ts.isoformat(), "notes": "Simulated SHT31"},
            {"device_id": "SHT31-01D", "type": "Temperature/RH Sensor", "shed_id": "SHED-01", "zone_id": "D", "status": "ONLINE", "signal": "RS-485", "battery": "AC Mains", "last_seen_utc": self.base_ts.isoformat(), "notes": "Simulated SHT31"},
            {"device_id": "ZE07-CO-01", "type": "CO Gas Sensor", "shed_id": "SHED-01", "zone_id": "ALL", "status": "ONLINE", "signal": "UART", "battery": "AC Mains", "last_seen_utc": self.base_ts.isoformat(), "notes": "Prototype electrochemical spec (not UL-certified)"},
            {"device_id": "ZE03-NH3-01", "type": "NH3 Gas Sensor", "shed_id": "SHED-01", "zone_id": "ALL", "status": "ONLINE", "signal": "UART", "battery": "AC Mains", "last_seen_utc": self.base_ts.isoformat(), "notes": "Annual cell calibration required"},
            {"device_id": "SCD41-CO2-01", "type": "CO2 Sensor", "shed_id": "SHED-01", "zone_id": "ALL", "status": "ONLINE", "signal": "I2C", "battery": "AC Mains", "last_seen_utc": self.base_ts.isoformat(), "notes": "Photoacoustic NDIR"},
            {"device_id": "CAM-02", "type": "Overhead Camera", "shed_id": "SHED-02", "zone_id": "A-D", "status": "ONLINE", "signal": "PoE LAN", "battery": "AC Mains", "last_seen_utc": self.base_ts.isoformat(), "notes": "Synthetic demo stream"},
            {"device_id": "SHT31-02C", "type": "Temperature/RH Sensor", "shed_id": "SHED-02", "zone_id": "C", "status": "OFFLINE", "signal": "No signal", "battery": "AC Mains", "last_seen_utc": (self.base_ts - timedelta(minutes=19)).isoformat(), "notes": "Simulated offline probe"},
        ]
        self.telemetry = self._build_24h_telemetry()
        self.behaviour_events = [
            {
                "event_id": "BEH-101",
                "shed_id": "SHED-01",
                "zone_id": "B",
                "timestamp_utc": (self.base_ts - timedelta(minutes=6)).isoformat(),
                "event_type": "Potentially abnormal clustering",
                "duration_min": 6,
                "occupancy_pct": 12.6,
                "movement_index": 0.5,
                "temp_c": 25.8,
                "interpretation": "Zone B showed increased clustering during a period of lower recorded temperature (observation, not proof of causation).",
                "uncertainty": "Moderate — 2D overhead camera cannot verify vertical pile depth.",
            },
            {
                "event_id": "BEH-102",
                "shed_id": "SHED-01",
                "zone_id": "D",
                "timestamp_utc": (self.base_ts - timedelta(minutes=22)).isoformat(),
                "event_type": "Increased clustering (high activity)",
                "duration_min": 2,
                "occupancy_pct": 9.1,
                "movement_index": 7.6,
                "temp_c": 30.9,
                "interpretation": "Brief movement-rich congregation near drinker line; no abnormal alert raised.",
                "uncertainty": "Low — consistent with normal feeding/drinking cycle.",
            },
            {
                "event_id": "BEH-103",
                "shed_id": "SHED-01",
                "zone_id": "A",
                "timestamp_utc": (self.base_ts - timedelta(hours=3)).isoformat(),
                "event_type": "Normal distribution",
                "duration_min": 60,
                "occupancy_pct": 6.4,
                "movement_index": 5.8,
                "temp_c": 30.8,
                "interpretation": "Uniform chick spread across brooding area within expected Day 4 range.",
                "uncertainty": "Low",
            },
        ]
        self.alerts: list[dict[str, Any]] = [
            {
                "alert_id": "INC-DEMO-001",
                "shed_id": "SHED-01",
                "zone_id": "B",
                "category": "COLD_CLUSTERING_PRECURSOR",
                "severity": "WARNING",
                "status": "OPEN",
                "title": "Potentially abnormal clustering detected. Inspect Zone B.",
                "observation": "Sustained dense grouping (12.6%, low flow 0.5) persisted 6 min alongside Zone B temp 25.8°C (4.9°C below shed mean). Correlation only — inspect cause.",
                "source_device": "CAM-01 + SHT31-01B",
                "sensor_values": {"temp_c": 25.8, "rh_pct": 63.5, "co_ppm": 4.0, "occupancy_pct": 12.6, "flow": 0.5},
                "recommended_inspection": "Inspect Zone B north-east curtain seal for cold drafts and verify nearby brooder/heater output.",
                "timestamp_utc": (self.base_ts - timedelta(minutes=6)).isoformat(),
                "independent_of_cv": False,
                "data_source": "DEMO_DATA",
                "notes": [],
                "audit_trail": [
                    {"ts": (self.base_ts - timedelta(minutes=6)).isoformat(), "action": "CREATED", "detail": "Generated by deterministic demo correlation rule."}
                ],
            },
            {
                "alert_id": "INC-DEMO-002",
                "shed_id": "SHED-02",
                "zone_id": "C",
                "category": "SENSOR_OFFLINE",
                "severity": "HIGH",
                "status": "OPEN",
                "title": "Zone C Temperature/RH Sensor Offline",
                "observation": "SHT31-02C has not reported for 19 minutes; Zone C microclimate cannot be verified automatically.",
                "source_device": "SHT31-02C",
                "sensor_values": {"temp_c": None, "rh_pct": None},
                "recommended_inspection": "Check RS-485 probe wiring and dust filter cap in Shed 02 Zone C.",
                "timestamp_utc": (self.base_ts - timedelta(minutes=19)).isoformat(),
                "independent_of_cv": True,
                "data_source": "DEMO_DATA",
                "notes": [],
                "audit_trail": [
                    {"ts": (self.base_ts - timedelta(minutes=19)).isoformat(), "action": "CREATED", "detail": "Device heartbeat exceeded staleness limit."}
                ],
            },
            {
                "alert_id": "INC-DEMO-003",
                "shed_id": "SHED-01",
                "zone_id": "ALL",
                "category": "CO_WARNING",
                "severity": "INFO",
                "status": "ACKNOWLEDGED",
                "title": "Resolved Check: Earlier Heater Startup CO Bump (8 ppm)",
                "observation": "Brief heater ignition bump peaked at 8 ppm (below 10 ppm Aviagen/Cobb target) and cleared within 12 minutes.",
                "source_device": "ZE07-CO-01",
                "sensor_values": {"co_ppm": 8.0, "nh3_ppm": 6.0, "co2_ppm": 1950.0},
                "recommended_inspection": "Routine check of brooder vent draft completed.",
                "timestamp_utc": (self.base_ts - timedelta(hours=5)).isoformat(),
                "independent_of_cv": True,
                "data_source": "DEMO_DATA",
                "notes": [{"ts": (self.base_ts - timedelta(hours=4, minutes=40)).isoformat(), "author": "Shed Supervisor", "note": "Verified blue flame and side vent opening."}],
                "audit_trail": [
                    {"ts": (self.base_ts - timedelta(hours=5)).isoformat(), "action": "CREATED", "detail": "Independent gas monitor event."},
                    {"ts": (self.base_ts - timedelta(hours=4, minutes=40)).isoformat(), "action": "ACKNOWLEDGED", "detail": "Acknowledged by Shed Supervisor."},
                ],
            },
        ]

    def _build_24h_telemetry(self) -> list[dict[str, Any]]:
        rows: list[dict[str, Any]] = []
        for i in range(24):
            ts = self.base_ts - timedelta(hours=23 - i)
            drop = max(0.0, (i - 16) * 0.72)
            rows.append(
                {
                    "timestamp_utc": ts.isoformat(),
                    "hour_label": ts.strftime("%H:%M"),
                    "shed_id": "SHED-01",
                    "zone_id": "B",
                    "temp_c": round(30.8 - drop, 1),
                    "zone_a_temp_c": round(30.7 + (0.2 if i % 3 == 0 else -0.1), 1),
                    "rh_pct": round(57.5 + drop * 1.1, 1),
                    "co_ppm": round(2.2 + (1.8 if i in (6, 18, 22) else 0.0), 1),
                    "nh3_ppm": round(4.5 + i * 0.1, 1),
                    "co2_ppm": int(1650 + i * 22),
                    "occupancy_pct": round(6.1 + drop * 1.3, 1),
                    "movement_index": round(max(0.5, 5.2 - drop * 0.9), 2),
                    "data_source": "DEMO_DATA",
                }
            )
        return rows

    def list_alerts(self, severity: str | None = None, status: str | None = None) -> list[dict[str, Any]]:
        with self._lock:
            items = list(self.alerts)
        if severity and severity.upper() != "ALL":
            items = [a for a in items if a["severity"] == severity.upper()]
        if status and status.upper() != "ALL":
            items = [a for a in items if a["status"] == status.upper()]
        return items

    def update_alert_status(self, alert_id: str, new_status: str, actor: str = "Farm Manager") -> dict[str, Any]:
        ts = datetime.now(timezone.utc).isoformat()
        with self._lock:
            for a in self.alerts:
                if a["alert_id"] == alert_id:
                    a["status"] = new_status
                    a["audit_trail"].append({"ts": ts, "action": new_status, "detail": f"Marked {new_status} by {actor}."})
                    return dict(a)
        raise KeyError(f"Unknown alert_id: {alert_id}")

    def add_alert_note(self, alert_id: str, note: str, author: str = "Farm Manager") -> dict[str, Any]:
        ts = datetime.now(timezone.utc).isoformat()
        with self._lock:
            for a in self.alerts:
                if a["alert_id"] == alert_id:
                    a["notes"].append({"ts": ts, "author": author, "note": note})
                    a["audit_trail"].append({"ts": ts, "action": "NOTE_ADDED", "detail": f"{author}: {note}"})
                    return dict(a)
        raise KeyError(f"Unknown alert_id: {alert_id}")

    @staticmethod
    def _resolve_source_device(norm_shed: str, alert_dict: dict[str, Any]) -> str:
        shed_num = norm_shed.rsplit("-", 1)[-1] if "-" in norm_shed else "01"
        zone_map = {"Z1": "A", "Z2": "B", "Z3": "C", "Z4": "D", "A": "A", "B": "B", "C": "C", "D": "D"}
        zone_id = alert_dict.get("zone_id", "")
        zone_letter = zone_map.get(zone_id)
        category = alert_dict.get("category", "")

        if category == "CO_HAZARD":
            return f"ZE07-CO-{shed_num}"
        if category == "NH3_HAZARD":
            return f"ZE03-NH3-{shed_num}"
        if category == "CO2_HAZARD":
            return f"SCD41-CO2-{shed_num}"
        if category == "CAMERA_OCCLUDED":
            return f"CAM-{shed_num}"
        if category == "SENSOR_FAULT":
            if zone_id == "SHED":
                return f"ZE07-CO-{shed_num} / ZE03-NH3-{shed_num}"
            return f"SHT31-{shed_num}{zone_letter}" if zone_letter else f"SHT31-{shed_num}"
        if category == "HUMIDITY_OUT_OF_RANGE":
            return f"SHT31-{shed_num}{zone_letter}" if zone_letter else f"SHT31-{shed_num}"
        if category in ("COLD_CLUSTERING_PRECURSOR", "NON_THERMAL_CLUSTERING"):
            return f"CAM-{shed_num} + SHT31-{shed_num}{zone_letter}" if zone_letter else f"CAM-{shed_num} + SHT31"
        if category == "WEATHER_PRE_ALERT":
            return "WEATHER_FORECAST"
        if category == "WEATHER_INDOOR_TEMP":
            return f"WEATHER_FORECAST + SHT31-{shed_num}{zone_letter}" if zone_letter else f"WEATHER_FORECAST + SHT31-{shed_num}"
        if category == "COMBINED_ENV_BEHAVIOUR":
            return (
                f"WEATHER_FORECAST + CAM-{shed_num} + SHT31-{shed_num}{zone_letter}"
                if zone_letter
                else f"WEATHER_FORECAST + CAM-{shed_num} + SHT31"
            )
        return f"CAM-{shed_num}" if alert_dict.get("triggered_by_camera") else "ENVIRONMENT_SENSORS"

    def register_live_alert(self, alert_dict: dict[str, Any]) -> None:
        with self._lock:
            norm_shed = "SHED-01" if alert_dict["shed_id"] == "SHED-1" else ("SHED-02" if alert_dict["shed_id"] == "SHED-2" else alert_dict["shed_id"])
            if any(
                a["alert_id"] == alert_dict["alert_id"]
                or (
                    a["status"] == "OPEN"
                    and a["shed_id"] == norm_shed
                    and a["zone_id"] == alert_dict["zone_id"]
                    and a["category"] == alert_dict["category"]
                )
                for a in self.alerts
            ):
                return
            self.alerts.insert(
                0,
                {
                    "alert_id": alert_dict["alert_id"],
                    "shed_id": norm_shed,
                    "zone_id": alert_dict["zone_id"],
                    "category": alert_dict["category"],
                    "severity": alert_dict["severity"],
                    "status": "OPEN",
                    "title": alert_dict["title_en"],
                    "observation": alert_dict["explanation_en"],
                    "source_device": self._resolve_source_device(norm_shed, alert_dict),
                    "sensor_values": {},
                    "recommended_inspection": alert_dict["action_en"],
                    "timestamp_utc": alert_dict["observed_at_utc"],
                    "independent_of_cv": alert_dict["independent_of_cv"],
                    "data_source": "DEMO_DATA",
                    "notes": [],
                    "audit_trail": [{"ts": alert_dict["observed_at_utc"], "action": "CREATED", "detail": "From live evaluator."}],
                },
            )

    def build_report_summary(self, shed_id: str = "SHED-01") -> dict[str, Any]:
        alerts = self.list_alerts()
        shed_devices = [d for d in self.devices if d["shed_id"] == shed_id]
        online = sum(1 for d in shed_devices if d["status"] == "ONLINE")
        uptime = round((online / max(1, len(shed_devices))) * 100.0, 1)
        return {
            "shed_id": shed_id,
            "data_source": "DEMO_DATA",
            "generated_at_utc": datetime.now(timezone.utc).isoformat(),
            "device_uptime_pct": uptime,
            "total_devices": len(shed_devices),
            "online_devices": online,
            "alert_counts": {
                "CRITICAL": sum(1 for a in alerts if a["severity"] == "CRITICAL"),
                "HIGH": sum(1 for a in alerts if a["severity"] == "HIGH"),
                "WARNING": sum(1 for a in alerts if a["severity"] == "WARNING"),
                "INFO": sum(1 for a in alerts if a["severity"] == "INFO"),
            },
            "telemetry_points": len(self.telemetry),
            "avg_temp_c": round(sum(r["temp_c"] for r in self.telemetry) / len(self.telemetry), 1),
            "max_co_ppm": max(r["co_ppm"] for r in self.telemetry),
            "max_nh3_ppm": max(r["nh3_ppm"] for r in self.telemetry),
        }

    def export_csv(self, shed_id: str = "SHED-01") -> str:
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(["timestamp_utc", "shed_id", "zone_id", "temp_c", "rh_pct", "co_ppm", "nh3_ppm", "co2_ppm", "occupancy_pct", "movement_index", "data_source"])
        for row in self.telemetry:
            if row["shed_id"] == shed_id or shed_id == "ALL":
                writer.writerow([
                    row["timestamp_utc"],
                    row["shed_id"],
                    row["zone_id"],
                    row["temp_c"],
                    row["rh_pct"],
                    row["co_ppm"],
                    row["nh3_ppm"],
                    row["co2_ppm"],
                    row["occupancy_pct"],
                    row["movement_index"],
                    row["data_source"],
                ])
        return buf.getvalue()
