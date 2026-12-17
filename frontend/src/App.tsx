import { useEffect, useState } from 'react'
import { AlertTriangle, Camera, CheckCircle2, CloudOff, Flame, RefreshCw, ShieldAlert, Wifi } from 'lucide-react'

interface Scenario { scenario_id: string; title: string; description: string }
interface ZoneReading { zone_id: string; temp_c: number; rh_pct: number; sensor_online: boolean; is_stale: boolean; is_simulated: boolean }
interface GasReading { co_ppm: number; nh3_ppm: number; co2_ppm: number; sensor_online: boolean }
interface ZoneCv { zone_id: string; occupancy_pct: number; optical_flow: number; dwell_seconds: number; is_static_dense_cluster: boolean }
interface SafetyAlert {
  alert_id: string; zone_id: string; category: string; severity: 'OK' | 'WARNING' | 'CRITICAL'
  title_en: string; title_hi: string; explanation_en: string; explanation_hi: string
  action_en: string; action_hi: string; independent_of_cv: boolean; s3_evidence_key: string | null
}
interface EvalResp {
  scenario_id: string; flock_age_days: number; overall_severity: 'OK' | 'WARNING' | 'CRITICAL'
  network_online: boolean; zone_readings: ZoneReading[]; gas_reading: GasReading
  cv: { camera_occluded: boolean; elapsed_ms: number; zones: Record<string, ZoneCv>; heatmap_png_base64: string }
  alerts: SafetyAlert[]; pending_offline_events: number
}
interface Escalation { session_id: string; alert_id: string; active_recipient: string; status: string; events: string[] }
interface AwsStats { ddb_alerts_count: number; s3_evidence_keys: string[]; sns_published_count: number; pending_offline_events: number; escalations: Escalation[] }

