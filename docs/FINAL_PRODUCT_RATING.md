# PardaSutra — Post-Build Independent Judge Rating & Head-to-Head vs. RosterLock

> **Same Rigorous Test Protocol as RosterLock:** Built as a clean standalone MVP in `C:\Users\sadab\.gemini\antigravity\scratch\pardasutra\`, executed through real OpenCV feasibility proof (`poc_pardasutra.py`), TDD + AST isolation + **250 Hypothesis fuzz tests**, `moto` AWS DynamoDB/S3/SNS/SQS/Step Functions integration, Vite/React build, Playwright E2E (`0` errors, `4` screenshots), and evaluated by **3 fresh independent post-build judges** using the **identical 100-point rubric**.

---

## 1. PardaSutra Post-Build Score Summary

| Judge | Role | Score / 100 | Confidence |
|---|---|---:|---|
| **Judge A** | AWS Technical & Systems Architecture Judge | **72 / 100** | High (0.90) |
| **Judge B** | Product Innovation & Poultry Domain Judge | **68 / 100** | High (0.88) |
| **Judge C** | Official Hackathon Judge (UX, Demo & Fit) | **70 / 100** | High (0.90) |
| **Combined Mean** | **Mean Across All 3 Judges** | **70.00 / 100** | **High** |

### Criterion-by-Criterion Breakdown

| Criterion | Max | Judge A | Judge B | Judge C | Average |
|---|---:|---:|---:|---:|---:|
| Winter / festive theme relevance | 15 | 13 | 12 | 12 | **12.33** |
| Problem & real-world impact | 15 | 12 | 11 | 13 | **12.00** |
| Innovation & differentiation | 15 | 11 | 9 | 12 | **10.67** |
| Genuine AWS integration | 20 | 11 | 13 | 10 | **11.33** |
| Technical feasibility & engineering quality | 15 | 10 | 10 | 11 | **10.33** |
| Design & usability | 8 | 6 | 5 | 5 | **5.33** |
| Execution & demo potential | 12 | 9 | 8 | 7 | **8.00** |
| **TOTAL** | **100** | **72** | **68** | **70** | **70.00** |

---

## 2. Head-to-Head Comparison: **RosterLock vs. PardaSutra** (Identical Rubric)

| Dimension | **RosterLock** (`winter-hacks-2026/`) | **PardaSutra** (`pardasutra/`) | Advantage |
|---|---:|---:|---|
| **Judge A (AWS Technical)** | **84 / 100** | 72 / 100 | **RosterLock (+12)** |
| **Judge B (Product & Domain)** | **81 / 100** | 68 / 100 | **RosterLock (+13)** |
| **Judge C (Official Hackathon)** | **76 / 100** | 70 / 100 | **RosterLock (+6)** |
| **Combined Post-Build Mean** | **`80.33 / 100`** | **`70.00 / 100`** | **RosterLock (+10.33)** |
| **Real External Data / API** | Live NOAA METAR (`aviationweather.gov`) | Synthetic `cv2.ellipse` + simulated sensors | **RosterLock** |
| **AWS OSS Stack Depth** | `cedarpy` (Rust), `strands-agents`, `OR-Tools`, `boto3` SFN/DDB/SQS | `boto3` DDB/S3/SNS/SQS/SFN (`moto` only; no IoT Core MQTT) | **RosterLock** |
| **SAM IaC Readiness** | Decoupled `BuildMethod: python3.13` layers + 4 valid Lambda handlers | Non-Lambda handler signature (`evaluate_independent_gas_safety`) | **RosterLock** |
| **Automated Tests** | `37/37` pytest + `260` Hypothesis (0 escapes) | `7/7` pytest + `250` Hypothesis (0 missed CO) | Both pass |
| **Playwright Browser E2E** | `7/7` workflows, 6 screenshots, 0 errors | `4/4` workflows, 4 screenshots, 0 errors | Both pass |
| **README & Submission Docs** | Complete (`README.md`, `SUBMISSION_PITCH.md`, `DEMO_SCRIPT.md`) | Missing root `README.md` (evaluation prototype only) | **RosterLock** |

*(Note: RosterLock's `80.33/100` was scored **before** our final post-audit hardening pass, which subsequently added Cedar base-positioning enforcement, closer `VIJP`/`VILK` diversion weights, proper SAM `BuildMethod: python3.13` layer directories, city names, `704 pax` KPI, and structured briefing advisories.)*

---

## 3. Verified PardaSutra Build Strengths
- **Real OpenCV execution:** `cv2.absdiff` occupancy + `cv2.calcOpticalFlowFarneback` cleanly separated `benign_feed_rush` (`22.45%` density, `8.93` flow -> **no false alarm**) from `cold_draft_cluster` (`11.23–12.6%` density, `0.49–0.50` flow -> **alert + heatmap**) and `occluded_camera_co` (`brightness=14.34` -> **camera occlusion flagged**).
- **AST-isolated life-safety gas engine:** `safety_kernel.py` imports zero `cv2`/`cv_engine` symbols (AST test + **250 Hypothesis fuzz tests** confirming 0% missed critical CO/NH₃/CO₂ alerts regardless of camera state).
- **Genuine `moto` AWS orchestration:** SQLite offline outbox (`INSERT OR IGNORE`) replayed idempotently to DynamoDB (`ConditionExpression="attribute_not_exists(pk)"`), S3 evidence PNG upload, SNS publish, and Step Functions `.waitForTaskToken` (`SHED_SUPERVISOR` timeout -> `FARM_OWNER` ACK).

---

## 4. Verified PardaSutra Defects & Why It Trails RosterLock
1. **Double Simulation Penalty:** Synthetic `cv2.ellipse` ovals + hardcoded `dwell_by_zone` (`45s`/`360s`) + simulated gas/temp sensors (zero real farm footage or MQTT hardware).
2. **Broken SAM Lambda Handler:** `infra/template.yaml` sets `Handler: pardasutra.safety_kernel.evaluate_independent_gas_safety`, which accepts keyword-only domain arguments rather than `(event, context)`, and lacks `requirements.txt` or event triggers.
3. **Ephemeral `:memory:` Spool & Static Idempotency Key:** `api.py` opens `OfflineEventSpool(":memory:")` (lost on gateway reboot) and lacks a time-bucket in `idem_key`.
4. **Unimplemented RH Check & Partial Hindi UI:** `AlertCategory.HUMIDITY_OUT_OF_RANGE` is defined but unused in `safety_kernel.py`; Hindi toggle translates banners/alerts but leaves controls, headers, and AWS panel in English.
5. **No `README.md` or AWS IoT Core MQTT:** Zero MQTT/Greengrass code present.

---

## 5. Final Verdict
**Keep `RosterLock` (`80.33 / 100` pre-hardening) as your WeMakeDevs × AWS Winter Hacks 2026 submission** — it outperforms **PardaSutra (`70.00 / 100`)** by **`+10.33` points** across all three independent judges, uses real live external data (NOAA METAR) + formal Rust Cedar verification, and already has complete submission docs and `<3-min` demo script ready ahead of the Dec 20, 2026 midnight IST deadline.
