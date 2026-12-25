import { useEffect, useState } from 'react';
import { isReminding, startReminding, stopReminding } from '../utils/reminders.js';

/** Switches the reminder on this device on or off. Nothing shows where the browser can't do it. */
export default function RemindMe({ remindAt }) {
  const [on, setOn] = useState();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    isReminding(remindAt).then(setOn, console.error);
  }, []);

  if (on === undefined) return null;

  async function handleChange() {
    setError('');
    setBusy(true);
    try {
      await (on ? stopReminding() : startReminding(remindAt));
      setOn(!on);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <div className="mt-3">
      <label className="flex min-h-[44px] items-center gap-3">
        <input type="checkbox" checked={on} disabled={busy} onChange={handleChange} className="h-5 w-5 flex-none accent-link" />
        Remind me on this device, at 8 AM on shopping day
      </label>
      {error && <p role="alert" className="error mt-2">{error}</p>}
    </div>
  );
}
