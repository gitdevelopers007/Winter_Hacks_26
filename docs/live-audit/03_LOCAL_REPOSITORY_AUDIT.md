# 03 — Local Repository Audit

- **Repository:** `C:\Users\sadab\.gemini\antigravity\scratch\pardasutra` (remote `winter-hacks-26`: `https://github.com/spandanareddib/Winter_Hacks_26.git`).
- **Local vs. Deployed Drift Detected:**
  - The **frontend** deployed on `https://pardasutra.amplify.app/` matches our latest **14-section landing page** (includes Weather Intelligence & Mobile Companion sections).
  - The **backend** running at `https://54-252-42-215.sslip.io` is **BEHIND** the latest local/GitHub backend code — it serves core `/api/*` routes from before the Weather & Mobile commit (`d7504e6`), so `/api/weather/*` and `/api/mobile/overview` return `404 {"detail":"Not Found"}`.
- **IaC Files:** `infra/template.yaml`, `infra/state_machine.asl.json`, `infra/validate_infra.py`.
- **Missing Files:** `amplify.yml`, `Dockerfile`, `samconfig.toml`, `.github/workflows/`.
