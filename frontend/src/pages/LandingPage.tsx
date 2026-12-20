import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useSpring } from 'motion/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  ArrowRight,
  BellRing,
  Camera,
  Leaf,
  Menu,
  ShieldAlert,
  ShieldCheck,
  Thermometer,
  X,
} from 'lucide-react'
import { BroodingShed3D, type ShedScenario } from '../components/BroodingShed3D'

gsap.registerPlugin(ScrollTrigger)

const PIPELINE_STEPS = [
  {
    num: '01 · OBSERVE',
    title: '4-zone overhead behaviour tracking',
    body: 'OpenCV monitors spatial chick occupancy and Farnebäck optical-flow movement so high-energy feeding rushes do not trigger false piling alarms.',
    metric: '12.6% Zone B',
    sub: 'Flow 0.5 · static cluster',
    icon: Camera,
    accent: 'var(--brand)',
  },
  {
    num: '02 · MEASURE',
    title: 'Continuous microclimate & gas telemetry',
    body: 'Zone temperature and humidity probes sit alongside floor-level CO, NH₃, and CO₂ monitoring grounded in Aviagen and Cobb brooding targets.',
    metric: '25.8°C vs 30.8°C',
    sub: '5.0°C curtain draft delta',
    icon: Thermometer,
    accent: 'var(--warn)',
  },
  {
    num: '03 · ANALYZE',
    title: 'AST-isolated independent gas safety',
    body: 'The carbon monoxide safety kernel imports zero computer-vision modules. Even if the camera is completely occluded, critical CO alarms fire independently.',
    metric: '0 cv2 imports',
    sub: '250 Hypothesis invariants',
    icon: ShieldAlert,
    accent: 'var(--crit)',
  },
  {
    num: '04 · ALERT',
    title: 'Offline-safe spooling & AWS escalation',
    body: 'A durable SQLite outbox buffers events during farm network drops, then replays idempotently to DynamoDB, S3, SNS, and Step Functions escalation.',
    metric: '15-min dedup',
    sub: 'Supervisor → Owner',
    icon: BellRing,
    accent: 'var(--info)',
  },
]

