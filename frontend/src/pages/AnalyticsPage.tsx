import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Info } from 'lucide-react'
import { api } from '../api'
import { Shell } from '../components/Shell'
import { formatZoneLabel, useFarm } from '../context/FarmContext'
import type { BehaviourEvent, TelemetryPoint, ZoneInfo } from '../types'

function eventPillClass(eventType: string): string {
  const upper = eventType.toUpperCase()
  if (upper.includes('PILING') || upper.includes('CRITICAL')) return 'pill-crit'
  if (upper.includes('CLUSTER') || upper.includes('CROWD') || upper.includes('ABNORMAL') || upper.includes('COLD')) return 'pill-warn'
  return 'pill-ok'
}

export function AnalyticsPage() {
  const { shedId } = useFarm()
  const [zoneFilter, setZoneFilter] = useState('ALL')
  const [eventFilter, setEventFilter] = useState('ALL')
  const [events, setEvents] = useState<BehaviourEvent[]>([])
  const [zones, setZones] = useState<ZoneInfo[]>([])
  const [telemetry, setTelemetry] = useState<TelemetryPoint[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    Promise.all([api.behaviour(shedId), api.zones(shedId), api.telemetry('SHED-01', 24)])
      .then(([b, z, t]) => {
        setEvents(b)
        setZones(z)
        setTelemetry(t)
      })
      .finally(() => setLoading(false))
  }, [shedId])

  const eventTypes = useMemo(() => {
    const uniq = Array.from(new Set(events.map((e) => e.event_type)))
    return ['ALL', ...uniq]
  }, [events])

  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      if (zoneFilter !== 'ALL' && e.zone_id !== zoneFilter) return false
      if (eventFilter !== 'ALL' && e.event_type !== eventFilter) return false
      return true
    })
  }, [events, zoneFilter, eventFilter])

  const zoneComparison = useMemo(
    () =>
      zones.map((z) => ({
        zone: formatZoneLabel(z.zone_id),
        occupancy: z.occupancy_pct,
        movement: z.movement_index,
      })),
    [zones],
  )

  return (
    <Shell>
      <div className="page-header">
        <div>
          <h1 className="page-title">Behaviour Analytics ({shedId})</h1>
          <p className="page-sub">
            Compare zone-level chick occupancy, movement indices, and recorded temperature patterns across the brooding shed.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select
            className="select"
            aria-label="Filter by zone"
            value={zoneFilter}
            onChange={(e) => setZoneFilter(e.target.value)}
          >
            <option value="ALL">All Zones</option>
            {['A', 'B', 'C', 'D'].map((z) => (
              <option key={z} value={z}>Zone {z}</option>
            ))}
          </select>
          <select
            className="select"
            aria-label="Filter by event type"
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
          >
            {eventTypes.map((t) => (
              <option key={t} value={t}>{t === 'ALL' ? 'All Event Types' : t}</option>
            ))}
          </select>
        </div>
      </div>

      <div
        className="card"
        style={{
          marginBottom: 16,
          background: 'var(--info-soft)',
          borderColor: 'var(--info-border)',
          display: 'flex',
          gap: 10,
          alignItems: 'flex-start',
        }}
      >
        <Info size={18} style={{ color: 'var(--info)', flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
        <div style={{ fontSize: '0.86rem', color: 'var(--text-primary)' }}>
          <strong>Observation, not proof of causation.</strong> Zone B showed increased clustering during a period of lower
          recorded temperature in this demonstration dataset. Co-occurrence helps prioritize manual inspection of heaters,
          drafts, and curtains — it does not diagnose cold stress or predict suffocation.
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">
            <span>Zone occupancy comparison</span>
            <div className="chart-legend">
              <span className="legend-item"><span className="legend-swatch" style={{ background: '#165330' }} />Occupancy (%)</span>
              <span className="legend-item"><span className="legend-swatch" style={{ background: '#b45309' }} />Movement</span>
            </div>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={zoneComparison} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e2d9" />
                <XAxis dataKey="zone" tick={{ fontSize: 12, fill: '#434d46' }} />
                <YAxis tick={{ fontSize: 12, fill: '#5a655d' }} />
                <Tooltip />
                <Bar isAnimationActive={false} dataKey="occupancy" name="Occupancy (%)" fill="#165330" radius={[5, 5, 0, 0]} />
                <Bar isAnimationActive={false} dataKey="movement" name="Movement Index" fill="#b45309" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-title">
            <span>Temperature vs. occupancy (24h)</span>
            <div className="chart-legend">
              <span className="legend-item"><span className="legend-swatch" style={{ background: '#b45309' }} />Zone B (°C)</span>
              <span className="legend-item"><span className="legend-swatch" style={{ background: '#165330' }} />Zone A (°C)</span>
              <span className="legend-item"><span className="legend-swatch" style={{ background: '#1d4f8a' }} />Occupancy (%)</span>
            </div>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={telemetry} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e2d9" />
                <XAxis dataKey="hour_label" tick={{ fontSize: 11, fill: '#5a655d' }} interval={3} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#5a655d' }} domain={['auto', 'auto']} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#5a655d' }} domain={[0, 100]} />
                <Tooltip />
                <Line isAnimationActive={false} yAxisId="left" type="monotone" dataKey="temp_c" name="Zone B Temp (°C)" stroke="#b45309" strokeWidth={2.2} dot={false} />
                <Line isAnimationActive={false} yAxisId="left" type="monotone" dataKey="zone_a_temp_c" name="Zone A Temp (°C)" stroke="#165330" strokeWidth={2} dot={false} strokeDasharray="4 4" />
                <Line isAnimationActive={false} yAxisId="right" type="monotone" dataKey="occupancy_pct" name="Occupancy (%)" stroke="#1d4f8a" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">
          <span>Recorded behaviour events ({filteredEvents.length})</span>
          <span className="pill pill-info">Uncertain visual signals flagged</span>
        </div>
        {loading ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>Loading behaviour events…</div>
        ) : filteredEvents.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No behaviour events match the current filters.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Zone</th>
                  <th>Event type</th>
                  <th>Dur.</th>
                  <th>Occ.</th>
                  <th>Flow</th>
                  <th>Temp</th>
                  <th>Observation &amp; uncertainty</th>
                </tr>
              </thead>
              <tbody>
                {filteredEvents.map((ev) => (
                  <tr key={ev.event_id}>
                    <td className="tnum" style={{ whiteSpace: 'nowrap', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {ev.timestamp_utc.replace('T', ' ').slice(5, 16)}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}><strong>{formatZoneLabel(ev.zone_id)}</strong></td>
                    <td>
                      <span className={`pill ${eventPillClass(ev.event_type)}`}>
                        {ev.event_type}
                      </span>
                    </td>
                    <td className="tnum" style={{ whiteSpace: 'nowrap' }}>{ev.duration_min}m</td>
                    <td className="tnum" style={{ whiteSpace: 'nowrap' }}>{ev.occupancy_pct}%</td>
                    <td className="tnum" style={{ whiteSpace: 'nowrap' }}>{ev.movement_index}</td>
                    <td className="tnum" style={{ whiteSpace: 'nowrap' }}>{ev.temp_c.toFixed(1)}°C</td>
                    <td style={{ fontSize: '0.82rem' }}>
                      <div>{ev.interpretation}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 2 }}>{ev.uncertainty}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Shell>
  )
}
