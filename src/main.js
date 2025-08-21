state = {
    apiKey: "",
    cities: [],
    selectedCity: null,
    lang: (navigator.language || "en").split("-")[0] || "en",
};

const dom = {
    cityInput: null,
    suggestions: null,
    saveKeyBtn: null,
    apiKeyInput: null,
    useLocationBtn: null,
    loadBtn: null,
    status: null,
    tableBody: null,
    cityBadge: null,
};

document.addEventListener("DOMContentLoaded", init);

async function init() {
    bindDom();
    loadApiKey();
    await loadCities();
    wireEvents();
    renderStatus("Ready. Type a city or use geolocation.");
}

function bindDom() {
    dom.cityInput = document.getElementById("cityInput");
    dom.suggestions = document.getElementById("suggestions");
    dom.saveKeyBtn = document.getElementById("saveKeyBtn");
    dom.apiKeyInput = document.getElementById("apiKey");
    dom.useLocationBtn = document.getElementById("useLocationBtn");
    dom.loadBtn = document.getElementById("loadBtn");
    dom.status = document.getElementById("status");
    dom.tableBody = document.querySelector("#forecastTable tbody");
    dom.cityBadge = document.getElementById("cityBadge");
}

function wireEvents() {
    dom.cityInput.addEventListener("input", onCityInput);
    dom.cityInput.addEventListener("focus", onCityInput);
    dom.cityInput.addEventListener("keydown", onCityKeyDown);
    document.addEventListener("click", (e)=>{
        if (!dom.suggestions.contains(e.target) && e.target !== dom.cityInput) {
            hideSuggestions();
        }
    });

    dom.saveKeyBtn.addEventListener("click", saveApiKey);
    dom.loadBtn.addEventListener("click", onLoadForecast);
    dom.useLocationBtn.addEventListener("click", onUseLocation);
}

function loadApiKey() {
    const fromLS = localStorage.getItem("owm_api_key") || "";
    state.apiKey = fromLS;
    dom.apiKeyInput.value = fromLS;
}

function saveApiKey() {
    state.apiKey = dom.apiKeyInput.value.trim();
    if (!state.apiKey) {
        alert("Enter your OpenWeatherMap API key");
        return;
    }
    localStorage.setItem("owm_api_key", state.apiKey);
    renderStatus("API key saved to localStorage.");
}

async function loadCities() {
    renderStatus("Loading city list...");
    try {
        const res = await fetch("./city.list.json");
        if (!res.ok) throw new Error("Unable to load city.list.json");
        state.cities = await res.json();
        renderStatus(`Cities loaded: ${state.cities.length}`);
    } catch (err) {
        console.error(err);
        renderStatus("Failed to load city.list.json. Ensure the file exists and you run a local server.");
    }
}

function onCityInput() {
    const q = dom.cityInput.value.trim().toLowerCase();
    if (!q) { hideSuggestions(); return; }
    const results = state.cities
        .filter(c => c.name.toLowerCase().startsWith(q))
        .slice(0, 20);
    showSuggestions(results);
}

function onCityKeyDown(e) {
    if (e.key === "Enter") {
        e.preventDefault();
        const first = dom.suggestions.querySelector("li");
        if (first) first.click();
        else onLoadForecast();
    }
}

function showSuggestions(items) {
    dom.suggestions.innerHTML = "";
    if (!items.length) { hideSuggestions(); return; }
    items.forEach(item => {
        const li = document.createElement("li");
        li.textContent = `${item.name}, ${item.country}`;
        li.addEventListener("click", () => {
            state.selectedCity = item;
            dom.cityInput.value = `${item.name}, ${item.country}`;
            hideSuggestions();
            onLoadForecast();
        });
        dom.suggestions.appendChild(li);
    });
    dom.suggestions.style.display = "block";
}

function hideSuggestions() {
    dom.suggestions.style.display = "none";
}

