"""FastAPI control plane connecting OpenCV 4-zone CV, Safety Kernel, SQLite offline spool & AWS."""

from __future__ import annotations

import base64
import os
import threading
from contextlib import asynccontextmanager
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from pardasutra.aws_pipeline import PardaSutraAwsPipeline
from pardasutra.cv_engine import analyze_overhead_sequence, analyze_uploaded_image, generate_brooding_sequence
from pardasutra.models import AlertSeverity, EscalationSession, SafetyAlert, ShedEvaluationResponse
from pardasutra.offline_spool import OfflineEventSpool
from pardasutra.safety_kernel import fuse_behavior_and_environment
from pardasutra.scenarios import SCENARIO_CATALOG, get_scenario_telemetry
from pardasutra.store import DemoFarmStore
from pardasutra.weather import DEMO_SCENARIOS, WeatherService


class EvaluateRequest(BaseModel):
    scenario_id: str = "normal_brooding"
    network_online: bool = True


class EscalationStartRequest(BaseModel):
    alert_id: str


class UploadFrameRequest(BaseModel):
    image_base64: str


class AlertNoteRequest(BaseModel):
    note: str = Field(min_length=1, max_length=500)
    author: str = "Farm Manager"


@dataclass
class RuntimeState:
    aws: PardaSutraAwsPipeline
    spool: OfflineEventSpool
    store: DemoFarmStore
    weather: WeatherService
    lock: threading.Lock = field(default_factory=threading.Lock)
    network_online: bool = True
    alerts_by_id: dict[str, SafetyAlert] = field(default_factory=dict)


def _overall_severity(alerts: list[SafetyAlert]) -> AlertSeverity:
    if any(a.severity == AlertSeverity.CRITICAL for a in alerts):
        return AlertSeverity.CRITICAL
    if any(a.severity == AlertSeverity.WARNING for a in alerts):
        return AlertSeverity.WARNING
    return AlertSeverity.OK


