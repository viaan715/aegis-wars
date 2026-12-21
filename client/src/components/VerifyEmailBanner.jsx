import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api/client.js';

export default function VerifyEmailBanner() {
  const { user } = useAuth();
  const [status, setStatus] = useState('');
  const [dismissed, setDismissed] = useState(false);

  if (!user?.needsEmailVerification || dismissed) return null;

  async function handleResend() {
    setStatus('Sending…');
    try {
      await api.resendVerification();
      setStatus('Sent. Check your inbox.');
    } catch (err) {
      setStatus(err.message);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 bg-[#FFF1CC] px-4 py-1 text-sm">
      <span>Confirm your email so you can reset your password later.</span>
      <button type="button" onClick={handleResend} className="link min-h-[44px]">
        Send the link again
      </button>
      <span role="status">{status}</span>
      <button type="button" onClick={() => setDismissed(true)} className="h-11 w-11 text-xl" aria-label="Dismiss">
        &times;
      </button>
    </div>
  );
}
