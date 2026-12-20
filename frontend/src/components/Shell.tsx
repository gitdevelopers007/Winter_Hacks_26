import { useState, type ReactNode } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  Activity,
  BarChart3,
  Bell,
  CloudSnow,
  Cpu,
  FileSpreadsheet,
  Grid2x2,
  LayoutDashboard,
  Leaf,
  Menu,
  Settings,
  Smartphone,
  Thermometer,
  Video,
  X,
} from 'lucide-react'
import { useFarm } from '../context/FarmContext'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/monitoring', label: 'Live Monitoring', icon: Video },
  { to: '/zones', label: 'Farm Zones', icon: Grid2x2 },
  { to: '/analytics', label: 'Behaviour Analytics', icon: BarChart3 },
  { to: '/environment', label: 'Environment', icon: Thermometer },
  { to: '/weather', label: 'Weather Intelligence', icon: CloudSnow },
  { to: '/mobile-preview', label: 'Mobile Experience', icon: Smartphone },
  { to: '/alerts', label: 'Alerts & Incidents', icon: Bell },
  { to: '/devices', label: 'Devices & Sensors', icon: Cpu },
  { to: '/reports', label: 'Reports', icon: FileSpreadsheet },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function Shell({
  children,
  activeAlertCount,
  shedId: shedIdProp,
  onShedChange,
}: {
  children: ReactNode
  activeAlertCount?: number
  shedId?: string
  onShedChange?: (next: string) => void
}) {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const farmCtx = useFarm()

  const alertCount = farmCtx.openAlertCount ?? activeAlertCount ?? 0
  const effectiveShed = shedIdProp ?? farmCtx.shedId
  const handleShedChange = (next: string) => {
    farmCtx.setShedId(next)
    onShedChange?.(next)
  }

  return (
    <div className="app-shell">
      <div
        className={`mobile-backdrop ${open ? 'open' : ''}`}
        onClick={() => setOpen(false)}
        aria-hidden={!open}
      />
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="brand-icon"><Leaf size={18} /></div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.98rem', lineHeight: 1.1, letterSpacing: '-0.015em' }}>PardaSutra</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Brooder Safety Console</div>
            </div>
          </Link>
          <button
            type="button"
            className="btn btn-sm menu-btn"
            style={{ marginLeft: 'auto' }}
            onClick={() => setOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={15} />
          </button>
        </div>

        <div className="mobile-shed-wrap">
          <select
            className="select"
            aria-label="Select shed (mobile)"
            value={effectiveShed}
            onChange={(e) => handleShedChange(e.target.value)}
            style={{ width: '100%' }}
          >
            <option value="SHED-01">Shed 01 — Brooder North</option>
            <option value="SHED-02">Shed 02 — Brooder South</option>
          </select>
        </div>

        <nav className="nav-list">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      className="nav-active-bg"
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    />
                  )}
                  <span className="nav-link-content">
                    <Icon size={17} />
                    <span>{label}</span>
                    {to === '/alerts' && alertCount > 0 && (
                      <span className="pill pill-warn tnum" style={{ marginLeft: 'auto', padding: '1px 6px' }}>
                        {alertCount}
                      </span>
                    )}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, color: 'var(--ok)' }}>
            <Activity size={13} /> AWS Local Parity (moto)
          </div>
          <div style={{ marginTop: 2 }}>SAM IaC ready for ap-south-1</div>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-sm menu-btn"
              onClick={() => setOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={open}
            >
              <Menu size={16} />
            </button>
            <div style={{ minWidth: 0 }}>
              <div className="topbar-farm-title">{farmCtx.farm?.name ?? 'PardaSutra Demonstration Farm'}</div>
              <div className="topbar-farm-sub">
                {farmCtx.farm?.location ?? 'Hisar, Haryana'} · Winter Brooding Cycle
              </div>
            </div>
            <select
              className="select topbar-shed-select"
              aria-label="Select shed"
              value={effectiveShed}
              onChange={(e) => handleShedChange(e.target.value)}
            >
              <option value="SHED-01">Shed 01 — Brooder North</option>
              <option value="SHED-02">Shed 02 — Brooder South</option>
            </select>
          </div>

          <div className="topbar-right">
            <span className="pill pill-demo" title="All sensor values are deterministic demonstration data">
              <span className="demo-text-full">DEMO DATA — NOT LIVE HARDWARE</span>
              <span className="demo-text-short">DEMO</span>
            </span>
            <Link
              to="/alerts"
              className="btn btn-sm"
              aria-label={`View ${alertCount} open alerts`}
              style={{ gap: 5 }}
            >
              <Bell size={14} />
              <span className="tnum">{alertCount}</span>
            </Link>
          </div>
        </header>

        <main className="page-body">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  )
}
