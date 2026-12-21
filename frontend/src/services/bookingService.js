import { apiRequest } from './apiClient';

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
      const data = await apiRequest(`/bookings${qs ? `?${qs}` : ''}`);
      return Array.isArray(data) ? data : readLocalBookings();
    } catch {
      const local = readLocalBookings();
      return local.filter((b) => {
        if (filters.propertyId && b.propertyId !== filters.propertyId) return false;
        if (filters.status && b.status !== filters.status) return false;
        return true;
      });
    }
  },

  async getBookingById(id) {
    try {
      return await apiRequest(`/bookings/${id}`);
    } catch (err) {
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
    } catch {
      return { id: `hold_${Date.now()}`, ...payload, expiresInSeconds: 300 };
    }
  },

  async releaseHold(holdId) {
    try {
      return await apiRequest(`/bookings/hold/${holdId}`, {
        method: 'DELETE',
      });
    } catch {
      return { released: true, holdId };
    }
  },

  async createBooking(payload) {
    try {
      return await apiRequest('/bookings', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch {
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
    } catch {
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
