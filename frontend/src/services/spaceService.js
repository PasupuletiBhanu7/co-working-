import { apiRequest } from './apiClient';
import mockSpaces from '../mockData/spaces.json';

// Verified representative coordinates for the shared venue addresses in the demo dataset.
// OSM locations: 100 Feet Road, Indiranagar; BKC; Jubilee Hills Road No. 36.
const DEMO_VENUES = [
  { city: 'Bengaluru', address: '100 Feet Rd, Indiranagar, Bengaluru 560038', latitude: 12.969884, longitude: 77.641285 },
  { city: 'Mumbai', address: 'Bandra Kurla Complex, Mumbai 400051', latitude: 19.06712, longitude: 72.86572 },
  { city: 'Hyderabad', address: 'Jubilee Hills Road No. 36, Hyderabad 500033', latitude: 17.4315, longitude: 78.4072 },
];

function addKnownVenueCoordinates(space) {
  const hasCoordinates = space.latitude !== null && space.latitude !== undefined && space.latitude !== ''
    && space.longitude !== null && space.longitude !== undefined && space.longitude !== '';
  if (hasCoordinates && Number.isFinite(Number(space.latitude)) && Number.isFinite(Number(space.longitude))) return space;
  const venue = DEMO_VENUES.find((item) => item.city.toLowerCase() === String(space.city || '').toLowerCase()
    && item.address.toLowerCase() === String(space.address || '').toLowerCase());
  return venue ? { ...space, latitude: venue.latitude, longitude: venue.longitude } : space;
}

function withCoordinates(spaces) {
  return spaces.map(addKnownVenueCoordinates);
}

function filterMockSpaces(filters = {}) {
  return mockSpaces.filter((space) => {
    if (filters.category && space.category !== filters.category) return false;
    if (filters.subType && space.subType !== filters.subType) return false;
    if (filters.city && space.city?.toLowerCase() !== String(filters.city).trim().toLowerCase()) {
      return false;
    }
    if (filters.propertyId && space.propertyId !== filters.propertyId) return false;
    if (filters.status && space.status !== filters.status) return false;
    if (filters.minCapacity !== undefined && filters.minCapacity !== '') {
      const minCap = Number(filters.minCapacity);
      if (!Number.isNaN(minCap) && Number(space.capacity || 0) < minCap) return false;
    }
    return true;
  });
}

