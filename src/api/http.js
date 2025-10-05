import { ERROR_CODES, IntegrationError } from './errors.js';

const defaultTimeoutMs = 15000;
const cacheStore = new Map();

export function withCache(cacheKey, fetcher, ttlMs = 60000) {
  const cached = cacheStore.get(cacheKey);
  const now = Date.now();

  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  const valuePromise = Promise.resolve(fetcher())
    .then((value) => {
      cacheStore.set(cacheKey, { value, expiresAt: now + ttlMs });
      return value;
    })
    .catch((error) => {
      cacheStore.delete(cacheKey);
      throw error;
    });

  cacheStore.set(cacheKey, { value: valuePromise, expiresAt: now + ttlMs });
  return valuePromise;
}

export function invalidateCache(cacheKey) {
  if (cacheKey) {
    cacheStore.delete(cacheKey);
  } else {
    cacheStore.clear();
  }
}

export async function requestJson(url, {
  method = 'GET',
  headers = {},
  searchParams,
  body,
  timeout = defaultTimeoutMs,
  signal,
} = {}) {
  const requestUrl = typeof url === 'string' ? new URL(url) : url;

  if (searchParams) {
    Object.entries(searchParams).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        // Handle array values for parameters like magnets[]
        if (Array.isArray(value)) {
          value.forEach(v => requestUrl.searchParams.append(key, v));
        } else {
          requestUrl.searchParams.set(key, value);
        }
      }
    });
  }

  const controller = new AbortController();
  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      signal.addEventListener('abort', () => controller.abort(), { once: true });
    }
  }
  const finalSignal = controller.signal;
  const timer = timeout
    ? setTimeout(() => {
        controller.abort();
      }, timeout)
    : null;

  const preparedHeaders = new Headers(headers);
  let preparedBody = body;

  if (body && typeof body === 'object' && !(body instanceof FormData) && !preparedHeaders.has('Content-Type')) {
    preparedHeaders.set('Content-Type', 'application/json');
    preparedBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(requestUrl.toString(), {
      method,
      headers: preparedHeaders,
      body: preparedBody,
  signal: finalSignal,
    });
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new IntegrationError('Request timed out', {
        code: ERROR_CODES.HTTP_ERROR,
        cause: error,
      });
    }
    throw new IntegrationError('Network request failed', {
      code: ERROR_CODES.HTTP_ERROR,
      cause: error,
    });
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    throw new IntegrationError('Request failed', {
      code: ERROR_CODES.HTTP_ERROR,
      status: response.status,
      details: payload,
    });
  }

  return payload;
}
