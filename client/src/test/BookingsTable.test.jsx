import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import BookingsTable from '../components/BookingsTable.jsx';
import { mockFetch, SERVICES } from './mockFetch.js';

const booking = (over = {}) => ({
  id: 'b1',
  serviceId: 'website-review',
  customerName: 'Grace Hopper',
  customerEmail: 'grace@example.com',
  start: '2030-01-07T10:00:00.000Z',
  end: '2030-01-07T11:00:00.000Z',
  status: 'pending',
  ...over,
});

describe('BookingsTable', () => {
  it('lists bookings with service names and statuses', async () => {
    mockFetch([['GET', /\/api\/bookings/, [200, { data: [booking()], total: 1, limit: 10, offset: 0 }]]]);
    render(<BookingsTable services={SERVICES} apiKey="" refreshKey={0} />);
    const row = (await screen.findByText('Grace Hopper')).closest('tr');
    expect(within(row).getByText('Website review')).toBeInTheDocument();
    expect(within(row).getByText('pending')).toBeInTheDocument();
    expect(within(row).getByText('10:00 to 11:00')).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 1 · 1 total')).toBeInTheDocument();
  });

  it('confirms a booking with PATCH and reloads', async () => {
    let status = 'pending';
    const fetch = mockFetch([
      ['GET', /\/api\/bookings/, () => [200, { data: [booking({ status })], total: 1, limit: 10, offset: 0 }]],
      ['PATCH', /\/api\/bookings\/b1$/, (url, opts) => { status = JSON.parse(opts.body).status; return [200, { data: booking({ status }) }]; }],
    ]);
    render(<BookingsTable services={SERVICES} apiKey="secret" refreshKey={0} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Confirm' }));

    expect(await screen.findByText('confirmed')).toBeInTheDocument();
    const patch = fetch.mock.calls.find(([, o]) => o?.method === 'PATCH');
    expect(patch[1].headers['X-API-Key']).toBe('secret');
    expect(screen.queryByRole('button', { name: 'Confirm' })).not.toBeInTheDocument();
  });

  it('sends filters as query parameters', async () => {
    const fetch = mockFetch([['GET', /\/api\/bookings/, [200, { data: [], total: 0, limit: 10, offset: 0 }]]]);
    render(<BookingsTable services={SERVICES} apiKey="" refreshKey={0} />);
    await screen.findByText('No bookings match these filters.');
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'cancelled' } });
    await waitFor(() => expect(fetch.mock.calls.at(-1)[0]).toContain('status=cancelled'));
  });

  it('shows a clear message when a change is unauthorised', async () => {
    mockFetch([
      ['GET', /\/api\/bookings/, [200, { data: [booking()], total: 1, limit: 10, offset: 0 }]],
      ['PATCH', /\/api\/bookings\/b1$/, [401, { error: { code: 'UNAUTHORIZED', message: 'Key required' } }]],
    ]);
    render(<BookingsTable services={SERVICES} apiKey="" refreshKey={0} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Changes need a valid API key');
  });
});
