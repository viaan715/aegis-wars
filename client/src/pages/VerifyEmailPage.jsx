import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import AuthLayout from '../components/AuthLayout.jsx';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const { user, refreshUser } = useAuth();
  const [status, setStatus] = useState('Checking your link…');
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      setStatus('No verification token found in this link.');
      return;
    }
    api
      .verifyEmail(token)
      .then(() => {
        setOk(true);
        setStatus('Your email is confirmed.');
        if (user) refreshUser();
      })
      .catch((err) => setStatus(err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  return (
    <AuthLayout title="Confirm your email">
      <p role="status" className={ok ? 'font-semibold text-brand-800' : ''}>
        {status}
      </p>
      <Link to={user ? '/plan' : '/login'} className="btn-primary mt-6">
        {user ? 'Go to your meal plan' : 'Log in'}
      </Link>
    </AuthLayout>
  );
}
