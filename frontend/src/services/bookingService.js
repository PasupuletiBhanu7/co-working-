import { ApiConnectionError, apiRequest } from './apiClient';
import mockBookings from '../mockData/bookings.json';

function isOfflineError(error) {
  return error instanceof ApiConnectionError || error?.isOffline === true;
}

function getBookingsCacheKey(filters = {}) {
  const customerId = filters.customerId;
  if (customerId) return `spaceflow_bookings_${encodeURIComponent(customerId)}`;
  try {
    const demoUser = JSON.parse(localStorage.getItem('spaceflow_demo_user') || 'null');
    const identity = demoUser?.id || demoUser?.email || localStorage.getItem('spaceflow_token') || 'current';
    return `spaceflow_bookings_${encodeURIComponent(identity)}`;
  } catch {
    return `spaceflow_bookings_${encodeURIComponent(localStorage.getItem('spaceflow_token') || 'current')}`;
  }
}

function filterBookings(bookings, filters = {}) {
  return bookings.filter((booking) => Object.entries(filters).every(([key, value]) => (
    value === undefined || value === null || value === '' || String(booking[key] ?? '') === String(value)
  )));
}

function readCachedBookings(filters = {}) {
  if (typeof localStorage !== 'undefined') {
    const keys = [getBookingsCacheKey(filters)];
    if (filters.customerId) keys.push(`spaceflow_my_bookings_${encodeURIComponent(filters.customerId)}`);
    for (const key of keys) {
      try {
        const cached = JSON.parse(localStorage.getItem(key) || 'null');
        const rows = Array.isArray(cached) ? cached : cached?.bookings;
        if (Array.isArray(rows)) return filterBookings(rows, filters);
      } catch { /* Ignore invalid local cache and try the demo fixture. */ }
    }
  }

  const fixture = mockBookings.map((booking) => (
    filters.customerId ? { ...booking, customerId: filters.customerId } : booking
  ));
  return filterBookings(fixture, filters);
}

function saveCachedBookings(bookings, filters = {}) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(getBookingsCacheKey(filters), JSON.stringify(bookings));
  } catch { /* API results remain usable if local storage is unavailable or full. */ }
}

const STORAGE_KEY = 'spaceflow_demo_bookings';

function readLocalBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalBookings(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export const bookingService = {
  async getBookings(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') params.set(k, v);
    });
    const qs = params.toString();
    try {
      const bookings = await apiRequest(`/bookings${qs ? `?${qs}` : ''}`);
      if (!Array.isArray(bookings)) throw new Error('The bookings API returned an invalid response.');
      saveCachedBookings(bookings, filters);
      return bookings;
    } catch (error) {
      if (!isOfflineError(error)) throw error;
      const saved = readCachedBookings(filters);
      const locallyCreated = filterBookings(readLocalBookings(), filters);
      const byId = new Map([...saved, ...locallyCreated].map((booking) => [booking.id, booking]));
      return [...byId.values()];
    }
  },

  async getBookingById(id) {
    try {
      return await apiRequest(`/bookings/${id}`);
    } catch (err) {
      if (!isOfflineError(err)) throw err;
      const found = readLocalBookings().find((b) => b.id === id);
      if (found) return found;
      throw err;
    }
  },

  async holdSlot(payload) {
    try {
      return await apiRequest('/bookings/hold', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (error) {
      if (!isOfflineError(error)) throw error;
      return { id: `hold_${Date.now()}`, ...payload, expiresInSeconds: 300 };
    }
  },

  async releaseHold(holdId) {
    try {
      return await apiRequest(`/bookings/hold/${holdId}`, {
        method: 'DELETE',
      });
    } catch (error) {
      if (!isOfflineError(error)) throw error;
      return { released: true, holdId };
    }
  },

  async createBooking(payload) {
    try {
      return await apiRequest('/bookings', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (error) {
      if (!isOfflineError(error)) throw error;
      const created = {
        id: `bkg_${Date.now()}`,
        status: 'Confirmed',
        createdAt: new Date().toISOString(),
        ...payload,
      };
      const existing = readLocalBookings();
      writeLocalBookings([created, ...existing]);
      return created;
    }
  },

  async updateBookingStatus(id, status, extra = {}) {
    try {
      return await apiRequest(`/bookings/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, ...extra }),
      });
    } catch (error) {
      if (!isOfflineError(error)) throw error;
      const existing = readLocalBookings();
      let updated = { id, status, ...extra };
      const next = existing.map((b) => {
        if (b.id === id) {
          updated = { ...b, status, ...extra };
          return updated;
        }
        return b;
      });
      writeLocalBookings(next);
      return updated;
    }
  },
};
