# Mobile Companion UX & Weather Design Research

- **Approach:** Web-based interactive smartphone prototype at `/mobile-preview` inside the existing PardaSutra React app (explicitly **not** a native Android/iOS build).
- **Design References:** Apple Human Interface Guidelines (bottom 5-tab bar, clear hierarchy), Material Design 3 (high-contrast status pills & touch targets), Apple Weather / AccuWeather (prominent overnight minimums & compact prep checklist), and PardaSutra's existing warm-stone + deep botanical forest (`#165330`) palette.
- **Shared State:** Mobile preview and desktop dashboard read/write the **exact same backend alert & notification store**, so acknowledging an alert on the phone immediately updates the desktop badge and inbox.
- **Honest Notification States:** `In-app: Connected`, `Email/SMS (AWS SNS): Requires setup`, `Mobile push: Demo preview only`, `WhatsApp: Not configured`.
