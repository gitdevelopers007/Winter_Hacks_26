# Website Cleanup & Polish Report — PardaSutra

**Date:** December 20, 2026  
**Live Website:** `https://pardasutra.amplify.app/`  
**Scope:** Preservation-first review of the 12-route React/Vite web application.

## 1. Completed Web UI & Presentation State

- **Consistent Design System:** Editorial botanical light theme (`#f6f5f0` warm stone canvas, `#165330` deep forest green primary) across all 12 routes with unified navigation shell (`Shell.tsx`), responsive mobile topbar/drawer (`0` horizontal overflow at `390×844`), and `<MotionConfig reducedMotion="user">`.
- **14-Section Repositioned Landing Page (`LandingPage.tsx`):** Clearly communicates all 4 product pillars (Chick Behaviour, Environmental Safety, Weather Intelligence, Mobile Companion Preview), problem context, 3D WebGL digital twin, interactive showcase tabs, severity cards, AWS EventBridge + IoT Core SVG diagram, transparency disclosures, and call-to-action.
- **360° Real-Time Three.js Poultry Farm (`BroodingShed3D.tsx`):** Pasture terrain, gravel apron, 18 windbreak trees, 4-sided perimeter fence, twilight sky dome, rice-husk litter texture, steel trusses, feeders, nipple drinker line, ceiling PoE turret camera (`CAM-01`), bounded circular scan beam (`r=2.95 < 3.7`, base floor scanner removed), grounded industrial gas sensor (`ZE07-CO / NH₃`), 36 animated chicks, 3 scenarios, 4 camera presets, and unrestricted 360° `OrbitControls`.
- **Honest Labelling:** Simulated telemetry carries explicit `DEMO DATA — NOT LIVE HARDWARE` indicators; `/mobile-preview` is clearly presented as an interactive web prototype (not a native iOS/Android app); IMD weather advisories are marked `NOT_CONFIGURED`.

## 2. Outstanding Live-Site Issues (Require AWS Console / Backend Redeploy)

1. **Amplify SPA Rewrite Missing:** Direct requests to `/dashboard`, `/monitoring`, `/weather`, `/mobile-preview`, `/alerts`, and `/settings` return HTTP `404` on `https://pardasutra.amplify.app/`. Add a `200 Rewrite` rule pointing non-asset paths to `/index.html` in Amplify Hosting Console.
2. **Backend Version Skew:** `https://54-252-42-215.sslip.io` runs an older FastAPI build without `/api/weather/*` and `/api/mobile/overview` (returns `404`), causing `/weather` and `/mobile-preview` to stay on loading states on the live deployment. Redeploy the latest `backend/` build to resolve.
3. **API Base URL Config:** Reconcile remote commit `6d0d19b` (`VITE_API_BASE_URL` support in `frontend/src/api.ts` and `ReportsPage.tsx`) before running the next Amplify/frontend deployment.

## 3. Root-Level Presentation Upgrades

- Updated root [`README.md`](../../README.md) with prominent `https://pardasutra.amplify.app/` link, honest live deployment status, full 12-route table, latest verified screenshots (`v6_landing_hero.png`, `v2_dashboard.png`, `v3_3d_co_leak.png`, `v4_3d_overhead.png`, `v5_weather.png`, `v5_mobile_preview.png`, `v2_mobile_dashboard.png`), updated Mermaid architecture diagram, accurate setup commands, and disclosures.
