import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import GoogleSignInButton from '../components/GoogleSignInButton.jsx';
import AuthLayout from '../components/AuthLayout.jsx';

export default function SignupPage() {
  const { signup, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const invite = params.get('join'); // came from an invite link, so go back to it
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await signup({ name, email, password });
      navigate(invite ? `/join/${invite}` : '/profile');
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
      navigate(invite ? `/join/${invite}` : '/profile');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AuthLayout title="Create your account">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="auth-name" className="label">Name</label>
          <input
            id="auth-name"
            autoComplete="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field mt-1 w-full"
          />
        </div>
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
          <label htmlFor="auth-password" className="label">Password</label>
          <input
            id="auth-password"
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
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <div className="mt-4">
        <GoogleSignInButton onCredential={handleGoogle} />
      </div>

      <p className="mt-6">
        Already have an account?{' '}
        <Link to={invite ? `/login?join=${invite}` : '/login'} className="link">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
