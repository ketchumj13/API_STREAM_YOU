import { streamYouButtons } from './components/buttons.js';
import { streamYouHeaders } from './components/headers.js';
import './components/previews.js';
import { tmdbClient, buildImageUrl } from './api/tmdb.js';
import { allDebridClient } from './api/alldebrid.js';
import { ERROR_CODES, IntegrationError } from './api/errors.js';

const FALLBACK_BACKDROP = 'https://images.unsplash.com/photo-1525185837256-3c54c75de7f4?w=1400&h=800&fit=crop';
const FALLBACK_POSTER = 'https://images.unsplash.com/photo-1524985069026-dd778a71c7b4?w=800&h=450&fit=crop';
const FALLBACK_OVERVIEW = 'StreamYou dynamic data is loading. Configure your API keys to hydrate this module automatically.';
const DEFAULT_STREAM_LINK = import.meta.env.VITE_DEFAULT_STREAM_LINK || '';

const previewDataCache = new Map();
let initialised = false;

function ready(callback) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', callback, { once: true });
  } else {
    callback();
  }
}

ready(() => {
  if (initialised) return;
  initialised = true;
  bootstrap().catch((error) => {
    console.error('Failed to bootstrap StreamYou app', error);
    showToast('Unable to load dynamic data. Check the console for details.', 'error');
  });
  initDemoHandlers();
  registerGlobalEventListeners();
});

async function bootstrap() {
  await Promise.allSettled([hydrateHeroCard(), hydratePreviewCarousel('trending')]);
}

async function hydrateHeroCard() {
  const scope = document.querySelector('[data-bind-scope="hero-primary"]');
  if (!scope) return;

  try {
    const [primary] = await tmdbClient.getTrending('tv', 'day');
    if (!primary) {
      showToast('TMDB returned no trending titles for today.', 'warning');
      return;
    }
    applyHeroData(scope, primary);
  } catch (error) {
    handleIntegrationError(error, {
      onConfig: () => {
        showToast('Set VITE_TMDB_API_KEY (or VITE_TMDB_ACCESS_TOKEN) to hydrate the hero banner.', 'warning');
      },
    });
  }
}

async function hydratePreviewCarousel(filterKey) {
  const cards = Array.from(document.querySelectorAll('[data-bind-scope="preview-card"]'));
  if (!cards.length) return;

  let dataset = previewDataCache.get(filterKey);
  if (!dataset) {
    try {
      dataset = await loadPreviewDataset(filterKey);
      previewDataCache.set(filterKey, dataset);
    } catch (error) {
      handleIntegrationError(error, {
        onConfig: () => {
          showToast('Configure TMDB credentials to populate preview rails.', 'warning');
        },
      });
      return;
    }
  }

  cards.forEach((card, index) => {
    const media = dataset[index];
    if (media) {
      applyPreviewCard(card, media, { position: index });
    }
  });
}

async function loadPreviewDataset(filterKey) {
  const normalizedKey = (filterKey || 'trending').toLowerCase();
  switch (normalizedKey) {
    case 'continue watching':
      return tmdbClient.getTrending('tv', 'day');
    case 'new for you':
      return tmdbClient.getPopular('movie');
    case 'trending':
    default:
      return tmdbClient.getTrending('movie', 'day');
  }
}

function applyHeroData(scope, item) {
  const title = scope.querySelector('[data-bind="title"]');
  const overview = scope.querySelector('[data-bind="overview"]');
  const backdrop = scope.querySelector('[data-bind="backdrop"]');
  const playButton = scope.querySelector('[data-bind="play-button"]');
  const infoButton = scope.querySelector('[data-bind="info-button"]');

  const formattedTitle = item.title || 'Featured Title';
  const formattedOverview = item.overview || FALLBACK_OVERVIEW;
  const heroImage = buildImageUrl(item.backdrop_path, 'w1280') || FALLBACK_BACKDROP;

  if (title) title.textContent = formattedTitle;
  if (overview) overview.textContent = formattedOverview;
  if (backdrop) {
    backdrop.src = heroImage;
    backdrop.alt = `${formattedTitle} hero backdrop`;
  }

  attachPlaybackMetadata(playButton, item);

  if (infoButton) {
    infoButton.dataset.movieId = item.id;
    infoButton.dataset.mediaType = item.media_type || 'tv';
  }
}

