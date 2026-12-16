import { apiRequest } from './apiClient';

export const authService = {
  async login(email, password) {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (data?.token) {
      localStorage.setItem('spaceflow_token', data.token);
    }
    return data?.user || data;
  },

  async switchDemoRole(role) {
    const data = await apiRequest('/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
    if (data?.token) {
      localStorage.setItem('spaceflow_token', data.token);
    }
    return data?.user || data;
  },

  async register(payload) {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (data?.token) {
      localStorage.setItem('spaceflow_token', data.token);
    }
    return data?.user || data;
  },

  async getCurrentUser() {
    return apiRequest('/auth/me');
  },

  async updateMe(updates, method = 'PATCH') {
    return apiRequest('/auth/me', {
      method,
      body: JSON.stringify(updates),
    });
  },

  async updateUserProfile(updates, method = 'PATCH') {
    return apiRequest('/users/me', {
      method,
      body: JSON.stringify(updates),
    });
  },

  async getUsers() {
    return apiRequest('/users');
  },

  async getAdminUsers() {
    return apiRequest('/admin/users');
  },
};
