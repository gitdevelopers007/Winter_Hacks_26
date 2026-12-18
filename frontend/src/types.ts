export interface Farm {
  farm_id: string
  name: string
  location: string
  status: string
  shed_count: number
  zone_count: number
  total_chicks: number
  data_source: string
  label: string
  last_updated_utc: string
}

export interface Shed {
  shed_id: string
  farm_id: string
  name: string
  flock_age_days: number
  chick_count: number
  status: string
  zone_ids: string[]
}

export interface ZoneInfo {
  zone_key: string
  shed_id: string
  zone_id: string
  name: string
  status: string
  status_label: string
  temp_c: number | null
  rh_pct: number | null
  estimated_chicks: number
  occupancy_pct: number
  movement_index: number
  has_camera: boolean
  has_temp_rh: boolean
  has_gas: boolean
  active_alerts: number
  camera_id: string
}

export interface DeviceInfo {
  device_id: string
  type: string
  shed_id: string
  zone_id: string
  status: string
  signal: string
  battery: string
  last_seen_utc: string
  notes: string
}

export interface TelemetryPoint {
  timestamp_utc: string
  hour_label: string
  shed_id: string
  zone_id: string
  temp_c: number
  zone_a_temp_c: number
  rh_pct: number
  co_ppm: number
  nh3_ppm: number
  co2_ppm: number
  occupancy_pct: number
  movement_index: number
}

export interface BehaviourEvent {
  event_id: string
  shed_id: string
  zone_id: string
  timestamp_utc: string
  event_type: string
  duration_min: number
  occupancy_pct: number
  movement_index: number
  temp_c: number
  interpretation: string
  uncertainty: string
}

export interface AlertItem {
  alert_id: string
  shed_id: string
  zone_id: string
  category: string
  severity: 'INFO' | 'WARNING' | 'HIGH' | 'CRITICAL'
  status: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED'
  title: string
  observation: string
  source_device: string
  sensor_values: Record<string, number | null>
  recommended_inspection: string
  timestamp_utc: string
  independent_of_cv: boolean
  notes: Array<{ ts: string; author: string; note: string }>
  audit_trail: Array<{ ts: string; action: string; detail: string }>
}

export interface Scenario {
  scenario_id: string
  title: string
  description: string
}

export interface CvZone {
  zone_id: string
  occupancy_pct: number
  optical_flow: number
  dwell_seconds: number
  is_static_dense_cluster: boolean
}

export interface CvResult {
  scenario_id: string
  frame_source?: string
  camera_occluded: boolean
  mean_brightness: number
  elapsed_ms: number
  zones: Record<string, CvZone>
  heatmap_png_base64: string
}

export interface EvalResponse {
  scenario_id: string
  shed_id: string
  flock_age_days: number
  overall_severity: 'OK' | 'WARNING' | 'CRITICAL'
  observed_at_utc: string
  network_online: boolean
  zone_readings: Array<{ zone_id: string; temp_c: number; rh_pct: number; sensor_online: boolean; is_stale: boolean }>
  gas_reading: { co_ppm: number; nh3_ppm: number; co2_ppm: number; sensor_online: boolean }
  cv: CvResult
  alerts: Array<{
    alert_id: string
    zone_id: string
    category: string
    severity: 'OK' | 'WARNING' | 'CRITICAL'
    title_en: string
    title_hi: string
    explanation_en: string
    explanation_hi: string
    action_en: string
    action_hi: string
    independent_of_cv: boolean
    s3_evidence_key: string | null
  }>
  pending_offline_events: number
}

export interface EscalationSession {
  session_id: string
  alert_id: string
  severity: string
  active_recipient: string
  status: string
  events: string[]
}

export interface AwsStats {
  ddb_alerts_count: number
  s3_evidence_keys: string[]
  sns_published_count: number
  pending_offline_events: number
  escalations: EscalationSession[]
}

export interface ReportSummary {
  shed_id: string
  data_source: string
  generated_at_utc: string
  device_uptime_pct: number
  total_devices: number
  online_devices: number
  alert_counts: Record<string, number>
  telemetry_points: number
  avg_temp_c: number
  max_co_ppm: number
  max_nh3_ppm: number
}
