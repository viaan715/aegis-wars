import { useEffect, useRef } from 'react';

// Opening scroll moment: the page starts dark under a sheet of ash. Scrolling blows the ash
// outward from the forge mouth and the furnace and the AskForge title come up through it.
// One rAF loop turns stage progress (0-1) into style writes; nothing goes through React state.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (v, a, b) => clamp((v - a) / (b - a));
const easeOut = (t) => 1 - (1 - t) ** 3;

// Beats: 0.00-0.10 ash holds | 0.05-0.85 ash clears from the forge outward
// 0.15-0.75 forge glow builds | 0.40-0.75 title resolves | 0.85-1.00 holds
const FLECK_LAYERS = [
  { speed: 70, drift: -40, count: 16 },
  { speed: 130, drift: 60, count: 14 },
  { speed: 210, drift: -90, count: 10 },
];

// Deterministic scatter so the flecks don't jump between renders.
const fleck = (layer, i) => {
  const a = Math.sin((layer * 97 + i * 31) * 12.9898) * 43758.5453;
  const b = Math.sin((layer * 57 + i * 17) * 78.233) * 12345.6789;
  return { x: (a - Math.floor(a)) * 100, y: (b - Math.floor(b)) * 100, s: 2 + ((i * 7 + layer) % 5) };
};

const EMBERS = Array.from({ length: 14 }, (_, i) => ({
  x: 300 + ((i * 53) % 200),
  delay: (i * 0.7) % 5,
  dur: 3.2 + ((i * 13) % 20) / 10,
  r: 1.5 + (i % 3) * 0.8,
}));

export default function AshReveal() {
  const stageRef = useRef(null);

  useEffect(() => {
    const stage = stageRef.current;
    const q = (n) => stage.querySelector(`[data-a="${n}"]`);
    const pin = q('pin');
    const pinTop = parseFloat(getComputedStyle(pin).top) || 0;
    const el = Object.fromEntries(['ash', 'glow', 'mouth', 'rim', 'embers', 'title', 'eyebrow', 'hint'].map((n) => [n, q(n)]));
    const layers = [...stage.querySelectorAll('[data-a="layer"]')];

    function render(p) {
      const clear = range(p, 0.08, 0.85);
      // Hole in the ash grows from the forge mouth (bottom centre) until the whole screen is clear.
      const r = clear * 165 - 30; // starts below zero so the sheet is whole at p=0
      const mask = `radial-gradient(circle at 50% 80%, transparent ${r}%, #000 ${r + 28}%)`;
      el.ash.style.maskImage = mask;
      el.ash.style.webkitMaskImage = mask;
      el.ash.style.opacity = String(1 - range(p, 0.82, 1));
      layers.forEach((l, i) => {
        const { speed, drift } = FLECK_LAYERS[i];
        l.style.transform = `translate3d(${drift * clear}px, ${-speed * clear}px, 0)`;
        l.style.opacity = String(1 - range(p, 0.45 + i * 0.1, 0.8 + i * 0.05));
      });

      const heat = easeOut(range(p, 0.15, 0.75));
      el.glow.style.opacity = String(0.12 + 0.88 * heat);
      el.mouth.setAttribute('opacity', String(0.35 + 0.65 * heat));
      el.rim.setAttribute('opacity', String(0.15 + 0.85 * heat));
      el.embers.setAttribute('opacity', String(heat));

      const t = easeOut(range(p, 0.4, 0.75));
      el.title.style.opacity = String(t);
      el.title.style.transform = `translateY(${(1 - t) * 24}px) scale(${1.05 - 0.05 * t})`;
      el.title.style.filter = `blur(${(1 - t) * 10}px)`;
      el.eyebrow.style.opacity = String(range(p, 0.6, 0.85));
      el.hint.style.opacity = String(1 - range(p, 0.02, 0.12));
    }

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      stage.classList.add('is-static');
      render(1);
      return;
    }

    let last = -1;
    let raf = 0;
    function loop() {
      const rect = stage.getBoundingClientRect();
      const p = clamp((pinTop - rect.top) / Math.max(1, rect.height - pin.offsetHeight));
      if (rect.bottom > 0 && rect.top < window.innerHeight && Math.abs(p - last) > 0.0005) {
        last = p;
        render(p);
      }
      raf = requestAnimationFrame(loop);
    }
    render(0);
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <section className="ash-stage" ref={stageRef} aria-label="AskForge">
      <div className="ash-pin" data-a="pin">
        <div className="ash-glow" data-a="glow" />

        <div className="ash-copy">
          <p className="eyebrow tag-mono" data-a="eyebrow">FORM &amp; SURVEY BUILDER</p>
          <h1 className="ash-title display-heading" data-a="title">AskForge</h1>
        </div>

        <svg className="ash-forge" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
          <defs>
            <radialGradient id="af-mouth" cx="0.5" cy="0.85" r="0.8">
              <stop offset="0" stopColor="#f3e2ae" />
              <stop offset="0.3" stopColor="#e0b866" />
              <stop offset="0.65" stopColor="#c99a46" />
              <stop offset="1" stopColor="#a8703e" />
            </radialGradient>
            <linearGradient id="af-body" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#3f4552" />
              <stop offset="1" stopColor="#1f2229" />
            </linearGradient>
          </defs>
          <path d="M150 520 V190 Q150 150 190 130 L330 70 V0 H470 V70 L610 130 Q650 150 650 190 V520Z" fill="url(#af-body)" stroke="#3a3f4a" strokeWidth="2" />
          <path d="M270 520 V300 Q270 220 400 220 Q530 220 530 300 V520Z" fill="#14161a" />
          <path data-a="mouth" d="M284 520 V304 Q284 236 400 236 Q516 236 516 304 V520Z" fill="url(#af-mouth)" opacity="0.35" />
          <path data-a="rim" d="M270 520 V300 Q270 220 400 220 Q530 220 530 300 V520" fill="none" stroke="#e0b866" strokeWidth="4" strokeLinecap="round" opacity="0.15" />
          <rect x="110" y="498" width="580" height="22" rx="4" fill="#262a32" stroke="#3a3f4a" strokeWidth="2" />
          <g data-a="embers" opacity="0" fill="#e0b866">
            {EMBERS.map((e, i) => (
              <circle key={i} className="ember" cx={e.x} cy="330" r={e.r} style={{ animationDelay: `${e.delay}s`, animationDuration: `${e.dur}s` }} />
            ))}
          </g>
        </svg>

        <p className="forge-hint tag-mono ash-hint" data-a="hint">SCROLL TO STRIKE ↓</p>

        <div className="ash-sheet" data-a="ash" aria-hidden="true">
          {FLECK_LAYERS.map((l, li) => (
            <div key={li} className="ash-layer" data-a="layer">
              {Array.from({ length: l.count }, (_, i) => {
                const f = fleck(li, i);
                return <span key={i} style={{ left: `${f.x}%`, top: `${f.y * 1.4 - 10}%`, width: f.s, height: f.s }} />;
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
