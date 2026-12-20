import { useEffect, useState } from 'react'
import { AlertTriangle, Camera, CheckCircle2, ShieldAlert, Upload } from 'lucide-react'
import { api } from '../api'
import { Shell } from '../components/Shell'
import { formatZoneLabel, useFarm } from '../context/FarmContext'
import type { BehaviourEvent, EvalResponse, Scenario } from '../types'

export function MonitoringPage() {
  const { shedId, refreshAlerts } = useFarm()
  const [scenarios, setScenarios] = useState<Scenario[]>([])
  const [scenarioId, setScenarioId] = useState('cold_draft_cluster')
  const [data, setData] = useState<EvalResponse | null>(null)
  const [events, setEvents] = useState<BehaviourEvent[]>([])
  const [busy, setBusy] = useState(false)

  async function runEval(scId: string) {
    setBusy(true)
    try {
      const [ev, b] = await Promise.all([api.evaluate(scId, true), api.behaviour(shedId)])
      setData(ev)
      setEvents(b)
      await refreshAlerts()
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    api.scenarios().then((list) => {
      setScenarios(list)
      void runEval('cold_draft_cluster')
    })
  }, [])

  async function handleUpload(file: File) {
    setBusy(true)
    try {
      const b64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
      const cvRes = await api.uploadFrame(b64)
      setData((prev) => (prev ? { ...prev, cv: cvRes } : prev))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell>
      <div className="page-header">
        <div>
          <h1 className="page-title">Live Monitoring ({shedId})</h1>
          <p className="page-sub">Overhead OpenCV occupancy density &amp; Farnebäck optical flow analysis (labeled demonstration feed or uploaded image).</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select
            className="select"
            data-testid="monitoring-scenario"
            value={scenarioId}
            onChange={(e) => { setScenarioId(e.target.value); void runEval(e.target.value) }}
            disabled={busy}
          >
            {scenarios.map((s) => (
              <option key={s.scenario_id} value={s.scenario_id}>{s.title}</option>
            ))}
          </select>
          <label className="btn">
            <Upload size={14} /> Upload Shed Photo
            <input type="file" accept="image/png,image/jpeg" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleUpload(f) }} />
          </label>
        </div>
      </div>

      <div className="grid-asymm">
        <div className="card">
          <div className="card-title">
            <span><Camera size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />CAM-01 Overhead View · Density Overlay</span>
            <span className={`pill ${data?.cv.camera_occluded ? 'pill-crit' : 'pill-info'}`}>
              {data?.cv.camera_occluded ? 'CAMERA OCCLUDED' : data?.cv.frame_source === 'UPLOADED_IMAGE' ? 'UPLOADED PHOTO' : 'DEMO FEED'}
            </span>
          </div>
          {data ? (
            <img
              alt="Overhead poultry zone heatmap"
              src={`data:image/png;base64,${data.cv.heatmap_png_base64}`}
              style={{
                width: '100%',
                aspectRatio: '4 / 3',
                objectFit: 'contain',
                background: '#0f1613',
                borderRadius: 10,
                border: '1px solid var(--border)',
                display: 'block',
              }}
            />
          ) : (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Running OpenCV analysis…</div>
          )}
          <div className="grid-4" style={{ marginTop: 12 }}>
            {data && Object.values(data.cv.zones).map((z) => (
              <div key={z.zone_id} style={{ background: z.is_static_dense_cluster ? 'var(--warn-soft)' : 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: 8, padding: 10 }}>
                <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>{formatZoneLabel(z.zone_id)}</div>
                <div className="tnum" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                  Occ: {z.occupancy_pct}%<br />Flow: {z.optical_flow}<br />Dwell: {Math.floor(z.dwell_seconds / 60)}m
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card">
            <div className="card-title"><span>Behaviour Interpretation</span><span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{data?.cv.elapsed_ms ?? 0}ms</span></div>
            {data?.alerts.length === 0 ? (
              <div style={{ display: 'flex', gap: 8, color: 'var(--ok)', fontSize: '0.88rem' }}>
                <CheckCircle2 size={18} />
                <span>Normal distribution or high-motion feeding activity. No abnormal clustering alert triggered.</span>
              </div>
            ) : (
              data?.alerts.map((a) => (
                <div key={a.alert_id} className={`alert-item alert-${a.severity === 'CRITICAL' ? 'CRITICAL' : 'WARNING'}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <strong style={{ fontSize: '0.88rem' }}>
                      {a.independent_of_cv ? <ShieldAlert size={14} style={{ verticalAlign: 'middle', marginRight: 4, color: 'var(--crit)' }} /> : <AlertTriangle size={14} style={{ verticalAlign: 'middle', marginRight: 4, color: 'var(--warn)' }} />}
                      {a.title_en}
                    </strong>
                    <span className={`pill ${a.independent_of_cv ? 'pill-crit' : 'pill-warn'}`}>
                      {a.independent_of_cv ? 'INDEPENDENT GAS' : 'CV + ENV'}
                    </span>
                  </div>
                  <p style={{ margin: '4px 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{a.explanation_en}</p>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>Recommended inspection: {a.action_en}</div>
                </div>
              ))
            )}
          </div>

          <div className="card">
            <div className="card-title"><span>Historical Behaviour Events</span></div>
            {events.map((e) => (
              <div key={e.event_id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: '0.82rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                  <span>{formatZoneLabel(e.zone_id)} · {e.event_type}</span>
                  <span className="mono" style={{ color: 'var(--text-muted)' }}>{e.duration_min}m</span>
                </div>
                <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>{e.interpretation}</div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 2 }}>Uncertainty: {e.uncertainty}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Shell>
  )
}