function applyPreviewCard(card, item, { position = 0 } = {}) {
  const title = card.querySelector('[data-bind="title"]');
  const overview = card.querySelector('[data-bind="overview"]');
  const badge = card.querySelector('[data-bind="badge"]');
  const backdrop = card.querySelector('[data-bind="backdrop"]');
  const meta = card.querySelector('[data-bind="meta"]');
  const progress = card.querySelector('[data-bind="progress"] span');
  const playButton = card.querySelector('[data-bind="play-button"]');

  const formattedTitle = item.title || 'Untitled Program';
  const formattedOverview = item.overview || FALLBACK_OVERVIEW;
  const posterUrl = buildImageUrl(item.backdrop_path || item.poster_path, 'w780') || FALLBACK_POSTER;

  if (title) title.textContent = formattedTitle;
  if (overview) overview.textContent = formattedOverview;
  if (badge) badge.textContent = position === 0 ? 'Trending Now' : `#${position + 1} Today`;
  if (backdrop) {
    backdrop.src = posterUrl;
    backdrop.alt = `${formattedTitle} artwork`;
  }
  if (meta) {
    meta.innerHTML = buildMetaSummary(item);
  }
  if (progress) {
    progress.style.width = `${Math.min(95, Math.max(35, Math.round((item.popularity || 10) * 2))) % 100}%`;
  }

  attachPlaybackMetadata(playButton, item);
}

function attachPlaybackMetadata(button, item) {
  if (!button || !item) return;
  button.dataset.movieId = item.id;
  button.dataset.movieTitle = item.title || item.name || 'Unknown Title';
  button.dataset.mediaType = item.media_type || (item.title ? 'movie' : 'tv');
  if (DEFAULT_STREAM_LINK) {
    button.dataset.sourceUrl = DEFAULT_STREAM_LINK;
  }
}

function buildMetaSummary(item) {
  const parts = [];
  if (item.release_date) {
    parts.push(new Date(item.release_date).getFullYear());
  }
  if (item.vote_average) {
    parts.push(`${(item.vote_average * 10).toFixed(0)}% Match`);
  }
  if (item.media_type === 'tv') {
    parts.push('Series');
  } else {
    parts.push('Film');
  }
  return parts.map((part) => `<span>${part}</span>`).join('<span>•</span>');
}

function initDemoHandlers() {
  const loadingDemo = document.getElementById('demo-loading');
  if (loadingDemo) {
    loadingDemo.addEventListener('click', () => {
      streamYouButtons.setButtonLoading(loadingDemo, true);
      setTimeout(() => streamYouButtons.setButtonLoading(loadingDemo, false), 3000);
    });
  }

  const searchDemo = document.getElementById('demo-search');
  if (searchDemo) {
    searchDemo.addEventListener('click', () => streamYouHeaders.toggleSearch(searchDemo));
  }

  const languageDemo = document.getElementById('demo-language');
  if (languageDemo) {
    languageDemo.addEventListener('click', () => streamYouHeaders.toggleLanguageDropdown(languageDemo));
  }

  const profileDemo = document.getElementById('demo-profile');
  if (profileDemo) {
    profileDemo.addEventListener('click', () => streamYouHeaders.toggleUserDropdown(profileDemo));
  }

  const notificationsDemo = document.getElementById('demo-notifications');
  if (notificationsDemo) {
    notificationsDemo.addEventListener('click', () => streamYouHeaders.toggleNotifications(notificationsDemo));
  }
}

function registerGlobalEventListeners() {
  document.addEventListener('syPlayMovie', handlePlayMovie);
  document.addEventListener('syShowMoreInfo', handleShowMoreInfo);
  document.addEventListener('syRatingChange', (event) => {
    const rating = event.detail?.rating || 'none';
    showToast(`Rating updated: ${rating}`, 'info');
  });
  document.addEventListener('syNavigationChange', (event) => {
    const item = event.detail?.item || 'Unknown';
    showToast(`Navigated to ${item}`, 'info');
  });
  document.addEventListener('syLanguageChange', (event) => {
    const language = event.detail?.languageText || 'language';
    showToast(`Language changed to ${language}`, 'info');
  });
  document.addEventListener('syUserAction', (event) => {
    const action = event.detail?.action || 'unknown';
    showToast(`User action: ${action}`, 'info');
  });
  document.addEventListener('sySearchQuery', handleSearchQuery);
  document.addEventListener('syPreviewFilterChange', (event) => {
    const filter = event.detail?.filter || 'trending';
    hydratePreviewCarousel(filter).catch((error) => {
      console.error('Failed to hydrate preview rail', error);
    });
  });
}

