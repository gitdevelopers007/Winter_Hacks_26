import { useEffect, useState } from 'react'
import { AlertTriangle, Camera, CheckCircle2, CloudOff, Flame, RefreshCw, ShieldAlert, Upload, Wifi } from 'lucide-react'

interface Scenario { scenario_id: string; title: string; description: string }
interface ZoneReading { zone_id: string; temp_c: number; rh_pct: number; sensor_online: boolean; is_stale: boolean; is_simulated: boolean }
interface GasReading { co_ppm: number; nh3_ppm: number; co2_ppm: number; sensor_online: boolean }
interface ZoneCv { zone_id: string; occupancy_pct: number; optical_flow: number; dwell_seconds: number; is_static_dense_cluster: boolean }
interface SafetyAlert {
  alert_id: string; zone_id: string; category: string; severity: 'OK' | 'WARNING' | 'CRITICAL'
  title_en: string; title_hi: string; explanation_en: string; explanation_hi: string
  action_en: string; action_hi: string; independent_of_cv: boolean; s3_evidence_key: string | null
}
interface CvResult {
  frame_source?: string; camera_occluded: boolean; elapsed_ms: number; zones: Record<string, ZoneCv>; heatmap_png_base64: string
}
interface EvalResp {
  scenario_id: string; flock_age_days: number; overall_severity: 'OK' | 'WARNING' | 'CRITICAL'
  network_online: boolean; zone_readings: ZoneReading[]; gas_reading: GasReading
  cv: CvResult; alerts: SafetyAlert[]; pending_offline_events: number
}
interface Escalation { session_id: string; alert_id: string; active_recipient: string; status: string; events: string[] }
interface AwsStats { ddb_alerts_count: number; s3_evidence_keys: string[]; sns_published_count: number; pending_offline_events: number; escalations: Escalation[] }

const UI_TEXT = {
  en: {
    appTitle: 'PardaSutra — Winter Brooding Safety Console',
    appSub: 'OpenCV Density + Optical Flow • Independent Aviagen/Cobb Gas Safety • SQLite Offline Spool • AWS Cloud-Ready',
    simBadge: 'SIMULATED SENSORS & DEMO VIDEO',
    online: 'Shed Online',
    offline: 'Offline Spool Mode',
    replay: 'Sync Offline Queue',
    okBanner: 'ALL CLEAR — Brooding Shed Within Target Conditions',
    warnBanner: 'ATTENTION NEEDED — Inspect Flagged Shed Zone / Sensor',
    critBanner: 'CRITICAL GAS HAZARD — Open Ventilation & Check Heater Immediately',
    camHeading: 'Overhead 4-Zone Occupancy Heatmap & Optical Flow',
    uploadPhoto: 'Upload Shed Photo',
    zoneLabel: 'Zone',
    density: 'Density',
    flow: 'Flow',
    dwell: 'Dwell',
    gasHeading: 'Independent Gas Safety Sensors (Aviagen/Cobb Targets)',
    gasDisclaimer: 'Prototype decision-support thresholds only — NOT a UL/EN certified life-safety gas detector. CO/NH3/CO2 fire independently of camera state.',
    alertsHeading: 'Active Early-Warning Alerts',
    noAlertFeed: 'No alerts triggered — high-motion feeding rush suppressed cleanly.',
    noAlertNormal: 'No alerts triggered — uniform chick distribution & clean brooding air.',
    actionPrefix: 'Action:',
    indepGas: 'INDEPENDENT GAS',
    cvEnv: 'CV + ENV',
    escalateBtn: 'Notify Supervisor / Owner',
    cloudHeading: 'Cloud Audit & Escalation Telemetry (AWS moto local parity)',
    ddbLabel: 'DDB Alerts',
    s3Label: 'S3 Snapshots',
    snsLabel: 'SNS Sent',
    spoolLabel: 'Offline Queue',
    timeoutBtn: 'Simulate Timeout → Farm Owner',
    ackBtn: 'Acknowledge Alert',
    sensorOffline: 'SENSOR OFFLINE',
  },
  hi: {
    appTitle: 'पर्दासूत्र — सर्दी ब्रूडिंग सुरक्षा कंसोल',
    appSub: 'OpenCV घनत्व + गति विश्लेषण • स्वतंत्र गैस सुरक्षा • ऑफ़लाइन SQLite कतार • AWS क्लाउड-रेडी',
    simBadge: 'सिम्युलेटेड सेंसर व डेमो वीडियो',
    online: 'शेड ऑनलाइन',
    offline: 'ऑफ़लाइन मोड',
    replay: 'ऑफ़लाइन डेटा सिंक करें',
    okBanner: 'सब सामान्य — ब्रूडिंग स्थिति सुरक्षित है',
    warnBanner: 'ध्यान दें — चिह्नित ज़ोन या सेंसर की जांच करें',
    critBanner: 'गंभीर गैस खतरा — तुरंत वेंटिलेशन खोलें और हीटर जांचें',
    camHeading: '4-ज़ोन ओवरहेड हीटमैप एवं गति विश्लेषण',
    uploadPhoto: 'शेड फोटो अपलोड करें',
    zoneLabel: 'ज़ोन',
    density: 'घनत्व',
    flow: 'गति',
    dwell: 'अवधि',
    gasHeading: 'स्वतंत्र गैस सुरक्षा सेंसर (Aviagen/Cobb मानक)',
    gasDisclaimer: 'यह केवल प्रोटोटाइप सहायता है — प्रमाणित UL/EN गैस अलार्म नहीं। CO/NH3/CO2 अलर्ट कैमरे से स्वतंत्र हैं।',
    alertsHeading: 'सक्रिय चेतावनी अलर्ट',
    noAlertFeed: 'कोई अलर्ट नहीं — सामान्य फीडिंग भीड़ को सुरक्षित रूप से छोड़ा गया।',
    noAlertNormal: 'कोई अलर्ट नहीं — चूजों का फैलाव व हवा की गुणवत्ता सामान्य है।',
    actionPrefix: 'कार्रवाई:',
    indepGas: 'स्वतंत्र गैस अलर्ट',
    cvEnv: 'कैमरा + तापमान',
    escalateBtn: 'सुपरवाइज़र / मालिक को सूचित करें',
    cloudHeading: 'क्लाउड ऑडिट एवं एस्केलेशन (AWS moto लोकल)',
    ddbLabel: 'DDB अलर्ट',
    s3Label: 'S3 फोटो',
    snsLabel: 'SNS संदेश',
    spoolLabel: 'ऑफ़लाइन कतार',
    timeoutBtn: 'समय समाप्त → मालिक को भेजें',
    ackBtn: 'अलर्ट स्वीकार करें',
    sensorOffline: 'सेंसर बंद',
  },
}

