# Spotify Listening Activity Dashboard (stats.fm Clone)

An interactive, high-fidelity single-page web dashboard to analyze and visualize Spotify listening history. The application runs locally or in any web browser, featuring offline privacy-focused parsing of official Spotify data exports, pre-loaded premium Demo data, interactive analytics charts, and optional Spotify Web API enrichment.

---

## Features & Goals

1. **Stunning Premium Interface**
   - Modern dark mode inspired by Spotify (pure black, rich dark grays, and glowing Spotify Green `#1DB954`).
   - Glassmorphism design system using backdrop filters, glowing borders, and vibrant radial gradient backdrops.
   - Smooth micro-interactions, spring animations on hover, and responsive grid layouts.

2. **Dual-Mode Data Processing**
   - **Demo Mode**: Active by default. Instantly populates the dashboard with a comprehensive, realistic, and rich set of listening history (thousands of streams over a year across diverse artists and tracks) so the user is "wowed" immediately without needing to upload files.
   - **User Upload Mode**: Drag-and-drop or select official Spotify data files (`StreamingHistory*.json` or `endsong_*.json`). The files are processed *entirely in-browser* for complete privacy.

3. **Multi-Timeframe Filtering**
   - Seamlessly toggle all metrics, lists, and charts between **Week**, **Month**, **Year**, and **All Time** timeframes.

4. **Rich Analytics & Visualizations**
   - **Key Metrics Overview**: Total listen time (Hours/Minutes), total tracks streamed, unique artists, unique albums, and average daily streams.
   - **Top Tracks List**: Visual cards with play count, duration, rank, and popularity indicator.
   - **Top Artists List**: Visual cards with play count, total time listened, and primary genre.
   - **Top Albums List**: Visual cards grouping tracks into albums.
   - **Genre Insights**: Beautiful doughnut/radar charts of favorite genres.
   - **Activity Patterns**: Interactive charts showing hourly activity (e.g., peak streaming hours) and daily/weekly streaming volume.
   - **"Listening Persona" Card**: Fun Spotify-wrapped style personality generator based on your data (e.g., "The Night Owl", "The Genre Hopper", "The Serial Repeater").

5. **Optional Spotify Web API Enrichment**
   - A dedicated settings panel where users can paste a Spotify Access Token to dynamically fetch and display real album artwork, artist portraits, and popularity metrics for their top tracks.

---

## User Review Required

> [!IMPORTANT]
> The application is designed to run entirely in the browser as a client-side Single Page Application (SPA). This means it is incredibly fast, completely private (none of your private listening history is sent to a server), and easily hosted on GitHub Pages or run locally. 
> Please review and approve this design, or let me know if you would prefer a backend-driven approach (e.g. Next.js with a Node server).

> [!TIP]
> Since standard Spotify history exports do not contain artist genres or album art, we will:
> 1. Supply pre-mapped genres and details for top popular artists in our demo database.
> 2. Allow users to connect to the official Spotify Web API using a temporary Access Token to fetch real-time artwork and detailed artist genres directly into their browser!

---

## Proposed Folder Structure

We will organize the code cleanly in the workspace directory `/home/ovigue/Documents/Spotify`:

```text
/home/ovigue/Documents/Spotify/
├── index.html          # Main application page (semantic HTML, SEO, modern layout)
├── style.css           # Vanilla CSS - Glassmorphism, animations, variables, layout
├── app.js              # Application core logic: states, filters, event listeners
├── parser.js           # Spotify data export parser & file handlers
├── demo-data.js        # High-quality mock listening data and database mapping
└── spotify-api.js      # Spotify API integration helpers (artwork, metadata)
```

---

## Proposed Changes

### Core Dashboard Component

#### [NEW] [index.html](file:///home/ovigue/Documents/Spotify/index.html)
- Define a beautiful grid layout using modern semantic tags (`<header>`, `<main>`, `<aside>`, `<footer>`).
- Standard HTML head including SEO meta tags, Google Fonts (Outfit and Inter), and Chart.js CDN.
- Structural layout:
  - Sidebar: Navigation links (Dashboard, Top Tracks, Top Artists, Top Albums, Genres, Settings) + File Uploader component.
  - Main Dashboard Content:
    - Timeframe selector buttons (Week, Month, Year, All Time).
    - Top Stat Cards: Listening Time, Play Count, Unique Artists, Unique Albums.
    - Charts Section: Main Activity Chart (line/bar), Hourly Heatmap (radar/bar), Genre Distribution (doughnut).
    - Rankings Section: Two-column grid showing top artists and tracks.
    - Settings panel for Spotify Web API enrichment.

