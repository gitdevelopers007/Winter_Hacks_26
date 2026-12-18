"""End-to-end Playwright browser test for PardaSutra Farmer Console."""

from __future__ import annotations

import subprocess
import time
from pathlib import Path
from urllib.request import urlopen

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = ROOT / "backend"
VENV_PYTHON = ROOT / ".venv" / "Scripts" / "python.exe"
SCREENSHOT_DIR = ROOT / "docs" / "screenshots"
PORT = 8770
BASE_URL = f"http://127.0.0.1:{PORT}"


def _wait_ready(url: str, timeout_s: float = 20.0) -> None:
    deadline = time.monotonic() + timeout_s
    while time.monotonic() < deadline:
        try:
            with urlopen(f"{url}/api/health", timeout=1.5) as resp:
                if resp.status == 200:
                    return
        except Exception:
            time.sleep(0.25)
    raise TimeoutError(f"Server did not start at {url}")


def main() -> None:
    SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
    proc = subprocess.Popen(
        [str(VENV_PYTHON), "-m", "uvicorn", "pardasutra.api:app", "--host", "127.0.0.1", "--port", str(PORT)],
        cwd=str(BACKEND_DIR),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    console_errors: list[str] = []
    page_errors: list[str] = []

    try:
        _wait_ready(BASE_URL)
        with sync_playwright() as p:
            browser = None
            for channel in ("chrome", "msedge", None):
                try:
                    kwargs = {"headless": True, "channel": channel} if channel else {"headless": True}
                    browser = p.chromium.launch(**kwargs)
                    break
                except Exception:
                    continue
            if browser is None:
                raise RuntimeError("No Playwright browser available")
            page = browser.new_page(viewport={"width": 1440, "height": 960})
            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: page_errors.append(str(e)))

            # 1. Initial cold draft Z2 precursor + annotated OpenCV heatmap
            page.goto(BASE_URL, wait_until="domcontentloaded")
            page.wait_for_selector("text=Cold-Related Clustering Precursor", timeout=15000)
            page.screenshot(path=str(SCREENSHOT_DIR / "01_cold_draft_z2_alert.png"), full_page=True)

            # 2. Benign feeding rush -> MUST suppress false alarm (ALL CLEAR!)
            page.select_option('[data-testid="scenario-select"]', "benign_feed_rush")
            page.wait_for_selector("text=ALL CLEAR", timeout=15000)
            page.screenshot(path=str(SCREENSHOT_DIR / "02_benign_feed_rush_suppressed.png"), full_page=True)

            # 3. Camera occluded + CO leak 55 ppm -> CRITICAL independent alarm + Step Functions escalation
            page.select_option('[data-testid="scenario-select"]', "occluded_camera_co")
            page.wait_for_selector("text=CRITICAL CO GAS", timeout=15000)
            page.click('[data-testid="btn-esc-CO_HAZARD"]')
            page.wait_for_selector('[data-testid="btn-esc-timeout"]', timeout=15000)
            page.click('[data-testid="btn-esc-timeout"]')
            page.wait_for_selector("text=ESCALATED_TO_OWNER", timeout=15000)
            page.click('[data-testid="btn-esc-ack"]')
            page.wait_for_selector("text=ACKNOWLEDGED", timeout=15000)
            page.screenshot(path=str(SCREENSHOT_DIR / "03_occluded_co_and_sfn_escalation.png"), full_page=True)

            # 4. Hindi toggle + Offline Spool capture BEFORE replay -> Replay note
            page.click('[data-testid="btn-lang"]')
            page.wait_for_selector("text=गंभीर CO गैस खतरा", timeout=10000)
            page.click('[data-testid="btn-toggle-network"]')
            page.wait_for_selector("text=ऑफ़लाइन मोड", timeout=10000)
            page.wait_for_timeout(400)
            page.screenshot(path=str(SCREENSHOT_DIR / "04_hindi_and_offline_spool.png"), full_page=True)
            page.click('[data-testid="btn-replay"]')
            page.wait_for_selector('[data-testid="replay-note"]', timeout=10000)

            browser.close()

        assert console_errors == [], f"Console errors: {console_errors}"
        assert page_errors == [], f"Page errors: {page_errors}"
        print("E2E_PARDASUTRA_PASSED: All 4 workflows & 4 screenshots verified with 0 errors!")
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()


if __name__ == "__main__":
    main()
