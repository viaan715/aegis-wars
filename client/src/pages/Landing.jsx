import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import ForgeStage from '../components/ForgeStage.jsx';
import { useRandomTextColors } from '../lib/randomTextColors.js';
import './Landing.css';

const FEATURES = [
  {
    title: 'Build in minutes',
    body: 'Short answer, choice, rating, date, file upload — drop in the question types you need and reorder freely.',
  },
  {
    title: 'A fill experience people finish',
    body: 'One question at a time, with a progress bar that visibly heats up as respondents get closer to done.',
  },
  {
    title: 'Read the results, not just the rows',
    body: 'Per-question charts, response counts, and a one-click CSV export for the spreadsheet you already have.',
  },
];

export default function Landing() {
  const { token } = useAuth();
  const rootRef = useRandomTextColors();

  return (
    <div className="landing" ref={rootRef}>
      <header className="landing-nav">
        <div className="container landing-nav-inner">
          <span className="landing-brand">AskForge</span>
          <nav className="landing-nav-links">
            {token ? (
              <Link to="/dashboard" className="btn btn-primary btn-sm">
                Go to dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">
                  Sign in
                </Link>
                <Link to="/signup" className="btn btn-primary btn-sm">
                  Start free
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <ForgeStage token={token} />

      <section className="container features">
        {FEATURES.map((f) => (
          <div key={f.title} className="feature-card card">
            <h2>{f.title}</h2>
            <p className="muted">{f.body}</p>
          </div>
        ))}
      </section>

      <div className="landing-cta">
        <Link to={token ? '/dashboard' : '/signup'} className="btn btn-primary">
          {token ? 'Go to dashboard' : 'Build your first form — free'}
        </Link>
        <Link to="/login" className="btn btn-secondary">
          Sign in
        </Link>
      </div>

      <footer className="landing-footer container">
        <span className="muted tag-mono">ASKFORGE</span>
        <span className="muted">Built for teams who ask questions for a living.</span>
      </footer>
    </div>
  );
}
