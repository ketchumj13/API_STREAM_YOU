import { ensureConfig, IntegrationError } from './errors.js';
import { requestJson, withCache } from './http.js';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/';
const DEFAULT_LANGUAGE = 'en-US';
const DEFAULT_CACHE_TTL = 1000 * 60; // 1 minute

const apiKey = import.meta.env.VITE_TMDB_API_KEY;
const accessToken = import.meta.env.VITE_TMDB_ACCESS_TOKEN; // optional v4 token

function createHeaders() {
  const headers = new Headers();
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }
  headers.set('Accept', 'application/json');
  return headers;
}

async function tmdbRequest(path, { searchParams = {}, cacheKey, ttlMs = DEFAULT_CACHE_TTL } = {}) {
  ensureConfig(apiKey || accessToken, 'TMDB credentials are not configured', {
    env: ['VITE_TMDB_API_KEY', 'VITE_TMDB_ACCESS_TOKEN'],
  });

  const params = {
    language: DEFAULT_LANGUAGE,
    ...searchParams,
  };

  if (apiKey && !params.api_key) {
    params.api_key = apiKey;
  }

  const url = `${TMDB_BASE_URL}${path}`;
  const headers = createHeaders();

  const fetcher = () =>
    requestJson(url, {
      headers,
      searchParams: params,
    });

  if (!cacheKey) {
    return fetcher();
  }

  return withCache(cacheKey, fetcher, ttlMs);
}

function normaliseResult(result = {}) {
  return {
    id: result.id,
    media_type: result.media_type || (result.title ? 'movie' : 'tv'),
    title: result.title || result.name,
    overview: result.overview,
    backdrop_path: result.backdrop_path || result.poster_path,
    poster_path: result.poster_path || result.backdrop_path,
    vote_average: result.vote_average,
    popularity: result.popularity,
    genre_ids: result.genre_ids,
    release_date: result.release_date || result.first_air_date,
    origin_country: result.origin_country,
  };
}

export function buildImageUrl(path, size = 'w780') {
  if (!path) {
    return null;
  }
  if (path.startsWith('http')) {
    return path;
  }
  return `${TMDB_IMAGE_BASE}${size}${path}`;
}

