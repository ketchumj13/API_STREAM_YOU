/**
 * Direct torrent scraping (similar to Kodi addons like Seren/POV)
 * Searches torrent indexers and checks AllDebrid instant availability
 * Works with TMDB ID - no IMDb required!
 */

import { allDebridClient } from '../api/alldebrid.js';

// Multiple CORS proxies as fallbacks
const CORS_PROXIES = [
  'https://api.allorigins.win/raw?url=',
  'https://corsproxy.io/?',
  'https://cors-anywhere.herokuapp.com/',
];

// Use first proxy by default
const CORS_PROXY = CORS_PROXIES[0];

/**
 * Search for cached torrents using TMDB ID
 * This is similar to how Kodi addons (Seren, POV) work
 * @param {string} tmdbId - TMDB ID
 * @param {string} mediaType - 'movie' or 'tv'
 * @param {object} options - { season, episode, year, title }
 * @returns {Promise<Array>} Array of instant-available streams
 */
export async function scrapeTorrentsWithTMDB(tmdbId, mediaType, options = {}) {
  console.log('[StreamYou] Starting torrent scrape with TMDB ID:', tmdbId);
  
  if (!allDebridClient.isConfigured()) {
    console.warn('[StreamYou] AllDebrid not configured');
    return [];
  }

  try {
    // Build search query based on title/season/episode
    const { title, year, season, episode } = options;
    
    if (!title) {
      console.warn('[StreamYou] Title required for torrent scraping');
      return [];
    }

    // Build search terms
    let searchQuery = title;
    if (year) {
      searchQuery += ` ${year}`;
    }
    if (mediaType === 'tv' && season && episode) {
      // Format: "Show Name S01E01" or "Show Name 1x01"
      const s = String(season).padStart(2, '0');
      const e = String(episode).padStart(2, '0');
      searchQuery += ` S${s}E${e}`;
    }

    console.log('[StreamYou] Search query:', searchQuery);

    // Use multiple scraping sources (similar to Kodi addons)
    const sources = await Promise.allSettled([
      scrapeFromPublicTrackers(searchQuery, mediaType),
      scrapeFromCachedHashes(tmdbId, mediaType, options),
    ]);

    // Combine all found magnets
    const allMagnets = sources
      .filter(result => result.status === 'fulfilled')
      .flatMap(result => result.value || []);

    if (allMagnets.length === 0) {
      console.log('[StreamYou] No torrents found from scrapers');
      return [];
    }

    console.log(`[StreamYou] Found ${allMagnets.length} potential torrents`);

    // Extract unique magnet hashes
    const magnetHashes = [...new Set(
      allMagnets
        .map(m => extractHashFromMagnet(m.magnetUrl))
        .filter(Boolean)
    )];

    console.log(`[StreamYou] Checking ${magnetHashes.length} unique hashes with AllDebrid`);

    // Check instant availability with AllDebrid
    const availability = await allDebridClient.instantAvailability(magnetHashes);
    
    if (!availability || !availability.magnets) {
      console.log('[StreamYou] No instant torrents available');
      return [];
    }

    // Filter to only instantly available torrents
    const instantStreams = [];
    
    for (const magnet of allMagnets) {
      const hash = extractHashFromMagnet(magnet.magnetUrl);
      const magnetData = availability.magnets.find(m => 
        m.hash?.toLowerCase() === hash?.toLowerCase()
      );

      if (magnetData && magnetData.instant === true) {
        // Find the best file (largest video file)
        const files = magnetData.files || [];
        const videoFiles = files.filter(f => 
          /\.(mkv|mp4|avi|m4v)$/i.test(f.n)
        );

        const bestFile = videoFiles.sort((a, b) => b.s - a.s)[0];

        if (bestFile) {
          instantStreams.push({
            id: `alldebrid-instant-${hash}`,
            quality: magnet.quality || parseQualityFromName(bestFile.n),
            host: 'AllDebrid',
            source: magnet.source || 'Cached',
            sizeBytes: bestFile.s,
            sizeLabel: formatBytes(bestFile.s),
            type: 'debrid',
            typeLabel: 'Instant',
            isInstant: true,
            magnetHash: hash,
            magnetUrl: magnet.magnetUrl,
            fileIndex: bestFile.e, // File index for AllDebrid
            fileName: bestFile.n,
            sourceUrl: magnet.magnetUrl,
            label: `${parseQualityFromName(bestFile.n)} • ${formatBytes(bestFile.s)} • Instant`,
          });
        }
      }
    }

    console.log(`[StreamYou] Found ${instantStreams.length} instant streams`);
    return sortStreamsByQuality(instantStreams);

  } catch (error) {
    console.error('[StreamYou] Torrent scraping error:', error);
    return [];
  }
}

