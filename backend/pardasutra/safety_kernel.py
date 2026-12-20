"""Strictly isolated poultry brooding gas & environmental safety kernel.

Architectural guarantee: This module imports ZERO symbols from `cv2` or `cv_engine`.
CO, NH3, CO2, and sensor-fault alarms fire strictly independently of camera state.
Thresholds grounded in Aviagen (Ross) & Cobb-Vantress broiler brooding guidelines:
  - CO:  < 10 ppm target | >= 10 ppm WARN | >= 50 ppm CRITICAL (life safety!)
  - NH3: < 10 ppm target | >= 10 ppm WARN | >= 20 ppm CRITICAL
  - CO2: < 3000 ppm target | >= 3000 ppm WARN | >= 5000 ppm CRITICAL
  - RH:  Days 1-3: 60-70% | Days 4-14: 45-65%
"""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from pardasutra.models import (
    AlertCategory,
    AlertSeverity,
    GasReading,
    SafetyAlert,
    ZoneCvMetrics,
    ZoneReading,
)

# Authoritative Aviagen Ross / Cobb-Vantress brooding gas & RH thresholds
CO_WARN_PPM = 10.0
CO_CRITICAL_PPM = 50.0
NH3_WARN_PPM = 10.0
NH3_CRITICAL_PPM = 20.0
CO2_WARN_PPM = 3000.0
CO2_CRITICAL_PPM = 5000.0
SENSOR_STALE_MAX_SECONDS = 180

# Behavioral correlation constants
TEMP_DROP_DELTA_C = 2.5
MIN_STATIC_DWELL_SECONDS = 180


def _target_brooding_rh_range(flock_age_days: int) -> tuple[float, float]:
    """Aviagen/Cobb brooding RH target: Days 1-3: 60-70%, Days 4+: 45-65%."""
    if flock_age_days <= 3:
        return 60.0, 70.0
    return 45.0, 65.0


_ZONE_DISPLAY_MAP = {"Z1": "A", "Z2": "B", "Z3": "C", "Z4": "D"}


def _zone_label(zone_id: str) -> str:
    """Map internal zone codes (Z1-Z4) to UI display labels (A-D)."""
    return _ZONE_DISPLAY_MAP.get(zone_id, zone_id)


def _target_brooding_temp_c(flock_age_days: int) -> float:
    """Approximate brooding target curve: ~32°C Day 1 stepping down ~0.4°C/day to ~24°C."""
    return max(24.0, round(32.5 - 0.45 * max(1, flock_age_days), 1))


