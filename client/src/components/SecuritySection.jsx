import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import PasswordField from './PasswordField.jsx';

/** Changing the password, and logging out a lost phone. */
export default function SecuritySection() {
  const { user, changePassword, signOutOthers } = useAuth();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  async function attempt(action, message) {
    setError('');
    setStatus('');
    setBusy(true);
    try {
      await action();
      setStatus(message);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  function handleSubmit(e) {
    e.preventDefault();
    attempt(async () => {
      await changePassword(current, next);
      setCurrent('');
      setNext('');
      setOpen(false);
    }, 'Your password is changed, and every other device is logged out.');
  }

  function handleSignOut() {
    if (!window.confirm('Log out every other phone and computer? You stay logged in here.')) return;
    attempt(signOutOthers, 'Every other device is logged out.');
  }

  return (
    <section data-tone="5" className="panel space-y-4 p-5 sm:p-7">
      <div>
        <h2 className="text-xl font-bold">Password and lost devices</h2>
        <p className="mt-1 text-muted">
          If a phone is lost, log it out from here. If someone may know your password, change it, which also logs out every other device.
        </p>
      </div>

      {open && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="email" hidden readOnly autoComplete="username" value={user.email} /> {/* so the browser saves it with the right account */}
          <div>
            <label htmlFor="current-password" className="label">Current password</label>
            <PasswordField
              id="current-password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              className="max-w-sm"
            />
          </div>
          <div>
            <label htmlFor="new-password" className="label">New password, at least 8 characters</label>
            <PasswordField
              id="new-password"
              autoComplete="new-password"
              minLength={8}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              className="max-w-sm"
            />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" disabled={busy} className="btn-secondary">
              Save new password
            </button>
            <button type="button" onClick={() => setOpen(false)} className="link min-h-[44px]">
              Cancel
            </button>
          </div>
        </form>
      )}

      {error && <p role="alert" className="error">{error}</p>}
      <p role="status" className={status ? 'font-semibold text-link' : 'sr-only'}>
        {status}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        {!open && user.authProvider === 'password' && (
          <button
            type="button"
            onClick={() => {
              setStatus('');
              setOpen(true);
            }}
            className="btn-secondary"
          >
            Change password
          </button>
        )}
        <button type="button" disabled={busy} onClick={handleSignOut} className="btn-secondary">
          Log out other devices
        </button>
      </div>
    </section>
  );
}
