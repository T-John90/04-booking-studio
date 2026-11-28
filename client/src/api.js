// Thin client for the Booking API. Every failure becomes an ApiError with the
// server's error code and per-field details, so components can show them.
const BASE = import.meta.env.VITE_API_URL || '';

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error?.message || `Request failed with status ${status}`);
    this.status = status;
    this.code = body?.error?.code || 'NETWORK_ERROR';
    this.details = body?.error?.details || [];
  }
}

async function request(path, { method = 'GET', body, apiKey, signal } = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      signal,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(apiKey ? { 'X-API-Key': apiKey } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(0, { error: { code: 'NETWORK_ERROR', message: 'Cannot reach the server. Is it running?' } });
  }
  if (res.status === 204) return null;
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, json);
  return json;
}

const qs = (params) => {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null));
  const s = new URLSearchParams(clean).toString();
  return s ? `?${s}` : '';
};

export const api = {
  services: () => request('/api/services').then((r) => r.data),
  availability: (date, serviceId, signal) => request(`/api/availability${qs({ date, serviceId })}`, { signal }).then((r) => r.slots),
  listBookings: (params = {}) => request(`/api/bookings${qs(params)}`),
  createBooking: (body, apiKey) => request('/api/bookings', { method: 'POST', body, apiKey }).then((r) => r.data),
  updateBooking: (id, body, apiKey) => request(`/api/bookings/${id}`, { method: 'PATCH', body, apiKey }).then((r) => r.data),
  deleteBooking: (id, apiKey) => request(`/api/bookings/${id}`, { method: 'DELETE', apiKey }),
};
