/* =============================================
   SkyPulse Weather App — Main JavaScript
   API: OpenWeatherMap (Free Tier)
   =============================================
   HOW TO USE:
   1. Get a free API key from https://openweathermap.org/api
   2. Replace "YOUR_API_KEY_HERE" below with your actual key
   3. Open index.html in a browser — you're done!
   ============================================= */

const API_KEY = "YOUR_API_KEY"; // 🔑 Replace with your OpenWeatherMap API key
const BASE_URL = "https://api.openweathermap.org/data/2.5";
const GEO_URL = "https://api.openweathermap.org/geo/1.0";

// ── DOM References ──────────────────────────────────
const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const errorBanner = document.getElementById("error-banner");
const errorMsg = document.getElementById("error-msg");
const loader = document.getElementById("loader");
const weatherContent = document.getElementById("weather-content");
const emptyState = document.getElementById("empty-state");

// Current weather elements
const cityNameEl = document.getElementById("city-name");
const countryDateEl = document.getElementById("country-date");
const weatherIconEl = document.getElementById("weather-icon");
const tempValueEl = document.getElementById("temp-value");
const weatherDescEl = document.getElementById("weather-desc");
const feelsLikeEl = document.getElementById("feels-like");
const humidityEl = document.getElementById("humidity");
const windSpeedEl = document.getElementById("wind-speed");
const visibilityEl = document.getElementById("visibility");
const sunriseEl = document.getElementById("sunrise");
const sunsetEl = document.getElementById("sunset");
const pressureEl = document.getElementById("pressure");
const uvIndexEl = document.getElementById("uv-index");
const forecastGrid = document.getElementById("forecast-grid");

// ── State ───────────────────────────────────────────
let currentCity = "";
let debounceTimer = null;

// ── Utility Functions ────────────────────────────────

/**
 * Format Unix timestamp to human-readable time (HH:MM AM/PM)
 * @param {number} unix - Unix timestamp in seconds
 * @param {number} timezoneOffset - Timezone offset in seconds
 */
function formatTime(unix, timezoneOffset = 0) {
  const date = new Date((unix + timezoneOffset) * 1000);
  const hours = date.getUTCHours();
  const minutes = date.getUTCMinutes().toString().padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  const h = hours % 12 || 12;
  return `${h}:${minutes} ${ampm}`;
}

/**
 * Format Unix timestamp to day name (Mon, Tue, etc.)
 * @param {number} unix - Unix timestamp in seconds
 */
function formatDay(unix) {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const date = new Date(unix * 1000);
  return days[date.getDay()];
}

/**
 * Get full date string
 */
