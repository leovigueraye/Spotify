/**
 * spotify-api.js - Spotify Web API Client
 * Facilitates client-side requests to Spotify's API for metadata enrichment.
 * Implements persistent LocalStorage caching to save rate limits and preserve state.
 */

const SpotifyAPI = {
  getCache(key) {
    try {
      const data = localStorage.getItem(`spotify_cache_${key}`);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      return null;
    }
  },

  setCache(key, value) {
    try {
      localStorage.setItem(`spotify_cache_${key}`, JSON.stringify(value));
    } catch (e) {
      console.warn("Storage quota exceeded, unable to cache spotify data.");
    }
  },

  /**
   * Search and fetch detailed track metadata (album image, popularity, details).
   */
  async fetchTrackDetails(trackName, artistName, token) {
    const cacheKey = `track_${trackName.toLowerCase()}_${artistName.toLowerCase()}`;
    const cached = this.getCache(cacheKey);
    if (cached) return cached;

    const query = encodeURIComponent(`track:${trackName} artist:${artistName}`);
    try {
      const response = await fetch(`https://api.spotify.com/v1/search?q=${query}&type=track&limit=1`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.status === 401) {
        throw new Error("ExpiredToken");
      }

      if (!response.ok) {
        return null;
      }

      const data = await response.json();
      const trackItem = data.tracks?.items?.[0];

      if (trackItem) {
        const result = {
          albumName: trackItem.album?.name,
          image: trackItem.album?.images?.[1]?.url || trackItem.album?.images?.[0]?.url || null,
          popularity: trackItem.popularity,
          uri: trackItem.uri,
          id: trackItem.id
        };
        this.setCache(cacheKey, result);
        this.setCache(`track_${trackName.toLowerCase()}`, result);
        return result;
      }
    } catch (err) {
      if (err.message === "ExpiredToken") throw err;
      console.error(`Error fetching track metadata for ${trackName}:`, err);
    }
    return null;
  },

  /**
   * Search and fetch detailed artist metadata (profile image, genres, popularity).
   */
  async fetchArtistDetails(artistName, token) {
    const cacheKey = `artist_${artistName.toLowerCase()}`;
    const cached = this.getCache(cacheKey);
    if (cached) return cached;

    const query = encodeURIComponent(`artist:${artistName}`);
    try {
      const response = await fetch(`https://api.spotify.com/v1/search?q=${query}&type=artist&limit=1`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.status === 401) {
        throw new Error("ExpiredToken");
      }

      if (!response.ok) {
        return null;
      }

      const data = await response.json();
      const artistItem = data.artists?.items?.[0];

      if (artistItem) {
        const result = {
          image: artistItem.images?.[1]?.url || artistItem.images?.[0]?.url || null,
          genres: artistItem.genres || [],
          popularity: artistItem.popularity,
          followers: artistItem.followers?.total || 0,
          id: artistItem.id
        };
        this.setCache(cacheKey, result);
        return result;
      }
    } catch (err) {
      if (err.message === "ExpiredToken") throw err;
      console.error(`Error fetching artist metadata for ${artistName}:`, err);
    }
    return null;
  },

  /**
   * Performs high-speed batch enrichment of lists with progress reporting.
   */
  async enrichDataList(items, type, token, onProgress) {
    let successCount = 0;
    const enrichedResults = {};

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      try {
        let details = null;
        if (type === "track") {
          details = await this.fetchTrackDetails(item.track, item.artist, token);
        } else if (type === "artist") {
          details = await this.fetchArtistDetails(item.artist, token);
        }

        if (details) {
          enrichedResults[type === "track" ? `${item.track}_${item.artist}` : item.artist] = details;
          successCount++;
        }

        // Trigger progress callback
        if (onProgress) {
          onProgress(Math.round(((i + 1) / items.length) * 100));
        }

        // Rate limit cushioning (100ms)
        await new Promise(r => setTimeout(r, 80));
      } catch (err) {
        if (err.message === "ExpiredToken") {
          throw new Error("Spotify Access Token is expired or invalid. Please check your token and try again.");
        }
      }
    }

    return enrichedResults;
  },

  /**
   * Fetches user profile, top tracks, top artists, and recently played to construct a real synthesized history.
   */
  async fetchLiveSpotifyProfile(token) {
    try {
      // 1. Get user profile
      const userRes = await fetch('https://api.spotify.com/v1/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (userRes.status === 401) throw new Error("ExpiredToken");
      const user = userRes.ok ? await userRes.json() : { display_name: "Listener" };

      // 2. Get top tracks
      const tracksRes = await fetch('https://api.spotify.com/v1/me/top/tracks?limit=50&time_range=medium_term', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const topTracks = tracksRes.ok ? (await tracksRes.json()).items : [];

      // 3. Get top artists
      const artistsRes = await fetch('https://api.spotify.com/v1/me/top/artists?limit=50&time_range=medium_term', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const topArtists = artistsRes.ok ? (await artistsRes.json()).items : [];

      // 4. Get recently played
      const recentRes = await fetch('https://api.spotify.com/v1/me/player/recently-played?limit=50', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const recentTracks = recentRes.ok ? (await recentRes.json()).items : [];

      return {
        user,
        topTracks,
        topArtists,
        recentTracks
      };
    } catch (err) {
      if (err.message === "ExpiredToken") throw err;
      console.error("Error fetching live profile:", err);
      throw err;
    }
  }
};

window.SpotifyAPI = SpotifyAPI;
