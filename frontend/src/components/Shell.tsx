import { useState, type ReactNode } from 'react'
import { NavLink, Link } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  Bell,
  Cpu,
  FileSpreadsheet,
  Grid2x2,
  LayoutDashboard,
  Leaf,
  Menu,
  Settings,
  Thermometer,
  Video,
  X,
} from 'lucide-react'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/monitoring', label: 'Live Monitoring', icon: Video },
  { to: '/zones', label: 'Farm Zones', icon: Grid2x2 },
  { to: '/analytics', label: 'Behaviour Analytics', icon: BarChart3 },
  { to: '/environment', label: 'Environment', icon: Thermometer },
  { to: '/alerts', label: 'Alerts & Incidents', icon: Bell },
  { to: '/devices', label: 'Devices & Sensors', icon: Cpu },
  { to: '/reports', label: 'Reports', icon: FileSpreadsheet },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function Shell({
  children,
  activeAlertCount = 2,
  shedId = 'SHED-01',
  onShedChange,
}: {
  children: ReactNode
  activeAlertCount?: number
  shedId?: string
  onShedChange?: (next: string) => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <div className="app-shell">
      <div className={`mobile-backdrop ${open ? 'open' : ''}`} onClick={() => setOpen(false)} />
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="brand-icon"><Leaf size={18} /></div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.98rem', lineHeight: 1.1 }}>PardaSutra</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Smart Poultry Safety</div>
            </div>
          </Link>
          <button type="button" className="btn btn-sm menu-btn" style={{ marginLeft: 'auto' }} onClick={() => setOpen(false)} aria-label="Close menu">
            <X size={15} />
          </button>
        </div>

        <nav className="nav-list">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={17} />
              <span>{label}</span>
              {to === '/alerts' && activeAlertCount > 0 && (
                <span className="pill pill-warn" style={{ marginLeft: 'auto', padding: '1px 6px' }}>{activeAlertCount}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, color: 'var(--ok)' }}>
            <Activity size={13} /> AWS Local Parity (moto)
          </div>
          <div style={{ marginTop: 3 }}>SAM IaC ready for ap-south-1</div>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <button type="button" className="btn btn-sm menu-btn" onClick={() => setOpen(true)} aria-label="Open menu">
              <Menu size={16} />
            </button>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>PardaSutra Demonstration Farm</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Hisar, Haryana · Winter Brooding Cycle</div>
            </div>
            {onShedChange && (
              <select
                aria-label="Select shed"
                className="select"
                value={shedId}
                onChange={(e) => onShedChange(e.target.value)}
              >
                <option value="SHED-01">Shed 01 — Brooder North</option>
                <option value="SHED-02">Shed 02 — Brooder South</option>
              </select>
            )}
          </div>
          <div className="topbar-right">
            <span className="pill pill-info" data-testid="demo-data-badge">DEMO DATA — NOT LIVE HARDWARE</span>
            <Link to="/alerts" className="btn btn-sm" aria-label="Alerts">
              <Bell size={14} /> {activeAlertCount} Open
            </Link>
          </div>
        </header>
        <main className="page-body">{children}</main>
      </div>
    </div>
  )
}
