const API_KEY = "";
const GEOCODING_API_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_API_URL = "https://api.open-meteo.com/v1/forecast";
const AIR_QUALITY_API_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";
const CACHE_DURATION = 10 * 60 * 1000;

const form = document.querySelector("#weather-form");
const cityInput = document.querySelector("#city-input");
const weatherCard = document.querySelector("#weather-card");
const loader = document.querySelector("#loader");
const message = document.querySelector("#message");
const majorCitiesContainer = document.querySelector("#major-cities");

const cityName = document.querySelector("#city-name");
const temperature = document.querySelector("#temperature");
const weatherCondition = document.querySelector("#weather-condition");
const humidity = document.querySelector("#humidity");
const weatherIcon = document.querySelector("#weather-icon");
const feelsLike = document.querySelector("#feels-like");
const windSpeed = document.querySelector("#wind-speed");
const updatedTime = document.querySelector("#updated-time");
const dayNightLabel = document.querySelector("#day-night-label");
const rainChance = document.querySelector("#rain-chance");
const rainSummary = document.querySelector("#rain-summary");
const uvIndex = document.querySelector("#uv-index");
const uvSummary = document.querySelector("#uv-summary");
const airQuality = document.querySelector("#air-quality");
const airSummary = document.querySelector("#air-summary");
const allergyLevel = document.querySelector("#allergy-level");
const allergySummary = document.querySelector("#allergy-summary");
const hourlyForecast = document.querySelector("#hourly-forecast");
const forecastNote = document.querySelector("#forecast-note");
const pollutionUpdated = document.querySelector("#pollution-updated");
const allergyUpdated = document.querySelector("#allergy-updated");
const pm25 = document.querySelector("#pm25");
const pm10 = document.querySelector("#pm10");
const ozone = document.querySelector("#ozone");
const grassPollen = document.querySelector("#grass-pollen");
const birchPollen = document.querySelector("#birch-pollen");
const ragweedPollen = document.querySelector("#ragweed-pollen");

const majorCities = [
  "New York",
  "London",
  "Tokyo",
  "Paris",
  "Dubai",
  "Singapore",
  "Sydney",
  "Mumbai",
  "Cairo",
  "Toronto",
  "Rio de Janeiro",
  "Cape Town",
];

const weatherCodes = {
  0: { label: "Clear sky", theme: "theme-clear", icon: "&#9728;" },
  1: { label: "Mostly clear", theme: "theme-clear", icon: "&#9728;" },
  2: { label: "Partly cloudy", theme: "theme-clouds", icon: "&#9925;" },
  3: { label: "Cloudy", theme: "theme-clouds", icon: "&#9729;" },
  45: { label: "Fog", theme: "theme-clouds", icon: "FOG" },
  48: { label: "Freezing fog", theme: "theme-clouds", icon: "FOG" },
  51: { label: "Light drizzle", theme: "theme-rain", icon: "RAIN" },
  53: { label: "Drizzle", theme: "theme-rain", icon: "RAIN" },
  55: { label: "Heavy drizzle", theme: "theme-rain", icon: "RAIN" },
  61: { label: "Light rain", theme: "theme-rain", icon: "RAIN" },
  63: { label: "Rain", theme: "theme-rain", icon: "RAIN" },
  65: { label: "Heavy rain", theme: "theme-rain", icon: "RAIN" },
  71: { label: "Light snow", theme: "theme-clouds", icon: "SNOW" },
  73: { label: "Snow", theme: "theme-clouds", icon: "SNOW" },
  75: { label: "Heavy snow", theme: "theme-clouds", icon: "SNOW" },
  80: { label: "Rain showers", theme: "theme-rain", icon: "RAIN" },
  81: { label: "Rain showers", theme: "theme-rain", icon: "RAIN" },
  82: { label: "Heavy showers", theme: "theme-rain", icon: "STORM" },
  95: { label: "Thunderstorm", theme: "theme-rain", icon: "STORM" },
};

function setLoading(isLoading) {
  loader.classList.toggle("is-hidden", !isLoading);
  form.querySelector("button").disabled = isLoading;
}

