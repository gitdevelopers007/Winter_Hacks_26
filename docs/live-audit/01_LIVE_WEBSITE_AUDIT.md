# 01 — Live Website Audit (`https://pardasutra.amplify.app/`)

| Route | Direct URL (`GET`) | SPA Nav (from `/`) | Data Status | Observed Errors |
|---|---|---|---|---|
| `/` | **HTTP 200** | Loads | Latest 14-section landing page + live 3D WebGL canvas | None |
| `/dashboard` | **HTTP 404** | Loads | Hosted backend (`moto`, `DEMO DATA`, 7 open alerts) | Direct 404 |
| `/monitoring` | **HTTP 404** | Loads | Live OpenCV heatmap (763 KB PNG, `102.5ms`) | Direct 404 |
| `/weather` | **HTTP 404** | Hangs loading | `/api/weather/*` missing on hosted backend | `Uncaught (in promise) Error: {"detail":"Not Found"}` |
| `/mobile-preview` | **HTTP 404** | Hangs loading | `/api/mobile/overview` missing on hosted backend | `Uncaught (in promise) Error: {"detail":"Not Found"}` |
| `/alerts` | **HTTP 404** | Loads | Live `moto` counters (DDB `6`, S3 `6`, SNS `6`) | Direct 404 |
| `/settings` | **HTTP 404** | Loads | `API status: ok`, `AWS mode: moto`, `Demo data` | Direct 404 |
| `/environment`, `/zones`, `/analytics`, `/devices`, `/reports` | Not individually probed | Loads | Hosted backend (`CSV` links to `https://54-252-42-215.sslip.io/api/reports/export.csv?shed_id=SHED-01`) | None observed |

*Bundle check (`assets/index-DFWEsaB0.js`): API base URL is `https://54-252-42-215.sslip.io`. Zero `execute-api`, `amazonaws.com`, or client-side `open-meteo` URLs exist in the bundle.*