export function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scenario, setScenario] = useState<ShedScenario>('cold_draft')
  const pageRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 32, restDelta: 0.001 })

  useEffect(() => {
    const root = pageRef.current
    if (!root) return

    const mm = gsap.matchMedia()
    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Scroll-triggered storytelling rows (never trap content at opacity 0 on jump links)
        gsap.utils.toArray<HTMLElement>('.js-story-row').forEach((row) => {
          gsap.fromTo(
            row,
            { opacity: 0.3, y: 20 },
            {
              opacity: 1,
              y: 0,
              duration: 0.55,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: row,
                start: 'top 92%',
                once: true,
              },
            },
          )
        })

        // Scroll-scrubbed phrase highlighting (inspired by gsap.com)
        const words = gsap.utils.toArray<HTMLElement>('.js-scrub-word')
        ScrollTrigger.create({
          trigger: '.js-scrub-block',
          start: 'top 85%',
          end: 'bottom 45%',
          scrub: true,
          onUpdate: (self) => {
            const litCount = Math.ceil(self.progress * words.length)
            words.forEach((w, idx) => {
              const cls = w.dataset.tone || 'is-lit'
              if (idx < litCount) {
                w.classList.add(cls)
              } else {
                w.classList.remove(cls)
              }
            })
          },
        })

        // AWS architecture stage reveal
        gsap.fromTo(
          '.js-arch-stage',
          { opacity: 0.35, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.6,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: '.js-arch-stage',
              start: 'top 92%',
              once: true,
            },
          },
        )
      })
    }, root)

    return () => {
      mm.revert()
      ctx.revert()
    }
  }, [])

  return (
    <div ref={pageRef} style={{ minHeight: '100vh', background: 'var(--bg-canvas)' }}>
      {/* Top scroll progress rail (inspired by lusion.co) */}
      <motion.div className="scroll-rail" style={{ scaleX }} aria-hidden="true" />

      <header className="lp-nav">
        <div className="lp-nav-inner">
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="brand-icon"><Leaf size={18} /></div>
            <span style={{ fontWeight: 750, fontSize: '1.08rem', letterSpacing: '-0.02em' }}>PardaSutra</span>
          </Link>

          <nav className="lp-links" aria-label="Landing navigation">
            <a href="#showcase">3D shed</a>
            <a href="#pipeline">How it works</a>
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
            <a href="#showcase" onClick={() => setMenuOpen(false)}>3D shed</a>
            <a href="#pipeline" onClick={() => setMenuOpen(false)}>How it works</a>
            <a href="#architecture" onClick={() => setMenuOpen(false)}>AWS architecture</a>
            <Link to="/dashboard" className="btn btn-primary" style={{ marginTop: 6 }} onClick={() => setMenuOpen(false)}>
              Explore dashboard <ArrowRight size={15} />
            </Link>
          </nav>
        )}
      </header>

      <main className="lp-container">
        {/* PHASE 3: CINEMATIC MOTION-POSTER HERO */}
        <section id="showcase" className="mp-hero">
          <div className="mp-hero-top">
            <div>
              <motion.div
                className="mp-kicker"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
              >
                {'{ WeMakeDevs × AWS Winter Hacks 2026 · Real-Time 3D Digital Twin }'}
              </motion.div>
              <h1 className="mp-h1">
                <span className="mp-line-mask">
                  <motion.span
                    style={{ display: 'block' }}
                    initial={{ y: '105%' }}
                    animate={{ y: '0%' }}
                    transition={{ duration: 0.65, ease: [0.23, 1, 0.32, 1] }}
                  >
                    See every draft.
                  </motion.span>
                </span>
                <span className="mp-line-mask">
                  <motion.span
                    style={{ display: 'block', color: 'var(--brand)' }}
                    initial={{ y: '105%' }}
                    animate={{ y: '0%' }}
                    transition={{ duration: 0.72, delay: 0.08, ease: [0.23, 1, 0.32, 1] }}
                  >
                    Catch every gas leak.
                  </motion.span>
                </span>
              </h1>
            </div>

            <motion.div
              className="mp-hero-aside"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: [0.23, 1, 0.32, 1] }}
            >
              <p className="mp-lead">
                Drag to orbit our live winter brooding shed. Switch between <strong>Normal</strong>, <strong>Cold draft</strong>, and <strong>CO leak</strong> to watch 36 chicks huddle while the independent gas beacon stays active even when the camera is blinded.
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Link to="/dashboard" className="btn btn-primary" style={{ padding: '10px 18px', fontSize: '0.9rem' }}>
                  Explore dashboard <ArrowRight size={15} />
                </Link>
                <a href="#pipeline" className="btn" style={{ padding: '10px 16px', fontSize: '0.9rem' }}>
                  How it works
                </a>
              </div>
            </motion.div>
          </div>

          {/* Real-time Interactive Three.js 3D Brooding Shed Stage */}
          <motion.div
            initial={{ opacity: 0, scale: 0.985, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.12, ease: [0.23, 1, 0.32, 1] }}
          >
            <BroodingShed3D scenario={scenario} onScenarioChange={setScenario} />
          </motion.div>

          <div className="mp-divider">
            <span>+</span>
            <span>DRAG TO ORBIT · REAL-TIME WEBGL (NOT A PRERECORDED VIDEO)</span>
            <span>+</span>
          </div>
        </section>

        {/* Scroll-scrubbed statement (inspired by gsap.com) */}
        <section className="lp-section js-scrub-block">
          <p className="scrub-statement">
            <span className="scrub-word js-scrub-word" data-tone="is-lit">During North Indian winter nights, </span>
            <span className="scrub-word js-scrub-word" data-tone="is-warn">sealed parda curtains trap icy drafts </span>
            <span className="scrub-word js-scrub-word" data-tone="is-lit">that drive young chicks into tight corner huddles — while faulty heaters leak </span>
            <span className="scrub-word js-scrub-word" data-tone="is-crit">odorless carbon monoxide </span>
            <span className="scrub-word js-scrub-word" data-tone="is-accent">that no camera can safely replace a dedicated gas sensor to detect.</span>
          </p>
        </section>

        {/* Alternating scroll-driven storytelling rows */}
        <section id="pipeline" className="lp-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
            <h2 className="lp-section-title">How PardaSutra protects the flock</h2>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              {'{ 4-STEP SAFETY PIPELINE }'}
            </span>
          </div>

          <div>
            {PIPELINE_STEPS.map(({ num, title, body, metric, sub, icon: Icon, accent }) => (
              <div key={num} className="story-row js-story-row">
                <div>
                  <div className="story-num" style={{ color: accent }}>{num}</div>
                  <h3 style={{ margin: '0 0 8px', fontSize: '1.28rem', letterSpacing: '-0.02em', fontWeight: 700 }}>{title}</h3>
                  <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-secondary)', maxWidth: 520 }}>{body}</p>
                </div>
                <div className="story-visual">
                  <div>
                    <div className="tnum" style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.025em' }}>
                      {metric}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>{sub}</div>
                  </div>
                  <div
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 12,
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border)',
                      display: 'grid',
                      placeItems: 'center',
                      color: accent,
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={22} aria-hidden="true" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* AWS Architecture Diagram */}
        <section id="architecture" className="lp-section js-arch-stage">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
            <h2 className="lp-section-title">AWS edge-to-cloud architecture</h2>
            <span className="pill pill-demo">moto local parity + SAM IaC</span>
          </div>
          <p style={{ margin: '0 0 22px', color: 'var(--text-secondary)', maxWidth: 700 }}>
            Edge processing stays resilient during power and 4G drops, while compact telemetry, compressed evidence PNGs, deduplicated alerts, and escalation workflows execute on AWS serverless infrastructure.
          </p>

          <div className="lp-card" style={{ padding: '24px 18px', overflowX: 'auto' }}>
            <svg viewBox="0 0 980 210" width="100%" style={{ minWidth: 700, display: 'block' }} role="img" aria-label="PardaSutra edge to AWS serverless architecture diagram">
              <defs>
                <marker id="arrowGreen" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                  <path d="M0,0 L8,4 L0,8 Z" fill="#165330" />
                </marker>
              </defs>
              <line x1="200" y1="105" x2="262" y2="105" stroke="#165330" strokeWidth="2" className="svg-flow-line" markerEnd="url(#arrowGreen)" />
              <line x1="428" y1="105" x2="492" y2="105" stroke="#165330" strokeWidth="2" className="svg-flow-line" markerEnd="url(#arrowGreen)" />
              <path d="M658,82 L722,52" stroke="#165330" strokeWidth="2" fill="none" className="svg-flow-line" markerEnd="url(#arrowGreen)" />
              <line x1="658" y1="105" x2="722" y2="105" stroke="#165330" strokeWidth="2" className="svg-flow-line" markerEnd="url(#arrowGreen)" />
              <path d="M658,128 L722,158" stroke="#165330" strokeWidth="2" fill="none" className="svg-flow-line" markerEnd="url(#arrowGreen)" />

              <rect x="16" y="42" width="184" height="126" rx="10" fill="#f2f1eb" stroke="#c8c5b8" strokeWidth="1.5" />
              <text x="108" y="70" textAnchor="middle" fontSize="12" fontWeight="700" fill="#165330">SHED EDGE</text>
              <text x="108" y="94" textAnchor="middle" fontSize="13" fontWeight="700" fill="#19201a">OpenCV + Gas Kernel</text>
              <text x="108" y="114" textAnchor="middle" fontSize="11" fill="#434d46">AST-isolated safety rules</text>
              <text x="108" y="134" textAnchor="middle" fontSize="11" fill="#434d46">SQLite offline outbox</text>
              <text x="108" y="152" textAnchor="middle" fontSize="10" fill="#5a655d">15-min dedup bucket</text>

              <rect x="266" y="64" width="162" height="82" rx="10" fill="#e6f0ea" stroke="#165330" strokeWidth="1.5" />
              <text x="347" y="94" textAnchor="middle" fontSize="13" fontWeight="700" fill="#165330">AWS IoT Core</text>
              <text x="347" y="114" textAnchor="middle" fontSize="11" fill="#434d46">TelemetryIoTRule</text>
              <text x="347" y="131" textAnchor="middle" fontSize="10" fill="#5a655d">MQTT / API Gateway</text>

              <rect x="496" y="64" width="162" height="82" rx="10" fill="#ffffff" stroke="#165330" strokeWidth="1.5" />
              <text x="577" y="94" textAnchor="middle" fontSize="13" fontWeight="700" fill="#19201a">AWS Lambda</text>
              <text x="577" y="114" textAnchor="middle" fontSize="11" fill="#434d46">Validate &amp; deduplicate</text>
              <text x="577" y="131" textAnchor="middle" fontSize="10" fill="#5a655d">CloudWatch Error Alarm</text>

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
        </section>

        {/* Your Poultry Farm. In Your Pocket. */}
        <section className="lp-section">
          <div className="grid-2" style={{ alignItems: 'center', marginBottom: 0 }}>
            <div>
              <span className="pill pill-demo" style={{ marginBottom: 10 }}>Mobile Companion Experience</span>
              <h2 className="lp-section-title">Your poultry farm. In your pocket.</h2>
              <p style={{ margin: '0 0 18px', color: 'var(--text-secondary)', maxWidth: 480 }}>
                Monitor your sheds, receive important alerts, and prepare for changing weather conditions through the interactive PardaSutra mobile experience.
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Link to="/mobile-preview" className="btn btn-primary">
                  Explore Mobile Experience <ArrowRight size={15} />
                </Link>
                <Link to="/weather" className="btn">
                  Weather Intelligence
                </Link>
              </div>
            </div>
            <div className="lp-card" style={{ display: 'flex', gap: 14, justifyContent: 'space-around', alignItems: 'center', padding: 20, flexWrap: 'wrap' }}>
              <div style={{ padding: 14, borderRadius: 16, border: '4px solid #18201b', background: '#fff', width: 170, fontSize: '0.76rem' }}>
                <div style={{ fontWeight: 700, color: 'var(--warn)' }}>Weather Pre-alert</div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: 4 }}>7.2°C min</div>
                <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>Overnight watch · Shed 01</div>
              </div>
              <div style={{ padding: 14, borderRadius: 16, border: '4px solid #18201b', background: '#fff', width: 170, fontSize: '0.76rem' }}>
                <div style={{ fontWeight: 700, color: 'var(--brand)' }}>Live Shed Status</div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: 4 }}>Zone B · 25.8°C</div>
                <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>CO 2.2 ppm (independent)</div>
              </div>
            </div>
          </div>
        </section>

        <section className="lp-section" style={{ textAlign: 'center' }}>
          <ShieldCheck size={28} color="var(--brand)" style={{ marginBottom: 8 }} aria-hidden="true" />
          <h2 className="lp-section-title">Open the live operations console</h2>
          <p style={{ margin: '0 auto 22px', color: 'var(--text-secondary)', maxWidth: 560 }}>
            Explore all 9 monitoring views, upload real overhead shed photos to the OpenCV analyzer, test Step Functions escalation, and export CSV reports.
          </p>
          <Link to="/dashboard" className="btn btn-primary" style={{ padding: '12px 24px', fontSize: '0.96rem' }}>
            Launch PardaSutra dashboard <ArrowRight size={16} />
          </Link>
        </section>
      </main>

      <footer style={{ borderTop: '1px solid var(--border)', padding: '24px 0', background: 'var(--bg-surface)' }}>
        <div className="lp-container" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          <span><strong>PardaSutra</strong> — Real-Time 3D Brooding &amp; Independent Gas Safety</span>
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
