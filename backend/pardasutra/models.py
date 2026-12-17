"""Domain models for PardaSutra (zone telemetry, CV metrics, alerts, offline spool & AWS)."""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Literal

from pydantic import BaseModel, Field


class AlertSeverity(str, Enum):
    OK = "OK"
    WARNING = "WARNING"
    CRITICAL = "CRITICAL"


class AlertCategory(str, Enum):
    ALL_CLEAR = "ALL_CLEAR"
    BENIGN_ACTIVITY = "BENIGN_ACTIVITY"
    COLD_CLUSTERING_PRECURSOR = "COLD_CLUSTERING_PRECURSOR"
    NON_THERMAL_CLUSTERING = "NON_THERMAL_CLUSTERING"
    CO_HAZARD = "CO_HAZARD"
    NH3_HAZARD = "NH3_HAZARD"
    CO2_HAZARD = "CO2_HAZARD"
    HUMIDITY_OUT_OF_RANGE = "HUMIDITY_OUT_OF_RANGE"
    SENSOR_FAULT = "SENSOR_FAULT"
    CAMERA_OCCLUDED = "CAMERA_OCCLUDED"


class ZoneReading(BaseModel):
    zone_id: Literal["Z1", "Z2", "Z3", "Z4"]
    temp_c: float
    rh_pct: float
    sensor_online: bool = True
    is_stale: bool = False
    sensor_age_seconds: int = 0
    is_simulated: bool = True


class GasReading(BaseModel):
    co_ppm: float = Field(ge=0.0)
    nh3_ppm: float = Field(ge=0.0)
    co2_ppm: float = Field(ge=0.0)
    sensor_online: bool = True
    is_stale: bool = False
    is_simulated: bool = True


class ZoneCvMetrics(BaseModel):
    zone_id: Literal["Z1", "Z2", "Z3", "Z4"]
    occupancy_pct: float = Field(ge=0.0, le=100.0)
    optical_flow: float = Field(ge=0.0)
    dwell_seconds: int = Field(ge=0)
    is_static_dense_cluster: bool


class CvAnalysisResult(BaseModel):
    scenario_id: str
    frame_source: Literal["SYNTHETIC_DEMO_VIDEO", "UPLOADED_IMAGE"] = "SYNTHETIC_DEMO_VIDEO"
    camera_occluded: bool
    mean_brightness: float
    elapsed_ms: float
    zones: dict[str, ZoneCvMetrics]
    heatmap_png_base64: str


class SafetyAlert(BaseModel):
    alert_id: str
    shed_id: str
    zone_id: str
    category: AlertCategory
    severity: AlertSeverity
    title_en: str
    title_hi: str
    explanation_en: str
    explanation_hi: str
    action_en: str
    action_hi: str
    triggered_by_camera: bool
    independent_of_cv: bool
    s3_evidence_key: str | None = None
    observed_at_utc: datetime
    is_simulated: bool = True


class EscalationSession(BaseModel):
    session_id: str
    alert_id: str
    severity: AlertSeverity
    active_recipient: Literal["SHED_SUPERVISOR", "FARM_OWNER"]
    status: Literal["WAITING_FOR_ACK", "ESCALATED_TO_OWNER", "ACKNOWLEDGED"]
    execution_arn: str
    task_token: str
    events: list[str]
    updated_at_utc: datetime


class ShedEvaluationResponse(BaseModel):
    scenario_id: str
    shed_id: str
    flock_age_days: int
    overall_severity: AlertSeverity
    observed_at_utc: datetime
    is_simulated: bool = True
    network_online: bool = True
    zone_readings: list[ZoneReading]
    gas_reading: GasReading
    cv: CvAnalysisResult
    alerts: list[SafetyAlert]
    pending_offline_events: int = 0
