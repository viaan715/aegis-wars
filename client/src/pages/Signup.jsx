import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import PasswordField from '../components/PasswordField.jsx';
import { useRandomTextColors } from '../lib/randomTextColors.js';
import './AuthPages.css';

export default function Signup() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('standard');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const rootRef = useRandomTextColors();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(email, password, name, role);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page" ref={rootRef}>
      <Link to="/" className="auth-brand">
        FormForge
      </Link>
      <form className="card auth-card scroll-fade-in" onSubmit={handleSubmit}>
        <h1>Create your account</h1>
        <p className="muted">Start building forms, surveys, and tests that feel intentional.</p>

        <div className="field">
          <label htmlFor="role">Account type</label>
          <select id="role" className="input" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="standard">Standard (forms and surveys)</option>
            <option value="teacher">Teacher (forms, surveys and tests)</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="name">Name</label>
          <input id="name" className="input" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            className="input"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <PasswordField
            id="password"
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <span className="hint-text">At least 8 characters.</span>
        </div>

        {error && <p className="error-text">{error}</p>}

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
