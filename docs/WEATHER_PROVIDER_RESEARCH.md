# Weather Provider Research — PardaSutra

| Provider | Coverage | Hourly / Daily | Warnings | Limits / Auth | License / Attribution |
|---|---|---|---|---|---|
| **Open-Meteo** *(Selected for Forecast)* | Global (incl. India) | 1h hourly & 5–16 day daily | No official IMD bulletins | Free non-commercial: 10,000 calls/day, 5,000/hr, **no API key** | CC-BY 4.0 attribution required (`https://open-meteo.com/`) |
| **India Meteorological Department (IMD)** *(Official Advisory Target)* | India (district & subdivision) | Official bulletins & maps | **Official Cold Wave (`ID 13`) & Cold Day (`ID 14`)** | Requires account registration at `https://api.imd.gov.in` | Official government terms |

## Integration Decision
- **Forecasts:** Open-Meteo (`backend/pardasutra/weather.py`) using configured farm coordinates (`Hisar, Haryana: 29.1492°N, 75.7217°E` default demo farm), with 15-minute in-memory cache and explicit `LIVE FORECAST` / `CACHED DATA` / `DEMO SCENARIO` badges.
- **Official Advisories:** Never fabricated. Because no IMD API credentials are configured locally, `/api/weather/advisories` honestly reports `NOT_CONFIGURED` with a direct link to `https://api.imd.gov.in`.
