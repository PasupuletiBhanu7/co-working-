import { apiRequest } from './apiClient';
import mockSpaces from '../mockData/spaces.json';

function filterMockSpaces(filters = {}) {
  return mockSpaces.filter((space) => {
    if (filters.category && space.category !== filters.category) return false;
    if (filters.subType && space.subType !== filters.subType) return false;
    if (filters.city && space.city?.toLowerCase() !== String(filters.city).trim().toLowerCase()) {
      return false;
    }
    if (filters.propertyId && space.propertyId !== filters.propertyId) return false;
    if (filters.status && space.status !== filters.status) return false;
    if (filters.minCapacity !== undefined && filters.minCapacity !== '') {
      const minCap = Number(filters.minCapacity);
      if (!Number.isNaN(minCap) && Number(space.capacity || 0) < minCap) return false;
    }
    return true;
  });
}

export const spaceService = {
  async getSpaces(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') params.set(k, v);
    });
    const qs = params.toString();
    try {
      const data = await apiRequest(`/spaces${qs ? `?${qs}` : ''}`, { timeoutMs: 8000 });
      if (Array.isArray(data)) return data;
      return filterMockSpaces(filters);
    } catch {
      return filterMockSpaces(filters);
    }
  },

  async getSpaceById(id) {
    try {
      return await apiRequest(`/spaces/${id}`, { timeoutMs: 8000 });
    } catch (err) {
      const fallback = mockSpaces.find((s) => s.id === id);
      if (fallback) return fallback;
      throw err;
    }
  },

  async createSpace(newSpace) {
    return apiRequest('/spaces', {
      method: 'POST',
      body: JSON.stringify(newSpace),
    });
  },

  async updateSpace(id, updates) {
    return apiRequest(`/spaces/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },

  async checkAvailability(spaceId, date, timeSlot) {
    const params = new URLSearchParams({ date });
    if (timeSlot) params.set('timeSlot', timeSlot);
    return apiRequest(`/spaces/${spaceId}/availability?${params.toString()}`);
  },

  async getBlockedDates(spaceId) {
    return apiRequest(`/spaces/${spaceId}/blocked-dates`);
  },

  async getAvailabilityCalendar(spaceId, month) {
    const now = new Date();
    const targetMonth = month || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const params = new URLSearchParams();
    if (month) params.set('month', month);
    const query = params.toString();
    try {
      return await apiRequest(`/spaces/${spaceId}/availability-calendar${query ? `?${query}` : ''}`, {
        timeoutMs: 8000,
      });
    } catch {
      const [y, m] = targetMonth.split('-').map(Number);
      const daysInMonth = new Date(y, m, 0).getDate();
      const space = mockSpaces.find((s) => s.id === spaceId);
      const isFH = space?.category === 'Function Hall';
      const muhurthamDays = new Set([4, 8, 11, 15, 18, 22, 25, 29]);
      const dates = {};
      for (let day = 1; day <= daysInMonth; day += 1) {
        const dateKey = `${targetMonth}-${String(day).padStart(2, '0')}`;
        const isMuhurtham = isFH && muhurthamDays.has(day);
        let status = 'Available';
        if (day % 9 === 0) status = 'Booked';
        else if (day % 5 === 0) status = 'Partially Booked';
        else if (isMuhurtham) status = 'Muhurtham Peak';
        dates[dateKey] = {
          status,
          isMuhurtham,
          occupiedSlots: status === 'Partially Booked' ? [{ timeSlot: '10:00 AM - 02:00 PM', status: 'Confirmed' }] : [],
          occupiedZones: [],
        };
      }
      return { spaceId, month: targetMonth, dates };
    }
  },

  async addBlockedDate(spaceId, date, reason = '') {
    return apiRequest(`/spaces/${spaceId}/blocked-dates`, {
      method: 'POST',
      body: JSON.stringify({ date, reason }),
    });
  },

  async removeBlockedDate(spaceId, date) {
    return apiRequest(`/spaces/${spaceId}/blocked-dates?date=${encodeURIComponent(date)}`, {
      method: 'DELETE',
    });
  },

  async getSpaceReviews(spaceId) {
    return apiRequest(`/spaces/${spaceId}/reviews`);
  },

  async addSpaceReview(spaceId, payload) {
    return apiRequest(`/spaces/${spaceId}/reviews`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async scheduleSiteVisit(payload) {
    return apiRequest('/site-visits', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getSiteVisits() {
    return apiRequest('/site-visits');
  },

  async updateSiteVisitStatus(id, status) {
    return apiRequest(`/site-visits/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  // Category-specific Coworking endpoints
  async getCoworkingSpaces() { return apiRequest('/coworking'); },
  async getCoworkingDesks() { return apiRequest('/coworking/desks'); },
  async getCoworkingCabins() { return apiRequest('/coworking/cabins'); },
  async getCoworkingMeetingRooms() { return apiRequest('/coworking/meeting-rooms'); },
  async getCoworkingById(id) { return apiRequest(`/coworking/${id}`); },
  async createCoworking(payload) { return apiRequest('/coworking', { method: 'POST', body: JSON.stringify(payload) }); },
  async updateCoworking(id, payload) { return apiRequest(`/coworking/${id}`, { method: 'PUT', body: JSON.stringify(payload) }); },

  // Category-specific Function Hall endpoints
  async getFunctionHalls() { return apiRequest('/function-halls'); },
  async getFunctionHallById(id) { return apiRequest(`/function-halls/${id}`); },
  async createFunctionHall(payload) { return apiRequest('/function-halls', { method: 'POST', body: JSON.stringify(payload) }); },
  async updateFunctionHall(id, payload) { return apiRequest(`/function-halls/${id}`, { method: 'PUT', body: JSON.stringify(payload) }); },

  // Blocked dates management
  async blockDate(spaceId, payload) { return apiRequest(`/spaces/${spaceId}/blocked-dates`, { method: 'POST', body: JSON.stringify(payload) }); },
  async unblockDate(spaceId, date) { return apiRequest(`/spaces/${spaceId}/blocked-dates/${encodeURIComponent(date)}`, { method: 'DELETE' }); },

  // Reviews
  async getReviews(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/reviews${qs ? `?${qs}` : ''}`);
  },
  async createReview(payload) { return apiRequest('/reviews', { method: 'POST', body: JSON.stringify(payload) }); },

  // Shortlist
  async getShortlist() { return apiRequest('/shortlist'); },
  async addToShortlist(spaceId) { return apiRequest('/shortlist', { method: 'POST', body: JSON.stringify({ spaceId }) }); },
  async removeFromShortlist(spaceId) { return apiRequest(`/shortlist/${spaceId}`, { method: 'DELETE' }); },
};
