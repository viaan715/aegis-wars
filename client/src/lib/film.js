// Frame-sequence film helpers (after the Scrolltide film pattern): coarse-to-fine loading,
// nearest-frame painting, cover-fit drawing and a monotone time remap for holds and travels.

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const range = (v, a, b) => (b === a ? (v >= a ? 1 : 0) : clamp((v - a) / (b - a)));
const easeOut = (t) => 1 - (1 - t) ** 3;

// Visibility of an overlay: fades in over [a,b], holds, fades out over [c,d].
export const win = (p, [a, b, c, d]) => easeOut(range(p, a, b)) * (1 - range(p, c, d));

export const frameUrl = (dir, i) => `${dir}f${String(i + 1).padStart(4, '0')}.webp`;

function loadOne(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

// Streams frames: first, then every 32nd, 16th, ... so a fast scroller always has a neighbour.
export function loadFrames(dir, count, onFrame) {
  const seen = new Set();
  const queue = [];
  const push = (i) => {
    if (i >= 0 && i < count && !seen.has(i)) {
      seen.add(i);
      queue.push(i);
    }
  };
  push(0);
  for (let s = 32; s >= 1; s /= 2) for (let i = 0; i < count; i += s) push(i);
  push(count - 1);

  let cancelled = false;
  const worker = async () => {
    while (!cancelled && queue.length) {
      const i = queue.shift();
      try {
        const img = await loadOne(frameUrl(dir, i));
        if (!cancelled) onFrame(i, img);
      } catch {
        // A missing frame just means its neighbour is painted instead.
      }
    }
  };
  for (let k = 0; k < 6; k++) worker();
  return () => (cancelled = true);
}

export function nearest(frames, i) {
  if (frames[i]) return frames[i];
  for (let d = 1; d < frames.length; d++) {
    if (frames[i - d]) return frames[i - d];
    if (frames[i + d]) return frames[i + d];
  }
  return null;
}

export function drawCover(ctx, img, w, h) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * s;
  const dh = img.naturalHeight * s;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

export function sizeCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
}

// Monotone cubic (Fritsch-Carlson) through [scrollProgress, filmProgress] beats.
// A flat pair is a hold; it can never run the film backwards on a forward scroll.
export function createRemap(beats) {
  const n = beats.length;
  const xs = beats.map((b) => b[0]);
  const ys = beats.map((b) => b[1]);
  const d = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  const m = new Array(n);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  return (u) => {
    const x = clamp(u, xs[0], xs[n - 1]);
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}
