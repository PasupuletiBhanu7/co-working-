import { apiRequest } from './apiClient';

export const adminService = {
  async getPlatformStats() {
    return apiRequest('/reports/platform');
  },

  async getAdminStats() {
    return apiRequest('/admin/stats');
  },

  async getPlatformReport() {
    return apiRequest('/reports/platform');
  },

  async getPropertyStats(propertyId) {
    return apiRequest(`/admin/properties/${propertyId}/stats`);
  },

  async getPropertyReport(propertyId) {
    return apiRequest(`/reports/properties/${propertyId}`);
  },
};
