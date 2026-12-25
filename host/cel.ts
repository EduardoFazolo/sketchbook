// A cel is a set of landmarks on the page. Keep coordinates in drawing units,
// including when the artwork switches between a profile and a reverse view.
import type { Point } from './brush.ts';
import { brush } from './brush.ts';
import { stroke, type Sample } from './marks.ts';
import { stream, type Pen } from './model.ts';

export type Cel = readonly number[];
export function between(a: Cel, b: Cel, t: number, bow = 0): Point[] {
  if (a.length !== b.length || a.length % 2) throw Error('Landmarks must correspond in pairs');
  const out: Point[] = [];
  for (let i = 0; i < a.length; i += 2) {
    const dx = b[i] - a[i],
      dy = b[i + 1] - a[i + 1],
      q = 4 * t * (1 - t) * bow;
    out.push([a[i] + dx * t - dy * q, a[i + 1] + dy * t + dx * q]);
  }
  return out;
}
// Inkers can animate a stroke by moving its guide points, with fixed jitter
// from the same seed at every exposure. The pressure samples travel with it.
export function celPen(g: Pen, seed: string) {
  const random = stream(seed),
    { drag, shape, broken } = brush(g, random);
  function line(color: string, size: number, ...path: Sample[]) {
    stroke(g, { medium: 'Ink', color, size, path, seed: 1, smoothing: 32, dynamics: 88 }, random);
  }
  function hatch(
    path: Path2D,
    color: string,
    x: number,
    y: number,
    w: number,
    h: number,
    gap: number,
    slant: number,
  ) {
    g.save();
    g.clip(path);
    g.beginPath();
    for (let j = x - Math.abs(slant); j < x + w + Math.abs(slant); j += Math.max(1, gap)) {
      const u = j + random() * gap * 0.32;
      g.moveTo(u, y);
      g.lineTo(u + slant, y + h);
    }
    g.lineWidth = Math.max(0.5, gap * 0.19);
    g.strokeStyle = color;
    g.stroke();
    g.restore();
  }
  // Extends the trailing edge of the current silhouette up the prior arc.
  function sweep(history: Point[], width: number, color: string) {
    if (history.length < 2) return;
    const a: Point[] = [],
      b: Point[] = [];
    for (let i = 0; i < history.length; i++) {
      const [x, y] = history[i],
        p = history[Math.max(0, i - 1)],
        q = history[Math.min(i + 1, history.length - 1)];
      const dx = q[0] - p[0],
        dy = q[1] - p[1],
        m = (width * (1 - i / (history.length - 1))) / (Math.hypot(dx, dy) || 1);
      a.push([x + dy * m, y - dx * m]);
      b.push([x - dy * m, y + dx * m]);
    }
    shape(color, [...a, ...b.reverse()]);
  }
  return { line, drag, broken, shape, hatch, sweep };
}

// A pencil exposure replays the same drawing functions and clipping paths.
// Outlines replace flat color fills. Construction contours remain visible.
export function pencilPen(g: Pen) {
  const outline = (path?: Path2D) => {
    g.save();
    const m = g.getTransform();
    g.lineWidth = 1.14 / (Math.hypot(m.a, m.b) || 1);
    g.strokeStyle = '#22314b';
    g.globalAlpha *= 0.82;
    if (path instanceof Path2D) g.stroke(path);
    else g.stroke();
    g.restore();
  };
  return new Proxy(g, {
    get(ctx, key) {
      if (key === 'fill' || key === 'stroke') return outline;
      if (key === 'fillRect' || key === 'fillText') return () => {};
      const v = Reflect.get(ctx, key, ctx);
      return typeof v === 'function' ? v.bind(ctx) : v;
    },
    set(ctx, key, val) {
      if (key === 'globalCompositeOperation') return true;
      return Reflect.set(ctx, key, val, ctx);
    },
  });
}