def create_app(
    aws_mode: Literal["moto", "live"] | None = None,
    frontend_dist_dir: Path | str | None = None,
    spool_db_path: Path | str | None = None,
) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app_instance: FastAPI):
        aws = PardaSutraAwsPipeline(mode=aws_mode)
        if spool_db_path is not None:
            resolved_spool = str(spool_db_path)
        else:
            env_spool = os.getenv("PARDASUTRA_SPOOL_DB")
            if env_spool:
                resolved_spool = env_spool
            else:
                data_dir = Path(__file__).resolve().parents[1] / "data"
                data_dir.mkdir(parents=True, exist_ok=True)
                resolved_spool = str(data_dir / "offline_spool.db")
        spool = OfflineEventSpool(resolved_spool)
        store = DemoFarmStore()
        weather = WeatherService(store)
        app_instance.state.rt = RuntimeState(aws=aws, spool=spool, store=store, weather=weather)
        try:
            yield
        finally:
            spool.close()
            aws.close()

    app = FastAPI(title="PardaSutra — Winter Brooding Safety System", version="0.1.0", lifespan=lifespan)
    allowed_origins_raw = os.getenv(
        "ALLOWED_ORIGINS",
        "https://pardasutra.amplify.app,http://localhost:5174,http://127.0.0.1:5174",
    )
    allowed_origins = [o.strip() for o in allowed_origins_raw.split(",") if o.strip()]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/api/health")
    def health() -> dict[str, Any]:
        rt: RuntimeState = app.state.rt
        return {
            "status": "ok",
            "aws_mode": rt.aws.mode,
            "pending_offline_events": rt.spool.count(),
            "data_source": "DEMO_DATA",
        }

    @app.get("/api/farms")
    def list_farms() -> list[dict[str, Any]]:
        return app.state.rt.store.farms

    @app.get("/api/sheds")
    def list_sheds(farm_id: str | None = None) -> list[dict[str, Any]]:
        sheds = app.state.rt.store.sheds
        return [s for s in sheds if not farm_id or s["farm_id"] == farm_id]

    @app.get("/api/zones")
    def list_zones(shed_id: str | None = None) -> list[dict[str, Any]]:
        zones = app.state.rt.store.zones
        return [z for z in zones if not shed_id or z["shed_id"] == shed_id]

    @app.get("/api/devices")
    def list_devices(shed_id: str | None = None) -> list[dict[str, Any]]:
        devices = app.state.rt.store.devices
        return [d for d in devices if not shed_id or d["shed_id"] == shed_id]

    @app.get("/api/telemetry")
    def list_telemetry(
        shed_id: str = "SHED-01",
        limit: int = Query(default=24, ge=1, le=200),
    ) -> list[dict[str, Any]]:
        rows = [r for r in app.state.rt.store.telemetry if r["shed_id"] == shed_id]
        return rows[-limit:]

    @app.get("/api/behaviour")
    def list_behaviour(shed_id: str | None = None) -> list[dict[str, Any]]:
        ev = app.state.rt.store.behaviour_events
        return [e for e in ev if not shed_id or e["shed_id"] == shed_id]

    @app.get("/api/alerts")
    def list_alerts(severity: str | None = None, status: str | None = None) -> list[dict[str, Any]]:
        return app.state.rt.store.list_alerts(severity=severity, status=status)

    @app.get("/api/incidents")
    def list_incidents(severity: str | None = None, status: str | None = None) -> list[dict[str, Any]]:
        return app.state.rt.store.list_alerts(severity=severity, status=status)

    @app.post("/api/alerts/{alert_id}/acknowledge")
    def acknowledge_alert(alert_id: str) -> dict[str, Any]:
        try:
            return app.state.rt.store.update_alert_status(alert_id, "ACKNOWLEDGED")
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

    @app.post("/api/alerts/{alert_id}/resolve")
    def resolve_alert(alert_id: str) -> dict[str, Any]:
        try:
            return app.state.rt.store.update_alert_status(alert_id, "RESOLVED")
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

    @app.post("/api/alerts/{alert_id}/notes")
    def add_alert_note(alert_id: str, req: AlertNoteRequest) -> dict[str, Any]:
        try:
            return app.state.rt.store.add_alert_note(alert_id, note=req.note, author=req.author)
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

    @app.get("/api/reports/summary")
    def report_summary(shed_id: str = "SHED-01") -> dict[str, Any]:
        return app.state.rt.store.build_report_summary(shed_id=shed_id)

    @app.get("/api/reports/export.csv")
    def export_report_csv(shed_id: str = "SHED-01") -> PlainTextResponse:
        csv_text = app.state.rt.store.export_csv(shed_id=shed_id)
        return PlainTextResponse(
            content=csv_text,
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="pardasutra-{shed_id.lower()}-report.csv"'},
        )

    @app.get("/api/scenarios")
    def list_scenarios() -> list[dict[str, str]]:
        return SCENARIO_CATALOG

    @app.get("/api/weather/scenarios")
    def list_weather_scenarios() -> list[dict[str, str]]:
        return DEMO_SCENARIOS

    @app.get("/api/weather/current")
    def weather_current(demo: bool = False) -> dict[str, Any]:
        fc = app.state.rt.weather.get_forecast(force_demo=demo)
        return {**fc["current"], "data_source": fc["data_source"], "provider": fc["provider"], "location": fc["location"], "fetched_at_utc": fc["fetched_at_utc"], "attribution": fc["attribution"]}

    @app.get("/api/weather/forecast")
    def weather_forecast(demo: bool = False) -> dict[str, Any]:
        return app.state.rt.weather.get_forecast(force_demo=demo)

    @app.get("/api/weather/risk")
    def weather_risk(demo: bool = False) -> dict[str, Any]:
        fc = app.state.rt.weather.get_forecast(force_demo=demo)
        return app.state.rt.weather.evaluate_risk(fc)

    @app.get("/api/weather/advisories")
    def weather_advisories() -> dict[str, Any]:
        return app.state.rt.weather.get_official_advisories()

    @app.get("/api/weather/alerts")
    def weather_alerts() -> list[dict[str, Any]]:
        return [a for a in app.state.rt.store.list_alerts() if "WEATHER" in a["category"] or "COMBINED" in a["category"]]

    @app.get("/api/farms/{farm_id}/weather-settings")
    def get_farm_weather_settings(farm_id: str) -> dict[str, Any]:
        return app.state.rt.weather.get_settings(farm_id)

    @app.put("/api/farms/{farm_id}/weather-settings")
    def put_farm_weather_settings(farm_id: str, patch: dict[str, Any]) -> dict[str, Any]:
        return app.state.rt.weather.update_settings(farm_id, patch)

    @app.post("/api/weather/demo/{scenario_id}")
    def run_weather_demo(scenario_id: str) -> dict[str, Any]:
        return app.state.rt.weather.trigger_demo_scenario(scenario_id)

    @app.get("/api/notifications")
    def list_notifications() -> list[dict[str, Any]]:
        return app.state.rt.weather.list_notifications()

    @app.patch("/api/notifications/{notification_id}/read")
    def mark_notif_read(notification_id: str) -> dict[str, Any]:
        return app.state.rt.weather.mark_notification_read(notification_id)

    @app.patch("/api/alerts/{alert_id}/acknowledge")
    def patch_ack_alert(alert_id: str) -> dict[str, Any]:
        try:
            return app.state.rt.store.update_alert_status(alert_id, "ACKNOWLEDGED")
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

    @app.get("/api/mobile/overview")
    def mobile_overview() -> dict[str, Any]:
        rt: RuntimeState = app.state.rt
        fc = rt.weather.get_forecast()
        risk = rt.weather.evaluate_risk(fc)
        return {
            "farm": rt.store.farms[0],
            "sheds": rt.store.sheds,
            "zones": [z for z in rt.store.zones if z["shed_id"] == "SHED-01"],
            "devices": rt.store.devices,
            "alerts": rt.store.list_alerts()[:5],
            "notifications": rt.weather.list_notifications(),
            "weather": fc["current"],
            "weather_data_source": fc["data_source"],
            "risk": risk,
        }

    @app.post("/api/evaluate", response_model=ShedEvaluationResponse)
    def evaluate_shed(req: EvaluateRequest) -> ShedEvaluationResponse:
        rt: RuntimeState = app.state.rt
        flock_age, zones, gas, ts = get_scenario_telemetry(req.scenario_id)
        bg, frames, dwell = generate_brooding_sequence(req.scenario_id)
        cv_res = analyze_overhead_sequence(
            scenario_id=req.scenario_id,
            background=bg,
            frames=frames,
            dwell_by_zone=dwell,
        )
        alerts = fuse_behavior_and_environment(
            shed_id="SHED-01",
            flock_age_days=flock_age,
            camera_occluded=cv_res.camera_occluded,
            zone_cv=cv_res.zones,
            zone_readings=zones,
            gas=gas,
            observed_at_utc=ts,
        )
        persisted_alerts: list[SafetyAlert] = []
        with rt.lock:
            rt.network_online = req.network_online
            for alert in alerts:
                bucket_15m = ts.strftime("%Y%m%d%H") + f"{(ts.minute // 15) * 15:02d}"
                idem_key = (
                    f"{alert.shed_id}#{alert.zone_id}#{alert.category.value}#"
                    f"{req.scenario_id}#{bucket_15m}#{int(alert.severity == AlertSeverity.CRITICAL)}"
                )
                if req.network_online:
                    _, enriched = rt.aws.persist_alert_idempotent(
                        idempotency_key=idem_key,
                        alert=alert,
                        heatmap_png_base64=cv_res.heatmap_png_base64,
                    )
                    rt.alerts_by_id[enriched.alert_id] = enriched
                    rt.store.register_live_alert(enriched.model_dump(mode="json"))
                    persisted_alerts.append(enriched)
                else:
                    rt.spool.enqueue(
                        idem_key,
                        {"alert": alert.model_dump(mode="json"), "heatmap_png_base64": cv_res.heatmap_png_base64},
                        ts.isoformat(),
                    )
                    rt.alerts_by_id[alert.alert_id] = alert
                    rt.store.register_live_alert(alert.model_dump(mode="json"))
                    persisted_alerts.append(alert)

        return ShedEvaluationResponse(
            scenario_id=req.scenario_id,
            shed_id="SHED-01",
            flock_age_days=flock_age,
            overall_severity=_overall_severity(persisted_alerts),
            observed_at_utc=ts,
            is_simulated=True,
            network_online=req.network_online,
            zone_readings=zones,
            gas_reading=gas,
            cv=cv_res,
            alerts=persisted_alerts,
            pending_offline_events=rt.spool.count(),
        )

    @app.post("/api/upload/frame")
    def upload_frame(req: UploadFrameRequest) -> dict[str, Any]:
        raw_b64 = req.image_base64.split(",", 1)[-1]
        try:
            img_bytes = base64.b64decode(raw_b64.encode("ascii"))
            cv_res = analyze_uploaded_image(img_bytes)
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Invalid uploaded image: {exc}") from exc
        return cv_res.model_dump(mode="json")

    @app.post("/api/spool/replay")
    def replay_offline_spool() -> dict[str, Any]:
        rt: RuntimeState = app.state.rt
        pending = rt.spool.list_pending()
        replayed = 0
        deduped = 0
        for idem_key, payload in pending:
            alert = SafetyAlert.model_validate(payload["alert"])
            created, enriched = rt.aws.persist_alert_idempotent(
                idempotency_key=idem_key,
                alert=alert,
                heatmap_png_base64=payload.get("heatmap_png_base64"),
            )
            rt.spool.ack(idem_key)
            with rt.lock:
                rt.alerts_by_id[enriched.alert_id] = enriched
            if created:
                replayed += 1
            else:
                deduped += 1
        with rt.lock:
            rt.network_online = True
        return {"replayed": replayed, "deduped": deduped, "pending_after": rt.spool.count()}

    @app.post("/api/escalation/start", response_model=EscalationSession)
    def start_escalation(req: EscalationStartRequest) -> EscalationSession:
        rt: RuntimeState = app.state.rt
        with rt.lock:
            alert = rt.alerts_by_id.get(req.alert_id)
        if alert is None:
            raise HTTPException(status_code=404, detail="Unknown alert_id")
        return rt.aws.start_escalation(alert)

    @app.post("/api/escalation/{session_id}/timeout", response_model=EscalationSession)
    def timeout_escalation(session_id: str) -> EscalationSession:
        rt: RuntimeState = app.state.rt
        return rt.aws.escalate_on_timeout(session_id)

    @app.post("/api/escalation/{session_id}/ack", response_model=EscalationSession)
    def ack_escalation(session_id: str) -> EscalationSession:
        rt: RuntimeState = app.state.rt
        return rt.aws.acknowledge_escalation(session_id)

    @app.get("/api/aws/stats")
    def aws_stats() -> dict[str, Any]:
        rt: RuntimeState = app.state.rt
        st = rt.aws.stats()
        st["pending_offline_events"] = rt.spool.count()
        return st

    dist_path = (
        Path(frontend_dist_dir)
        if frontend_dist_dir
        else Path(__file__).resolve().parents[2] / "frontend" / "dist"
    )
    if dist_path.exists() and (dist_path / "index.html").exists():
        assets = dist_path / "assets"
        if assets.exists():
            app.mount("/assets", StaticFiles(directory=str(assets)), name="assets")

        @app.get("/{full_path:path}", include_in_schema=False)
        def spa_fallback(full_path: str):
            if full_path.startswith("api/"):
                raise HTTPException(status_code=404, detail="API route not found")
            return FileResponse(str(dist_path / "index.html"))

    return app


app = create_app()
