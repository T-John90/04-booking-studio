import { vi } from 'vitest';

// handlers: [method, urlRegex, [status, body] | (url, options) => [status, body]]
export function mockFetch(handlers) {
  const fn = vi.fn(async (url, options = {}) => {
    const method = options.method || 'GET';
    for (const [m, pattern, reply] of handlers) {
      if (m === method && pattern.test(url)) {
        const [status, body] = typeof reply === 'function' ? reply(url, options) : reply;
        return new Response(status === 204 ? null : JSON.stringify(body), {
          status,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }
    throw new Error(`Unhandled request: ${method} ${url}`);
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

export const SERVICES = [
  { id: 'discovery-call', name: 'Discovery call', durationMinutes: 30, priceUsd: 0 },
  { id: 'website-review', name: 'Website review', durationMinutes: 60, priceUsd: 120 },
];
