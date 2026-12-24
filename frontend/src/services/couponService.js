import { apiRequest } from './apiClient';

export const couponService = {
  async getCoupons() {
    return apiRequest('/coupons');
  },

  async validateCoupon({ code, baseAmount, category, seats = 1 }) {
    return apiRequest('/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code, baseAmount, category, seats }),
    });
  },
};
