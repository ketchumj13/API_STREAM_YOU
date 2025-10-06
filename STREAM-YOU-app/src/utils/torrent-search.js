/**
 * Torrent search integration using Torrentio addon
 * Torrentio is a Stremio addon that provides torrent streams for IMDb IDs
 */

const TORRENTIO_BASE_URL = 'https://torrentio.strem.fun';

/**
 * Search for torrents using IMDb ID via Torrentio
 * @param {string} imdbId - IMDb ID (with tt prefix)
 * @param {string} type - Content type: 'movie' or 'series'
 * @param {object} options - Optional season/episode for TV shows
 * @returns {Promise<Array>} Array of magnet hashes and metadata
 */
export async function searchTorrents(imdbId, type = 'movie', options = {}) {
  if (!imdbId) {
    throw new Error('IMDb ID is required for torrent search');
  }

  // Ensure IMDb ID has 'tt' prefix
  const normalizedImdbId = imdbId.startsWith('tt') ? imdbId : `tt${imdbId}`;
  
  try {
    let streamId = normalizedImdbId;
    
    // For TV shows, append season and episode
    if (type === 'series' && options.season && options.episode) {
      streamId = `${normalizedImdbId}:${options.season}:${options.episode}`;
    }

    // Torrentio API endpoint: /stream/{type}/{stream_id}.json
    const url = `${TORRENTIO_BASE_URL}/stream/${type}/${streamId}.json`;
    
    console.log(`[StreamYou] Searching torrents via Torrentio: ${url}`);
    
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Torrentio request failed: ${response.status}`);
    }

    const data = await response.json();
    
    if (!data || !data.streams || data.streams.length === 0) {
      console.log('[StreamYou] No torrents found from Torrentio');
      return [];
    }

    // Parse Torrentio streams into magnet data
    const torrents = parseTorrentioStreams(data.streams);
    console.log(`[StreamYou] Found ${torrents.length} torrents from Torrentio`);
    
    return torrents;
  } catch (error) {
    console.error('[StreamYou] Torrent search failed:', error);
    return [];
  }
}

/**
 * Parse Torrentio stream objects into simplified torrent data
 * Torrentio stream format:
 * {
 *   name: "1080p\nYTS\n💾 1.8 GB",
 *   title: "Movie.Name.2023.1080p.BluRay.x264-YTS",
 *   infoHash: "abc123...",
 *   fileIdx: 0
 * }
 */
function parseTorrentioStreams(streams) {
  const torrents = [];

  for (const stream of streams) {
    // Extract info hash (either infoHash or from magnet URL)
    let hash = stream.infoHash;
    
    if (!hash && stream.url && stream.url.startsWith('magnet:')) {
      const match = stream.url.match(/urn:btih:([a-f0-9]{40})/i);
      if (match) {
        hash = match[1];
      }
    }

    if (!hash) continue;

    // Parse the "name" field which contains quality, source, and size
    // Example formats:
    // "1080p\nYTS\n💾 1.8 GB"
    // "Torrentio\n4k DV | HDR10+\n💾 5.11 GB"
    const nameParts = (stream.name || '').split('\n').filter(Boolean);
    
    // Extract file size from name OR title (fallback to title if not in name)
    let sizeLabel = null;
    let sizeMatch = stream.name?.match(/💾\s*([0-9.]+\s*[KMGT]?B)/i);
    if (sizeMatch) {
      sizeLabel = sizeMatch[1];
    } else {
      // Try extracting from title if not in name
      sizeMatch = stream.title?.match(/💾\s*([0-9.]+\s*[KMGT]?B)/i);
      if (sizeMatch) {
        sizeLabel = sizeMatch[1];
      }
    }
    
    // Determine quality and source based on format
    let quality = 'Unknown';
    let source = 'Torrentio';
    
    if (nameParts.length >= 2) {
      // Check if first part looks like a quality (contains resolution or codec info)
      const firstPart = nameParts[0];
      const secondPart = nameParts[1];
      
      // If first part contains "Torrentio" or tracker name, swap them
      if (firstPart.toLowerCase().includes('torrentio') || 
          firstPart.toLowerCase().includes('galaxy') ||
          firstPart.toLowerCase().includes('rarbg')) {
        source = firstPart;
        quality = secondPart;
      } else {
        quality = firstPart;
        source = secondPart;
      }
    } else if (nameParts.length === 1) {
      quality = extractQualityFromTitle(stream.title) || nameParts[0];
    } else {
      quality = extractQualityFromTitle(stream.title) || 'Unknown';
    }

    torrents.push({
      hash: hash.toLowerCase(),
      magnetUrl: stream.url || `magnet:?xt=urn:btih:${hash}`,
      title: stream.title || 'Unknown',
      quality: quality,
      source: source,
      sizeLabel: sizeLabel,
      fileIndex: stream.fileIdx,
      seeders: stream.seeders || null,
      // Raw stream data for reference
      _raw: stream
    });
  }

  return torrents;
}

/**
 * Extract quality from torrent title
 */
function extractQualityFromTitle(title) {
  if (!title) return null;
  
  const qualities = [
    { pattern: /2160p|4K|UHD/i, label: '2160p' },
    { pattern: /1080p|FHD/i, label: '1080p' },
    { pattern: /720p|HD/i, label: '720p' },
    { pattern: /480p|SD/i, label: '480p' },
  ];

  for (const { pattern, label } of qualities) {
    if (pattern.test(title)) {
      return label;
    }
  }

  return null;
}
