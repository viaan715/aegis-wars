import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import TemperProgress from '../components/TemperProgress.jsx';
import { useRandomTextColors } from '../lib/randomTextColors.js';
import './Landing.css';

const FEATURES = [
  {
    label: 'Build',
    title: 'Ready in minutes',
    body: 'Short answer, choice, rating, date and file upload questions. Start from a template or describe the form and let AI draft it.',
  },
  {
    label: 'Collect',
    title: 'A form people finish',
    body: 'One question at a time or all on one page, with a progress bar that fills as respondents get closer to done.',
  },
  {
    label: 'Analyze',
    title: 'Results you can read',
    body: 'Per-question charts, a full response table, and a one-click CSV export for the spreadsheet you already use.',
  },
  {
    label: 'Teach',
    title: 'Auto-graded tests',
    body: 'Teacher accounts can set an answer key and points per question. Scores are calculated the moment a student submits.',
  },
  {
    label: 'Print',
    title: 'Worksheets and answer keys',
    body: 'Turn any form or test into a clean printable sheet, with a separate answer key for the teacher.',
  },
  {
    label: 'Share',
    title: 'One link, no sign-up',
    body: 'Publish and share a link. Respondents do not need an account, and you can unpublish at any time.',
  },
];

export default function Landing() {
  const { token } = useAuth();
  const [heat, setHeat] = useState(0);
  const rootRef = useRandomTextColors();

  useEffect(() => {
    const id = setInterval(() => setHeat((h) => (h >= 100 ? 0 : h + 2)), 60);
    return () => clearInterval(id);
  }, []);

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

      <section className="hero container">
        <div className="hero-copy">
          <p className="eyebrow tag-mono">FORMS, SURVEYS AND TESTS</p>
          <h1 className="display-heading hero-title">
            Raw questions,
            <br />
            forged into forms.
          </h1>
          <p className="hero-sub">
            AskForge turns a rough list of questions into a survey or graded test your audience actually finishes,
            then shows you what they said.
          </p>
          <div className="hero-actions">
            <Link to={token ? '/dashboard' : '/signup'} className="btn btn-primary btn-lg">
              {token ? 'Go to dashboard' : 'Start free'}
            </Link>
            {!token && (
              <Link to="/login" className="btn btn-secondary btn-lg">
                Sign in
              </Link>
            )}
          </div>
          {!token && <p className="hero-note tag-mono">100 free credits. No card required.</p>}
        </div>

        <div className="hero-demo card" aria-hidden="true">
          <div className="spread hero-demo-header">
            <span className="tag-mono">QUESTION 3 OF 6</span>
            <span className="tag-mono">{heat}% TEMPERED</span>
          </div>
          <TemperProgress percent={heat} />
          <p className="hero-demo-question">How likely are you to recommend us to a colleague?</p>
          <div className="hero-demo-scale">
            {Array.from({ length: 11 }, (_, i) => (
              <span key={i} className="hero-demo-scale-item">
                {i}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="container features" aria-label="Features">
        {FEATURES.map((f) => (
          <div key={f.title} className="feature-card card">
            <span className="feature-label tag-mono">{f.label.toUpperCase()}</span>
            <h2>{f.title}</h2>
            <p className="muted">{f.body}</p>
          </div>
        ))}
      </section>

      <footer className="landing-footer container">
        <span className="landing-brand landing-brand-sm">AskForge</span>
        <span className="muted">Forms, surveys and tests for teams and classrooms.</span>
      </footer>
    </div>
  );
}
