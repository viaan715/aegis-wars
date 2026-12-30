import { useState } from 'react';
import { saveGeminiKey } from '../utils/gemini.js';

/** Gemini needs a key from Google. Each person uses their own, on their own device. */
export default function ConnectGemini({ onDone }) {
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await saveGeminiKey(key.trim());
      onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="page-title">Connect Gemini</h1>
        <p className="mt-1 text-muted">
          Gemini is Google’s AI. It can update your kitchen from a photo or a message, and plan a week from photos of your own menus. You only set it up once.
        </p>
      </div>
      <form onSubmit={handleSubmit} data-tone="3" className="panel space-y-4 p-5 sm:p-7">
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="link">
              Open Google AI Studio
            </a>{' '}
            and log in with your Google account. You need to be 18 or older.
          </li>
          <li>Tap “Create API key”, if there isn’t a key yet. It’s free and needs no card.</li>
          <li>Copy the key, come back here and paste it.</li>
        </ol>
        <label className="label block">
          Your key
          <input
            required
            value={key}
            onChange={(e) => setKey(e.target.value)}
            pattern="\s*[!-~]+\s*"
            title="The key is one long word, without spaces"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="field mt-1 w-full font-normal"
          />
        </label>
        {error && <p role="alert" className="error">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? 'Checking…' : 'Connect Gemini'}
        </button>
        <p className="text-sm text-muted">
          The key is like a password, so don’t share it. It stays on this device until you log out, and isn’t sent to NutriMetric.
        </p>
      </form>
    </div>
  );
}
