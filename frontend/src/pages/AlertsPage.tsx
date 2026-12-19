import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Cloud, MessageSquarePlus, RefreshCw, ShieldAlert, TimerReset } from 'lucide-react'
import { api } from '../api'
import { Shell } from '../components/Shell'
import { formatShedLabel, formatZoneLabel, useFarm } from '../context/FarmContext'
import type { AlertItem, AwsStats } from '../types'

const SEVERITY_PILL: Record<AlertItem['severity'], string> = {
  CRITICAL: 'pill-crit',
  HIGH: 'pill-crit',
  WARNING: 'pill-warn',
  INFO: 'pill-info',
}

const STATUS_PILL: Record<AlertItem['status'], string> = {
  OPEN: 'pill-warn',
  ACKNOWLEDGED: 'pill-info',
  RESOLVED: 'pill-ok',
}

export function AlertsPage() {
  const { refreshAlerts } = useFarm()
  const [severityFilter, setSeverityFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [alerts, setAlerts] = useState<AlertItem[]>([])
  const [awsStats, setAwsStats] = useState<AwsStats | null>(null)
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadAll = async () => {
    try {
      setError(null)
      const [a, s] = await Promise.all([api.alerts(severityFilter, statusFilter), api.awsStats()])
      setAlerts(a)
      setAwsStats(s)
      await refreshAlerts()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load alerts')
    }
  }

  useEffect(() => {
    loadAll()
  }, [severityFilter, statusFilter])

  const openCount = alerts.filter((a) => a.status === 'OPEN').length

  const runAction = async (key: string, fn: () => Promise<unknown>) => {
    try {
      setBusy(key)
      setError(null)
      await fn()
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed')
    } finally {
      setBusy(null)
    }
  }

  return (
    <Shell>
      <div className="page-header">
        <div>
          <h1 className="page-title">Alerts &amp; Incident Management</h1>
          <p className="page-sub">
            Independent gas safety alarms, behaviour-environment warnings, audit trails, and AWS Step Functions escalation controls.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select
            className="select"
            aria-label="Filter severity"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="WARNING">Warning</option>
            <option value="INFO">Info</option>
          </select>
          <select
            className="select"
            aria-label="Filter status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="ACKNOWLEDGED">Acknowledged</option>
            <option value="RESOLVED">Resolved</option>
          </select>
          <button type="button" className="btn" onClick={() => loadAll()}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="card" style={{ marginBottom: 14, borderColor: 'var(--crit-border)', background: 'var(--crit-soft)', color: 'var(--crit)' }}>
          {error}
        </div>
      )}

      <div className="grid-2">
        <div className="card">
          <div className="card-title">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <Cloud size={16} color="var(--brand)" /> AWS Pipeline Counters (Local Moto)
            </span>
            <span className="pill pill-info">moto parity</span>
          </div>
          <div className="grid-4">
            <div style={{ padding: 10, borderRadius: 8, background: 'var(--bg-subtle)' }}>
              <div className="kpi-label">DynamoDB Alerts</div>
              <div className="mono" style={{ fontSize: '1.3rem', fontWeight: 700 }}>{awsStats?.ddb_alerts_count ?? 0}</div>
            </div>
            <div style={{ padding: 10, borderRadius: 8, background: 'var(--bg-subtle)' }}>
              <div className="kpi-label">S3 Evidence</div>
              <div className="mono" style={{ fontSize: '1.3rem', fontWeight: 700 }}>{awsStats?.s3_evidence_keys.length ?? 0}</div>
            </div>
            <div style={{ padding: 10, borderRadius: 8, background: 'var(--bg-subtle)' }}>
              <div className="kpi-label">SNS Published</div>
              <div className="mono" style={{ fontSize: '1.3rem', fontWeight: 700 }}>{awsStats?.sns_published_count ?? 0}</div>
            </div>
            <div style={{ padding: 10, borderRadius: 8, background: 'var(--bg-subtle)' }}>
              <div className="kpi-label">Offline Spool</div>
              <div className="mono" style={{ fontSize: '1.3rem', fontWeight: 700 }}>{awsStats?.pending_offline_events ?? 0}</div>
            </div>
          </div>
          <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              disabled={busy === 'replay' || !awsStats?.pending_offline_events}
              onClick={() => runAction('replay', () => api.replaySpool())}
            >
              <RefreshCw size={14} /> Replay Offline Spool ({awsStats?.pending_offline_events ?? 0})
            </button>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Durable SQLite buffer replays idempotently into DynamoDB, S3, and SNS.
            </span>
          </div>
        </div>

        <div className="card">
          <div className="card-title">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <TimerReset size={16} color="var(--brand)" /> Step Functions Escalations (.waitForTaskToken)
            </span>
          </div>
          {!awsStats || awsStats.escalations.length === 0 ? (
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              No active escalations yet. Click <strong>Start Escalation</strong> on any alert below to simulate the
              Supervisor → Farm Owner timeout escalation workflow.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {awsStats.escalations.map((esc) => (
                <div key={esc.session_id} style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 600 }}>{esc.alert_id}</span>
                    <span className={`pill ${esc.status === 'ACKNOWLEDGED' ? 'pill-ok' : esc.status === 'ESCALATED_TO_OWNER' ? 'pill-crit' : 'pill-warn'}`}>
                      {esc.status}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    Active recipient: <strong>{esc.active_recipient}</strong>
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                    {esc.status === 'WAITING_FOR_ACK' && (
                      <button
                        type="button"
                        className="btn btn-sm btn-warn"
                        disabled={busy === `to-${esc.session_id}`}
                        onClick={() => runAction(`to-${esc.session_id}`, () => api.timeoutEscalation(esc.session_id))}
                      >
                        Simulate Timeout → Farm Owner
                      </button>
                    )}
                    {esc.status !== 'ACKNOWLEDGED' && (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        disabled={busy === `ack-${esc.session_id}`}
                        onClick={() => runAction(`ack-${esc.session_id}`, () => api.ackEscalation(esc.session_id))}
                      >
                        Acknowledge Escalation
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div>
        {alerts.length === 0 ? (
          <div className="card" style={{ color: 'var(--text-muted)' }}>No alerts match the selected filters.</div>
        ) : (
          alerts.map((alert) => {
            const draft = noteDrafts[alert.alert_id] ?? ''
            return (
              <div key={alert.alert_id} className={`alert-item alert-${alert.severity}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className={`pill ${SEVERITY_PILL[alert.severity]}`}>{alert.severity}</span>
                      <span className={`pill ${STATUS_PILL[alert.status]}`}>{alert.status}</span>
                      {alert.independent_of_cv && (
                        <span className="pill pill-crit">
                          <ShieldAlert size={12} /> Independent of Camera
                        </span>
                      )}
                      <span style={{ fontSize: '0.77rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                        {formatShedLabel(alert.shed_id)} · {formatZoneLabel(alert.zone_id)} · {alert.timestamp_utc.replace('T', ' ').slice(0, 16)} UTC
                      </span>
                    </div>
                    <h3 style={{ margin: '8px 0 4px', fontSize: '1.02rem' }}>{alert.title}</h3>
                    <p style={{ margin: '0 0 8px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{alert.observation}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {alert.status === 'OPEN' && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={busy === `ack-a-${alert.alert_id}`}
                        onClick={() => runAction(`ack-a-${alert.alert_id}`, () => api.acknowledgeAlert(alert.alert_id))}
                      >
                        Acknowledge
                      </button>
                    )}
                    {alert.status !== 'RESOLVED' && (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        disabled={busy === `res-${alert.alert_id}`}
                        onClick={() => runAction(`res-${alert.alert_id}`, () => api.resolveAlert(alert.alert_id))}
                      >
                        <CheckCircle2 size={14} /> Mark Resolved
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm btn-warn"
                      disabled={busy === `esc-${alert.alert_id}`}
                      onClick={() => runAction(`esc-${alert.alert_id}`, () => api.startEscalation(alert.alert_id))}
                    >
                      Start Escalation
                    </button>
                  </div>
                </div>

                <div style={{ fontSize: '0.82rem', background: 'var(--bg-subtle)', padding: '9px 12px', borderRadius: 7, marginBottom: 10 }}>
                  <strong>Recommended inspection:</strong> {alert.recommended_inspection}
                  <div style={{ marginTop: 4, color: 'var(--text-muted)', display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                    <span>Source: <span className="mono">{alert.source_device}</span></span>
                    {Object.entries(alert.sensor_values).map(([k, v]) => (
                      <span key={k}>
                        {k}: <strong className="mono">{v === null ? 'Offline' : v}</strong>
                      </span>
                    ))}
                    <Link to="/zones" style={{ color: 'var(--brand)', fontWeight: 600 }}>View Zone</Link>
                    <Link to="/environment" style={{ color: 'var(--brand)', fontWeight: 600 }}>View Readings</Link>
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (!draft.trim()) return
                    runAction(`note-${alert.alert_id}`, async () => {
                      await api.addAlertNote(alert.alert_id, draft.trim())
                      setNoteDrafts((prev) => ({ ...prev, [alert.alert_id]: '' }))
                    })
                  }}
                  style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}
                >
                  <input
                    type="text"
                    className="input"
                    style={{ flex: 1, minWidth: 220 }}
                    placeholder="Add incident note (e.g., checked curtain latch and brooder valve)…"
                    value={draft}
                    onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [alert.alert_id]: e.target.value }))}
                  />
                  <button type="submit" className="btn btn-sm" disabled={busy === `note-${alert.alert_id}` || !draft.trim()}>
                    <MessageSquarePlus size={14} /> Add Note
                  </button>
                </form>

                {(alert.notes.length > 0 || alert.audit_trail.length > 0) && (
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: 8, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {alert.notes.map((n, i) => (
                      <div key={i} style={{ marginBottom: 3 }}>
                        <strong>{n.author}</strong> ({n.ts.replace('T', ' ').slice(0, 16)}): {n.note}
                      </div>
                    ))}
                    <div style={{ marginTop: 4, display: 'flex', gap: 10, flexWrap: 'wrap', color: 'var(--text-muted)' }}>
                      {alert.audit_trail.map((ev, i) => (
                        <span key={i} className="mono">[{ev.action}: {ev.detail}]</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </Shell>
  )
}
