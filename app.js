// Global Vibe & Radio — Application Logic

const RADIO_MIRRORS = [
  "https://de1.api.radio-browser.info",
  "https://at1.api.radio-browser.info",
  "https://nl1.api.radio-browser.info"
];

const COUNTRY_CURRENCY = {
  US: "USD", GB: "GBP", UK: "GBP", JP: "JPY",
  FR: "EUR", DE: "EUR", IT: "EUR", ES: "EUR", NL: "EUR", BE: "EUR", AT: "EUR", PT: "EUR", IE: "EUR", FI: "EUR", GR: "EUR",
  TR: "TRY", KR: "KRW", BR: "BRL", CA: "CAD", AU: "AUD", IN: "INR", CH: "CHF", SE: "SEK", NO: "NOK", DK: "DKK",
  PL: "PLN", CZ: "CZK", MX: "MXN", SG: "SGD", HK: "HKD", NZ: "NZD", ZA: "ZAR", CN: "CNY", TH: "THB", ID: "IDR", MY: "MYR", PH: "PHP"
};

const STORAGE_KEYS = {
  FAV_STATIONS: "gvr_fav_stations_v1",
  SAVED_CITIES: "gvr_saved_cities_v1",
  LAST_CITY: "gvr_last_city_v1"
};

const state = {
  city: null,
  country: null,
  countryCode: null,
  stations: [],
  favorites: loadJSON(STORAGE_KEYS.FAV_STATIONS, []),
  savedCities: loadJSON(STORAGE_KEYS.SAVED_CITIES, []),
  activeTab: "browse",
  activeMood: "country",
  currentStation: null,
  currentIndex: -1,
  isPlaying: false,
  suggestedMood: "pop",
  autoSkipCount: 0
};

// DOM Elements
const els = {
  searchForm: document.getElementById("search-form"),
  cityInput: document.getElementById("city-input"),
  cityPresets: document.getElementById("city-presets"),
  savedCitiesWrap: document.getElementById("saved-cities-wrap"),
  savedCities: document.getElementById("saved-cities"),
  cityName: document.getElementById("city-name"),
  countryName: document.getElementById("country-name"),
  saveCityBtn: document.getElementById("save-city-btn"),
  dayNightBadge: document.getElementById("day-night-badge"),
  weatherEmoji: document.getElementById("weather-emoji"),
  temperature: document.getElementById("temperature"),
  weatherDesc: document.getElementById("weather-desc"),
  windSpeed: document.getElementById("wind-speed"),
  vibeLabel: document.getElementById("vibe-label"),
  suggestedMoodBtn: document.getElementById("suggested-mood-btn"),
  weatherParticles: document.getElementById("weather-particles"),
  fxDate: document.getElementById("fx-date"),
  fxRates: document.getElementById("fx-rates"),
  stationsHeading: document.getElementById("stations-heading"),
  stationsSubheading: document.getElementById("stations-subheading"),
  tabBrowse: document.getElementById("tab-browse"),
  tabFavorites: document.getElementById("tab-favorites"),
  favCount: document.getElementById("fav-count"),
  moodBar: document.getElementById("mood-bar"),
  stationList: document.getElementById("station-list"),
  eqBars: document.getElementById("eq-bars"),
  playerStationName: document.getElementById("player-station-name"),
  playerStationMeta: document.getElementById("player-station-meta"),
  playBtn: document.getElementById("play-btn"),
  playIcon: document.getElementById("play-icon"),
  pauseIcon: document.getElementById("pause-icon"),
  prevBtn: document.getElementById("prev-btn"),
  nextBtn: document.getElementById("next-btn"),
  muteBtn: document.getElementById("mute-btn"),
  volumeSlider: document.getElementById("volume-slider"),
  audio: document.getElementById("radio-audio")
};

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

