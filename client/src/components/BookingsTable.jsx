import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatDate, formatTime } from '../format.js';

const PAGE = 10;

export default function BookingsTable({ services, apiKey, refreshKey }) {
  const [filters, setFilters] = useState({ date: '', status: '' });
  const [offset, setOffset] = useState(0);
  const [result, setResult] = useState({ data: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setResult(await api.listBookings({ ...filters, limit: PAGE, offset }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters, offset]);

  useEffect(() => { load(); }, [load, refreshKey]);

  const setFilter = (field) => (e) => { setOffset(0); setFilters((f) => ({ ...f, [field]: e.target.value })); };
  const serviceName = (id) => services.find((s) => s.id === id)?.name || id;

  async function act(booking, action) {
    if (action === 'delete' && !window.confirm(`Delete the booking for ${booking.customerName}? This cannot be undone.`)) return;
    setBusyId(booking.id);
    setError('');
    try {
      if (action === 'delete') await api.deleteBooking(booking.id, apiKey);
      else await api.updateBooking(booking.id, { status: action }, apiKey);
      await load();
    } catch (err) {
      setError(err.code === 'UNAUTHORIZED' ? 'Changes need a valid API key. Enter it above and save.' : err.message);
    } finally {
      setBusyId(null);
    }
  }

  const pages = Math.max(1, Math.ceil(result.total / PAGE));
  const page = Math.floor(offset / PAGE) + 1;

  return (
    <section className="card">
      <div className="table-head">
        <h2>Bookings</h2>
        <div className="filters">
          <label>Date <input type="date" value={filters.date} onChange={setFilter('date')} /></label>
          <label>Status
            <select value={filters.status} onChange={setFilter('status')}>
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>
          <button type="button" className="ghost" onClick={load}>Refresh</button>
        </div>
      </div>

      {error && <p className="alert error" role="alert">{error}</p>}

      {loading && !result.data.length ? (
        <p className="muted">Loading...</p>
      ) : !result.data.length ? (
        <p className="muted">No bookings match these filters.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>When (UTC)</th><th>Service</th><th>Customer</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {result.data.map((b) => (
                <tr key={b.id} className={b.status === 'cancelled' ? 'is-cancelled' : ''}>
                  <td>{formatDate(b.start)}<br /><small>{formatTime(b.start)} to {formatTime(b.end)}</small></td>
                  <td>{serviceName(b.serviceId)}</td>
                  <td>{b.customerName}<br /><small>{b.customerEmail}</small></td>
                  <td><span className={`badge ${b.status}`}>{b.status}</span></td>
                  <td className="actions">
                    {b.status === 'pending' && <button disabled={busyId === b.id} onClick={() => act(b, 'confirmed')}>Confirm</button>}
                    {b.status !== 'cancelled' && <button className="ghost" disabled={busyId === b.id} onClick={() => act(b, 'cancelled')}>Cancel</button>}
                    <button className="danger" disabled={busyId === b.id} onClick={() => act(b, 'delete')}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="pager">
        <button className="ghost" disabled={offset === 0} onClick={() => setOffset(offset - PAGE)}>Previous</button>
        <span>Page {page} of {pages} · {result.total} total</span>
        <button className="ghost" disabled={offset + PAGE >= result.total} onClick={() => setOffset(offset + PAGE)}>Next</button>
      </div>
    </section>
  );
}
