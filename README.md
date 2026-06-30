# 🌤️ SkyPulse — Weather App

A **premium, real-time weather web app** built with HTML, CSS, and JavaScript.  
Search any city worldwide to get live weather data and a 7-day forecast.

![SkyPulse Preview](https://img.shields.io/badge/SkyPulse-Weather%20App-4f8ef7?style=for-the-badge&logo=cloud&logoColor=white)

---

## ✨ Features

- 🔍 **City Search** — Search any city in the world
- 🌡️ **Current Weather** — Temperature, feels like, humidity, wind speed, visibility
- 📅 **7-Day Forecast** — Daily high/low with weather icons and descriptions
- 🌅 **Sunrise & Sunset** — Accurate local times
- 💧 **Detailed Stats** — Pressure, UV index (with OneCall API)
- 🎨 **Dynamic Themes** — Background adapts to weather conditions (sunny, rainy, cloudy, night, snow)
- 📱 **Fully Responsive** — Works on mobile, tablet, and desktop
- ✨ **Glassmorphism UI** — Premium dark design with smooth animations

---

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/weather-app.git
cd weather-app
```

### 2. Get a Free API Key

1. Go to [OpenWeatherMap](https://openweathermap.org/api) and sign up (free)
2. Navigate to **API Keys** in your account dashboard
3. Copy your API key (activation may take ~10 minutes)

### 3. Add Your API Key

Open `app.js` and replace the placeholder:

```js
const API_KEY = "YOUR_API_KEY_HERE"; // ← Replace this
```

### 4. Open the App

Simply open `index.html` in your browser — no build step required!

```bash
# macOS / Linux
open index.html

# Windows
start index.html
```

---

## 📁 Project Structure

```
weather-app/
├── index.html      # App structure & layout
├── style.css       # Premium glassmorphism styles
├── app.js          # Weather API logic & rendering
├── .gitignore      # Keeps your API key safe
└── README.md       # This file
```

---

## 🌐 API Reference

| API Endpoint | Purpose | Tier |
|---|---|---|
| `geo/1.0/direct` | City → Coordinates | Free |
| `data/2.5/weather` | Current weather | Free |
| `data/2.5/forecast` | 5-day / 3-hour forecast | Free |
| `data/2.5/onecall` | Full 7-day forecast + UV | OneCall (older accounts free) |

> **Note:** The app automatically tries OneCall first for a true 7-day forecast.  
> If unavailable, it gracefully falls back to the 5-day free forecast.

---

## 🔐 Security Note

> ⚠️ **Never commit your API key to a public repository!**

This project uses a placeholder (`YOUR_API_KEY_HERE`) in `app.js`.  
Your real key should only exist in your **local copy** of `app.js`.

The `.gitignore` is pre-configured to remind you of this.

---

## 📸 Tech Stack

- **HTML5** — Semantic structure & SEO meta tags
- **CSS3** — Glassmorphism, CSS variables, animations, responsive grid
- **Vanilla JavaScript** — Fetch API, async/await, DOM manipulation
- **OpenWeatherMap API** — Weather data provider

---

