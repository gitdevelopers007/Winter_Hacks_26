# Project Overview — PardaSutra

**Live Demo:** [Visit PardaSutra Live](https://pardasutra.amplify.app/)  
**Event:** WeMakeDevs × AWS Winter Hacks 2026 (Bharat Builds Tour)  
**Repository:** [https://github.com/spandanareddib/Winter_Hacks_26](https://github.com/spandanareddib/Winter_Hacks_26)

## 1. Problem Statement
During North Indian winter broiler brooding (Days 1–14), curtains (*parda*) are sealed to preserve warmth inside the shed. This creates two distinct, high-impact risks:
1. **Localized cold drafts:** A single thermometer can look normal while a curtain leak drops one corner's temperature, driving chicks into dense, static clusters that can lead to cold stress or piling.
2. **Independent combustion gas hazards:** Faulty coal/LPG brooders produce odorless **carbon monoxide (CO)** (and poor ventilation raises **NH₃** and **CO₂**), regardless of whether an overhead camera can see the flock.

## 2. Proposed Solution
PardaSutra is an **early-warning and decision-support platform** (not an autonomous shed controller) that combines:
- **4-Zone OpenCV Behavior Analysis** (`backend/pardasutra/cv_engine.py`): Background-difference occupancy density + Farnebäck optical flow to distinguish brief active feeding rushes from sustained, low-movement clustering.
- **AST-Isolated Gas & Environmental Safety Kernel** (`backend/pardasutra/safety_kernel.py`): Strictly zero imports from `cv2` or `cv_engine` (enforced by automated AST unit test). CO, NH₃, CO₂, RH, and sensor-fault alarms fire independently of camera occlusion.
- **Weather Intelligence & Cold-Weather Pre-Alerts** (`backend/pardasutra/weather.py`): Live **Open-Meteo (CC-BY 4.0)** farm-location forecast + 15-min RAM cache + deterministic fallback to alert farmers ahead of overnight temperature drops (with IMD honestly marked `NOT_CONFIGURED`).
- **Durable Offline Edge Spooling** (`backend/pardasutra/offline_spool.py`): SQLite outbox with 15-minute idempotency buckets for intermittent rural connectivity.
- **Interactive 360° 3D Digital Twin & Web Mobile Companion**: Real-time Three.js brooding shed (`BroodingShed3D.tsx`) and a 5-tab web-based mobile prototype (`/mobile-preview`) sharing state with the desktop dashboard.

## 3. Target Users
- **Small and mid-sized broiler poultry farmers** operating winter *parda*-sealed sheds in North India.
- **Farm supervisors & owners** needing zone-level alerts, bilingual English/Hindi safety explanations, and escalation workflows.
- **AgriTech integrators / evaluators** assessing explainable computer vision paired with AWS serverless event pipelines.

## 4. Expected Impact
- **Earlier anomaly detection:** Flags localized draft huddling and upcoming cold nights before visible mortality spikes.
- **Reduced false alarms:** Requires sustained dwell time (`>= 180s`) and temperature drop correlation (`>= 2.5°C`) before raising cold-draft clustering warnings, suppressing brief active feed rushes.
- **Camera-independent safety:** Ensures CO/NH₃/CO₂ hazards are never masked by dust haze, darkness, or camera failure.
- **Honest market positioning:** Complements existing commercial players (Farm4AI, Lagaam, FLOX, Fancom eYeNamic, Faromatics ChickenBoy, Livestockify) rather than claiming no competitors exist.
