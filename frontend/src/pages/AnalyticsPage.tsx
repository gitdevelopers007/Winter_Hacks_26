import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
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
import type { BehaviourEvent, TelemetryPoint, ZoneInfo } from '../types'

export function AnalyticsPage() {
  const [shedId, setShedId] = useState('SHED-01')
  const [zoneFilter, setZoneFilter] = useState('ALL')
  const [eventFilter, setEventFilter] = useState('ALL')
  const [events, setEvents] = useState<BehaviourEvent[]>([])
  const [zones, setZones] = useState<ZoneInfo[]>([])
  const [telemetry, setTelemetry] = useState<TelemetryPoint[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    Promise.all([api.behaviour(shedId), api.zones(shedId), api.telemetry(shedId, 24)])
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
        zone: `Zone ${z.zone_id}`,
        occupancy: z.occupancy_pct,
        movement: z.movement_index,
        temp: z.temp_c ?? 0,
      })),
    [zones],
  )

  return (
    <Shell shedId={shedId} onShedChange={setShedId}>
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
        <Info size={18} style={{ color: 'var(--info)', flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: '0.86rem', color: 'var(--text-primary)' }}>
          <strong>Observation, not proof of causation.</strong> Zone B showed increased clustering during a period of lower
          recorded temperature in this demonstration dataset. Co-occurrence helps prioritize manual inspection of heaters,
          drafts, and curtains — it does not diagnose cold stress or predict suffocation.
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">
            <span>Zone Occupancy Comparison</span>
            <span className="pill pill-neutral">DEMO DATA</span>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={zoneComparison} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e1e5dd" />
                <XAxis dataKey="zone" tick={{ fontSize: 12, fill: '#4c5750' }} />
                <YAxis tick={{ fontSize: 12, fill: '#4c5750' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="occupancy" name="Occupancy (%)" fill="#165b33" radius={[5, 5, 0, 0]} />
                <Bar dataKey="movement" name="Movement Index" fill="#b45309" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-title">
            <span>Temperature vs. Occupancy (24h Correlation View)</span>
            <span className="pill pill-neutral">Zone B vs. Zone A</span>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={telemetry} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e1e5dd" />
                <XAxis dataKey="hour_label" tick={{ fontSize: 11, fill: '#4c5750' }} interval={3} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#4c5750' }} domain={['auto', 'auto']} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#4c5750' }} domain={[0, 100]} />
                <Tooltip />
                <Legend />
                <Line yAxisId="left" type="monotone" dataKey="temp_c" name="Zone B Temp (°C)" stroke="#b45309" strokeWidth={2} dot={false} />
                <Line yAxisId="left" type="monotone" dataKey="zone_a_temp_c" name="Zone A Temp (°C)" stroke="#15803d" strokeWidth={2} dot={false} strokeDasharray="4 4" />
                <Line yAxisId="right" type="monotone" dataKey="occupancy_pct" name="Occupancy (%)" stroke="#1d4ed8" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">
          <span>Recorded Behaviour Events ({filteredEvents.length})</span>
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
                  <th>Time (UTC)</th>
                  <th>Zone</th>
                  <th>Event Type</th>
                  <th>Duration</th>
                  <th>Occupancy</th>
                  <th>Movement</th>
                  <th>Temp</th>
                  <th>Observation &amp; Uncertainty</th>
                </tr>
              </thead>
              <tbody>
                {filteredEvents.map((ev) => (
                  <tr key={ev.event_id}>
                    <td className="mono" style={{ whiteSpace: 'nowrap', fontSize: '0.78rem' }}>
                      {ev.timestamp_utc.replace('T', ' ').slice(0, 16)}
                    </td>
                    <td><strong>Zone {ev.zone_id}</strong></td>
                    <td>
                      <span className={`pill ${ev.event_type.includes('CLUSTER') || ev.event_type.includes('CROWD') ? 'pill-warn' : 'pill-ok'}`}>
                        {ev.event_type}
                      </span>
                    </td>
                    <td className="mono">{ev.duration_min} min</td>
                    <td className="mono">{ev.occupancy_pct}%</td>
                    <td className="mono">{ev.movement_index}</td>
                    <td className="mono">{ev.temp_c.toFixed(1)}°C</td>
                    <td style={{ minWidth: 260 }}>
                      <div style={{ fontSize: '0.84rem' }}>{ev.interpretation}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>{ev.uncertainty}</div>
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