/**
 * Scrape from public trackers using real APIs
 * YTS API for movies, EZTV API for TV shows
 */
async function scrapeFromPublicTrackers(query, mediaType) {
  console.log('[StreamYou] Scraping public trackers:', query, 'Type:', mediaType);
  
  const magnets = [];
  
  try {
    // Run scrapers in parallel for speed
    const scraperPromises = [];
    
    if (mediaType === 'movie') {
      // YTS API for movies (high quality, smaller files)
      scraperPromises.push(scrapeYTS(query));
      // Also try 1337x for more variety
      scraperPromises.push(scrape1337x(query, mediaType));
    } else if (mediaType === 'tv') {
      // EZTV API for TV shows
      scraperPromises.push(scrapeEZTV(query));
      // Also try 1337x for more variety
      scraperPromises.push(scrape1337x(query, mediaType));
    }
    
    // Wait for all scrapers to complete
    const results = await Promise.allSettled(scraperPromises);
    
    console.log('[StreamYou] Scraper promises settled:', results.length);
    
    // Combine all successful results
    for (let i = 0; i < results.length; i++) {
      const result = results[i];
      if (result.status === 'fulfilled' && Array.isArray(result.value)) {
        console.log(`[StreamYou] Scraper ${i} succeeded with ${result.value.length} results`);
        magnets.push(...result.value);
      } else if (result.status === 'rejected') {
        console.warn(`[StreamYou] Scraper ${i} failed:`, result.reason?.message || result.reason);
      }
    }
    
    // Remove duplicates by hash
    const uniqueMagnets = [];
    const seenHashes = new Set();
    
    for (const magnet of magnets) {
      const hash = magnet.hash?.toLowerCase();
      if (hash && !seenHashes.has(hash)) {
        seenHashes.add(hash);
        uniqueMagnets.push(magnet);
      }
    }
    
    console.log('[StreamYou] Public trackers returned:', uniqueMagnets.length, 'unique torrents');
    return uniqueMagnets;
  } catch (error) {
    console.error('[StreamYou] Public tracker scraping failed:', error);
    return magnets; // Return whatever we got
  }
}

/**
 * Scrape YTS API for movies
 * API Docs: https://yts.mx/api
 */
async function scrapeYTS(query) {
  console.log('[StreamYou] Scraping YTS for:', query);
  
  try {
    // Use CORS proxy to bypass browser restrictions
    const url = new URL('https://yts.mx/api/v2/list_movies.json');
    url.searchParams.set('query_term', query);
    url.searchParams.set('limit', '20');
    url.searchParams.set('sort_by', 'seeds'); // Best quality first
    
    const proxyUrl = CORS_PROXY + encodeURIComponent(url.toString());
    console.log('[StreamYou] YTS via CORS proxy:', proxyUrl);
    
    const response = await fetch(proxyUrl, {
      headers: {
        'Accept': 'application/json',
      },
    });
    
    if (!response.ok) {
      console.warn('[StreamYou] YTS API failed:', response.status);
      return [];
    }
    
    const data = await response.json();
    
    if (data.status !== 'ok' || !data.data?.movies) {
      console.log('[StreamYou] YTS returned no movies');
      return [];
    }
    
    const magnets = [];
    
    for (const movie of data.data.movies) {
      // YTS provides multiple quality torrents per movie
      const torrents = movie.torrents || [];
      
      for (const torrent of torrents) {
        // Build magnet URL from hash
        const magnetUrl = buildMagnetUrl(torrent.hash, movie.title_long);
        
        magnets.push({
          magnetUrl,
          hash: torrent.hash,
          quality: torrent.quality, // "720p", "1080p", "2160p", etc.
          source: 'YTS',
          sizeLabel: torrent.size,
          title: `${movie.title_long} [${torrent.quality}]`,
          seeds: torrent.seeds,
          peers: torrent.peers,
        });
      }
    }
    
    console.log('[StreamYou] YTS returned:', magnets.length, 'torrents');
    return magnets;
  } catch (error) {
    console.error('[StreamYou] YTS scraping error:', error);
    return [];
  }
}

