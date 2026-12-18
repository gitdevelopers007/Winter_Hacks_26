# PardaSutra — UI/UX Reference Research & Design System (`docs/UI_UX_RESEARCH.md`)

## 1. Real Design References Analyzed
| Reference | Source Inspected | Key UI/UX Lessons Adopted for PardaSutra |
|---|---|---|
| **John Deere Operations Center** (`deere.com`, `deere.co.in`) | Web research on layout/theme/typography | High-key **light theme** (`#FFFFFF` cards on warm/light gray canvas) for outdoor/barn glare legibility, deep **agricultural green** strictly for brand identity & primary CTAs, modular cards, tabular numerals. |
| **Samsara Fleet IoT** (`samsara.com`) | Web research on IoT monitoring & alert UX | Macro-to-micro stat cards filtering lower views; semantic status pills (soft green/amber/red tints); tiered alert cards with **left-border severity accents** + inline **Acknowledge / Resolve / Note** micro-actions. |
| **Linear / Stripe / Vercel** | Web research on light-mode SaaS design systems | **Quiet chrome** (tinted off-white sidebar separated by `1px` hairline border, **borders over heavy shadows**), rich charcoal text (`#18201b`, never `#000`), single accent discipline, generous spacing on 4px/8px grid. |
| **Grafana / Datadog** | Operational telemetry patterns | Clean multi-series time-series charts with hover tooltips, clear units (`°C`, `% RH`, `ppm`), device online/offline staleness tags, and visible last-updated timestamps. |

## 2. PardaSutra Design System Tokens
- **Canvas (`--bg-canvas`):** `#f6f7f3` (warm off-white)
- **Sidebar (`--bg-sidebar`):** `#eff1ec` (`1px solid #dfe3da` right border)
- **Card Surface (`--bg-surface`):** `#ffffff` (`1px solid #e1e5dd`, radius `10px`, subtle `0 1px 2px rgba(24,32,27,0.03)`)
- **Primary Brand (`--brand-forest`):** `#165b33` (hover `#104426`, soft tint `#eaf3ed`)
- **Typography:** `'Inter', 'Segoe UI', system-ui, sans-serif` (UI) + `'Cascadia Mono', 'Consolas', monospace` (tabular telemetry values, IDs, units)
- **Text:** Primary `#18201b`, Secondary `#525e56`, Muted `#717d75`
- **Semantic Status Colors (strictly functional, never decorative):**
  - Healthy / Normal: `#15803d` on `#ecfdf3`
  - Warning / Suspected Clustering: `#b45309` on `#fffbeb`
  - High / Critical Safety (`CO`): `#b91c1c` on `#fef2f2`
  - Info / Demo Badge: `#1d4ed8` on `#eff6ff`
- **Explicit Anti-Patterns Avoided:** No neon glows, no excessive gradients, no glassmorphism, no cartoon chicken illustrations, no decorative dead buttons.
