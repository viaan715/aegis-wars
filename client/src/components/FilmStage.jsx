import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { COLOR_SCOPE_ATTR } from '../lib/randomTextColors.js';
import { clamp, createRemap, drawCover, loadFrames, nearest, range, sizeCanvas, win } from '../lib/film.js';

// The whole landing page as one film: a full-screen frame sequence stays pinned and scroll plays
// it forward and back. Sections arrive as overlays on the film's pause points. The opening keeps
// the ash idea: a haze over the first frames that clears as you start to scroll.
// Phones and prefers-reduced-motion get a static layout: poster behind a normal stacked page.

const STATIC_QUERY = '(max-width: 860px), (prefers-reduced-motion: reduce)';

// [scroll progress, film progress]. A flat pair holds the film on one frame while copy is up.
const BEATS = [
  [0, 0], [0.08, 0.01], [0.2, 0.18], [0.38, 0.22], [0.44, 0.4],
  [0.68, 0.62], [0.74, 0.7], [0.88, 0.74], [0.93, 0.9], [1, 1],
];
// Overlay windows: fade in over [a,b], hold, fade out over [c,d].
const W = {
  hero: [0, 0, 0.07, 0.14],
  features: [0.19, 0.24, 0.37, 0.42],
  how: [0.44, 0.48, 0.69, 0.73],
  templates: [0.75, 0.8, 0.87, 0.91],
  cta: [0.93, 0.97, 1.1, 1.2],
};
// The three "strikes" share the How-it-works hold.
const STEP_WINDOWS = [[0.44, 0.48, 0.535, 0.55], [0.55, 0.56, 0.615, 0.63], [0.63, 0.64, 0.69, 0.73]];

const STEPS = [
  { title: 'The frame', body: 'Strike one sets the shape: loose lines become a structured form.' },
  { title: 'The questions', body: 'Strike two forges each question into a type people can answer: choice, rating, text.' },
  { title: 'Tempered', body: 'Strike three seals the survey. One question at a time, and the bar heats as they near done.' },
];

const FLECKS = [
  { speed: 70, drift: -40, count: 16 },
  { speed: 130, drift: 60, count: 14 },
  { speed: 210, drift: -90, count: 10 },
];
const fleck = (layer, i) => {
  const a = Math.sin((layer * 97 + i * 31) * 12.9898) * 43758.5453;
  const b = Math.sin((layer * 57 + i * 17) * 78.233) * 12345.6789;
  return { x: (a - Math.floor(a)) * 100, y: (b - Math.floor(b)) * 100, s: 2 + ((i * 7 + layer) % 5) };
};

