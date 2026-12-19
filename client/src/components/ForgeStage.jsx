import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

// Scroll moment: a hammer strikes an anvil three times and a blank form sketch
// is forged into a finished survey. One rAF loop reads the stage's progress (0-1)
// and writes attributes straight onto the SVG; nothing goes through React state.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (v, a, b) => clamp((v - a) / (b - a));
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeIn = (t) => t * t * t;
const lerp = (a, b, t) => a + (b - a) * t;

// Beats, as windows of stage progress.
// 0.00-0.16  hero copy, then it hands over to the step captions
// 0.21-0.30  hammer winds up and falls: strike 1 lands at 0.30 (the frame)
// 0.41-0.50  strike 2 (the questions)
// 0.61-0.70  strike 3 (the progress bar tempers to 100%, Submit appears)
// 0.80-0.92  the hammer lifts away; the finished survey holds until 1.0
const STRIKES = [0.3, 0.5, 0.7];
const WINDUP = 0.09;
const RECOIL = 0.07;
const RAISED = 36; // degrees the hammer is raised between strikes
const PIVOT = { x: 600, y: 168 };
const CONTACT = { x: 400, y: 216 };
const SCALE_BOXES = 11;

const STEPS = [
  { title: 'A blank sketch', body: 'Rough questions and nowhere to put them yet. Keep scrolling.' },
  { title: 'The frame', body: 'Strike one sets the shape: loose lines become a structured form.' },
  { title: 'The questions', body: 'Strike two forges each question into a type people can answer: choice, rating, text.' },
  { title: 'Tempered', body: 'Strike three seals the survey. One question at a time, and the bar heats as they near done.' },
];

const SPARKS = Array.from({ length: 14 }, (_, i) => ({
  angle: ((-170 + i * (160 / 13) + (i % 2 ? 4 : -4)) * Math.PI) / 180,
  reach: 70 + ((i * 37) % 50),
}));

function setText(el, text) {
  // Edit the existing text node: the colour hook only recolours new nodes.
  if (el.firstChild) el.firstChild.nodeValue = text;
  else el.textContent = text;
}

