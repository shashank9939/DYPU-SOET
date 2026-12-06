export const API_BASE = 'https://demo-vsnp.onrender.com';

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error('Could not reach the QuadPulse API. Check the connection and try again.');
  }
  const contentType = response.headers.get('content-type') || '';
  const body = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => '');
  if (!response.ok) {
    const detail = typeof body === 'object' && body ? body.error || body.message : body;
    throw new Error(detail || `Request failed (${response.status}).`);
  }
  return body;
}

const query = (params) => new URLSearchParams(params).toString();
const unwrapList = (value, keys) => {
  if (Array.isArray(value)) return value;
  for (const key of keys) if (Array.isArray(value?.[key])) return value[key];
  return [];
};

export const api = {
  getEvents: async () => unwrapList(await request('/api/events'), ['events', 'data', 'results']),
  getEvent: async (id) => {
    const result = await request(`/api/events/${encodeURIComponent(id)}`);
    return result?.event || result?.data || result;
  },
  getMyRegistrations: async (userId) => unwrapList(
    await request(`/api/me/registrations?${query({ user_id: userId })}`),
    ['registrations', 'data', 'results'],
  ),
  register: (eventId, userId) => request('/api/registrations', {
    method: 'POST',
    body: JSON.stringify({ event_id: eventId, user_id: userId }),
  }),
  createEvent: async (event) => {
    const result = await request('/api/events', { method: 'POST', body: JSON.stringify(event) });
    return result?.event || result?.data || result;
  },
  getEventRegistrations: async (eventId, organizerId) => unwrapList(
    await request(`/api/events/${encodeURIComponent(eventId)}/registrations?${query({ organizer_id: organizerId })}`),
    ['registrations', 'attendees', 'data', 'results'],
  ),
};

export function idOf(event) { return event?.id ?? event?.event_id ?? event?.uuid ?? ''; }
export function titleOf(event) { return event?.title ?? event?.name ?? 'Untitled event'; }
export function capacityOf(event) { return Number(event?.capacity ?? event?.seat_capacity ?? 0); }
export function filledOf(event) {
  return Number(event?.registered_count ?? event?.registration_count ?? event?.seats_filled ?? event?.attendee_count ?? 0);
}
export function statusOf(event) { return event?.status ?? 'open'; }
