import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AlertTriangle, ArrowRight, CheckCircle2, Cpu, Thermometer, Wind } from 'lucide-react'
import { api } from '../api'
import { Shell } from '../components/Shell'
import { formatShedLabel, formatZoneLabel, useFarm } from '../context/FarmContext'
import type { DeviceInfo, TelemetryPoint, ZoneInfo } from '../types'

function statusPill(status: string) {
  if (status === 'CRITICAL' || status === 'HIGH') return 'pill-crit'
  if (status === 'WARNING') return 'pill-warn'
  if (status === 'INFO') return 'pill-info'
  return 'pill-ok'
}

function compactZoneStatus(label: string) {
  const lower = label.toLowerCase()
  if (lower.includes('cold')) return 'Cold draft risk'
  if (lower.includes('crowd') || lower.includes('cluster')) return 'Crowding risk'
  if (lower.includes('offline')) return 'Sensor offline'
  return label
}

export function DashboardPage() {
  const { farm, shedId, alerts, openAlertCount } = useFarm()
  const [zones, setZones] = useState<ZoneInfo[]>([])
  const [devices, setDevices] = useState<DeviceInfo[]>([])
  const [telemetry, setTelemetry] = useState<TelemetryPoint[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    Promise.all([api.zones(shedId), api.devices(), api.telemetry('SHED-01', 24)])
      .then(([z, d, t]) => {
        setZones(z)
        setDevices(d)
        setTelemetry(t)
      })
      .finally(() => setLoading(false))
  }, [shedId])

  const onlineDevices = devices.filter((d) => d.status === 'ONLINE').length
  const latest = telemetry[telemetry.length - 1]
  const totalChicks = zones.reduce((acc, z) => acc + z.estimated_chicks, 0)

  return (
    <Shell>
      <div className="page-header">
        <div>
          <h1 className="page-title">Farm Overview</h1>
          <p className="page-sub">
            {farm?.name ?? 'PardaSutra Demonstration Farm'} · Updated {farm ? new Date(farm.last_updated_utc).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link to="/monitoring" className="btn btn-primary">Live Monitoring <ArrowRight size={15} /></Link>
          <Link to="/weather" className="btn">Weather Intelligence</Link>
          <Link to="/mobile-preview" className="btn">Explore Mobile App</Link>
          <Link to="/alerts" className="btn">Review Alerts ({openAlertCount})</Link>
        </div>
      </div>

      {loading ? (
        <div className="card" style={{ color: 'var(--text-muted)' }}>Loading farm telemetry…</div>
      ) : (
        <>
          <div className="kpi-grid">
            <div className="card">
              <div className="kpi-label">Overall farm status</div>
              <div className="kpi-value" style={{ display: 'flex', alignItems: 'center', gap: 8, color: openAlertCount > 0 ? 'var(--warn)' : 'var(--ok)' }}>
                {openAlertCount > 0 ? <AlertTriangle size={22} aria-hidden="true" /> : <CheckCircle2 size={22} aria-hidden="true" />}
                {openAlertCount > 0 ? 'Attention' : 'Healthy'}
              </div>
              <div className="kpi-meta">{openAlertCount} open alert(s) across 2 sheds</div>
            </div>
            <div className="card">
              <div className="kpi-label">Connected devices</div>
              <div className="kpi-value">{onlineDevices} / {devices.length}</div>
              <div className="kpi-meta"><Cpu size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />1 probe offline in Shed 02 Zone C</div>
            </div>
            <div className="card">
              <div className="kpi-label">Estimated chicks ({shedId})</div>
              <div className="kpi-value">{totalChicks.toLocaleString()}</div>
              <div className="kpi-meta">4 active monitoring zones</div>
            </div>
            <div className="card">
              <div className="kpi-label">Independent CO reading</div>
              <div className="kpi-value">{latest?.co_ppm ?? 0} <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-muted)' }}>ppm</span></div>
              <div className="kpi-meta"><Wind size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />NH₃ {latest?.nh3_ppm ?? 0} ppm · CO₂ {latest?.co2_ppm ?? 0} ppm</div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-title">
              <span>Zone status ({shedId})</span>
              <Link to="/zones" style={{ fontSize: '0.82rem', color: 'var(--brand)', fontWeight: 600 }}>Open zone map</Link>
            </div>
            <div className="grid-4">
              {zones.map((z) => (
                <div
                  key={z.zone_key}
                  style={{
                    border: `1px solid ${z.status === 'WARNING' ? 'var(--warn-border)' : 'var(--border)'}`,
                    borderRadius: 10,
                    padding: 14,
                    background: z.status === 'WARNING' ? 'var(--warn-soft)' : 'var(--bg-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6, marginBottom: 8 }}>
                    <strong style={{ fontSize: '0.95rem', whiteSpace: 'nowrap' }}>{formatZoneLabel(z.zone_id)}</strong>
                    <span className={`pill ${statusPill(z.status)}`}>{compactZoneStatus(z.status_label)}</span>
                  </div>
                  <div className="tnum" style={{ fontSize: '1.22rem', fontWeight: 750 }}>
                    {z.temp_c !== null ? `${z.temp_c.toFixed(1)}°C` : 'Offline'}
                    {z.rh_pct !== null && (
                      <span style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-muted)', marginLeft: 6 }}>
                        {z.rh_pct.toFixed(0)}% RH
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.77rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    Est. {z.estimated_chicks} chicks · Density {z.occupancy_pct}%
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-title">
                <span><Thermometer size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />Temperature trend (24h)</span>
                <div className="chart-legend" aria-label="Chart legend">
                  <span className="legend-item"><span className="legend-swatch" style={{ background: '#165330' }} />Zone A (°C)</span>
                  <span className="legend-item"><span className="legend-swatch" style={{ background: '#b45309' }} />Zone B (°C)</span>
                </div>
              </div>
              <div style={{ height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={telemetry}>
                    <CartesianGrid stroke="#e4e2d9" strokeDasharray="3 3" />
                    <XAxis dataKey="hour_label" tick={{ fontSize: 11, fill: '#5a655d' }} />
                    <YAxis domain={[23, 33]} tick={{ fontSize: 11, fill: '#5a655d' }} />
                    <Tooltip />
                    <Line isAnimationActive={false} type="monotone" dataKey="zone_a_temp_c" name="Zone A (°C)" stroke="#165330" strokeWidth={2.2} dot={false} />
                    <Line isAnimationActive={false} type="monotone" dataKey="temp_c" name="Zone B (°C)" stroke="#b45309" strokeWidth={2.2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-title">
                <span>Chick occupancy density (24h)</span>
                <div className="chart-legend" aria-label="Chart legend">
                  <span className="legend-item"><span className="legend-swatch" style={{ background: '#165330' }} />Zone B (%)</span>
                </div>
              </div>
              <div style={{ height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={telemetry}>
                    <CartesianGrid stroke="#e4e2d9" strokeDasharray="3 3" />
                    <XAxis dataKey="hour_label" tick={{ fontSize: 11, fill: '#5a655d' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#5a655d' }} />
                    <Tooltip />
                    <Area isAnimationActive={false} type="monotone" dataKey="occupancy_pct" name="Occupancy (%)" stroke="#165330" fill="#e6f0ea" strokeWidth={2.2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-title">
              <span>Recent activity and alerts</span>
              <Link to="/alerts" style={{ fontSize: '0.82rem', color: 'var(--brand)', fontWeight: 600 }}>Manage incidents</Link>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Severity</th>
                    <th>Alert / Observation</th>
                    <th>Location</th>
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
                      <td style={{ whiteSpace: 'nowrap', fontWeight: 500 }}>
                        {formatShedLabel(a.shed_id)} · {formatZoneLabel(a.zone_id)}
                      </td>
                      <td className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{a.source_device}</td>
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