def evaluate_independent_gas_safety(
    *,
    shed_id: str,
    gas: GasReading,
    zone_readings: list[ZoneReading],
    flock_age_days: int,
    observed_at_utc: datetime | None = None,
) -> list[SafetyAlert]:
    """Evaluate gas hazards & sensor faults with zero dependence on camera/CV state."""
    ts = observed_at_utc or datetime.now(timezone.utc)
    alerts: list[SafetyAlert] = []

    if not gas.sensor_online or gas.is_stale:
        alerts.append(
            SafetyAlert(
                alert_id=f"ALT-GASFAULT-{uuid.uuid4().hex[:6].upper()}",
                shed_id=shed_id,
                zone_id="SHED",
                category=AlertCategory.SENSOR_FAULT,
                severity=AlertSeverity.WARNING,
                title_en="Gas Sensor Offline / Stale Data",
                title_hi="गैस सेंसर ऑफलाइन / पुराना डेटा",
                explanation_en="Electrochemical gas module (ZE07-CO / ZE03-NH3) is offline or stale; air quality cannot be verified.",
                explanation_hi="गैस सेंसर ऑफलाइन है; हवा की शुद्धता की पुष्टि नहीं हो सकी।",
                action_en="Inspect gas sensor wiring & check shed brooders manually immediately.",
                action_hi="तुरंत गैस सेंसर कनेक्शन और हीटर/ब्रूडर की जांच करें।",
                triggered_by_camera=False,
                independent_of_cv=True,
                observed_at_utc=ts,
                is_simulated=gas.is_simulated,
            )
        )
    else:
        if gas.co_ppm >= CO_CRITICAL_PPM:
            alerts.append(
                SafetyAlert(
                    alert_id=f"ALT-CO-{uuid.uuid4().hex[:6].upper()}",
                    shed_id=shed_id,
                    zone_id="SHED",
                    category=AlertCategory.CO_HAZARD,
                    severity=AlertSeverity.CRITICAL,
                    title_en=f"CRITICAL CO GAS: {gas.co_ppm:.0f} ppm (Independent Alarm)",
                    title_hi=f"गंभीर CO गैस खतरा: {gas.co_ppm:.0f} ppm",
                    explanation_en=(
                        f"Carbon monoxide reached {gas.co_ppm:.1f} ppm (>= {CO_CRITICAL_PPM:.0f} ppm Aviagen/Cobb danger zone). "
                        "Fired independently of camera status. Prototype alert — NOT a UL/EN life-safety detector."
                    ),
                    explanation_hi=(
                        f"कार्बन मोनोऑक्साइड {gas.co_ppm:.1f} ppm हो गया है (>= {CO_CRITICAL_PPM:.0f} ppm खतरनाक स्तर)। "
                        "यह अलर्ट कैमरे से स्वतंत्र है।"
                    ),
                    action_en="Open curtains/ventilation immediately, shut faulty heater/brooder, and evacuate workers until clear.",
                    action_hi="तुरंत पर्दे खोलें, हवा का संचार बढ़ाएं और खराब हीटर/ब्रूडर बंद करें।",
                    triggered_by_camera=False,
                    independent_of_cv=True,
                    observed_at_utc=ts,
                    is_simulated=gas.is_simulated,
                )
            )
        elif gas.co_ppm >= CO_WARN_PPM:
            alerts.append(
                SafetyAlert(
                    alert_id=f"ALT-COW-{uuid.uuid4().hex[:6].upper()}",
                    shed_id=shed_id,
                    zone_id="SHED",
                    category=AlertCategory.CO_HAZARD,
                    severity=AlertSeverity.WARNING,
                    title_en=f"Elevated CO Warning: {gas.co_ppm:.0f} ppm",
                    title_hi=f"बढ़ी हुई CO चेतावनी: {gas.co_ppm:.0f} ppm",
                    explanation_en=f"CO is {gas.co_ppm:.1f} ppm (> {CO_WARN_PPM:.0f} ppm brooding max). Check heater combustion.",
                    explanation_hi=f"CO स्तर {gas.co_ppm:.1f} ppm है (> {CO_WARN_PPM:.0f} ppm सीमा)।",
                    action_en="Increase minimum ventilation slightly and inspect gas/coal brooder flame.",
                    action_hi="न्यूनतम वेंटिलेशन बढ़ाएं और हीटर/ब्रूडर की लौ जांचें।",
                    triggered_by_camera=False,
                    independent_of_cv=True,
                    observed_at_utc=ts,
                    is_simulated=gas.is_simulated,
                )
            )

        if gas.nh3_ppm >= NH3_CRITICAL_PPM:
            alerts.append(
                SafetyAlert(
                    alert_id=f"ALT-NH3-{uuid.uuid4().hex[:6].upper()}",
                    shed_id=shed_id,
                    zone_id="SHED",
                    category=AlertCategory.NH3_HAZARD,
                    severity=AlertSeverity.CRITICAL,
                    title_en=f"CRITICAL Ammonia (NH3): {gas.nh3_ppm:.0f} ppm",
                    title_hi=f"गंभीर अमोनिया (NH3): {gas.nh3_ppm:.0f} ppm",
                    explanation_en=f"NH3 reached {gas.nh3_ppm:.1f} ppm (>= {NH3_CRITICAL_PPM:.0f} ppm respiratory damage risk).",
                    explanation_hi=f"अमोनिया {gas.nh3_ppm:.1f} ppm हो गया है। सांस से जुड़े रोगों का उच्च जोखिम।",
                    action_en="Flush litter zone with fresh air ventilation and inspect wet litter near drinkers.",
                    action_hi="वेंटिलेशन चालू करें और ड्रिंकर के पास गीली लिटर जांचें।",
                    triggered_by_camera=False,
                    independent_of_cv=True,
                    observed_at_utc=ts,
                    is_simulated=gas.is_simulated,
                )
            )
        elif gas.nh3_ppm >= NH3_WARN_PPM:
            alerts.append(
                SafetyAlert(
                    alert_id=f"ALT-NH3W-{uuid.uuid4().hex[:6].upper()}",
                    shed_id=shed_id,
                    zone_id="SHED",
                    category=AlertCategory.NH3_HAZARD,
                    severity=AlertSeverity.WARNING,
                    title_en=f"Ammonia Warning: {gas.nh3_ppm:.0f} ppm",
                    title_hi=f"अमोनिया चेतावनी: {gas.nh3_ppm:.0f} ppm",
                    explanation_en=f"NH3 at {gas.nh3_ppm:.1f} ppm (> {NH3_WARN_PPM:.0f} ppm ideal brooding limit).",
                    explanation_hi=f"अमोनिया {gas.nh3_ppm:.1f} ppm (> {NH3_WARN_PPM:.0f} ppm सीमा)।",
                    action_en="Inspect litter moisture and adjust exhaust cycle.",
                    action_hi="लिटर की नमी जांचें और एग्जॉस्ट फैन चलाएं।",
                    triggered_by_camera=False,
                    independent_of_cv=True,
                    observed_at_utc=ts,
                    is_simulated=gas.is_simulated,
                )
            )

        if gas.co2_ppm >= CO2_CRITICAL_PPM:
            alerts.append(
                SafetyAlert(
                    alert_id=f"ALT-CO2-{uuid.uuid4().hex[:6].upper()}",
                    shed_id=shed_id,
                    zone_id="SHED",
                    category=AlertCategory.CO2_HAZARD,
                    severity=AlertSeverity.CRITICAL,
                    title_en=f"CRITICAL CO2: {gas.co2_ppm:.0f} ppm",
                    title_hi=f"गंभीर CO2: {gas.co2_ppm:.0f} ppm",
                    explanation_en=f"CO2 reached {gas.co2_ppm:.0f} ppm (>= {CO2_CRITICAL_PPM:.0f} ppm; severe ventilation deficit).",
                    explanation_hi=f"CO2 स्तर {gas.co2_ppm:.0f} ppm है। हवा की भारी कमी।",
                    action_en="Increase minimum ventilation immediately and verify side curtains are not sealed shut.",
                    action_hi="तुरंत वेंटिलेशन बढ़ाएं और साइड पर्दे जांचें।",
                    triggered_by_camera=False,
                    independent_of_cv=True,
                    observed_at_utc=ts,
                    is_simulated=gas.is_simulated,
                )
            )
        elif gas.co2_ppm >= CO2_WARN_PPM:
            alerts.append(
                SafetyAlert(
                    alert_id=f"ALT-CO2W-{uuid.uuid4().hex[:6].upper()}",
                    shed_id=shed_id,
                    zone_id="SHED",
                    category=AlertCategory.CO2_HAZARD,
                    severity=AlertSeverity.WARNING,
                    title_en=f"Elevated CO2 Warning: {gas.co2_ppm:.0f} ppm",
                    title_hi=f"CO2 चेतावनी: {gas.co2_ppm:.0f} ppm",
                    explanation_en=f"CO2 at {gas.co2_ppm:.0f} ppm (> {CO2_WARN_PPM:.0f} ppm Aviagen/Cobb max).",
                    explanation_hi=f"CO2 स्तर {gas.co2_ppm:.0f} ppm (> {CO2_WARN_PPM:.0f} ppm सीमा)।",
                    action_en="Increase air exchange rate slightly without causing cold floor drafts.",
                    action_hi="ठंडी हवा का झोंका बचाते हुए एयर एक्सचेंज बढ़ाएं।",
                    triggered_by_camera=False,
                    independent_of_cv=True,
                    observed_at_utc=ts,
                    is_simulated=gas.is_simulated,
                )
            )

    # Check per-zone SHT31 sensor health + Aviagen/Cobb RH brooding window
    rh_low, rh_high = _target_brooding_rh_range(flock_age_days)
    for zr in zone_readings:
        zlabel = _zone_label(zr.zone_id)
        if not zr.sensor_online or zr.is_stale or zr.sensor_age_seconds > SENSOR_STALE_MAX_SECONDS:
            alerts.append(
                SafetyAlert(
                    alert_id=f"ALT-ZF-{zr.zone_id}-{uuid.uuid4().hex[:5].upper()}",
                    shed_id=shed_id,
                    zone_id=zr.zone_id,
                    category=AlertCategory.SENSOR_FAULT,
                    severity=AlertSeverity.WARNING,
                    title_en=f"Zone {zlabel} Temp/RH Sensor Fault",
                    title_hi=f"ज़ोन {zlabel} तापमान सेंसर खराब/ऑफलाइन",
                    explanation_en=f"Zone {zlabel} SHT31 reading missing or stale ({zr.sensor_age_seconds}s old).",
                    explanation_hi=f"ज़ोन {zlabel} का सेंसर डेटा पुराना या बंद है ({zr.sensor_age_seconds}s)।",
                    action_en=f"Check sensor probe cable and dust filter cap in Zone {zlabel}.",
                    action_hi=f"ज़ोन {zlabel} में सेंसर तार और डस्ट कैप जांचें।",
                    triggered_by_camera=False,
                    independent_of_cv=True,
                    observed_at_utc=ts,
                    is_simulated=zr.is_simulated,
                )
            )
        elif zr.rh_pct < rh_low or zr.rh_pct > rh_high:
            alerts.append(
                SafetyAlert(
                    alert_id=f"ALT-RH-{zr.zone_id}-{uuid.uuid4().hex[:5].upper()}",
                    shed_id=shed_id,
                    zone_id=zr.zone_id,
                    category=AlertCategory.HUMIDITY_OUT_OF_RANGE,
                    severity=AlertSeverity.WARNING,
                    title_en=f"Zone {zlabel}: Humidity Out of Range ({zr.rh_pct:.0f}%)",
                    title_hi=f"ज़ोन {zlabel}: नमी सीमा से बाहर ({zr.rh_pct:.0f}%)",
                    explanation_en=(
                        f"Zone {zlabel} RH is {zr.rh_pct:.0f}% (Day {flock_age_days} Aviagen/Cobb target: {rh_low:.0f}–{rh_high:.0f}%)."
                    ),
                    explanation_hi=(
                        f"ज़ोन {zlabel} की नमी {zr.rh_pct:.0f}% है (लक्ष्य: {rh_low:.0f}–{rh_high:.0f}%)।"
                    ),
                    action_en=f"Adjust minimum ventilation / litter drying around Zone {zlabel}.",
                    action_hi=f"ज़ोन {zlabel} में वेंटिलेशन और लिटर की नमी संतुलित करें।",
                    triggered_by_camera=False,
                    independent_of_cv=True,
                    observed_at_utc=ts,
                    is_simulated=zr.is_simulated,
                )
            )

    return alerts


