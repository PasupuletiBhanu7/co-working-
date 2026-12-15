import { apiRequest } from './apiClient';

export const partnerService = {
  async applyPartner(payload) {
    return apiRequest('/partners/apply', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getApplications() {
    return apiRequest('/partners/applications');
  },

  async decideApplication(id, status, reviewNotes = '') {
    return apiRequest(`/partners/applications/${id}/decision`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reviewNotes }),
    });
  },
};
