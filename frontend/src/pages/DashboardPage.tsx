import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AlertTriangle, ArrowRight, CheckCircle2, Cpu, Thermometer, Wind } from 'lucide-react'
import { api } from '../api'
import { Shell } from '../components/Shell'
import type { AlertItem, DeviceInfo, Farm, TelemetryPoint, ZoneInfo } from '../types'

function statusPill(status: string) {
  if (status === 'CRITICAL' || status === 'HIGH') return 'pill-crit'
  if (status === 'WARNING') return 'pill-warn'
  if (status === 'INFO') return 'pill-info'
  return 'pill-ok'
}

export function DashboardPage() {
  const [shedId, setShedId] = useState('SHED-01')
  const [farm, setFarm] = useState<Farm | null>(null)
  const [zones, setZones] = useState<ZoneInfo[]>([])
  const [devices, setDevices] = useState<DeviceInfo[]>([])
  const [telemetry, setTelemetry] = useState<TelemetryPoint[]>([])
  const [alerts, setAlerts] = useState<AlertItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    Promise.all([api.farms(), api.zones(shedId), api.devices(), api.telemetry('SHED-01', 24), api.alerts()])
      .then(([f, z, d, t, a]) => {
        setFarm(f[0] ?? null)
        setZones(z)
        setDevices(d)
        setTelemetry(t)
        setAlerts(a)
      })
      .finally(() => setLoading(false))
  }, [shedId])

  const openAlerts = alerts.filter((a) => a.status === 'OPEN')
  const onlineDevices = devices.filter((d) => d.status === 'ONLINE').length
  const latest = telemetry[telemetry.length - 1]
  const totalChicks = zones.reduce((acc, z) => acc + z.estimated_chicks, 0)

  return (
    <Shell activeAlertCount={openAlerts.length} shedId={shedId} onShedChange={setShedId}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Farm Overview</h1>
          <p className="page-sub">
            {farm?.name ?? 'PardaSutra Demonstration Farm'} · Last updated {farm ? new Date(farm.last_updated_utc).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to="/monitoring" className="btn btn-primary">Live Monitoring <ArrowRight size={15} /></Link>
          <Link to="/alerts" className="btn">Review Alerts ({openAlerts.length})</Link>
        </div>
      </div>

      {loading ? (
        <div className="card">Loading farm telemetry…</div>
      ) : (
        <>
          <div className="kpi-grid">
            <div className="card">
              <div className="kpi-label">Overall Farm Status</div>
              <div className="kpi-value" style={{ display: 'flex', alignItems: 'center', gap: 8, color: openAlerts.length > 0 ? 'var(--warn)' : 'var(--ok)' }}>
                {openAlerts.length > 0 ? <AlertTriangle size={22} /> : <CheckCircle2 size={22} />}
                {openAlerts.length > 0 ? 'Attention' : 'Healthy'}
              </div>
              <div className="kpi-meta">{openAlerts.length} active alert(s) across 2 sheds</div>
            </div>
            <div className="card">
              <div className="kpi-label">Connected Devices</div>
              <div className="kpi-value mono">{onlineDevices} / {devices.length}</div>
              <div className="kpi-meta"><Cpu size={12} style={{ verticalAlign: 'middle' }} /> 1 probe offline in Shed 02 Zone C</div>
            </div>
            <div className="card">
              <div className="kpi-label">Estimated Chicks ({shedId})</div>
              <div className="kpi-value mono">{totalChicks.toLocaleString()}</div>
              <div className="kpi-meta">4 active monitoring zones</div>
            </div>
            <div className="card">
              <div className="kpi-label">Independent CO Reading</div>
              <div className="kpi-value mono">{latest?.co_ppm ?? 0} <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-muted)' }}>ppm</span></div>
              <div className="kpi-meta"><Wind size={12} style={{ verticalAlign: 'middle' }} /> NH₃ {latest?.nh3_ppm ?? 0} ppm · CO₂ {latest?.co2_ppm ?? 0} ppm</div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-title">
              <span>Zone Status ({shedId})</span>
              <Link to="/zones" style={{ fontSize: '0.8rem', color: 'var(--brand)', fontWeight: 600 }}>Open Zone Map →</Link>
            </div>
            <div className="grid-4">
              {zones.map((z) => (
                <div key={z.zone_key} style={{ border: '1px solid var(--border)', borderRadius: 9, padding: 14, background: z.status === 'WARNING' ? 'var(--warn-soft)' : 'var(--bg-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <strong style={{ fontSize: '0.92rem' }}>Zone {z.zone_id}</strong>
                    <span className={`pill ${statusPill(z.status)}`}>{z.status_label}</span>
                  </div>
                  <div className="mono" style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                    {z.temp_c !== null ? `${z.temp_c.toFixed(1)}°C` : 'Offline'}
                    <span style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-muted)', marginLeft: 6 }}>
                      {z.rh_pct !== null ? `${z.rh_pct.toFixed(0)}% RH` : ''}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    Est. {z.estimated_chicks} chicks · Density {z.occupancy_pct}%
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-title">
                <span><Thermometer size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />Temperature Trend (24h · Zone A vs Zone B)</span>
                <span className="pill pill-neutral">°C</span>
              </div>
              <div style={{ height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={telemetry}>
                    <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" />
                    <XAxis dataKey="hour_label" tick={{ fontSize: 11 }} />
                    <YAxis domain={[23, 33]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="zone_a_temp_c" name="Zone A (°C)" stroke="#165b33" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="temp_c" name="Zone B (°C)" stroke="#b45309" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-title">
                <span>Chick Occupancy Density Trend (24h · Zone B)</span>
                <span className="pill pill-neutral">%</span>
              </div>
              <div style={{ height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={telemetry}>
                    <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" />
                    <XAxis dataKey="hour_label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="occupancy_pct" name="Occupancy %" stroke="#165b33" fill="#eaf3ed" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-title">
              <span>Recent Activity &amp; Alerts</span>
              <Link to="/alerts" style={{ fontSize: '0.8rem', color: 'var(--brand)', fontWeight: 600 }}>Manage Incidents →</Link>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Severity</th>
                    <th>Alert / Observation</th>
                    <th>Zone</th>
                    <th>Source</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {alerts.slice(0, 5).map((a) => (
                    <tr key={a.alert_id}>
                      <td><span className={`pill ${statusPill(a.severity)}`}>{a.severity}</span></td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{a.title}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{a.recommended_inspection}</div>
                      </td>
                      <td className="mono">{a.shed_id} · {a.zone_id}</td>
                      <td className="mono" style={{ fontSize: '0.78rem' }}>{a.source_device}</td>
                      <td><span className={`pill ${a.status === 'OPEN' ? 'pill-warn' : 'pill-ok'}`}>{a.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </Shell>
  )
}
