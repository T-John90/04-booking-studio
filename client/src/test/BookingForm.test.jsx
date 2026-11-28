import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import BookingForm from '../components/BookingForm.jsx';
import { mockFetch, SERVICES } from './mockFetch.js';

const TODAY = new Date('2030-01-04T12:00:00Z'); // Friday, so the form defaults to Monday 2030-01-07
const SLOTS = ['2030-01-07T09:00:00.000Z', '2030-01-07T10:00:00.000Z'];

const availability = ['GET', /\/api\/availability/, [200, { slots: SLOTS }]];

function fillDetails() {
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ada Lovelace' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ada@example.com' } });
}

describe('BookingForm', () => {
  it('loads slots for the default service and next weekday', async () => {
    const fetch = mockFetch([availability]);
    render(<BookingForm services={SERVICES} apiKey="" today={TODAY} />);
    expect(await screen.findByRole('button', { name: '09:00' })).toBeInTheDocument();
    expect(fetch.mock.calls[0][0]).toContain('date=2030-01-07&serviceId=discovery-call');
  });

  it('books a slot and sends the API key', async () => {
    const onBooked = vi.fn();
    const fetch = mockFetch([
      availability,
      ['POST', /\/api\/bookings$/, (url, opts) => {
        const body = JSON.parse(opts.body);
        return [201, { data: { id: 'abcdef12-0000', ...body, end: '2030-01-07T09:30:00.000Z', status: 'pending' } }];
      }],
    ]);
    render(<BookingForm services={SERVICES} apiKey="secret" today={TODAY} onBooked={onBooked} />);

    fireEvent.click(await screen.findByRole('button', { name: '09:00' }));
    fillDetails();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));

    expect(await screen.findByText(/Booked: Discovery call/)).toHaveTextContent('Reference abcdef12');
    const post = fetch.mock.calls.find(([, o]) => o?.method === 'POST');
    expect(post[1].headers['X-API-Key']).toBe('secret');
    expect(JSON.parse(post[1].body)).toMatchObject({ serviceId: 'discovery-call', start: SLOTS[0], customerName: 'Ada Lovelace' });
    expect(onBooked).toHaveBeenCalledOnce();
  });

  it('validates locally before calling the API', async () => {
    const fetch = mockFetch([availability]);
    render(<BookingForm services={SERVICES} apiKey="" today={TODAY} />);
    await screen.findByRole('button', { name: '09:00' });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));

    expect(screen.getByText('Choose a time')).toBeInTheDocument();
    expect(screen.getByText('Enter your name')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email')).toBeInTheDocument();
    expect(fetch.mock.calls.some(([, o]) => o?.method === 'POST')).toBe(false);
  });

  it('recovers when the slot was taken by someone else', async () => {
    const fetch = mockFetch([
      availability,
      ['POST', /\/api\/bookings$/, [409, { error: { code: 'SLOT_TAKEN', message: 'Overlap', details: [{ field: 'start', message: 'Overlaps booking x' }] } }]],
    ]);
    render(<BookingForm services={SERVICES} apiKey="" today={TODAY} />);
    fireEvent.click(await screen.findByRole('button', { name: '10:00' }));
    fillDetails();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));

    expect(await screen.findByText(/Someone just took that time/)).toBeInTheDocument();
    await waitFor(() => {
      expect(fetch.mock.calls.filter(([u]) => u.includes('/api/availability')).length).toBe(2);
    });
  });

  it('explains a missing API key', async () => {
    mockFetch([
      availability,
      ['POST', /\/api\/bookings$/, [401, { error: { code: 'UNAUTHORIZED', message: 'Key required' } }]],
    ]);
    render(<BookingForm services={SERVICES} apiKey="" today={TODAY} />);
    fireEvent.click(await screen.findByRole('button', { name: '09:00' }));
    fillDetails();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));
    expect(await screen.findByText(/needs an API key/)).toBeInTheDocument();
  });
});
