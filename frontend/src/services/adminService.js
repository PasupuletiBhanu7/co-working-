import { apiRequest } from './apiClient';

export const adminService = {
  async getPlatformStats() {
    return apiRequest('/admin/stats');
  },

  async getPropertyStats(propertyId) {
    return apiRequest(`/admin/properties/${propertyId}/stats`);
  },

  async getUsers() {
    return apiRequest('/admin/users');
  },
};