def fuse_behavior_and_environment(
    *,
    shed_id: str,
    flock_age_days: int,
    camera_occluded: bool,
    zone_cv: dict[str, ZoneCvMetrics],
    zone_readings: list[ZoneReading],
    gas: GasReading,
    observed_at_utc: datetime | None = None,
) -> list[SafetyAlert]:
    """Combine independent gas alarms with explainable zone-persistence x Temp/RH correlation."""
    ts = observed_at_utc or datetime.now(timezone.utc)
    alerts = evaluate_independent_gas_safety(
        shed_id=shed_id,
        gas=gas,
        zone_readings=zone_readings,
        flock_age_days=flock_age_days,
        observed_at_utc=ts,
    )

    if camera_occluded:
        alerts.append(
            SafetyAlert(
                alert_id=f"ALT-CAM-{uuid.uuid4().hex[:6].upper()}",
                shed_id=shed_id,
                zone_id="SHED",
                category=AlertCategory.CAMERA_OCCLUDED,
                severity=AlertSeverity.WARNING,
                title_en="Overhead Camera Occluded / Low Light",
                title_hi="कैमरा अवरुद्ध / धूल या कम रोशनी",
                explanation_en=(
                    "Camera brightness fell below reliable threshold. Clustering CV paused — "
                    "independent gas & temperature safety alarms remain ACTIVE."
                ),
                explanation_hi="कैमरा साफ नहीं दिख रहा। गैस और तापमान अलर्ट अभी भी सक्रिय हैं।",
                action_en="Wipe overhead camera lens for dust/ammonia haze and verify shed lighting.",
                action_hi="कैमरे का लेंस साफ करें और शेड की लाइट जांचें।",
                triggered_by_camera=True,
                independent_of_cv=False,
                observed_at_utc=ts,
                is_simulated=gas.is_simulated,
            )
        )
        return alerts

    online_temps = [z.temp_c for z in zone_readings if z.sensor_online and not z.is_stale]
    mean_temp = sum(online_temps) / len(online_temps) if online_temps else _target_brooding_temp_c(flock_age_days)
    target_temp = _target_brooding_temp_c(flock_age_days)
    readings_by_zone = {z.zone_id: z for z in zone_readings}

    for zone_id, cv_m in zone_cv.items():
        if not (cv_m.is_static_dense_cluster and cv_m.dwell_seconds >= MIN_STATIC_DWELL_SECONDS):
            continue

        zlabel = _zone_label(zone_id)
        zr = readings_by_zone.get(zone_id)
        if zr and zr.sensor_online and not zr.is_stale:
            drop_vs_mean = mean_temp - zr.temp_c
            drop_vs_target = target_temp - zr.temp_c
            if drop_vs_mean >= TEMP_DROP_DELTA_C or drop_vs_target >= TEMP_DROP_DELTA_C:
                alerts.append(
                    SafetyAlert(
                        alert_id=f"ALT-COLD-{zone_id}-{uuid.uuid4().hex[:5].upper()}",
                        shed_id=shed_id,
                        zone_id=zone_id,
                        category=AlertCategory.COLD_CLUSTERING_PRECURSOR,
                        severity=AlertSeverity.WARNING,
                        title_en=f"Zone {zlabel}: Cold-Related Clustering Precursor",
                        title_hi=f"ज़ोन {zlabel}: ठंड से चूजों का जमावड़ा",
                        explanation_en=(
                            f"Sustained dense cluster ({cv_m.occupancy_pct:.1f}% occupancy, low flow {cv_m.optical_flow:.2f}) "
                            f"persisted {cv_m.dwell_seconds // 60} min while Zone {zlabel} dropped to {zr.temp_c:.1f}°C "
                            f"({drop_vs_mean:.1f}°C below shed mean {mean_temp:.1f}°C; Day {flock_age_days} target ~{target_temp:.1f}°C)."
                        ),
                        explanation_hi=(
                            f"ज़ोन {zlabel} में {cv_m.dwell_seconds // 60} मिनट से चूजे एक जगह ठहरे हुए हैं और "
                            f"तापमान {zr.temp_c:.1f}°C है (औसत से {drop_vs_mean:.1f}°C कम)।"
                        ),
                        action_en=f"Inspect Zone {zlabel} curtain seal for cold drafts and check nearby brooder/heater output.",
                        action_hi=f"ज़ोन {zlabel} के पर्दे में हवा का रिसाव और हीटर जांचें।",
                        triggered_by_camera=True,
                        independent_of_cv=False,
                        observed_at_utc=ts,
                        is_simulated=zr.is_simulated,
                    )
                )
                continue

        alerts.append(
            SafetyAlert(
                alert_id=f"ALT-CLUST-{zone_id}-{uuid.uuid4().hex[:5].upper()}",
                shed_id=shed_id,
                zone_id=zone_id,
                category=AlertCategory.NON_THERMAL_CLUSTERING,
                severity=AlertSeverity.WARNING,
                title_en=f"Zone {zlabel}: Persistent Static Clustering (Check Cause)",
                title_hi=f"ज़ोन {zlabel}: चूजों का लगातार जमावड़ा (कारण जांचें)",
                explanation_en=(
                    f"Dense low-motion cluster ({cv_m.occupancy_pct:.1f}%, flow {cv_m.optical_flow:.2f}) "
                    f"persisted {cv_m.dwell_seconds // 60} min without a measured temp drop. Possible light glare, draft, or panic huddle."
                ),
                explanation_hi=(
                    f"ज़ोन {zlabel} में तापमान सामान्य होने पर भी चूजे {cv_m.dwell_seconds // 60} मिनट से इकट्ठा हैं।"
                ),
                action_en=f"Visually inspect Zone {zlabel} for stray noise, harsh sunlight patch, or feeder blockage.",
                action_hi=f"ज़ोन {zlabel} में तेज़ रोशनी, शोर या फीडर रुकावट जांचें।",
                triggered_by_camera=True,
                independent_of_cv=False,
                observed_at_utc=ts,
                is_simulated=gas.is_simulated,
            )
        )

    return alerts
