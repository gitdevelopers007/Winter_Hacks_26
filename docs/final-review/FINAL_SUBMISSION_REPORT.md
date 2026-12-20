# Final Submission Report — PardaSutra

**Date:** December 20, 2026  
**Event:** WeMakeDevs × AWS Winter Hacks 2026 (Bharat Builds Tour)  
**Primary GitHub Repo:** `https://github.com/spandanareddib/Winter_Hacks_26` (remote `winter-hacks-26`)  
**Live Website:** `https://pardasutra.amplify.app/`

---

## 1. Independent Examiner Summary

### Strengths (Hackathon-Winning Qualities)
- **Clear, Memorable Engineering Differentiator:** Instead of a generic IoT dashboard, PardaSutra pairs a **4-zone OpenCV density + Farnebäck optical-flow engine** with an **AST-verified, camera-independent gas safety kernel** and **durable SQLite offline spooling** (15-min idempotency buckets).
- **Strong Visual Storytelling:** The 14-section landing page and real-time **360° Three.js WebGL poultry farm** (`BroodingShed3D.tsx`) immediately communicate how brooding cold drafts and CO leaks happen inside a winter *parda*-sealed shed.
- **Thorough AWS Architecture & Transparency:** Full SAM template (`Lambda`, `DynamoDB`, `S3`, `SNS`, `SQS`, `Step Functions .waitForTaskToken`, `IoT Core`, `CloudWatch`, EventBridge), clean `moto` local emulation, and unusually honest competitor, hardware, safety, and live-status disclosures.
- **All Local Checks Green:** `pytest` (`11/11`), `infra/validate_infra.py` (`PASS`), `npm run build` (`PASS`), and Playwright E2E (`PASS`, `mobile overflow=0`, `console_errors=0`).

### Weaknesses & Remaining Risks (Honest Examiner Critique)
1. **Live Amplify Deep-Link 404s:** Opening `/dashboard`, `/monitoring`, `/weather`, or `/mobile-preview` directly on `https://pardasutra.amplify.app/` returns HTTP `404` until an Amplify SPA rewrite rule is added (`200 Rewrite` → `/index.html`).
2. **Live Backend Version Skew:** The hosted backend (`54-252-42-215.sslip.io`) serves an older build lacking `/api/weather/*` and `/api/mobile/overview`, breaking those two pages live even though they work locally.
3. **Simulated AWS & Hardware Mode:** Local and hosted backends currently run `PARDASUTRA_AWS_MODE=moto` with `DEMO DATA` streams. Real AWS deployment requires running `sam deploy` in `ap-south-1` after fixing `WeatherIngestFunction`'s missing handler (`infra/template.yaml:131`).
4. **Bundle Size & Auth:** `dist/assets/index-DL0noAiX.js` is `1.71 MB` (could be code-split), Cognito authentication is not implemented, and FastAPI CORS currently allows `*`.

---

## 2. Deliverables Completed in This Cleanup Pass

- [x] [`docs/final-review/INITIAL_PROJECT_REVIEW.md`](INITIAL_PROJECT_REVIEW.md)
- [x] [`docs/final-review/WEBSITE_CLEANUP_REPORT.md`](WEBSITE_CLEANUP_REPORT.md)
- [x] [`docs/final-review/SOURCE_CODE_CLEANUP_REPORT.md`](SOURCE_CODE_CLEANUP_REPORT.md)
- [x] [`docs/final-review/GIT_CLEANUP_REPORT.md`](GIT_CLEANUP_REPORT.md)
- [x] [`docs/final-review/AWS_PRESERVATION_REPORT.md`](AWS_PRESERVATION_REPORT.md)
- [x] [`docs/final-review/TESTING_AND_QA_REPORT.md`](TESTING_AND_QA_REPORT.md)
- [x] [`docs/final-review/FINAL_SUBMISSION_REPORT.md`](FINAL_SUBMISSION_REPORT.md)
- [x] Updated root [`README.md`](../../README.md) (prominent live URL, 12 routes, screenshots, Mermaid diagram, accurate setup, honest disclosures)
- [x] Added root [`.env.example`](../../.env.example) (variable names & safe placeholders only)
- [x] Tightened root [`.gitignore`](../../.gitignore)

---

## 3. Git & Deployment State (No Unapproved Actions Taken)

- **Commits made in this pass:** **None** (all changes remain local and uncommitted awaiting explicit approval).
- **Pushes / force-pushes:** **None.**
- **Production deployments:** **None.**
- **Recommended next step before final judging:**
  1. Approve committing and pushing these cleanup/docs changes to `winter-hacks-26/main` (post-Dec 17, 2026 commit date preserved).
  2. In AWS Amplify Console, add the SPA rewrite rule (`200 Rewrite` → `/index.html`).
  3. Redeploy the latest `backend/` code to the hosted backend (and reconcile `VITE_API_BASE_URL` from remote commit `6d0d19b`) so `/weather` and `/mobile-preview` work live.