export default function ForgeStage({ token }) {
  const stageRef = useRef(null);

  useEffect(() => {
    const stage = stageRef.current;
    const q = (name) => stage.querySelector(`[data-f="${name}"]`);
    const pin = q('pin');
    const pinTop = parseFloat(getComputedStyle(pin).top) || 0;
    const el = Object.fromEntries(
      ['hero', 'caption', 'hammer', 'headHeat', 'glow', 'flash', 'sparks', 'card', 'sketch', 'frame', 'ghost', 'partA', 'partB', 'partC', 'bar', 'pct', 'anvilEdge', 'stepN', 'stepTitle', 'stepBody', 'rail'].map((n) => [n, q(n)]),
    );
    const sparkLines = [...stage.querySelectorAll('[data-f="spark"]')];

    let step = -1;
    let last = -1;
    let raf = 0;

    function render(p) {
      // Hammer: for each strike it falls (easeIn) and recoils (easeOut).
      let swing = 0;
      for (const c of STRIKES) {
        const down = easeIn(range(p, c - WINDUP, c));
        const up = easeOut(range(p, c, c + RECOIL));
        swing = Math.max(swing, down * (1 - up));
      }
      const exit = easeOut(range(p, 0.8, 0.92));
      el.hammer.setAttribute('transform', `translate(${PIVOT.x} ${PIVOT.y}) rotate(${RAISED * (1 - swing) + exit * 44})`);
      el.hammer.setAttribute('opacity', String(1 - exit));

      // Tempering heat builds across the three strikes.
      const heat = easeOut(range(p, STRIKES[0], STRIKES[2] + 0.06));
      let flash = 0;
      let sparkK = -1;
      let squash = 0;
      for (const c of STRIKES) {
        if (p < c) squash = Math.max(squash, easeIn(range(p, c - 0.012, c)));
        else {
          flash = Math.max(flash, 1 - range(p, c, c + 0.08));
          if (p < c + 0.07) sparkK = range(p, c, c + 0.07);
          squash = Math.max(squash, 1 - easeOut(range(p, c, c + 0.045)));
        }
      }
      el.glow.setAttribute('opacity', String(clamp(0.18 + 0.5 * heat + 0.3 * flash)));
      el.headHeat.setAttribute('opacity', String(0.25 + 0.6 * heat));
      el.anvilEdge.setAttribute('opacity', String(0.2 + 0.8 * heat));

      const fk = flash > 0 && flash < 1 ? 1 - flash / 1 : 1;
      el.flash.setAttribute('r', String(lerp(14, 130, easeOut(fk))));
      el.flash.setAttribute('opacity', String(flash > 0 && flash < 1 ? 0.5 * flash : 0));

      el.sparks.setAttribute('opacity', sparkK >= 0 ? '1' : '0');
      if (sparkK >= 0) {
        const e = easeOut(sparkK);
        sparkLines.forEach((line, i) => {
          const { angle, reach } = SPARKS[i];
          const r1 = lerp(10, reach, e);
          const r0 = lerp(8, reach * 0.55, e);
          line.setAttribute('x1', String(CONTACT.x + Math.cos(angle) * r0));
          line.setAttribute('y1', String(CONTACT.y + Math.sin(angle) * r0));
          line.setAttribute('x2', String(CONTACT.x + Math.cos(angle) * r1));
          line.setAttribute('y2', String(CONTACT.y + Math.sin(angle) * r1));
          line.setAttribute('opacity', String(1 - sparkK));
        });
      }

      // The workpiece squashes on impact, from its base.
      el.card.setAttribute('transform', `translate(400 556) scale(${1 + 0.025 * squash} ${1 - 0.04 * squash}) translate(-400 -556)`);

      // Each strike forges one more part of the form.
      const [t1, t2, t3] = STRIKES.map((c) => easeOut(range(p, c, c + 0.06)));
      el.sketch.setAttribute('opacity', String(0.9 * (1 - t1)));
      el.frame.setAttribute('opacity', String(t1));
      el.ghost.setAttribute('opacity', String(0.6 * (1 - t2)));
      for (const [part, t] of [[el.partA, t1], [el.partB, t2], [el.partC, t3]]) {
        part.setAttribute('opacity', String(t));
        part.setAttribute('transform', `translate(0 ${(1 - t) * 14})`);
      }
      const fill = easeOut(range(p, STRIKES[2], STRIKES[2] + 0.12));
      el.bar.setAttribute('width', String(336 * fill));
      setText(el.pct, `${Math.round(fill * 100)}% TEMPERED`);

      el.rail.style.transform = `scaleX(${p})`;

      // Copy: hero hands over to the step captions.
      const heroOpacity = 1 - range(p, 0.08, 0.16);
      el.hero.style.opacity = String(heroOpacity);
      el.hero.style.visibility = heroOpacity < 0.02 ? 'hidden' : 'visible';
      el.hero.inert = heroOpacity < 0.02;
      el.caption.style.opacity = String(range(p, 0.14, 0.22));

      const next = STRIKES.filter((c) => p >= c - 0.005).length;
      if (next !== step) {
        step = next;
        setText(el.stepN, String(step));
        setText(el.stepTitle, STEPS[step].title);
        setText(el.stepBody, STEPS[step].body);
      }
    }

    function loop() {
      const rect = stage.getBoundingClientRect();
      const pinHeight = pin.offsetHeight;
      const p = clamp((pinTop - rect.top) / Math.max(1, rect.height - pinHeight));
      const onScreen = rect.bottom > 0 && rect.top < window.innerHeight;
      if (onScreen && Math.abs(p - last) > 0.00005) {
        last = p;
        render(p);
      }
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <section className="forge-stage" ref={stageRef} aria-label="How AskForge works">
      <div className="forge-pin container" data-f="pin">
        <div className="forge-copy">
          <div className="forge-hero" data-f="hero">
            <p className="eyebrow tag-mono">FORM &amp; SURVEY BUILDER</p>
            <h2 className="display-heading hero-title">
              Raw questions,
              <br />
              forged into forms.
            </h2>
            <p className="hero-sub">
              AskForge turns a rough list of questions into a structured survey your audience actually finishes —
              then shows you what they said.
            </p>
            <div className="hero-actions">
              <Link to={token ? '/dashboard' : '/signup'} className="btn btn-primary">
                {token ? 'Go to dashboard' : 'Build your first form — free'}
              </Link>
              <Link to="/login" className="btn btn-secondary">
                Sign in
              </Link>
            </div>
            <p className="forge-hint tag-mono">SCROLL TO STRIKE ↓</p>
          </div>

          <div className="forge-caption" data-f="caption" style={{ opacity: 0 }} aria-live="polite">
            <p className="tag-mono forge-step-count">
              STRIKE <span data-f="stepN">0</span> / 3
            </p>
            <h2 className="display-heading forge-step-title" data-f="stepTitle">
              {STEPS[0].title}
            </h2>
            <p className="forge-step-body" data-f="stepBody">
              {STEPS[0].body}
            </p>
          </div>
        </div>

        <div className="forge-rail" aria-hidden="true">
          <span data-f="rail" />
        </div>

        <div className="forge-scene">
          <svg
            className="forge-svg"
            viewBox="0 -30 800 790"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="A glowing hammer strikes an anvil three times while a blank form sketch is forged into a finished survey."
          >
            <defs>
              <radialGradient id="fg-glow">
                <stop offset="0" stopColor="#e0b866" stopOpacity="0.85" />
                <stop offset="0.5" stopColor="#c99a46" stopOpacity="0.25" />
                <stop offset="1" stopColor="#c99a46" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="fg-temper" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#d9b36c" />
                <stop offset="0.3" stopColor="#c99a46" />
                <stop offset="0.55" stopColor="#a8703e" />
                <stop offset="0.78" stopColor="#7a5570" />
                <stop offset="1" stopColor="#4a6c8c" />
              </linearGradient>
              <linearGradient id="fg-steel" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#3f4552" />
                <stop offset="1" stopColor="#1f2229" />
              </linearGradient>
              <linearGradient id="fg-head" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#505763" />
                <stop offset="1" stopColor="#2a2e36" />
              </linearGradient>
            </defs>

            <ellipse data-f="glow" cx="400" cy="470" rx="400" ry="300" fill="url(#fg-glow)" opacity="0.18" />

            <g aria-hidden="true">
              <path
                d="M110 568 Q150 556 200 556 H620 Q640 556 640 572 V586 Q640 596 620 598 H520 Q500 600 498 622 L504 650 H556 Q568 650 568 664 V700 Q568 710 556 710 H244 Q232 710 232 700 V664 Q232 650 244 650 H296 L302 622 Q300 600 280 598 H200 Q150 590 110 568Z"
                fill="url(#fg-steel)"
                stroke="#3a3f4a"
                strokeWidth="2"
              />
              <path data-f="anvilEdge" d="M200 556 H620" stroke="#e0b866" strokeWidth="3" strokeLinecap="round" opacity="0.2" />

              <g data-f="card">
                <rect data-f="sketch" x="200" y="216" width="400" height="340" rx="22" fill="none" stroke="#c99a46" strokeWidth="2" strokeDasharray="10 8" />
                <rect data-f="frame" x="200" y="216" width="400" height="340" rx="22" fill="#262a32" stroke="#c99a46" strokeWidth="2" opacity="0" />

                <g data-f="ghost" fill="none" stroke="#cfc9bc" strokeWidth="2" strokeDasharray="4 8" strokeLinecap="round">
                  <path d="M232 312 H560" />
                  <path d="M232 346 H500" />
                  <path d="M232 400 H568" />
                  <path d="M232 450 H540" />
                  <path d="M232 496 H400" />
                  <text x="400" y="384" textAnchor="middle" className="f-mono f-dim" fontSize="17" stroke="none" fill="#cfc9bc">
                    BLANK FORM · NO QUESTIONS YET
                  </text>
                </g>

                <g data-f="partA" opacity="0">
                  <text x="232" y="262" className="f-mono f-gold" fontSize="17">
                    QUESTION 3 OF 6
                  </text>
                  <text x="568" y="262" textAnchor="end" className="f-mono f-dim" fontSize="17">
                    ASKFORGE
                  </text>
                </g>

                <g data-f="partB" opacity="0">
                  <text className="f-body f-chalk" fontSize="28" fontWeight="600">
                    <tspan x="232" y="308">How likely are you</tspan>
                    <tspan x="232" y="344">to recommend us to a</tspan>
                    <tspan x="232" y="380">colleague?</tspan>
                  </text>
                  {Array.from({ length: SCALE_BOXES }, (_, i) => (
                    <rect
                      key={i}
                      x={232 + i * 31}
                      y="400"
                      width="26"
                      height="26"
                      rx="4"
                      fill={i === 9 ? '#c99a46' : 'none'}
                      stroke={i === 9 ? '#e0b866' : '#3a3f4a'}
                      strokeWidth="1.5"
                    />
                  ))}
                  <text x="232" y="454" className="f-mono f-dim" fontSize="17">
                    0 UNLIKELY
                  </text>
                  <text x="568" y="454" textAnchor="end" className="f-mono f-dim" fontSize="17">
                    10 LIKELY
                  </text>
                </g>

                <g data-f="partC" opacity="0">
                  <rect x="232" y="472" width="336" height="10" rx="5" fill="#3a3f4a" />
                  <rect data-f="bar" x="232" y="472" width="0" height="10" rx="5" fill="url(#fg-temper)" />
                  <text data-f="pct" x="232" y="520" className="f-mono f-gold" fontSize="17">
                    0% TEMPERED
                  </text>
                  <rect x="450" y="496" width="118" height="40" rx="20" fill="#e0b866" />
                  <text x="509" y="523" textAnchor="middle" className="f-body" fontSize="20" fontWeight="600" fill="#1b1e24">
                    Submit
                  </text>
                </g>
              </g>

              <circle data-f="flash" cx={CONTACT.x} cy={CONTACT.y} r="14" fill="url(#fg-glow)" opacity="0" />

              <g data-f="hammer" transform={`translate(${PIVOT.x} ${PIVOT.y}) rotate(${RAISED})`}>
                <rect x="-200" y="-9" width="270" height="18" rx="9" fill="#2f333c" stroke="#3a3f4a" strokeWidth="2" />
                <rect x="-236" y="-48" width="72" height="96" rx="8" fill="url(#fg-head)" stroke="#3a3f4a" strokeWidth="2" />
                <rect data-f="headHeat" x="-236" y="28" width="72" height="20" rx="8" fill="#e0b866" opacity="0.25" />
              </g>

              <g data-f="sparks" stroke="#e0b866" strokeWidth="3" strokeLinecap="round" opacity="0">
                {SPARKS.map((_, i) => (
                  <line key={i} data-f="spark" x1={CONTACT.x} y1={CONTACT.y} x2={CONTACT.x} y2={CONTACT.y} />
                ))}
              </g>
            </g>
          </svg>
        </div>
      </div>
    </section>
  );
}
