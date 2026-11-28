import { useEffect, useState } from 'react';
import { api, ApiError } from '../api.js';
import { fieldErrors, formatDate, formatPrice, formatTime, nextWeekday } from '../format.js';

const EMPTY = { customerName: '', customerEmail: '', notes: '' };

export default function BookingForm({ services, apiKey, onBooked, today = new Date() }) {
  const [serviceId, setServiceId] = useState('');
  const [date, setDate] = useState(() => nextWeekday(today));
  const [slots, setSlots] = useState([]);
  const [slotsState, setSlotsState] = useState('idle'); // idle | loading | ready | error
  const [start, setStart] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!serviceId && services.length) setServiceId(services[0].id);
  }, [services, serviceId]);

  useEffect(() => {
    if (!serviceId || !date) return undefined;
    const controller = new AbortController();
    setSlotsState('loading');
    setStart('');
    api.availability(date, serviceId, controller.signal)
      .then((s) => { setSlots(s); setSlotsState('ready'); })
      .catch((err) => { if (err.name !== 'AbortError') { setSlots([]); setSlotsState('error'); } });
    return () => controller.abort();
  }, [serviceId, date, reload]);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const service = services.find((s) => s.id === serviceId);

  async function submit(e) {
    e.preventDefault();
    setMessage(null);
    const local = {};
    if (!start) local.start = 'Choose a time';
    if (form.customerName.trim().length < 2) local.customerName = 'Enter your name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customerEmail.trim())) local.customerEmail = 'Enter a valid email';
    setErrors(local);
    if (Object.keys(local).length) return;

    setSubmitting(true);
    try {
      const booking = await api.createBooking({ serviceId, start, ...form }, apiKey);
      setMessage({ type: 'ok', text: `Booked: ${service.name} on ${formatDate(booking.start)} at ${formatTime(booking.start)} UTC. Reference ${booking.id.slice(0, 8)}.` });
      setForm(EMPTY);
      setReload((r) => r + 1);
      onBooked?.(booking);
    } catch (err) {
      if (!(err instanceof ApiError)) throw err;
      setErrors(fieldErrors(err));
      if (err.code === 'SLOT_TAKEN') {
        setMessage({ type: 'error', text: 'Someone just took that time. Pick another slot.' });
        setReload((r) => r + 1);
      } else if (err.code === 'UNAUTHORIZED') {
        setMessage({ type: 'error', text: 'The server needs an API key. Enter it above and save.' });
      } else {
        setMessage({ type: 'error', text: err.message });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="card booking-form" onSubmit={submit} noValidate>
      <h2>Book a session</h2>

      <fieldset>
        <legend>1. Choose a service</legend>
        <div className="service-list">
          {services.map((s) => (
            <label key={s.id} className={`service ${s.id === serviceId ? 'selected' : ''}`}>
              <input type="radio" name="service" value={s.id} checked={s.id === serviceId} onChange={() => setServiceId(s.id)} />
              <strong>{s.name}</strong>
              <span>{s.durationMinutes} min · {formatPrice(s.priceUsd)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>2. Pick a date and time (UTC)</legend>
        <label htmlFor="date">Date</label>
        <input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <div className="slots" aria-live="polite" aria-busy={slotsState === 'loading'}>
          {slotsState === 'loading' && <p className="muted">Loading times...</p>}
          {slotsState === 'error' && <p className="alert error">Could not load times.</p>}
          {slotsState === 'ready' && !slots.length && <p className="muted">No times left on this day. Try another weekday.</p>}
          {slotsState === 'ready' && slots.map((s) => (
            <button
              type="button"
              key={s}
              className={`slot ${s === start ? 'selected' : ''}`}
              aria-pressed={s === start}
              onClick={() => setStart(s)}
            >
              {formatTime(s)}
            </button>
          ))}
        </div>
        {errors.start && <p className="field-error">{errors.start}</p>}
      </fieldset>

      <fieldset>
        <legend>3. Your details</legend>
        <label htmlFor="name">Name</label>
        <input id="name" value={form.customerName} onChange={update('customerName')} aria-invalid={!!errors.customerName} autoComplete="name" />
        {errors.customerName && <p className="field-error">{errors.customerName}</p>}

        <label htmlFor="email">Email</label>
        <input id="email" type="email" value={form.customerEmail} onChange={update('customerEmail')} aria-invalid={!!errors.customerEmail} autoComplete="email" />
        {errors.customerEmail && <p className="field-error">{errors.customerEmail}</p>}

        <label htmlFor="notes">Notes (optional)</label>
        <textarea id="notes" rows="3" maxLength={500} value={form.notes} onChange={update('notes')} />
      </fieldset>

      <button type="submit" className="primary" disabled={submitting}>{submitting ? 'Booking...' : 'Confirm booking'}</button>
      {message && <p className={`alert ${message.type}`} role="status">{message.text}</p>}
    </form>
  );
}