export default function FilmStage({ film, token, features, templates }) {
  const stageRef = useRef(null);
  const [isStatic, setStatic] = useState(() => matchMedia(STATIC_QUERY).matches);
  const signup = token ? '/dashboard' : '/signup';

  useEffect(() => {
    const mq = matchMedia(STATIC_QUERY);
    const on = () => setStatic(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    if (isStatic) return;
    const stage = stageRef.current;
    const q = (n) => stage.querySelector(`[data-k="${n}"]`);
    const pin = q('pin');
    const canvas = q('canvas');
    const ctx = canvas.getContext('2d');
    const pinTop = parseFloat(getComputedStyle(pin).top) || 0;
    const ash = q('ash');
    const flecks = [...stage.querySelectorAll('[data-k="fleck"]')];
    const rail = q('rail');
    const scrim = q('scrim');
    const layers = Object.fromEntries(['hero', 'features', 'how', 'templates', 'cta'].map((n) => [n, q(n)]));
    const steps = [...stage.querySelectorAll('[data-k="step"]')];
    const remap = createRemap(BEATS);
    const count = film.frames;
    const frames = new Array(count || 0);

    let last = -1;
    let lastIndex = 0;
    let raf = 0;

    const show = (el, o, lift = 24) => {
      el.style.opacity = String(o);
      el.style.visibility = o < 0.02 ? 'hidden' : 'visible';
      el.inert = o < 0.02;
      el.style.transform = `translateY(${(1 - o) * lift}px)`;
    };

    function paint(i) {
      const img = count ? nearest(frames, i) : null;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (img) drawCover(ctx, img, canvas.width, canvas.height);
    }

    function render(p) {
      const idx = count ? Math.min(count - 1, Math.round(remap(p) * (count - 1))) : 0;
      if (idx !== lastIndex) {
        lastIndex = idx;
        paint(idx);
      }

      // Ash haze over the opening: partial at rest so the headline is readable at once,
      // it clears outward from the forge as soon as scrolling starts.
      const clear = range(p, 0, 0.14);
      const r = clear * 165 - 30;
      const mask = `radial-gradient(circle at 50% 80%, transparent ${r}%, #000 ${r + 28}%)`;
      ash.style.maskImage = mask;
      ash.style.webkitMaskImage = mask;
      ash.style.opacity = String(0.55 * (1 - range(p, 0.1, 0.2)));
      flecks.forEach((l, i) => {
        l.style.transform = `translate3d(${FLECKS[i].drift * clear}px, ${-FLECKS[i].speed * clear}px, 0)`;
        l.style.opacity = String(1 - range(p, 0.08 + i * 0.03, 0.2 + i * 0.03));
      });

      let strongest = 0;
      for (const name of Object.keys(layers)) {
        const o = win(p, W[name]);
        strongest = Math.max(strongest, o);
        show(layers[name], o);
      }
      steps.forEach((el, i) => show(el, win(p, STEP_WINDOWS[i]), 14));
      scrim.style.opacity = String(0.35 + 0.65 * strongest);
      rail.style.transform = `scaleX(${p})`;
    }

    const resize = () => {
      sizeCanvas(canvas);
      paint(lastIndex);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Nothing is requested until a frame count is configured.
    const cancel = count
      ? loadFrames(film.dir, count, (i, img) => {
          frames[i] = img;
          if (nearest(frames, lastIndex) === img) paint(lastIndex);
        })
      : () => {};

    function loop() {
      const rect = stage.getBoundingClientRect();
      const p = clamp((pinTop - rect.top) / Math.max(1, rect.height - pin.offsetHeight));
      if (Math.abs(p - last) > 0.0003) {
        last = p;
        render(p);
      }
      raf = requestAnimationFrame(loop);
    }
    render(0);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      cancel();
      ro.disconnect();
    };
  }, [isStatic, film.dir, film.frames]);

  return (
    <section ref={stageRef} className={`film${isStatic ? ' is-static' : ''}`} aria-label="Promptly" {...{ [COLOR_SCOPE_ATTR]: '' }}>
      <div className="film-pin" data-k="pin">
        <img className="film-poster" src={film.poster} alt="" fetchPriority="high" />
        {!isStatic && <canvas className="film-canvas" data-k="canvas" aria-hidden="true" />}
        <div className="film-scrim" data-k="scrim" />

        {!isStatic && (
          <div className="ash-sheet film-ash" data-k="ash" aria-hidden="true">
            {FLECKS.map((l, li) => (
              <div key={li} className="ash-layer" data-k="fleck">
                {Array.from({ length: l.count }, (_, i) => {
                  const f = fleck(li, i);
                  return <span key={i} style={{ left: `${f.x}%`, top: `${f.y * 1.4 - 10}%`, width: f.s, height: f.s }} />;
                })}
              </div>
            ))}
          </div>
        )}

        <div className="film-layer film-hero" data-k="hero">
          <p className="eyebrow tag-mono">FORMS, SURVEYS AND TESTS</p>
          <h1 className="display-heading hero-title">
            Raw questions,
            <br />
            forged into forms.
          </h1>
          <p className="hero-sub">
            Promptly turns a rough list of questions into a survey or graded test your audience actually finishes, then
            shows you what they said.
          </p>
          <div className="hero-actions">
            <Link to={signup} className="btn btn-primary btn-lg">
              {token ? 'Go to dashboard' : 'Start free'}
            </Link>
            {!token && (
              <Link to="/login" className="btn btn-secondary btn-lg">
                Sign in
              </Link>
            )}
          </div>
          {!token && <p className="hero-note tag-mono">100 free credits. No card required.</p>}
          <p className="forge-hint tag-mono" aria-hidden="true">SCROLL TO STRIKE ↓</p>
        </div>

        <div className="film-layer film-features" data-k="features">
          <div className="film-cards">
            {features.map((f) => (
              <div key={f.title} className="feature-card card">
                <span className="feature-label tag-mono">{f.label.toUpperCase()}</span>
                <h2>{f.title}</h2>
                <p className="muted">{f.body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="film-layer film-how" data-k="how">
          <div className="how-steps">
            {STEPS.map((s, i) => (
              <div key={s.title} className="how-step" data-k="step">
                <p className="tag-mono forge-step-count">STRIKE {i + 1} / 3</p>
                <h2 className="display-heading forge-step-title">{s.title}</h2>
                <p className="forge-step-body">{s.body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="film-layer film-templates" data-k="templates">
          <h2 className="display-heading templates-title">Start from a template</h2>
          <div className="film-cards four">
            {templates.map((t) => (
              <Link key={t.id} to={signup} className="template-card card">
                <span className="tag-mono template-cat">{t.category.toUpperCase()}</span>
                <h3>{t.name}</h3>
                <p className="muted">{t.blurb}</p>
              </Link>
            ))}
          </div>
        </div>

        <div className="film-layer film-cta" data-k="cta">
          <div className="landing-cta">
            <Link to={signup} className="btn btn-primary btn-lg">
              {token ? 'Go to dashboard' : 'Start free'}
            </Link>
            {!token && (
              <Link to="/login" className="btn btn-secondary btn-lg">
                Sign in
              </Link>
            )}
          </div>
        </div>

        {!isStatic && (
          <div className="forge-rail" aria-hidden="true">
            <span data-k="rail" />
          </div>
        )}
      </div>
    </section>
  );
}
