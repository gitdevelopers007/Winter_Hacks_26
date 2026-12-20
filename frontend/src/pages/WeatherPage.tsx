import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CloudRain, CloudSnow, ExternalLink, MapPin, ShieldAlert, Smartphone, Wind } from 'lucide-react'
import { api } from '../api'
import { Shell } from '../components/Shell'
import { useFarm } from '../context/FarmContext'

function riskPill(level: string): string {
  if (level === 'Critical' || level === 'High') return 'pill-crit'
  if (level === 'Elevated' || level === 'Watch') return 'pill-warn'
  return 'pill-ok'
}

export function WeatherPage() {
  const { refreshAlerts } = useFarm()
  const [forecast, setForecast] = useState<any>(null)
  const [risk, setRisk] = useState<any>(null)
  const [advisories, setAdvisories] = useState<any>(null)
  const [scenarios, setScenarios] = useState<Array<{ id: string; title: string; description: string }>>([])
  const [settings, setSettings] = useState<any>(null)
  const [horizon, setHorizon] = useState<24 | 48 | 72>(24)
  const [busy, setBusy] = useState<string | null>(null)
  const [savedMsg, setSavedMsg] = useState<string | null>(null)

  const loadAll = async () => {
    const [fc, rk, adv, sc, st] = await Promise.all([
      api.weatherForecast(),
      api.weatherRisk(),
      api.weatherAdvisories(),
      api.weatherScenarios(),
      api.weatherSettings('FARM-01'),
    ])
    setForecast(fc)
    setRisk(rk)
    setAdvisories(adv)
    setScenarios(sc)
    setSettings(st)
  }

  useEffect(() => {
    void loadAll()
  }, [])

  const triggerScenario = async (id: string) => {
    setBusy(id)
    try {
      const res = await api.runWeatherDemo(id)
      setForecast(res.forecast)
      setRisk(res.risk)
      await refreshAlerts()
    } finally {
      setBusy(null)
    }
  }

  const saveLocation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!settings) return
    setBusy('save')
    setSavedMsg(null)
    try {
      await api.saveWeatherSettings('FARM-01', {
        city: settings.city,
        state: settings.state,
        latitude: Number(settings.latitude),
        longitude: Number(settings.longitude),
        thresholds: {
          watch_temp_c: Number(settings.thresholds.watch_temp_c),
          elevated_temp_c: Number(settings.thresholds.elevated_temp_c),
          high_temp_c: Number(settings.thresholds.high_temp_c),
          critical_temp_c: Number(settings.thresholds.critical_temp_c),
        },
      })
      await loadAll()
      setSavedMsg('Saved farm coordinates and warning thresholds.')
    } finally {
      setBusy(null)
    }
  }

  const hourlySlice = forecast?.hourly?.slice(0, horizon) ?? []

  return (
    <Shell>
      <div className="page-header">
        <div>
          <h1 className="page-title">Weather Intelligence &amp; Early Warning</h1>
          <p className="page-sub">
            Outdoor forecasts linked to configured farm coordinates help farmers prepare before cold conditions reach poultry sheds.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {forecast && (
            <span className={`pill ${forecast.data_source === 'LIVE FORECAST' ? 'pill-ok' : 'pill-demo'}`}>
              {forecast.data_source}
            </span>
          )}
          <Link to="/mobile-preview" className="btn btn-primary">
            <Smartphone size={15} /> Open Mobile Experience
          </Link>
        </div>
      </div>

      {/* Controlled Hackathon Demo Scenario Bar */}
      <div className="card" style={{ marginBottom: 18, background: 'var(--bg-subtle)' }}>
        <div className="card-title">
          <span>Demo scenario controller (simulated events — clearly labelled)</span>
          <span className="pill pill-demo">DEMO SCENARIO</span>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {scenarios.map((s) => (
            <button
              key={s.id}
              type="button"
              disabled={busy === s.id}
              onClick={() => void triggerScenario(s.id)}
              className={`btn btn-sm ${s.id === 'independent_co' ? 'btn-danger' : s.id.includes('cold') ? 'btn-warn' : ''}`}
              title={s.description}
            >
              {s.title}
            </button>
          ))}
        </div>
      </div>

      {!forecast || !risk ? (
        <div className="card">Loading weather forecast…</div>
      ) : (
        <>
          {/* Current Outdoor Weather KPIs */}
          <div className="kpi-grid">
            <div className="card">
              <div className="kpi-label">Outdoor temperature</div>
              <div className="kpi-value">{forecast.current.temp_c}°C</div>
              <div className="kpi-meta">Feels like {forecast.current.feels_like_c}°C · {forecast.location}</div>
            </div>
            <div className="card">
              <div className="kpi-label">24h min / max</div>
              <div className="kpi-value">{forecast.current.min_c}° / {forecast.current.max_c}°</div>
              <div className="kpi-meta">Expected drop: {risk.expected_drop_c}°C</div>
            </div>
            <div className="card">
              <div className="kpi-label">Wind &amp; humidity</div>
              <div className="kpi-value">{forecast.current.wind_kmh} <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-muted)' }}>km/h</span></div>
              <div className="kpi-meta"><Wind size={12} style={{ verticalAlign: 'middle' }} /> {forecast.current.wind_dir} · {forecast.current.rh_pct}% RH</div>
            </div>
            <div className="card">
              <div className="kpi-label">Cold-weather risk</div>
              <div className="kpi-value" style={{ fontSize: '1.25rem' }}>
                <span className={`pill ${riskPill(risk.risk_level)}`} style={{ fontSize: '0.88rem', padding: '4px 12px' }}>
                  {risk.risk_level}
                </span>
              </div>
              <div className="kpi-meta">PardaSutra assessment (not IMD)</div>
            </div>
          </div>

          {/* Type B (PardaSutra Assessment) vs Type A (Official IMD Advisory) */}
          <div className="grid-2">
            <div className="card" style={{ borderLeft: '4px solid var(--warn)' }}>
              <div className="card-title">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <CloudSnow size={16} color="var(--warn)" /> PardaSutra Weather Risk Assessment
                </span>
                <span className={`pill ${riskPill(risk.risk_level)}`}>{risk.risk_level}</span>
              </div>
              <p style={{ margin: '0 0 10px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{risk.explanation}</p>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, marginBottom: 6 }}>Recommended preparation checklist:</div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                {risk.checklist.map((item: string) => <li key={item} style={{ marginBottom: 3 }}>{item}</li>)}
              </ul>
              <div style={{ marginTop: 10, fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                {forecast.attribution} · Outdoor forecast only (indoor shed temperature is measured by farm sensors).
              </div>
            </div>

            <div className="card" style={{ borderLeft: '4px solid var(--info)' }}>
              <div className="card-title">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <ShieldAlert size={16} color="var(--info)" /> Official Weather Advisories (IMD)
                </span>
                <span className="pill pill-neutral">{advisories?.status ?? 'NOT_CONFIGURED'}</span>
              </div>
              <p style={{ margin: '0 0 10px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                {advisories?.message}
              </p>
              {advisories?.portal_url && (
                <a href={advisories.portal_url} target="_blank" rel="noreferrer" className="btn btn-sm">
                  IMD API Portal <ExternalLink size={13} />
                </a>
              )}
              <div style={{ marginTop: 12, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Critical CO and gas safety alarms run completely independently of weather forecasts or camera analysis.
              </div>
            </div>
          </div>

          {/* Hourly Forecast Chart */}
          <div className="card" style={{ marginBottom: 18 }}>
            <div className="card-title">
              <span>Hourly temperature forecast (overnight cooling highlighted)</span>
              <div style={{ display: 'flex', gap: 6 }}>
                {([24, 48, 72] as const).map((h) => (
                  <button
                    key={h}
                    type="button"
                    className={`btn btn-sm ${horizon === h ? 'btn-primary' : ''}`}
                    onClick={() => setHorizon(h)}
                  >
                    {h}h
                  </button>
                ))}
              </div>
            </div>
            <div style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={hourlySlice}>
                  <CartesianGrid stroke="#e4e2d9" strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5a655d' }} interval={horizon === 24 ? 2 : 5} />
                  <YAxis tick={{ fontSize: 11, fill: '#5a655d' }} />
                  <Tooltip />
                  <Area isAnimationActive={false} type="monotone" dataKey="temp_c" name="Outdoor Temp (°C)" stroke="#165330" fill="#e6f0ea" strokeWidth={2.2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Multi-day Forecast */}
          <div className="card" style={{ marginBottom: 18 }}>
            <div className="card-title">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><CloudRain size={16} color="var(--brand)" /> Multi-day forecast (5 days)</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
              {forecast.daily.map((d: any) => (
                <div key={d.date} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <strong>{d.day}</strong>
                    <span className={`pill ${riskPill(d.risk_level)}`}>{d.risk_level}</span>
                  </div>
                  <div className="tnum" style={{ fontSize: '1.15rem', fontWeight: 700 }}>{d.min_c}° / {d.max_c}°</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 3 }}>Wind {d.wind_kmh} km/h · {d.condition}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Farm Location & Configurable Thresholds */}
          {settings && (
            <form className="card" onSubmit={(e) => void saveLocation(e)}>
              <div className="card-title">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={16} color="var(--brand)" /> Farm location &amp; configurable weather thresholds
                </span>
                {savedMsg && <span className="pill pill-ok">{savedMsg}</span>}
              </div>
              <div className="grid-4" style={{ marginBottom: 12 }}>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>City / Village
                  <input className="input" style={{ width: '100%', marginTop: 4 }} value={settings.city} onChange={(e) => setSettings({ ...settings, city: e.target.value })} />
                </label>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>State
                  <input className="input" style={{ width: '100%', marginTop: 4 }} value={settings.state} onChange={(e) => setSettings({ ...settings, state: e.target.value })} />
                </label>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Latitude
                  <input className="input" type="number" step="0.0001" style={{ width: '100%', marginTop: 4 }} value={settings.latitude} onChange={(e) => setSettings({ ...settings, latitude: e.target.value })} />
                </label>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Longitude
                  <input className="input" type="number" step="0.0001" style={{ width: '100%', marginTop: 4 }} value={settings.longitude} onChange={(e) => setSettings({ ...settings, longitude: e.target.value })} />
                </label>
              </div>
              <div className="grid-4" style={{ marginBottom: 14 }}>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Watch (°C)
                  <input className="input" type="number" step="0.5" style={{ width: '100%', marginTop: 4 }} value={settings.thresholds.watch_temp_c} onChange={(e) => setSettings({ ...settings, thresholds: { ...settings.thresholds, watch_temp_c: e.target.value } })} />
                </label>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Elevated (°C)
                  <input className="input" type="number" step="0.5" style={{ width: '100%', marginTop: 4 }} value={settings.thresholds.elevated_temp_c} onChange={(e) => setSettings({ ...settings, thresholds: { ...settings.thresholds, elevated_temp_c: e.target.value } })} />
                </label>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>High (°C)
                  <input className="input" type="number" step="0.5" style={{ width: '100%', marginTop: 4 }} value={settings.thresholds.high_temp_c} onChange={(e) => setSettings({ ...settings, thresholds: { ...settings.thresholds, high_temp_c: e.target.value } })} />
                </label>
                <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Critical (°C)
                  <input className="input" type="number" step="0.5" style={{ width: '100%', marginTop: 4 }} value={settings.thresholds.critical_temp_c} onChange={(e) => setSettings({ ...settings, thresholds: { ...settings.thresholds, critical_temp_c: e.target.value } })} />
                </label>
              </div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy === 'save'}>Save weather settings</button>
            </form>
          )}
        </>
      )}
    </Shell>
  )
}
