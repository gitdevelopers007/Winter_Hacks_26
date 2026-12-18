# PardaSutra — Competition Pitch (WeMakeDevs × AWS Winter Hacks 2026)

## Tagline
**PardaSutra:** Offline-safe winter brooding early-warning system pairing **OpenCV 4-zone density + Farnebäck optical flow** with an **AST-isolated independent gas life-safety engine (`CO`, `NH₃`, `CO₂`, `RH`)**, **AWS Step Functions escalation**, and a **bilingual English / हिंदी Farmer Console**.

## Problem
North Indian poultry farmers seal shed curtains (*parda*) during winter brooding (Days 1–14). Cold curtain drafts drive chicks to huddle densely in corners, while malfunctioning gas/coal brooders silently emit fatal **carbon monoxide (CO)**. Single central thermometers miss localized corner drafts, and naive YOLO counting collapses under dense chick overlap.

## Solution & Differentiators
1. **Optical-Flow False-Alarm Suppression:** Separates lively feeding rushes (high density + high optical flow -> **0 alerts**) from sustained static cold huddles (high density + low flow + zone temp drop -> **amber precursor alert + S3 heatmap PNG**).
2. **Zero-Trust Camera Independence:** `safety_kernel.py` imports **zero** `cv2`/`cv_engine` modules (verified by AST test + **250 Hypothesis fuzz tests**). A dust-blinded/black camera never suppresses a `CO >= 50 ppm`, `NH₃ >= 20 ppm`, or `CO₂ >= 5000 ppm` critical alarm.
3. **Offline-First Edge-to-AWS Reliability:** Durable on-disk SQLite outbox buffers alerts during rural internet outages and replays idempotently into DynamoDB (`ConditionExpression` + 15-min bucket), S3 evidence snapshots, SNS notifications, and **Step Functions `.waitForTaskToken`** (`Supervisor -> Farm Owner` escalation).
4. **Honest Real-Image Support & Hindi UX:** Includes `Upload Shed Photo` (`POST /api/upload/frame`) for real overhead `.jpg`/`.png` poultry frames and 100% English/Hindi localization.
