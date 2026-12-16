import { apiRequest } from './apiClient';

export const supportService = {
  async getMyThread(customerId, email) {
    const params = new URLSearchParams();
    const guestThread = !customerId ? sessionStorage.getItem('spaceflow_guest_thread') : null;
    if (customerId) params.set('customerId', customerId);
    if (email) params.set('email', email);
    return apiRequest(`/support/my-thread?${params.toString()}`, { headers: guestThread ? { 'X-Guest-Thread': guestThread } : {} });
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
