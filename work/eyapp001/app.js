const searchForm = document.querySelector("#location-search");
const cityInput = document.querySelector("#city");
const statusMessage = document.querySelector("#status");
const weatherResults = document.querySelector("#weather-results");
let activeRequest;

const weatherDescriptions = {
    0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
    45: "Fog", 48: "Rime fog", 51: "Light drizzle", 53: "Moderate drizzle",
    55: "Dense drizzle", 56: "Light freezing drizzle", 57: "Dense freezing drizzle",
    61: "Light rain", 63: "Moderate rain", 65: "Heavy rain",
    66: "Light freezing rain", 67: "Heavy freezing rain", 71: "Light snow",
    73: "Moderate snow", 75: "Heavy snow", 77: "Snow grains",
    80: "Light rain showers", 81: "Moderate rain showers", 82: "Heavy rain showers",
    85: "Light snow showers", 86: "Heavy snow showers", 95: "Thunderstorm",
    96: "Thunderstorm with hail", 99: "Thunderstorm with heavy hail"
};

function addWeatherField(label, value, unit = "", iconName) {
    if (value === undefined || value === null || value === "") return;
    const row = document.createElement("p");
    row.className = "weather-field";
    const icon = document.createElement("i");
    icon.setAttribute("data-lucide", iconName);
    icon.setAttribute("aria-hidden", "true");
    const text = document.createElement("span");
    text.textContent = `${label}: ${value}${unit ? ` ${unit}` : ""}`;
    row.append(icon, text);
    weatherResults.append(row);
}

function conditionIcon(code, isDay) {
    if (code === 0 || code === 1) return isDay === 0 ? "moon" : "sun";
    if (code === 2) return isDay === 0 ? "cloud-moon" : "cloud-sun";
    if (code === 45 || code === 48) return "cloud-fog";
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "cloud-snow";
    if (code >= 95) return "cloud-lightning";
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "cloud-rain";
    return "cloud";
}

async function fetchWeather(city) {
    const name = city.trim();
    if (name.length < 2) {
        statusMessage.textContent = "Enter a city name with at least two characters.";
        weatherResults.replaceChildren();
        if (activeRequest) activeRequest.abort();
        activeRequest = null;
        return;
    }

    if (activeRequest) activeRequest.abort();
    const controller = new AbortController();
    activeRequest = controller;
    weatherResults.replaceChildren();
    statusMessage.textContent = "Loading weather...";

    try {
        const parameters = new URLSearchParams({ city: name });
        const response = await fetch(`/weather?${parameters}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Unable to retrieve weather for this city.");
        const data = await response.json();
        if (activeRequest !== controller) return;
        if (!data || typeof data !== "object" || Array.isArray(data)) {
            throw new Error("The weather response was invalid.");
        }

        const current = data.current && typeof data.current === "object" ? data.current : data;
        const units = data.current_units || {};
        const heading = document.createElement("h3");
        heading.textContent = typeof data.name === "string" ? data.name : name;
        weatherResults.append(heading);
        addWeatherField("Temperature", current.temperature_2m ?? current.temperature, units.temperature_2m ?? data.temperature_unit ?? "", "thermometer");
        addWeatherField("Feels like", current.apparent_temperature, units.apparent_temperature ?? "", "thermometer-sun");
        addWeatherField("Humidity", current.relative_humidity_2m ?? current.humidity, units.relative_humidity_2m ?? "%", "droplets");
        addWeatherField("Wind", current.wind_speed_10m ?? current.wind_speed, units.wind_speed_10m ?? data.wind_speed_unit ?? "", "wind");
        const description = current.condition ?? current.description ?? weatherDescriptions[current.weather_code];
        addWeatherField("Conditions", description, "", conditionIcon(current.weather_code, current.is_day));
        if (weatherResults.children.length === 1) {
            weatherResults.replaceChildren();
            throw new Error("No weather data is available for this city.");
        }
        if (window.lucide) window.lucide.createIcons();
        statusMessage.textContent = "";
    } catch (error) {
        if (activeRequest !== controller || error.name === "AbortError") return;
        weatherResults.replaceChildren();
        statusMessage.textContent = error instanceof TypeError
            ? "Could not connect to the weather service. Please try again."
            : error.message || "Unable to retrieve weather. Please try again.";
    } finally {
        if (activeRequest === controller) activeRequest = null;
    }
}

searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    fetchWeather(cityInput.value);
});