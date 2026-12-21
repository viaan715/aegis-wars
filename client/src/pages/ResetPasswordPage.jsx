import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import AuthLayout from '../components/AuthLayout.jsx';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.resetPassword(token, password);
      setDone(true);
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Choose a new password">

        {!token ? (
          <p className="error" role="alert">This link is missing its reset token.</p>
        ) : done ? (
          <p className="font-semibold text-brand-800">Password updated. Taking you to log in…</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="auth-new-password" className="label">New password</label>
              <input
            id="auth-new-password"
            autoComplete="new-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field mt-1 w-full"
              />
              <p className="mt-1 text-sm text-muted">At least 8 characters.</p>
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? 'Saving…' : 'Update password'}
            </button>
          </form>
        )}

        <p className="mt-6">
          <Link to="/login" className="link">
            Back to log in
          </Link>
        </p>
    </AuthLayout>
  );
}
