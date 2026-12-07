# Global Vibe & Radio

A weather-adaptive live world radio dashboard built with zero-auth, CORS-enabled public APIs.

## Features
- **City Search & Quick Presets:** Search any city worldwide or jump between presets (`Dhaka`, `Tokyo`, `London`, `Paris`, `New York`, `Istanbul`, `Seoul`, `Rio`).
- **Weather-Adaptive Dynamic UI:** Automatically adapts background gradients, ambient particles (rain, snow, stars), and mood suggestions based on Open-Meteo `weather_code` and `is_day`.
- **Live Radio Browser & Player:** Streams HTTPS-verified stations from Radio Browser with Play/Pause, Next/Previous, Volume/Mute, animated equalizer, and automatic skip if a stream is offline.
- **Mood & Genre Filters:** Filter by `Country Top`, `Lofi`, `Jazz`, `Chill`, `Pop`, `Classical`, `Electronic`, and `News`.
- **Travel Mode:** Displays live USD exchange rates via the Frankfurter API.
- **Favorites (`localStorage`):** Save favorite stations and cities locally in the browser without login.

## APIs Used
- [Open-Meteo Geocoding & Weather Forecast API](https://open-meteo.com/)
- [Radio Browser API](https://www.radio-browser.info/)
- [Frankfurter Currency API](https://www.frankfurter.dev/)
