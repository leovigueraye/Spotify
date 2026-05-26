/**
 * Spotify Dashboard Demo Data Generator
 * Provides high-fidelity metadata (with Unsplash images, real tracks/artists, and genres)
 * and a programmatic generator to build realistic streaming history.
 */

const DEMO_METADATA = {
  artists: {
    "Daft Punk": {
      image: "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=300&h=300&fit=crop",
      genres: ["Electronic", "House", "French Touch"],
      popularity: 88
    },
    "Tame Impala": {
      image: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=300&h=300&fit=crop",
      genres: ["Psychedelic Pop", "Indie Rock", "Synth-pop"],
      popularity: 85
    },
    "The Weeknd": {
      image: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=300&h=300&fit=crop",
      genres: ["R&B", "Pop", "Synthwave"],
      popularity: 96
    },
    "Billie Eilish": {
      image: "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=300&h=300&fit=crop",
      genres: ["Alt-Pop", "Art Pop", "Electropop"],
      popularity: 92
    },
    "Taylor Swift": {
      image: "https://images.unsplash.com/photo-1448375240586-882707db888b?w=300&h=300&fit=crop",
      genres: ["Pop", "Synth-pop", "Folk"],
      popularity: 98
    },
    "Lofi Study Beats": {
      image: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=300&h=300&fit=crop",
      genres: ["Lo-Fi Beats", "Chillhop", "Ambient"],
      popularity: 76
    },
    "Miles Davis": {
      image: "https://images.unsplash.com/photo-1511192336575-5a79af67a629?w=300&h=300&fit=crop",
      genres: ["Classic Jazz", "Modal Jazz", "Hard Bop"],
      popularity: 71
    },
    "Hans Zimmer": {
      image: "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=300&h=300&fit=crop",
      genres: ["Soundtrack", "Orchestral", "Cinematic"],
      popularity: 82
    }
  },
  tracks: {
    "Get Lucky": {
      album: "Random Access Memories",
      artist: "Daft Punk",
      durationMs: 369000,
      image: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=200&h=200&fit=crop",
      popularity: 84
    },
    "One More Time": {
      album: "Discovery",
      artist: "Daft Punk",
      durationMs: 320000,
      image: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=200&h=200&fit=crop",
      popularity: 80
    },
    "Instant Crush": {
      album: "Random Access Memories",
      artist: "Daft Punk",
      durationMs: 337000,
      image: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=200&h=200&fit=crop",
      popularity: 85
    },
    "The Less I Know the Better": {
      album: "Currents",
      artist: "Tame Impala",
      durationMs: 216000,
      image: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=200&h=200&fit=crop",
      popularity: 87
    },
    "Borderline": {
      album: "The Slow Rush",
      artist: "Tame Impala",
      durationMs: 237000,
      image: "https://images.unsplash.com/photo-1506157786151-b8491531f063?w=200&h=200&fit=crop",
      popularity: 82
    },
    "Blinding Lights": {
      album: "After Hours",
      artist: "The Weeknd",
      durationMs: 200000,
      image: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=200&h=200&fit=crop",
      popularity: 95
    },
    "Starboy": {
      album: "Starboy",
      artist: "The Weeknd",
      durationMs: 230000,
      image: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200&h=200&fit=crop",
      popularity: 91
    },
    "Save Your Tears": {
      album: "After Hours",
      artist: "The Weeknd",
      durationMs: 215000,
      image: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=200&h=200&fit=crop",
      popularity: 93
    },
    "Bad Guy": {
      album: "WHEN WE ALL FALL ASLEEP, WHERE DO WE GO?",
      artist: "Billie Eilish",
      durationMs: 194000,
      image: "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=200&h=200&fit=crop",
      popularity: 89
    },
    "Lunch": {
      album: "HIT ME HARD AND SOFT",
      artist: "Billie Eilish",
      durationMs: 180000,
      image: "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=200&h=200&fit=crop",
      popularity: 90
    },
    "Blank Space": {
      album: "1989",
      artist: "Taylor Swift",
      durationMs: 231000,
      image: "https://images.unsplash.com/photo-1448375240586-882707db888b?w=200&h=200&fit=crop",
      popularity: 88
    },
    "Cardigan": {
      album: "Folklore",
      artist: "Taylor Swift",
      durationMs: 239000,
      image: "https://images.unsplash.com/photo-1448375240586-882707db888b?w=200&h=200&fit=crop",
      popularity: 86
    },
    "Morning Coffee": {
      album: "Lofi Study Beats",
      artist: "Lofi Study Beats",
      durationMs: 142000,
      image: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=200&h=200&fit=crop",
      popularity: 70
    },
    "Rainy Sunday": {
      album: "Lofi Study Beats",
      artist: "Lofi Study Beats",
      durationMs: 155000,
      image: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=200&h=200&fit=crop",
      popularity: 72
    },
    "So What": {
      album: "Kind of Blue",
      artist: "Miles Davis",
      durationMs: 562000,
      image: "https://images.unsplash.com/photo-1511192336575-5a79af67a629?w=200&h=200&fit=crop",
      popularity: 65
    },
    "Time": {
      album: "Inception OST",
      artist: "Hans Zimmer",
      durationMs: 275000,
      image: "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=200&h=200&fit=crop",
      popularity: 78
    },
    "Cornfield Chase": {
      album: "Interstellar OST",
      artist: "Hans Zimmer",
      durationMs: 126000,
      image: "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=200&h=200&fit=crop",
      popularity: 81
    }
  }
};

