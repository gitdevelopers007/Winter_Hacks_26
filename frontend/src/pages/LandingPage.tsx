import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowRight,
  BellRing,
  Camera,
  Leaf,
  Menu,
  ShieldCheck,
  Thermometer,
  X,
} from 'lucide-react'

const SNAPSHOT_ZONES = {
  A: {
    label: 'Zone A',
    status: 'Normal',
    pill: 'pill-ok',
    temp: '30.8°C',
    rh: '58% RH',
    note: 'Uniform spread · healthy optical movement across feeder ring.',
    bg: 'var(--ok-soft)',
    border: 'var(--ok-border)',
  },
  B: {
    label: 'Zone B',
    status: 'Inspect',
    pill: 'pill-warn',
    temp: '25.8°C',
    rh: '64% RH',
    note: 'Persistent static clustering observed — inspect curtain seal & heater.',
    bg: 'var(--warn-soft)',
    border: 'var(--warn-border)',
  },
} as const

export function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeZone, setActiveZone] = useState<'A' | 'B'>('B')
  const detail = SNAPSHOT_ZONES[activeZone]

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-canvas)' }}>
      <header className="lp-nav">
        <div className="lp-nav-inner">
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="brand-icon"><Leaf size={18} /></div>
            <span style={{ fontWeight: 750, fontSize: '1.08rem', letterSpacing: '-0.02em' }}>PardaSutra</span>
          </Link>

          <nav className="lp-links" aria-label="Landing navigation">
            <a href="#problem">Problem</a>
            <a href="#how-it-works">How it works</a>
            <a href="#architecture">AWS architecture</a>
            <Link to="/dashboard" className="btn btn-primary btn-sm">Explore dashboard</Link>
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
            <a href="#problem" onClick={() => setMenuOpen(false)}>Problem</a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
            <a href="#architecture" onClick={() => setMenuOpen(false)}>AWS architecture</a>
            <Link to="/dashboard" className="btn btn-primary" style={{ marginTop: 6 }} onClick={() => setMenuOpen(false)}>
              Explore dashboard <ArrowRight size={15} />
            </Link>
          </nav>
        )}
      </header>

      <main className="lp-container">
        <section className="lp-hero">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
          >
            <span className="pill pill-demo">WeMakeDevs × AWS Winter Hacks 2026</span>
            <h1 className="lp-h1">Smarter poultry monitoring. Safer flocks.</h1>
            <p className="lp-lead">
              PardaSutra combines 4-zone chick behaviour monitoring with independent environmental sensing so farmers catch cold drafts and heater gas hazards early — even when a camera is blocked.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link to="/dashboard" className="btn btn-primary" style={{ padding: '11px 18px', fontSize: '0.92rem' }}>
                Explore dashboard <ArrowRight size={16} />
              </Link>
              <a href="#architecture" className="btn" style={{ padding: '11px 18px', fontSize: '0.92rem' }}>
                View architecture
              </a>
            </div>
            <p style={{ marginTop: 14, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Transparent demo environment using deterministic farm telemetry and optional real overhead photo uploads.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.23, 1, 0.32, 1] }}
            className="lp-card"
            style={{ padding: 22 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 8 }}>
              <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>Shed 01 Safety Snapshot</span>
              <span className="pill pill-demo">DEMO DATA</span>
            </div>

            <div className="grid-2" style={{ gap: 10, marginBottom: 12 }}>
              {(['A', 'B'] as const).map((z) => {
                const item = SNAPSHOT_ZONES[z]
                const selected = activeZone === z
                return (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setActiveZone(z)}
                    style={{
                      textAlign: 'left',
                      cursor: 'pointer',
                      background: item.bg,
                      border: selected ? '2px solid var(--brand)' : `1px solid ${item.border}`,
                      borderRadius: 10,
                      padding: 13,
                      transition: 'transform 140ms var(--ease-out), border-color 140ms var(--ease-out)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)' }}>{item.label}</span>
                      <span className={`pill ${item.pill}`} style={{ padding: '1px 7px' }}>{item.status}</span>
                    </div>
                    <div className="tnum" style={{ fontSize: '1.35rem', fontWeight: 750, marginTop: 6, color: 'var(--text-primary)' }}>
                      {item.temp}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>{item.rh}</div>
                  </button>
                )
              })}
            </div>

            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', background: 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: 8, padding: '9px 12px', marginBottom: 12 }}>
              <strong style={{ color: 'var(--text-primary)' }}>{detail.label}:</strong> {detail.note}
            </div>

            <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 10, padding: '11px 13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  <span className="live-dot" aria-hidden="true" />
                  Independent CO gas sensor
                </div>
                <div className="tnum" style={{ fontSize: '1.12rem', fontWeight: 750, marginTop: 2 }}>
                  2.2 ppm <span style={{ fontWeight: 500, fontSize: '0.78rem', color: 'var(--ok)' }}>within safe demo target</span>
                </div>
              </div>
              <ShieldCheck size={20} color="var(--brand)" aria-hidden="true" />
            </div>
          </motion.div>
        </section>

        <section id="problem" className="lp-section">
          <h2 className="lp-section-title">Why winter brooding demands more than one thermometer</h2>
          <p style={{ margin: '0 0 24px', color: 'var(--text-secondary)', maxWidth: 680 }}>
            During cold nights, sealed curtains (<em>parda</em>) and combustion brooders create uneven microclimates that manual walk-throughs can miss.
          </p>
          <div className="lp-grid-4">
            {[
              { title: 'Abnormal clustering', body: 'Localized crowding or piling may restrict movement and reduce comfort when chicks gather tightly.' },
              { title: 'Uneven temperatures', body: 'A single roof thermometer misses corner curtain drafts happening at floor level.' },
              { title: 'Gas accumulation', body: 'Poor minimum ventilation allows CO, NH₃, and CO₂ to rise rapidly near young chicks.' },
              { title: 'Delayed checks', body: 'Overnight gaps between manual shed inspections leave emerging issues unnoticed too long.' },
            ].map((item) => (
              <div key={item.title} className="lp-card">
                <h3 style={{ margin: '0 0 6px', fontSize: '0.98rem', fontWeight: 700 }}>{item.title}</h3>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="lp-section">
          <h2 className="lp-section-title">How PardaSutra works</h2>
          <p style={{ margin: '0 0 24px', color: 'var(--text-secondary)', maxWidth: 640 }}>
            Four coordinated steps turn shed observations into explainable, human-in-the-loop warnings.
          </p>
          <div className="lp-grid-4">
            {[
              { step: '01 · Observe', icon: Camera, desc: 'Overhead camera tracks 4-zone occupancy density and optical-flow movement trends.' },
              { step: '02 · Measure', icon: Thermometer, desc: 'Zone sensors record temperature, humidity, CO, NH₃, and CO₂ continuously.' },
              { step: '03 · Analyze', icon: ShieldCheck, desc: 'AST-isolated gas safety runs independently while behaviour correlates with zone temperature.' },
              { step: '04 · Alert', icon: BellRing, desc: 'Actionable zone warnings route through AWS SNS and Step Functions escalation.' },
            ].map(({ step, icon: Icon, desc }) => (
              <div key={step} className="lp-card">
                <div style={{ color: 'var(--brand)', marginBottom: 10 }}><Icon size={20} aria-hidden="true" /></div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--brand)' }}>{step}</div>
                <p style={{ margin: '8px 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="architecture" className="lp-section">
          <h2 className="lp-section-title">AWS-powered edge-to-cloud architecture</h2>
          <p style={{ margin: '0 0 22px', color: 'var(--text-secondary)', maxWidth: 700 }}>
            Video analysis and gas safety checks stay resilient at the edge with durable SQLite buffering, while compact telemetry, evidence snapshots, and escalation workflows run on AWS serverless infrastructure.
          </p>

          <div className="lp-card" style={{ padding: '24px 18px', overflowX: 'auto' }}>
            <svg viewBox="0 0 980 210" width="100%" style={{ minWidth: 700, display: 'block' }} role="img" aria-label="PardaSutra edge to AWS serverless architecture diagram">
              <defs>
                <marker id="arrowGreen" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                  <path d="M0,0 L8,4 L0,8 Z" fill="#165330" />
                </marker>
              </defs>

              {/* Connecting animated lines */}
              <line x1="200" y1="105" x2="262" y2="105" stroke="#165330" strokeWidth="2" className="svg-flow-line" markerEnd="url(#arrowGreen)" />
              <line x1="428" y1="105" x2="492" y2="105" stroke="#165330" strokeWidth="2" className="svg-flow-line" markerEnd="url(#arrowGreen)" />
              <path d="M658,82 L722,52" stroke="#165330" strokeWidth="2" fill="none" className="svg-flow-line" markerEnd="url(#arrowGreen)" />
              <line x1="658" y1="105" x2="722" y2="105" stroke="#165330" strokeWidth="2" className="svg-flow-line" markerEnd="url(#arrowGreen)" />
              <path d="M658,128 L722,158" stroke="#165330" strokeWidth="2" fill="none" className="svg-flow-line" markerEnd="url(#arrowGreen)" />

              {/* Edge Node */}
              <rect x="16" y="42" width="184" height="126" rx="10" fill="#f2f1eb" stroke="#c8c5b8" strokeWidth="1.5" />
              <text x="108" y="70" textAnchor="middle" fontSize="12" fontWeight="700" fill="#165330">SHED EDGE</text>
              <text x="108" y="94" textAnchor="middle" fontSize="13" fontWeight="700" fill="#19201a">OpenCV + Gas Kernel</text>
              <text x="108" y="114" textAnchor="middle" fontSize="11" fill="#434d46">AST-isolated safety rules</text>
              <text x="108" y="134" textAnchor="middle" fontSize="11" fill="#434d46">SQLite offline outbox</text>
              <text x="108" y="152" textAnchor="middle" fontSize="10" fill="#5a655d">15-min dedup bucket</text>

              {/* IoT Core */}
              <rect x="266" y="64" width="162" height="82" rx="10" fill="#e6f0ea" stroke="#165330" strokeWidth="1.5" />
              <text x="347" y="94" textAnchor="middle" fontSize="13" fontWeight="700" fill="#165330">AWS IoT Core</text>
              <text x="347" y="114" textAnchor="middle" fontSize="11" fill="#434d46">TelemetryIoTRule</text>
              <text x="347" y="131" textAnchor="middle" fontSize="10" fill="#5a655d">MQTT / API Gateway</text>

              {/* Lambda */}
              <rect x="496" y="64" width="162" height="82" rx="10" fill="#ffffff" stroke="#165330" strokeWidth="1.5" />
              <text x="577" y="94" textAnchor="middle" fontSize="13" fontWeight="700" fill="#19201a">AWS Lambda</text>
              <text x="577" y="114" textAnchor="middle" fontSize="11" fill="#434d46">Validate &amp; deduplicate</text>
              <text x="577" y="131" textAnchor="middle" fontSize="10" fill="#5a655d">CloudWatch Error Alarm</text>

              {/* Storage & Escalation */}
              <rect x="726" y="20" width="234" height="48" rx="9" fill="#ffffff" stroke="#dfddd3" strokeWidth="1.5" />
              <text x="843" y="42" textAnchor="middle" fontSize="12" fontWeight="700" fill="#19201a">Amazon DynamoDB + S3</text>
              <text x="843" y="58" textAnchor="middle" fontSize="10.5" fill="#5a655d">Alerts ledger &amp; compressed PNGs</text>

              <rect x="726" y="81" width="234" height="48" rx="9" fill="#fdf5e6" stroke="#efd39b" strokeWidth="1.5" />
              <text x="843" y="103" textAnchor="middle" fontSize="12" fontWeight="700" fill="#9a4a07">Amazon SNS</text>
              <text x="843" y="119" textAnchor="middle" fontSize="10.5" fill="#5a655d">Supervisor &amp; alert fan-out</text>

              <rect x="726" y="142" width="234" height="48" rx="9" fill="#fef2f1" stroke="#f5c2be" strokeWidth="1.5" />
              <text x="843" y="164" textAnchor="middle" fontSize="12" fontWeight="700" fill="#b42318">AWS Step Functions</text>
              <text x="843" y="180" textAnchor="middle" fontSize="10.5" fill="#5a655d">.waitForTaskToken owner escalation</text>
            </svg>
          </div>
          <p style={{ marginTop: 10, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Local demo runs real <code className="mono">boto3</code> calls through <strong>moto</strong>; SAM IaC (<code className="mono">infra/template.yaml</code>) is ready for <code className="mono">ap-south-1</code> deployment.
          </p>
        </section>

        <section className="lp-section" style={{ textAlign: 'center' }}>
          <h2 className="lp-section-title">Explore the demonstration workspace</h2>
          <p style={{ margin: '0 auto 22px', color: 'var(--text-secondary)', maxWidth: 560 }}>
            Inspect all 4 zones, test the OpenCV heatmap analyzer, trigger independent CO safety warnings, and review AWS escalation workflows.
          </p>
          <Link to="/dashboard" className="btn btn-primary" style={{ padding: '12px 22px', fontSize: '0.95rem' }}>
            Open dashboard <ArrowRight size={16} />
          </Link>
        </section>
      </main>

      <footer style={{ borderTop: '1px solid var(--border)', padding: '24px 0', background: 'var(--bg-surface)' }}>
        <div className="lp-container" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          <span><strong>PardaSutra</strong> — Smart Poultry Behaviour &amp; Environmental Safety</span>
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/monitoring">Live Monitoring</Link>
            <Link to="/alerts">Alerts</Link>
            <Link to="/reports">Reports</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
