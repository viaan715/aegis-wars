import { useEffect, useRef, useState } from 'react';

// Full-bleed section background whose video is scrubbed by scroll (the visitor drives it).
// Always renders the poster. The <video> is added only when a src is configured AND the visitor
// is on a wide screen without prefers-reduced-motion; phones and reduced-motion keep the poster.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const STATIC_QUERY = '(max-width: 860px), (prefers-reduced-motion: reduce)';

export default function ScrollVideo({ src, poster, scrim = 0.55, className = '', children, ...rest }) {
  const sectionRef = useRef(null);
  const videoRef = useRef(null);
  const [isStatic, setStatic] = useState(() => matchMedia(STATIC_QUERY).matches);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const mq = matchMedia(STATIC_QUERY);
    const on = () => setStatic(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const playable = Boolean(src) && !isStatic;

  useEffect(() => {
    const video = videoRef.current;
    if (!playable || !video) return;
    const section = sectionRef.current;
    let raf = 0;
    let target = -1;
    function loop() {
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight;
      if (rect.bottom > 0 && rect.top < vh && video.duration) {
        // 0 when the section's top meets the bottom of the screen, 1 when its bottom leaves the top.
        const p = clamp((vh - rect.top) / (rect.height + vh));
        const t = p * video.duration;
        if (Math.abs(t - target) > 0.03) {
          target = t;
          video.currentTime = t;
        }
      }
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playable]);

  return (
    <section ref={sectionRef} className={`sv ${className}`} {...rest}>
      <div className="sv-bg" aria-hidden="true">
        <div className="sv-stick">
          <img className="sv-poster" src={poster} alt="" />
          {/* REPLACE WITH VIDEO: set this section's `src` in VIDEOS at the top of Landing.jsx.
              Nothing else to edit; until then only the poster shows. */}
          {playable && (
            <video
              ref={videoRef}
              className={`sv-video${ready ? ' is-ready' : ''}`}
              src={src}
              poster={poster}
              muted
              playsInline
              preload="auto"
              onLoadedData={() => setReady(true)}
            />
          )}
          <div className="sv-scrim" style={{ opacity: scrim }} />
        </div>
      </div>
      <div className="sv-content">{children}</div>
    </section>
  );
}
