import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, forgetSavedAnswers } from '../api/client.js';
import AuthLayout from '../components/AuthLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function JoinPage() {
  const { code } = useParams();
  const { user, loading, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [ownerName, setOwnerName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getInvite(code)
      .then((data) => setOwnerName(data.ownerName))
      .catch((err) => setError(err.message));
  }, [code]);

  async function handleJoin() {
    setError('');
    try {
      await api.joinKitchen(code);
      await forgetSavedAnswers();
      await refreshUser();
      navigate('/plan');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AuthLayout title={ownerName ? `Join ${ownerName}'s kitchen` : 'Join a kitchen'}>
      {error && <p role="alert" className="error">{error}</p>}
      {!ownerName && !error && <p className="text-muted">Checking your invite…</p>}
      {ownerName && (
        <>
          <p>You&apos;ll share one meal plan, fridge, grocery list and set of receipts.</p>
          {!loading &&
            (user ? (
              <>
                <p className="mt-3">Anything in your own kitchen stays saved, and comes back if you leave this one.</p>
                <button type="button" onClick={handleJoin} className="btn-primary mt-6 w-full">
                  Join as {user.name}
                </button>
              </>
            ) : (
              <div className="mt-6 space-y-3">
                <Link to={`/signup?join=${code}`} className="btn-primary w-full">
                  Create an account
                </Link>
                <Link to={`/login?join=${code}`} className="btn-secondary w-full">
                  I already have one
                </Link>
              </div>
            ))}
        </>
      )}
      {error && (
        <Link to="/plan" className="btn-secondary mt-6">
          Go to NutriMetric
        </Link>
      )}
    </AuthLayout>
  );
}
