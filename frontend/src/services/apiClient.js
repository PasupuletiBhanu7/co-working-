function resolveRawBaseUrl() {
  const configured =
    typeof import.meta !== 'undefined' && typeof import.meta.env?.VITE_API_BASE_URL === 'string'
      ? import.meta.env.VITE_API_BASE_URL.trim().replace(/^["']|["']$/g, '')
      : '';
  if (configured) return configured;

  // In Vite dev mode, use the same-origin /api proxy so LAN devices only need port 5173
  // (already allowed through Windows Firewall) without needing admin firewall rules for port 5000.
  if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    return '/api';
  }

  if (
    typeof window !== 'undefined' &&
    /^https?:$/.test(window.location.protocol) &&
    window.location.hostname
  ) {
    return `${window.location.protocol}//${window.location.hostname}:5000/api`;
  }

  return 'http://localhost:5000/api';
}

const RAW_BASE = resolveRawBaseUrl();
const NORMALIZED_BASE = RAW_BASE.replace(/\/+$/, '');
const BASE_URL = !NORMALIZED_BASE
  ? null
  : NORMALIZED_BASE.endsWith('/api')
    ? NORMALIZED_BASE
    : `${NORMALIZED_BASE}/api`;

export function getApiBaseUrl() {
  return BASE_URL;
}

export function getPublicAssetUrl(path) {
  if (/^(?:https?:)?\/\//i.test(path)) return path;
  const pageOrigin = typeof window === 'undefined' ? 'http://localhost' : window.location.origin;
  const apiOrigin = new URL(BASE_URL || pageOrigin, pageOrigin).origin;
  return new URL(path, apiOrigin).toString();
}

export class ApiConnectionError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ApiConnectionError';
    this.isOffline = true;
  }
}

function notifyConnectionError(error, skipOfflineEvent) {
  if (skipOfflineEvent || typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('spaceflow:connection-error', {
      detail: { message: error?.message || 'Backend server unreachable.' },
    })
  );
}

export { BASE_URL };

export async function checkHealth() {
  const data = await apiRequest('/health', {
    timeoutMs: 5000,
    cache: 'no-store',
    skipOfflineEvent: true,
  });
  if (!data || typeof data !== 'object' || String(data.status || '').toLowerCase() !== 'ok') {
    throw new ApiConnectionError(
      `Backend server at ${BASE_URL} did not return a valid health status.`
    );
  }
  return data;
}

export async function apiRequest(path, options = {}) {
  const {
    timeoutMs = 8000,
    headers: customHeaders,
    signal: externalSignal,
    skipOfflineEvent = false,
    ...fetchOptions
  } = options;

  if (!BASE_URL) {
    const err = new ApiConnectionError("Backend unreachable: set VITE_API_BASE_URL to the backend team's shared API base URL.");
    notifyConnectionError(err, skipOfflineEvent);
    throw err;
  }
  const token = typeof window !== 'undefined' ? localStorage.getItem('spaceflow_token') : null;
  const headers = {
    ...(typeof FormData !== 'undefined' && fetchOptions.body instanceof FormData
      ? {}
      : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(customHeaders || {}),
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  if (externalSignal) {
    externalSignal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  const cleanPath = path.startsWith('/api/')
    ? path.slice(4)
    : path === '/api'
      ? ''
      : path;

  let res;
  try {
    res = await fetch(`${BASE_URL}${cleanPath}`, {
      ...fetchOptions,
      headers,
      signal: controller.signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      const connectionErr = new ApiConnectionError(`Request timed out (backend unreachable at ${BASE_URL})`);
      if (!externalSignal?.aborted) {
        notifyConnectionError(connectionErr, skipOfflineEvent);
      }
      throw connectionErr;
    }
    if (err instanceof TypeError) {
      const connectionErr = new ApiConnectionError(`Backend unreachable at ${BASE_URL}. Check VITE_API_BASE_URL and the backend team's API availability.`);
      notifyConnectionError(connectionErr, skipOfflineEvent);
      throw connectionErr;
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const message = (data && (data.error || data.message)) || `Request failed (${res.status})`;
    throw new Error(message);
  }

  return data;
}
