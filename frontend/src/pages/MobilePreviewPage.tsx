import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  Bell,
  CheckCircle2,
  CloudSnow,
  Home,
  Leaf,
  Settings,
  ShieldAlert,
  Thermometer,
  Video,
  Wifi,
} from 'lucide-react'
import { api } from '../api'
import { Shell } from '../components/Shell'
import { formatShedLabel, formatZoneLabel, useFarm } from '../context/FarmContext'

type MobileTab = 'home' | 'monitoring' | 'weather' | 'alerts' | 'settings'

const BANNER_PRESETS: Record<string, { title: string; body: string; tone: string }> = {
  upcoming_cold: {
    title: 'PardaSutra • Weather Pre-alert',
    body: 'Cold conditions expected overnight. Review Shed 01 heating and parda seals.',
    tone: 'var(--warn)',
  },
  cold_indoor_confirmed: {
    title: 'PardaSutra • Indoor Temperature Warning',
    body: 'Zone B indoor temperature dropped to 25.8°C alongside forecast cold.',
    tone: 'var(--warn)',
  },
  combined_cold_cluster: {
    title: 'PardaSutra • Combined Alert',
    body: 'Cold forecast + lower indoor temp + Zone B clustering indicator.',
    tone: 'var(--crit)',
  },
  independent_co: {
    title: 'PardaSutra • CRITICAL CO ALERT',
    body: 'CO reading exceeded critical threshold (55 ppm). Investigate immediately.',
    tone: 'var(--crit)',
  },
}

