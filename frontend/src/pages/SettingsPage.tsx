import { useEffect, useState } from 'react'
import { Cloud, ShieldCheck } from 'lucide-react'
import { api } from '../api'
import { Shell } from '../components/Shell'

const AWS_SERVICES = [
  { service: 'AWS Lambda', role: 'Telemetry ingestion, rule evaluation & alert processing', status: 'IMPLEMENTED (moto / SAM)' },
  { service: 'Amazon DynamoDB', role: 'Idempotent alert ledger with 15-min ConditionExpression dedup', status: 'IMPLEMENTED (moto / SAM)' },
  { service: 'Amazon S3', role: 'Compressed overhead frame evidence snapshots (not raw video)', status: 'IMPLEMENTED (moto / SAM)' },
  { service: 'Amazon SNS', role: 'Alert topic publishing for configured notification channels', status: 'IMPLEMENTED (moto / SAM)' },
  { service: 'AWS Step Functions', role: '.waitForTaskToken Supervisor → Farm Owner escalation', status: 'IMPLEMENTED (local / ASL)' },
  { service: 'Amazon SQS', role: 'Dead-letter queue & decoupled buffering', status: 'DEFINED IN SAM TEMPLATE' },
  { service: 'AWS IoT Core', role: 'TelemetryIoTRule on pardasutra/+/+/telemetry', status: 'DEFINED IN SAM TEMPLATE' },
  { service: 'Amazon CloudWatch', role: 'AlertProcessorErrorAlarm & operational logs', status: 'DEFINED IN SAM TEMPLATE' },
  { service: 'Amazon Cognito', role: 'Production user authentication & farm scoping', status: 'PLANNED FOR CLOUD DEPLOY' },
]

const THRESHOLDS = [
  { metric: 'Carbon Monoxide (CO)', warn: '≥ 25 ppm', crit: '≥ 50 ppm', note: 'Independent of camera (AST-isolated safety kernel)' },
  { metric: 'Ammonia (NH₃)', warn: '≥ 15 ppm', crit: '≥ 20 ppm', note: 'Independent air-quality threshold' },
  { metric: 'Carbon Dioxide (CO₂)', warn: '≥ 3000 ppm', crit: '≥ 5000 ppm', note: 'Ventilation adequacy check' },
  { metric: 'Brooding Temp (Day 4 ref)', warn: '< 28.5°C', crit: '—', note: 'Age-curve placeholder; confirm against flock breed guide' },
  { metric: 'Relative Humidity', warn: '< 45% or > 70%', crit: '—', note: 'Dryness & wet-litter risk window' },
]

export function SettingsPage() {
  const [health, setHealth] = useState<{ status: string; aws_mode: string; pending_offline_events: number; data_source: string } | null>(null)

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth(null))
  }, [])

  return (
    <Shell>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings &amp; AWS Integration Status</h1>
          <p className="page-sub">
            Transparent readout of active data mode, implemented vs. template-defined AWS services, and reference thresholds.
          </p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-title">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <ShieldCheck size={16} color="var(--brand)" aria-hidden="true" /> Runtime &amp; data source disclosure
          </span>
          <span className="pill pill-demo">DEMO DATA — NOT LIVE HARDWARE</span>
        </div>
        <div className="kpi-grid" style={{ marginBottom: 10 }}>
          <div style={{ padding: 12, borderRadius: 9, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
            <div className="kpi-label">API status</div>
            <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--ok)', marginTop: 4 }}>{health?.status ?? 'Checking…'}</div>
          </div>
          <div style={{ padding: 12, borderRadius: 9, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
            <div className="kpi-label">AWS execution mode</div>
            <div className="mono" style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: 4 }}>{health?.aws_mode ?? 'moto'}</div>
          </div>
          <div style={{ padding: 12, borderRadius: 9, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
            <div className="kpi-label">Data source</div>
            <div style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: 4 }}>{health?.data_source === 'DEMO_DATA' ? 'Demo data' : (health?.data_source ?? 'Demo data')}</div>
          </div>
          <div style={{ padding: 12, borderRadius: 9, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
            <div className="kpi-label">Pending offline spool</div>
            <div className="tnum" style={{ fontSize: '1.15rem', fontWeight: 700, marginTop: 4 }}>{health?.pending_offline_events ?? 0}</div>
          </div>
        </div>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 0 }}>
          No live AWS credentials or physical poultry shed sensors are attached to this local environment. All AWS SDK calls execute
          in-memory via <strong>moto</strong> with full boto3 compatibility, ready to deploy using <code className="mono">infra/template.yaml</code>.
        </p>
      </div>

      {/* Full-width stacked cards prevent horizontal clipping of AWS status pills at 1280px */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-title">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <Cloud size={16} color="var(--brand)" aria-hidden="true" /> AWS Integration Matrix
          </span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Service</th>
                <th>Purpose</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {AWS_SERVICES.map((row) => (
                <tr key={row.service}>
                  <td style={{ whiteSpace: 'nowrap' }}><strong>{row.service}</strong></td>
                  <td style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{row.role}</td>
                  <td>
                    <span className={`pill ${row.status.startsWith('IMPLEMENTED') ? 'pill-ok' : row.status.startsWith('DEFINED') ? 'pill-info' : 'pill-neutral'}`}>
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Reference safety thresholds</div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Metric</th>
                <th>Warning</th>
                <th>Critical</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {THRESHOLDS.map((t) => (
                <tr key={t.metric}>
                  <td style={{ whiteSpace: 'nowrap' }}><strong>{t.metric}</strong></td>
                  <td className="tnum" style={{ whiteSpace: 'nowrap' }}>{t.warn}</td>
                  <td className="tnum" style={{ whiteSpace: 'nowrap' }}>{t.crit}</td>
                  <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{t.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 0, marginTop: 10 }}>
          These thresholds are prototype configuration values grounded in poultry brooding guidance (e.g., Aviagen/Cobb) and
          must be calibrated to certified gas sensors and local jurisdiction limits before real-world use.
        </p>
      </div>
    </Shell>
  )
}