export default function App() {
  const [scenarios, setScenarios] = useState<Scenario[]>([])
  const [scenarioId, setScenarioId] = useState('cold_draft_cluster')
  const [online, setOnline] = useState(true)
  const [lang, setLang] = useState<'en' | 'hi'>('en')
  const [data, setData] = useState<EvalResp | null>(null)
  const [stats, setStats] = useState<AwsStats | null>(null)
  const [busy, setBusy] = useState(false)

  async function refreshStats() {
    const res = await fetch('/api/aws/stats')
    setStats(await res.json())
  }

  async function evaluate(scId: string, isOnline: boolean) {
    setBusy(true)
    try {
      const res = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario_id: scId, network_online: isOnline }),
      })
      setData(await res.json())
      await refreshStats()
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    fetch('/api/scenarios')
      .then((r) => r.json())
      .then((list: Scenario[]) => {
        setScenarios(list)
        void evaluate('cold_draft_cluster', true)
      })
  }, [])

  async function replaySpool() {
    setBusy(true)
    try {
      await fetch('/api/spool/replay', { method: 'POST' })
      setOnline(true)
      await refreshStats()
    } finally {
      setBusy(false)
    }
  }

  async function startEscalation(alertId: string) {
    setBusy(true)
    try {
      await fetch('/api/escalation/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alert_id: alertId }),
      })
      await refreshStats()
    } finally {
      setBusy(false)
    }
  }

  async function timeoutEsc(sessionId: string) {
    setBusy(true)
    try {
      await fetch(`/api/escalation/${sessionId}/timeout`, { method: 'POST' })
      await refreshStats()
    } finally {
      setBusy(false)
    }
  }

  async function ackEsc(sessionId: string) {
    setBusy(true)
    try {
      await fetch(`/api/escalation/${sessionId}/ack`, { method: 'POST' })
      await refreshStats()
    } finally {
      setBusy(false)
    }
  }

  const sev = data?.overall_severity ?? 'OK'
  return (
    <div className="shell">
      <header className="topbar">
        <div>
          <h1 className="title">PardaSutra — Winter Brooding Safety Console</h1>
          <p className="subtitle">
            OpenCV Density + Optical Flow • Independent Aviagen/Cobb Gas Safety • SQLite Offline Spool • AWS (moto local parity)
          </p>
        </div>
        <div className="controls">
          <span className="badge badge-sim">SIMULATED SENSORS &amp; SYNTHETIC VIDEO</span>
          <select
            data-testid="scenario-select"
            value={scenarioId}
            onChange={(e) => { setScenarioId(e.target.value); void evaluate(e.target.value, online) }}
            disabled={busy}
          >
            {scenarios.map((s) => (
              <option key={s.scenario_id} value={s.scenario_id}>{s.title}</option>
            ))}
          </select>
          <button type="button" data-testid="btn-lang" className="btn" onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}>
            {lang === 'en' ? 'हिंदी' : 'English'}
          </button>
          <button
            type="button"
            data-testid="btn-toggle-network"
            className={`btn ${online ? 'btn-ok' : 'btn-warn'}`}
            onClick={() => { const next = !online; setOnline(next); void evaluate(scenarioId, next) }}
            disabled={busy}
          >
            {online ? <Wifi size={14} /> : <CloudOff size={14} />} {online ? 'Shed Online' : 'Offline Spool Mode'}
          </button>
          <button type="button" data-testid="btn-replay" className="btn" onClick={replaySpool} disabled={busy}>
            <RefreshCw size={14} /> Replay Spool ({stats?.pending_offline_events ?? 0})
          </button>
        </div>
      </header>

      <div className={`status-banner status-${sev}`} data-testid="status-banner">
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {sev === 'OK' ? <CheckCircle2 size={18} /> : sev === 'CRITICAL' ? <Flame size={18} /> : <AlertTriangle size={18} />}
          {sev === 'OK'
            ? (lang === 'en' ? 'ALL CLEAR — Normal Day-4 Brooding Conditions' : 'सब सामान्य — ब्रूडिंग स्थिति सुरक्षित')
            : sev === 'CRITICAL'
            ? (lang === 'en' ? 'CRITICAL GAS HAZARD — Open Ventilation & Check Heater Immediately' : 'गंभीर गैस खतरा — तुरंत वेंटिलेशन खोलें और हीटर जांचें')
            : (lang === 'en' ? 'ATTENTION NEEDED — Inspect Flagged Shed Zone / Sensor' : 'ध्यान दें — चिह्नित ज़ोन / सेंसर की जांच करें')}
        </span>
        <span className="mono" style={{ fontSize: '0.78rem' }}>CV Frame Time: {data?.cv.elapsed_ms ?? 0}ms</span>
      </div>

      <div className="grid-main">
        <div>
          <section className="panel">
            <h2><Camera size={16} /> Overhead 4-Zone Occupancy Heatmap &amp; Optical Flow</h2>
            {data && (
              <img
                className="heatmap-img"
                data-testid="heatmap-img"
                alt="Annotated brooding pen occupancy heatmap"
                src={`data:image/png;base64,${data.cv.heatmap_png_base64}`}
              />
            )}
            <div className="zones-grid">
              {data?.zone_readings.map((zr) => {
                const cm = data.cv.zones[zr.zone_id]
                return (
                  <div key={zr.zone_id} className={`zone-box ${cm?.is_static_dense_cluster ? 'hot' : ''}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                      <span>Zone {zr.zone_id}</span>
                      <span className="mono">{zr.sensor_online ? `${zr.temp_c.toFixed(1)}°C / ${zr.rh_pct.toFixed(0)}%` : 'SENSOR OFFLINE'}</span>
                    </div>
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 4 }}>
                      Density: {cm?.occupancy_pct ?? 0}% • Flow: {cm?.optical_flow ?? 0} • Dwell: {cm ? Math.floor(cm.dwell_seconds / 60) : 0}m
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        </div>

        <div>
          <section className="panel">
            <h2><ShieldAlert size={16} /> Independent Gas Safety Sensors (Aviagen/Cobb Targets)</h2>
            <div className="gas-strip mono">
              <div className={`gas-tile ${(data?.gas_reading.co_ppm ?? 0) >= 50 ? 'crit' : (data?.gas_reading.co_ppm ?? 0) >= 10 ? 'warn' : ''}`}>
                <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>CO (Target &lt;10)</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{data?.gas_reading.co_ppm ?? 0} ppm</div>
              </div>
              <div className={`gas-tile ${(data?.gas_reading.nh3_ppm ?? 0) >= 20 ? 'crit' : (data?.gas_reading.nh3_ppm ?? 0) >= 10 ? 'warn' : ''}`}>
                <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>NH3 (Target &lt;10)</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{data?.gas_reading.nh3_ppm ?? 0} ppm</div>
              </div>
              <div className={`gas-tile ${(data?.gas_reading.co2_ppm ?? 0) >= 5000 ? 'crit' : (data?.gas_reading.co2_ppm ?? 0) >= 3000 ? 'warn' : ''}`}>
                <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>CO2 (Target &lt;3000)</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{data?.gas_reading.co2_ppm ?? 0} ppm</div>
              </div>
            </div>
            <p style={{ fontSize: '0.72rem', color: 'var(--muted)', margin: 0 }}>
              Prototype decision-support thresholds only — NOT a UL/EN certified life-safety gas detector. CO/NH3/CO2 fire independently of camera state.
            </p>
          </section>

          <section className="panel" data-testid="alerts-panel">
            <h2><AlertTriangle size={16} /> Active Early-Warning Alerts ({data?.alerts.length ?? 0})</h2>
            {data?.alerts.length === 0 ? (
              <p className="mono" style={{ color: '#86efac', margin: 0 }}>No alerts triggered — momentary high-motion feeding rush suppressed cleanly.</p>
            ) : (
              data?.alerts.map((a) => (
                <div key={a.alert_id} className={`alert-card ${a.severity}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <strong>{lang === 'en' ? a.title_en : a.title_hi}</strong>
                    <span className="badge">{a.independent_of_cv ? 'INDEPENDENT GAS' : 'CV + ENV'}</span>
                  </div>
                  <div style={{ color: 'var(--muted)' }}>{lang === 'en' ? a.explanation_en : a.explanation_hi}</div>
                  <div style={{ marginTop: 6, fontWeight: 600 }}>Action: {lang === 'en' ? a.action_en : a.action_hi}</div>
                  <div style={{ marginTop: 6, display: 'flex', gap: 8, alignItems: 'center' }}>
                    <button type="button" data-testid={`btn-esc-${a.category}`} className="btn btn-warn" onClick={() => startEscalation(a.alert_id)} disabled={busy}>
                      Escalate via Step Functions
                    </button>
                    {a.s3_evidence_key && <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--sky)' }}>S3: {a.s3_evidence_key}</span>}
                  </div>
                </div>
              ))
            )}
          </section>

          <section className="panel" data-testid="aws-panel">
            <h2>AWS Persistence &amp; Step Functions Escalation</h2>
            <div className="aws-bar mono">
              <div className="aws-tile">DDB Alerts<br /><strong>{stats?.ddb_alerts_count ?? 0}</strong></div>
              <div className="aws-tile">S3 Snapshots<br /><strong>{stats?.s3_evidence_keys.length ?? 0}</strong></div>
              <div className="aws-tile">SNS Sent<br /><strong>{stats?.sns_published_count ?? 0}</strong></div>
              <div className="aws-tile">Offline Spool<br /><strong>{stats?.pending_offline_events ?? 0}</strong></div>
            </div>
            {stats?.escalations.map((e) => (
              <div key={e.session_id} className="log-box">
                <div style={{ color: 'var(--text)', fontWeight: 700, marginBottom: 4 }}>
                  {e.session_id} • {e.status} ({e.active_recipient})
                </div>
                {e.events.map((ev, i) => <div key={i}>{ev}</div>)}
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  {e.status === 'WAITING_FOR_ACK' && (
                    <button type="button" data-testid="btn-esc-timeout" className="btn btn-warn" onClick={() => timeoutEsc(e.session_id)} disabled={busy}>
                      Simulate Timeout &rarr; Farm Owner
                    </button>
                  )}
                  {e.status !== 'ACKNOWLEDGED' && (
                    <button type="button" data-testid="btn-esc-ack" className="btn btn-ok" onClick={() => ackEsc(e.session_id)} disabled={busy}>
                      Acknowledge Alert
                    </button>
                  )}
                </div>
              </div>
            ))}
          </section>
        </div>
      </div>
    </div>
  )
}