/**
 * Generate highly realistic mock listening history database.
 * Generates around 2,500 stream records over the last 365 days.
 * Heuristics applied:
 * - Listening distribution by hour (heavy during 9AM-5PM, peak at 10PM-12AM, quiet 3AM-7AM).
 * - Listening distribution by weekday (more streams on Fridays and Saturdays).
 * - Tracks have weighted playback probabilities.
 * - Simulates full listening vs quick skips.
 */
function generateDemoListeningHistory() {
  const history = [];
  const tracksList = Object.keys(DEMO_METADATA.tracks);
  
  // Weights for different tracks to create clear "favorites"
  const trackWeights = {
    "Blinding Lights": 18,
    "Get Lucky": 15,
    "The Less I Know the Better": 14,
    "Starboy": 12,
    "Lunch": 11,
    "Morning Coffee": 10,
    "Instant Crush": 9,
    "Cornfield Chase": 8,
    "Save Your Tears": 8,
    "Rainy Sunday": 7,
    "Blank Space": 6,
    "Bad Guy": 6,
    "Cardigan": 5,
    "Time": 5,
    "Borderline": 4,
    "One More Time": 4,
    "So What": 3
  };

  // Build a roulette wheel for track selection based on weights
  const weightedTracks = [];
  for (const track of tracksList) {
    const weight = trackWeights[track] || 1;
    for (let i = 0; i < weight; i++) {
      weightedTracks.push(track);
    }
  }

  const now = new Date();
  const oneYearAgo = new Date();
  oneYearAgo.setDate(now.getDate() - 365);

  let currentDate = new Date(oneYearAgo);

  while (currentDate < now) {
    const dayOfWeek = currentDate.getDay(); // 0 is Sunday, 6 is Saturday
    
    // Higher listening volume on weekends (Fri: 5, Sat: 6, Sun: 0)
    let dailyStreamsCount = 4 + Math.floor(Math.random() * 6); // base 4-9
    if (dayOfWeek === 5 || dayOfWeek === 6) {
      dailyStreamsCount += Math.floor(Math.random() * 8); // +0-7 on weekends
    } else if (dayOfWeek === 1) { // Monday dip
      dailyStreamsCount = Math.max(2, dailyStreamsCount - 2);
    }

    for (let i = 0; i < dailyStreamsCount; i++) {
      // Pick active hours:
      // Peak 1: 9:00 - 12:00 (Work/Study Lo-fi/Classical)
      // Peak 2: 14:00 - 18:00 (Afternoon energy / Pop/Rock)
      // Peak 3: 20:00 - 01:00 (Night chill / Electronic/R&B/Synthwave)
      // Dead zone: 03:00 - 07:00 (Sleep)
      let hour;
      const roll = Math.random();
      if (roll < 0.05) {
        hour = Math.floor(Math.random() * 4); // 00:00 - 03:00
      } else if (roll < 0.07) {
        hour = 4 + Math.floor(Math.random() * 3); // 04:00 - 06:00 (rare)
      } else if (roll < 0.30) {
        hour = 7 + Math.floor(Math.random() * 5); // 07:00 - 11:00
      } else if (roll < 0.60) {
        hour = 12 + Math.floor(Math.random() * 6); // 12:00 - 17:00
      } else {
        hour = 18 + Math.floor(Math.random() * 6); // 18:00 - 23:00
      }

      const minute = Math.floor(Math.random() * 60);
      const streamTime = new Date(currentDate);
      streamTime.setHours(hour, minute, Math.floor(Math.random() * 60));

      // Choose a track
      const trackName = weightedTracks[Math.floor(Math.random() * weightedTracks.length)];
      const trackMeta = DEMO_METADATA.tracks[trackName];

      // Simulate playing time
      // 85% played completely (duration - small offset)
      // 15% skipped early (played 5s to 45s)
      const skipRoll = Math.random();
      let msPlayed;
      if (skipRoll < 0.12) {
        msPlayed = 5000 + Math.floor(Math.random() * 40000); // skipped
      } else {
        msPlayed = trackMeta.durationMs - Math.floor(Math.random() * 15000); // fully listened
      }

      history.push({
        ts: streamTime.toISOString(),
        username: "demo_user",
        platform: Math.random() > 0.4 ? "iOS" : "OSX",
        ms_played: msPlayed,
        conn_country: "US",
        ip_addr_decrypted: "127.0.0.1",
        user_agent_decrypted: "Spotify/8.8.0 iOS/16.3",
        master_metadata_track_name: trackName,
        master_metadata_album_artist_name: trackMeta.artist,
        master_metadata_album_album_name: trackMeta.album,
        spotify_track_uri: `spotify:track:${Math.random().toString(36).substring(2, 24)}`,
        episode_name: null,
        episode_show_name: null,
        spotify_episode_uri: null,
        reason_start: msPlayed < 45000 ? "clickrow" : "trackdone",
        reason_end: msPlayed < 45000 ? "fwdbtn" : "trackdone",
        shuffle: Math.random() > 0.5,
        skipped: msPlayed < 30000,
        offline: Math.random() > 0.9,
        offline_timestamp: 0,
        incognito_mode: false
      });
    }

    // Move to next day
    currentDate.setDate(currentDate.getDate() + 1);
  }

  // Sort history chronologically (oldest first)
  return history.sort((a, b) => new Date(a.ts) - new Date(b.ts));
}

// Attach to window object for browser access
window.DEMO_METADATA = DEMO_METADATA;
window.generateDemoListeningHistory = generateDemoListeningHistory;
