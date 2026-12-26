// Flat cut-paper geometry. A shape is a list of closed outlines in page pixels, filled by the nonzero rule.
export type P = [number, number];
export type Shape = P[][];

export const ink = '#17130f', paper = '#fff5e0', yellow = '#ffc917', red = '#f0401c', green = '#159a55', sky = '#58bdec', blue = '#1d5a9e';

export const strokes: { d: string; color: string; width: number; keep: boolean; pass: number }[] = [];
export const data = (s: Shape) => s.map((c) => 'M' + c.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L') + 'Z').join('');
export const fill = (s: Shape, color: string, pass = 2) => { if (s.length) strokes.push({ d: data(s), color, width: 0, keep: true, pass }); };

export const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const area = (c: P[]) => { let a = 0; for (let i = 0, k = c.length - 1; i < c.length; k = i++) a += c[k][0] * c[i][1] - c[i][0] * c[k][1]; return a / 2; };
export const wind = (c: P[], sign = 1): P[] => (area(c) * sign > 0 ? c : [...c].reverse());
export const solid = (...cs: P[][]): Shape => cs.map((c) => wind(c));
export const map = (s: Shape, f: (p: P) => P): Shape => s.map((c) => c.map(f));
export const move = (s: Shape, x: number, y: number) => map(s, ([a, b]) => [a + x, b + y]);
export const turn = (deg: number, cx = 0, cy = 0) => { const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180); return ([x, y]: P): P => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]; };

// A polygon whose corners each have their own radius, written [x, y, radius].
export function cut(v: number[][], n = 9): P[] {
  const o: P[] = [], N = v.length;
  for (let i = 0; i < N; i++) {
    const [x, y, r = 0] = v[i], a = v[(i + N - 1) % N], b = v[(i + 1) % N];
    if (r < 0.01) { o.push([x, y]); continue; }
    const la = Math.hypot(a[0] - x, a[1] - y), lb = Math.hypot(b[0] - x, b[1] - y);
    const u = [(a[0] - x) / la, (a[1] - y) / la], w = [(b[0] - x) / lb, (b[1] - y) / lb];
    const half = Math.acos(Math.max(-1, Math.min(1, u[0] * w[0] + u[1] * w[1]))) / 2;
    const t = Math.min(r / Math.tan(half), la, lb), k = (4 / 3) * Math.tan((Math.PI / 2 - half) / 2) * Math.tan(half);
    const p0 = [x + u[0] * t, y + u[1] * t], p3 = [x + w[0] * t, y + w[1] * t], c0 = [x + u[0] * t * (1 - k), y + u[1] * t * (1 - k)], c1 = [x + w[0] * t * (1 - k), y + w[1] * t * (1 - k)];
    for (let j = 0; j <= n; j++) { const s = j / n, m = 1 - s; o.push([0, 1].map((q) => m * m * m * p0[q] + 3 * m * m * s * c0[q] + 3 * m * s * s * c1[q] + s * s * s * p3[q]) as P); }
  }
  return o;
}
export const oval = (x: number, y: number, rx: number, ry = rx, n = 48): P[] => Array.from({ length: n }, (_, i) => [x + rx * Math.cos((i / n) * 2 * Math.PI), y + ry * Math.sin((i / n) * 2 * Math.PI)]);
export const block = (x: number, y: number, w: number, h: number, r = 0): P[] => cut([[x, y, r], [x + w, y, r], [x + w, y + h, r], [x, y + h, r]]);
export const wedge = (x: number, y: number, r0: number, r1: number, a0: number, a1: number): P[] => {
  const n = Math.max(3, Math.ceil(Math.abs(a1 - a0) / 3)), at = (r: number, i: number): P => { const a = lerp(a0, a1, i / n) * Math.PI / 180; return [x + r * Math.cos(a), y + r * Math.sin(a)]; };
  return [...Array.from({ length: n + 1 }, (_, i) => at(r1, i)), ...Array.from({ length: n + 1 }, (_, i) => at(r0, n - i))];
};
export const star = (x: number, y: number, r0: number, r1: number, n: number, a = 0, wild = 0, seed = 1): P[] => { const r = rng(seed); return Array.from({ length: n * 2 }, (_, i) => { const t = a + (i / n) * Math.PI, q = (i % 2 ? r0 : r1) * (1 + (r() - 0.5) * wild); return [x + q * Math.cos(t), y + q * Math.sin(t)]; }); };

