import { useEffect, useState } from 'react'
import { Download, FileSpreadsheet } from 'lucide-react'
import { api } from '../api'
import { Shell } from '../components/Shell'
import type { ReportSummary } from '../types'

export function ReportsPage() {
  const [shedId, setShedId] = useState('SHED-01')
  const [summary, setSummary] = useState<ReportSummary | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api.reportSummary(shedId)
      .then(setSummary)
      .finally(() => setLoading(false))
  }, [shedId])

  const csvUrl = `/api/reports/export.csv?shed_id=${encodeURIComponent(shedId)}`

  return (
    <Shell shedId={shedId} onShedChange={setShedId}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports ({shedId})</h1>
          <p className="page-sub">
            Daily farm summaries, environmental extremes, device uptime, and CSV export generated from backend telemetry records.
          </p>
        </div>
        <a href={csvUrl} download className="btn btn-primary">
          <Download size={15} /> Export CSV ({shedId})
        </a>
      </div>

      {loading || !summary ? (
        <div className="card" style={{ color: 'var(--text-muted)' }}>Loading daily summary…</div>
      ) : (
        <>
          <div className="kpi-grid">
            <div className="card">
              <div className="kpi-label">Device Uptime</div>
              <div className="kpi-value mono">{summary.device_uptime_pct}%</div>
              <div className="kpi-meta">{summary.online_devices} / {summary.total_devices} devices online</div>
            </div>
            <div className="card">
              <div className="kpi-label">Average Recorded Temp</div>
              <div className="kpi-value mono">{summary.avg_temp_c.toFixed(1)}°C</div>
              <div className="kpi-meta">Across {summary.telemetry_points} hourly points</div>
            </div>
            <div className="card">
              <div className="kpi-label">Peak Recorded CO</div>
              <div className="kpi-value mono" style={{ color: summary.max_co_ppm >= 25 ? 'var(--warn)' : 'var(--ok)' }}>
                {summary.max_co_ppm.toFixed(1)} ppm
              </div>
              <div className="kpi-meta">Independent gas-sensor readout</div>
            </div>
            <div className="card">
              <div className="kpi-label">Peak Recorded NH₃</div>
              <div className="kpi-value mono" style={{ color: summary.max_nh3_ppm >= 20 ? 'var(--crit)' : summary.max_nh3_ppm >= 15 ? 'var(--warn)' : 'var(--ok)' }}>
                {summary.max_nh3_ppm.toFixed(1)} ppm
              </div>
              <div className="kpi-meta">Air quality trend check</div>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-title">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                  <FileSpreadsheet size={16} color="var(--brand)" /> Alert Counts by Severity
                </span>
                <span className="pill pill-neutral">{summary.data_source}</span>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Severity</th>
                      <th>Count</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(summary.alert_counts).map(([sev, count]) => (
                      <tr key={sev}>
                        <td>
                          <span className={`pill ${sev === 'CRITICAL' || sev === 'HIGH' ? 'pill-crit' : sev === 'WARNING' ? 'pill-warn' : 'pill-info'}`}>
                            {sev}
                          </span>
                        </td>
                        <td className="mono" style={{ fontWeight: 700 }}>{count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <div className="card-title">Export Details</div>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 0 }}>
                Clicking <strong>Export CSV</strong> downloads all hourly telemetry points for <strong>{shedId}</strong> directly from
                <span className="mono"> GET {csvUrl}</span>.
              </p>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div>Generated at (UTC): <span className="mono">{summary.generated_at_utc.replace('T', ' ').slice(0, 19)}</span></div>
                <div>Data source label: <strong>{summary.data_source}</strong></div>
                <div>Note: In production, reports are designed to be archived in Amazon S3 with pre-signed download URLs.</div>
              </div>
            </div>
          </div>
        </>
      )}
    </Shell>
  )
}
