import { useEffect, useState } from 'react';
import { api } from './api.js';
import BookingForm from './components/BookingForm.jsx';
import BookingsTable from './components/BookingsTable.jsx';
import ApiKeyBar from './components/ApiKeyBar.jsx';

const KEY_STORAGE = 'booking-studio:api-key';

export default function App() {
  const [tab, setTab] = useState('book');
  const [services, setServices] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [apiKey, setApiKey] = useState(() => sessionStorage.getItem(KEY_STORAGE) || '');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    api.services().then(setServices).catch((err) => setLoadError(err.message));
  }, []);

  const saveKey = (value) => {
    setApiKey(value);
    if (value) sessionStorage.setItem(KEY_STORAGE, value);
    else sessionStorage.removeItem(KEY_STORAGE);
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Booking Studio</h1>
        <nav className="tabs" role="tablist" aria-label="Sections">
          <button role="tab" aria-selected={tab === 'book'} onClick={() => setTab('book')}>Book a session</button>
          <button role="tab" aria-selected={tab === 'manage'} onClick={() => setTab('manage')}>Manage bookings</button>
        </nav>
      </header>

      <ApiKeyBar value={apiKey} onChange={saveKey} />

      {loadError && <p className="alert error" role="alert">{loadError}</p>}

      <main>
        {tab === 'book' ? (
          <BookingForm services={services} apiKey={apiKey} onBooked={() => setRefreshKey((k) => k + 1)} />
        ) : (
          <BookingsTable services={services} apiKey={apiKey} refreshKey={refreshKey} />
        )}
      </main>

      <footer className="app-footer">All times are UTC. Sessions run Monday to Friday, 09:00 to 17:00.</footer>
    </div>
  );
}
