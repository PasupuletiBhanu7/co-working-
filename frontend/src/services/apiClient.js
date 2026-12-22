function resolveRawBaseUrl() {
  const configured =
    typeof import.meta !== 'undefined' && typeof import.meta.env?.VITE_API_BASE_URL === 'string'
      ? import.meta.env.VITE_API_BASE_URL.trim()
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
const BASE_URL = RAW_BASE.replace(/\/+$/, '').endsWith('/api')
  ? RAW_BASE.replace(/\/+$/, '')
  : `${RAW_BASE.replace(/\/+$/, '')}/api`;

export { BASE_URL };

export async function checkHealth() {
  return apiRequest('/health', { timeoutMs: 8000 });
}

export async function apiRequest(path, options = {}) {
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
      throw new Error('Request timed out (backend unreachable)');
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