function showMessage(text) {
  message.textContent = text;
  message.classList.remove("is-hidden");
}

function clearMessage() {
  message.textContent = "";
  message.classList.add("is-hidden");
}

function hideWeatherCard() {
  weatherCard.classList.add("is-hidden");
}

function getCacheKey(type, value) {
  return `weatherCast:${type}:${value.toLowerCase()}`;
}

function getCachedData(cacheKey) {
  let cachedItem;

  try {
    cachedItem = localStorage.getItem(cacheKey);
  } catch (error) {
    return null;
  }

  if (!cachedItem) {
    return null;
  }

  try {
    const { timestamp, data } = JSON.parse(cachedItem);

    if (Date.now() - timestamp > CACHE_DURATION) {
      localStorage.removeItem(cacheKey);
      return null;
    }

    return data;
  } catch (error) {
    localStorage.removeItem(cacheKey);
    return null;
  }
}

function cacheData(cacheKey, data) {
  try {
    localStorage.setItem(cacheKey, JSON.stringify({ timestamp: Date.now(), data }));
  } catch (error) {
    // Weather should still render if browser storage is unavailable.
  }
}

async function fetchJson(url, cacheKey) {
  const cachedData = getCachedData(cacheKey);

  if (cachedData) {
    return cachedData;
  }

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Weather service is unavailable. Please try again shortly.");
  }

  const data = await response.json();
  cacheData(cacheKey, data);
  return data;
}

async function getCityCoordinates(city) {
  const params = new URLSearchParams({
    name: city,
    count: "1",
    language: "en",
    format: "json",
  });
  const cacheKey = getCacheKey("geo", city);
  const data = await fetchJson(`${GEOCODING_API_URL}?${params.toString()}`, cacheKey);

  if (!data.results || data.results.length === 0) {
    throw new Error("City not found. Please check the spelling and try again.");
  }

  return data.results[0];
}

async function getWeatherByCoordinates(latitude, longitude) {
  const roundedLatitude = Number(latitude).toFixed(3);
  const roundedLongitude = Number(longitude).toFixed(3);
  const params = new URLSearchParams({
    latitude: roundedLatitude,
    longitude: roundedLongitude,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day,precipitation,rain",
    hourly: "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation_probability,rain,weather_code,is_day",
    daily: "uv_index_max,precipitation_probability_max",
    timezone: "auto",
    forecast_days: "2",
    forecast_hours: "24",
  });
  const cacheKey = getCacheKey("weather", `${roundedLatitude},${roundedLongitude}`);

  return fetchJson(`${WEATHER_API_URL}?${params.toString()}`, cacheKey);
}

async function getAirQualityByCoordinates(latitude, longitude) {
  const roundedLatitude = Number(latitude).toFixed(3);
  const roundedLongitude = Number(longitude).toFixed(3);
  const params = new URLSearchParams({
    latitude: roundedLatitude,
    longitude: roundedLongitude,
    current: "us_aqi,pm2_5,pm10,ozone,grass_pollen,birch_pollen,ragweed_pollen",
    timezone: "auto",
    forecast_days: "1",
  });
  const cacheKey = getCacheKey("air", `${roundedLatitude},${roundedLongitude}`);

  return fetchJson(`${AIR_QUALITY_API_URL}?${params.toString()}`, cacheKey);
}

function getWeatherMeta(code) {
  return weatherCodes[code] || { label: "Weather update", theme: "theme-default", icon: "&#9728;" };
}

function updateTheme(theme) {
  document.body.classList.remove("theme-clear", "theme-rain", "theme-clouds", "theme-default");
  document.body.classList.add(theme);
}

function updateTheme(theme, isDay) {
  document.body.classList.remove("theme-clear", "theme-rain", "theme-clouds", "theme-default", "theme-night");
  document.body.classList.add(isDay ? theme : "theme-night");
}