#### [NEW] [style.css](file:///home/ovigue/Documents/Spotify/style.css)
- Implement a gorgeous, unified CSS Variable design system:
  - Primary color: `#1DB954` (Spotify Green), Hover: `#1ed760`.
  - Dark theme backgrounds: `#0b0b0b` (Deep dark), `#121212` (Card base), `#181818` (Card hover).
  - Ambient glows: Radial gradients in the background to create deep neon depth.
  - Fonts: `Outfit` for sleek headers, `Inter` for clean text.
- Glassmorphic panels: `background: rgba(24, 24, 24, 0.6); backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.05);`.
- Custom components: Smooth animations for file upload area, elegant progress bars, beautiful list item numbers, custom styled scrollbars.
- Responsive breakpoints to ensure mobile/tablet layouts look just as stunning as the desktop experience.

#### [NEW] [demo-data.js](file:///home/ovigue/Documents/Spotify/demo-data.js)
- Provide a robust mock dataset consisting of 2,000+ realistic listening sessions over a 12-month period.
- Diversify across 5+ distinct genres (Synthwave, Indie Rock, Lo-Fi Beat, Classic Jazz, Modern Pop).
- Include comprehensive artist mappings to ensure high-fidelity calculations.
- Hardcode realistic durations (`msPlayed`) and timestamps (`ts` / `endTime`) so the weekly, monthly, and yearly filters show real, dynamic variance.

#### [NEW] [parser.js](file:///home/ovigue/Documents/Spotify/parser.js)
- Fast, secure parser to handle both forms of Spotify account data:
  - Quick Download files: `StreamingHistory*.json` (`endTime`, `artistName`, `trackName`, `msPlayed`).
  - Extended History files: `endsong_*.json` (`ts`, `master_metadata_album_artist_name`, `master_metadata_track_name`, `ms_played`, etc.).
- Robust validation, duplicate detection, and automated chronological sorting.
- Calculate listening hours, skip counts, and top rankings efficiently.

#### [NEW] [spotify-api.js](file:///home/ovigue/Documents/Spotify/spotify-api.js)
- Lightweight client to fetch details from the Spotify Web API.
- Functions to query tracks/artists to fetch actual album art, artist profile pictures, and dynamic genres.
- Optional client-side caching to prevent rate-limiting and accelerate rendering.

#### [NEW] [app.js](file:///home/ovigue/Documents/Spotify/app.js)
- Coordinate dashboard states: active tab, active timeframe, uploaded vs. demo dataset.
- Initialize and update Chart.js instances dynamically based on active timeframe filters.
- Build search bars and filtering capabilities (e.g. searching top track lists, toggling list views from Top 5 to Top 50).
- Dynamically render cards for tracks, artists, and albums.
- Generate the "Listening Persona" card using logical heuristics (e.g. if average skip rate is high, "The Hyper-Active Skipper"; if listening peaks between 12 AM and 5 AM, "The Night Owl").

---

## Verification Plan

### Automated & Manual Verification
1. **Local Server Launch**: Run a light local web server (e.g., Python's `http.server` or `npm http-server`) and use the browser subagent to verify page load, rendering quality, and responsiveness.
2. **Visual Checklist & UX Verification**:
   - Confirm CSS styling, variables, glassmorphism backdrop blur, and text readable contrasts.
   - Verify that hovering over cards displays modern scale adjustments and glowing borders.
   - Confirm that switching between timeframes (Week, Month, Year, All Time) instantly recalculates all metrics and redraws the charts.
3. **Data Parser Validation**:
   - Load sample `StreamingHistory` files to ensure they parse smoothly and replace Demo data automatically.
   - Test invalid files to ensure clean error popups are displayed.
4. **Interactive Chart Checks**:
   - Hover over chart tooltips to verify layout and label readability.
   - Test window resizing to check Chart.js container responsiveness.
