import { ensureConfig, ERROR_CODES, IntegrationError } from './errors.js';
import { requestJson } from './http.js';

const ALLDEBRID_BASE_URL = 'https://api.alldebrid.com/v4';
const DEFAULT_TIMEOUT = 20000;

const apiKey = import.meta.env.VITE_ALL_DEBRID_API_KEY;
const agent = import.meta.env.VITE_ALL_DEBRID_AGENT || 'StreamYouCM5';

function assertConfigured() {
  ensureConfig(apiKey, 'AllDebrid API key is not configured', {
    env: ['VITE_ALL_DEBRID_API_KEY'],
  });
}

async function alldebridRequest(path, { searchParams = {}, timeout = DEFAULT_TIMEOUT } = {}) {
  assertConfigured();

  const url = `${ALLDEBRID_BASE_URL}${path}`;
  return requestJson(url, {
    searchParams: {
      apikey: apiKey,
      agent,
      ...searchParams,
    },
    timeout,
  });
}

function parseUnlockResponse(data) {
  if (!data) {
    throw new IntegrationError('Unexpected AllDebrid response payload', {
      code: ERROR_CODES.UNKNOWN,
    });
  }

  if (data.status !== 'success') {
    throw new IntegrationError(data.error?.message || 'AllDebrid request failed', {
      code: ERROR_CODES.HTTP_ERROR,
      details: data,
    });
  }

  const payload = data.data || {};
  const bestStream = Array.isArray(payload.streams) ? payload.streams[0] : null;

  return {
    originalLink: payload.link || payload.originalLink,
    filename: payload.filename || payload.name,
    streamUrl: bestStream?.link || payload.link,
    streams: payload.streams || [],
    host: payload.host || bestStream?.host,
    filesize: payload.filesize,
    id: payload.id,
    ready: payload.ready ?? Boolean(bestStream),
    raw: payload,
  };
}

export const allDebridClient = {
  isConfigured() {
    return Boolean(apiKey);
  },

  async unlock(link, options = {}) {
    ensureConfig(link, 'A source link is required to unlock with AllDebrid');
    const response = await alldebridRequest('/link/unlock', {
      searchParams: {
        link,
        password: options.password,
      },
      timeout: options.timeout,
    });

    return parseUnlockResponse(response);
  },

  async instantAvailability(hashesOrMagnets) {
    ensureConfig(hashesOrMagnets, 'A magnet hash is required');

    // Convert single value to array
    const magnets = Array.isArray(hashesOrMagnets) ? hashesOrMagnets : [hashesOrMagnets];
    
    const response = await alldebridRequest('/magnet/instant', {
      searchParams: {
        'magnets[]': magnets,
      },
      timeout: DEFAULT_TIMEOUT,
    });

    if (response.status !== 'success') {
      return null;
    }

    return response.data || null;
  },

  async userInfos() {
    const response = await alldebridRequest('/user/info', {
      timeout: DEFAULT_TIMEOUT,
    });
    return response.data;
  },

  async uploadMagnet(magnetUrl) {
    ensureConfig(magnetUrl, 'A magnet URL is required');

    const response = await alldebridRequest('/magnet/upload', {
      searchParams: {
        magnets: magnetUrl,
      },
      timeout: DEFAULT_TIMEOUT,
    });

    if (response.status !== 'success') {
      throw new IntegrationError(response.error?.message || 'Failed to upload magnet', {
        code: ERROR_CODES.HTTP_ERROR,
        details: response,
      });
    }

    return response.data || null;
  },

  async getMagnetStatus(magnetId) {
    ensureConfig(magnetId, 'A magnet ID is required');

    const response = await alldebridRequest('/magnet/status', {
      searchParams: {
        id: magnetId,
      },
      timeout: DEFAULT_TIMEOUT,
    });

    if (response.status !== 'success') {
      return null;
    }

    return response.data || null;
  },
};
