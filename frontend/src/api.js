// Thin fetch wrapper for the FreightTrack REST API
const BASE = '/api';
const TOKEN_KEY = 'ft_token';

export const auth = {
  token: () => localStorage.getItem(TOKEN_KEY),
  setToken: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

async function req(method, path, body, isAuth = true) {
  const headers = { 'Content-Type': 'application/json' };
  if (isAuth && auth.token()) headers.Authorization = `Bearer ${auth.token()}`;
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  login: (email, password) => req('POST', '/auth/login', { email, password }, false),
  signup: (name, email, password) => req('POST', '/auth/signup', { name, email, password }, false),
  me: () => req('GET', '/auth/me'),
  dashboard: () => req('GET', '/dashboard'),
  shipments: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v) q.set(k, v); });
    const s = q.toString();
    return req('GET', '/shipments' + (s ? `?${s}` : ''));
  },
  shipment: (id) => req('GET', `/shipments/${id}`),
  createShipment: (body) => req('POST', '/shipments', body),
  updateShipment: (id, body) => req('PUT', `/shipments/${id}`, body),
  deleteShipment: (id) => req('DELETE', `/shipments/${id}`),
  addTracking: (id, body) => req('POST', `/tracking/${id}`, body),
};

export function fmtDate(d) {
  if (!d) return '—';
  const dt = new Date(d + (d.length === 10 ? 'T00:00:00' : ''));
  if (isNaN(dt)) return d;
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export const STATUS_COLORS = {
  booked: '#f59e0b',
  in_transit: '#3b82f6',
  out_for_delivery: '#8b5cf6',
  delivered: '#10b981',
  delayed: '#ef4444',
};

export const STATUS_LABELS = {
  booked: 'Booked',
  in_transit: 'In Transit',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  delayed: 'Delayed',
};