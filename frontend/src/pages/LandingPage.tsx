import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useSpring } from 'motion/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  ArrowRight,
  Bell,
  BellRing,
  Camera,
  CloudSnow,
  Leaf,
  Menu,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Thermometer,
  Users,
  Wind,
  X,
} from 'lucide-react'
import { BroodingShed3D, type ShedScenario } from '../components/BroodingShed3D'

gsap.registerPlugin(ScrollTrigger)

type ShowcaseTab = 'overview' | 'behaviour' | 'environment' | 'weather' | 'alerts'

const SHOWCASE_CONTENT: Record<ShowcaseTab, { title: string; desc: string; route: string; cta: string; metrics: Array<{ k: string; v: string; tone?: string }> }> = {
  overview: {
    title: 'Unified Farm Overview',
    desc: 'See all sheds, active zones, device health, independent CO readings, and upcoming weather risk in a single calm control center.',
    route: '/dashboard',
    cta: 'Open Farm Overview',
    metrics: [
      { k: 'Farm status', v: 'Attention (2 open)', tone: 'var(--warn)' },
      { k: 'Connected devices', v: '10 / 11 online' },
      { k: 'Zone B indoor temp', v: '25.8°C (low)', tone: 'var(--warn)' },
      { k: 'Independent CO', v: '2.2 ppm', tone: 'var(--ok)' },
    ],
  },
  behaviour: {
    title: 'AI-Powered Behaviour Monitoring',
    desc: '4-zone OpenCV density and Farnebäck optical flow separate high-motion feeding rushes from static, persistent clustering.',
    route: '/monitoring',
    cta: 'Explore Behaviour Monitoring',
    metrics: [
      { k: 'Zone B occupancy', v: '12.6% (elevated)', tone: 'var(--warn)' },
      { k: 'Optical flow', v: '0.5 (low motion)' },
      { k: 'Dwell duration', v: '6 min persistent' },
      { k: 'Frame source', v: 'Demo / Upload JPG-PNG' },
    ],
  },
  environment: {
    title: 'Indoor Environmental Intelligence',
    desc: 'Track temperature, humidity, CO, NH₃, and CO₂ continuously — with critical gas safety strictly isolated from camera state.',
    route: '/environment',
    cta: 'Explore Environmental Monitoring',
    metrics: [
      { k: 'Target temp (Day 4)', v: '~30.7°C ref' },
      { k: 'Relative humidity', v: '58–64% RH' },
      { k: 'CO safety kernel', v: '0 cv2 imports', tone: 'var(--ok)' },
      { k: 'NH₃ / CO₂', v: '6.8 ppm / 2,156 ppm' },
    ],
  },
  weather: {
    title: 'Weather Intelligence & Pre-Alerts',
    desc: 'Open-Meteo forecasts mapped to farm coordinates anticipate overnight cold drops before they affect indoor brooding conditions.',
    route: '/weather',
    cta: 'Explore Weather Intelligence',
    metrics: [
      { k: 'Demo location', v: 'Hisar, Haryana' },
      { k: 'Overnight min (demo)', v: '6.4°C', tone: 'var(--warn)' },
      { k: '24h temp drop', v: '9.3°C' },
      { k: 'IMD official feed', v: 'Not configured' },
    ],
  },
  alerts: {
    title: 'Intelligent Alert Lifecycle',
    desc: 'Manage weather pre-alerts, behaviour warnings, and independent CO alarms with notes, audit trails, and Step Functions escalation.',
    route: '/alerts',
    cta: 'Open Alerts & Incidents',
    metrics: [
      { k: 'Weather Pre-alert', v: 'Preventive Watch', tone: 'var(--warn)' },
      { k: 'Indoor Warning', v: 'Zone B 25.8°C', tone: 'var(--warn)' },
      { k: 'CO Hazard', v: 'Independent Critical', tone: 'var(--crit)' },
      { k: 'Deduplication', v: '15-min DynamoDB key' },
    ],
  },
}

