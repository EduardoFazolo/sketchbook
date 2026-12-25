import type { Mark, Sample } from './marks.ts';
import type { Pen, Random } from './model.ts';

export const pigments = [
  'Sumi-e',
  'Gouache',
  'Palette knife',
  'Graphite',
  'Pastel',
  'Impasto',
  'Wet-on-wet',
] as const;

// Paint in the local tangent frame. Each ribbon follows the same pressure
// profile, including the dry bristles and the light along a raised paint ridge.
export function deposit(g: Pen, m: Mark, path: Sample[], rand: Random) {
  const { medium, size, color } = m;
  const alpha = g.globalAlpha;
  const last = path.length - 1;
  const dot =
    last === 0 || (last === 1 && Math.hypot(path[1][0] - path[0][0], path[1][1] - path[0][1]) < 0.2);
  const blade = medium === 'Palette knife';
  const spine = path.map(([x, y, p = 0.72], i) => {
    const a = path[Math.max(0, i - 1)],
      b = path[Math.min(i + 1, last)];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const radius = size * (0.12 + 0.38 * p);
    return { x, y, radius, nx: blade ? 0.81 : -Math.sin(angle), ny: blade ? -0.69 : Math.cos(angle) };
  });
  function dab(x: number, y: number, r: number, opacity: number, tint = color) {
    g.globalAlpha = alpha * opacity;
    g.fillStyle = tint;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  if (dot) {
    const { x, y, radius } = spine[0];
    dab(x, y, radius, medium === 'Wet-on-wet' ? 0.4 : 0.95);
    return;
  }
  function strip(lo: number, hi: number, opacity: number, tooth = 0, tint = color, from = 0, to = last) {
    g.globalAlpha = alpha * opacity;
    g.fillStyle = tint;
    g.beginPath();
    const edge = (i: number, f: number) => {
      const { x, y, nx, ny, radius } = spine[i];
      const d = (f + tooth * (rand() - 0.5)) * radius;
      g.lineTo(x + nx * d, y + ny * d);
    };
    for (let i = from; i <= to; i++) edge(i, lo);
    for (let i = to; i >= from; i--) edge(i, hi);
    g.closePath();
    g.fill();
  }
  if (medium === 'Sumi-e') {
    strip(-1.3, 1.3, 0.14, 0.32);
    strip(-1, 0.67, 0.94, 0.16);
    strip(0.45, 0.92, 0.48, 0.3);
    const pool = spine.reduce((a, b) => (b.radius > a.radius ? b : a));
    dab(pool.x, pool.y, pool.radius * 1.18, 0.79);
    for (let i = 0; i < 6; i++) {
      const f = 0.68 + i * 0.1;
      strip(f, f + 0.05, 0.72, 0.08, color, Math.floor(last * rand() * 0.4), last);
    }
    for (let i = 0; i < 3; i++) {
      const p = spine[Math.floor(rand() * last)];
      if (rand() < 0.4)
        dab(
          p.x + p.radius * (rand() - 0.5) * 5,
          p.y + p.radius * (rand() - 0.5) * 5,
          size * rand() * 0.095,
          0.63,
        );
    }
  } else if (medium === 'Gouache') {
    strip(-1.44, 1.44, 0.97, 0.24);
    strip(-1.06, 1.07, 0.95, 0.1);
    for (let i = 0; i < 7; i++) {
      const d = rand() * 2.7 - 1.35;
      strip(d, d + 0.12, 0.1, 0.12, i % 3 ? '#fff8df' : '#211a1a');
    }
  } else if (blade) {
    // Broad flat scrape. Leave grooves where pigment skips under the blade.
    strip(-1.8, 1.15, 0.96, 0.11);
    strip(1.29, 1.61, 0.78, 0.34);
    strip(-1.86, -1.63, 0.48, 0.11, '#fffce9');
    strip(0.72, 1.12, 0.24, 0.12, '#241618');
    strip(-0.4, -0.15, 0.26, 0.27, '#fffce9', Math.floor(last * 0.28));
  } else if (medium === 'Graphite') {
    strip(-0.32, 0.32, 0.7, 0.18);
    strip(-0.64, 0.64, 0.14, 0.42);
    g.lineWidth = Math.max(0.5, size * 0.039);
    g.beginPath();
    for (let i = 0; i < spine.length; i++) {
      const { x, y, radius } = spine[i];
      const r = radius * (0.35 + rand());
      g.moveTo(x - r * 0.86, y + r);
      g.lineTo(x + r * 0.65, y - r * 0.8);
    }
    g.globalAlpha = alpha * 0.49;
    g.stroke();
    strip(0.24, 0.38, 0.43, 0.15);
  } else if (medium === 'Pastel') {
    strip(-1.61, 1.61, 0.44, 0.62);
    strip(-1.19, 1.22, 0.53, 0.32);
    for (const { x, y, nx, ny, radius } of spine) {
      for (let k = 0; k < 5; k++) {
        const r = radius * (rand() + rand() - 1) * 2.5,
          w = Math.max(0.65, size * (0.03 + rand() * 0.19));
        g.globalAlpha = alpha * (0.24 + rand() * 0.52);
        g.fillStyle = k === 0 ? '#fff7df' : color;
        g.fillRect(x + nx * r, y + ny * r, w, w * 0.69);
      }
    }
  } else if (medium === 'Impasto') {
    // Raised, asymmetric ridges, shaded from the upper left.
    strip(-1.55, 1.55, 0.88, 0.18, '#352621');
    strip(-1.45, 1.46, 1, 0.14);
    for (let j = 0; j < 5; j++) {
      const d = j * 0.55 - 1.32;
      strip(d, d + 0.21, 0.23, 0.11, '#342529');
      strip(d + 0.21, d + 0.36, 0.44, 0.095, '#fff8d7');
    }
    for (let i = 1; i < last; i += 4) {
      const { x, y, nx, ny, radius } = spine[i];
      const d = (rand() - 0.5) * radius * 2;
      dab(x + nx * d, y + ny * d, radius * 0.13, 0.52, '#fffef0');
    }
  } else if (medium === 'Wet-on-wet') {
    // Translucent blooms mix with pigment already on the page. Vary the
    // damp perimeter independently of the pigment core.
    g.globalCompositeOperation = 'multiply';
    for (let i = 0; i < 5; i++) strip(-2.7 + i * 0.34, 2.7 - i * 0.34, 0.062, 0.72);
    g.globalCompositeOperation = 'source-over';
    // Move neighboring pigment into the damp footprint. The current path
    // is the innermost wet strip. Sample a bounded area in device pixels
    // so this also works on scaled or rotated plates.
    g.save();
    g.clip();
    const transform = g.getTransform();
    const scale = Math.max(Math.hypot(transform.a, transform.b), Math.hypot(transform.c, transform.d));
    let left = g.canvas.width,
      top = g.canvas.height,
      right = 0,
      bottom = 0;
    for (const { x, y } of spine) {
      const u = x * transform.a + y * transform.c + transform.e;
      const v = x * transform.b + y * transform.d + transform.f;
      left = Math.min(left, u);
      right = Math.max(right, u);
      top = Math.min(top, v);
      bottom = Math.max(bottom, v);
    }
    const pad = Math.ceil(size * scale * 2);
    const x = Math.max(0, Math.floor(left - pad)),
      y = Math.max(0, Math.floor(top - pad));
    const w = Math.min(g.canvas.width, Math.ceil(right + pad)) - x;
    const h = Math.min(g.canvas.height, Math.ceil(bottom + pad)) - y;
    g.resetTransform();
    g.globalAlpha = alpha * 0.24;
    if (w > 0 && h > 0)
      for (const sign of [-1, 1]) {
        const shift = sign * size * scale * 0.33;
        g.drawImage(g.canvas, x, y, w, h, x + shift, y - shift * 0.7, w, h);
      }
    g.restore();
    strip(-1.35, 1.35, 0.26, 0.52);
    for (let i = 0; i < last; i += 5) {
      const p = spine[i],
        r = p.radius * (1.3 + rand() * 2.1);
      const wash = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      wash.addColorStop(0, color);
      wash.addColorStop(0.8, color + '70');
      wash.addColorStop(1, color + '00');
      g.fillStyle = wash;
      g.globalAlpha = alpha * 0.22;
      g.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    }
  }
}