function getAqiLabel(value) {
  if (value === null || value === undefined) {
    return { level: "--", summary: "AQI is unavailable for this location." };
  }

  if (value <= 50) return { level: "Good", summary: `AQI ${Math.round(value)} - clean outdoor air.` };
  if (value <= 100) return { level: "Moderate", summary: `AQI ${Math.round(value)} - acceptable for most people.` };
  if (value <= 150) return { level: "Sensitive", summary: `AQI ${Math.round(value)} - sensitive groups should take care.` };
  if (value <= 200) return { level: "Unhealthy", summary: `AQI ${Math.round(value)} - limit prolonged outdoor activity.` };
  return { level: "Hazardous", summary: `AQI ${Math.round(value)} - avoid outdoor exposure.` };
}

function getUvLabel(value) {
  if (value === null || value === undefined) return "UV data unavailable.";
  if (value < 3) return "Low UV risk today.";
  if (value < 6) return "Moderate UV - consider sunscreen.";
  if (value < 8) return "High UV - protection recommended.";
  if (value < 11) return "Very high UV - limit midday sun.";
  return "Extreme UV - avoid direct sun.";
}

function getAllergyLabel(values) {
  const validValues = values.filter((value) => Number.isFinite(value));

  if (validValues.length === 0) {
    return {
      level: "N/A",
      summary: "Pollen forecast is region-limited, but AQI is still shown.",
    };
  }

  const peak = Math.max(...validValues);

  if (peak < 10) return { level: "Low", summary: "Low pollen pressure expected." };
  if (peak < 50) return { level: "Medium", summary: "Some symptoms possible for sensitive users." };
  return { level: "High", summary: "Higher pollen levels - plan outdoor time carefully." };
}

function formatValue(value, fallback = "--") {
  return value === null || value === undefined || Number.isNaN(value) ? fallback : Math.round(value);
}

function renderHourlyForecast(weather) {
  const hourly = weather.hourly;
  const now = new Date(weather.current.time);
  const startIndex = Math.max(0, hourly.time.findIndex((time) => new Date(time) >= now));
  const hours = hourly.time.slice(startIndex, startIndex + 12);

  hourlyForecast.innerHTML = hours
    .map((time, offset) => {
      const index = startIndex + offset;
      const meta = getWeatherMeta(hourly.weather_code[index]);
      const hourLabel = new Date(time).toLocaleTimeString([], { hour: "numeric" });
      const pop = formatValue(hourly.precipitation_probability[index], 0);

      return `
        <article class="hour-card">
          <p>${hourLabel}</p>
          <div class="mini-icon">${meta.icon}</div>
          <strong>${Math.round(hourly.temperature_2m[index])}&deg;</strong>
          <span>${pop}% rain</span>
        </article>
      `;
    })
    .join("");

  forecastNote.textContent = `${weather.timezone_abbreviation || "Local"} forecast`;
}

