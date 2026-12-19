# PardaSutra — Motion & 3D Reference Research

**Date:** December 20, 2026  
**Research Agent:** `3D Motion Reference Researcher` (real browser inspection)

## 1. Websites Inspected

| Reference | URL | What Rendered | Key Lessons Extracted |
|---|---|---|---|
| **Lusion** | `https://lusion.co/` | Full WebGL rendered inside a rounded dark stage over an off-white surround with glossy 3D primitives, `+` registration crosshairs, vertical scroll progress rail, and oversized geometric typography. | **Adopt:** Framed rounded 3D stage, `+` technical registration ticks, thin edge scroll-progress bar, high-contrast specular lighting over matte surfaces, subtle pointer parallax. |
| **Bruno Simon** | `https://bruno-simon.com/` | Full-screen `<canvas>` with DOM triggers, but stalled on a solid dark background after ~8s in webview. | **Avoid:** Heavy blocking initial scene load before showing any frame or content. |
| **Immersive Garden** | `https://immersive-g.com/` | Warm-stone preloader stalled at `32%` with 6 `<canvas>` elements hidden behind it. | **Avoid:** Percentage preloaders that trap visitors waiting for remote assets. |
| **Active Theory** | `https://activetheory.net/` | Preloader stalled at `/77`, then aborted on `reel-texture.mp4` / `reel.mp4` with a JS `TypeError`. | **Avoid:** Fragile external `.mp4` texture dependencies that break the entire canvas when aborted. |
| **Awwwards 3D** | `https://www.awwwards.com/websites/3d/` | Rendered showcase directory (`Koèsia`, `CDG Express`, `LUCERRÁ`, etc.) featuring warm studio stages and isometric architectural dioramas. | **Adopt:** Isometric cutaway diorama framing around a clear central hero subject. |
| **GSAP** | `https://gsap.com/` | Full motion landing page with oversized kinetic display typography, scroll-scrubbed phrase highlighting, alternating split rows with hairline dividers, and color-coded tool vignettes. | **Adopt:** Scroll-scrubbed word/phrase highlights, alternating 1-beat-per-row storytelling, `gsap.matchMedia('(prefers-reduced-motion: reduce)')`. |

## 2. Hero, 3D & Scroll Strategy for PardaSutra

- **Genuine Real-Time 3D WebGL (Option B — Explicitly Disclosed):** Rather than using a fragile prerecorded `.mp4` or mock video player, PardaSutra renders a **100% procedural Three.js WebGL 3D Poultry Brooding Shed Digital Twin** (`BroodingShed3D.tsx`) with **instant frame-1 rendering** and zero external asset downloads.
- **Physical Storytelling Inside the 3D Scene:**
  - *Parda* winter curtains with an opening north-east seam in **Zone B**
  - Glowing overhead brooder heater hood with warm amber radial falloff
  - **36 animated procedural chicks** exhibiting real thermal flocking (even foraging in `Normal`, huddling/clustering in Zone B in `Cold Draft Cluster`, dimmed under occluded camera in `CO Hazard`)
  - Animated icy-cyan **cold draft ribbons** curling in during `Cold Draft Cluster`
  - Rotating overhead **camera scan cone** (explicitly dimmed/occluded in `CO Hazard`)
  - **Independent wall-mounted gas safety beacon** pulsing emerald → urgent crimson **even when the camera is blinded**
- **Interactive Controls:** Orbit/zoom/touch, 4 camera presets (`Overview`, `Zone B Draft`, `Overhead Cam`, `Gas Beacon`), 3 live scenarios (`Normal`, `Cold Draft`, `CO Hazard`), Play/Pause orbit, Replay intro dolly, and Fullscreen toggle.
- **Performance & Accessibility:** `ResizeObserver`, capped DPR (`<= 2`), `IntersectionObserver` offscreen pause, explicit GPU `dispose()` on unmount, `prefers-reduced-motion` compliance, and graceful WebGL fallback UI.
