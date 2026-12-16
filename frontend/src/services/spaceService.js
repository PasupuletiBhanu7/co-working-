import { apiRequest } from './apiClient';

export const spaceService = {
  async getSpaces(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') params.set(k, v);
    });
    const qs = params.toString();
    return apiRequest(`/spaces${qs ? `?${qs}` : ''}`);
  },

  async getSpaceById(id) {
    return apiRequest(`/spaces/${id}`);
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
    const params = new URLSearchParams();
    if (month) params.set('month', month);
    const query = params.toString();
    return apiRequest(`/spaces/${spaceId}/availability-calendar${query ? `?${query}` : ''}`);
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
};
