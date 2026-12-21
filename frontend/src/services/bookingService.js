import { ApiConnectionError, apiRequest } from './apiClient';
import mockBookings from '../mockData/bookings.json';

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
      if (error instanceof ApiConnectionError || error?.isOffline) return readCachedBookings(filters);
      throw error;
    }
  },

  async getBookingById(id) {
    return apiRequest(`/bookings/${id}`);
  },

  async holdSlot(payload) {
    return apiRequest('/bookings/hold', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async releaseHold(holdId) {
    return apiRequest(`/bookings/hold/${holdId}`, {
      method: 'DELETE',
    });
  },

  async createBooking(payload) {
    return apiRequest('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateBookingStatus(id, status, extra = {}) {
    return apiRequest(`/bookings/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, ...extra }),
    });
  },
};
