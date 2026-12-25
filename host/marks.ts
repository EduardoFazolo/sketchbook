// Samples are in book coordinates. Pressure is optional for mouse and scripted paths.
import { deposit, pigments } from './pigments.ts';
import { trace } from './trace.ts';
import type { Pen, Random } from './paint.ts';
export const media = ['Ink', 'Charcoal', 'Watercolor', 'Knife', 'Dry oil', ...pigments] as const;
export type Sample = [number, number, number?];
export type Mark = {
  medium: (typeof media)[number];
  color: string;
  size: number;
  path: Sample[];
  seed: number;
  smoothing?: number;
  dynamics?: number;
  // Elapsed milliseconds per raw sample for input without a pressure sensor.
  times?: number[];
};

export function validateMarks(marks: Mark[] = []) {
  let count = 0;
  if (!Array.isArray(marks) || marks.length > 1000) throw Error('Invalid brush collection');
  for (const m of marks) {
    if (
      !media.includes(m.medium) ||
      !/^#[a-f0-9]{6}$/i.test(m.color) ||
      !Number.isSafeInteger(m.seed) ||
      !Number.isFinite(m.size) ||
      m.size <= 0 ||
      m.size > 512 ||
      [m.smoothing, m.dynamics].some((v) => v !== undefined && (!Number.isFinite(v) || v < 0 || v > 100)) ||
      !Array.isArray(m.path) ||
      (m.times !== undefined &&
        (!Array.isArray(m.times) ||
          m.times.length !== m.path.length ||
          m.times.some((t, i, a) => !Number.isFinite(t) || t < 0 || (i > 0 && t < a[i - 1])))) ||
      !m.path.length ||
      (count += m.path.length) > 60000 ||
      m.path.some(
        (p) =>
          !Array.isArray(p) ||
          p.length < 2 ||
          p.length > 3 ||
          !p.every(Number.isFinite) ||
          Math.abs(p[0]) > 1e5 ||
          Math.abs(p[1]) > 1e5 ||
          (p[2] !== undefined && (p[2] < 0 || p[2] > 1)),
      )
    )
      throw Error('Invalid brush stroke');
  }
}

