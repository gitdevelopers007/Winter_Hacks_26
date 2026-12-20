import type {
  AlertItem,
  AwsStats,
  BehaviourEvent,
  CvResult,
  DeviceInfo,
  EscalationSession,
  EvalResponse,
  Farm,
  ReportSummary,
  Scenario,
  Shed,
  TelemetryPoint,
  ZoneInfo,
} from './types'

const API_BASE = ((import.meta as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

export function apiUrl(path: string): string {
  return `${API_BASE}${path}`
}

async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(apiUrl(url), { headers: { 'Content-Type': 'application/json' }, ...init })
  if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`)
  return res.json() as Promise<T>
}

export const api = {
  health: () => getJson<{ status: string; aws_mode: string; pending_offline_events: number; data_source: string }>('/api/health'),
  farms: () => getJson<Farm[]>('/api/farms'),
  sheds: (farmId?: string) => getJson<Shed[]>(farmId ? `/api/sheds?farm_id=${farmId}` : '/api/sheds'),
  zones: (shedId?: string) => getJson<ZoneInfo[]>(shedId ? `/api/zones?shed_id=${shedId}` : '/api/zones'),
  devices: (shedId?: string) => getJson<DeviceInfo[]>(shedId ? `/api/devices?shed_id=${shedId}` : '/api/devices'),
  telemetry: (shedId = 'SHED-01', limit = 24) => getJson<TelemetryPoint[]>(`/api/telemetry?shed_id=${shedId}&limit=${limit}`),
  behaviour: (shedId?: string) => getJson<BehaviourEvent[]>(shedId ? `/api/behaviour?shed_id=${shedId}` : '/api/behaviour'),
  alerts: (severity?: string, status?: string) => {
    const q = new URLSearchParams()
    if (severity && severity !== 'ALL') q.set('severity', severity)
    if (status && status !== 'ALL') q.set('status', status)
    return getJson<AlertItem[]>(`/api/alerts${q.toString() ? `?${q}` : ''}`)
  },
  acknowledgeAlert: (id: string) => getJson<AlertItem>(`/api/alerts/${id}/acknowledge`, { method: 'POST' }),
  resolveAlert: (id: string) => getJson<AlertItem>(`/api/alerts/${id}/resolve`, { method: 'POST' }),
  addAlertNote: (id: string, note: string) =>
    getJson<AlertItem>(`/api/alerts/${id}/notes`, { method: 'POST', body: JSON.stringify({ note, author: 'Farm Manager' }) }),
  reportSummary: (shedId = 'SHED-01') => getJson<ReportSummary>(`/api/reports/summary?shed_id=${shedId}`),
  scenarios: () => getJson<Scenario[]>('/api/scenarios'),
  evaluate: (scenario_id: string, network_online = true) =>
    getJson<EvalResponse>('/api/evaluate', { method: 'POST', body: JSON.stringify({ scenario_id, network_online }) }),
  uploadFrame: (image_base64: string) =>
    getJson<CvResult>('/api/upload/frame', { method: 'POST', body: JSON.stringify({ image_base64 }) }),
  replaySpool: () => getJson<{ replayed: number; deduped: number; pending_after: number }>('/api/spool/replay', { method: 'POST' }),
  startEscalation: (alert_id: string) =>
    getJson<EscalationSession>('/api/escalation/start', { method: 'POST', body: JSON.stringify({ alert_id }) }),
  timeoutEscalation: (id: string) => getJson<EscalationSession>(`/api/escalation/${id}/timeout`, { method: 'POST' }),
  ackEscalation: (id: string) => getJson<EscalationSession>(`/api/escalation/${id}/ack`, { method: 'POST' }),
  awsStats: () => getJson<AwsStats>('/api/aws/stats'),
  weatherForecast: (demo = false) => getJson<any>(`/api/weather/forecast${demo ? '?demo=true' : ''}`),
  weatherRisk: (demo = false) => getJson<any>(`/api/weather/risk${demo ? '?demo=true' : ''}`),
  weatherAdvisories: () => getJson<any>('/api/weather/advisories'),
  weatherScenarios: () => getJson<Array<{ id: string; title: string; description: string }>>('/api/weather/scenarios'),
  runWeatherDemo: (scenarioId: string) => getJson<any>(`/api/weather/demo/${scenarioId}`, { method: 'POST' }),
  weatherSettings: (farmId = 'FARM-01') => getJson<any>(`/api/farms/${farmId}/weather-settings`),
  saveWeatherSettings: (farmId: string, patch: any) =>
    getJson<any>(`/api/farms/${farmId}/weather-settings`, { method: 'PUT', body: JSON.stringify(patch) }),
  notifications: () => getJson<any[]>('/api/notifications'),
  markNotificationRead: (id: string) => getJson<any>(`/api/notifications/${id}/read`, { method: 'PATCH' }),
  mobileOverview: () => getJson<any>('/api/mobile/overview'),
}