// Weather Code Mapping (WMO)
function interpretWeather(code, isDay) {
  let desc = "Clear sky";
  let emoji = isDay ? "☀️" : "🌙";
  let theme = isDay ? "theme-sunny" : "theme-night";
  let vibe = isDay ? "Sunny" : "Night Glow";
  let mood = isDay ? "pop" : "lofi";
  let particleType = isDay ? "none" : "stars";

  if (code === 0) {
    desc = isDay ? "Clear sky" : "Clear night";
  } else if (code >= 1 && code <= 3) {
    desc = code === 1 ? "Mainly clear" : code === 2 ? "Partly cloudy" : "Overcast";
    emoji = isDay ? "⛅" : "☁️";
    theme = isDay ? "theme-cloudy" : "theme-night";
    vibe = isDay ? "Cloudy" : "Midnight Clouds";
    mood = "chill";
    particleType = isDay ? "none" : "stars";
  } else if (code === 45 || code === 48) {
    desc = "Foggy";
    emoji = "🌫️";
    theme = "theme-cloudy";
    vibe = "Misty";
    mood = "jazz";
    particleType = "none";
  } else if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    desc = code <= 57 ? "Light drizzle" : "Rain showers";
    emoji = "🌧️";
    theme = "theme-rain";
    vibe = "Rainy";
    mood = "lofi";
    particleType = "rain";
  } else if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    desc = "Snowfall";
    emoji = "❄️";
    theme = "theme-snow";
    vibe = "Snowy";
    mood = "classical";
    particleType = "snow";
  } else if (code >= 95) {
    desc = "Thunderstorm";
    emoji = "⛈️";
    theme = "theme-storm";
    vibe = "Stormy";
    mood = "electronic";
    particleType = "rain";
  }

  return { desc, emoji, theme, vibe, mood, particleType };
}

function applyTheme(weatherInfo, isDay) {
  document.body.className = weatherInfo.theme;
  els.dayNightBadge.textContent = isDay ? "Day" : "Night";
  els.weatherEmoji.textContent = weatherInfo.emoji;
  els.weatherDesc.textContent = weatherInfo.desc;
  els.vibeLabel.textContent = weatherInfo.vibe;
  state.suggestedMood = weatherInfo.mood;
  els.suggestedMoodBtn.textContent = weatherInfo.mood;
  renderParticles(weatherInfo.particleType);
}

function renderParticles(type) {
  els.weatherParticles.innerHTML = "";
  if (type === "none") return;

  const count = type === "rain" ? 45 : type === "snow" ? 32 : 40;
  const frag = document.createDocumentFragment();

  for (let i = 0; i < count; i++) {
    const el = document.createElement("div");
    if (type === "rain") {
      el.className = "rain-drop";
      el.style.left = `${Math.random() * 100}%`;
      el.style.animationDuration = `${0.6 + Math.random() * 0.6}s`;
      el.style.animationDelay = `${Math.random() * 1.5}s`;
    } else if (type === "snow") {
      el.className = "snow-flake";
      el.style.left = `${Math.random() * 100}%`;
      const size = 3 + Math.random() * 4;
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.animationDuration = `${4 + Math.random() * 4}s`;
      el.style.animationDelay = `${Math.random() * 4}s`;
    } else {
      el.className = "star-dot";
      el.style.left = `${Math.random() * 100}%`;
      el.style.top = `${Math.random() * 65}%`;
      el.style.animationDelay = `${Math.random() * 3}s`;
    }
    frag.appendChild(el);
  }
  els.weatherParticles.appendChild(frag);
}

