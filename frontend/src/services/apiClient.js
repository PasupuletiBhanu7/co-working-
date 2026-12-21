const RAW_BASE = typeof import.meta !== 'undefined'
  ? String(import.meta.env?.VITE_API_BASE_URL || '').trim()
  : '';
const NORMALIZED_BASE = RAW_BASE.replace(/\/+$/, '');
const BASE_URL = !NORMALIZED_BASE
  ? null
  : NORMALIZED_BASE.endsWith('/api')
    ? NORMALIZED_BASE
    : `${NORMALIZED_BASE}/api`;

export class ApiConnectionError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ApiConnectionError';
    this.isOffline = true;
  }
}

export async function checkHealth() {
  return apiRequest('/health', { timeoutMs: 8000 });
}

export async function apiRequest(path, options = {}) {
  if (!BASE_URL) {
    throw new ApiConnectionError("Backend unreachable: set VITE_API_BASE_URL to the backend team's shared API base URL.");
  }
  const { timeoutMs = 8000, headers: customHeaders, signal: externalSignal, ...fetchOptions } = options;
  const token = typeof window !== 'undefined' ? localStorage.getItem('spaceflow_token') : null;
  const headers = {
    'Content-Type': 'application/json',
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
      throw new ApiConnectionError(`Request timed out (backend unreachable at ${BASE_URL})`);
    }
    if (err instanceof TypeError) {
      throw new ApiConnectionError(`Backend unreachable at ${BASE_URL}. Check VITE_API_BASE_URL and the backend team's API availability.`);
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
