import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { useRandomTextColors } from '../lib/randomTextColors.js';
import FilmStage from '../components/FilmStage.jsx';
import { FORM_TEMPLATES } from '../lib/formTemplates.js';
import './Landing.css';

// ── FILM CONFIG ───────────────────────────────────────────────────────────────
// The page is one scroll-driven film: scrolling plays frames forward and back.
// To use your own footage: cut it into frames (see below), put them in client/public/landing/frames/,
// then set `frames` to the number of files. Until then `frames: 0` shows the poster only and
// requests nothing.
//
//   mkdir -p client/public/landing/frames
//   ffmpeg -i film.mp4 -vf "fps=24,scale=1600:-2" -c:v libwebp -quality 72 -compression_level 6 \
//     client/public/landing/frames/f%04d.webp          # -> f0001.webp, f0002.webp, ...
//   ls client/public/landing/frames | wc -l            # that number is `frames`
//
// Use one continuous shot, 12-20 s at 24 fps (about 290-480 frames), 15-40 KB a frame.
// Phones (<= 860px) and prefers-reduced-motion never load frames: they show the poster only.
const FILM = {
  video: '/landing/film.mp4', // your source video. Not loaded by the page; it is what you cut frames from.
  frames: 0, // number of frames you cut. 0 = no footage yet (poster only).
  dir: '/landing/frames/', // frames are f0001.webp ... f{frames}.webp in this folder
  poster: '/landing/poster-film.svg', // placeholder: replace with the first frame of your film
};
// ──────────────────────────────────────────────────────────────────────────────

const TEMPLATE_PICKS = FORM_TEMPLATES.filter((t) => t.category === 'Surveys' || t.category === 'Forms').slice(0, 4);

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
  const rootRef = useRandomTextColors();

  return (
    <div className="landing" ref={rootRef}>
      <header className="landing-nav">
        <div className="container landing-nav-inner">
          <span className="landing-brand">Promptly</span>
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

      <FilmStage film={FILM} token={token} features={FEATURES} templates={TEMPLATE_PICKS} />

      <footer className="landing-footer container">
        <span className="landing-brand landing-brand-sm">Promptly</span>
        <span className="muted">Forms, surveys and tests for teams and classrooms.</span>
      </footer>
    </div>
  );
}
