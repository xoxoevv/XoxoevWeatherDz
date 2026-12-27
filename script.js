const clock = document.querySelector("#clock");
const citySelect = document.querySelector("#city");
const loadButton = document.querySelector("#loadWeather");

const message = document.querySelector("#message");
const weather = document.querySelector("#weather");

const cityName = document.querySelector("#cityName");
const description = document.querySelector('#description');
const temperature = document.querySelector('#temperature');
const feelsLike = document.querySelector('#feelsLike');
const humidity = document.querySelector('#humidity');
const wind = document.querySelector('#wind');

const searchInput = document.querySelector("#search");

const citiesList = document.querySelector("#citiesList");

const forecast = document.querySelector("#forecast");

let cities = [];

async function findCity(name) {
    const params = new URLSearchParams({
        name: name,
        count: 5,
        language: "ru"
    });

    const response = await fetch("https://geocoding-api.open-meteo.com/v1/search?" + params);
    const data = await response.json();

    return data.results || [];
}

let timer;

searchInput.addEventListener("input", function() {
    clearTimeout(timer);

    const name = searchInput.value;

    if (name.length < 3) {
        cities = [];
        renderCities();
        return;
    }

    timer = setTimeout(async function() {
        const result = await findCity(name);

        if (searchInput.value !== name) {
            return;
        }

        cities = result;
        renderCities();

        if (cities.length === 0) {
            message.textContent = "Город не найден";
        }
    }, 500);
});

const weatherCodes = {
    0: "Ясное небо",
    1: "Преимущественно ясно",
    2: "Переменная облачность",
    3: "Пасмурно",
    45: "Туман",
    48: "Изморозь",
    51: "Слабая морось",
    53: "Умеренная морось",
    55: "Сильная морось",
    56: "Слабая ледяная морось",
    57: "Сильная ледяная морось",
    61: "Небольшой дождь",
    63: "Умеренный дождь",
    65: "Сильный дождь",
    66: "Слабый ледяной дождь",
    67: "Сильный ледяной дождь",
    71: "Небольшой снегопад",
    73: "Умеренный снегопад",
    75: "Сильный снегопад",
    77: "Снежные зерна",
    80: "Небольшой ливень",
    81: "Умеренный ливень",
    82: "Сильный ливень",
    85: "Небольшой ливневый снегопад",
    86: "Сильный ливневый снегопад",
    95: "Гроза",
    96: "Гроза с небольшим градом",
    99: "Гроза с сильным градом"
};

async function loadWeather() {
    const city = cities.find(city => city.name === searchInput.value);

    if (!city) {
        message.textContent = "Сначала выбери город из списка";
        return;
    }

    message.textContent = "";

    const data = await getWeatherAPI(city.latitude, city.longitude);
    renderWeather(city, data.current);

    renderForecast(data.daily);
}

loadButton.addEventListener("click", loadWeather);

function renderCities() {
    citiesList.innerHTML = "";
    cities.forEach((city) => {
        const option = document.createElement("option");
        option.value = city.name;
        citiesList.append(option);
    });
}

renderCities();

function updateClock() {
    const now = new Date();
    clock.textContent = now.toLocaleString("ru-RU");
}

updateClock();
setInterval(updateClock, 1000);

async function getWeatherAPI(latitude, longitude) {
    const params = new URLSearchParams({
        latitude: latitude,
        longitude: longitude,
        current: [
            "temperature_2m",
            "relative_humidity_2m",
            "apparent_temperature",
            "wind_speed_10m",
            "weather_code"
        ].join(","),

        daily: [
            "temperature_2m_min",
            "temperature_2m_max",
            "weather_code",
            "precipitation_probability_max",
            "sunrise",
            "sunset",
            "uv_index_max",
            "cloud_cover_mean",
            "wind_speed_10m_max"
        ].join(","),

        timezone: "auto",
        forecast_days: 7,
        wind_speed_unit: "ms"
    });

    const url = "https://api.open-meteo.com/v1/forecast?" + params;
    const response = await fetch(url);
    const data = await response.json();

    return data;
}

function renderWeather(city, data) {
    weather.hidden = false;

    cityName.textContent = city.name;

    temperature.textContent = "Температура: " + data.temperature_2m + "°C";
    feelsLike.textContent = "Ощущается как: " + data.apparent_temperature + "°C";
    humidity.textContent = "Влажность: " + data.relative_humidity_2m + "%";
    wind.textContent = "Скорость ветра: " + data.wind_speed_10m + " m/s";
    description.textContent = "Погода: " + weatherCodes[data.weather_code];
}

