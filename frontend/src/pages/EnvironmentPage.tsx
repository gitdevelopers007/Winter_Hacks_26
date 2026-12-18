import { useEffect, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ShieldAlert } from 'lucide-react'
import { api } from '../api'
import { Shell } from '../components/Shell'
import type { TelemetryPoint } from '../types'

export function EnvironmentPage() {
  const [telemetry, setTelemetry] = useState<TelemetryPoint[]>([])

  useEffect(() => {
    api.telemetry('SHED-01', 24).then(setTelemetry)
  }, [])

  const latest = telemetry[telemetry.length - 1]
  const metrics = [
    { label: 'Temperature (Zone B)', value: latest ? `${latest.temp_c} °C` : '--', target: 'Day 4 target ~30.7°C', status: (latest?.temp_c ?? 30) < 28 ? 'pill-warn' : 'pill-ok', state: (latest?.temp_c ?? 30) < 28 ? 'Low' : 'Optimal' },
    { label: 'Relative Humidity', value: latest ? `${latest.rh_pct} % RH` : '--', target: 'Day 4+: 45–65% RH', status: 'pill-ok', state: 'Optimal' },
    { label: 'Carbon Monoxide (CO)', value: latest ? `${latest.co_ppm} ppm` : '--', target: '<10 ppm target (independent alarm)', status: (latest?.co_ppm ?? 0) >= 50 ? 'pill-crit' : (latest?.co_ppm ?? 0) >= 10 ? 'pill-warn' : 'pill-ok', state: (latest?.co_ppm ?? 0) >= 10 ? 'Warning' : 'Safe' },
    { label: 'Ammonia (NH₃)', value: latest ? `${latest.nh3_ppm} ppm` : '--', target: '<10 ppm brooding target', status: (latest?.nh3_ppm ?? 0) >= 10 ? 'pill-warn' : 'pill-ok', state: 'Normal' },
    { label: 'Carbon Dioxide (CO₂)', value: latest ? `${latest.co2_ppm} ppm` : '--', target: '<3,000 ppm brooding target', status: 'pill-ok', state: 'Normal' },
  ]

  return (
    <Shell>
      <div className="page-header">
        <div>
          <h1 className="page-title">Environmental Monitoring</h1>
          <p className="page-sub">Continuous microclimate &amp; air-quality readings grounded in Aviagen (Ross) &amp; Cobb-Vantress brooding guidance.</p>
        </div>
      </div>

      <div className="card" style={{ borderLeft: '4px solid var(--brand)', marginBottom: 16, display: 'flex', gap: 10, alignItems: 'center' }}>
        <ShieldAlert size={20} color="var(--brand)" />
        <div style={{ fontSize: '0.85rem' }}>
          <strong>Independent Gas Safety Guarantee:</strong> Elevated CO alerts fire strictly independently of camera detections. Prototype sensor readings are for decision-support only — never rely on software alone instead of certified UL/EN standalone CO alarms.
        </div>
      </div>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        {metrics.map((m) => (
          <div key={m.label} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span className="kpi-label">{m.label}</span>
              <span className={`pill ${m.status}`}>{m.state}</span>
            </div>
            <div className="kpi-value mono">{m.value}</div>
            <div className="kpi-meta">{m.target}</div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title"><span>Temperature &amp; Humidity (24h · Shed 01)</span></div>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={telemetry}>
                <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" />
                <XAxis dataKey="hour_label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="temp_c" name="Zone B Temp (°C)" stroke="#b45309" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="rh_pct" name="Humidity (% RH)" stroke="#1d4ed8" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-title"><span>CO &amp; NH₃ Gas Readings (24h · ppm)</span></div>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={telemetry}>
                <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" />
                <XAxis dataKey="hour_label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="co_ppm" name="CO (ppm)" stroke="#b91c1c" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="nh3_ppm" name="NH₃ (ppm)" stroke="#165b33" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </Shell>
  )
}
