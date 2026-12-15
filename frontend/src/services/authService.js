import { apiRequest } from './apiClient';

const DEMO_EMAIL_BY_ROLE = {
  Customer: 'aarav.sharma@example.com',
  'Property Admin': 'priya.nair@urbanhub.in',
  'Property Staff': 'rohan.verma@urbanhub.in',
  'Platform Admin': 'meera.k@spaceflow.io',
};

export const authService = {
  async login(email, password = 'SpaceFlow@123') {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (data?.token && typeof window !== 'undefined') {
      localStorage.setItem('spaceflow_token', data.token);
    }
    return data?.user || data;
  },

  async register(payload) {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (data?.token && typeof window !== 'undefined') {
      localStorage.setItem('spaceflow_token', data.token);
    }
    return data?.user || data;
  },

  async getCurrentUser() {
    return apiRequest('/auth/me');
  },

  async switchDemoRole(role) {
    const email = DEMO_EMAIL_BY_ROLE[role] || DEMO_EMAIL_BY_ROLE.Customer;
    return this.login(email, 'SpaceFlow@123');
  },

  async getAllUsers() {
    return apiRequest('/admin/users');
  },

  async getUserByRole(role) {
    return this.switchDemoRole(role);
  },
};
