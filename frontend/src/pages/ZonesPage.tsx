import { useEffect, useState } from 'react'
import { Camera, Thermometer, Wind } from 'lucide-react'
import { api } from '../api'
import { Shell } from '../components/Shell'
import type { ZoneInfo } from '../types'

export function ZonesPage() {
  const [shedId, setShedId] = useState('SHED-01')
  const [zones, setZones] = useState<ZoneInfo[]>([])
  const [selected, setSelected] = useState<ZoneInfo | null>(null)

  useEffect(() => {
    api.zones(shedId).then((list) => {
      setZones(list)
      setSelected(list[1] ?? list[0] ?? null)
    })
  }, [shedId])

  return (
    <Shell shedId={shedId} onShedChange={setShedId}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Farm Zones ({shedId})</h1>
          <p className="page-sub">Logical 2×2 monitoring grid (not surveyed GPS coordinates). Select a zone to inspect sensor coverage &amp; chick distribution.</p>
        </div>
      </div>

      <div className="grid-asymm">
        <div className="card">
          <div className="card-title"><span>Shed Zone Grid</span></div>
          <div className="grid-2" style={{ marginBottom: 0 }}>
            {zones.map((z) => {
              const active = selected?.zone_key === z.zone_key
              return (
                <button
                  key={z.zone_key}
                  type="button"
                  onClick={() => setSelected(z)}
                  style={{
                    textAlign: 'left',
                    cursor: 'pointer',
                    padding: 18,
                    borderRadius: 10,
                    border: active ? '2px solid var(--brand)' : '1px solid var(--border)',
                    background: z.status === 'WARNING' ? 'var(--warn-soft)' : 'var(--bg-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <strong style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>Zone {z.zone_id}</strong>
                    <span className={`pill ${z.status === 'WARNING' ? 'pill-warn' : z.status === 'INFO' ? 'pill-info' : 'pill-ok'}`}>
                      {z.status_label}
                    </span>
                  </div>
                  <div className="mono" style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {z.temp_c !== null ? `${z.temp_c.toFixed(1)}°C` : 'Sensor Offline'}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    ~{z.estimated_chicks} chicks · Density {z.occupancy_pct}% · Flow {z.movement_index}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {selected && (
          <div className="card">
            <div className="card-title">
              <span>{selected.name}</span>
              <span className={`pill ${selected.status === 'WARNING' ? 'pill-warn' : 'pill-ok'}`}>{selected.status_label}</span>
            </div>
            <div style={{ display: 'grid', gap: 10, fontSize: '0.86rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
                <span><Camera size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Camera ({selected.camera_id})</span>
                <span className={`pill ${selected.has_camera ? 'pill-ok' : 'pill-neutral'}`}>{selected.has_camera ? 'Configured' : 'None'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
                <span><Thermometer size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Temp / RH Sensor</span>
                <span className={`pill ${selected.has_temp_rh ? 'pill-ok' : 'pill-warn'}`}>{selected.has_temp_rh ? 'Online' : 'Offline'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
                <span><Wind size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Gas Sensor Availability</span>
                <span className={`pill ${selected.has_gas ? 'pill-ok' : 'pill-neutral'}`}>{selected.has_gas ? 'Shared Shed Probe' : 'Zone Monitor Only'}</span>
              </div>
              <div className="mono" style={{ background: 'var(--bg-subtle)', padding: 12, borderRadius: 8, fontSize: '0.8rem' }}>
                Estimated Chicks: {selected.estimated_chicks}<br />
                Occupancy Density: {selected.occupancy_pct}%<br />
                Optical Flow Index: {selected.movement_index}<br />
                Active Alerts: {selected.active_alerts}
              </div>
            </div>
          </div>
        )}
      </div>
    </Shell>
  )
}
