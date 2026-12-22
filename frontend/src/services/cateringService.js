import { apiRequest } from './apiClient';

export const cateringService = {
  async getMenu() {
    return apiRequest('/catering/menu');
  },

  async estimate(payload) {
    return apiRequest('/catering/estimate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
