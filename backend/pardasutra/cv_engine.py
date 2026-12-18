"""OpenCV 4-zone occupancy density heatmap + Farneback optical flow engine.

Replaces fragile individual YOLO bounding boxes (which collapse under Day 1-14 chick
occlusion) with background-difference occupancy density + Dawkins-style optical flow
and annotated PNG heatmap evidence generation.
"""

from __future__ import annotations

import base64
import time

import cv2
import numpy as np

from pardasutra.models import CvAnalysisResult, ZoneCvMetrics

W, H = 640, 480
DENSE_OCCUPANCY_PCT = 8.0
STATIC_FLOW_THRESHOLD = 1.6


def _make_litter_background(seed: int = 42) -> np.ndarray:
    rng = np.random.default_rng(seed)
    bg = np.full((H, W, 3), (95, 130, 160), dtype=np.uint8)
    noise = rng.integers(-14, 15, size=(H, W, 3), dtype=np.int16)
    bg = np.clip(bg.astype(np.int16) + noise, 0, 255).astype(np.uint8)
    # Feed pans (Z1 top-left, Z4 bottom-right)
    cv2.circle(bg, (160, 120), 28, (50, 62, 145), -1)
    cv2.circle(bg, (480, 360), 28, (50, 62, 145), -1)
    return bg


def generate_brooding_sequence(scenario_id: str, n_frames: int = 8) -> tuple[np.ndarray, list[np.ndarray], dict[str, int]]:
    """Generate deterministic synthetic overhead brooding-pen frames labeled clearly as synthetic."""
    rng = np.random.default_rng(101 if scenario_id == "benign_feed_rush" else 202)
    bg = _make_litter_background()
    dwell_by_zone = {"Z1": 0, "Z2": 0, "Z3": 0, "Z4": 0}
    frames: list[np.ndarray] = []

    if scenario_id == "occluded_camera_co":
        for _ in range(n_frames):
            dark = np.full((H, W, 3), (14, 16, 18), dtype=np.uint8)
            cv2.putText(dark, "CAMERA OCCLUDED / DUST HAZE", (120, 232), cv2.FONT_HERSHEY_SIMPLEX, 0.85, (90, 95, 115), 2)
            cv2.putText(dark, "INDEPENDENT CO SAFETY ACTIVE", (145, 272), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (60, 90, 210), 2)
            frames.append(dark)
        return bg, frames, dwell_by_zone

    n_chicks = 92
    if scenario_id == "benign_feed_rush":
        centers = np.column_stack([rng.normal(160, 50, n_chicks), rng.normal(120, 42, n_chicks)])
        vel = rng.normal(0, 7.2, (n_chicks, 2))
        dwell_by_zone["Z1"] = 45  # brief feeding rush (< 180s)
    elif scenario_id == "cold_draft_cluster":
        centers = np.column_stack([rng.normal(520, 26, n_chicks), rng.normal(100, 24, n_chicks)])
        vel = rng.normal(0, 0.35, (n_chicks, 2))
        dwell_by_zone["Z2"] = 360  # sustained 6-min huddle
    else:  # normal_brooding / sensor_fault_offline
        centers = np.column_stack([rng.uniform(45, W - 45, n_chicks), rng.uniform(45, H - 45, n_chicks)])
        vel = rng.normal(0, 2.2, (n_chicks, 2))

    for _ in range(n_frames):
        frame = bg.copy()
        centers = centers + vel
        centers[:, 0] = np.clip(centers[:, 0], 22, W - 22)
        centers[:, 1] = np.clip(centers[:, 1], 22, H - 22)
        if scenario_id == "benign_feed_rush":
            vel = np.clip(vel + rng.normal(0, 3.0, (n_chicks, 2)), -12.0, 12.0)
        for cx, cy in centers:
            cv2.ellipse(frame, (int(cx), int(cy)), (10, 7), 0, 0, 360, (128, 226, 248), -1)
            cv2.ellipse(frame, (int(cx), int(cy)), (10, 7), 0, 0, 360, (82, 168, 198), 1)
        frames.append(frame)

    return bg, frames, dwell_by_zone


def _encode_png_b64(img: np.ndarray) -> str:
    ok, buf = cv2.imencode(".png", img)
    if not ok:
        raise RuntimeError("Failed to encode heatmap PNG")
    return base64.b64encode(buf.tobytes()).decode("ascii")


