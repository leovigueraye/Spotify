/**
 * app.js - Main Application Controller
 * Manages state, events, data calculations, lists, search, and Chart.js instances.
 */

// Global App State
const app = {
  activeHistory: [],
  isDemoMode: true,
  activeTimeframe: 'year',
  activeTab: 'overview',
  
  // Chart.js instances to allow clean redrawing
  charts: {
    activity: null,
    genres: null,
    hourly: null
  },

  // Initialize the dashboard
  init() {
    console.log("Initializing stats.fm Spotify Dashboard...");
    
    // 1. Set up Navigation Event Listeners
    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const tab = e.currentTarget.getAttribute('data-tab');
        this.switchTab(tab);
      });
    });

    // 2. Set up Timeframe Pill Filters
    document.querySelectorAll('.timeframe-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.timeframe-btn').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        this.activeTimeframe = e.currentTarget.getAttribute('data-timeframe');
        this.updateDashboard();
      });
    });

    // 3. Set up File Upload Listeners
    this.setupFileUpload();

    // 4. Set up Search Listeners
    this.setupSearch();

    // 5. Load Default Demo Data
    this.loadDemoData();

    // 6. Update cache details count
    this.updateCacheCountLabel();
  },

  /**
   * Load the rich procedural demo dataset
   */
  loadDemoData() {
    this.isDemoMode = true;
    const rawHistory = window.generateDemoListeningHistory();
    this.activeHistory = rawHistory.map(item => SpotifyParser.normalizeRecord(item)).filter(Boolean);
    
    // Update badge status
    const dot = document.getElementById('indicator-dot');
    const label = document.getElementById('indicator-text');
    dot.className = "status-indicator"; // Orange default
    label.textContent = "Demo Mode Active";

    document.getElementById('btn-reset-demo').style.display = "none";
    document.getElementById('greeting-title').textContent = "Good Day, Music Lover";
    document.getElementById('greeting-subtitle').textContent = "Explore realistic analytics. Import your own Spotify history files anytime!";

    this.updateDashboard();
  },

  /**
   * Switch Active Sidebar Tab View
   */
  switchTab(tabId) {
    this.activeTab = tabId;

    // Toggle active classes on Sidebar Navigation Items
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.remove('active');
      if (item.getAttribute('data-tab') === tabId) {
        item.classList.add('active');
      }
    });

    // Toggle panels visibility
    document.querySelectorAll('.view-panel').forEach(panel => {
      panel.classList.remove('active');
    });
    
    const targetPanel = document.getElementById(`panel-${tabId}`);
    if (targetPanel) {
      targetPanel.classList.add('active');
    }

    // Scroll to top of content
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Handle any tab specific initializations
    if (tabId === 'overview') {
      document.getElementById('timeframe-container').style.display = 'flex';
      this.updateDashboard();
    } else {
      // Hide timeframe container on details page (they show all data or use search)
      document.getElementById('timeframe-container').style.display = 'none';
      
      if (tabId === 'tracks') this.renderDetailedTracks();
      if (tabId === 'artists') this.renderDetailedArtists();
      if (tabId === 'albums') this.renderDetailedAlbums();
    }
  },

  /**
   * Get dynamic timeframe date boundary relative to maximum log entry (avoids empty data ranges)
   */
  getTimeframeRange(historyData) {
    if (historyData.length === 0) return { start: new Date(), end: new Date() };

    // Get max date in log (the most recent listening event)
    const end = new Date(historyData[historyData.length - 1].ts);
    const start = new Date(end);

    if (this.activeTimeframe === 'week') {
      start.setDate(end.getDate() - 7);
    } else if (this.activeTimeframe === 'month') {
      start.setDate(end.getDate() - 30);
    } else if (this.activeTimeframe === 'year') {
      start.setDate(end.getDate() - 365);
    } else {
      // All Time
      start.setTime(new Date(historyData[0].ts).getTime());
    }

    return { start, end };
  },

  /**
   * Returns data matching the current active timeframe
   */
  getFilteredData() {
    const range = this.getTimeframeRange(this.activeHistory);
    return this.activeHistory.filter(item => {
      const d = new Date(item.ts);
      return d >= range.start && d <= range.end;
    });
  },

  /**
   * Re-aggregates dashboard metrics, list rankings, and graphs based on selected filters
   */
  updateDashboard() {
    const filtered = this.getFilteredData();
    
    if (filtered.length === 0) {
      this.renderEmptyDashboard();
      return;
    }

    // 1. Calculate General Aggregates
    let totalMs = 0;
    let skipsCount = 0;
    const uniqueArtists = new Set();
    const uniqueTracks = new Set();

    filtered.forEach(item => {
      totalMs += item.msPlayed;
      uniqueArtists.add(item.artist);
      uniqueTracks.add(`${item.track}_${item.artist}`);
      if (item.skipped) skipsCount++;
    });

    const hoursListened = Math.round(totalMs / 1000 / 60 / 60);
    const minsRemaining = Math.round((totalMs / 1000 / 60) % 60);

    // Update Counter values
    document.getElementById('stat-time').textContent = `${hoursListened}h ${minsRemaining}m`;
    document.getElementById('stat-plays').textContent = filtered.length.toLocaleString();
    document.getElementById('stat-artists').textContent = uniqueArtists.size.toLocaleString();
    document.getElementById('stat-tracks').textContent = uniqueTracks.size.toLocaleString();

    // Trend Labels (fun details)
    document.getElementById('stat-time-sub').innerHTML = `~${Math.round(totalMs / filtered.length / 1000 / 60)} min / track`;
    document.getElementById('stat-plays-sub').textContent = `${Math.round(skipsCount / filtered.length * 100)}% skipped early`;
    document.getElementById('stat-artists-sub').textContent = "Active exploration";
    document.getElementById('stat-tracks-sub').textContent = "Diverse rotations";

    // 2. Aggregate lists
    const tracksRank = this.aggregateData(filtered, 'track_artist');
    const artistsRank = this.aggregateData(filtered, 'artist');
    const albumsRank = this.aggregateData(filtered, 'album_artist');

    // 3. Render Dashboard Rankings columns (Top 5)
    this.renderTopRankingsDashboard(tracksRank, artistsRank);

    // 4. Determine Listening Persona
    this.generateListeningPersona(filtered, skipsCount, artistsRank);

    // 5. Draw Graphs
    this.renderActivityChart(filtered);
    this.renderGenresChart(artistsRank);
    this.renderHourlyChart(filtered);
  },

  /**
   * Renders empty states if timeframe has no log entries
   */
  renderEmptyDashboard() {
    document.getElementById('stat-time').textContent = "0 hrs";
    document.getElementById('stat-plays').textContent = "0";
    document.getElementById('stat-artists').textContent = "0";
    document.getElementById('stat-tracks').textContent = "0";
    // Clean lists
    document.getElementById('dashboard-top-tracks').innerHTML = "<div class='status-badge' style='margin:auto;'>No data in range</div>";
    document.getElementById('dashboard-top-artists').innerHTML = "<div class='status-badge' style='margin:auto;'>No data in range</div>";
  },

  /**
   * Multi-key Aggregation (helper)
   */
  aggregateData(history, type) {
    const map = new Map();

    history.forEach(item => {
      let key;
      if (type === 'track_artist') {
        key = `${item.track}_${item.artist}`;
      } else if (type === 'album_artist') {
        key = `${item.album}_${item.artist}`;
      } else {
        key = item.artist;
      }

      if (!map.has(key)) {
        map.set(key, {
          track: item.track,
          artist: item.artist,
          album: item.album || "Unknown Album",
          count: 0,
          msPlayed: 0
        });
      }

      const entry = map.get(key);
      entry.count++;
      entry.msPlayed += item.msPlayed;
    });

    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  },

  /**
   * Return cached or static artwork mappings
   */
  getMediaAsset(name, type) {
    // 1. Check LocalStorage Spotify Caches first
    if (type === 'track') {
      const cached = SpotifyAPI.getCache(`track_${name.toLowerCase()}`);
      if (cached?.image) return cached.image;
      
      // Fallback to Demo metadata
      const demoMatch = window.DEMO_METADATA.tracks[name];
      if (demoMatch?.image) return demoMatch.image;

      // Generative colorful avatar box based on hash
      return `https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&h=100&fit=crop`;
    }

    if (type === 'artist') {
      const cached = SpotifyAPI.getCache(`artist_${name.toLowerCase()}`);
      if (cached?.image) return cached.image;

      // Fallback to Demo
      const demoMatch = window.DEMO_METADATA.artists[name];
      if (demoMatch?.image) return demoMatch.image;

      // Generative avatar
      return `https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=100&h=100&fit=crop`;
    }

    if (type === 'album') {
      // Find a track that is on this album to steal its image!
      const trackKey = Object.keys(window.DEMO_METADATA.tracks).find(t => window.DEMO_METADATA.tracks[t].album === name);
      if (trackKey) return window.DEMO_METADATA.tracks[trackKey].image;

      return `https://images.unsplash.com/photo-1506157786151-b8491531f063?w=100&h=100&fit=crop`;
    }
  },

  /**
   * Renders the Top 5 Columns on the Dashboard Home
   */
  renderTopRankingsDashboard(tracks, artists) {
    const trackListEl = document.getElementById('dashboard-top-tracks');
    const artistListEl = document.getElementById('dashboard-top-artists');

    // 1. Tracks Column
    trackListEl.innerHTML = "";
    const topTracks = tracks.slice(0, 5);
    const maxTrackPlays = topTracks[0]?.count || 1;

    topTracks.forEach((item, index) => {
      const rank = index + 1;
      const pct = (item.count / maxTrackPlays) * 100;
      const imgUrl = this.getMediaAsset(item.track, 'track');
      
      const row = document.createElement('div');
      row.className = "ranking-item";
      row.innerHTML = `
        <span class="item-index">${rank}</span>
        <img class="item-cover" src="${imgUrl}" alt="${item.track}">
        <div class="item-details">
          <div class="item-title">${item.track}</div>
          <div class="item-subtitle">${item.artist}</div>
          <div class="visual-bar-container">
            <div class="visual-bar" style="width: ${pct}%"></div>
          </div>
        </div>
        <div class="item-value-container">
          <span class="item-value">${item.count}</span>
          <span class="item-subvalue">plays</span>
        </div>
      `;
      trackListEl.appendChild(row);
    });

    // 2. Artists Column
    artistListEl.innerHTML = "";
    const topArtists = artists.slice(0, 5);
    const maxArtistPlays = topArtists[0]?.count || 1;

    topArtists.forEach((item, index) => {
      const rank = index + 1;
      const pct = (item.count / maxArtistPlays) * 100;
      const imgUrl = this.getMediaAsset(item.artist, 'artist');

      const row = document.createElement('div');
      row.className = "ranking-item";
      row.innerHTML = `
        <span class="item-index">${rank}</span>
        <img class="item-cover item-artist-pic" src="${imgUrl}" alt="${item.artist}">
        <div class="item-details">
          <div class="item-title">${item.artist}</div>
          <div class="item-subtitle">${Math.round(item.msPlayed / 1000 / 60 / 60)} hrs listened</div>
          <div class="visual-bar-container">
            <div class="visual-bar" style="width: ${pct}%"></div>
          </div>
        </div>
        <div class="item-value-container">
          <span class="item-value">${item.count}</span>
          <span class="item-subvalue">plays</span>
        </div>
      `;
      artistListEl.appendChild(row);
    });
  },

  /**
   * Listening Wrapped-style Personality Engine
   */
  generateListeningPersona(history, skips, artistsRank) {
    const totalCount = history.length;
    const skipRate = skips / totalCount;
    
    // Heuristic calculations:
    let hoursMidnightToFive = 0;
    history.forEach(item => {
      const hour = new Date(item.ts).getHours();
      if (hour >= 23 || hour <= 4) hoursMidnightToFive++;
    });

    const nightOwlPct = hoursMidnightToFive / totalCount;

    let personaName = "The Music Enthusiast";
    let personaDesc = "You appreciate the art of listening. You give tracks full attention and enjoy exploring varied sound systems.";
    let vibe = "Balanced Chill";
    let score = `${Math.round((1 - skipRate) * 100)}% Focus`;

    if (nightOwlPct > 0.22) {
      personaName = "The Late-Night Voyager";
      personaDesc = "You find your sonic solace after dark. Your listening spikes dramatically when the world goes quiet.";
      vibe = "Ambient / Synth";
      score = `${Math.round(nightOwlPct * 100)}% Midnight`;
    } else if (skipRate > 0.28) {
      personaName = "The Sonic Nomad";
      personaDesc = "You move fast, skipping tracks regularly to seek out immediate musical sparks. Patience is overrated!";
      vibe = "Fast Tempo";
      score = `${Math.round(skipRate * 100)}% Skip rate`;
    } else if (artistsRank[0] && (artistsRank[0].count / totalCount) > 0.18) {
      personaName = "The Devoted Super-Fan";
      personaDesc = `You are deeply loyal. ${artistsRank[0].artist} dominates your playlist, representing a primary anchor of your identity.`;
      vibe = artistsRank[0].artist;
      score = "Unwavering Loyalty";
    } else if (totalCount > 150) {
      personaName = "The Sound Explorer";
      personaDesc = "Your library expands across multiple sound spheres. You love hopping genres to match your active, energetic lifestyle.";
      vibe = "Dynamic Pop";
      score = "Wide Variety";
    }

    // Populate Widget elements
    document.getElementById('persona-name').textContent = personaName;
    document.getElementById('persona-description').textContent = personaDesc;
    document.getElementById('persona-stat1').textContent = vibe;
    document.getElementById('persona-stat2').textContent = score;
  },

  /**
   * ==========================================
   * CHARTS SECTION
   * ==========================================
   */

  /**
   * Render Activity Chart (Daily Volume Over Time)
   */
  renderActivityChart(history) {
    const ctx = document.getElementById('chart-activity').getContext('2d');
    
    // Group listening into bins based on timeframe
    let labels = [];
    let datasetsHours = [];
    const range = this.getTimeframeRange(this.activeHistory);

    if (this.activeTimeframe === 'week') {
      // 7 Days of week
      labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const hourlyBins = new Array(7).fill(0);
      
      history.forEach(item => {
        // Adjust JS getDay() Mon-Sun indices (normally Sun is 0, Mon is 1)
        const d = new Date(item.ts);
        let dayIdx = d.getDay() - 1;
        if (dayIdx === -1) dayIdx = 6; // Sunday
        hourlyBins[dayIdx] += item.msPlayed / 1000 / 60 / 60; // to hours
      });

      datasetsHours = hourlyBins.map(h => parseFloat(h.toFixed(1)));
    } 
    else if (this.activeTimeframe === 'month') {
      // 30 Days (Grouped by 5-day intervals)
      labels = ['Day 1-5', 'Day 6-10', 'Day 11-15', 'Day 16-20', 'Day 21-25', 'Day 26-30'];
      const bins = new Array(6).fill(0);
      
      history.forEach(item => {
        const d = new Date(item.ts);
        const diffTime = Math.abs(range.end - d);
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        const index = Math.min(5, Math.floor((30 - diffDays - 1) / 5));
        if (index >= 0) {
          bins[index] += item.msPlayed / 1000 / 60 / 60;
        }
      });

      datasetsHours = bins.map(h => parseFloat(h.toFixed(1)));
    } 
    else {
      // Year / All Time (Group by month of the year)
      labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const bins = new Array(12).fill(0);

      history.forEach(item => {
        const month = new Date(item.ts).getMonth(); // 0-11
        bins[month] += item.msPlayed / 1000 / 60 / 60;
      });

      datasetsHours = bins.map(h => parseFloat(h.toFixed(1)));
    }

    if (this.charts.activity) this.charts.activity.destroy();

    // Create Gradient fill for Line
    const gradient = ctx.createLinearGradient(0, 0, 0, 200);
    gradient.addColorStop(0, 'rgba(29, 185, 84, 0.4)');
    gradient.addColorStop(1, 'rgba(29, 185, 84, 0.0)');

    this.charts.activity = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Hours Streamed',
          data: datasetsHours,
          borderColor: '#1DB954',
          borderWidth: 3,
          backgroundColor: gradient,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#1DB954',
          pointBorderColor: '#fff',
          pointHoverRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#181818',
            titleColor: '#fff',
            bodyColor: '#b3b3b3',
            borderColor: 'rgba(255,255,255,0.1)',
            borderWidth: 1,
            displayColors: false
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#a7a7a7', font: { family: 'Inter', size: 10 } }
          },
          y: {
            grid: { color: 'rgba(255, 255, 255, 0.05)' },
            ticks: { color: '#a7a7a7', font: { family: 'Inter', size: 10 } }
          }
        }
      }
    });
  },

  /**
   * Render Top Genres Doughnut Chart
   */
  renderGenresChart(artistsRank) {
    const ctx = document.getElementById('chart-genres').getContext('2d');
    
    // Aggregate genres
    const genreMap = {};
    artistsRank.forEach(item => {
      // Find artist genres
      let genres = [];
      const cached = SpotifyAPI.getCache(`artist_${item.artist.toLowerCase()}`);
      
      if (cached?.genres && cached.genres.length > 0) {
        genres = cached.genres;
      } else if (window.DEMO_METADATA.artists[item.artist]) {
        genres = window.DEMO_METADATA.artists[item.artist].genres;
      }

      genres.forEach(g => {
        genreMap[g] = (genreMap[g] || 0) + item.count;
      });
    });

    // Sort genres by frequency
    const sortedGenres = Object.keys(genreMap)
      .map(k => ({ name: k, value: genreMap[k] }))
      .sort((a,b) => b.value - a.value);

    // Fallback if empty (e.g. uploaded user history has no cached genres yet)
    let labels = [];
    let values = [];
    if (sortedGenres.length === 0) {
      labels = ["Connect Spotify API", "To view customized", "listening genres"];
      values = [1, 1, 1];
    } else {
      labels = sortedGenres.slice(0, 5).map(g => g.name);
      values = sortedGenres.slice(0, 5).map(g => g.value);
    }

    if (this.charts.genres) this.charts.genres.destroy();

    const spotifyPalette = ['#1DB954', '#3498db', '#f1c40f', '#9b59b6', '#e74c3c', '#95a5a6'];

    this.charts.genres = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: values,
          backgroundColor: spotifyPalette.slice(0, labels.length),
          borderWidth: 2,
          borderColor: '#121212'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '72%',
        plugins: {
          legend: {
            position: 'right',
            labels: {
              color: '#a7a7a7',
              font: { family: 'Inter', size: 10, weight: 600 },
              boxWidth: 8
            }
          },
          tooltip: {
            backgroundColor: '#181818',
            titleColor: '#fff',
            bodyColor: '#b3b3b3',
            borderColor: 'rgba(255,255,255,0.1)',
            borderWidth: 1
          }
        }
      }
    });
  },

  /**
   * Render Hourly Activity Radar Heatmap
   */
  renderHourlyChart(history) {
    const ctx = document.getElementById('chart-hourly').getContext('2d');
    
    // Group into 24 hour buckets
    const hourlyBins = new Array(24).fill(0);
    
    history.forEach(item => {
      const hour = new Date(item.ts).getHours(); // 0-23
      hourlyBins[hour]++;
    });

    // Format labels: 12 AM, 4 AM, 8 AM, 12 PM, 4 PM, 8 PM, etc.
    const labels = Array.from({ length: 24 }, (_, i) => {
      const val = i % 12 === 0 ? 12 : i % 12;
      const suff = i >= 12 ? 'PM' : 'AM';
      return `${val} ${suff}`;
    });

    if (this.charts.hourly) this.charts.hourly.destroy();

    const radarGradient = ctx.createRadialGradient(100, 100, 0, 100, 100, 100);
    radarGradient.addColorStop(0, 'rgba(29, 185, 84, 0.05)');
    radarGradient.addColorStop(1, 'rgba(29, 185, 84, 0.35)');

    this.charts.hourly = new Chart(ctx, {
      type: 'radar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Tracks Listened',
          data: hourlyBins,
          borderColor: '#1DB954',
          borderWidth: 2,
          backgroundColor: 'rgba(29, 185, 84, 0.1)',
          pointBackgroundColor: '#1DB954',
          pointHoverRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#181818',
            borderColor: 'rgba(255,255,255,0.1)',
            borderWidth: 1
          }
        },
        scales: {
          r: {
            angleLines: { color: 'rgba(255, 255, 255, 0.05)' },
            grid: { color: 'rgba(255, 255, 255, 0.05)' },
            pointLabels: {
              color: '#a7a7a7',
              font: { family: 'Inter', size: 8 }
            },
            ticks: {
              display: false // hide numbers
            }
          }
        }
      }
    });
  },

  /**
   * ==========================================
   * FULL DETAILED TAB RENDERERS (Searchable)
   * ==========================================
   */

  renderDetailedTracks(searchTerm = "") {
    const listEl = document.getElementById('detailed-tracks-list');
    listEl.innerHTML = "";

    const aggregated = this.aggregateData(this.activeHistory, 'track_artist');
    
    // Apply search filter if present
    const query = searchTerm.toLowerCase().trim();
    const filtered = aggregated.filter(item => 
      item.track.toLowerCase().includes(query) || 
      item.artist.toLowerCase().includes(query)
    );

    if (filtered.length === 0) {
      listEl.innerHTML = "<div class='status-badge' style='margin:auto; width: fit-content;'>No matching tracks found</div>";
      return;
    }

    const maxCount = filtered[0]?.count || 1;

    filtered.forEach((item, index) => {
      const rank = index + 1;
      const pct = (item.count / maxCount) * 100;
      const imgUrl = this.getMediaAsset(item.track, 'track');

      // Populating popularity rating bar (max 10)
      const popRating = Math.min(10, Math.ceil(pct / 10));
      let popDots = "";
      for (let d = 1; d <= 10; d++) {
        popDots += `<div class="pop-dot ${d <= popRating ? 'filled' : ''}"></div>`;
      }

      const row = document.createElement('div');
      row.className = "detailed-item";
      row.innerHTML = `
        <span class="item-index" style="width:30px;">${rank}</span>
        <img class="item-cover" src="${imgUrl}" alt="${item.track}">
        <div class="item-details" style="margin-left: 0.5rem;">
          <div class="item-title" style="font-size: 1.05rem;">${item.track}</div>
          <div class="item-subtitle">${item.artist}</div>
          <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.35rem;">
            Total Listening Time: ${Math.round(item.msPlayed / 1000 / 60)} mins
          </div>
        </div>
        <div class="item-popularity-bar">
          <div class="pop-dot-track">${popDots}</div>
        </div>
        <div class="item-value-container" style="min-width: 80px;">
          <span class="item-value" style="font-size: 1.1rem;">${item.count}</span>
          <span class="item-subvalue">plays</span>
        </div>
      `;
      listEl.appendChild(row);
    });
  },

  renderDetailedArtists(searchTerm = "") {
    const listEl = document.getElementById('detailed-artists-list');
    listEl.innerHTML = "";

    const aggregated = this.aggregateData(this.activeHistory, 'artist');
    
    const query = searchTerm.toLowerCase().trim();
    const filtered = aggregated.filter(item => 
      item.artist.toLowerCase().includes(query)
    );

    if (filtered.length === 0) {
      listEl.innerHTML = "<div class='status-badge' style='margin:auto; width: fit-content;'>No matching artists found</div>";
      return;
    }

    const maxCount = filtered[0]?.count || 1;

    filtered.forEach((item, index) => {
      const rank = index + 1;
      const pct = (item.count / maxCount) * 100;
      const imgUrl = this.getMediaAsset(item.artist, 'artist');

      const popRating = Math.min(10, Math.ceil(pct / 10));
      let popDots = "";
      for (let d = 1; d <= 10; d++) {
        popDots += `<div class="pop-dot ${d <= popRating ? 'filled' : ''}"></div>`;
      }

      const row = document.createElement('div');
      row.className = "detailed-item";
      row.innerHTML = `
        <span class="item-index" style="width:30px;">${rank}</span>
        <img class="item-cover item-artist-pic" src="${imgUrl}" alt="${item.artist}">
        <div class="item-details" style="margin-left: 0.5rem;">
          <div class="item-title" style="font-size: 1.05rem;">${item.artist}</div>
          <div class="item-subtitle">${Math.round(item.msPlayed / 1000 / 60 / 60)} hours total listening</div>
        </div>
        <div class="item-popularity-bar">
          <div class="pop-dot-track">${popDots}</div>
        </div>
        <div class="item-value-container" style="min-width: 80px;">
          <span class="item-value" style="font-size: 1.1rem;">${item.count}</span>
          <span class="item-subvalue">plays</span>
        </div>
      `;
      listEl.appendChild(row);
    });
  },

  renderDetailedAlbums(searchTerm = "") {
    const listEl = document.getElementById('detailed-albums-list');
    listEl.innerHTML = "";

    const aggregated = this.aggregateData(this.activeHistory, 'album_artist');
    
    const query = searchTerm.toLowerCase().trim();
    const filtered = aggregated.filter(item => 
      item.album.toLowerCase().includes(query) || 
      item.artist.toLowerCase().includes(query)
    );

    if (filtered.length === 0) {
      listEl.innerHTML = "<div class='status-badge' style='margin:auto; width: fit-content;'>No matching albums found</div>";
      return;
    }

    const maxCount = filtered[0]?.count || 1;

    filtered.forEach((item, index) => {
      const rank = index + 1;
      const pct = (item.count / maxCount) * 100;
      const imgUrl = this.getMediaAsset(item.album, 'album');

      const popRating = Math.min(10, Math.ceil(pct / 10));
      let popDots = "";
      for (let d = 1; d <= 10; d++) {
        popDots += `<div class="pop-dot ${d <= popRating ? 'filled' : ''}"></div>`;
      }

      const row = document.createElement('div');
      row.className = "detailed-item";
      row.innerHTML = `
        <span class="item-index" style="width:30px;">${rank}</span>
        <img class="item-cover" src="${imgUrl}" alt="${item.album}">
        <div class="item-details" style="margin-left: 0.5rem;">
          <div class="item-title" style="font-size: 1.05rem;">${item.album}</div>
          <div class="item-subtitle">${item.artist}</div>
          <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.35rem;">
            Total duration: ${Math.round(item.msPlayed / 1000 / 60)} mins
          </div>
        </div>
        <div class="item-popularity-bar">
          <div class="pop-dot-track">${popDots}</div>
        </div>
        <div class="item-value-container" style="min-width: 80px;">
          <span class="item-value" style="font-size: 1.1rem;">${item.count}</span>
          <span class="item-subvalue">plays</span>
        </div>
      `;
      listEl.appendChild(row);
    });
  },

  /**
   * ==========================================
   * FILE UPLOAD DRAG & DROP LOGIC
   * ==========================================
   */
  setupFileUpload() {
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('file-uploader');
    const progressBox = document.getElementById('upload-progress-box');
    const progressBarFill = document.getElementById('upload-progress-bar-fill');
    const statusText = document.getElementById('upload-status-text');

    // Trigger input on click
    dropzone.addEventListener('click', () => fileInput.click());

    // Drag-over styling shifts
    ['dragenter', 'dragover'].forEach(name => {
      dropzone.addEventListener(name, (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
      }, false);
    });

    ['dragleave', 'drop'].forEach(name => {
      dropzone.addEventListener(name, (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
      }, false);
    });

    // Process dropped files
    dropzone.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      const files = dt.files;
      this.handleUploadedFiles(files);
    });

    // Process browsed files
    fileInput.addEventListener('change', (e) => {
      const files = e.target.files;
      this.handleUploadedFiles(files);
    });
  },

  async handleUploadedFiles(filesList) {
    if (filesList.length === 0) return;

    const progressBox = document.getElementById('upload-progress-box');
    const progressBarFill = document.getElementById('upload-progress-bar-fill');
    const statusText = document.getElementById('upload-status-text');

    progressBox.style.display = "flex";
    progressBarFill.style.width = "0%";
    statusText.textContent = `Reading ${filesList.length} files...`;

    const fileLoads = [];
    
    for (let i = 0; i < filesList.length; i++) {
      const file = filesList[i];
      
      if (!file.name.endsWith('.json')) {
        alert(`File "${file.name}" is not a JSON file. Please upload official Spotify JSON exports only.`);
        progressBox.style.display = "none";
        return;
      }

      fileLoads.push(new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          resolve({ name: file.name, content: e.target.result });
        };
        reader.onerror = (e) => reject(e);
        reader.readAsText(file);
      }));
    }

    try {
      const loadedFiles = await Promise.all(fileLoads);
      
      progressBarFill.style.width = "40%";
      statusText.textContent = "Processing and merging databases...";

      setTimeout(() => {
        try {
          const mergedData = SpotifyParser.processFiles(loadedFiles);
          
          if (mergedData.length === 0) {
            alert("No valid streaming history records could be found. Make sure you are uploading official StreamingHistory*.json or endsong_*.json files.");
            progressBox.style.display = "none";
            return;
          }

          progressBarFill.style.width = "100%";
          statusText.textContent = `Successfully imported ${mergedData.length.toLocaleString()} playback streams!`;

          // Apply new data state
          this.activeHistory = mergedData;
          this.isDemoMode = false;

          // Enable header controls
          document.getElementById('btn-reset-demo').style.display = "inline-flex";
          document.getElementById('greeting-title').textContent = "Welcome back, Listener";
          document.getElementById('greeting-subtitle').textContent = `Loaded customized history profile with ${mergedData.length.toLocaleString()} total plays.`;

          // Update Status Badge
          const dot = document.getElementById('indicator-dot');
          const label = document.getElementById('indicator-text');
          dot.className = "status-indicator ready";
          label.textContent = "Custom Data Active";

          setTimeout(() => {
            progressBox.style.display = "none";
            // Return to main overview tab
            this.switchTab('overview');
          }, 1000);

        } catch (parserErr) {
          alert(`Parsing failed: ${parserErr.message}`);
          progressBox.style.display = "none";
        }
      }, 500);

    } catch (err) {
      console.error(err);
      alert("An error occurred while uploading. Please make sure the files are not corrupted.");
      progressBox.style.display = "none";
    }
  },

  /**
   * Restores application back to procedurally populated mock set
   */
  resetToDemo() {
    if (confirm("Are you sure you want to unload your custom streaming data and revert to the rich Demo database?")) {
      this.loadDemoData();
    }
  },

  /**
   * ==========================================
   * SEARCH INPUTS BINDING
   * ==========================================
   */
  setupSearch() {
    document.getElementById('search-tracks').addEventListener('input', (e) => {
      this.renderDetailedTracks(e.target.value);
    });
    document.getElementById('search-artists').addEventListener('input', (e) => {
      this.renderDetailedArtists(e.target.value);
    });
    document.getElementById('search-albums').addEventListener('input', (e) => {
      this.renderDetailedAlbums(e.target.value);
    });
  },

  /**
   * ==========================================
   * SPOTIFY WEB API ENRICHMENT TRIGGER
   * ==========================================
   */
  async startSpotifyEnrichment() {
    const tokenInput = document.getElementById('spotify-token');
    const token = tokenInput.value.trim();

    if (!token) {
      alert("Please paste a valid temporary Spotify OAuth Access Token first.");
      return;
    }

    const btn = document.getElementById('btn-enrich');
    const statusBox = document.getElementById('enrich-status-box');
    const progressBarFill = document.getElementById('enrich-progress-bar-fill');
    const statusText = document.getElementById('enrich-status-text');

    btn.disabled = true;
    statusBox.classList.add('active');
    progressBarFill.style.width = "0%";
    statusText.textContent = "Preparing data lists for lookup... (0%)";

    try {
      // 1. Compile list of top 25 tracks and artists currently in the database to enrich
      const filtered = this.getFilteredData();
      const tracksToQuery = this.aggregateData(filtered, 'track_artist').slice(0, 25);
      const artistsToQuery = this.aggregateData(filtered, 'artist').slice(0, 25);

      statusText.textContent = "Enriching top track graphics... (10%)";
      
      // Query tracks API
      await SpotifyAPI.enrichDataList(tracksToQuery, 'track', token, (progressVal) => {
        const totalPct = Math.round(progressVal * 0.5);
        progressBarFill.style.width = `${totalPct}%`;
        statusText.textContent = `Fetching tracks metadata... (${totalPct}%)`;
      });

      statusText.textContent = "Enriching top artist descriptions... (50%)";

      // Query artists API
      await SpotifyAPI.enrichDataList(artistsToQuery, 'artist', token, (progressVal) => {
        const totalPct = 50 + Math.round(progressVal * 0.5);
        progressBarFill.style.width = `${totalPct}%`;
        statusText.textContent = `Fetching artists genres and profile images... (${totalPct}%)`;
      });

      progressBarFill.style.width = "100%";
      statusText.textContent = "Successfully enriched! Redrawing cards...";

      this.updateCacheCountLabel();
      this.updateDashboard();

      setTimeout(() => {
        statusBox.classList.remove('active');
        btn.disabled = false;
        alert("Enrichment completed! Real album covers, artist graphics, and authentic genre lists are now active on your dashboard.");
      }, 1500);

    } catch (err) {
      alert(`API Connection Failed: ${err.message}`);
      btn.disabled = false;
      statusBox.classList.remove('active');
    }
  },

  updateCacheCountLabel() {
    let keyCount = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        if (localStorage.key(i).startsWith('spotify_cache_')) {
          keyCount++;
        }
      }
    } catch (e) {}
    document.getElementById('cache-count').textContent = `${keyCount} assets`;
  },

  clearLocalCache() {
    if (confirm("Are you sure you want to flush all cached album artwork and artist graphics from your browser storage?")) {
      try {
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key.startsWith('spotify_cache_')) {
            keysToRemove.push(key);
          }
        }
        keysToRemove.forEach(k => localStorage.removeItem(k));
        this.updateCacheCountLabel();
        this.updateDashboard();
        alert("Asset cache cleared successfully.");
      } catch (e) {
        alert("Failed to clear local cache.");
      }
    }
  },

  async syncLiveSpotifyProfile() {
    const tokenInput = document.getElementById('spotify-token');
    const token = tokenInput.value.trim();

    if (!token) {
      alert("Please paste a valid temporary Spotify OAuth Access Token first.");
      return;
    }

    const btn = document.getElementById('btn-sync-live');
    const originalText = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = "Syncing live profile...";

    try {
      const data = await SpotifyAPI.fetchLiveSpotifyProfile(token);
      
      // Cache fetched tracks and artists metadata so they show up beautifully!
      data.topTracks.forEach(t => {
        const cacheKeyTrack = `track_${t.name.toLowerCase()}`;
        const cacheKeyFull = `track_${t.name.toLowerCase()}_${t.artists[0].name.toLowerCase()}`;
        const payload = {
          albumName: t.album.name,
          image: t.album.images[1]?.url || t.album.images[0]?.url,
          popularity: t.popularity,
          uri: t.uri,
          id: t.id
        };
        SpotifyAPI.setCache(cacheKeyTrack, payload);
        SpotifyAPI.setCache(cacheKeyFull, payload);
      });

      data.topArtists.forEach(a => {
        const cacheKey = `artist_${a.name.toLowerCase()}`;
        SpotifyAPI.setCache(cacheKey, {
          image: a.images[1]?.url || a.images[0]?.url,
          genres: a.genres,
          popularity: a.popularity,
          followers: a.followers.total,
          id: a.id
        });
      });

      // Synthesize playback streams based on user's real Top Tracks and Recently Played!
      const synthesizedHistory = [];
      const now = new Date();

      // A. Add recently played tracks (high-fidelity real timestamps!)
      data.recentTracks.forEach(item => {
        synthesizedHistory.push({
          ts: item.played_at,
          artist: item.track.artists[0].name,
          track: item.track.name,
          album: item.track.album.name,
          msPlayed: item.track.duration_ms,
          skipped: false
        });
        
        // Also cache recently played metadata
        const cacheKeyTrack = `track_${item.track.name.toLowerCase()}`;
        const cacheKeyFull = `track_${item.track.name.toLowerCase()}_${item.track.artists[0].name.toLowerCase()}`;
        const payload = {
          albumName: item.track.album.name,
          image: item.track.album.images[1]?.url || item.track.album.images[0]?.url,
          popularity: item.track.popularity,
          uri: item.track.uri,
          id: item.track.id
        };
        
        if (!SpotifyAPI.getCache(cacheKeyTrack)) {
          SpotifyAPI.setCache(cacheKeyTrack, payload);
        }
        if (!SpotifyAPI.getCache(cacheKeyFull)) {
          SpotifyAPI.setCache(cacheKeyFull, payload);
        }
      });

      // B. Generate historical logs over the past year based on Top Tracks ranks
      // So the stats match their actual tastes perfectly!
      data.topTracks.forEach((t, idx) => {
        // Rank 1 gets ~60 plays, Rank 50 gets ~3 plays
        const playCount = Math.max(3, 60 - idx);
        const artist = t.artists[0].name;
        const track = t.name;
        const album = t.album.name;
        const duration = t.duration_ms;

        for (let p = 0; p < playCount; p++) {
          // Spread timestamps over the last 365 days
          const streamDate = new Date();
          streamDate.setDate(now.getDate() - Math.floor(Math.random() * 365));
          streamDate.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60));
          
          synthesizedHistory.push({
            ts: streamDate.toISOString(),
            artist,
            track,
            album,
            msPlayed: duration,
            skipped: Math.random() < 0.08
          });
        }
      });

      // Sort chronologically
      synthesizedHistory.sort((a, b) => new Date(a.ts) - new Date(b.ts));

      // Apply state
      this.activeHistory = synthesizedHistory;
      this.isDemoMode = false;

      // Update UI elements
      document.getElementById('btn-reset-demo').style.display = "inline-flex";
      document.getElementById('greeting-title').textContent = `Good Day, ${data.user.display_name}`;
      document.getElementById('greeting-subtitle').textContent = `Synced real Spotify API profile. ${data.recentTracks.length} recent plays and ${data.topTracks.length} top items loaded!`;

      // Update badge status
      const dot = document.getElementById('indicator-dot');
      const label = document.getElementById('indicator-text');
      dot.className = "status-indicator ready";
      label.textContent = "Live API Active";

      this.updateCacheCountLabel();
      this.updateDashboard();

      setTimeout(() => {
        btn.disabled = false;
        btn.innerHTML = originalText;
        this.switchTab('overview');
        alert(`Welcome, ${data.user.display_name}! Your live Spotify Profile (top tracks/artists and recently played streams) has been successfully synchronized and parsed!`);
      }, 1000);

    } catch (err) {
      alert(`Sync Failed: ${err.message === "ExpiredToken" ? "Expired or invalid Access Token" : err.message}`);
      btn.disabled = false;
      btn.innerHTML = originalText;
    }
  }
};

// Start application when DOM loaded
window.addEventListener('DOMContentLoaded', () => {
  window.app = app;
  app.init();
});