// A single filled path for each wash keeps its opacity independent of event rate.
export function stroke(g: Pen, m: Mark, rand: Random, path: Sample[] = trace(m)) {
  const { medium, color, size } = m;
  if (!path.length) return;
  g.save();
  g.fillStyle = g.strokeStyle = color;
  g.lineCap = g.lineJoin = 'round';
  const alpha = g.globalAlpha;
  const points = path.length === 1 ? [path[0], [path[0][0] + 0.1, path[0][1], path[0][2]] as Sample] : path;
  const factor = (point: Sample) =>
    m.dynamics && points.length > 1 && path.length > 1
      ? (0.12 + 0.38 * (point[2] ?? 0.72)) / (0.12 + 0.38 * 0.72)
      : 1;
  const line = (width: number, opacity: number, jitter: number, offset = 0) => {
    g.globalAlpha = alpha * opacity;
    g.lineWidth = width;
    g.beginPath();
    // A continuous tapered ribbon avoids dark joins in translucent washes.
    if (m.dynamics && path.length > 1 && (medium !== 'Dry oil' || !offset)) {
      const sides: [number, number][] = [];
      for (let i = 0; i < points.length; i++) {
        const p = points[i],
          a = points[Math.max(i - 1, 0)],
          b = points[Math.min(i + 1, points.length - 1)];
        const dx = b[0] - a[0],
          dy = b[1] - a[1],
          f = (width * 0.5 * factor(p)) / (Math.hypot(dx, dy) || 1);
        const x = p[0] + (rand() - 0.5) * jitter,
          y = p[1] + (rand() - 0.5) * jitter;
        g.lineTo(x - dy * f, y + dx * f);
        sides.push([x + dy * f, y - dx * f]);
      }
      for (let i = sides.length - 1; i >= 0; i--) g.lineTo(...sides[i]);
      g.closePath();
      g.fill();
      return;
    }
    for (const point of points) {
      const [x, y] = point,
        o = offset * factor(point);
      g.lineTo(x + o * 0.43 + (rand() - 0.5) * jitter, y + o + (rand() - 0.5) * jitter);
    }
    g.stroke();
  };
  if (pigments.some((m) => m === medium)) {
    deposit(g, m, path, rand);
  } else if (medium === 'Watercolor') {
    for (let i = 0; i < 6; i++) line(size * (1.12 - i * 0.088), 0.072, size * 0.18);
    // Dark tidemarks along the edge of the wet pigment.
    for (const sign of [-1, 1]) {
      g.beginPath();
      points.forEach(([x, y], i) => {
        const a = points[Math.max(i - 1, 0)],
          b = points[Math.min(i + 1, points.length - 1)];
        const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
        const d = size * sign * (0.46 + rand() * 0.065) * factor(points[i]);
        g.lineTo(x - Math.sin(t) * d, y + Math.cos(t) * d);
      });
      g.globalAlpha = alpha * 0.13;
      g.lineWidth = size * 0.035;
      g.stroke();
    }
  } else if (medium === 'Dry oil') {
    line(size * 0.66, 0.58, size * 0.08);
    for (let i = 0; i < 28; i++) {
      const offset = (i / 27 - 0.5) * size;
      g.strokeStyle = i % 8 === 0 ? '#fff5d7' : color;
      line(size * (0.01 + rand() * 0.055), 0.23 + rand() * 0.54, size * 0.069, offset);
    }
  } else {
    if (medium === 'Charcoal') line(size * 0.7, 0.33, size * 0.08);
    let dust = 10000;
    for (let i = 1; i < points.length; i++) {
      const [x, y, p = 0.72] = points[i - 1],
        [u, v, q = 0.72] = points[i];
      const len = Math.hypot(u - x, v - y) || 0.001,
        nx = (y - v) / len,
        ny = (u - x) / len;
      const a = size * (0.12 + p * 0.38),
        b = size * (0.12 + q * 0.38);
      if (medium === 'Ink') {
        g.beginPath();
        g.moveTo(x + nx * a, y + ny * a);
        g.lineTo(u + nx * b, v + ny * b);
        g.lineTo(u - nx * b, v - ny * b);
        g.lineTo(x - nx * a, y - ny * a);
        g.fill();
        g.beginPath();
        g.arc(x, y, a, 0, Math.PI * 2);
        g.fill();
        if (i === points.length - 1) {
          g.beginPath();
          g.arc(u, v, b, 0, Math.PI * 2);
          g.fill();
        }
      } else if (medium === 'Knife') {
        // A fixed blade angle makes the footprint respond to stroke direction.
        g.globalAlpha = alpha * 0.92;
        g.beginPath();
        g.moveTo(x - a * 0.64, y + a);
        g.lineTo(x + a * 0.64, y - a);
        g.lineTo(u + b * 0.68, v - b);
        g.lineTo(u - b * 0.64, v + b);
        g.fill();
        g.globalAlpha = alpha * 0.32;
        g.strokeStyle = '#ffecca';
        g.lineWidth = size * 0.065;
        g.beginPath();
        g.moveTo(x + a * 0.58, y - a * 0.91);
        g.lineTo(u + b * 0.58, v - b * 0.91);
        g.stroke();
      } else {
        const count = Math.min(dust, Math.ceil((65 * len) / Math.max(1, size)) + 3);
        dust -= count;
        for (let j = 0; j < count; j++) {
          const t = rand(),
            d = (rand() + rand() - 1) * size * 0.64 * factor(points[i]);
          const w = Math.max(0.65, rand() * size * 0.12);
          g.globalAlpha = alpha * (0.16 + rand() * 0.6);
          g.fillRect(x + (u - x) * t + nx * d, y + (v - y) * t + ny * d, w, w * 0.74);
        }
      }
    }
  }
  g.restore();
}