// Smooth line through points. A third value marks a hard corner.
export function curve(p: number[][], closed = true, n = 10): P[] {
  const N = p.length, at = (i: number) => (closed ? p[(i + N) % N] : p[Math.max(0, Math.min(N - 1, i))]), o: P[] = [];
  const pull = (i: number) => { const a = at(i - 1), b = at(i), c = at(i + 1); return b[2] ? [0, 0] : [(c[0] - a[0]) / 6, (c[1] - a[1]) / 6]; };
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const a = at(i), b = at(i + 1), u = pull(i), v = pull(i + 1);
    for (let j = 0; j < n; j++) { const t = j / n, m = 1 - t; o.push([0, 1].map((q) => m * m * m * a[q] + 3 * m * m * t * (a[q] + u[q]) + 3 * m * t * t * (b[q] - v[q]) + t * t * t * b[q]) as P); }
  }
  if (!closed) o.push([p[N - 1][0], p[N - 1][1]]);
  return o;
}
// A tapering stroke through [x, y, width], round at both ends.
export function limb(p: number[][], n = 12): Shape {
  const c = curve(p.map(([x, y]) => [x, y]), false, n), N = c.length - 1, L: P[] = [], R: P[] = [];
  const w = (i: number) => { const t = (i / N) * (p.length - 1), k = Math.min(p.length - 2, Math.floor(t)), s = t - k; return lerp(p[k][2], p[k + 1][2], s * s * (3 - 2 * s)) / 2; };
  for (let i = 0; i <= N; i++) { const a = c[Math.max(0, i - 1)], b = c[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / l * w(i), y = (b[0] - a[0]) / l * w(i); L.push([c[i][0] + x, c[i][1] + y]); R.push([c[i][0] - x, c[i][1] - y]); }
  return solid([...L, ...R.reverse()], oval(...c[0], w(0), w(0), 24), oval(...c[N], w(N), w(N), 24));
}
export const line = (p: P[], w: number): Shape => p.slice(1).flatMap((b, i) => { const a = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / l * w / 2, y = (b[0] - a[0]) / l * w / 2; return solid([[a[0] + x, a[1] + y], [b[0] + x, b[1] + y], [b[0] - x, b[1] - y], [a[0] - x, a[1] - y]], ...(w > 1.5 ? [oval(a[0], a[1], w / 2, w / 2, 12), oval(b[0], b[1], w / 2, w / 2, 12)] : [])); });

// Copies pushed outward make a sticker border. Copies pushed one way make a block shadow.
export const grow = (s: Shape, r: number, n = 40): Shape => [...s, ...Array.from({ length: n }, (_, i) => move(s, r * Math.cos((i / n) * 2 * Math.PI), r * Math.sin((i / n) * 2 * Math.PI))).flat()];
export const extrude = (s: Shape, dx: number, dy: number, n = Math.ceil(Math.hypot(dx, dy) / 1.5)): Shape => Array.from({ length: n + 1 }, (_, i) => move(s, (dx * i) / n, (dy * i) / n)).flat();

export function inside(s: Shape, x: number, y: number) {
  let w = 0;
  for (const c of s) for (let i = 0, k = c.length - 1; i < c.length; k = i++) {
    const [ax, ay] = c[k], [bx, by] = c[i];
    if (ay <= y !== by <= y) { const side = (bx - ax) * (y - ay) - (x - ax) * (by - ay); if (by > ay ? side > 0 : side < 0) w += by > ay ? 1 : -1; }
  }
  return w !== 0;
}
export const box = (s: Shape) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const o of s) for (const [x, y] of o) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d] as const; };
// Halftone. `tone` gives 0 to 1 at a point, and a dot never crosses the edge of its shape.
export function dots(s: Shape, gap: number, tone: (x: number, y: number) => number, deg = 45): Shape {
  const [a, b, c, d] = box(s), cx = (a + c) / 2, cy = (b + d) / 2, R = Math.hypot(c - a, d - b) / 2, f = turn(deg, cx, cy), o: Shape = [];
  for (let v = -R; v <= R; v += gap) for (let u = -R; u <= R; u += gap) {
    const [x, y] = f([cx + u, cy + v]);
    let r = gap * 0.72 * Math.sqrt(Math.max(0, Math.min(1, tone(x, y))));
    if (r < gap * 0.1 || !inside(s, x, y)) continue;
    const fits = (q: number) => [0, 1, 2, 3, 4, 5, 6, 7].every((i) => inside(s, x + q * Math.cos(i * Math.PI / 4), y + q * Math.sin(i * Math.PI / 4)));
    while (r > 0.6 && !fits(r)) r *= 0.8;
    if (r > 0.6) o.push(oval(x, y, r, r, 14));
  }
  return o;
}
// Specks where the ink did not take.
export function wear(s: Shape, count: number, size: number, seed: number): Shape {
  const [a, b, c, d] = box(s), r = rng(seed), o: Shape = [];
  for (let i = 0; i < count; i++) { const x = lerp(a, c, r()), y = lerp(b, d, r()), q = size * (0.25 + r() ** 4 * 1.6), t = r() * 6; if (inside(s, x, y) && inside(s, x + q, y) && inside(s, x - q, y) && inside(s, x, y + q) && inside(s, x, y - q)) o.push(cut(Array.from({ length: 5 }, (_, k) => [x + q * (0.5 + r() * 0.5) * Math.cos(t + k * 1.257), y + q * (0.5 + r() * 0.5) * Math.sin(t + k * 1.257)]))); }
  return o;
}
