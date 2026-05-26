/**
 * parser.js - Spotify Listening History Parser
 * Normalizes Spotify "Quick Download" and "Extended History" JSON files
 * entirely client-side, with full deduplication.
 */

const SpotifyParser = {
  /**
   * Normalizes a single record to our standard internal format.
   * @param {Object} item - Raw JSON object from Spotify history.
   * @returns {Object|null} - Normalized object, or null if invalid.
   */
  normalizeRecord(item) {
    // 1. Check for Extended History Format (endsong_*.json)
    if (item.ts !== undefined && (item.master_metadata_track_name !== undefined || item.trackName !== undefined)) {
      const artist = item.master_metadata_album_artist_name || item.artistName || "Unknown Artist";
      const track = item.master_metadata_track_name || item.trackName || "Unknown Track";
      const album = item.master_metadata_album_album_name || item.albumName || "Unknown Album";
      const msPlayed = parseInt(item.ms_played !== undefined ? item.ms_played : item.msPlayed, 10);
      const skipped = item.skipped !== undefined ? !!item.skipped : msPlayed < 30000;
      
      return {
        ts: item.ts,
        artist: artist.trim(),
        track: track.trim(),
        album: album.trim(),
        msPlayed: isNaN(msPlayed) ? 0 : msPlayed,
        skipped: skipped
      };
    }
    
    // 2. Check for Quick Download Format (StreamingHistory*.json)
    if (item.endTime !== undefined && item.artistName !== undefined && item.trackName !== undefined) {
      const msPlayed = parseInt(item.msPlayed, 10);
      
      // Standardize endTime "YYYY-MM-DD HH:MM" to ISO string by replacing space with 'T' and adding timezone offset
      // Since Spotify logs endTime in UTC, we append 'Z'.
      let isoString;
      try {
        const parts = item.endTime.split(" ");
        if (parts.length === 2) {
          isoString = `${parts[0]}T${parts[1]}:00.000Z`;
        } else {
          isoString = new Date(item.endTime).toISOString();
        }
      } catch (e) {
        isoString = new Date().toISOString();
      }

      return {
        ts: isoString,
        artist: item.artistName.trim(),
        track: item.trackName.trim(),
        album: "Unknown Album", // Quick History lacks album info
        msPlayed: isNaN(msPlayed) ? 0 : msPlayed,
        skipped: msPlayed < 30000 // In Quick History, if played less than 30s we mark as skipped
      };
    }

    return null;
  },

  /**
   * Parses multiple JSON files, merges, deduplicates, and sorts them.
   * @param {Array<Object>} filesArray - Array of { name, content } containing JSON data strings.
   * @returns {Array<Object>} - Consolidated normalized history records.
   */
  processFiles(filesArray) {
    const rawItems = [];
    
    for (const file of filesArray) {
      try {
        const parsed = JSON.parse(file.content);
        if (Array.isArray(parsed)) {
          rawItems.push(...parsed);
        } else if (parsed && typeof parsed === "object") {
          // Sometimes single object wrappers, check for values
          rawItems.push(parsed);
        }
      } catch (err) {
        console.error(`Failed to parse file: ${file.name}`, err);
        throw new Error(`File "${file.name}" contains invalid JSON syntax.`);
      }
    }

    if (rawItems.length === 0) {
      return [];
    }

    // Normalize and filter out invalid rows
    const normalized = [];
    for (const item of rawItems) {
      const record = this.normalizeRecord(item);
      if (record && record.artist && record.track) {
        normalized.push(record);
      }
    }

    // Deduplicate records to avoid overlapping Spotify downloads
    // We create a unique key based on: timestamp + artist + track + msPlayed
    const uniqueRecordsMap = new Map();
    for (const rec of normalized) {
      const key = `${rec.ts}_${rec.artist}_${rec.track}_${rec.msPlayed}`;
      uniqueRecordsMap.set(key, rec);
    }

    const deduplicated = Array.from(uniqueRecordsMap.values());

    // Sort chronologically (oldest to newest)
    deduplicated.sort((a, b) => new Date(a.ts) - new Date(b.ts));

    return deduplicated;
  }
};

window.SpotifyParser = SpotifyParser;
