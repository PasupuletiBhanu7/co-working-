import { apiRequest } from './apiClient';

export const supportService = {
  async getMyThread(customerId, email) {
    const params = new URLSearchParams();
    if (customerId) params.set('customerId', customerId);
    if (email) params.set('email', email);
    return apiRequest(`/support/my-thread?${params.toString()}`);
  },

  async sendMessage(payload) {
    return apiRequest('/support/messages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getThreads() {
    return apiRequest('/support/threads');
  },

  async getThreadMessages(threadId) {
    return apiRequest(`/support/threads/${threadId}`);
  },

  async replyToThread(threadId, message) {
    return apiRequest(`/support/threads/${threadId}/reply`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  },

  async updateThreadStatus(threadId, status) {
    return apiRequest(`/support/threads/${threadId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
};