export function MobilePreviewPage() {
  const { refreshAlerts, openAlertCount } = useFarm()
  const [tab, setTab] = useState<MobileTab>('home')
  const [data, setData] = useState<any>(null)
  const [selectedNotif, setSelectedNotif] = useState<any>(null)
  const [banner, setBanner] = useState<{ title: string; body: string; tone: string } | null>(null)
  const [prefs, setPrefs] = useState({
    critical: true,
    clustering: true,
    env: true,
    weather: true,
    devices: true,
    daily: false,
  })
  const [busy, setBusy] = useState(false)

  const loadOverview = async () => {
    const ov = await api.mobileOverview()
    setData(ov)
  }

  useEffect(() => {
    void loadOverview()
  }, [])

  const runDemo = async (scenarioId: string) => {
    setBusy(true)
    try {
      await api.runWeatherDemo(scenarioId)
      await Promise.all([loadOverview(), refreshAlerts()])
      const preset = BANNER_PRESETS[scenarioId]
      if (preset) {
        setBanner(preset)
        setTimeout(() => setBanner((b) => (b?.title === preset.title ? null : b)), 6000)
      }
    } finally {
      setBusy(false)
    }
  }

  const ackAlert = async (alertId: string) => {
    await api.acknowledgeAlert(alertId)
    await Promise.all([loadOverview(), refreshAlerts()])
    setSelectedNotif((prev: any) => (prev?.alert_id === alertId ? { ...prev, status: 'ACKNOWLEDGED' } : prev))
  }

  const notifications: any[] = data?.notifications ?? []
  const unreadCount = notifications.filter((n) => !n.read).length

  return (
    <Shell>
      <div className="page-header">
        <div>
          <h1 className="page-title">Mobile Companion Experience</h1>
          <p className="page-sub">
            Interactive web-based smartphone prototype (not a native Android/iOS app). Trigger scenarios to see OS-style simulated notifications synchronized with the desktop dashboard.
          </p>
        </div>
        <span className="pill pill-demo">DEMO PREVIEW ONLY — NOT NATIVE PUSH</span>
      </div>

      <div className="grid-asymm" style={{ alignItems: 'start' }}>
        {/* Left: Realistic Smartphone Frame */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div className="phone-frame" aria-label="Interactive PardaSutra mobile app preview">
            {/* Status bar */}
            <div className="phone-statusbar">
              <span>09:42</span>
              <span className="phone-notch" aria-hidden="true" />
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Wifi size={12} /> 5G</span>
            </div>

            {/* Simulated OS Notification Banner */}
            <AnimatePresence>
              {banner && (
                <motion.button
                  type="button"
                  initial={{ y: -70, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -70, opacity: 0 }}
                  transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
                  className="phone-banner"
                  style={{ borderLeftColor: banner.tone }}
                  onClick={() => {
                    setTab('alerts')
                    setBanner(null)
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.78rem' }}>{banner.title}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: 2 }}>{banner.body}</div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: 3 }}>Simulated demo notification · Tap to open</div>
                </motion.button>
              )}
            </AnimatePresence>

            {/* Scrollable Mobile Screen Body */}
            <div className="phone-body">
              {!data ? (
                <div style={{ padding: 20, color: 'var(--text-muted)', fontSize: '0.84rem' }}>Loading mobile overview…</div>
              ) : tab === 'home' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="brand-icon" style={{ width: 28, height: 28 }}><Leaf size={15} /></div>
                      <div>
                        <div style={{ fontWeight: 750, fontSize: '0.9rem' }}>PardaSutra</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Hisar Demo Farm</div>
                      </div>
                    </div>
                    <button type="button" className="btn btn-sm" onClick={() => setTab('alerts')} aria-label="Open mobile alerts">
                      <Bell size={13} /> {openAlertCount}
                    </button>
                  </div>

                  <div style={{ padding: 13, borderRadius: 12, background: openAlertCount > 0 ? 'var(--warn-soft)' : 'var(--ok-soft)', border: `1px solid ${openAlertCount > 0 ? 'var(--warn-border)' : 'var(--ok-border)'}` }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: openAlertCount > 0 ? 'var(--warn)' : 'var(--ok)' }}>
                      {openAlertCount > 0 ? 'ATTENTION REQUIRED' : 'FARM HEALTHY'}
                    </div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 750, marginTop: 2 }}>
                      {openAlertCount} open alert(s)
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      2 sheds · 4 zones · {data.devices.filter((d: any) => d.status === 'ONLINE').length}/{data.devices.length} devices online
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div className="phone-mini-card">
                      <div className="phone-mini-label">Zone B Temp</div>
                      <div className="phone-mini-val">25.8°C</div>
                    </div>
                    <div className="phone-mini-card">
                      <div className="phone-mini-label">Humidity</div>
                      <div className="phone-mini-val">64%</div>
                    </div>
                    <div className="phone-mini-card">
                      <div className="phone-mini-label">Independent CO</div>
                      <div className="phone-mini-val">2.2 ppm</div>
                    </div>
                    <div className="phone-mini-card">
                      <div className="phone-mini-label">Outdoor min</div>
                      <div className="phone-mini-val">{data.weather.min_c}°C</div>
                    </div>
                  </div>

                  <button type="button" className="phone-mini-card" style={{ textAlign: 'left', cursor: 'pointer', width: '100%' }} onClick={() => setTab('weather')}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.8rem' }}>Cold-weather watch</span>
                      <span className="pill pill-warn">{data.risk.risk_level}</span>
                    </div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                      {data.weather_data_source} · Drop {data.risk.expected_drop_c}°C expected overnight.
                    </div>
                  </button>

                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: 6 }}>Latest alerts</div>
                    {data.alerts.slice(0, 2).map((a: any) => (
                      <button
                        key={a.alert_id}
                        type="button"
                        onClick={() => { setSelectedNotif(a); setTab('alerts') }}
                        style={{ width: '100%', textAlign: 'left', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: '#fff', marginBottom: 6, cursor: 'pointer' }}
                      >
                        <div style={{ fontWeight: 600, fontSize: '0.78rem' }}>{a.title}</div>
                        <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: 2 }}>{formatShedLabel(a.shed_id)} · {formatZoneLabel(a.zone_id)} · {a.status}</div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : tab === 'monitoring' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ fontWeight: 750, fontSize: '0.96rem' }}>Shed 01 Zones</div>
                  <div className="pill pill-demo" style={{ alignSelf: 'flex-start' }}>SAMPLE / DEMO DATA</div>
                  {data.zones.map((z: any) => (
                    <div key={z.zone_key} className="phone-mini-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>{formatZoneLabel(z.zone_id)}</strong>
                        <span className={`pill ${z.status === 'WARNING' ? 'pill-warn' : 'pill-ok'}`}>{z.status_label}</span>
                      </div>
                      <div style={{ fontSize: '0.78rem', marginTop: 4 }} className="tnum">
                        {z.temp_c !== null ? `${z.temp_c}°C · ${z.rh_pct}% RH` : 'Sensor offline'}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        Est. {z.estimated_chicks} chicks · Density {z.occupancy_pct}% · Flow {z.movement_index}
                      </div>
                    </div>
                  ))}
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    Note: Potential clustering requires human inspection and is not a confirmed diagnosis.
                  </div>
                </div>
              ) : tab === 'weather' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 750, fontSize: '0.96rem' }}>Outdoor Weather</span>
                    <span className="pill pill-demo">{data.weather_data_source}</span>
                  </div>
                  <div style={{ padding: 14, borderRadius: 12, background: '#165330', color: '#fff' }}>
                    <div style={{ fontSize: '1.9rem', fontWeight: 800 }}>{data.weather.temp_c}°C</div>
                    <div style={{ fontSize: '0.76rem', opacity: 0.9 }}>Feels {data.weather.feels_like_c}°C · Wind {data.weather.wind_kmh} km/h {data.weather.wind_dir}</div>
                    <div style={{ fontSize: '0.72rem', opacity: 0.85, marginTop: 4 }}>24h Min {data.weather.min_c}°C / Max {data.weather.max_c}°C</div>
                  </div>
                  <div className="phone-mini-card" style={{ borderLeft: '3px solid var(--warn)' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.8rem' }}>Cold-Weather Watch ({data.risk.risk_level})</div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', marginTop: 3 }}>{data.risk.explanation}</div>
                  </div>
                  <div className="phone-mini-card">
                    <div style={{ fontWeight: 700, fontSize: '0.78rem', marginBottom: 4 }}>Preparation checklist</div>
                    <ul style={{ margin: 0, paddingLeft: 16, fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                      {data.risk.checklist.slice(0, 4).map((c: string) => <li key={c} style={{ marginBottom: 2 }}>{c}</li>)}
                    </ul>
                  </div>
                </div>
              ) : tab === 'alerts' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {selectedNotif ? (
                    <>
                      <button type="button" className="btn btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setSelectedNotif(null)}>← Back to inbox</button>
                      <div className="phone-mini-card">
                        <span className={`pill ${selectedNotif.severity === 'CRITICAL' ? 'pill-crit' : selectedNotif.severity === 'WARNING' ? 'pill-warn' : 'pill-info'}`}>
                          {selectedNotif.severity}
                        </span>
                        <div style={{ fontWeight: 750, fontSize: '0.92rem', marginTop: 6 }}>{selectedNotif.title}</div>
                        <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', margin: '6px 0' }}>{selectedNotif.description ?? selectedNotif.observation}</p>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 10 }}>
                          {formatShedLabel(selectedNotif.shed_id)} · {formatZoneLabel(selectedNotif.zone_id)} · Status: <strong>{selectedNotif.status}</strong>
                        </div>
                        {selectedNotif.status === 'OPEN' && (
                          <button type="button" className="btn btn-primary btn-sm" style={{ width: '100%' }} onClick={() => void ackAlert(selectedNotif.alert_id)}>
                            <CheckCircle2 size={14} /> Acknowledge alert
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={{ fontWeight: 750, fontSize: '0.96rem' }}>Alerts inbox ({unreadCount} unread)</div>
                      {notifications.map((n) => (
                        <button
                          key={n.notification_id}
                          type="button"
                          onClick={async () => {
                            await api.markNotificationRead(n.notification_id)
                            setSelectedNotif(n)
                            await loadOverview()
                          }}
                          style={{
                            width: '100%', textAlign: 'left', padding: 10, borderRadius: 10,
                            border: '1px solid var(--border)', background: n.read ? '#fff' : 'var(--bg-subtle)', cursor: 'pointer',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span className={`pill ${n.severity === 'CRITICAL' ? 'pill-crit' : n.severity === 'WARNING' || n.severity === 'HIGH' ? 'pill-warn' : 'pill-info'}`}>{n.severity}</span>
                            <span style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>{n.status}</span>
                          </div>
                          <div style={{ fontWeight: 650, fontSize: '0.78rem', marginTop: 4 }}>{n.title}</div>
                          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: 2 }}>{n.delivery_status}</div>
                        </button>
                      ))}
                    </>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ fontWeight: 750, fontSize: '0.96rem' }}>Notification settings</div>
                  {[
                    ['critical', 'Critical safety (CO / gas)'],
                    ['clustering', 'Abnormal clustering'],
                    ['env', 'Environmental warnings'],
                    ['weather', 'Weather pre-alerts'],
                    ['devices', 'Device connectivity'],
                    ['daily', 'Daily farm summary'],
                  ].map(([key, label]) => (
                    <label key={key} className="phone-mini-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', cursor: 'pointer' }}>
                      <span>{label}</span>
                      <input type="checkbox" checked={prefs[key as keyof typeof prefs]} onChange={() => setPrefs((p) => ({ ...p, [key]: !p[key as keyof typeof prefs] }))} />
                    </label>
                  ))}
                  <div className="phone-mini-card" style={{ fontSize: '0.72rem' }}>
                    <div style={{ fontWeight: 700, marginBottom: 4 }}>Delivery channels</div>
                    <div>In-app: <strong style={{ color: 'var(--ok)' }}>Connected</strong></div>
                    <div>Email / SMS (AWS SNS): <strong>Requires setup</strong></div>
                    <div>Mobile push: <strong>Demo preview only</strong></div>
                    <div>WhatsApp: <strong>Not configured</strong></div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Mobile Tab Navigation */}
            <nav className="phone-tabbar" aria-label="Mobile app navigation">
              {[
                { id: 'home', label: 'Home', icon: Home },
                { id: 'monitoring', label: 'Monitor', icon: Video },
                { id: 'weather', label: 'Weather', icon: CloudSnow },
                { id: 'alerts', label: 'Alerts', icon: Bell },
                { id: 'settings', label: 'Settings', icon: Settings },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  className={`phone-tab ${tab === id ? 'active' : ''}`}
                  onClick={() => { setTab(id as MobileTab); setSelectedNotif(null) }}
                >
                  <Icon size={17} />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Right: Run Notification Demo Control Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-title">
              <span>Run notification demo</span>
              <span className="pill pill-demo">SIMULATED EVENTS</span>
            </div>
            <p style={{ margin: '0 0 12px', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Trigger a scenario below to see an OS-style banner slide into the smartphone preview. All events use the shared backend alert store — acknowledging an alert on the phone immediately updates the desktop dashboard.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button type="button" className="btn btn-warn" disabled={busy} onClick={() => void runDemo('upcoming_cold')}>
                <CloudSnow size={15} /> Weather pre-alert (overnight cold)
              </button>
              <button type="button" className="btn btn-warn" disabled={busy} onClick={() => void runDemo('cold_indoor_confirmed')}>
                <Thermometer size={15} /> Low indoor temperature warning
              </button>
              <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void runDemo('combined_cold_cluster')}>
                <Video size={15} /> Combined cold + clustering indicator
              </button>
              <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void runDemo('independent_co')}>
                <ShieldAlert size={15} /> Critical CO alert (independent)
              </button>
            </div>
          </div>

          <div className="card">
            <div className="card-title">Honest prototype disclosure</div>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              No native Android/iOS app is claimed here. Push notifications are simulated inside the phone frame for demonstration. Real SNS email/SMS delivery requires verified AWS credentials and recipient opt-in.
            </p>
            <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Link to="/weather" className="btn btn-sm">Open Weather Intelligence</Link>
              <Link to="/alerts" className="btn btn-sm">View Desktop Alert Inbox</Link>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  )
}
