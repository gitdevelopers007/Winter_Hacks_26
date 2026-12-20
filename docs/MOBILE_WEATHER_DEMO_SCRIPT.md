# Mobile Companion & Weather Intelligence — Demo Script

1. **Desktop Dashboard (`/dashboard`)**: Show farm status, Zone B cold draft risk (`25.8°C`), and new **`Weather Intelligence`** & **`Explore Mobile App`** buttons.
2. **Weather Intelligence (`/weather`)**: Show the `LIVE FORECAST` / `DEMO SCENARIO` badge, farm coordinates (Hisar, Haryana demo), clear separation between **PardaSutra Weather Risk Assessment** and **Official IMD Advisories (`NOT_CONFIGURED`)**, hourly forecast chart, and 5-day forecast.
3. **Trigger Cold-Weather Pre-alert**: Click **`Upcoming cold weather`** in the demo controller → creates a preventive `WEATHER_PRE_ALERT`.
4. **Mobile Companion Experience (`/mobile-preview`)**: Open the smartphone preview, switch across **`Home`**, **`Monitor`**, **`Weather`**, **`Alerts`**, and **`Settings`**.
5. **Simulated Push Notification**: Click **`Weather pre-alert (overnight cold)`** → animated OS-style banner slides in inside the phone frame. Tap it → open detail → click **`Acknowledge alert`**.
6. **Desktop Sync & Independent CO**: Return to `/alerts` or `/dashboard` to show the acknowledged status synced. Trigger **`Critical CO alert (independent)`** to show gas safety firing independently of weather or camera.