const FOUR_PILLARS = [
  {
    title: 'Behaviour Intelligence',
    desc: 'Monitor chick distribution and identify potentially abnormal clustering patterns with camera-based analysis.',
    cta: 'Explore Behaviour Monitoring',
    to: '/monitoring',
    icon: Camera,
    badge: 'OpenCV 4-Zone',
    detail: 'Density heatmap + optical flow distinguishes feeding rushes from persistent clustering.',
  },
  {
    title: 'Environmental Monitoring',
    desc: 'Monitor the conditions inside your sheds through connected environmental and air-quality sensors.',
    cta: 'Explore Environmental Monitoring',
    to: '/environment',
    icon: Thermometer,
    badge: 'AST-Isolated Safety',
    detail: 'Temperature, humidity, CO, NH₃, and CO₂ with independent critical gas alarms.',
  },
  {
    title: 'Weather Intelligence',
    desc: 'Look ahead with farm-specific weather forecasts and receive early warnings about potentially adverse cold-weather conditions.',
    cta: 'Explore Weather Intelligence',
    to: '/weather',
    icon: CloudSnow,
    badge: 'New · Early Warning',
    detail: 'Hourly & 5-day forecast, overnight min, and configurable cold-weather risk rules.',
    highlight: true,
  },
  {
    title: 'Mobile Companion',
    desc: 'Keep your farm within reach through an interactive mobile monitoring experience with important alerts and farm updates.',
    cta: 'Preview Mobile Experience',
    to: '/mobile-preview',
    icon: Smartphone,
    badge: 'Interactive Preview',
    detail: 'Web-based smartphone prototype synced with desktop alerts (not a native app).',
  },
]

