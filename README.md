# Spotify Listening Analytics & Insights Dashboard

Built a premium, client-side Spotify Listening Activity visual dashboard. The application is completely local, private, and offline-compatible, allowing you to load and parse raw Spotify streaming history exports seamlessly in your browser.

---

## 📸 Flawless UI Visual Verification

Here is the finished product in its full glory, rendering beautiful glassmorphic visual cards, glowing green highlights, typography, and fully populated stats in **Demo Mode**:

![Stunning stats.fm Dashboard Interface](Screenshot.png)


---

## 🛠️ Codebase Architecture & Components

The application is structured as a modular client-side Single Page Application (SPA), which guarantees that your listening history is parsed *locally in-browser* and is never uploaded to any external server.

```mermaid
graph TD
    index[index.html - Dashboard Layout]
    style[style.css - Design System & Variables]
    parser[parser.js - History JSON Parser]
    demo[demo-data.js - 2,500+ Procedural Streams]
    api[spotify-api.js - Caching Spotify API Helper]
    app[app.js - Central Controller & Chart Drivers]

    index --> style
    app --> index
    app --> parser
    app --> demo
    app --> api
```

### 1. Structure & Layout
* **[index.html](index.html)**: Declares a semantic HTML5 grid layout containing sidebar navigation (using modern inline SVGs), statistics cards, list containers, search fields, a drag-and-drop file import terminal, and Chart.js wrappers.
* **[style.css](style.css)**: Our unified design system token set. Employs radial glow backdrops, Backdrop-Filters (`blur(16px)`), pure black canvas, Spotify accent green colors, custom styled webkit scrollbars, and fluid spring animations on hover.

### 2. Logic & Core Utilities
* **[parser.js](parser.js)**: A secure, in-browser parser that detects whether files are standard Spotify **Account Data** (`StreamingHistory*.json`) or **Extended history** (`endsong_*.json`), normalizes keys into unified schema records, eliminates duplicates, and sorts entries chronologically.
* **[demo-data.js](demo-data.js)**: Houses royalty-free asset maps (Unsplash album/artist arts) and a programmatic generator that synthesizes 2,500+ streaming entries spanning 365 days. It applies hour and day distribution weights to simulate incredibly authentic listening curves out-of-the-box.
* **[spotify-api.js](spotify-api.js)**: Lightweight Spotify API helper that searches tracks and artists to download real album covers, artist graphics, and authentic genre lists. It features LocalStorage caching to safeguard rate-limiting.
* **[app.js](app.js)**: The brain of the dashboard. Coordinates states (current timeframe, active tab), updates Chart.js graphs dynamically, processes list searching, and features a "Listening Personality" generator using heuristic models (e.g. "The Night Owl", "The Devoted Super-Fan").

---

## 🚀 How to Run and Explore Your Dashboard

### Step 1: Open the Application
The web application is served locally on port `8000`. You can access it immediately at:
👉 **[http://localhost:8000/](http://localhost:8000/)**

### Step 2: Upload Your Real Listening History
If you want to view your own real listening stats:
1. Go to the **Import Data** sidebar tab on the web application.
2. Follow the detailed steps listed on that screen to download your streaming ZIP directly from your Spotify Account Privacy page.
3. Drag & drop or browse and select your `StreamingHistory*.json` or `endsong_*.json` files.
4. The dashboard will instantly process your files, switch to the Dashboard, and replace all demo values with your personalized music metrics!

### Step 3: Enrich with Spotify Artwork & Real Genres
Since raw Spotify text dumps do not contain graphics or artist genres, you can hook into official Spotify servers:
1. Click on the **Settings** sidebar tab.
2. Follow the quick instructions to get a temporary OAuth Token (which takes 1 click).
3. Paste the token and click **"Enrich Top Cards Now"**.
4. The dashboard will fetch actual artwork and music genres, save them to your browser cache, and redraw your rankings cards with authentic images!
