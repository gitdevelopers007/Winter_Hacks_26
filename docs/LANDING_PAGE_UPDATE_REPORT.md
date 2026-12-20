# Landing Page Update Report — PardaSutra

- **Summary:** Completely repositioned `frontend/src/pages/LandingPage.tsx` from a basic monitoring intro into a 14-section **connected poultry safety & early-warning platform** covering all 4 pillars.
- **Reused Components:** `BroodingShed3D` (live 360° WebGL farm), design tokens from `index.css`, Lucide icons, `motion` scroll progress rail & masked headline reveal, GSAP `ScrollTrigger` row reveals.
- **Integrated Working Routes:** `/dashboard`, `/monitoring`, `/environment`, `/weather`, `/mobile-preview`, `/alerts`, `/reports`.
- **Honest Live vs. Demo Labeling:** Clearly distinguishes outdoor forecast (`Open-Meteo` / `DEMO SCENARIO`), indoor sensors (simulated demo), interactive mobile preview (**not** a released native Android/iOS app), and AWS `moto` local parity vs. SAM IaC.
- **AWS Visibility:** Updated SVG architecture diagram showing `EventBridge Hourly → WeatherIngestFunction → WeatherForecastsTable` alongside `IoT Core → Lambda → DynamoDB / S3 / SNS / Step Functions`.
