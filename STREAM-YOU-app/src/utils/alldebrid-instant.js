/**
 * AllDebrid torrent integration
 * Note: AllDebrid doesn't have a public instant availability endpoint
 * We show all Torrentio results and unlock magnets on-demand when user selects
 */

import { allDebridClient } from '../api/alldebrid.js';
import { searchTorrents } from './torrent-search.js';

/**
 * Fetch available torrents for playback
 * Note: AllDebrid doesn't have a public instant availability API
 * So we return all torrents from Torrentio and unlock them on-demand
 * @param {string} imdbId - IMDb ID (with or without 'tt' prefix)
 * @param {string} type - Content type: 'movie' or 'series'
 * @param {object} options - Optional season/episode for TV shows
 * @returns {Promise<Array>} Array of stream objects with quality, size, etc.
 */
export async function fetchAllDebridSources(imdbId, type = 'movie', options = {}) {
  if (!imdbId || !allDebridClient.isConfigured()) {
    return [];
  }

  try {
    // Step 1: Search for torrents using Torrentio
    console.log(`[StreamYou] Searching torrents for IMDb: ${imdbId}`);
    const torrents = await searchTorrents(imdbId, type, options);
    
    if (!torrents || torrents.length === 0) {
      console.log('[StreamYou] No torrents found from search');
      return [];
    }

    console.log(`[StreamYou] Found ${torrents.length} torrents from Torrentio`);

    // Step 2: Convert torrents to stream objects
    // AllDebrid doesn't have instant availability API, so we'll unlock on selection
    const streams = torrents.slice(0, 15).map((torrent, index) => {
      const quality = torrent.quality || 'Unknown';
      const source = torrent.source || 'Unknown';
      const sizeLabel = torrent.sizeLabel || null;
      
      // Debug: log first torrent to see what data we have
      if (index === 0) {
        console.log('[StreamYou] Sample torrent data:', {
          hash: torrent.hash,
          quality: torrent.quality,
          source: torrent.source,
          sizeLabel: torrent.sizeLabel,
          title: torrent.title
        });
      }
      
      return {
        id: `alldebrid-torrent-${torrent.hash}-${index}`,
        quality: quality,
        host: 'AllDebrid',
        source: source,
        sizeBytes: null,
        sizeLabel: sizeLabel,
        type: 'debrid',
        typeLabel: 'Debrid',
        isInstant: false, // Will unlock on demand
        magnetHash: torrent.hash,
        magnetUrl: torrent.magnetUrl,
        fileIndex: torrent.fileIndex,
        fileName: torrent.title,
        sourceUrl: torrent.magnetUrl, // Will be unlocked when selected
        label: `${source} • ${sizeLabel || 'Cached'}`,
      };
    });

    // Sort by quality (4K > 1080p > 720p > 480p)
    const sortedStreams = streams.sort((a, b) => {
      const qualityOrder = { '2160p': 4, '4K': 4, '1080p': 3, '720p': 2, '480p': 1 };
      const aQuality = qualityOrder[a.quality] || 0;
      const bQuality = qualityOrder[b.quality] || 0;
      
      return bQuality - aQuality;
    });
    
    console.log(`[StreamYou] Prepared ${sortedStreams.length} AllDebrid sources for playback`);
    return sortedStreams;
  } catch (error) {
    console.error('[StreamYou] Failed to fetch AllDebrid sources:', error);
    return [];
  }
}
