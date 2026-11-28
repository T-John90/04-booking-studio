import { useState } from 'react';

export default function ApiKeyBar({ value, onChange }) {
  const [draft, setDraft] = useState(value);
  const [show, setShow] = useState(false);

  return (
    <form
      className="key-bar"
      onSubmit={(e) => { e.preventDefault(); onChange(draft.trim()); }}
    >
      <label htmlFor="api-key">API key</label>
      <input
        id="api-key"
        type={show ? 'text' : 'password'}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Needed if the server sets API_KEY"
        autoComplete="off"
      />
      <button type="button" className="ghost" onClick={() => setShow((s) => !s)}>{show ? 'Hide' : 'Show'}</button>
      <button type="submit">Save</button>
      <span className="key-state" aria-live="polite">{value ? 'Key saved for this tab' : 'No key set'}</span>
    </form>
  );
}
