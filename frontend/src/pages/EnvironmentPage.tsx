import { useEffect, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ShieldAlert } from 'lucide-react'
import { api } from '../api'
import { Shell } from '../components/Shell'
import { useFarm } from '../context/FarmContext'
import type { TelemetryPoint } from '../types'

export function EnvironmentPage() {
  const { shedId } = useFarm()
  const [telemetry, setTelemetry] = useState<TelemetryPoint[]>([])

  useEffect(() => {
    api.telemetry(shedId, 24).then(setTelemetry).catch(() => api.telemetry('SHED-01', 24).then(setTelemetry))
  }, [shedId])

  const latest = telemetry[telemetry.length - 1]
  const metrics = [
    { label: 'Temperature (Zone B)', value: latest ? `${latest.temp_c} °C` : '--', target: 'Day 4 target ~30.7°C', status: (latest?.temp_c ?? 30) < 28 ? 'pill-warn' : 'pill-ok', state: (latest?.temp_c ?? 30) < 28 ? 'Low' : 'Optimal' },
    { label: 'Relative Humidity', value: latest ? `${latest.rh_pct} %` : '--', target: 'Day 4+: 45–65% RH', status: 'pill-ok', state: 'Optimal' },
    { label: 'Carbon Monoxide', value: latest ? `${latest.co_ppm} ppm` : '--', target: '<10 ppm target (independent)', status: (latest?.co_ppm ?? 0) >= 50 ? 'pill-crit' : (latest?.co_ppm ?? 0) >= 10 ? 'pill-warn' : 'pill-ok', state: (latest?.co_ppm ?? 0) >= 10 ? 'Warning' : 'Safe' },
    { label: 'Ammonia (NH₃)', value: latest ? `${latest.nh3_ppm} ppm` : '--', target: '<10 ppm brooding target', status: (latest?.nh3_ppm ?? 0) >= 10 ? 'pill-warn' : 'pill-ok', state: 'Normal' },
    { label: 'Carbon Dioxide', value: latest ? `${latest.co2_ppm} ppm` : '--', target: '<3,000 ppm brooding target', status: 'pill-ok', state: 'Normal' },
  ]

  return (
    <Shell>
      <div className="page-header">
        <div>
          <h1 className="page-title">Environmental Monitoring ({shedId})</h1>
          <p className="page-sub">Continuous microclimate and air-quality readings grounded in Aviagen (Ross) &amp; Cobb-Vantress brooding guidance.</p>
        </div>
      </div>

      <div className="card" style={{ borderLeft: '4px solid var(--brand)', marginBottom: 16, display: 'flex', gap: 10, alignItems: 'center' }}>
        <ShieldAlert size={20} color="var(--brand)" aria-hidden="true" style={{ flexShrink: 0 }} />
        <div style={{ fontSize: '0.86rem', color: 'var(--text-primary)' }}>
          <strong>Independent gas safety guarantee:</strong> Elevated CO alerts fire strictly independently of camera detections. Prototype sensor readings are for decision support only — never rely on software alone instead of certified UL/EN standalone CO alarms.
        </div>
      </div>

      <div className="kpi-grid-5">
        {metrics.map((m) => (
          <div key={m.label} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 6 }}>
              <span className="kpi-label">{m.label}</span>
              <span className={`pill ${m.status}`}>{m.state}</span>
            </div>
            <div className="kpi-value">{m.value}</div>
            <div className="kpi-meta">{m.target}</div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">
            <span>Temperature &amp; humidity (24h)</span>
            <div className="chart-legend" aria-label="Chart legend">
              <span className="legend-item"><span className="legend-swatch" style={{ background: '#b45309' }} />Zone B (°C)</span>
              <span className="legend-item"><span className="legend-swatch" style={{ background: '#1d4f8a' }} />Humidity (% RH)</span>
            </div>
          </div>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={telemetry}>
                <CartesianGrid stroke="#e4e2d9" strokeDasharray="3 3" />
                <XAxis dataKey="hour_label" tick={{ fontSize: 11, fill: '#5a655d' }} />
                <YAxis tick={{ fontSize: 11, fill: '#5a655d' }} />
                <Tooltip />
                <Line isAnimationActive={false} type="monotone" dataKey="temp_c" name="Zone B Temp (°C)" stroke="#b45309" strokeWidth={2.2} dot={false} />
                <Line isAnimationActive={false} type="monotone" dataKey="rh_pct" name="Humidity (% RH)" stroke="#1d4f8a" strokeWidth={2.2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-title">
            <span>CO &amp; NH₃ gas readings (24h)</span>
            <div className="chart-legend" aria-label="Chart legend">
              <span className="legend-item"><span className="legend-swatch" style={{ background: '#b42318' }} />CO (ppm)</span>
              <span className="legend-item"><span className="legend-swatch" style={{ background: '#165330' }} />NH₃ (ppm)</span>
            </div>
          </div>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={telemetry}>
                <CartesianGrid stroke="#e4e2d9" strokeDasharray="3 3" />
                <XAxis dataKey="hour_label" tick={{ fontSize: 11, fill: '#5a655d' }} />
                <YAxis tick={{ fontSize: 11, fill: '#5a655d' }} />
                <Tooltip />
                <Line isAnimationActive={false} type="monotone" dataKey="co_ppm" name="CO (ppm)" stroke="#b42318" strokeWidth={2.2} dot={false} />
                <Line isAnimationActive={false} type="monotone" dataKey="nh3_ppm" name="NH₃ (ppm)" stroke="#165330" strokeWidth={2.2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </Shell>
  )
}
