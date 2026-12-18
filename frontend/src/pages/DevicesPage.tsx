import { useEffect, useState } from 'react'
import { Cpu, Wifi, WifiOff } from 'lucide-react'
import { api } from '../api'
import { Shell } from '../components/Shell'
import type { DeviceInfo } from '../types'

export function DevicesPage() {
  const [shedId, setShedId] = useState('SHED-01')
  const [filterShed, setFilterShed] = useState('ALL')
  const [devices, setDevices] = useState<DeviceInfo[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api.devices(filterShed === 'ALL' ? undefined : filterShed)
      .then(setDevices)
      .finally(() => setLoading(false))
  }, [filterShed])

  const onlineCount = devices.filter((d) => d.status === 'ONLINE').length
  const offlineCount = devices.length - onlineCount

  return (
    <Shell shedId={shedId} onShedChange={setShedId}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Devices &amp; Sensors</h1>
          <p className="page-sub">
            Inventory of cameras, environmental sensors, gas detectors, and edge gateways. All entries represent simulated demo hardware.
          </p>
        </div>
        <select
          className="select"
          aria-label="Filter devices by shed"
          value={filterShed}
          onChange={(e) => setFilterShed(e.target.value)}
        >
          <option value="ALL">All Sheds</option>
          <option value="SHED-01">SHED-01</option>
          <option value="SHED-02">SHED-02</option>
        </select>
      </div>

      <div className="kpi-grid">
        <div className="card">
          <div className="kpi-label">Total Configured Devices</div>
          <div className="kpi-value mono">{devices.length}</div>
          <div className="kpi-meta">DEMO DATA — NOT LIVE HARDWARE</div>
        </div>
        <div className="card">
          <div className="kpi-label">Online</div>
          <div className="kpi-value mono" style={{ color: 'var(--ok)' }}>{onlineCount}</div>
          <div className="kpi-meta">Reporting simulated heartbeats</div>
        </div>
        <div className="card">
          <div className="kpi-label">Offline / Fault</div>
          <div className="kpi-value mono" style={{ color: offlineCount > 0 ? 'var(--crit)' : 'var(--text-primary)' }}>{offlineCount}</div>
          <div className="kpi-meta">Requires inspection</div>
        </div>
        <div className="card">
          <div className="kpi-label">Ingestion Target</div>
          <div className="kpi-value" style={{ fontSize: '1.15rem' }}>AWS IoT Core</div>
          <div className="kpi-meta">Topic: pardasutra/+/+/telemetry</div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <Cpu size={16} color="var(--brand)" /> Device Fleet Status
          </span>
          <span className="pill pill-neutral">Read-only Demo Inventory</span>
        </div>
        {loading ? (
          <div style={{ color: 'var(--text-muted)' }}>Loading devices…</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Device ID</th>
                  <th>Type</th>
                  <th>Shed / Zone</th>
                  <th>Status</th>
                  <th>Signal</th>
                  <th>Battery</th>
                  <th>Last Seen (UTC)</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((d) => {
                  const online = d.status === 'ONLINE'
                  return (
                    <tr key={d.device_id}>
                      <td className="mono" style={{ fontWeight: 600 }}>{d.device_id}</td>
                      <td>{d.type}</td>
                      <td className="mono">{d.shed_id} / {d.zone_id}</td>
                      <td>
                        <span className={`pill ${online ? 'pill-ok' : 'pill-crit'}`}>
                          {online ? <Wifi size={12} /> : <WifiOff size={12} />} {d.status}
                        </span>
                      </td>
                      <td className="mono">{d.signal}</td>
                      <td className="mono">{d.battery}</td>
                      <td className="mono" style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                        {d.last_seen_utc.replace('T', ' ').slice(0, 16)}
                      </td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>{d.notes}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Shell>
  )
}
