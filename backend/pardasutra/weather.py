"""Weather Intelligence & Cold-Weather Risk Assessment for PardaSutra.

Fetches hourly/daily forecasts from Open-Meteo (CC-BY 4.0, no API key required)
using the selected farm's configured coordinates, with graceful cache fallback
and explicit separation between:
  - LIVE FORECAST (Open-Meteo API)
  - CACHED DATA (last successful fetch)
  - DEMO SCENARIO (controlled hackathon scenario)
  - Official IMD Advisories (ONLY shown when verified; never fabricated)
"""

from __future__ import annotations

import json
import threading
import time
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from typing import Any

from pardasutra.store import DemoFarmStore

DEMO_SCENARIOS: list[dict[str, str]] = [
    {"id": "normal_weather", "title": "Normal weather", "description": "Mild outdoor forecast, normal indoor readings, no pre-alert."},
    {"id": "upcoming_cold", "title": "Upcoming cold weather", "description": "Overnight temperature drop crosses configured threshold -> Weather Pre-alert."},
    {"id": "cold_indoor_confirmed", "title": "Cold confirmed indoors", "description": "Cold forecast coincides with declining Shed 01 indoor temp -> Indoor Warning."},
    {"id": "combined_cold_cluster", "title": "Combined cold + clustering", "description": "Cold forecast + lower indoor temp + Zone B clustering indicator."},
    {"id": "independent_co", "title": "Independent CO alert", "description": "CO sensor crosses critical threshold independently of weather or camera."},
]


