# 02 — Amplify Hosting Verification

- **Is Amplify Hosting working?** **Yes** — `GET https://pardasutra.amplify.app/` returns HTTP `200` with `server: CloudFront` and `x-amplify-cache: Miss`.
- **Local Amplify Config:** **None found** in repo (no `amplify.yml`, `amplify/`, `amplify_outputs.json`, or `aws-exports.*`).
- **Hosting vs. Backend Conclusion:** **Frontend Hosting ONLY.** There is no Amplify Gen 1/2/3 backend configured. The frontend connects to an external FastAPI host at `https://54-252-42-215.sslip.io` (configured via `VITE_API_BASE_URL` at build time).
- **Critical Hosting Gap:** Direct browser refreshes on `/dashboard`, `/monitoring`, `/weather`, `/mobile-preview`, `/alerts`, and `/settings` return **HTTP 404**. Add this rewrite rule in **AWS Amplify Console → Hosting → Rewrites and redirects**:
  - Source: `</^[^.]+$|\.(?!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json)$)([^.]+$)/>`
  - Target: `/index.html`
  - Type: `200 (Rewrite)`
- **Account-level Amplify CLI inspection:** **Unable to verify** (`aws` CLI and credentials are not installed on this workstation).