function getFullDate() {
  const now = new Date();
  return now.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/**
 * Return OpenWeatherMap icon URL
 * @param {string} iconCode - e.g. "01d", "10n"
 */
function getIconUrl(iconCode) {
  return `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
}

/**
 * Apply dynamic background class based on weather condition
 * @param {string} conditionId - Weather condition ID
 * @param {string} iconCode - Icon code (ends with 'd' or 'n')
 */
function applyWeatherTheme(conditionId, iconCode) {
  const body = document.body;
  body.className = ""; // reset
  const isNight = iconCode && iconCode.endsWith("n");

  if (isNight) {
    body.classList.add("weather-night");
  } else if (conditionId >= 200 && conditionId < 600) {
    body.classList.add("weather-rainy");
  } else if (conditionId >= 600 && conditionId < 700) {
    body.classList.add("weather-snow");
  } else if (conditionId >= 700 && conditionId < 800) {
    body.classList.add("weather-cloudy");
  } else if (conditionId === 800) {
    body.classList.add("weather-sunny");
  } else {
    body.classList.add("weather-cloudy");
  }
}

// ── UI State Management ──────────────────────────────

function showLoader() {
  loader.classList.add("show");
  weatherContent.classList.remove("show");
  emptyState.style.display = "none";
  errorBanner.classList.remove("show");
}

function hideLoader() {
  loader.classList.remove("show");
}

function showError(message) {
  hideLoader();
  errorMsg.textContent = message;
  errorBanner.classList.add("show");
  weatherContent.classList.remove("show");
  emptyState.style.display = "none";
  setTimeout(() => errorBanner.classList.remove("show"), 4000);
}

function showWeather() {
  hideLoader();
  errorBanner.classList.remove("show");
  emptyState.style.display = "none";
  weatherContent.classList.add("show");
}

function showEmpty() {
  hideLoader();
  emptyState.style.display = "flex";
  weatherContent.classList.remove("show");
}

// ── API Calls ────────────────────────────────────────

/**
 * Get coordinates from city name using Geocoding API
 * @param {string} city
 * @returns {Promise<{lat, lon, name, country}>}
 */
async function getCoordinates(city) {
  const url = `${GEO_URL}/direct?q=${encodeURIComponent(city)}&limit=1&appid=${API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch coordinates.");
  const data = await res.json();
  if (!data.length) throw new Error(`City "${city}" not found. Try a different name.`);
  return { lat: data[0].lat, lon: data[0].lon, name: data[0].name, country: data[0].country };
}

/**
 * Fetch current weather by lat/lon
 */
async function getCurrentWeather(lat, lon) {
  const url = `${BASE_URL}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch current weather.");
  return res.json();
}

/**
 * Fetch 5-day / 3-hour forecast (free tier) and aggregate to daily
 * We use this + OneCall fallback strategy to maximize free tier value
 */
async function getForecast(lat, lon) {
  const url = `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch forecast.");
  return res.json();
}

/**
 * Attempt to fetch OneCall API 3.0 (requires subscription) or fall back to forecast endpoint
 * We parse the 5-day/3-hour forecast into daily summaries here.
 */
async function getOneCallData(lat, lon) {
  // Try OneCall 2.5 (free for older accounts, requires subscription for new accounts)
  try {
    const url = `${BASE_URL}/onecall?lat=${lat}&lon=${lon}&exclude=minutely,hourly,alerts&units=metric&appid=${API_KEY}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      if (data.daily && data.daily.length > 0) return { source: "onecall", data };
    }
  } catch (_) { /* fall through */ }
  return null;
}

// ── Aggregate Forecast to Daily ──────────────────────

/**
 * Aggregate 3-hour forecast list into daily summaries
 * @param {Array} list - forecast list items
 * @returns {Array} - Array of daily summaries {date, high, low, icon, desc, unix}
 */
function aggregateForecastToDaily(list) {
  const dayMap = {};

  list.forEach((item) => {
    const date = new Date(item.dt * 1000);
    const dateKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

    if (!dayMap[dateKey]) {
      dayMap[dateKey] = {
        unix: item.dt,
        high: item.main.temp_max,
        low: item.main.temp_min,
        icon: item.weather[0].icon,
        desc: item.weather[0].description,
        count: 1,
      };
    } else {
      dayMap[dateKey].high = Math.max(dayMap[dateKey].high, item.main.temp_max);
      dayMap[dateKey].low = Math.min(dayMap[dateKey].low, item.main.temp_min);
      dayMap[dateKey].count++;
      // Use midday icon if available
      const h = date.getHours();
      if (h >= 11 && h <= 14) {
        dayMap[dateKey].icon = item.weather[0].icon;
        dayMap[dateKey].desc = item.weather[0].description;
      }
    }
  });

  return Object.values(dayMap).slice(0, 7);
}

// ── Render Functions ─────────────────────────────────

/**
 * Render current weather data into the DOM
 */
function renderCurrentWeather(data, coordName) {
  const { main, weather, wind, visibility, sys, timezone } = data;
  const condition = weather[0];

  cityNameEl.textContent = coordName || data.name;
  countryDateEl.textContent = `${data.sys.country} · ${getFullDate()}`;
  weatherIconEl.src = getIconUrl(condition.icon);
  weatherIconEl.alt = condition.description;
  tempValueEl.textContent = Math.round(main.temp);
  weatherDescEl.textContent = condition.description;
  feelsLikeEl.textContent = `${Math.round(main.feels_like)}°C`;
  humidityEl.textContent = `${main.humidity}%`;
  windSpeedEl.textContent = `${(wind.speed * 3.6).toFixed(1)} km/h`;
  visibilityEl.textContent = `${(visibility / 1000).toFixed(1)} km`;
  sunriseEl.textContent = formatTime(sys.sunrise, timezone);
  sunsetEl.textContent = formatTime(sys.sunset, timezone);
  pressureEl.textContent = `${main.pressure} hPa`;
  uvIndexEl.textContent = "—"; // Requires OneCall API

  applyWeatherTheme(condition.id, condition.icon);
}

/**
 * Render the 7-day (or 5-day) forecast grid
 * @param {Array} days - Array of daily summaries
 * @param {number} todayUnix - Today's unix timestamp for comparison
 */
function renderForecast(days, todayUnix) {
  forecastGrid.innerHTML = "";

  const todayDate = new Date(todayUnix * 1000).toDateString();

  days.forEach((day, index) => {
    const date = new Date(day.unix * 1000);
    const isToday = date.toDateString() === todayDate || index === 0;

    const card = document.createElement("div");
    card.className = `forecast-day${isToday ? " today" : ""}`;
    card.innerHTML = `
      <p class="forecast-dow">${isToday ? "Today" : formatDay(day.unix)}</p>
      <img
        class="forecast-icon"
        src="${getIconUrl(day.icon)}"
        alt="${day.desc}"
        title="${day.desc}"
      />
      <p class="forecast-high">${Math.round(day.high)}°</p>
      <p class="forecast-low">${Math.round(day.low)}°</p>
      <p class="forecast-desc">${day.desc}</p>
    `;
    forecastGrid.appendChild(card);
  });
}

/**
 * Render from OneCall daily data (7 actual days)
 */
function renderOneCallForecast(daily) {
  forecastGrid.innerHTML = "";
  const today = new Date().toDateString();

  daily.slice(0, 7).forEach((day, index) => {
    const date = new Date(day.dt * 1000);
    const isToday = date.toDateString() === today;

    const card = document.createElement("div");
    card.className = `forecast-day${isToday ? " today" : ""}`;
    card.innerHTML = `
      <p class="forecast-dow">${isToday ? "Today" : formatDay(day.dt)}</p>
      <img
        class="forecast-icon"
        src="${getIconUrl(day.weather[0].icon)}"
        alt="${day.weather[0].description}"
        title="${day.weather[0].description}"
      />
      <p class="forecast-high">${Math.round(day.temp.max)}°</p>
      <p class="forecast-low">${Math.round(day.temp.min)}°</p>
      <p class="forecast-desc">${day.weather[0].description}</p>
    `;
    forecastGrid.appendChild(card);
  });

  // Update UV Index if available from OneCall
  if (daily[0] && daily[0].uvi !== undefined) {
    uvIndexEl.textContent = daily[0].uvi.toFixed(1);
  }
}

// ── Main Search Function ──────────────────────────────

async function searchCity(cityQuery) {
  const query = cityQuery.trim();
  if (!query) return;

  if (API_KEY === "YOUR_API_KEY_HERE") {
    showError("Please set your OpenWeatherMap API key in app.js before searching.");
    return;
  }

  showLoader();
  currentCity = query;

  try {
    // 1. Get coordinates
    const { lat, lon, name, country } = await getCoordinates(query);

    // 2. Fetch current weather + forecast in parallel
    const [current, forecastData, oneCallResult] = await Promise.all([
      getCurrentWeather(lat, lon),
      getForecast(lat, lon),
      getOneCallData(lat, lon),
    ]);

    // 3. Render current weather
    renderCurrentWeather(current, `${name}, ${country}`);

    // 4. Render forecast — prefer OneCall (true 7-day), fallback to 5-day aggregated
    if (oneCallResult && oneCallResult.data.daily) {
      renderOneCallForecast(oneCallResult.data.daily);
    } else {
      const dailySummaries = aggregateForecastToDaily(forecastData.list);
      renderForecast(dailySummaries, current.dt);
    }

    showWeather();
  } catch (err) {
    console.error("[SkyPulse]", err);
    showError(err.message || "Something went wrong. Please try again.");
  }
}

// ── Event Listeners ──────────────────────────────────

searchBtn.addEventListener("click", () => {
  searchCity(cityInput.value);
});

cityInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") searchCity(cityInput.value);
});

// Quick city chips in empty state
document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    const city = chip.dataset.city;
    cityInput.value = city;
    searchCity(city);
  });
});

// ── Init ─────────────────────────────────────────────
showEmpty();
cityInput.focus();