/**
 * Scrape EZTV API for TV shows
 * API Docs: https://eztv.re/api/get-torrents
 */
async function scrapeEZTV(query) {
  console.log('[StreamYou] Scraping EZTV for:', query);
  
  try {
    // Use CORS proxy to bypass browser restrictions
    const eztvUrl = 'https://eztv.re/api/get-torrents?limit=100';
    const proxyUrl = CORS_PROXY + encodeURIComponent(eztvUrl);
    
    console.log('[StreamYou] EZTV via CORS proxy:', proxyUrl);
    
    const response = await fetch(proxyUrl, {
      headers: {
        'Accept': 'application/json',
      },
    });
    
    if (!response.ok) {
      console.warn('[StreamYou] EZTV API failed:', response.status);
      return [];
    }
    
    const data = await response.json();
    
    if (!data.torrents || data.torrents.length === 0) {
      console.log('[StreamYou] EZTV returned no torrents');
      return [];
    }
    
    // Filter torrents by query (EZTV doesn't have search param)
    const queryLower = query.toLowerCase();
    const filtered = data.torrents.filter(torrent => 
      torrent.title?.toLowerCase().includes(queryLower)
    );
    
    const magnets = filtered.slice(0, 20).map(torrent => ({
      magnetUrl: torrent.magnet_url,
      hash: torrent.hash,
      quality: parseQualityFromName(torrent.title),
      source: 'EZTV',
      sizeLabel: formatBytes(torrent.size_bytes),
      title: torrent.title,
      seeds: torrent.seeds,
      peers: torrent.peers,
    }));
    
    console.log('[StreamYou] EZTV returned:', magnets.length, 'torrents (filtered from', data.torrents.length, ')');
    return magnets;
  } catch (error) {
    console.error('[StreamYou] EZTV scraping error:', error);
    return [];
  }
}

/**
 * Build magnet URL from hash and title
 */
function buildMagnetUrl(hash, title) {
  const encodedTitle = encodeURIComponent(title);
  const trackers = [
    'udp://open.demonii.com:1337/announce',
    'udp://tracker.openbittorrent.com:80',
    'udp://tracker.coppersurfer.tk:6969',
    'udp://glotorrents.pw:6969/announce',
    'udp://tracker.opentrackr.org:1337/announce',
    'udp://torrent.gresille.org:80/announce',
    'udp://p4p.arenabg.com:1337',
    'udp://tracker.leechers-paradise.org:6969',
  ];
  
  const trackerParams = trackers.map(t => `&tr=${encodeURIComponent(t)}`).join('');
  return `magnet:?xt=urn:btih:${hash}&dn=${encodedTitle}${trackerParams}`;
}

/**
 * Scrape 1337x via proxy API
 * Works for both movies and TV shows
 */
