# 07 — Frontend Hosting & Website Deployment

## Existing Setup
- `frontend/package.json` builds a static SPA via `npm run build` (`tsc && vite build` → `frontend/dist`).
- No `amplify.yml`, `vercel.json`, `Dockerfile`, or CloudFront template exists yet.
- Remote commit `6d0d19b` already added `VITE_API_BASE_URL` support for pointing the frontend at a hosted backend.

## Recommended Option: **AWS Amplify Hosting** (or **S3 + CloudFront**)
- **Why:** Simplest Git-connected HTTPS deployment inside the same AWS account as your backend (`ap-south-1`), with zero server management and automatic SPA rewrite rules (`/dashboard`, `/weather`, `/mobile-preview` → `index.html`).
- **Build Command:** `npm ci && npm run build` (base dir: `frontend`, output dir: `dist`).
- **Required Env Var:** `VITE_API_BASE_URL=https://<your-backend-https-url>`.
- **Post-Deploy Checklist:** Enable SPA rewrite (`200 /index.html`), restrict backend CORS to the Amplify HTTPS domain, update Cognito callback URLs once Cognito is added.