export function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scenario, setScenario] = useState<ShedScenario>('cold_draft')
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('weather')
  const [miniTab, setMiniTab] = useState<'home' | 'weather' | 'alerts'>('weather')
  const pageRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 32, restDelta: 0.001 })

  useEffect(() => {
    const root = pageRef.current
    if (!root) return
    const mm = gsap.matchMedia()
    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.utils.toArray<HTMLElement>('.js-reveal').forEach((el) => {
          gsap.fromTo(
            el,
            { opacity: 1, y: 14 },
            {
              opacity: 1,
              y: 0,
              duration: 0.5,
              ease: 'power2.out',
              scrollTrigger: { trigger: el, start: 'top 94%', once: true },
            },
          )
        })
      })
    }, root)
    return () => {
      mm.revert()
      ctx.revert()
    }
  }, [])

  const showcase = SHOWCASE_CONTENT[activeTab]

  return (
    <div ref={pageRef} style={{ minHeight: '100vh', background: 'var(--bg-canvas)' }}>
      <motion.div className="scroll-rail" style={{ scaleX }} aria-hidden="true" />

      {/* SECTION 1 — NAVIGATION */}
      <header className="lp-nav">
        <div className="lp-nav-inner">
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="brand-icon"><Leaf size={18} /></div>
            <span style={{ fontWeight: 750, fontSize: '1.08rem', letterSpacing: '-0.02em' }}>PardaSutra</span>
          </Link>

          <nav className="lp-links" aria-label="Landing navigation">
            <a href="#home">Home</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#intelligence">Intelligence</a>
            <a href="#weather-spotlight">Weather Alerts</a>
            <Link to="/mobile-preview">Mobile Experience</Link>
            <a href="#trust">About</a>
            <Link to="/dashboard" className="btn btn-primary btn-sm">Explore Dashboard</Link>
          </nav>

          <button
            type="button"
            className="btn btn-sm lp-mobile-toggle"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>

        {menuOpen && (
          <nav className="lp-mobile-menu" aria-label="Mobile navigation">
            <a href="#home" onClick={() => setMenuOpen(false)}>Home</a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How It Works</a>
            <a href="#intelligence" onClick={() => setMenuOpen(false)}>Intelligence</a>
            <a href="#weather-spotlight" onClick={() => setMenuOpen(false)}>Weather Alerts</a>
            <Link to="/mobile-preview" onClick={() => setMenuOpen(false)}>Mobile Experience</Link>
            <a href="#trust" onClick={() => setMenuOpen(false)}>About</a>
            <Link to="/dashboard" className="btn btn-primary" style={{ marginTop: 6 }} onClick={() => setMenuOpen(false)}>
              Explore Dashboard <ArrowRight size={15} />
            </Link>
          </nav>
        )}
      </header>

      <main className="lp-container">
        {/* SECTION 2 — HERO */}
        <section id="home" className="mp-hero">
          <div className="mp-hero-top">
            <div>
              <div className="mp-kicker">
                {'{ PardaSutra · Connected Poultry Farm Safety & Early-Warning Platform }'}
              </div>
              <h1 className="mp-h1" style={{ maxWidth: '18ch', fontSize: 'clamp(2.05rem, 4.1vw, 3.35rem)' }}>
                <span className="mp-line-mask">
                  <motion.span
                    style={{ display: 'block' }}
                    initial={{ y: '105%' }}
                    animate={{ y: '0%' }}
                    transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
                  >
                    Don&apos;t just monitor your farm.
                  </motion.span>
                </span>
                <span className="mp-line-mask">
                  <motion.span
                    style={{ display: 'block', color: 'var(--brand)' }}
                    initial={{ y: '105%' }}
                    animate={{ y: '0%' }}
                    transition={{ duration: 0.65, delay: 0.08, ease: [0.23, 1, 0.32, 1] }}
                  >
                    Stay ahead of what comes next.
                  </motion.span>
                </span>
              </h1>
            </div>

            <motion.div
              className="mp-hero-aside"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.14, ease: [0.23, 1, 0.32, 1] }}
            >
              <p className="mp-lead">
                PardaSutra brings together AI-powered chick behaviour monitoring, environmental sensing, and weather intelligence to help poultry farmers identify potential risks early and prepare for changing conditions.
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <Link to="/dashboard" className="btn btn-primary" style={{ padding: '10px 18px', fontSize: '0.9rem' }}>
                  Explore Live Dashboard <ArrowRight size={15} />
                </Link>
                <a href="#how-it-works" className="btn" style={{ padding: '10px 16px', fontSize: '0.9rem' }}>
                  See How It Works
                </a>
                <Link to="/mobile-preview" style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--brand)' }}>
                  Explore Mobile Experience →
                </Link>
              </div>
            </motion.div>
          </div>

          <BroodingShed3D scenario={scenario} onScenarioChange={setScenario} />
          <div className="mp-divider">
            <span>+</span>
            <span>FULL 360° REAL-TIME 3D FARM · DEMO DATA — NOT LIVE HARDWARE</span>
            <span>+</span>
          </div>
        </section>

        {/* SECTION 3 — THE PROBLEM */}
        <section className="lp-section js-reveal">
          <h2 className="lp-section-title">Poultry risks don&apos;t always announce themselves.</h2>
          <p style={{ margin: '0 0 22px', color: 'var(--text-secondary)', maxWidth: 680 }}>
            Monitoring only a single current thermometer leaves blind spots across behaviour, microclimate, and incoming weather shifts.
          </p>
          <div className="lp-grid-3">
            <div className="lp-card">
              <div style={{ color: 'var(--warn)', marginBottom: 8 }}><Camera size={20} /></div>
              <h3 style={{ margin: '0 0 6px', fontSize: '1.02rem' }}>Behaviour changes go unnoticed</h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Chicks may gather closely during cold conditions. Excessive clustering or piling may restrict movement, and manual walk-throughs can miss developing patterns.
              </p>
            </div>
            <div className="lp-card">
              <div style={{ color: 'var(--crit)', marginBottom: 8 }}><Wind size={20} /></div>
              <h3 style={{ margin: '0 0 6px', fontSize: '1.02rem' }}>Environmental conditions can shift</h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Temperature, humidity, ventilation conditions, and harmful gases such as CO from combustion heaters require continuous independent monitoring.
              </p>
            </div>
            <div className="lp-card">
              <div style={{ color: 'var(--info)', marginBottom: 8 }}><CloudSnow size={20} /></div>
              <h3 style={{ margin: '0 0 6px', fontSize: '1.02rem' }}>Weather arrives before preparation</h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Cold nights and sharp temperature drops create extra strain on winter brooding. Watching only current indoor readings gives no advance warning.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 4 — FOUR PRODUCT PILLARS */}
        <section id="intelligence" className="lp-section js-reveal">
          <h2 className="lp-section-title">One connected platform. Four layers of intelligence.</h2>
          <p style={{ margin: '0 0 22px', color: 'var(--text-secondary)', maxWidth: 680 }}>
            PardaSutra unites indoor monitoring, external forecasting, and mobile alerting into one cohesive workflow for poultry teams.
          </p>
          <div className="lp-grid-4">
            {FOUR_PILLARS.map(({ title, desc, cta, to, icon: Icon, badge, detail, highlight }) => (
              <div
                key={title}
                className="lp-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  borderColor: highlight ? 'var(--brand)' : 'var(--border)',
                  background: highlight ? '#f4f9f6' : 'var(--bg-surface)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 6 }}>
                    <Icon size={20} color="var(--brand)" aria-hidden="true" />
                    <span className={`pill ${highlight ? 'pill-ok' : 'pill-neutral'}`}>{badge}</span>
                  </div>
                  <h3 style={{ margin: '0 0 8px', fontSize: '1.02rem' }}>{title}</h3>
                  <p style={{ margin: '0 0 10px', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{desc}</p>
                  <p style={{ margin: '0 0 14px', fontSize: '0.77rem', color: 'var(--text-muted)' }}>{detail}</p>
                </div>
                <Link to={to} style={{ fontSize: '0.82rem', fontWeight: 650, color: 'var(--brand)' }}>
                  {cta} →
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 5 — WEATHER INTELLIGENCE SPOTLIGHT */}
        <section id="weather-spotlight" className="lp-section js-reveal">
          <div className="grid-asymm" style={{ alignItems: 'center', marginBottom: 0 }}>
            <div>
              <span className="pill pill-warn" style={{ marginBottom: 10 }}>New · Weather Intelligence &amp; Early Warning</span>
              <h2 className="lp-section-title">Prepare for the cold before it reaches your shed.</h2>
              <p style={{ margin: '0 0 16px', color: 'var(--text-secondary)', maxWidth: 540 }}>
                External forecasts indicate possible outdoor conditions. Indoor sensors report actual shed conditions. PardaSutra connects both as complementary information sources — never assuming one proves the other.
              </p>
              <div className="lp-grid-3" style={{ gap: 10, marginBottom: 16 }}>
                <div style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-surface)' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--info)' }}>OUTSIDE · FORECAST</div>
                  <div style={{ fontSize: '0.82rem', marginTop: 4 }}>Open-Meteo hourly &amp; multi-day outlook</div>
                </div>
                <div style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-surface)' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--brand)' }}>INSIDE · SENSORS</div>
                  <div style={{ fontSize: '0.82rem', marginTop: 4 }}>Live shed temp, RH &amp; independent CO</div>
                </div>
                <div style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-surface)' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--warn)' }}>ACTION · PRE-ALERT</div>
                  <div style={{ fontSize: '0.82rem', marginTop: 4 }}>Advance checklist &amp; sensor review</div>
                </div>
              </div>
              <Link to="/weather" className="btn btn-primary">
                Explore Weather Intelligence <ArrowRight size={15} />
              </Link>
            </div>

            <div className="lp-card" style={{ borderLeft: '4px solid var(--warn)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <strong style={{ fontSize: '0.94rem' }}>Cold-Weather Pre-alert (Example)</strong>
                <span className="pill pill-demo">DEMO SCENARIO</span>
              </div>
              <div className="grid-2" style={{ gap: 10, marginBottom: 12 }}>
                <div style={{ padding: 12, borderRadius: 9, background: 'var(--warn-soft)', border: '1px solid var(--warn-border)' }}>
                  <div className="kpi-label">Overnight min (Hisar)</div>
                  <div className="tnum" style={{ fontSize: '1.45rem', fontWeight: 800 }}>6.4°C</div>
                </div>
                <div style={{ padding: 12, borderRadius: 9, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
                  <div className="kpi-label">Expected 24h drop</div>
                  <div className="tnum" style={{ fontSize: '1.45rem', fontWeight: 800 }}>9.3°C</div>
                </div>
              </div>
              <p style={{ margin: '0 0 8px', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                &ldquo;Colder conditions may occur overnight. Review heating arrangements and ensure that shed monitoring devices are operational.&rdquo;
              </p>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Labelled as <strong>PardaSutra Weather Risk Assessment</strong> — not an official IMD warning.
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 6 — HOW IT WORKS */}
        <section id="how-it-works" className="lp-section js-reveal">
          <h2 className="lp-section-title">From observation to early action.</h2>
          <p style={{ margin: '0 0 22px', color: 'var(--text-secondary)', maxWidth: 680 }}>
            Camera + Sensors + Weather Data → Intelligence Layer → AWS Cloud Services → Farmer Dashboard &amp; Mobile Preview.
          </p>
          <div className="lp-grid-4">
            {[
              { step: '01 · Observe', icon: Camera, desc: 'Overhead cameras monitor 4-zone chick distribution and movement trends.' },
              { step: '02 · Measure', icon: Thermometer, desc: 'Environmental sensors measure temperature, humidity, and configured gases.' },
              { step: '03 · Anticipate', icon: CloudSnow, desc: 'Weather forecasts provide advance information on external cold conditions.' },
              { step: '04 · Alert', icon: BellRing, desc: 'Relevant warnings route to the desktop dashboard and mobile companion preview.' },
            ].map(({ step, icon: Icon, desc }) => (
              <div key={step} className="lp-card">
                <Icon size={20} color="var(--brand)" aria-hidden="true" />
                <div style={{ fontSize: '0.82rem', fontWeight: 750, color: 'var(--brand)', marginTop: 10 }}>{step}</div>
                <p style={{ margin: '6px 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 7 — INTERACTIVE PRODUCT SHOWCASE */}
        <section className="lp-section js-reveal">
          <h2 className="lp-section-title">See your farm from every angle.</h2>
          <p style={{ margin: '0 0 18px', color: 'var(--text-secondary)', maxWidth: 640 }}>
            Switch tabs to preview each working module of the PardaSutra platform.
          </p>

          <div className="lp-tabs" role="tablist" aria-label="Product showcase modules">
            {(
              [
                ['overview', 'Farm Overview'],
                ['behaviour', 'Behaviour Monitoring'],
                ['environment', 'Environmental Intelligence'],
                ['weather', 'Weather Forecast'],
                ['alerts', 'Alerts'],
              ] as Array<[ShowcaseTab, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activeTab === id}
                className={`lp-tab ${activeTab === id ? 'active' : ''}`}
                onClick={() => setActiveTab(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="lp-card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap', marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: '1.18rem' }}>{showcase.title}</h3>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)', maxWidth: 600 }}>{showcase.desc}</p>
              </div>
              <Link to={showcase.route} className="btn btn-primary btn-sm">
                {showcase.cta} <ArrowRight size={14} />
              </Link>
            </div>
            <div className="kpi-grid" style={{ marginBottom: 0 }}>
              {showcase.metrics.map((m) => (
                <div key={m.k} style={{ padding: 14, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-subtle)' }}>
                  <div className="kpi-label">{m.k}</div>
                  <div className="tnum" style={{ fontSize: '1.15rem', fontWeight: 750, marginTop: 4, color: m.tone ?? 'var(--text-primary)' }}>{m.v}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 8 — MOBILE EXPERIENCE SPOTLIGHT */}
        <section className="lp-section js-reveal">
          <div className="grid-asymm" style={{ alignItems: 'center', marginBottom: 0 }}>
            <div>
              <span className="pill pill-demo" style={{ marginBottom: 10 }}>Interactive Web Prototype (Not Native App)</span>
              <h2 className="lp-section-title">Your farm. Wherever you are.</h2>
              <p style={{ margin: '0 0 18px', color: 'var(--text-secondary)', maxWidth: 500 }}>
                Stay connected to your poultry farm through the PardaSutra mobile companion experience — inspect shed health, weather pre-alerts, and critical notifications directly from the interactive phone preview.
              </p>
              <Link to="/mobile-preview" className="btn btn-primary">
                Explore Mobile Experience <ArrowRight size={15} />
              </Link>
            </div>

            <div className="lp-mini-phone" aria-label="Interactive mini mobile companion preview">
              <div className="lp-mini-phone-bar">
                <span>09:42</span>
                <span>5G · Demo</span>
              </div>
              <div className="lp-mini-phone-body">
                {miniTab === 'home' ? (
                  <>
                    <div style={{ fontWeight: 750, fontSize: '0.88rem' }}>Hisar Demo Farm</div>
                    <div style={{ padding: 10, borderRadius: 10, background: 'var(--warn-soft)', border: '1px solid var(--warn-border)', fontSize: '0.76rem' }}>
                      <strong>Attention:</strong> Zone B 25.8°C · CO 2.2 ppm (safe)
                    </div>
                    <div style={{ padding: 10, borderRadius: 10, background: '#fff', border: '1px solid var(--border)', fontSize: '0.76rem' }}>
                      10 / 11 devices online · 2 sheds active
                    </div>
                  </>
                ) : miniTab === 'weather' ? (
                  <>
                    <div style={{ padding: 12, borderRadius: 12, background: '#165330', color: '#fff' }}>
                      <div style={{ fontSize: '0.7rem', opacity: 0.9 }}>Overnight minimum (demo)</div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>6.4°C</div>
                    </div>
                    <div style={{ padding: 10, borderRadius: 10, background: 'var(--warn-soft)', borderLeft: '3px solid var(--warn)', fontSize: '0.74rem' }}>
                      <strong>PardaSutra • Weather Pre-alert</strong>
                      <div style={{ marginTop: 2, color: 'var(--text-secondary)' }}>Colder conditions forecast overnight. Review Shed 01 heating readiness.</div>
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ fontWeight: 750, fontSize: '0.88rem' }}>Alerts inbox</div>
                    <div style={{ padding: 10, borderRadius: 10, background: '#fff', borderLeft: '3px solid var(--warn)', fontSize: '0.74rem' }}>
                      <strong>Weather Pre-alert</strong>
                      <div style={{ color: 'var(--text-muted)' }}>Shed 01 · Preventive watch</div>
                    </div>
                    <div style={{ padding: 10, borderRadius: 10, background: '#fff', borderLeft: '3px solid var(--crit)', fontSize: '0.74rem' }}>
                      <strong>CO Safety Check</strong>
                      <div style={{ color: 'var(--text-muted)' }}>Independent of camera &amp; weather</div>
                    </div>
                  </>
                )}
              </div>
              <div className="lp-mini-tabs">
                {(['home', 'weather', 'alerts'] as const).map((t) => (
                  <button key={t} type="button" className={`lp-mini-tab ${miniTab === t ? 'active' : ''}`} onClick={() => setMiniTab(t)}>
                    {t === 'home' ? 'Home' : t === 'weather' ? 'Weather' : 'Alerts'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 9 — INTELLIGENT ALERTS */}
        <section className="lp-section js-reveal">
          <h2 className="lp-section-title">The right information at the right time.</h2>
          <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)', maxWidth: 680 }}>
            Distinct severity levels separate preventive weather watches from active indoor warnings and independent critical gas alarms.
          </p>
          <div className="lp-grid-4">
            <div className="alert-item alert-INFO" style={{ marginBottom: 0 }}>
              <div className="pill pill-info" style={{ marginBottom: 8 }}>Weather Pre-alert</div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>Upcoming colder weather may require preparation and sensor checks.</div>
            </div>
            <div className="alert-item alert-WARNING" style={{ marginBottom: 0 }}>
              <div className="pill pill-warn" style={{ marginBottom: 8 }}>Behaviour Alert</div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>Potentially abnormal clustering indicator detected in a monitored zone.</div>
            </div>
            <div className="alert-item alert-HIGH" style={{ marginBottom: 0 }}>
              <div className="pill pill-warn" style={{ marginBottom: 8 }}>Environmental Alert</div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>Indoor temperature moved outside the configured operating range.</div>
            </div>
            <div className="alert-item alert-CRITICAL" style={{ marginBottom: 0 }}>
              <div className="pill pill-crit" style={{ marginBottom: 8 }}>Critical CO Alert</div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>Independent gas-safety warning triggered regardless of camera or weather.</div>
            </div>
          </div>
        </section>

        {/* SECTION 10 — AWS ARCHITECTURE */}
        <section id="architecture" className="lp-section js-reveal">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
            <h2 className="lp-section-title">Connected intelligence, powered by AWS.</h2>
            <span className="pill pill-demo">moto local parity + SAM IaC</span>
          </div>
          <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)', maxWidth: 740 }}>
            Existing IoT Core, Lambda, DynamoDB, S3, SNS, Step Functions, and CloudWatch definitions are extended with scheduled EventBridge weather ingestion (`WeatherIngestFunction` &amp; `WeatherForecastsTable`).
          </p>
          <div className="lp-card" style={{ padding: '22px 16px', overflowX: 'auto' }}>
            <svg viewBox="0 0 980 230" width="100%" style={{ minWidth: 700, display: 'block' }} role="img" aria-label="PardaSutra AWS architecture with IoT Core and EventBridge Weather Ingestion">
              <defs>
                <marker id="arrowG" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                  <path d="M0,0 L8,4 L0,8 Z" fill="#165330" />
                </marker>
              </defs>
              <line x1="200" y1="74" x2="262" y2="74" stroke="#165330" strokeWidth="2" className="svg-flow-line" markerEnd="url(#arrowG)" />
              <line x1="200" y1="162" x2="262" y2="162" stroke="#165330" strokeWidth="2" className="svg-flow-line" markerEnd="url(#arrowG)" />
              <line x1="428" y1="74" x2="492" y2="112" stroke="#165330" strokeWidth="2" className="svg-flow-line" markerEnd="url(#arrowG)" />
              <line x1="428" y1="162" x2="492" y2="124" stroke="#165330" strokeWidth="2" className="svg-flow-line" markerEnd="url(#arrowG)" />
              <path d="M658,100 L722,52" stroke="#165330" strokeWidth="2" fill="none" className="svg-flow-line" markerEnd="url(#arrowG)" />
              <line x1="658" y1="118" x2="722" y2="118" stroke="#165330" strokeWidth="2" className="svg-flow-line" markerEnd="url(#arrowG)" />
              <path d="M658,136 L722,184" stroke="#165330" strokeWidth="2" fill="none" className="svg-flow-line" markerEnd="url(#arrowG)" />

              <rect x="16" y="34" width="184" height="78" rx="10" fill="#f2f1eb" stroke="#c8c5b8" strokeWidth="1.5" />
              <text x="108" y="64" textAnchor="middle" fontSize="12" fontWeight="700" fill="#165330">SHED EDGE</text>
              <text x="108" y="84" textAnchor="middle" fontSize="11" fill="#434d46">OpenCV + Gas Kernel</text>
              <text x="108" y="100" textAnchor="middle" fontSize="10" fill="#5a655d">SQLite offline outbox</text>

              <rect x="16" y="124" width="184" height="74" rx="10" fill="#edf4fb" stroke="#bfd4eb" strokeWidth="1.5" />
              <text x="108" y="152" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1d4f8a">WEATHER PROVIDER</text>
              <text x="108" y="172" textAnchor="middle" fontSize="11" fill="#434d46">Open-Meteo (CC-BY 4.0)</text>
              <text x="108" y="188" textAnchor="middle" fontSize="10" fill="#5a655d">Farm lat/lon coordinates</text>

              <rect x="266" y="38" width="162" height="70" rx="10" fill="#e6f0ea" stroke="#165330" strokeWidth="1.5" />
              <text x="347" y="68" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#165330">AWS IoT Core</text>
              <text x="347" y="86" textAnchor="middle" fontSize="10.5" fill="#434d46">TelemetryIoTRule</text>

              <rect x="266" y="128" width="162" height="70" rx="10" fill="#fdf5e6" stroke="#efd39b" strokeWidth="1.5" />
              <text x="347" y="158" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#9a4a07">EventBridge</text>
              <text x="347" y="176" textAnchor="middle" fontSize="10.5" fill="#434d46">Hourly weather schedule</text>

              <rect x="496" y="76" width="162" height="84" rx="10" fill="#ffffff" stroke="#165330" strokeWidth="1.5" />
              <text x="577" y="106" textAnchor="middle" fontSize="13" fontWeight="700" fill="#19201a">AWS Lambda</text>
              <text x="577" y="126" textAnchor="middle" fontSize="10.5" fill="#434d46">Alerts &amp; WeatherIngest</text>
              <text x="577" y="142" textAnchor="middle" fontSize="10" fill="#5a655d">CloudWatch Error Alarm</text>

              <rect x="726" y="24" width="234" height="54" rx="9" fill="#ffffff" stroke="#dfddd3" strokeWidth="1.5" />
              <text x="843" y="48" textAnchor="middle" fontSize="12" fontWeight="700" fill="#19201a">DynamoDB + S3</text>
              <text x="843" y="65" textAnchor="middle" fontSize="10" fill="#5a655d">Alerts, Weather TTL &amp; PNGs</text>

              <rect x="726" y="92" width="234" height="52" rx="9" fill="#fdf5e6" stroke="#efd39b" strokeWidth="1.5" />
              <text x="843" y="114" textAnchor="middle" fontSize="12" fontWeight="700" fill="#9a4a07">Amazon SNS</text>
              <text x="843" y="131" textAnchor="middle" fontSize="10" fill="#5a655d">Opt-in notification routing</text>

              <rect x="726" y="158" width="234" height="52" rx="9" fill="#fef2f1" stroke="#f5c2be" strokeWidth="1.5" />
              <text x="843" y="180" textAnchor="middle" fontSize="12" fontWeight="700" fill="#b42318">Step Functions</text>
              <text x="843" y="197" textAnchor="middle" fontSize="10" fill="#5a655d">.waitForTaskToken escalation</text>
            </svg>
          </div>
        </section>

        {/* SECTION 11 — WHO IT IS FOR */}
        <section className="lp-section js-reveal">
          <h2 className="lp-section-title">Designed for the people who keep poultry farms running.</h2>
          <div className="lp-grid-4" style={{ marginTop: 18 }}>
            {[
              { role: 'Poultry Farm Owners', desc: 'Understand farm conditions and receive important alerts.' },
              { role: 'Farm Managers', desc: 'Monitor sheds and respond to operational issues early.' },
              { role: 'Farm Supervisors', desc: 'Inspect affected zones and keep clear incident records.' },
              { role: 'Operations Teams', desc: 'Review environmental trends, behaviour indicators, and reports.' },
            ].map((item) => (
              <div key={item.role} className="lp-card">
                <Users size={18} color="var(--brand)" aria-hidden="true" />
                <h3 style={{ margin: '10px 0 5px', fontSize: '0.96rem' }}>{item.role}</h3>
                <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 12 — TRANSPARENCY & RESPONSIBLE MONITORING */}
        <section id="trust" className="lp-section js-reveal">
          <h2 className="lp-section-title">Built for clarity and responsible monitoring.</h2>
          <div className="lp-grid-3" style={{ marginTop: 16 }}>
            {[
              'Weather forecasts are predictions of outdoor conditions, not confirmed indoor shed temperatures.',
              'Potential clustering indicators support human inspection rather than replacing veterinary or farm expertise.',
              'Critical gas warnings operate strictly independently of computer vision and weather forecasting.',
              'Demonstration readings and simulated notifications are labelled explicitly everywhere in the product.',
              'Official government weather advisories (IMD) are shown only when verified credentials are connected.',
              'No native Android or iOS release is claimed — the mobile companion is an interactive web prototype.',
            ].map((line) => (
              <div key={line} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: '12px 14px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-surface)', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                <ShieldCheck size={16} color="var(--brand)" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                <span>{line}</span>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 13 — FINAL CTA */}
        <section className="lp-section" style={{ textAlign: 'center' }}>
          <h2 className="lp-section-title">Stay ahead of every change in your poultry farm.</h2>
          <p style={{ margin: '0 auto 22px', color: 'var(--text-secondary)', maxWidth: 580 }}>
            Bring behaviour monitoring, environmental intelligence, and weather-aware early warnings together with PardaSutra.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/dashboard" className="btn btn-primary" style={{ padding: '12px 22px', fontSize: '0.94rem' }}>
              Explore Dashboard <ArrowRight size={16} />
            </Link>
            <Link to="/mobile-preview" className="btn" style={{ padding: '12px 20px', fontSize: '0.94rem' }}>
              <Bell size={15} /> Preview Mobile Experience
            </Link>
          </div>
        </section>
      </main>

      {/* SECTION 14 — FOOTER */}
      <footer style={{ borderTop: '1px solid var(--border)', padding: '28px 0', background: 'var(--bg-surface)' }}>
        <div className="lp-container" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          <div>
            <strong style={{ color: 'var(--text-primary)' }}>PardaSutra</strong> — See what&apos;s happening. Anticipate what&apos;s coming. Protect what matters.
          </div>
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/monitoring">Behaviour</Link>
            <Link to="/environment">Environment</Link>
            <Link to="/weather">Weather Intelligence</Link>
            <Link to="/mobile-preview">Mobile Preview</Link>
            <Link to="/alerts">Alerts</Link>
            <Link to="/reports">Reports</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