def analyze_overhead_sequence(
    *,
    scenario_id: str,
    background: np.ndarray,
    frames: list[np.ndarray],
    dwell_by_zone: dict[str, int],
) -> CvAnalysisResult:
    """Compute 4-zone occupancy density, Farneback optical flow, and annotated PNG heatmap."""
    t0 = time.perf_counter()
    last = frames[-1]
    gray_last = cv2.cvtColor(last, cv2.COLOR_BGR2GRAY)
    brightness = float(np.mean(gray_last))

    mid_x, mid_y = W // 2, H // 2
    slices = {
        "Z1": (slice(0, mid_y), slice(0, mid_x), (14, 28)),
        "Z2": (slice(0, mid_y), slice(mid_x, W), (mid_x + 14, 28)),
        "Z3": (slice(mid_y, H), slice(0, mid_x), (14, mid_y + 28)),
        "Z4": (slice(mid_y, H), slice(mid_x, W), (mid_x + 14, mid_y + 28)),
    }

    if brightness < 25.0:
        overlay = last.copy()
        cv2.line(overlay, (mid_x, 0), (mid_x, H), (80, 80, 95), 1)
        cv2.line(overlay, (0, mid_y), (W, mid_y), (80, 80, 95), 1)
        zones = {
            z: ZoneCvMetrics(zone_id=z, occupancy_pct=0.0, optical_flow=0.0, dwell_seconds=0, is_static_dense_cluster=False)
            for z in ("Z1", "Z2", "Z3", "Z4")
        }
        return CvAnalysisResult(
            scenario_id=scenario_id,
            camera_occluded=True,
            mean_brightness=round(brightness, 2),
            elapsed_ms=round((time.perf_counter() - t0) * 1000.0, 1),
            zones=zones,
            heatmap_png_base64=_encode_png_b64(overlay),
        )

    gray_prev = cv2.cvtColor(frames[-2], cv2.COLOR_BGR2GRAY)
    diff = cv2.absdiff(last, background)
    gray_diff = cv2.cvtColor(diff, cv2.COLOR_BGR2GRAY)
    _, fg_mask = cv2.threshold(gray_diff, 30, 255, cv2.THRESH_BINARY)

    flow = cv2.calcOpticalFlowFarneback(gray_prev, gray_last, None, 0.5, 3, 15, 3, 5, 1.2, 0)
    mag = np.sqrt(flow[..., 0] ** 2 + flow[..., 1] ** 2)

    # Smooth occupancy heatmap overlay
    heat = cv2.GaussianBlur(fg_mask.astype(np.float32), (51, 51), 0)
    heat_norm = cv2.normalize(heat, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)
    heat_color = cv2.applyColorMap(heat_norm, cv2.COLORMAP_JET)
    overlay = cv2.addWeighted(last, 0.62, heat_color, 0.38, 0)

    cv2.line(overlay, (mid_x, 0), (mid_x, H), (220, 230, 240), 2)
    cv2.line(overlay, (0, mid_y), (W, mid_y), (220, 230, 240), 2)

    zones: dict[str, ZoneCvMetrics] = {}
    for z, (sy, sx, label_pt) in slices.items():
        mask_z = fg_mask[sy, sx] > 0
        occ = float(np.mean(mask_z) * 100.0)
        mean_flow = float(np.mean(mag[sy, sx][mask_z])) if np.any(mask_z) else 0.0
        dwell = int(dwell_by_zone.get(z, 0))
        is_static_cluster = occ >= DENSE_OCCUPANCY_PCT and mean_flow <= STATIC_FLOW_THRESHOLD
        zones[z] = ZoneCvMetrics(
            zone_id=z,
            occupancy_pct=round(occ, 2),
            optical_flow=round(mean_flow, 2),
            dwell_seconds=dwell,
            is_static_dense_cluster=is_static_cluster,
        )
        color = (40, 200, 255) if is_static_cluster else (245, 250, 255)
        if is_static_cluster:
            y0, y1 = sy.start or 0, sy.stop or H
            x0, x1 = sx.start or 0, sx.stop or W
            cv2.rectangle(overlay, (x0 + 3, y0 + 3), (x1 - 3, y1 - 3), (30, 165, 255), 3)
        cv2.putText(
            overlay,
            f"{z}: {occ:.1f}% | flow {mean_flow:.1f}",
            label_pt,
            cv2.FONT_HERSHEY_SIMPLEX,
            0.55,
            (15, 20, 30),
            3,
        )
        cv2.putText(
            overlay,
            f"{z}: {occ:.1f}% | flow {mean_flow:.1f}",
            label_pt,
            cv2.FONT_HERSHEY_SIMPLEX,
            0.55,
            color,
            1,
        )

    cv2.putText(overlay, "SYNTHETIC DEMO VIDEO", (14, H - 14), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (235, 240, 250), 1)
    return CvAnalysisResult(
        scenario_id=scenario_id,
        camera_occluded=False,
        mean_brightness=round(brightness, 2),
        elapsed_ms=round((time.perf_counter() - t0) * 1000.0, 1),
        zones=zones,
        heatmap_png_base64=_encode_png_b64(overlay),
    )


