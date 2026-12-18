import { Link } from 'react-router-dom'
import { ArrowRight, BellRing, Camera, Cloud, Leaf, ShieldCheck, Thermometer, Wifi } from 'lucide-react'

export function LandingPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-canvas)' }}>
      <header className="lp-nav">
        <div className="lp-nav-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="brand-icon"><Leaf size={18} /></div>
            <span style={{ fontWeight: 700, fontSize: '1.08rem', letterSpacing: '-0.02em' }}>PardaSutra</span>
          </div>
          <nav style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            <a href="#problem">Problem</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#architecture">AWS Architecture</a>
            <Link to="/dashboard" className="btn btn-primary btn-sm">Explore Dashboard</Link>
          </nav>
        </div>
      </header>

      <main className="lp-container">
        <section className="lp-hero">
          <div>
            <span className="pill pill-ok">WeMakeDevs × AWS Winter Hacks 2026</span>
            <h1 className="lp-h1">Smarter Poultry Monitoring. Safer Flocks.</h1>
            <p className="lp-lead">
              PardaSutra brings together intelligent chick behaviour monitoring and environmental sensing to help poultry farmers identify potential risks earlier — while keeping critical gas safety strictly independent of the camera.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link to="/dashboard" className="btn btn-primary" style={{ padding: '11px 18px', fontSize: '0.92rem' }}>
                Explore Dashboard <ArrowRight size={16} />
              </Link>
              <a href="#how-it-works" className="btn" style={{ padding: '11px 18px', fontSize: '0.92rem' }}>
                How It Works
              </a>
            </div>
            <p style={{ marginTop: 14, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Transparent demo environment: uses deterministic demo farm telemetry &amp; optional real overhead photo uploads.
            </p>
          </div>

          <div className="lp-card" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>Shed 01 — Live Safety Snapshot</span>
              <span className="pill pill-info">DEMO DATA</span>
            </div>
            <div className="grid-2" style={{ gap: 10, marginBottom: 12 }}>
              <div style={{ background: 'var(--ok-soft)', border: '1px solid var(--ok-border)', borderRadius: 8, padding: 12 }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--ok)', fontWeight: 600 }}>ZONE A · NORMAL</div>
                <div className="mono" style={{ fontSize: '1.15rem', fontWeight: 700, marginTop: 4 }}>30.8°C</div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Uniform spread</div>
              </div>
              <div style={{ background: 'var(--warn-soft)', border: '1px solid var(--warn-border)', borderRadius: 8, padding: 12 }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--warn)', fontWeight: 600 }}>ZONE B · INSPECT</div>
                <div className="mono" style={{ fontSize: '1.15rem', fontWeight: 700, marginTop: 4 }}>25.8°C</div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Clustering observed</div>
              </div>
            </div>
            <div style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: 8, padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>INDEPENDENT CO SENSOR</div>
                <div className="mono" style={{ fontSize: '1.05rem', fontWeight: 700 }}>4 ppm <span style={{ fontWeight: 400, fontSize: '0.78rem', color: 'var(--ok)' }}>(&lt;10 target)</span></div>
              </div>
              <ShieldCheck size={20} color="var(--brand)" />
            </div>
          </div>
        </section>

        <section id="problem" className="lp-section">
          <h2 style={{ margin: '0 0 8px', fontSize: '1.6rem', letterSpacing: '-0.02em' }}>Why winter brooding demands more than one thermometer</h2>
          <p style={{ margin: '0 0 24px', color: 'var(--text-secondary)', maxWidth: 680 }}>
            During cold nights, sealed curtains (<em>parda</em>) and combustion brooders create uneven microclimates that manual walk-throughs can miss.
          </p>
          <div className="lp-grid-4">
            {[
              { title: 'Abnormal clustering', body: 'Localized crowding or piling may restrict movement and reduce comfort when chicks gather tightly.' },
              { title: 'Uneven temperatures', body: 'A single roof thermometer misses corner curtain drafts happening at floor level.' },
              { title: 'Environmental risks', body: 'Poor minimum ventilation allows CO, NH₃, and CO₂ to accumulate rapidly near young chicks.' },
              { title: 'Delayed detection', body: 'Overnight intervals between manual shed checks leave problems unnoticed too long.' },
            ].map((item) => (
              <div key={item.title} className="lp-card">
                <h3 style={{ margin: '0 0 6px', fontSize: '1rem' }}>{item.title}</h3>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="lp-section">
          <h2 style={{ margin: '0 0 24px', fontSize: '1.6rem', letterSpacing: '-0.02em' }}>How PardaSutra works</h2>
          <div className="lp-grid-4">
            {[
              { step: '01 · Observe', icon: Camera, desc: 'Overhead camera tracks 4-zone occupancy density and optical-flow movement trends.' },
              { step: '02 · Measure', icon: Thermometer, desc: 'Zone sensors record temperature, humidity, CO, NH₃, and CO₂ continuously.' },
              { step: '03 · Analyze', icon: ShieldCheck, desc: 'AST-isolated gas safety runs independently while behaviour correlates with zone temperature.' },
              { step: '04 · Alert', icon: BellRing, desc: 'Actionable zone-specific warnings route through AWS SNS and Step Functions escalation.' },
            ].map(({ step, icon: Icon, desc }) => (
              <div key={step} className="lp-card">
                <div style={{ color: 'var(--brand)', marginBottom: 10 }}><Icon size={20} /></div>
                <div className="mono" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--brand)' }}>{step}</div>
                <p style={{ margin: '8px 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="architecture" className="lp-section">
          <h2 style={{ margin: '0 0 10px', fontSize: '1.6rem', letterSpacing: '-0.02em' }}>AWS-powered cloud architecture</h2>
          <p style={{ margin: '0 0 22px', color: 'var(--text-secondary)', maxWidth: 680 }}>
            Edge processing runs locally for offline resilience, while compact telemetry, evidence snapshots, deduplicated alerts, and escalation workflows execute on AWS serverless infrastructure.
          </p>
          <div className="lp-grid-3">
            <div className="lp-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 8 }}><Wifi size={18} color="var(--brand)" /> Edge &amp; IoT Ingest</div>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>OpenCV edge engine + persistent SQLite offline spool syncing to AWS IoT Core MQTT rules and API Gateway.</p>
            </div>
            <div className="lp-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 8 }}><Cloud size={18} color="var(--brand)" /> Serverless Processing</div>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>AWS Lambda validates telemetry independently, persists idempotent records in DynamoDB, and stores evidence PNGs in S3.</p>
            </div>
            <div className="lp-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 8 }}><BellRing size={18} color="var(--brand)" /> Reliable Escalation</div>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Amazon SNS dispatches alerts while Step Functions (.waitForTaskToken) escalates unacknowledged warnings to the farm owner.</p>
            </div>
          </div>
        </section>

        <section className="lp-section" style={{ textAlign: 'center' }}>
          <h2 style={{ margin: '0 0 10px', fontSize: '1.7rem' }}>Explore the live demonstration workspace</h2>
          <p style={{ margin: '0 0 22px', color: 'var(--text-secondary)' }}>
            Inspect all 4 zones, test the OpenCV heatmap analyzer, trigger independent CO safety warnings, and review AWS escalation workflows.
          </p>
          <Link to="/dashboard" className="btn btn-primary" style={{ padding: '12px 22px', fontSize: '0.95rem' }}>
            Open PardaSutra Dashboard <ArrowRight size={16} />
          </Link>
        </section>
      </main>

      <footer style={{ borderTop: '1px solid var(--border)', padding: '24px 0', background: 'var(--bg-surface)' }}>
        <div className="lp-container" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          <span><strong>PardaSutra</strong> — Smart Poultry Behaviour &amp; Environmental Safety Platform</span>
          <div style={{ display: 'flex', gap: 16 }}>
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
