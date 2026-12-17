"""FastAPI control plane connecting OpenCV 4-zone CV, Safety Kernel, SQLite offline spool & AWS."""

from __future__ import annotations

import threading
from contextlib import asynccontextmanager
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from pardasutra.aws_pipeline import PardaSutraAwsPipeline
from pardasutra.cv_engine import analyze_overhead_sequence, generate_brooding_sequence
from pardasutra.models import AlertSeverity, EscalationSession, SafetyAlert, ShedEvaluationResponse
from pardasutra.offline_spool import OfflineEventSpool
from pardasutra.safety_kernel import fuse_behavior_and_environment
from pardasutra.scenarios import SCENARIO_CATALOG, get_scenario_telemetry


class EvaluateRequest(BaseModel):
    scenario_id: str = "normal_brooding"
    network_online: bool = True


class EscalationStartRequest(BaseModel):
    alert_id: str


@dataclass
class RuntimeState:
    aws: PardaSutraAwsPipeline
    spool: OfflineEventSpool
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
) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app_instance: FastAPI):
        aws = PardaSutraAwsPipeline(mode=aws_mode)
        spool = OfflineEventSpool(":memory:")
        app_instance.state.rt = RuntimeState(aws=aws, spool=spool)
        try:
            yield
        finally:
            spool.close()
            aws.close()

    app = FastAPI(title="PardaSutra — Winter Brooding Safety System", version="0.1.0", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/api/health")
    def health() -> dict[str, Any]:
        rt: RuntimeState = app.state.rt
        return {"status": "ok", "aws_mode": rt.aws.mode, "pending_offline_events": rt.spool.count()}

    @app.get("/api/scenarios")
    def list_scenarios() -> list[dict[str, str]]:
        return SCENARIO_CATALOG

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
            shed_id="SHED-1",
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
                idem_key = f"{alert.shed_id}#{alert.zone_id}#{alert.category.value}#{req.scenario_id}#{int(alert.severity == AlertSeverity.CRITICAL)}"
                if req.network_online:
                    _, enriched = rt.aws.persist_alert_idempotent(
                        idempotency_key=idem_key,
                        alert=alert,
                        heatmap_png_base64=cv_res.heatmap_png_base64,
                    )
                    rt.alerts_by_id[enriched.alert_id] = enriched
                    persisted_alerts.append(enriched)
                else:
                    rt.spool.enqueue(
                        idem_key,
                        {"alert": alert.model_dump(mode="json"), "heatmap_png_base64": cv_res.heatmap_png_base64},
                        ts.isoformat(),
                    )
                    rt.alerts_by_id[alert.alert_id] = alert
                    persisted_alerts.append(alert)

        return ShedEvaluationResponse(
            scenario_id=req.scenario_id,
            shed_id="SHED-1",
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

        @app.get("/", include_in_schema=False)
        def index():
            return FileResponse(str(dist_path / "index.html"))

    return app


app = create_app()