async function onLoadForecast() {
    if (!state.apiKey) {
        alert("Enter your API key and press 'Save' first.");
        return;
    }

    if (!state.selectedCity) {
        const q = dom.cityInput.value.trim().toLowerCase();
        if (!q) {
            alert("Type a city name.");
            return;
        }
        const found = state.cities.find(c => (c.name + ", " + c.country).toLowerCase() === q) ||
            state.cities.find(c => c.name.toLowerCase() === q);
        if (!found) {
            alert("City not found in city.list.json. Please choose from suggestions.");
            return;
        }
        state.selectedCity = found;
    }

    const { id, name, country } = state.selectedCity;
    dom.cityBadge.textContent = `${name}, ${country}`;

    try {
        renderStatus("Loading forecast...");
        const url = new URL("https://api.openweathermap.org/data/2.5/forecast");
        url.searchParams.set("id", String(id));
        url.searchParams.set("appid", state.apiKey);
        url.searchParams.set("units", "metric");
        url.searchParams.set("lang", state.lang);

        const res = await fetch(url);
        if (!res.ok) throw new Error("Forecast request failed: " + res.status);
        const data = await res.json();
        renderForecast(data);
        renderStatus("Done.");
    } catch (err) {
        console.error(err);
        renderStatus("Couldn't load forecast. Check your API key and network.");
    }
}

async function onUseLocation() {
    if (!state.apiKey) {
        alert("Enter your API key and press 'Save' first.");
        return;
    }
    if (!navigator.geolocation) {
        alert("Geolocation is not supported by this browser.");
        return;
    }
    renderStatus("Detecting location...");
    navigator.geolocation.getCurrentPosition(async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
            renderStatus("Loading forecast for your location...");
            const url = new URL("https://api.openweathermap.org/data/2.5/forecast");
            url.searchParams.set("lat", String(latitude));
            url.searchParams.set("lon", String(longitude));
            url.searchParams.set("appid", state.apiKey);
            url.searchParams.set("units", "metric");
            url.searchParams.set("lang", state.lang);

            const res = await fetch(url);
            if (!res.ok) throw new Error("Forecast request failed: " + res.status);
            const data = await res.json();
            const cityName = data?.city?.name;
            const country = data?.city?.country;
            dom.cityBadge.textContent = cityName && country ? `${cityName}, ${country}` : "My location";

            renderForecast(data);
            renderStatus("Done.");
        } catch (err) {
            console.error(err);
            renderStatus("Couldn't load forecast for your location.");
        }
    }, (err) => {
        console.error(err);
        renderStatus("Couldn't get your location.");
    });
}

function renderStatus(text) {
    dom.status.textContent = text;
}

function renderForecast(data) {
    dom.tableBody.innerHTML = "";
    if (!data || !Array.isArray(data.list)) {
        dom.tableBody.innerHTML = "<tr><td colspan='5'>No data</td></tr>";
        return;
    }

    let lastDate = "";
    data.list.forEach(item => {
        const dt = new Date(item.dt * 1000);
        const dateStr = dt.toLocaleDateString(undefined, {
            weekday: "short", year: "numeric", month: "2-digit", day: "2-digit"
        });
        const timeStr = dt.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

        if (dateStr !== lastDate) {
            const sep = document.createElement("tr");
            const td = document.createElement("td");
            td.colSpan = 5;
            td.innerHTML = `<span class="row-date">${dateStr}</span>`;
            sep.appendChild(td);
            dom.tableBody.appendChild(sep);
            lastDate = dateStr;
        }

        const tr = document.createElement("tr");

        // time
        const tdTime = document.createElement("td");
        tdTime.textContent = timeStr;
        tr.appendChild(tdTime);

        // temp
        const tdTemp = document.createElement("td");
        tdTemp.textContent = Math.round(item.main.temp) + "°C";
        tr.appendChild(tdTemp);

        // feels like
        const tdFeels = document.createElement("td");
        tdFeels.textContent = Math.round(item.main.feels_like) + "°C";
        tr.appendChild(tdFeels);

        // weather + icon
        const tdWeather = document.createElement("td");
        const w0 = (item.weather && item.weather[0]) ? item.weather[0] : null;
        const icon = w0 ? w0.icon : null;
        const desc = w0 ? capitalize(w0.description) : "";
        const iconUrl = icon ? `https://openweathermap.org/img/wn/${icon}@2x.png` : "";
        tdWeather.innerHTML = iconUrl
            ? `<div class="icon-cell"><img alt="" src="${iconUrl}" loading="lazy"/><span>${desc}</span></div>`
            : `<span>${desc}</span>`;
        tr.appendChild(tdWeather);

        // wind
        const tdWind = document.createElement("td");
        const speed = item.wind?.speed ?? 0;
        const deg = item.wind?.deg ?? 0;
        tdWind.textContent = `${Math.round(speed)} m/s (${deg}°)`;
        tr.appendChild(tdWind);

        dom.tableBody.appendChild(tr);
    });
}

function capitalize(s) {
    if (!s) return s;
    return s.charAt(0).toUpperCase() + s.slice(1);}