function renderAirQuality(airQualityData) {
  const current = airQualityData?.current || {};
  const aqi = getAqiLabel(current.us_aqi);
  const allergy = getAllergyLabel([
    current.grass_pollen,
    current.birch_pollen,
    current.ragweed_pollen,
  ]);

  airQuality.textContent = aqi.level;
  airSummary.textContent = aqi.summary;
  allergyLevel.textContent = allergy.level;
  allergySummary.textContent = allergy.summary;
  pm25.textContent = `${formatValue(current.pm2_5)} ug/m3`;
  pm10.textContent = `${formatValue(current.pm10)} ug/m3`;
  ozone.textContent = `${formatValue(current.ozone)} ug/m3`;
  grassPollen.textContent = formatValue(current.grass_pollen);
  birchPollen.textContent = formatValue(current.birch_pollen);
  ragweedPollen.textContent = formatValue(current.ragweed_pollen);

  if (current.time) {
    const time = new Date(current.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    pollutionUpdated.textContent = `Updated ${time}`;
    allergyUpdated.textContent = `Updated ${time}`;
  }
}

function renderWeather(location, weather, airQualityData) {
  const current = weather.current;
  const meta = getWeatherMeta(current.weather_code);
  const place = location.country_code || location.country
    ? `${location.name}, ${location.country_code || location.country}`
    : location.name;
  const rainMax = weather.daily?.precipitation_probability_max?.[0]
    ?? weather.hourly?.precipitation_probability?.[0]
    ?? 0;
  const uvMax = weather.daily?.uv_index_max?.[0];

  cityName.textContent = place;
  temperature.textContent = Math.round(current.temperature_2m);
  weatherCondition.textContent = meta.label;
  humidity.textContent = Math.round(current.relative_humidity_2m);
  feelsLike.textContent = Math.round(current.apparent_temperature);
  windSpeed.textContent = Math.round(current.wind_speed_10m);
  weatherIcon.innerHTML = meta.icon;
  dayNightLabel.textContent = current.is_day ? "Day conditions" : "Night conditions";
  rainChance.textContent = formatValue(rainMax, 0);
  rainSummary.textContent = rainMax >= 60
    ? "Rain is likely - keep an umbrella close."
    : rainMax >= 30
      ? "Some rain is possible today."
      : "Low rain risk in the forecast.";
  uvIndex.textContent = formatValue(uvMax);
  uvSummary.textContent = getUvLabel(uvMax);
  updatedTime.textContent = `Updated ${new Date(current.time).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })}`;

  updateTheme(meta.theme, Boolean(current.is_day));
  renderHourlyForecast(weather);
  renderAirQuality(airQualityData);
  weatherCard.classList.remove("is-hidden");
}

async function loadWeatherByCity(city) {
  const trimmedCity = city.trim();

  if (!trimmedCity) {
    hideWeatherCard();
    showMessage("Enter a city name to search.");
    return;
  }

  try {
    clearMessage();
    setLoading(true);
    const location = await getCityCoordinates(trimmedCity);
    const [weather, airQualityData] = await Promise.all([
      getWeatherByCoordinates(location.latitude, location.longitude),
      getAirQualityByCoordinates(location.latitude, location.longitude),
    ]);
    renderWeather(location, weather, airQualityData);
    cityInput.value = location.name;
  } catch (error) {
    hideWeatherCard();
    showMessage(error.message);
  } finally {
    setLoading(false);
  }
}

async function loadWeatherByCoordinates(latitude, longitude) {
  const location = {
    name: "Your location",
    country_code: "",
    latitude,
    longitude,
  };

  try {
    clearMessage();
    setLoading(true);
    const [weather, airQualityData] = await Promise.all([
      getWeatherByCoordinates(latitude, longitude),
      getAirQualityByCoordinates(latitude, longitude),
    ]);
    renderWeather(location, weather, airQualityData);
  } catch (error) {
    showMessage("Location weather could not be loaded. Showing London instead.");
    await loadWeatherByCity("London");
  } finally {
    setLoading(false);
  }
}

function renderMajorCities() {
  majorCitiesContainer.innerHTML = majorCities
    .map((city) => `
      <button class="city-card" type="button" data-city="${city}">
        <strong>${city}</strong>
        <span>Live weather</span>
        <div class="city-temp">--&deg;</div>
      </button>
    `)
    .join("");

  majorCitiesContainer.addEventListener("click", (event) => {
    const card = event.target.closest(".city-card");

    if (card) {
      loadWeatherByCity(card.dataset.city);
    }
  });
}

async function hydrateMajorCities() {
  const cards = [...majorCitiesContainer.querySelectorAll(".city-card")];

  await Promise.allSettled(cards.map(async (card) => {
    const location = await getCityCoordinates(card.dataset.city);
    const weather = await getWeatherByCoordinates(location.latitude, location.longitude);
    const meta = getWeatherMeta(weather.current.weather_code);

    card.querySelector("span").textContent = meta.label;
    card.querySelector(".city-temp").textContent = `${Math.round(weather.current.temperature_2m)} C`;
  }));
}

function requestLocationWeather() {
  if (!navigator.geolocation) {
    loadWeatherByCity("London");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude } = position.coords;
      loadWeatherByCoordinates(latitude, longitude);
    },
    () => {
      loadWeatherByCity("London");
    },
    {
      enableHighAccuracy: false,
      timeout: 7000,
      maximumAge: CACHE_DURATION,
    },
  );
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  loadWeatherByCity(cityInput.value);
});

renderMajorCities();
requestLocationWeather();
hydrateMajorCities();