export default function App() {
  const [scenarios, setScenarios] = useState<Scenario[]>([])
  const [scenarioId, setScenarioId] = useState('cold_draft_cluster')
  const [online, setOnline] = useState(true)
  const [lang, setLang] = useState<'en' | 'hi'>('en')
  const [data, setData] = useState<EvalResp | null>(null)
  const [stats, setStats] = useState<AwsStats | null>(null)
  const [replayNote, setReplayNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const t = UI_TEXT[lang]

  async function refreshStats() {
    const res = await fetch('/api/aws/stats')
    setStats(await res.json())
  }

  async function evaluate(scId: string, isOnline: boolean) {
    setBusy(true)
    setReplayNote(null)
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
      const res = await fetch('/api/spool/replay', { method: 'POST' })
      const out = (await res.json()) as { replayed: number; deduped: number; pending_after: number }
      setOnline(true)
      setReplayNote(
        lang === 'en'
          ? `Synced offline queue: ${out.replayed} new persisted, ${out.deduped} duplicates skipped.`
          : `ऑफ़लाइन कतार सिंक हुई: ${out.replayed} नए सहेजे गए, ${out.deduped} डुप्लिकेट छोड़े गए।`
      )
      await refreshStats()
    } finally {
      setBusy(false)
    }
  }

  async function handlePhotoUpload(file: File) {
    setBusy(true)
    setReplayNote(null)
    try {
      const b64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
      const res = await fetch('/api/upload/frame', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image_base64: b64 }),
      })
      if (!res.ok) throw new Error(await res.text())
      const cvRes = (await res.json()) as CvResult
      setData((prev) => (prev ? { ...prev, cv: cvRes } : prev))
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
          <h1 className="title">{t.appTitle}</h1>
          <p className="subtitle">{t.appSub}</p>
        </div>
        <div className="controls">
          <span className="badge badge-sim">{t.simBadge}</span>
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
            {online ? <Wifi size={14} /> : <CloudOff size={14} />} {online ? t.online : t.offline}
          </button>
          <button type="button" data-testid="btn-replay" className="btn" onClick={replaySpool} disabled={busy}>
            <RefreshCw size={14} /> {t.replay} ({stats?.pending_offline_events ?? 0})
          </button>
        </div>
      </header>

      <div className={`status-banner status-${sev}`} data-testid="status-banner">
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {sev === 'OK' ? <CheckCircle2 size={18} /> : sev === 'CRITICAL' ? <Flame size={18} /> : <AlertTriangle size={18} />}
          {sev === 'OK' ? t.okBanner : sev === 'CRITICAL' ? t.critBanner : t.warnBanner}
        </span>
        <span className="mono" style={{ fontSize: '0.78rem' }}>CV: {data?.cv.elapsed_ms ?? 0}ms</span>
      </div>

      {replayNote && (
        <div className="log-box" data-testid="replay-note" style={{ color: '#86efac', borderColor: '#22c55e', marginBottom: 12 }}>
          {replayNote}
        </div>
      )}

      <div className="grid-main">
        <div>
          <section className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 8, marginBottom: 10 }}>
              <h2 style={{ border: 'none', margin: 0, padding: 0 }}><Camera size={16} /> {t.camHeading}</h2>
              <label className="btn" style={{ padding: '4px 9px', fontSize: '0.76rem' }}>
                <Upload size={13} /> {t.uploadPhoto}
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) void handlePhotoUpload(f)
                  }}
                />
              </label>
            </div>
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
                      <span>{t.zoneLabel} {zr.zone_id}</span>
                      <span className="mono">{zr.sensor_online ? `${zr.temp_c.toFixed(1)}°C / ${zr.rh_pct.toFixed(0)}%` : t.sensorOffline}</span>
                    </div>
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 4 }}>
                      {t.density}: {cm?.occupancy_pct ?? 0}% • {t.flow}: {cm?.optical_flow ?? 0} • {t.dwell}: {cm ? Math.floor(cm.dwell_seconds / 60) : 0}m
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        </div>

        <div>
          <section className="panel">
            <h2><ShieldAlert size={16} /> {t.gasHeading}</h2>
            <div className="gas-strip mono">
              <div className={`gas-tile ${(data?.gas_reading.co_ppm ?? 0) >= 50 ? 'crit' : (data?.gas_reading.co_ppm ?? 0) >= 10 ? 'warn' : ''}`}>
                <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>CO (&lt;10 ppm)</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{data?.gas_reading.co_ppm ?? 0} ppm</div>
              </div>
              <div className={`gas-tile ${(data?.gas_reading.nh3_ppm ?? 0) >= 20 ? 'crit' : (data?.gas_reading.nh3_ppm ?? 0) >= 10 ? 'warn' : ''}`}>
                <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>NH3 (&lt;10 ppm)</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{data?.gas_reading.nh3_ppm ?? 0} ppm</div>
              </div>
              <div className={`gas-tile ${(data?.gas_reading.co2_ppm ?? 0) >= 5000 ? 'crit' : (data?.gas_reading.co2_ppm ?? 0) >= 3000 ? 'warn' : ''}`}>
                <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>CO2 (&lt;3000 ppm)</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{data?.gas_reading.co2_ppm ?? 0} ppm</div>
              </div>
            </div>
            <p style={{ fontSize: '0.72rem', color: 'var(--muted)', margin: 0 }}>{t.gasDisclaimer}</p>
          </section>

          <section className="panel" data-testid="alerts-panel">
            <h2><AlertTriangle size={16} /> {t.alertsHeading} ({data?.alerts.length ?? 0})</h2>
            {data?.alerts.length === 0 ? (
              <p className="mono" style={{ color: '#86efac', margin: 0 }}>
                {scenarioId === 'benign_feed_rush' ? t.noAlertFeed : t.noAlertNormal}
              </p>
            ) : (
              data?.alerts.map((a) => (
                <div key={a.alert_id} className={`alert-card ${a.severity}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <strong>{lang === 'en' ? a.title_en : a.title_hi}</strong>
                    <span className="badge">{a.independent_of_cv ? t.indepGas : t.cvEnv}</span>
                  </div>
                  <div style={{ color: 'var(--muted)' }}>{lang === 'en' ? a.explanation_en : a.explanation_hi}</div>
                  <div style={{ marginTop: 6, fontWeight: 600 }}>
                    {t.actionPrefix} {lang === 'en' ? a.action_en : a.action_hi}
                  </div>
                  <div style={{ marginTop: 6, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <button type="button" data-testid={`btn-esc-${a.category}`} className="btn btn-warn" onClick={() => startEscalation(a.alert_id)} disabled={busy}>
                      {t.escalateBtn}
                    </button>
                    {a.s3_evidence_key && <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--sky)' }}>S3: {a.s3_evidence_key}</span>}
                  </div>
                </div>
              ))
            )}
          </section>

          <section className="panel" data-testid="aws-panel">
            <h2>{t.cloudHeading}</h2>
            <div className="aws-bar mono">
              <div className="aws-tile">{t.ddbLabel}<br /><strong>{stats?.ddb_alerts_count ?? 0}</strong></div>
              <div className="aws-tile">{t.s3Label}<br /><strong>{stats?.s3_evidence_keys.length ?? 0}</strong></div>
              <div className="aws-tile">{t.snsLabel}<br /><strong>{stats?.sns_published_count ?? 0}</strong></div>
              <div className="aws-tile">{t.spoolLabel}<br /><strong>{stats?.pending_offline_events ?? 0}</strong></div>
            </div>
            {stats?.escalations.map((e) => (
              <div key={e.session_id} className="log-box">
                <div style={{ color: 'var(--text)', fontWeight: 700, marginBottom: 4 }}>
                  {e.session_id} • {e.alert_id} • {e.status} ({e.active_recipient})
                </div>
                {e.events.map((ev, i) => <div key={i}>{ev}</div>)}
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  {e.status === 'WAITING_FOR_ACK' && (
                    <button type="button" data-testid="btn-esc-timeout" className="btn btn-warn" onClick={() => timeoutEsc(e.session_id)} disabled={busy}>
                      {t.timeoutBtn}
                    </button>
                  )}
                  {e.status !== 'ACKNOWLEDGED' && (
                    <button type="button" data-testid="btn-esc-ack" className="btn btn-ok" onClick={() => ackEsc(e.session_id)} disabled={busy}>
                      {t.ackBtn}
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
