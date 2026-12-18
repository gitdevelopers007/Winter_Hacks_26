# PardaSutra — Under-3-Minute YouTube Demo Script

**Target Runtime:** `02:40` (clean buffer under the 3:00 hard cutoff).

- **`00:00 – 00:25` — Winter Brooding Hook:** Open `01_cold_draft_z2_alert.png`. *"Every winter across North India, farmers seal shed curtains (parda) for young chicks. One cold curtain leak causes corner huddling; one faulty heater leaks odorless carbon monoxide. Meet PardaSutra."*
- **`00:25 – 00:55` — Explainable Cold Draft vs. Feeding Rush:** Point at **Z2** amber cluster (`12.6%` density, `0.5` flow, `6m` dwell, `25.8°C`). Switch dropdown to **`Benign Feeding Rush in Z1`** → banner turns green **`ALL CLEAR`** (`high optical flow` suppresses false alarm!).
- **`00:55 – 01:30` — Camera Blinded + Independent CO 55 ppm Alarm:** Switch to **`Camera Occluded + Heater CO Leak (55 ppm)`**. Show black camera frame **AND** crimson **`CRITICAL CO GAS: 55 ppm`** firing independently! Click **`Notify Supervisor / Owner`** → **`Simulate Timeout → Farm Owner`** → **`Acknowledge Alert`** (live Step Functions `.waitForTaskToken` log).
- **`01:30 – 02:05` — Hindi Mode + Durable Offline SQLite Replay:** Click **`हिंदी`** (full bilingual UI). Toggle **`ऑफ़लाइन मोड`** → show **`Offline Queue`** incrementing. Click **`ऑफ़लाइन डेटा सिंक करें`** → green banner confirms `new persisted / duplicates skipped`.
- **`02:05 – 02:40` — Real Photo Upload, Honesty Disclosure & Tests:** Click **`Upload Shed Photo`** to run OpenCV on a real overhead photo. Disclose clearly: *simulated Aviagen/Cobb sensors, synthetic demo sequences, AWS `moto` local parity + validated SAM Lambda handler*. Flash terminal: `pytest` green, **250 Hypothesis invariants**, Playwright E2E `0` errors.
