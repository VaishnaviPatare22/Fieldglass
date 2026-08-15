const API_KEY = "f3baad4b4e7e31ceaed67818ffa152c0";
const BASE_URL = "https://api.openweathermap.org/data/2.5";

// Grab all the elements we'll need
const searchForm   = document.getElementById("searchForm");
const cityInput    = document.getElementById("cityInput");
const hint         = document.getElementById("hint");

const loadingState = document.getElementById("loadingState");
const errorState   = document.getElementById("errorState");
const errorMessage = document.getElementById("errorMessage");
const reading       = document.getElementById("reading");

const cityName    = document.getElementById("cityName");
const dateTime    = document.getElementById("dateTime");
const weatherIcon = document.getElementById("weatherIcon");
const temp        = document.getElementById("temp");
const condition   = document.getElementById("condition");
const feelsLike   = document.getElementById("feelsLike");
const humidity    = document.getElementById("humidity");
const wind        = document.getElementById("wind");
const pressure    = document.getElementById("pressure");
const horizon     = document.getElementById("horizon");
const forecastEl  = document.getElementById("forecast");
const sky         = document.getElementById("sky");

// Sky + accent colors per weather group, used to tint the background
// and the horizon signature graphic
const WEATHER_THEMES = {
  Clear:        { sky: "linear-gradient(180deg, #2c4a63 0%, #12212f 60%, #0c1119 100%)", accent: "#e3a63f" },
  Clouds:       { sky: "linear-gradient(180deg, #34404c 0%, #1a222b 60%, #0c1119 100%)", accent: "#8fa2b3" },
  Rain:         { sky: "linear-gradient(180deg, #1f2c38 0%, #141d26 60%, #0c1119 100%)", accent: "#5c8fae" },
  Drizzle:      { sky: "linear-gradient(180deg, #1f2c38 0%, #141d26 60%, #0c1119 100%)", accent: "#5c8fae" },
  Thunderstorm: { sky: "linear-gradient(180deg, #191622 0%, #120f19 60%, #0c1119 100%)", accent: "#b5533c" },
  Snow:         { sky: "linear-gradient(180deg, #33404a 0%, #202a33 60%, #0c1119 100%)", accent: "#dfe6ea" },
  Mist:         { sky: "linear-gradient(180deg, #2b333b 0%, #1a2027 60%, #0c1119 100%)", accent: "#9fb0b8" },
  default:      { sky: "linear-gradient(180deg, #101822 0%, #0c1119 100%)", accent: "#5c8fae" }
};

// ---- UI state helpers ----------------------------------------------------

function showLoading() {
  hint.hidden = true;
  errorState.hidden = true;
  reading.hidden = true;
  loadingState.hidden = false;
}

function showError(message) {
  loadingState.hidden = true;
  reading.hidden = true;
  errorMessage.textContent = message;
  errorState.hidden = false;
}

function showReading() {
  loadingState.hidden = true;
  errorState.hidden = true;
  reading.hidden = false;
}

function applyTheme(weatherMain) {
  const theme = WEATHER_THEMES[weatherMain] || WEATHER_THEMES.default;
  sky.style.background = theme.sky;
  horizon.querySelector("path").style.fill = theme.accent;
}

// ---- API calls ------------------------------------------------------------

async function getCurrentWeather(city) {
  const url = `${BASE_URL}/weather?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) {
    if (res.status === 404) throw new Error("CITY_NOT_FOUND");
    if (res.status === 401) throw new Error("BAD_API_KEY");
    throw new Error("SERVER_ERROR");
  }
  return res.json();
}

async function getForecast(city) {
  const url = `${BASE_URL}/forecast?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("FORECAST_ERROR");
  return res.json();
}

// The forecast endpoint returns data in 3-hour steps.
// This picks one reading per day (around midday) to build a simple 5-day view.
function buildDailyForecast(forecastJson) {
  const days = {};
  forecastJson.list.forEach((entry) => {
    const date = entry.dt_txt.split(" ")[0];
    const hour = entry.dt_txt.split(" ")[1];
    if (!days[date] || hour === "12:00:00") {
      days[date] = entry;
    }
  });
  return Object.values(days).slice(0, 5);
}

// ---- Rendering --------------------------------------------------------------

function renderCurrent(data) {
  const weatherMain = data.weather[0].main;
  const iconCode = data.weather[0].icon;

  cityName.textContent = `${data.name}, ${data.sys.country}`;
  dateTime.textContent = new Date().toLocaleString(undefined, {
    weekday: "long", hour: "2-digit", minute: "2-digit"
  });

  weatherIcon.src = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
  weatherIcon.alt = data.weather[0].description;

  temp.textContent = Math.round(data.main.temp);
  condition.textContent = data.weather[0].description;

  feelsLike.textContent = `${Math.round(data.main.feels_like)}°C`;
  humidity.textContent = `${data.main.humidity}%`;
  wind.textContent = `${data.wind.speed} m/s`;
  pressure.textContent = `${data.main.pressure} hPa`;

  applyTheme(weatherMain);
}

function renderForecast(dailyEntries) {
  forecastEl.innerHTML = "";
  dailyEntries.forEach((entry) => {
    const day = new Date(entry.dt_txt).toLocaleDateString(undefined, { weekday: "short" });
    const icon = entry.weather[0].icon;
    const t = Math.round(entry.main.temp);

    const card = document.createElement("div");
    card.className = "forecast__day";
    card.innerHTML = `
      <span class="forecast__label">${day}</span>
      <img class="forecast__icon" src="https://openweathermap.org/img/wn/${icon}.png" alt="${entry.weather[0].description}">
      <span class="forecast__temp">${t}°</span>
    `;
    forecastEl.appendChild(card);
  });
}

// ---- Main flow --------------------------------------------------------------

async function searchCity(city) {
  if (!city.trim()) return;

  if (API_KEY === "YOUR_API_KEY_HERE") {
    showError("No API key set yet. Open script.js and paste your OpenWeatherMap key into the API_KEY constant.");
    return;
  }

  showLoading();

  try {
    const current = await getCurrentWeather(city);
    const forecastJson = await getForecast(city);
    const daily = buildDailyForecast(forecastJson);

    renderCurrent(current);
    renderForecast(daily);
    showReading();
  } catch (err) {
    if (err.message === "CITY_NOT_FOUND") {
      showError(`We couldn't find "${city}". Check the spelling and try again.`);
    } else if (err.message === "BAD_API_KEY") {
      showError("That API key was rejected. New keys can take a little while to activate after signup — try again shortly.");
    } else {
      showError("Something went wrong reaching the weather service. Please try again.");
    }
  }
}

searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  searchCity(cityInput.value);
});

// Optional: load a default city on first visit
window.addEventListener("DOMContentLoaded", () => {
  searchCity("London");
});