async function scrape1337x(query, mediaType) {
  const magnets = [];
  
  try {
    // Use 1337x proxy API (multiple fallback options)
    const proxies = [
      'https://1337x.to',
      'https://www.1337xx.to',
      'https://x1337x.ws'
    ];
    
    let response = null;
    
    // Try each proxy until one works
    for (const proxy of proxies) {
      try {
        const searchUrl = `${proxy}/search/${encodeURIComponent(query)}/1/`;
        const proxyUrl = CORS_PROXY + encodeURIComponent(searchUrl);
        console.log('[StreamYou] Searching 1337x via CORS proxy:', searchUrl);
        
        // Fetch search results page
        const res = await fetch(proxyUrl);
        if (res.ok) {
          response = await res.text();
          break;
        }
      } catch (proxyError) {
        console.log('[StreamYou] 1337x proxy failed:', proxy, proxyError.message);
        continue;
      }
    }
    
    if (!response) {
      console.log('[StreamYou] All 1337x proxies failed');
      return magnets;
    }
    
    // Parse HTML response for torrent links
    // Look for torrent detail page links
    const torrentLinkRegex = /\/torrent\/(\d+)\/([^"]+)/g;
    const matches = [...response.matchAll(torrentLinkRegex)];
    
    if (matches.length === 0) {
      console.log('[StreamYou] No 1337x results found');
      return magnets;
    }
    
    // Fetch magnet links from detail pages (limit to first 10 for speed)
    const detailPromises = matches.slice(0, 10).map(async (match) => {
      try {
        const torrentUrl = `https://1337x.to${match[0]}`;
        const proxyUrl = CORS_PROXY + encodeURIComponent(torrentUrl);
        const detailRes = await fetch(proxyUrl);
        const detailHtml = await detailRes.text();
        
        // Extract magnet link
        const magnetMatch = detailHtml.match(/magnet:\?[^"]+/);
        if (!magnetMatch) return null;
        
        const magnetUrl = magnetMatch[0];
        const hash = extractHashFromMagnet(magnetUrl);
        
        // Extract title, size, seeders from detail page
        const titleMatch = detailHtml.match(/<h1>([^<]+)<\/h1>/);
        const sizeMatch = detailHtml.match(/<strong>Total size<\/strong>.*?<span>([^<]+)<\/span>/);
        const seedersMatch = detailHtml.match(/<strong>Seeders<\/strong>.*?<span>([^<]+)<\/span>/);
        
        const title = titleMatch ? titleMatch[1].trim() : match[2].replace(/\-/g, ' ');
        const size = sizeMatch ? sizeMatch[1].trim() : 'Unknown';
        const seeds = seedersMatch ? parseInt(seedersMatch[1]) || 0 : 0;
        
        return {
          magnetUrl,
          hash,
          quality: parseQualityFromName(title),
          source: '1337x',
          sizeLabel: size,
          title,
          seeds,
          peers: 0
        };
      } catch (error) {
        console.error('[StreamYou] Failed to fetch 1337x detail page:', error);
        return null;
      }
    });
    
    const results = await Promise.allSettled(detailPromises);
    
    for (const result of results) {
      if (result.status === 'fulfilled' && result.value) {
        magnets.push(result.value);
      }
    }
    
    console.log('[StreamYou] 1337x returned:', magnets.length, 'torrents');
    return magnets;
  } catch (error) {
    console.error('[StreamYou] 1337x scraping failed:', error);
    return magnets;
  }
}

/**
 * Use pre-cached hash databases (similar to Seren's providers)
 * These databases map TMDB IDs to known torrent hashes
 */
async function scrapeFromCachedHashes(tmdbId, mediaType, options) {
  console.log('[StreamYou] Checking cached hash databases for TMDB:', tmdbId);
  
  // TODO: Implement hash database lookup
  // Kodi addons use databases like:
  // - Torrentio's cached hashes
  // - Jackett/Prowlarr indexers
  // - Pre-built hash databases
  
  return [];
}

/**
 * Extract info hash from magnet URL
 */
function extractHashFromMagnet(magnetUrl) {
  if (!magnetUrl) return null;
  
  const match = magnetUrl.match(/urn:btih:([a-f0-9]{40})/i);
  return match ? match[1].toLowerCase() : null;
}

/**
 * Parse quality from filename
 */
function parseQualityFromName(filename) {
  if (!filename) return 'Unknown';
  
  const name = filename.toLowerCase();
  
  if (name.includes('2160p') || name.includes('4k')) return '2160p';
  if (name.includes('1080p')) return '1080p';
  if (name.includes('720p')) return '720p';
  if (name.includes('480p')) return '480p';
  
  return 'Unknown';
}

/**
 * Format bytes to human readable
 */
function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

/**
 * Sort streams by quality (4K > 1080p > 720p > 480p)
 */
function sortStreamsByQuality(streams) {
  const qualityOrder = { '2160p': 4, '1080p': 3, '720p': 2, '480p': 1, 'Unknown': 0 };
  
  return streams.sort((a, b) => {
    const aQuality = qualityOrder[a.quality] || 0;
    const bQuality = qualityOrder[b.quality] || 0;
    
    if (aQuality !== bQuality) {
      return bQuality - aQuality;
    }
    
    // If same quality, sort by size (larger = better quality)
    return (b.sizeBytes || 0) - (a.sizeBytes || 0);
  });
}
