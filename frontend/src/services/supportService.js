import { apiRequest } from './apiClient';

export const supportService = {
  async getFaqs() {
    return apiRequest('/support/faqs');
  },

  async getMyThread(customerId, email) {
    const guestThread = !customerId ? sessionStorage.getItem('spaceflow_guest_thread') : null;
    return apiRequest('/support/my-thread', {
      headers: guestThread ? { 'X-Guest-Thread': guestThread } : {},
    });
  },

  async sendMessage(payload) {
    const guestThread = !payload.customerId ? sessionStorage.getItem('spaceflow_guest_thread') : null;
    const result = await apiRequest('/support/messages', {
      method: 'POST',
      headers: guestThread ? { 'X-Guest-Thread': guestThread } : {},
      body: JSON.stringify(payload),
    });
    if (!payload.customerId && result?.thread?.id) sessionStorage.setItem('spaceflow_guest_thread', result.thread.id);
    return result;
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