function renderForecast(daily) {
    forecast.innerHTML = "";
    daily.time.forEach((date, index) => {
        const card = document.createElement("div");
        const day = document.createElement("h3");
        day.textContent = formatDate(date);
        const max = document.createElement('p');
        max.textContent = "Максимум " + daily.temperature_2m_max[index];
        const min = document.createElement('p');
        min.textContent = "Минимум " + daily.temperature_2m_min[index];
        const info = document.createElement('p');
        info.textContent = weatherCodes[daily.weather_code[index]];
        const prec = document.createElement('p');
        prec.textContent = "Вероятность осадков " + daily.precipitation_probability_max[index] + "%";

        card.append(day, max, min, info, prec);
        forecast.append(card);
    });

    function formatDate(date) {
        const day = new Date(date + "T00:00:00");
        return day.toLocaleDateString("ru-RU", {
            weekday: "long",
            day: "numeric",
            month: "long"
        });
    }
}

// === Сравнение городов для рыбалки ===

function scoreDay(day) {
    const t = (day.tmax + day.tmin) / 2;

    let tScore;
    if (t >= 12 && t <= 22) tScore = 100;
    else if (t >= 8 && t <= 28) tScore = 60;
    else tScore = 20;

    let wScore;
    if (day.wind <= 4) wScore = 100;
    else if (day.wind <= 7) wScore = 50;
    else wScore = 0;

    let pScore;
    if (day.precip <= 20) pScore = 100;
    else if (day.precip <= 50) pScore = 70;
    else pScore = 20;

    let uvScore;
    if (day.uv <= 3) uvScore = 100;
    else if (day.uv <= 6) uvScore = 60;
    else uvScore = 20;

    let cScore;
    if (day.cloud >= 30 && day.cloud <= 70) cScore = 100;
    else cScore = 60;

    const total = tScore * 0.3 + wScore * 0.25 + pScore * 0.25 + uvScore * 0.1 + cScore * 0.1;
    console.log("day", day.date, total);
    return Math.round(total);
}

async function compareCities(names) {
    const all = [];

    for (const name of names) {
        const found = await findCity(name);
        if (!found || found.length === 0) {
            console.log("не нашёл город:", name);
            continue;
        }

        const city = found[0];
        const data = await getWeatherAPI(city.latitude, city.longitude);
        const d = data.daily;

        if (!d) continue;

        for (let i = 0; i < d.time.length; i++) {
            const day = {
                date: d.time[i],
                tmax: d.temperature_2m_max[i],
                tmin: d.temperature_2m_min[i],
                wind: d.wind_speed_10m_max[i],
                precip: d.precipitation_probability_max[i],
                uv: d.uv_index_max[i],
                cloud: d.cloud_cover_mean[i]
            };
            day.score = scoreDay(day);
            day.city = city.name;
            all.push(day);
        }
    }

    all.sort((a, b) => b.score - a.score);
    return all;
}

function showCompare(results) {
    const box = document.getElementById("compareResult");
    const msg = document.getElementById("compareMessage");

    if (results.length === 0) {
        msg.textContent = "Ничего не нашлось";
        box.innerHTML = "";
        return;
    }

    let html = "<table border='1' cellpadding='4'>";
    html += "<tr><th>Город</th><th>Дата</th><th>Темп</th><th>Ветер</th><th>Осадки %</th><th>УФ</th><th>Облачность</th><th>Балл</th></tr>";

    for (const r of results) {
        html += "<tr>";
        html += "<td>" + r.city + "</td>";
        html += "<td>" + r.date + "</td>";
        html += "<td>" + r.tmin + ".." + r.tmax + "</td>";
        html += "<td>" + r.wind + "</td>";
        html += "<td>" + r.precip + "</td>";
        html += "<td>" + r.uv + "</td>";
        html += "<td>" + r.cloud + "</td>";
        html += "<td><b>" + r.score + "</b></td>";
        html += "</tr>";
    }
    html += "</table>";

    const best = results[0];
    html += "<p><b>Лучше всего:</b> " + best.city + ", " + best.date + " (балл " + best.score + ")</p>";

    box.innerHTML = html;
    msg.textContent = "";
}

document.getElementById("compareBtn").addEventListener("click", async function() {
    const c1 = document.getElementById("compareCity1").value.trim();
    const c2 = document.getElementById("compareCity2").value.trim();
    const c3 = document.getElementById("compareCity3").value.trim();

    const names = [c1, c2, c3].filter(x => x);
    if (names.length < 3) {
        document.getElementById("compareMessage").textContent = "Нужно три города";
        return;
    }

    document.getElementById("compareMessage").textContent = "Считаю...";
    const res = await compareCities(names);
    showCompare(res);
});