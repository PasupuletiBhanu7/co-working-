import { apiRequest } from './apiClient';

export const paymentService = {
  async getPayments(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') params.set(k, v);
    });
    const qs = params.toString();
    return apiRequest(`/payments${qs ? `?${qs}` : ''}`);
  },

  async processPayment(bookingId, amount, method = 'UPI') {
    return apiRequest('/payments', {
      method: 'POST',
      body: JSON.stringify({ bookingId, amount, method }),
    });
  },

  async createDemoPayment(bookingId) {
    return apiRequest('/payments/demo', {
      method: 'POST',
      body: JSON.stringify({ bookingId }),
    });
  },

  async processDemoResult(bookingId, result, method = 'Demo') {
    return apiRequest('/payments/demo/result', {
      method: 'POST',
      body: JSON.stringify({ bookingId, result, method }),
    });
  },

  async requestRefund(bookingId) {
    return apiRequest('/payments/refund-request', {
      method: 'POST',
      body: JSON.stringify({ bookingId }),
    });
  },

  async completeRefund(bookingId) {
    return apiRequest('/payments/refund-complete', {
      method: 'POST',
      body: JSON.stringify({ bookingId }),
    });
  },

  async settleBalance(bookingId, amount, method = 'UPI') {
    return apiRequest('/payments/settle-balance', {
      method: 'POST',
      body: JSON.stringify({ bookingId, amount, method }),
    });
  },

  async settleDeposit(bookingId, status, notes = '') {
    return apiRequest('/payments/settle-deposit', {
      method: 'POST',
      body: JSON.stringify({ bookingId, status, notes }),
    });
  },
};
