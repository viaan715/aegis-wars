import { useState } from 'react';
import { api } from '../api/client.js';

const STORAGE_KEY = 'plately-email';

function remembered() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export default function EmailNow() {
  const [to, setTo] = useState(remembered);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function handleSend(e) {
    e.preventDefault();
    setError('');
    setSent(false);
    setSending(true);
    try {
      await api.emailList(to);
      setSent(true);
      try {
        localStorage.setItem(STORAGE_KEY, to);
      } catch {
        // Only saves typing the address next time.
      }
    } catch (err) {
      setError(err.message);
    }
    setSending(false);
  }

  return (
    <form onSubmit={handleSend} className="mt-5 flex flex-wrap items-end gap-x-5 gap-y-3 border-t border-brand-500 pt-4">
      <label className="label">
        Email the list to
        <input
          type="email"
          required
          autoComplete="email"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="field mt-1 block w-64 max-w-full font-normal"
        />
      </label>
      <button type="submit" disabled={sending} className="btn bg-yolk text-ink hover:bg-white">
        {sending ? 'Sending…' : 'Email it now'}
      </button>
      <p role="status">{sent && `Sent to ${to}.`}</p>
      {error && <p role="alert" className="error w-full">{error}</p>}
    </form>
  );
}