def analyze_uploaded_image(image_bytes: bytes) -> CvAnalysisResult:
    """Analyze a single real uploaded overhead poultry photo (occupancy density + heatmap)."""
    t0 = time.perf_counter()
    arr = np.frombuffer(image_bytes, dtype=np.uint8)
    raw = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if raw is None:
        raise ValueError("Invalid image file; expected PNG or JPEG")

    img = cv2.resize(raw, (W, H))
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    brightness = float(np.mean(gray))
    mid_x, mid_y = W // 2, H // 2
    slices = {
        "Z1": (slice(0, mid_y), slice(0, mid_x), (14, 28)),
        "Z2": (slice(0, mid_y), slice(mid_x, W), (mid_x + 14, 28)),
        "Z3": (slice(mid_y, H), slice(0, mid_x), (14, mid_y + 28)),
        "Z4": (slice(mid_y, H), slice(mid_x, W), (mid_x + 14, mid_y + 28)),
    }

    if brightness < 25.0:
        zones = {
            z: ZoneCvMetrics(zone_id=z, occupancy_pct=0.0, optical_flow=0.0, dwell_seconds=0, is_static_dense_cluster=False)
            for z in ("Z1", "Z2", "Z3", "Z4")
        }
        return CvAnalysisResult(
            scenario_id="uploaded_image",
            frame_source="UPLOADED_IMAGE",
            camera_occluded=True,
            mean_brightness=round(brightness, 2),
            elapsed_ms=round((time.perf_counter() - t0) * 1000.0, 1),
            zones=zones,
            heatmap_png_base64=_encode_png_b64(img),
        )

    # Adaptive luminance foreground mask highlighting light-colored birds against litter background
    _, fg_mask = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    heat = cv2.GaussianBlur(fg_mask.astype(np.float32), (45, 45), 0)
    heat_norm = cv2.normalize(heat, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)
    heat_color = cv2.applyColorMap(heat_norm, cv2.COLORMAP_JET)
    overlay = cv2.addWeighted(img, 0.62, heat_color, 0.38, 0)
    cv2.line(overlay, (mid_x, 0), (mid_x, H), (220, 230, 240), 2)
    cv2.line(overlay, (0, mid_y), (W, mid_y), (220, 230, 240), 2)

    zones = {}
    for z, (sy, sx, label_pt) in slices.items():
        occ = float(np.mean(fg_mask[sy, sx] > 0) * 100.0)
        zones[z] = ZoneCvMetrics(
            zone_id=z,
            occupancy_pct=round(occ, 2),
            optical_flow=0.0,  # Single still frame has no inter-frame motion
            dwell_seconds=0,
            is_static_dense_cluster=False,
        )
        cv2.putText(overlay, f"{z}: {occ:.1f}% (still)", label_pt, cv2.FONT_HERSHEY_SIMPLEX, 0.52, (255, 255, 255), 2)
    cv2.putText(overlay, "UPLOADED PHOTO (STILL)", (14, H - 14), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (235, 240, 250), 1)
    return CvAnalysisResult(
        scenario_id="uploaded_image",
        frame_source="UPLOADED_IMAGE",
        camera_occluded=False,
        mean_brightness=round(brightness, 2),
        elapsed_ms=round((time.perf_counter() - t0) * 1000.0, 1),
        zones=zones,
        heatmap_png_base64=_encode_png_b64(overlay),
    )
