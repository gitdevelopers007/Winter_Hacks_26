"""Full Playwright E2E verification for PardaSutra v2 (10-route light-theme AgriTech SaaS)."""

from __future__ import annotations

import os
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / "docs" / "screenshots"
SHOTS.mkdir(parents=True, exist_ok=True)
PORT = 8781
BASE = f"http://127.0.0.1:{PORT}"


def wait_ready(timeout: float = 20.0) -> None:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"{BASE}/api/health", timeout=2) as resp:
                if resp.status == 200:
                    return
        except Exception:
            time.sleep(0.35)
    raise RuntimeError(f"Server did not become ready on {BASE}")


def launch_browser(p):
    for ch in ("chrome", "msedge", None):
        try:
            kwargs = {"headless": True}
            if ch:
                kwargs["channel"] = ch
            return p.chromium.launch(**kwargs)
        except Exception:
            continue
    raise RuntimeError("No Chromium/Chrome/Edge browser available for Playwright")


def main() -> None:
    env = os.environ.copy()
    env["PYTHONPATH"] = str(ROOT / "backend")
    env["PARDASUTRA_AWS_MODE"] = "moto"
    spool_tmp = ROOT / "backend" / "data" / "e2e_spool.db"
    env["PARDASUTRA_SPOOL_DB"] = str(spool_tmp)
    if spool_tmp.exists():
        spool_tmp.unlink()

    proc = subprocess.Popen(
        [
            str(ROOT / ".venv" / "Scripts" / "python.exe"),
            "-m",
            "uvicorn",
            "pardasutra.api:create_app",
            "--factory",
            "--host",
            "127.0.0.1",
            "--port",
            str(PORT),
        ],
        cwd=str(ROOT / "backend"),
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    console_errors: list[str] = []
    page_errors: list[str] = []

    try:
        wait_ready()
        with sync_playwright() as p:
            browser = launch_browser(p)
            context = browser.new_context(viewport={"width": 1440, "height": 900})
            page = context.new_page()
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on("pageerror", lambda err: page_errors.append(str(err)))

            # 1. Landing page — Repositioned 14-section platform & Real-Time 3D Farm
            page.goto(f"{BASE}/", wait_until="domcontentloaded")
            page.wait_for_selector("text=Stay ahead of what comes next.")
            page.wait_for_timeout(1200)
            page.screenshot(path=str(SHOTS / "v6_landing_hero.png"), full_page=False)
            page.screenshot(path=str(SHOTS / "v2_landing.png"), full_page=True)

            # Switch 3D scenario to CO leak (independent gas beacon + occluded camera)
            page.locator("button:has-text('CO leak')").click()
            page.wait_for_timeout(900)
            page.screenshot(path=str(SHOTS / "v3_3d_co_leak.png"), full_page=False)

            # Verify Overhead cam & Gas beacon camera presets
            page.locator("button:has-text('Cold draft')").click()
            page.locator("button:has-text('Overhead cam')").click()
            page.wait_for_timeout(900)
            page.screenshot(path=str(SHOTS / "v4_3d_overhead.png"), full_page=False)

            page.locator("button:has-text('Gas beacon')").click()
            page.wait_for_timeout(900)
            page.screenshot(path=str(SHOTS / "v4_3d_gas_sensor.png"), full_page=False)

            # 2. Dashboard
            page.goto(f"{BASE}/dashboard", wait_until="domcontentloaded")
            page.wait_for_selector("text=Farm Overview")
            page.wait_for_timeout(600)
            page.screenshot(path=str(SHOTS / "v2_dashboard.png"), full_page=True)

            # 3. Live Monitoring
            page.goto(f"{BASE}/monitoring", wait_until="domcontentloaded")
            page.wait_for_selector("text=Live Monitoring")
            page.wait_for_timeout(700)
            page.screenshot(path=str(SHOTS / "v2_monitoring.png"), full_page=True)

            # 4. Zones, Analytics, Environment
            for route, marker in [
                ("/zones", "Farm Zones"),
                ("/analytics", "Behaviour Analytics"),
                ("/environment", "Environmental Monitoring"),
            ]:
                page.goto(f"{BASE}{route}", wait_until="domcontentloaded")
                page.wait_for_selector(f"text={marker}")
                page.wait_for_timeout(400)

            # 5. Alerts & Incident lifecycle + Escalation
            page.goto(f"{BASE}/alerts", wait_until="domcontentloaded")
            page.wait_for_selector("text=Alerts & Incident Management")
            page.wait_for_timeout(400)
            ack_btns = page.locator("button:has-text('Acknowledge')")
            if ack_btns.count() > 0:
                ack_btns.first.click()
                page.wait_for_timeout(300)
            esc_btn = page.locator("button:has-text('Start Escalation')").first
            esc_btn.click()
            page.wait_for_timeout(400)
            page.wait_for_selector("text=WAITING_FOR_ACK")
            page.screenshot(path=str(SHOTS / "v2_alerts.png"), full_page=True)

            # 6. Devices, Reports (CSV link), Settings
            page.goto(f"{BASE}/devices", wait_until="domcontentloaded")
            page.wait_for_selector("text=Devices & Sensors")
            page.goto(f"{BASE}/reports", wait_until="domcontentloaded")
            page.wait_for_selector("text=Export CSV")
            href = page.locator("a:has-text('Export CSV')").get_attribute("href")
            assert href and "/api/reports/export.csv" in href, f"Unexpected CSV href: {href}"
            page.goto(f"{BASE}/settings", wait_until="domcontentloaded")
            page.wait_for_selector("text=AWS Integration Matrix")
            page.wait_for_timeout(300)
            page.screenshot(path=str(SHOTS / "v2_settings.png"), full_page=True)

            # 6b. Weather Intelligence (/weather) & Mobile Companion (/mobile-preview)
            page.goto(f"{BASE}/weather", wait_until="domcontentloaded")
            page.wait_for_selector("text=Weather Intelligence & Early Warning")
            page.wait_for_timeout(800)
            page.screenshot(path=str(SHOTS / "v5_weather.png"), full_page=True)

            page.goto(f"{BASE}/mobile-preview", wait_until="domcontentloaded")
            page.wait_for_selector("text=Mobile Companion Experience")
            page.locator("button:has-text('Weather pre-alert (overnight cold)')").click()
            page.wait_for_timeout(700)
            page.screenshot(path=str(SHOTS / "v5_mobile_preview.png"), full_page=False)

            # 7. Mobile viewport overflow check on BOTH / and /dashboard
            mob_ctx = browser.new_context(viewport={"width": 390, "height": 844})
            mob = mob_ctx.new_page()
            mob.on("console", lambda msg: console_errors.append(f"[mobile] {msg.text}") if msg.type == "error" else None)
            mob.on("pageerror", lambda err: page_errors.append(f"[mobile] {err}"))
            mob.goto(f"{BASE}/", wait_until="domcontentloaded")
            mob.wait_for_selector("text=Stay ahead of what comes next.")
            mob.wait_for_timeout(900)
            mob_lp_overflow = mob.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 2")
            mob.screenshot(path=str(SHOTS / "v2_mobile_landing.png"), full_page=True)
            assert not mob_lp_overflow, "Mobile landing page has horizontal overflow!"

            mob.goto(f"{BASE}/dashboard", wait_until="domcontentloaded")
            mob.wait_for_selector("text=Farm Overview")
            mob.wait_for_timeout(500)
            overflow = mob.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 2")
            mob.screenshot(path=str(SHOTS / "v2_mobile_dashboard.png"), full_page=True)
            assert not overflow, "Mobile dashboard has horizontal overflow!"

            mob_ctx.close()
            context.close()
            browser.close()

        assert not console_errors, f"Console errors: {console_errors}"
        assert not page_errors, f"Page errors: {page_errors}"
        print("E2E_PASS: All 10 routes, alert lifecycle, SFN escalation, CSV link, mobile overflow=0, console_errors=0")
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()
        if spool_tmp.exists():
            try:
                spool_tmp.unlink()
            except OSError:
                pass


if __name__ == "__main__":
    main()
