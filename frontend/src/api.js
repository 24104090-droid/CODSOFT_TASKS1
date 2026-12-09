/**
 * API service for Equipment Rental Assistant.
 * Interacts with Flask endpoints.
 */

const API_BASE = '/api';

export async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  };

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  const response = await fetch(url, config);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = data.error || `HTTP ${response.status}: Request failed`;
    throw new Error(errorMsg);
  }

  return data;
}

export const api = {
  // Chatbot
  sendChat: (message, sessionId) =>
    request('/chat', { method: 'POST', body: { message, session_id: sessionId } }),

  // NLP Debug
  parseNlp: (text) =>
    request('/nlp', { method: 'POST', body: { text } }),

  // Catalog
  getCategories: () =>
    request('/categories'),

  getEquipment: (category = '', start = '', end = '') => {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (start) params.append('start', start);
    if (end) params.append('end', end);
    const qs = params.toString();
    return request(`/equipment${qs ? `?${qs}` : ''}`);
  },

  getEquipmentDetail: (itemId) =>
    request(`/equipment/${itemId}`),

  // Availability & Booking
  checkAvailability: (itemId, start, days) =>
    request(`/availability?item_id=${itemId}&start=${start}&days=${days}`),

  bookEquipment: (itemId, start, end, customer, promoCode = '', discount = 0) =>
    request('/book', {
      method: 'POST',
      body: {
        item_id: itemId,
        start,
        end,
        customer,
        promo_code: promoCode,
        discount
      }
    }),

  getBooking: (bookingId) =>
    request(`/booking/${encodeURIComponent(bookingId)}`),

  cancelBooking: (bookingId) =>
    request(`/booking/${encodeURIComponent(bookingId)}/cancel`, { method: 'POST' }),

  cancelAndRefundBooking: (bookingId, method = 'UPI', destination = '', reason = '') =>
    request(`/booking/${encodeURIComponent(bookingId)}/cancel-refund`, {
      method: 'POST',
      body: { method, destination, reason }
    }),

  getRecentBookings: (email = '') => {
    const qs = email ? `?email=${encodeURIComponent(email)}` : '';
    return request(`/recent-bookings${qs}`);
  },

  getBookingAlerts: (email = '') => {
    const qs = email ? `?email=${encodeURIComponent(email)}` : '';
    return request(`/booking/alerts${qs}`);
  },

  extendBooking: (bookingId, days = 3) =>
    request(`/booking/${encodeURIComponent(bookingId)}/extend`, {
      method: 'POST',
      body: { days }
    }),

  // Offers & Promo Codes
  getOffers: () =>
    request('/offers'),

  applyPromo: (code, total, days = 1, category = '') =>
    request('/apply-promo', {
      method: 'POST',
      body: { code, total, days, category }
    }),

  // Authentication & Profile
  loginWithGoogle: (email, name, avatar) =>
    request('/auth/google', { method: 'POST', body: { email, name, avatar } }),

  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: { email, password } }),

  register: (name, email, password, phone = '') =>
    request('/auth/register', { method: 'POST', body: { name, email, password, phone } }),

  getUserBookings: (email) =>
    request(`/user/bookings?email=${encodeURIComponent(email)}`),

  // FAQs
  getFaqs: () =>
    request('/faq'),

  // AI Engine & API Key
  getAiStatus: () =>
    request('/ai/status'),

  configureAiKey: (key) =>
    request('/ai/configure-key', { method: 'POST', body: { key } }),

  // AI Condition Scanner
  scanEquipmentCondition: (itemId, bookingId = 'PRE_INSPECTION') =>
    request('/equipment/ai-scan-condition', { method: 'POST', body: { item_id: itemId, booking_id: bookingId } }),

  // Digital KYC & Trust Verification
  verifyKyc: (data) =>
    request('/kyc/verify', { method: 'POST', body: data }),

  sendAgreementOtp: (phone, itemId) =>
    request('/agreement/send-otp', { method: 'POST', body: { phone, item_id: itemId } }),

  verifyAgreementOtp: (phone, otp) =>
    request('/agreement/verify-otp', { method: 'POST', body: { phone, otp } }),

  // GPS Location Tracking
  getBookingGps: (bid) =>
    request(`/booking/${encodeURIComponent(bid)}/gps`),

  // Admin Portal endpoints
  adminLogin: (username, password) =>
    request('/admin/login', { method: 'POST', body: { username, password } }),

  getAdminStats: () =>
    request('/admin/stats'),

  getAdminBookings: (status = 'all') =>
    request(`/admin/bookings?status=${encodeURIComponent(status)}`),

  updateAdminBookingStatus: (bid, status) =>
    request(`/admin/booking/${encodeURIComponent(bid)}/status`, { method: 'POST', body: { status } }),

  addAdminEquipment: (data) =>
    request('/admin/equipment', { method: 'POST', body: data }),

  deleteAdminEquipment: (eid) =>
    request(`/admin/equipment/${encodeURIComponent(eid)}`, { method: 'DELETE' }),

  updateAdminEquipment: (eid, data) =>
    request(`/admin/equipment/${encodeURIComponent(eid)}`, { method: 'PATCH', body: data })
};

export function formatINR(val) {
  if (val === null || val === undefined) return '';
  return `₹${Number(val).toLocaleString('en-IN')}`;
}