async function handlePlayMovie(event) {
  const detail = event.detail || {};
  const button = detail.button;
  if (!button) return;

  try {
    streamYouButtons.setButtonLoading(button, true);

    const mediaType = detail.mediaType || 'movie';
    const title = detail.movieTitle || 'Unknown Title';
    const sourceUrl = detail.sourceUrl;

    const [detailsResult, playbackResult] = await Promise.allSettled([
      detail.movieId ? tmdbClient.getDetails(mediaType, detail.movieId, { appendToResponse: 'videos,images' }) : Promise.resolve(null),
      sourceUrl ? resolveAllDebridLink(sourceUrl) : Promise.resolve(null),
    ]);

    let tmdbDetails = null;
    if (detailsResult.status === 'fulfilled') {
      tmdbDetails = detailsResult.value;
    } else if (detailsResult.reason) {
      handleIntegrationError(detailsResult.reason, {
        fallbackMessage: 'Unable to fetch TMDB details for this title right now.',
      });
    }

    let playback = null;
    let playbackErrored = false;
    if (playbackResult.status === 'fulfilled') {
      playback = playbackResult.value;
    } else if (playbackResult.reason) {
      playbackErrored = true;
      handleIntegrationError(playbackResult.reason, {
        onConfig: () => showToast('Add VITE_ALL_DEBRID_API_KEY to unlock playback links.', 'warning'),
        fallbackMessage: 'AllDebrid could not unlock this link. Verify the URL or try again later.',
      });
    }

    const finalTitle = tmdbDetails?.title || tmdbDetails?.name || title;
    const playbackMessage = playback?.streamUrl
      ? `Unlocked stream from ${playback.host || 'AllDebrid'}\n${playback.streamUrl}`
      : playbackErrored
        ? 'Playback link not ready yet.'
        : sourceUrl
          ? 'Provide a direct hoster or magnet that AllDebrid can unlock.'
          : 'Attach a data-source-url or VITE_DEFAULT_STREAM_LINK to enable playback.';

    const variant = playback?.streamUrl ? 'success' : playbackErrored ? 'warning' : sourceUrl ? 'info' : 'info';
    showToast(`Ready to play “${finalTitle}”. ${playbackMessage}`, variant);
  } catch (error) {
    handleIntegrationError(error, {
      fallbackMessage: 'Playback failed. Check your network logs for details.',
    });
  } finally {
    streamYouButtons.setButtonLoading(button, false);
  }
}

async function resolveAllDebridLink(sourceUrl) {
  if (!sourceUrl) {
    return null;
  }

  if (!allDebridClient.isConfigured()) {
    throw new IntegrationError('AllDebrid API key missing', {
      code: ERROR_CODES.CONFIG_REQUIRED,
    });
  }

  return allDebridClient.unlock(sourceUrl);
}

async function handleShowMoreInfo(event) {
  const detail = event.detail || {};
  const movieId = detail.movieId;
  const mediaType = detail.button?.dataset.mediaType || 'movie';

  if (!movieId) {
    showToast('No TMDB id found for this title yet.', 'warning');
    return;
  }

  try {
    const info = await tmdbClient.getDetails(mediaType, movieId, { appendToResponse: 'credits' });
    const title = info.title || info.name || 'Unknown Title';
    const tagline = info.tagline || 'Discover more on StreamYou.';
    showToast(`“${title}” · ${tagline}`, 'info');
  } catch (error) {
    handleIntegrationError(error, {
      onConfig: () => showToast('Configure TMDB credentials to load detailed info.', 'warning'),
    });
  }
}

async function handleSearchQuery(event) {
  const { query, resultsContainer } = event.detail || {};
  if (!resultsContainer) return;

  if (!query || query.trim().length < 2) {
    resultsContainer.innerHTML = '';
    return;
  }

  resultsContainer.innerHTML = `<div class="sy-search-result">Searching “${sanitize(query)}”...</div>`;

  try {
    const results = await tmdbClient.searchMulti(query.trim());
    if (!results.length) {
      resultsContainer.innerHTML = '<div class="sy-search-result">No results found.</div>';
      return;
    }

    resultsContainer.innerHTML = results
      .slice(0, 6)
      .map((item) => renderSearchResult(item))
      .join('');
  } catch (error) {
    handleIntegrationError(error, {
      onConfig: () => {
        resultsContainer.innerHTML = '<div class="sy-search-result sy-search-result--error">Add TMDB credentials to enable instant search.</div>';
      },
      fallbackMessage: 'Unable to retrieve search results right now.',
    });
  }
}

function renderSearchResult(item) {
  const title = sanitize(item.title);
  const mediaLabel = item.media_type === 'tv' ? 'TV Series' : 'Film';
  const image = buildImageUrl(item.poster_path || item.backdrop_path, 'w154') || FALLBACK_POSTER;

  return `
    <div class="sy-search-result">
      <img src="${image}" alt="${title} poster" />
      <div>
        <strong>${title}</strong>
        <p>${mediaLabel}</p>
      </div>
    </div>
  `;
}

function handleIntegrationError(error, { onConfig, fallbackMessage } = {}) {
  if (error instanceof IntegrationError) {
    if (error.code === ERROR_CODES.CONFIG_REQUIRED) {
      if (onConfig) {
        onConfig(error);
      }
      return;
    }
  }

  console.error('StreamYou integration error', error);
  if (fallbackMessage) {
    showToast(fallbackMessage, 'error');
  }
}

function showToast(message, variant = 'info') {
  const stackId = 'sy-toast-stack';
  let stack = document.getElementById(stackId);
  if (!stack) {
    stack = document.createElement('div');
    stack.id = stackId;
    stack.className = 'sy-toast-stack';
    document.body.appendChild(stack);
  }

  const toast = document.createElement('div');
  toast.className = `sy-toast sy-toast--${variant}`;
  toast.innerText = message;
  stack.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add('is-visible'));

  setTimeout(() => {
    toast.classList.remove('is-visible');
    setTimeout(() => toast.remove(), 400);
  }, 5200);
}

function sanitize(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