// Fetch City + Weather + Radio + FX
async function loadCity(cityQuery) {
  const query = cityQuery.trim();
  if (!query) return;

  els.weatherDesc.textContent = "Fetching city & weather...";
  els.stationList.innerHTML = `<div class="empty-state">Loading stations for ${escapeHTML(query)}...</div>`;

  try {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`
    );
    if (!geoRes.ok) throw new Error("Geocoding failed");
    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      els.weatherDesc.textContent = `City "${query}" not found`;
      els.stationList.innerHTML = `<div class="empty-state">No city matched "${escapeHTML(query)}". Try another city name.</div>`;
      return;
    }

    const place = geoData.results[0];
    state.city = place.name;
    state.country = place.country || "Unknown";
    state.countryCode = place.country_code || "";

    saveJSON(STORAGE_KEYS.LAST_CITY, state.city);
    els.cityName.textContent = state.city;
    els.countryName.textContent = state.country;
    updatePresetHighlight(state.city);
    updateSaveCityButton();

    // Fetch Weather & FX in parallel, and Stations
    await Promise.all([
      fetchWeather(place.latitude, place.longitude),
      fetchExchangeRates(state.countryCode),
      fetchStationsForCurrentMode()
    ]);
  } catch (err) {
    console.error(err);
    els.weatherDesc.textContent = "Unable to load weather data";
  }
}

async function fetchWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m,is_day`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Weather fetch failed");
  const data = await res.json();
  const cur = data.current;

  els.temperature.textContent = `${Math.round(cur.temperature_2m)}°C`;
  els.windSpeed.textContent = `${Math.round(cur.wind_speed_10m)} km/h`;

  const info = interpretWeather(cur.weather_code, cur.is_day === 1);
  applyTheme(info, cur.is_day === 1);
}

async function fetchExchangeRates(countryCode) {
  const localCurrency = COUNTRY_CURRENCY[countryCode?.toUpperCase()] || null;
  const baseSymbols = ["EUR", "GBP", "JPY", "CAD"];
  if (localCurrency && localCurrency !== "USD" && !baseSymbols.includes(localCurrency)) {
    baseSymbols.unshift(localCurrency);
  }
  const symbols = baseSymbols.slice(0, 4).join(",");

  try {
    const res = await fetch(`https://api.frankfurter.dev/v1/latest?base=USD&symbols=${symbols}`);
    if (!res.ok) throw new Error("FX fetch failed");
    const data = await res.json();

    els.fxDate.textContent = data.date || "Live";
    const entries = Object.entries(data.rates || {});
    if (entries.length === 0) {
      els.fxRates.innerHTML = `<div class="fx-skeleton">No rates available</div>`;
      return;
    }

    els.fxRates.innerHTML = entries
      .map(([code, rate]) => {
        const isLocal = code === localCurrency;
        return `
          <div class="fx-item ${isLocal ? "highlight" : ""}">
            <span class="fx-code">1 USD → ${code}${isLocal ? " (Local)" : ""}</span>
            <span class="fx-val">${Number(rate).toFixed(code === "JPY" || code === "KRW" ? 1 : 3)}</span>
          </div>
        `;
      })
      .join("");
  } catch {
    els.fxRates.innerHTML = `<div class="fx-skeleton">Exchange rates unavailable</div>`;
  }
}

async function fetchFromRadioMirrors(path) {
  for (const base of RADIO_MIRRORS) {
    try {
      const res = await fetch(`${base}${path}`);
      if (res.ok) return await res.json();
    } catch {
      // Try next mirror
    }
  }
  throw new Error("All Radio Browser mirrors failed");
}

async function fetchStationsForCurrentMode() {
  if (state.activeTab === "favorites") {
    renderStations();
    return;
  }

  els.stationList.innerHTML = `<div class="empty-state">Tuning into live stations...</div>`;

  try {
    let rawStations = [];
    if (state.activeMood === "country") {
      const countryParam = encodeURIComponent(state.country || "Bangladesh");
      rawStations = await fetchFromRadioMirrors(
        `/json/stations/bycountry/${countryParam}?limit=40&hidebroken=true&order=clickcount&reverse=true`
      );
      els.stationsHeading.textContent = `Live in ${state.country}`;
      els.stationsSubheading.textContent = "Top HTTPS-verified stations from this country";
    } else {
      const tagParam = encodeURIComponent(state.activeMood);
      rawStations = await fetchFromRadioMirrors(
        `/json/stations/bytag/${tagParam}?limit=40&hidebroken=true&order=clickcount&reverse=true`
      );
      els.stationsHeading.textContent = `${capitalize(state.activeMood)} Radio`;
      els.stationsSubheading.textContent = "Curated global HTTPS streams by mood & genre";
    }

    // Filter HTTPS streams to avoid Mixed Content errors on HTTPS hosting
    const httpsStations = rawStations
      .filter((s) => s.url_resolved && s.url_resolved.startsWith("https://"))
      .slice(0, 25);

    state.stations = httpsStations;
    renderStations();
  } catch (err) {
    console.error(err);
    els.stationList.innerHTML = `<div class="empty-state">Could not reach Radio Browser servers. Please try again.</div>`;
  }
}

function getVisibleList() {
  return state.activeTab === "favorites" ? state.favorites : state.stations;
}

function renderStations() {
  const list = getVisibleList();
  els.favCount.textContent = state.favorites.length;

  if (state.activeTab === "favorites") {
    els.stationsHeading.textContent = "Favorite Stations";
    els.stationsSubheading.textContent = "Saved locally in your browser";
  }

  if (!list || list.length === 0) {
    els.stationList.innerHTML =
      state.activeTab === "favorites"
        ? `<div class="empty-state">No favorite stations yet. Click the heart icon on any station to save it!</div>`
        : `<div class="empty-state">No HTTPS stations found for this selection. Try another mood or city.</div>`;
    return;
  }

  els.stationList.innerHTML = list
    .map((station, idx) => {
      const isPlaying = state.currentStation && state.currentStation.stationuuid === station.stationuuid;
      const isFav = state.favorites.some((f) => f.stationuuid === station.stationuuid);
      const tags = station.tags ? station.tags.split(",").slice(0, 3).join(" • ") : station.country || "Live Radio";
      const bitrate = station.bitrate > 0 ? `${station.bitrate} kbps` : "Live";

      return `
        <div class="station-card ${isPlaying ? "playing" : ""}" data-index="${idx}" role="listitem" tabindex="0">
          <div class="station-left">
            <div class="station-avatar">
              ${
                station.favicon && station.favicon.startsWith("https://")
                  ? `<img src="${escapeHTML(station.favicon)}" alt="" loading="lazy" onerror="this.remove(); this.parentElement.textContent='📻';" />`
                  : "📻"
              }
            </div>
            <div class="station-info">
              <div class="station-name">${escapeHTML(station.name || "Unnamed Station")}</div>
              <div class="station-tags">${escapeHTML(tags)}${station.country ? ` • ${escapeHTML(station.country)}` : ""}</div>
            </div>
          </div>
          <div class="station-right">
            <span class="bitrate-pill">${bitrate}</span>
            <button type="button" class="fav-btn ${isFav ? "active" : ""}" data-uuid="${escapeHTML(station.stationuuid)}" aria-label="Toggle favorite" title="Toggle favorite">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}

// Audio Player Controls
function playStationAt(index) {
  const list = getVisibleList();
  if (!list || list.length === 0) return;

  const safeIdx = ((index % list.length) + list.length) % list.length;
  const station = list[safeIdx];

  state.currentStation = station;
  state.currentIndex = safeIdx;

  els.playerStationName.textContent = station.name || "Live Station";
  els.playerStationMeta.textContent = `Connecting • ${station.country || "Global"}`;

  els.audio.src = station.url_resolved;
  els.audio.volume = Number(els.volumeSlider.value);

  els.audio
    .play()
    .then(() => {
      state.isPlaying = true;
      state.autoSkipCount = 0;
      updatePlayerUI();
      els.playerStationMeta.textContent = `Live • ${station.country || "Global"}${station.bitrate ? ` • ${station.bitrate} kbps` : ""}`;
    })
    .catch(() => {
      handleStreamError();
    });

  renderStations();
}

function handleStreamError() {
  const list = getVisibleList();
  if (!list || list.length === 0) return;

  if (state.autoSkipCount < Math.min(4, list.length - 1)) {
    state.autoSkipCount += 1;
    els.playerStationMeta.textContent = "Stream offline — skipping to next...";
    setTimeout(() => {
      playStationAt(state.currentIndex + 1);
    }, 600);
  } else {
    state.isPlaying = false;
    state.autoSkipCount = 0;
    updatePlayerUI();
    els.playerStationMeta.textContent = "Stream unavailable — please pick another station";
  }
}

function togglePlayPause() {
  if (!state.currentStation) {
    const list = getVisibleList();
    if (list.length > 0) playStationAt(0);
    return;
  }

  if (els.audio.paused) {
    els.audio.play().then(() => {
      state.isPlaying = true;
      updatePlayerUI();
    }).catch(handleStreamError);
  } else {
    els.audio.pause();
    state.isPlaying = false;
    updatePlayerUI();
  }
}

function updatePlayerUI() {
  els.playIcon.classList.toggle("hidden", state.isPlaying);
  els.pauseIcon.classList.toggle("hidden", !state.isPlaying);
  els.eqBars.classList.toggle("active", state.isPlaying);
}

// Favorites & Saved Cities
function toggleFavorite(uuid) {
  const idx = state.favorites.findIndex((f) => f.stationuuid === uuid);
  if (idx >= 0) {
    state.favorites.splice(idx, 1);
  } else {
    const found = state.stations.find((s) => s.stationuuid === uuid);
    if (found) state.favorites.unshift(found);
  }
  saveJSON(STORAGE_KEYS.FAV_STATIONS, state.favorites);
  renderStations();
}

function toggleSaveCity() {
  if (!state.city) return;
  const idx = state.savedCities.findIndex((c) => c.toLowerCase() === state.city.toLowerCase());
  if (idx >= 0) {
    state.savedCities.splice(idx, 1);
  } else {
    state.savedCities.unshift(state.city);
  }
  saveJSON(STORAGE_KEYS.SAVED_CITIES, state.savedCities);
  updateSaveCityButton();
  renderSavedCities();
}

function updateSaveCityButton() {
  if (!state.city) return;
  const isSaved = state.savedCities.some((c) => c.toLowerCase() === state.city.toLowerCase());
  els.saveCityBtn.classList.toggle("saved", isSaved);
}

function renderSavedCities() {
  if (state.savedCities.length === 0) {
    els.savedCitiesWrap.classList.add("hidden");
    return;
  }
  els.savedCitiesWrap.classList.remove("hidden");
  els.savedCities.innerHTML = state.savedCities
    .map(
      (city) =>
        `<button type="button" class="chip ${state.city?.toLowerCase() === city.toLowerCase() ? "active" : ""}" data-city="${escapeHTML(city)}">★ ${escapeHTML(city)}</button>`
    )
    .join("");
}

function updatePresetHighlight(cityName) {
  document.querySelectorAll("#city-presets .chip, #saved-cities .chip").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.city?.toLowerCase() === cityName.toLowerCase());
  });
}

// Helpers
function escapeHTML(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// Event Listeners
els.searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const val = els.cityInput.value.trim();
  if (val) {
    loadCity(val);
    els.cityInput.blur();
  }
});

els.cityPresets.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-city]");
  if (btn) {
    els.cityInput.value = "";
    loadCity(btn.dataset.city);
  }
});

els.savedCities.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-city]");
  if (btn) {
    els.cityInput.value = "";
    loadCity(btn.dataset.city);
  }
});

els.saveCityBtn.addEventListener("click", toggleSaveCity);

els.suggestedMoodBtn.addEventListener("click", () => {
  state.activeTab = "browse";
  state.activeMood = state.suggestedMood;
  updateTabUI();
  updateMoodChips();
  fetchStationsForCurrentMode();
});

els.moodBar.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-mood]");
  if (!btn) return;
  state.activeTab = "browse";
  state.activeMood = btn.dataset.mood;
  updateTabUI();
  updateMoodChips();
  fetchStationsForCurrentMode();
});

function updateMoodChips() {
  els.moodBar.querySelectorAll(".mood-chip").forEach((chip) => {
    chip.classList.toggle("active", chip.dataset.mood === state.activeMood);
  });
}

function updateTabUI() {
  els.tabBrowse.classList.toggle("active", state.activeTab === "browse");
  els.tabFavorites.classList.toggle("active", state.activeTab === "favorites");
  els.moodBar.classList.toggle("hidden", state.activeTab === "favorites");
}

els.tabBrowse.addEventListener("click", () => {
  state.activeTab = "browse";
  updateTabUI();
  renderStations();
});

els.tabFavorites.addEventListener("click", () => {
  state.activeTab = "favorites";
  updateTabUI();
  renderStations();
});

els.stationList.addEventListener("click", (e) => {
  const favBtn = e.target.closest(".fav-btn");
  if (favBtn) {
    e.stopPropagation();
    toggleFavorite(favBtn.dataset.uuid);
    return;
  }
  const card = e.target.closest(".station-card");
  if (card) {
    playStationAt(Number(card.dataset.index));
  }
});

els.playBtn.addEventListener("click", togglePlayPause);
els.prevBtn.addEventListener("click", () => playStationAt(state.currentIndex - 1));
els.nextBtn.addEventListener("click", () => playStationAt(state.currentIndex + 1));

els.volumeSlider.addEventListener("input", (e) => {
  els.audio.volume = Number(e.target.value);
  els.audio.muted = false;
});

els.muteBtn.addEventListener("click", () => {
  els.audio.muted = !els.audio.muted;
  els.muteBtn.style.opacity = els.audio.muted ? "0.5" : "1";
});

els.audio.addEventListener("error", handleStreamError);
els.audio.addEventListener("pause", () => {
  state.isPlaying = false;
  updatePlayerUI();
});
els.audio.addEventListener("play", () => {
  state.isPlaying = true;
  updatePlayerUI();
});

// Initialize App
renderSavedCities();
els.favCount.textContent = state.favorites.length;
const initialCity = loadJSON(STORAGE_KEYS.LAST_CITY, "Dhaka");
loadCity(initialCity);
