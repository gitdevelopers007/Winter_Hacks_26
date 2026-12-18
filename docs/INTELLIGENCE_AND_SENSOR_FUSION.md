# PardaSutra — Intelligence, Behaviour & Sensor Fusion (`docs/INTELLIGENCE_AND_SENSOR_FUSION.md`)

## 1. Design Principle: Honest Uncertainty & Camera-Independent Safety
PardaSutra **never** presents an arbitrary LLM chatbot or claims that *"every cluster is suffocation."* It separates:
1. **Visual Behaviour Engine (`cv_engine.py`):** OpenCV 4-zone (`Z1–Z4` / `A–D`) foreground occupancy density + Farnebäck optical flow (`cv2.calcOpticalFlowFarneback`) + frame brightness occlusion check.
2. **Independent Gas & Environmental Kernel (`safety_kernel.py`):** AST-isolated from `cv2` (zero CV imports). Evaluates **Aviagen (Ross) / Cobb-Vantress** brooding targets:
   - `CO`: `< 10 ppm` target | `>= 10 ppm` WARNING | `>= 50 ppm` CRITICAL (**never waits for camera**)
   - `NH₃`: `< 10 ppm` target | `>= 10 ppm` WARNING | `>= 20 ppm` CRITICAL
   - `CO₂`: `< 3,000 ppm` target | `>= 3,000 ppm` WARNING | `>= 5,000 ppm` CRITICAL
   - `RH`: Days 1–3 `60–70%` | Days 4+ `45–65%`
   - Sensor staleness: `sensor_age_seconds > 180s` triggers `SENSOR_FAULT`

## 2. Combined Correlation Logic (Observation, NOT Proof of Causation)
- **Benign Feeding Rush:** High occupancy (`>=8%`) + high optical flow (`>1.6`) + short dwell (`<180s`) → **no abnormal alert** (`ALL CLEAR`).
- **Suspected Cold-Related Clustering:** High occupancy (`>=8%`) + collapsed flow (`<=1.6`) + dwell `>= 180s` + zone temp `>= 2.5°C` below shed mean or Day-N target → **WARNING** (*"Potentially abnormal clustering observed alongside lower zone temperature. Inspect Zone B heater/curtain."*).
- **Non-Thermal Clustering:** Same visual persistence with normal temperature → **WARNING** (*"Check light patch, noise, or feeder blockage."*).

## 3. Known Limitations
- Default demo multi-frame sequences are **synthetic overhead clips**; uploaded photos (`POST /api/upload/frame`) run single-frame occupancy density (`flow=0.0` explicitly since no inter-frame motion exists on a still photo).
- 2D overhead RGB cannot measure vertical pile depth; real-farm validation with thermal/IR or acoustic sensors is required before claiming suffocation prediction.