export const tmdbClient = {
  async getTrending(mediaType = 'tv', timeWindow = 'day', options = {}) {
    const data = await tmdbRequest(`/trending/${mediaType}/${timeWindow}`, {
      searchParams: options.searchParams,
      cacheKey: `tmdb:trending:${mediaType}:${timeWindow}`,
      ttlMs: options.ttlMs,
    });
    return Array.isArray(data?.results) ? data.results.map(normaliseResult) : [];
  },

  async getPopular(mediaType = 'tv', options = {}) {
    const data = await tmdbRequest(`/${mediaType}/popular`, {
      searchParams: options.searchParams,
      cacheKey: `tmdb:popular:${mediaType}`,
      ttlMs: options.ttlMs,
    });
    return Array.isArray(data?.results) ? data.results.map(normaliseResult) : [];
  },

  async getTopRated(mediaType = 'tv', options = {}) {
    const data = await tmdbRequest(`/${mediaType}/top_rated`, {
      searchParams: options.searchParams,
      cacheKey: `tmdb:top_rated:${mediaType}`,
      ttlMs: options.ttlMs,
    });
    return Array.isArray(data?.results) ? data.results.map(normaliseResult) : [];
  },

  async getAiringToday(options = {}) {
    const data = await tmdbRequest('/tv/airing_today', {
      searchParams: options.searchParams,
      cacheKey: 'tmdb:airing_today',
      ttlMs: options.ttlMs,
    });
    return Array.isArray(data?.results) ? data.results.map(normaliseResult) : [];
  },

  async getOnTheAir(options = {}) {
    const data = await tmdbRequest('/tv/on_the_air', {
      searchParams: options.searchParams,
      cacheKey: 'tmdb:on_the_air',
      ttlMs: options.ttlMs,
    });
    return Array.isArray(data?.results) ? data.results.map(normaliseResult) : [];
  },

  async discover(mediaType = 'movie', options = {}) {
    const searchParams = { ...options.searchParams };
    
    // Add genre filter if provided
    if (options.genres && options.genres.length > 0) {
      searchParams.with_genres = options.genres.join(',');
    }
    
    // Add genre inclusion filter if provided (alternative to genres)
    if (options.with_genres && options.with_genres.length > 0) {
      searchParams.with_genres = options.with_genres.join(',');
    }
    
    // Add genre exclusion filter if provided
    if (options.without_genres && options.without_genres.length > 0) {
      searchParams.without_genres = options.without_genres.join(',');
    }
    
    // Add language filter if provided
    if (options.with_original_language) {
      if (options.with_original_language.startsWith('exclude:')) {
        // For exclusion, we need to use a different approach
        // TMDB doesn't directly support language exclusion, so we'll filter by inclusion of popular languages
        const excludeLang = options.with_original_language.replace('exclude:', '');
        if (excludeLang === 'en') {
          // Get non-English content (popular foreign languages)
          // We can't exclude, so we don't set the parameter and filter client-side if needed
          // For now, we'll try with common non-English languages
        }
      } else {
        searchParams.with_original_language = options.with_original_language;
      }
    }
    
    // Add vote count filter if provided (for quality filtering)
    if (options['vote_count.gte']) {
      searchParams['vote_count.gte'] = options['vote_count.gte'];
    }
    
    // Add vote average filter if provided
    if (options['vote_average.gte']) {
      searchParams['vote_average.gte'] = options['vote_average.gte'];
    }
    
    // Add sort parameter
    searchParams.sort_by = options.sortBy || 'popularity.desc';
    
    const genreKey = options.genres ? options.genres.join('-') : (options.with_genres ? options.with_genres.join('-') : 'all');
    const excludeKey = options.without_genres ? `exclude-${options.without_genres.join('-')}` : '';
    const langKey = options.with_original_language ? `lang-${options.with_original_language}` : '';
    const voteKey = options['vote_count.gte'] ? `vote-${options['vote_count.gte']}` : '';
    const data = await tmdbRequest(`/discover/${mediaType}`, {
      searchParams,
      cacheKey: `tmdb:discover:${mediaType}:${genreKey}:${excludeKey}:${langKey}:${voteKey}:${options.sortBy || 'popular'}`,
      ttlMs: options.ttlMs,
    });
    return Array.isArray(data?.results) ? data.results.map(normaliseResult) : [];
  },

  async getDetails(mediaType, id, options = {}) {
    if (!mediaType || !id) {
      throw new IntegrationError('Missing media type or id for TMDB details request');
    }

    return tmdbRequest(`/${mediaType}/${id}`, {
      searchParams: {
        append_to_response: options.appendToResponse,
        ...options.searchParams,
      },
      cacheKey: `tmdb:details:${mediaType}:${id}:${options.appendToResponse || 'base'}`,
      ttlMs: options.ttlMs,
    });
  },

  async searchMulti(query, options = {}) {
    if (!query) {
      return [];
    }

    const data = await tmdbRequest('/search/multi', {
      searchParams: {
        query,
        include_adult: options.includeAdult ? 'true' : 'false',
        page: options.page || 1,
      },
      cacheKey: `tmdb:search:${query}:${options.page || 1}`,
      ttlMs: options.ttlMs,
    });

    return Array.isArray(data?.results)
      ? data.results.filter((result) => ['movie', 'tv'].includes(result.media_type)).map(normaliseResult)
      : [];
  },

  async getSeasonEpisodes(tvId, season, options = {}) {
    if (!tvId || season === undefined) {
      throw new IntegrationError('Missing tvId or season number');
    }

    return tmdbRequest(`/tv/${tvId}/season/${season}`, {
      searchParams: options.searchParams,
      cacheKey: `tmdb:season:${tvId}:${season}`,
      ttlMs: options.ttlMs,
    });
  },

  async getWatchProviders(mediaType, id) {
    if (!mediaType || !id) {
      return null;
    }

    return tmdbRequest(`/${mediaType}/${id}/watch/providers`, {
      cacheKey: `tmdb:providers:${mediaType}:${id}`,
      ttlMs: 1000 * 60 * 10,
    });
  },

  async getImages(mediaType, id, options = {}) {
    if (!mediaType || !id) {
      return null;
    }

    return tmdbRequest(`/${mediaType}/${id}/images`, {
      searchParams: {
        include_image_language: 'en,null',
        ...options.searchParams,
      },
      cacheKey: `tmdb:images:${mediaType}:${id}`,
      ttlMs: options.ttlMs || 1000 * 60 * 10,
    });
  },
};