def _compass(deg: float) -> str:
    dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
    return dirs[int((deg + 22.5) // 45) % 8]


class WeatherService:
    def __init__(self, store: DemoFarmStore) -> None:
        self._store = store
        self._lock = threading.Lock()
        self._cache: dict[str, tuple[float, dict[str, Any]]] = {}
        self._read_ids: set[str] = set()
        self._active_demo: str | None = None
        self.settings: dict[str, Any] = {
            "farm_id": "FARM-01",
            "farm_name": "PardaSutra Demonstration Farm",
            "state": "Haryana",
            "district": "Hisar",
            "city": "Hisar (Sample Demo Coordinates)",
            "latitude": 29.1492,
            "longitude": 75.7217,
            "timezone": "Asia/Kolkata",
            "elevation_m": 215,
            "provider": "Open-Meteo",
            "thresholds": {
                "watch_temp_c": 14.0,
                "elevated_temp_c": 10.0,
                "high_temp_c": 7.0,
                "critical_temp_c": 4.0,
                "rapid_drop_c": 6.0,
            },
            "notification_prefs": {
                "critical_safety": True,
                "abnormal_clustering": True,
                "environmental_warnings": True,
                "weather_pre_alerts": True,
                "device_connectivity": True,
                "daily_summary": False,
            },
        }

    def get_settings(self, farm_id: str) -> dict[str, Any]:
        with self._lock:
            return {**self.settings, "farm_id": farm_id}

    def update_settings(self, farm_id: str, patch: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            for key in ("farm_name", "state", "district", "city", "latitude", "longitude", "timezone", "elevation_m"):
                if key in patch and patch[key] is not None:
                    self.settings[key] = patch[key]
            if isinstance(patch.get("thresholds"), dict):
                self.settings["thresholds"] = {**self.settings["thresholds"], **patch["thresholds"]}
            if isinstance(patch.get("notification_prefs"), dict):
                self.settings["notification_prefs"] = {**self.settings["notification_prefs"], **patch["notification_prefs"]}
            self._cache.clear()
            return {**self.settings, "farm_id": farm_id}

    def _build_demo_forecast(self, scenario_id: str) -> dict[str, Any]:
        now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
        is_cold = scenario_id in ("upcoming_cold", "cold_indoor_confirmed", "combined_cold_cluster")
        base_temp = 13.5 if is_cold else 18.8
        amp = 6.2 if is_cold else 4.2
        hourly: list[dict[str, Any]] = []
        for h in range(72):
            ts = now + timedelta(hours=h)
            ist_hour = (ts.hour + 5) % 24
            diurnal = amp * (0.65 if 11 <= ist_hour <= 16 else (-0.85 if 1 <= ist_hour <= 6 else -0.15))
            temp = round(base_temp + diurnal - (1.8 if is_cold and h >= 6 else 0.0), 1)
            hourly.append({
                "timestamp_utc": ts.isoformat(),
                "label": ts.strftime("%H:%M"),
                "day_label": ts.strftime("%a %d"),
                "temp_c": temp,
                "rh_pct": 68 if is_cold else 52,
                "wind_kmh": 14.5 if is_cold else 7.2,
                "wind_dir": "NW" if is_cold else "W",
                "precip_mm": 0.0,
                "condition": "Clear & Cold" if is_cold and (ist_hour < 7 or ist_hour > 19) else ("Cool Breeze" if is_cold else "Partly Cloudy"),
                "is_overnight": ist_hour >= 21 or ist_hour <= 6,
            })

        daily: list[dict[str, Any]] = []
        for d in range(5):
            slice_h = hourly[d * 24:(d + 1) * 24]
            if not slice_h:
                slice_h = hourly[-24:]
            d_min = min(p["temp_c"] for p in slice_h)
            d_max = max(p["temp_c"] for p in slice_h)
            daily.append({
                "date": (now + timedelta(days=d)).strftime("%Y-%m-%d"),
                "day": (now + timedelta(days=d)).strftime("%a"),
                "min_c": round(d_min, 1),
                "max_c": round(d_max, 1),
                "wind_kmh": round(max(p["wind_kmh"] for p in slice_h), 1),
                "precip_mm": 0.0,
                "condition": "Cold night watch" if d_min <= self.settings["thresholds"]["elevated_temp_c"] else "Mild",
                "risk_level": self._classify_temp(d_min),
            })

        cur = hourly[0]
        return {
            "provider": "PardaSutra Demo Scenario",
            "data_source": "DEMO SCENARIO",
            "attribution": "Deterministic simulated weather scenario (not live forecast).",
            "fetched_at_utc": now.isoformat(),
            "farm_id": self.settings["farm_id"],
            "location": f"{self.settings['city']}, {self.settings['state']}",
            "latitude": self.settings["latitude"],
            "longitude": self.settings["longitude"],
            "timezone": self.settings["timezone"],
            "current": {
                "temp_c": cur["temp_c"],
                "feels_like_c": round(cur["temp_c"] - (1.8 if is_cold else 0.4), 1),
                "min_c": min(p["temp_c"] for p in hourly[:24]),
                "max_c": max(p["temp_c"] for p in hourly[:24]),
                "rh_pct": cur["rh_pct"],
                "wind_kmh": cur["wind_kmh"],
                "wind_dir": cur["wind_dir"],
                "precip_mm": 0.0,
                "condition": cur["condition"],
            },
            "hourly": hourly,
            "daily": daily,
        }

    def _fetch_open_meteo(self) -> dict[str, Any]:
        lat = float(self.settings["latitude"])
        lon = float(self.settings["longitude"])
        tz = urllib.parse.quote(str(self.settings["timezone"]))
        url = (
            f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}"
            "&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,wind_speed_10m,wind_direction_10m"
            "&hourly=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,wind_direction_10m"
            "&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max"
            f"&timezone={tz}&forecast_days=5"
        )
        req = urllib.request.Request(url, headers={"User-Agent": "PardaSutra-Hackathon-Prototype/1.0"})
        with urllib.request.urlopen(req, timeout=4.0) as resp:
            raw = json.loads(resp.read().decode("utf-8"))

        now_iso = datetime.now(timezone.utc).isoformat()
        h_times = raw.get("hourly", {}).get("time", [])
        h_temps = raw.get("hourly", {}).get("temperature_2m", [])
        h_rh = raw.get("hourly", {}).get("relative_humidity_2m", [])
        h_wind = raw.get("hourly", {}).get("wind_speed_10m", [])
        h_dir = raw.get("hourly", {}).get("wind_direction_10m", [])
        h_prec = raw.get("hourly", {}).get("precipitation", [])

        hourly: list[dict[str, Any]] = []
        for i in range(min(72, len(h_times))):
            t_str = h_times[i]
            hr = int(t_str[11:13]) if len(t_str) >= 13 else 12
            hourly.append({
                "timestamp_utc": t_str,
                "label": t_str[11:16] if len(t_str) >= 16 else t_str,
                "day_label": t_str[5:10],
                "temp_c": round(float(h_temps[i]), 1),
                "rh_pct": int(h_rh[i]) if i < len(h_rh) else 0,
                "wind_kmh": round(float(h_wind[i]), 1) if i < len(h_wind) else 0.0,
                "wind_dir": _compass(float(h_dir[i])) if i < len(h_dir) else "N",
                "precip_mm": round(float(h_prec[i]), 1) if i < len(h_prec) else 0.0,
                "condition": "Overnight Cool" if (hr >= 21 or hr <= 6) else "Forecast",
                "is_overnight": hr >= 21 or hr <= 6,
            })

        d_dates = raw.get("daily", {}).get("time", [])
        d_mins = raw.get("daily", {}).get("temperature_2m_min", [])
        d_maxs = raw.get("daily", {}).get("temperature_2m_max", [])
        d_wind = raw.get("daily", {}).get("wind_speed_10m_max", [])
        d_prec = raw.get("daily", {}).get("precipitation_sum", [])
        daily: list[dict[str, Any]] = []
        for i in range(len(d_dates)):
            d_min = round(float(d_mins[i]), 1)
            daily.append({
                "date": d_dates[i],
                "day": datetime.fromisoformat(d_dates[i]).strftime("%a"),
                "min_c": d_min,
                "max_c": round(float(d_maxs[i]), 1),
                "wind_kmh": round(float(d_wind[i]), 1) if i < len(d_wind) else 0.0,
                "precip_mm": round(float(d_prec[i]), 1) if i < len(d_prec) else 0.0,
                "condition": "Cold watch" if d_min <= self.settings["thresholds"]["elevated_temp_c"] else "Normal",
                "risk_level": self._classify_temp(d_min),
            })

        cur = raw.get("current", {})
        return {
            "provider": "Open-Meteo",
            "data_source": "LIVE FORECAST",
            "attribution": "Weather data by Open-Meteo.com (CC-BY 4.0, non-commercial free tier).",
            "fetched_at_utc": now_iso,
            "farm_id": self.settings["farm_id"],
            "location": f"{self.settings['city']}, {self.settings['state']}",
            "latitude": lat,
            "longitude": lon,
            "timezone": self.settings["timezone"],
            "current": {
                "temp_c": round(float(cur.get("temperature_2m", 0.0)), 1),
                "feels_like_c": round(float(cur.get("apparent_temperature", cur.get("temperature_2m", 0.0))), 1),
                "min_c": daily[0]["min_c"] if daily else 0.0,
                "max_c": daily[0]["max_c"] if daily else 0.0,
                "rh_pct": int(cur.get("relative_humidity_2m", 0)),
                "wind_kmh": round(float(cur.get("wind_speed_10m", 0.0)), 1),
                "wind_dir": _compass(float(cur.get("wind_direction_10m", 0.0))),
                "precip_mm": round(float(cur.get("precipitation", 0.0)), 1),
                "condition": "Live Open-Meteo observation",
            },
            "hourly": hourly,
            "daily": daily,
        }

    def get_forecast(self, force_demo: bool = False) -> dict[str, Any]:
        with self._lock:
            if self._active_demo or force_demo:
                return self._build_demo_forecast(self._active_demo or "upcoming_cold")
            cache_key = f"{self.settings['latitude']},{self.settings['longitude']}"
            cached = self._cache.get(cache_key)
            if cached and (time.time() - cached[0]) < 900:
                return {**cached[1], "data_source": "CACHED DATA"}

        try:
            data = self._fetch_open_meteo()
            with self._lock:
                self._cache[f"{self.settings['latitude']},{self.settings['longitude']}"] = (time.time(), data)
            return data
        except Exception:
            with self._lock:
                if cached:
                    return {**cached[1], "data_source": "CACHED DATA"}
            demo = self._build_demo_forecast("upcoming_cold")
            demo["data_source"] = "DEMO SCENARIO"
            demo["attribution"] = "Live Open-Meteo unreachable; showing clearly labelled deterministic demo forecast."
            return demo

    def _classify_temp(self, min_temp_c: float) -> str:
        t = self.settings["thresholds"]
        if min_temp_c <= t["critical_temp_c"]:
            return "Critical"
        if min_temp_c <= t["high_temp_c"]:
            return "High"
        if min_temp_c <= t["elevated_temp_c"]:
            return "Elevated"
        if min_temp_c <= t["watch_temp_c"]:
            return "Watch"
        return "Normal"

    def evaluate_risk(self, forecast: dict[str, Any]) -> dict[str, Any]:
        next_24 = forecast["hourly"][:24]
        min_24 = min((p["temp_c"] for p in next_24), default=forecast["current"]["temp_c"])
        max_24 = max((p["temp_c"] for p in next_24), default=forecast["current"]["temp_c"])
        drop_c = round(max_24 - min_24, 1)
        level = self._classify_temp(min_24)
        if level == "Normal" and drop_c >= self.settings["thresholds"]["rapid_drop_c"]:
            level = "Watch"

        if level == "Normal":
            explanation = "Forecast outdoor temperatures stay above your configured winter warning thresholds over the next 24 hours."
        else:
            explanation = (
                f"Forecast minimum ({min_24:.1f}°C) and expected temperature drop ({drop_c:.1f}°C) cross your configured "
                f"{level.lower()} outdoor threshold. Review heating readiness and monitor indoor shed temperatures."
            )

        return {
            "label": "PardaSutra Weather Risk Assessment",
            "is_official_government_warning": False,
            "risk_level": level,
            "horizon_hours": 24,
            "forecast_min_c": round(min_24, 1),
            "expected_drop_c": drop_c,
            "wind_kmh": forecast["current"]["wind_kmh"],
            "explanation": explanation,
            "rule_version": "rules-v1.0-configurable",
            "source": forecast["provider"],
            "data_source": forecast["data_source"],
            "evaluated_at_utc": datetime.now(timezone.utc).isoformat(),
            "checklist": [
                "Check that brooder heaters and fuel lines are ready.",
                "Inspect parda curtains and seals for cold drafts.",
                "Confirm Zone A–D temperature sensors are online.",
                "Review overnight indoor temperature readings.",
                "Verify configured CO and temperature alarms.",
            ],
        }

    def get_official_advisories(self) -> dict[str, Any]:
        return {
            "source": "India Meteorological Department (IMD)",
            "status": "NOT_CONFIGURED",
            "portal_url": "https://api.imd.gov.in",
            "message": "No verified official IMD advisory connected (requires IMD API portal credentials). PardaSutra does not fabricate government weather warnings.",
            "advisories": [],
            "last_checked_utc": datetime.now(timezone.utc).isoformat(),
        }

    def trigger_demo_scenario(self, scenario_id: str) -> dict[str, Any]:
        with self._lock:
            self._active_demo = scenario_id

        forecast = self._build_demo_forecast(scenario_id)
        risk = self.evaluate_risk(forecast)
        now_iso = datetime.now(timezone.utc).isoformat()

        if scenario_id == "upcoming_cold":
            self._store.register_live_alert({
                "alert_id": f"WX-PRE-{datetime.now(timezone.utc).strftime('%Y%m%d%H')}",
                "shed_id": "SHED-01",
                "zone_id": "ALL",
                "category": "WEATHER_PRE_ALERT",
                "severity": "WARNING",
                "title_en": "Cold-weather pre-alert — Shed 01 (24h ahead)",
                "explanation_en": f"DEMO SCENARIO: Forecast minimum {risk['forecast_min_c']}°C overnight (expected drop {risk['expected_drop_c']}°C). Preventive advisory only — indoor temperature is currently monitored separately.",
                "action_en": "Review heating readiness, inspect parda curtain latches, and confirm Zone A–D sensors are online.",
                "observed_at_utc": now_iso,
                "independent_of_cv": True,
            })
        elif scenario_id == "cold_indoor_confirmed":
            self._store.register_live_alert({
                "alert_id": f"WX-IND-{datetime.now(timezone.utc).strftime('%Y%m%d%H')}",
                "shed_id": "SHED-01",
                "zone_id": "B",
                "category": "WEATHER_INDOOR_TEMP",
                "severity": "HIGH",
                "title_en": "Weather + indoor temperature warning — Shed 01 Zone B",
                "explanation_en": "DEMO SCENARIO: Forecast cold conditions coincide with a declining indoor temperature in Zone B (25.8°C vs ~30.7°C target).",
                "action_en": "Inspect brooder heater output and north-east curtain seal immediately.",
                "observed_at_utc": now_iso,
                "independent_of_cv": True,
            })
        elif scenario_id == "combined_cold_cluster":
            self._store.register_live_alert({
                "alert_id": f"WX-CMB-{datetime.now(timezone.utc).strftime('%Y%m%d%H')}",
                "shed_id": "SHED-01",
                "zone_id": "B",
                "category": "COMBINED_ENV_BEHAVIOUR",
                "severity": "HIGH",
                "title_en": "Combined cold & clustering indicator — Zone B",
                "explanation_en": "DEMO SCENARIO: Forecast cold conditions coincide with lower indoor temperature (25.8°C) and increased clustering indicator in Zone B (possible association requiring inspection, not a confirmed diagnosis).",
                "action_en": "Verify heating, drafts, and minimum ventilation in Zone B.",
                "observed_at_utc": now_iso,
                "independent_of_cv": False,
            })
        elif scenario_id == "independent_co":
            self._store.register_live_alert({
                "alert_id": f"CO-CRIT-{datetime.now(timezone.utc).strftime('%Y%m%d%H')}",
                "shed_id": "SHED-01",
                "zone_id": "ALL",
                "category": "CO_HAZARD",
                "severity": "CRITICAL",
                "title_en": "Critical CO reading (55 ppm) — independent of weather & camera",
                "explanation_en": "DEMO SCENARIO: Carbon monoxide sensor crossed the configured critical threshold (50 ppm) independently of weather forecasts or camera state.",
                "action_en": "Follow farm safety procedures immediately, ventilate shed, and inspect combustion heaters.",
                "observed_at_utc": now_iso,
                "independent_of_cv": True,
            })

        return {"scenario_id": scenario_id, "forecast": forecast, "risk": risk}

    def list_notifications(self) -> list[dict[str, Any]]:
        alerts = self._store.list_alerts()
        with self._lock:
            read_ids = set(self._read_ids)
        return [
            {
                "notification_id": f"NOTIF-{a['alert_id']}",
                "alert_id": a["alert_id"],
                "title": a["title"],
                "description": a["observation"],
                "severity": a["severity"],
                "category": a["category"],
                "shed_id": a["shed_id"],
                "zone_id": a["zone_id"],
                "status": a["status"],
                "read": f"NOTIF-{a['alert_id']}" in read_ids,
                "timestamp_utc": a["timestamp_utc"],
                "delivery_channel": "In-app / Demo Preview",
                "delivery_status": "DEMO PREVIEW ONLY" if "DEMO SCENARIO" in a["observation"] else "IN-APP",
            }
            for a in alerts
        ]

    def mark_notification_read(self, notification_id: str) -> dict[str, Any]:
        with self._lock:
            self._read_ids.add(notification_id)
        return {"notification_id": notification_id, "read": True}
