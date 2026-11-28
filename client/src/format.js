// All times are UTC to match the API's opening hours.

export function formatTime(iso) {
  const d = new Date(iso);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function toDateInput(date) {
  return date.toISOString().slice(0, 10);
}

// The next Monday-to-Friday date after `from`, as YYYY-MM-DD.
export function nextWeekday(from = new Date()) {
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate() + 1));
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d.setUTCDate(d.getUTCDate() + 1);
  return toDateInput(d);
}

// Turn an ApiError's details array into { field: message } for form display.
export function fieldErrors(error) {
  const out = {};
  for (const d of error?.details || []) {
    for (const field of String(d.field).split(', ')) if (!out[field]) out[field] = d.message;
  }
  return out;
}

export function formatPrice(usd) {
  return usd === 0 ? 'Free' : `$${usd}`;
}
