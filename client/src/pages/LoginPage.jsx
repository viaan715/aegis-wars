import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import GoogleSignInButton from '../components/GoogleSignInButton.jsx';
import AuthLayout from '../components/AuthLayout.jsx';

export default function LoginPage() {
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const invite = params.get('join'); // came from an invite link, so go back to it
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate(invite ? `/join/${invite}` : '/plan');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogle(credential) {
    setError('');
    try {
      await loginWithGoogle(credential);
      navigate(invite ? `/join/${invite}` : '/plan');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AuthLayout title="Log in">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="auth-email" className="label">Email</label>
          <input
            id="auth-email"
            autoComplete="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field mt-1 w-full"
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="auth-password" className="label">Password</label>
            <Link to="/forgot-password" className="link py-1 text-sm">
              Forgot password?
            </Link>
          </div>
          <input
            id="auth-password"
            autoComplete="current-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field mt-1 w-full"
          />
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <div className="mt-4">
        <GoogleSignInButton onCredential={handleGoogle} />
      </div>

      <p className="mt-6">
        Don&apos;t have an account?{' '}
        <Link to={invite ? `/signup?join=${invite}` : '/signup'} className="link">
          Create one
        </Link>
      </p>
    </AuthLayout>
  );
}