export const spaceService = {
  async getSpaces(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') params.set(k, v);
    });
    const qs = params.toString();
    try {
      const data = await apiRequest(`/spaces${qs ? `?${qs}` : ''}`, { timeoutMs: 8000 });
      if (Array.isArray(data)) return withCoordinates(data);
      return withCoordinates(filterMockSpaces(filters));
    } catch {
      return withCoordinates(filterMockSpaces(filters));
    }
  },

  async getSpaceById(id) {
    try {
      const space = await apiRequest(`/spaces/${id}`, { timeoutMs: 8000 });
      return space ? addKnownVenueCoordinates(space) : space;
    } catch (err) {
      const fallback = mockSpaces.find((s) => s.id === id);
      if (fallback) return addKnownVenueCoordinates(fallback);
      throw err;
    }
  },

  async getCities() {
    try {
      const cities = await apiRequest('/spaces/cities');
      if (Array.isArray(cities)) return cities;
    } catch { /* Keep the city filter usable from the existing demo spaces when offline. */ }
    const counts = mockSpaces.reduce((result, space) => {
      if (space.city) result[space.city] = (result[space.city] || 0) + 1;
      return result;
    }, {});
    return Object.entries(counts).map(([city, count]) => ({ city, count }));
  },

  async getFilterMetadata() {
    try {
      const metadata = await apiRequest('/spaces/filters');
      if (metadata && typeof metadata === 'object') return metadata;
    } catch { /* Use the matching demo values when the shared API is offline. */ }
    const cities = await this.getCities();
    return {
      categories: [...new Set(mockSpaces.map((space) => space.category))],
      subTypes: {
        coworking: [...new Set(mockSpaces.filter((space) => space.category === 'Co-Working').map((space) => space.subType))],
        functionHall: [...new Set(mockSpaces.filter((space) => space.category === 'Function Hall').map((space) => space.subType))],
      },
      timeSlots: ['Morning (08:00 - 12:00)', 'Afternoon (12:00 - 17:00)', 'Evening (17:00 - 23:00)', 'Full Day'],
      facilities: [...new Set(mockSpaces.flatMap((space) => space.amenities || []))],
      cities,
    };
  },

  async compareSpaces(ids = []) {
    const cleanIds = (Array.isArray(ids) ? ids : String(ids).split(',')).filter(Boolean).slice(0, 3);
    if (cleanIds.length === 0) return [];
    const params = new URLSearchParams({ ids: cleanIds.join(',') });
    try {
      const result = await apiRequest(`/spaces/compare?${params.toString()}`);
      if (Array.isArray(result)) return withCoordinates(result);
    } catch { /* Compare can still use the already loaded demo cards offline. */ }
    return withCoordinates(mockSpaces.filter((space) => cleanIds.includes(space.id)));
  },

  async getSpaceZones(spaceId, date) {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    const query = params.toString();
    return apiRequest(`/spaces/${encodeURIComponent(spaceId)}/zones${query ? `?${query}` : ''}`);
  },

  async createSpace(newSpace) {
    return apiRequest('/spaces', {
      method: 'POST',
      body: JSON.stringify(newSpace),
    });
  },

  async updateSpace(id, updates) {
    return apiRequest(`/spaces/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },

  async checkAvailability(spaceId, date, timeSlot) {
    const params = new URLSearchParams({ date });
    if (timeSlot) params.set('timeSlot', timeSlot);
    return apiRequest(`/spaces/${spaceId}/availability?${params.toString()}`);
  },

  async getBlockedDates(spaceId) {
    return apiRequest(`/spaces/${spaceId}/blocked-dates`);
  },

  async getAvailabilityCalendar(spaceId, month) {
    const now = new Date();
    const targetMonth = month || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const params = new URLSearchParams();
    if (month) params.set('month', month);
    const query = params.toString();
    try {
      return await apiRequest(`/spaces/${spaceId}/availability-calendar${query ? `?${query}` : ''}`, {
        timeoutMs: 8000,
      });
    } catch {
      const [y, m] = targetMonth.split('-').map(Number);
      const daysInMonth = new Date(y, m, 0).getDate();
      const space = mockSpaces.find((s) => s.id === spaceId);
      const isFH = space?.category === 'Function Hall';
      const muhurthamDays = new Set([4, 8, 11, 15, 18, 22, 25, 29]);
      const dates = {};
      for (let day = 1; day <= daysInMonth; day += 1) {
        const dateKey = `${targetMonth}-${String(day).padStart(2, '0')}`;
        const isMuhurtham = isFH && muhurthamDays.has(day);
        let status = 'Available';
        if (day % 9 === 0) status = 'Booked';
        else if (day % 5 === 0) status = 'Partially Booked';
        else if (isMuhurtham) status = 'Muhurtham Peak';
        dates[dateKey] = {
          status,
          isMuhurtham,
          occupiedSlots: status === 'Partially Booked' ? [{ timeSlot: '10:00 AM - 02:00 PM', status: 'Confirmed' }] : [],
          occupiedZones: [],
        };
      }
      return { spaceId, month: targetMonth, dates };
    }
  },

  async addBlockedDate(spaceId, date, reason = '') {
    return apiRequest(`/spaces/${spaceId}/blocked-dates`, {
      method: 'POST',
      body: JSON.stringify({ date, reason }),
    });
  },

  async removeBlockedDate(spaceId, date) {
    return apiRequest(`/spaces/${spaceId}/blocked-dates?date=${encodeURIComponent(date)}`, {
      method: 'DELETE',
    });
  },

  async getSpaceReviews(spaceId) {
    return apiRequest(`/spaces/${spaceId}/reviews`);
  },

  async addSpaceReview(spaceId, payload) {
    return apiRequest(`/spaces/${spaceId}/reviews`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async scheduleSiteVisit(payload) {
    return apiRequest('/site-visits', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getSiteVisits() {
    return apiRequest('/site-visits');
  },

  async updateSiteVisitStatus(id, status) {
    return apiRequest(`/site-visits/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  // Category-specific Coworking endpoints
  async getCoworkingSpaces() { return apiRequest('/coworking'); },
  async getCoworkingDesks() { return apiRequest('/coworking/desks'); },
  async getCoworkingCabins() { return apiRequest('/coworking/cabins'); },
  async getCoworkingMeetingRooms() { return apiRequest('/coworking/meeting-rooms'); },
  async getCoworkingById(id) { return apiRequest(`/coworking/${id}`); },
  async createCoworking(payload) { return apiRequest('/coworking', { method: 'POST', body: JSON.stringify(payload) }); },
  async updateCoworking(id, payload) { return apiRequest(`/coworking/${id}`, { method: 'PUT', body: JSON.stringify(payload) }); },

  // Category-specific Function Hall endpoints
  async getFunctionHalls() { return apiRequest('/function-halls'); },
  async getFunctionHallById(id) { return apiRequest(`/function-halls/${id}`); },
  async createFunctionHall(payload) { return apiRequest('/function-halls', { method: 'POST', body: JSON.stringify(payload) }); },
  async updateFunctionHall(id, payload) { return apiRequest(`/function-halls/${id}`, { method: 'PUT', body: JSON.stringify(payload) }); },

  // Blocked dates management
  async blockDate(spaceId, payload) { return apiRequest(`/spaces/${spaceId}/blocked-dates`, { method: 'POST', body: JSON.stringify(payload) }); },
  async unblockDate(spaceId, date) { return apiRequest(`/spaces/${spaceId}/blocked-dates/${encodeURIComponent(date)}`, { method: 'DELETE' }); },

  // Reviews
  async getReviews(params = {}) {
    const sp = new URLSearchParams();
    if (params?.spaceId) sp.set('spaceId', params.spaceId);
    const qs = sp.toString();
    return apiRequest(`/reviews${qs ? `?${qs}` : ''}`);
  },
  async createReview(payload) { return apiRequest('/reviews', { method: 'POST', body: JSON.stringify(payload) }); },

  // Shortlist
  async getShortlist() { return apiRequest('/shortlist'); },
  async addToShortlist(spaceId) { return apiRequest('/shortlist', { method: 'POST', body: JSON.stringify({ spaceId }) }); },
  async removeFromShortlist(spaceId) { return apiRequest(`/shortlist/${spaceId}`, { method: 'DELETE' }); },
};
