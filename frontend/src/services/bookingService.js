import { apiRequest } from './apiClient';

export const bookingService = {
  async getBookings(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') params.set(k, v);
    });
    const qs = params.toString();
    return apiRequest(`/bookings${qs ? `?${qs}` : ''}`);
  },

  async getBookingById(id) {
    return apiRequest(`/bookings/${id}`);
  },

  async calculateQuote(payload) {
    return apiRequest('/bookings/quote', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getTeamMembers(bookingId) {
    return apiRequest(`/bookings/${encodeURIComponent(bookingId)}/team-members`);
  },

  async addTeamMember(bookingId, member) {
    return apiRequest(`/bookings/${encodeURIComponent(bookingId)}/team-members`, {
      method: 'POST',
      body: JSON.stringify(typeof member === 'string' ? { member } : member),
    });
  },

  async removeTeamMember(bookingId, memberId) {
    return apiRequest(`/bookings/${encodeURIComponent(bookingId)}/team-members/${encodeURIComponent(memberId)}`, {
      method: 'DELETE',
    });
  },

  async getVisitorPasses(bookingId) {
    return apiRequest(`/bookings/${encodeURIComponent(bookingId)}/visitor-passes`);
  },

  async issueVisitorPass(bookingId, visitor) {
    return apiRequest(`/bookings/${encodeURIComponent(bookingId)}/visitor-passes`, {
      method: 'POST',
      body: JSON.stringify(visitor),
    });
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
