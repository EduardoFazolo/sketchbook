// A pen that thinks in light. A form is an outline, a light field and a family of lines running over its surface.
// Every line swells where the field is dark and lifts where it is lit, so hatching closes into solid black by itself.
// All marks are filled shapes. Light always comes from the upper left.
export type P = [number, number];
export type Q = [number, number, 1?]; // a third value of 1 makes the point a hard corner
export type F = (x: number, y: number) => number; // 0 is black, 1 is lit
export type Fill = { d: string; color: string; width: 0 };
export const { sin, cos, abs, min, max, floor, hypot, PI, atan2, sqrt } = Math, TAU = PI * 2;
export const cap = (t: number, a = 0, b = 1) => max(a, min(b, t));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const step = (a: number, b: number, x: number) => { const t = cap((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: P, b: P, t: number): P => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
export const rnd = (...n: number[]) => { let h = 2166136261; for (const v of n) { h = Math.imul(h ^ (floor(v * 1013) | 0), 16777619); h ^= h >>> 13; } h = Math.imul(h ^ (h >>> 16), 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
export const noise = (x: number, y: number, s = 0) => { const i = floor(x), j = floor(y), u = step(0, 1, x - i), v = step(0, 1, y - j); return mix(mix(rnd(i, j, s), rnd(i + 1, j, s), u), mix(rnd(i, j + 1, s), rnd(i + 1, j + 1, s), u), v) * 2 - 1; };
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c: number[]) => '#' + c.map((v) => Math.round(cap(v, 0, 255)).toString(16).padStart(2, '0')).join('');
export const blend = (a: string, b: string, t: number) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => mix(v, B[i], t))); };
const vary = (c: string, k: number) => hex(rgb(c).map((v, i) => v * (1 + k) + (i === 0 ? 5 : i === 2 ? -5 : 0) * k * 6));
export const INK = '#140e12', STRAW = '#fff0c8', DUSK = '#2c1d44';
// Light, local, shade and deep versions of one color. Shade leans violet, light leans to straw.
export const ramp = (c: string): string[] => [blend(c, STRAW, 0.5), c, blend(vary(c, -0.3), DUSK, 0.3), blend(vary(c, -0.55), DUSK, 0.5)];

/* ---------- The sheet being drawn ---------- */
let under: Fill[] = [], over: Fill[] = [];
export const draw = (f: () => void): Fill[] => { under = []; over = []; f(); return [...under, ...over]; };
// One slow tremor over the whole drawing, so ruled lines feel drawn and touching parts stay together.
const hand = ([x, y]: P): P => [x + 1.5 * noise(x / 34, y / 34, 1) + 0.35 * noise(x / 7, y / 7, 3), y + 1.5 * noise(x / 34, y / 34, 2) + 0.35 * noise(x / 7, y / 7, 4)];
const n1 = (v: number) => String(Math.round(v * 10) / 10);
const path = (p: P[]) => { let s = ''; for (let i = 0; i < p.length; i++) { const [x, y] = hand(p[i]); if (!(abs(x) + abs(y) < 1e5)) throw Error('bad point'); s += (i ? 'L' : 'M') + n1(x) + ' ' + n1(y); } return s + 'Z'; };
export const fill = (p: P[], color: string, below = false) => { if (p.length > 2) (below ? under : over).push({ d: path(p), color, width: 0 }); };

/* ---------- Curves ---------- */
const smooth = (p: P[], closed: boolean, most = 12): P[] => {
  const n = p.length, out: P[] = [];
  if (n === 2 && !closed) { const k = cap(Math.round(hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) / 5), 1, 40); return Array.from({ length: k + 1 }, (_, i) => lerp(p[0], p[1], i / k)); }
  const at = (i: number) => (closed ? p[(i + n) % n] : p[cap(i, 0, n - 1)]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), l1 = sqrt(hypot(b[0] - a[0], b[1] - a[1])) || 1, l2 = sqrt(hypot(c[0] - b[0], c[1] - b[1])) || 1, l3 = sqrt(hypot(d[0] - c[0], d[1] - c[1])) || 1;
    const res = cap(Math.round((l2 * l2) / 3.5), 1, most), m = (k: 0 | 1) => [l2 * ((b[k] - a[k]) / l1 - (c[k] - a[k]) / (l1 + l2) + (c[k] - b[k]) / l2), l2 * ((c[k] - b[k]) / l2 - (d[k] - b[k]) / (l2 + l3) + (d[k] - c[k]) / l3)];
    const [x1, x2] = m(0), [y1, y2] = m(1);
    for (let j = 0; j < res; j++) { const t = j / res, t2 = t * t, t3 = t2 * t, h1 = 2 * t3 - 3 * t2 + 1, h2 = t3 - 2 * t2 + t, h3 = 3 * t2 - 2 * t3, h4 = t3 - t2; out.push([h1 * b[0] + h2 * x1 + h3 * c[0] + h4 * x2, h1 * b[1] + h2 * y1 + h3 * c[1] + h4 * y2]); }
  }
  if (!closed) out.push(p[n - 1]);
  return out;
};
// The pen strokes that make up a line, broken at its corners.
const spans = (p: Q[], closed: boolean): P[][] => {
  const n = p.length, c = p.flatMap((q, i) => (q[2] ? [i] : [])), P2 = p.map((q): P => [q[0], q[1]]);
  if (closed) { if (!c.length) return [smooth(P2, true)]; return c.map((a, k) => { const b = c[(k + 1) % c.length] + (k + 1 === c.length ? n : 0), s: P[] = []; for (let i = a; i <= b; i++) s.push(P2[i % n]); return smooth(s, false); }); }
  const cuts = [0, ...c.filter((i) => i > 0 && i < n - 1), n - 1];
  return cuts.slice(1).map((b, k) => smooth(P2.slice(cuts[k], b + 1), false));
};
export const line = (p: Q[]): P[] => spans(p, false).flatMap((s, i) => (i ? s.slice(1) : s));
export const loop = (p: Q[]): P[] => { const s = spans(p, true); return s.length === 1 && !p.some((q) => q[2]) ? s[0] : s.flatMap((q) => q.slice(0, -1)); };
export const hard = (p: P[]): Q[] => p.map(([x, y]): Q => [x, y, 1]);
export const even = (p: P[], gap = 4): P[] => {
  const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const T = L.at(-1)!, n = max(4, Math.round(T / gap)), out: P[] = []; let k = 0;
  for (let i = 0; i <= n; i++) { const s = (i / n) * T; while (k < p.length - 2 && L[k + 1] < s) k++; out.push(lerp(p[k], p[k + 1], cap((s - L[k]) / (L[k + 1] - L[k] || 1)))); }
  return out;
};
export const along = (p: P[], u: number): P => { const x = cap(u) * (p.length - 1), i = min(p.length - 2, floor(x)); return lerp(p[i], p[i + 1], x - i); };
export const normals = (p: P[]): P[] => p.map((_, i) => { const a = p[max(0, i - 1)], b = p[min(p.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
export const oval = (cx: number, cy: number, rx: number, ry = rx, deg = 0, n = 40): P[] => { const c = cos(deg * PI / 180), s = sin(deg * PI / 180); return Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, x = cos(a) * rx, y = sin(a) * ry; return [cx + x * c - y * s, cy + x * s + y * c]; }); };
// A placed drawing board: local points to the canvas.
export const frame = (ox: number, oy: number, deg = 0, k = 1, flip = 1) => { const c = cos(deg * PI / 180) * k, s = sin(deg * PI / 180) * k, one = <T extends P | Q>(q: T): T => [ox + q[0] * flip * c - q[1] * s, oy + q[0] * flip * s + q[1] * c, ...q.slice(2)] as T; return Object.assign(<T extends P | Q>(p: T[]) => p.map(one), { one, p: (x: number, y: number): P => one([x, y] as P) }); };
// A tube of changing width along a path: each radius is spread evenly over its length.
export const tube = (p: Q[], r: number[], gap = 5) => { const m = even(line(p), gap), N = normals(m), R = m.map((_, i) => { const x = (i / (m.length - 1)) * (r.length - 1), k = min(r.length - 2, floor(x)); return mix(r[k], r[k + 1], step(0, 1, x - k)); }); return { m, R, left: m.map((q, i): P => [q[0] + N[i][0] * R[i], q[1] + N[i][1] * R[i]]), right: m.map((q, i): P => [q[0] - N[i][0] * R[i], q[1] - N[i][1] * R[i]]) }; };

/* ---------- Light ---------- */
const LX = -0.56, LY = -0.63, LZ = 0.54;
export const LIGHT: P = [-0.664, -0.747];
const lam = (nx: number, ny: number) => { const z = sqrt(max(0, 1 - nx * nx - ny * ny)); return 0.07 + max(0, nx * LX + ny * LY + z * LZ) * 0.96 + 0.3 * max(0, -(nx * LIGHT[0] + ny * LIGHT[1])) ** 6; };
export const barrel = (a: P, b: P, r: number): F => { const l = hypot(b[0] - a[0], b[1] - a[1]), px = -(b[1] - a[1]) / l, py = (b[0] - a[0]) / l; return (x, y) => { const u = cap(((x - a[0]) * px + (y - a[1]) * py) / r, -1, 1); return lam(px * u, py * u); }; };
export const ball = (cx: number, cy: number, rx: number, ry = rx): F => (x, y) => { let u = (x - cx) / rx, v = (y - cy) / ry; const l = hypot(u, v); if (l > 1) { u /= l; v /= l; } return lam(u, v); };
export const slope = (a: P, b: P, va: number, vb: number): F => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; return (x, y) => mix(va, vb, cap(((x - a[0]) * dx + (y - a[1]) * dy) / l)); };
// Light on a bent tube.
export const snake = (t: { m: P[]; R: number[] }): F => (x, y) => { let k = 0, d = 1e9; for (let i = 0; i < t.m.length; i++) { const e = (x - t.m[i][0]) ** 2 + (y - t.m[i][1]) ** 2; if (e < d) { d = e; k = i; } } const r = t.R[k] || 1; let u = (x - t.m[k][0]) / r, v = (y - t.m[k][1]) / r; const l = hypot(u, v); if (l > 1) { u /= l; v /= l; } return lam(u, v); };
export const rough = (f: F, k: number, s = 22, seed = 0, sy = s): F => (x, y) => f(x, y) + k * noise(x / s, y / sy, seed + 11);
// A shadow thrown by a shape lying on top. It falls down and to the right.
export const cast = (f: F, p: P[], by = 14, k = 0.25): F => { const s = shape(p); return (x, y) => { const d = s.sd(x - by * 0.66, y - by * 0.75); return f(x, y) * mix(1, k, step(-2, 3, d)); }; };
// Darkness gathering along a line, for seams and contacts.
export const crease = (f: F, p: P[], reach = 14, k = 0.3): F => { const m = even(p, 5); return (x, y) => { let d = 1e9; for (const q of m) d = min(d, (x - q[0]) ** 2 + (y - q[1]) ** 2); return f(x, y) * mix(k, 1, step(0, reach, sqrt(d))); }; };

type Shape = { p: P[]; box: [number, number, number, number]; sd: F };
export const shape = (raw: P[]): Shape => {
  let a = 0; for (let i = 0, k = raw.length - 1; i < raw.length; k = i++) a += raw[k][0] * raw[i][1] - raw[i][0] * raw[k][1];
  const p = a > 0 ? raw : [...raw].reverse(), n = p.length, box: Shape['box'] = [1e9, 1e9, -1e9, -1e9];
  for (const [x, y] of p) { box[0] = min(box[0], x); box[1] = min(box[1], y); box[2] = max(box[2], x); box[3] = max(box[3], y); }
  const sd = (x: number, y: number) => {
    if (x < box[0] - 12 || y < box[1] - 12 || x > box[2] + 12 || y > box[3] + 12) return -20;
    let d = 1e9, inside = false;
    for (let i = 0, k = n - 1; i < n; k = i++) { const [ax, ay] = p[k], [bx, by] = p[i], ex = bx - ax, ey = by - ay, t = cap(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)); d = min(d, (x - ax - ex * t) ** 2 + (y - ay - ey * t) ** 2); if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * ex) inside = !inside; }
    return inside ? sqrt(d) : -sqrt(d);
  };
  return { p, box, sd };
};

/* ---------- Families of lines ---------- */
export type Family = P[][];
export const ruled = (deg: number, gap: number, box = [0, 0, 512, 512], bow = 0): Family => { const c = cos(deg * PI / 180), s = sin(deg * PI / 180), mx = (box[0] + box[2]) / 2, my = (box[1] + box[3]) / 2, r = hypot(box[2] - box[0], box[3] - box[1]) / 2 + gap, out: Family = []; for (let k = -r; k <= r; k += gap) out.push(line([[mx - s * k - c * r, my + c * k - s * r], [mx - s * k - s * bow, my + c * k + c * bow], [mx - s * k + c * r, my + c * k + s * r]])); return out; };
// Lines from one edge to the other, bowed like a band around the form.
export const between = (A: P[], B: P[], gap: number, bow = 0): Family => { const a = even(A, 3), b = even(B, 3), n = max(2, Math.round((a.length * 3) / gap)); return Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n, p = along(a, u), q = along(b, u), dx = q[0] - p[0], dy = q[1] - p[1], m = lerp(p, q, 0.5); return line([p, [m[0] - dy * bow, m[1] + dx * bow], q]); }); };
// Meridians of a round form, seen from the side.
export const globe = (cx: number, cy: number, rx: number, ry: number, deg: number, gap: number): Family => { const c = cos(deg * PI / 180), s = sin(deg * PI / 180), n = Math.round((2 * rx) / gap); return Array.from({ length: n }, (_, i) => { const t = ((i + 0.5) / n) * 2 - 1; return Array.from({ length: 25 }, (_, j): P => { const w = (j / 24) * 2 - 1, x = t * rx * sqrt(max(0, 1 - w * w * 0.92)), y = w * ry; return [cx + x * c - y * s, cy + x * s + y * c]; }); }); };

/* ---------- Marks ---------- */
type Lay = { seed?: number; jit?: number; tint?: number; least?: number; rub?: number };
// Lay a family over a shape. `press` turns light into nib width.
export const lay = (s: Shape, fam: Family, f: F, press: (v: number) => number, color: string, o: Lay = {}) => {
  const { seed = 1, jit = 0.1, tint = 0, least = 0.45, rub = 0.05 } = o;
  fam.forEach((l, i) => {
    const m = even(l, 4.5), N = normals(m), j = (rnd(seed, i, 7) - 0.5) * jit, c = tint ? vary(color, (rnd(seed, i, 9) - 0.5) * tint) : color;
    let run: [P, P, number][] = [];
    const end = () => {
      if (run.length > 2) { const tip = (a: number, b: number): P => { const [p, , w] = run[a], q = run[b][0], l = hypot(p[0] - q[0], p[1] - q[1]) || 1, r = min(4, w), t: P = [p[0] + ((p[0] - q[0]) / l) * r, p[1] + ((p[1] - q[1]) / l) * r]; return s.sd(t[0], t[1]) > -1.6 ? t : p; }; fill([tip(0, 1), ...run.map(([p, n, w]): P => [p[0] + (n[0] * w) / 2, p[1] + (n[1] * w) / 2]), tip(run.length - 1, run.length - 2), ...run.reverse().map(([p, n, w]): P => [p[0] - (n[0] * w) / 2, p[1] - (n[1] * w) / 2])], c); }
      run = [];
    };
    m.forEach((q, k) => { const d = s.sd(q[0], q[1]), w = d <= 0 ? 0 : min(press(f(q[0], q[1]) + j + rub * noise(k / 6, i * 0.7, seed)), 2 * d + 3); if (w > least) run.push([q, N[k], w]); else end(); });
    end();
  });
};
export type Nib = { a?: number; b?: number; side?: number; belly?: number; low?: number };
// One pull of the brush. a and b are taper lengths, side puts the weight where the form turns from the light.
export const pull = (pts: Q[] | P[], w: number, color = INK, o: Nib = {}) => {
  const p = even(line(pts as Q[]), 3.2), N = normals(p), n = p.length - 1, { a = 0.3, b = 0.45, side = 0, belly = 0.3, low = 0.08 } = o, L: P[] = [], R: P[] = [], sd = floor(p[0][0] * 3 + p[0][1]);
  for (let i = 0; i <= n; i++) { const s = i / n; let k = min(1, a ? (s / a) ** 0.7 : 1) * min(1, b ? ((1 - s) / b) ** 0.8 : 1); k *= 1 - belly + belly * sin(PI * s) * 1.2; k *= 1 + 0.2 * noise(s * n * 0.09, sd, 5); if (side) k *= 0.45 + 1.0 * max(0, -side * (N[i][0] * LIGHT[0] + N[i][1] * LIGHT[1])); const h = (w * max(low, k)) / 2; L.push([p[i][0] + N[i][0] * h, p[i][1] + N[i][1] * h]); R.push([p[i][0] - N[i][0] * h, p[i][1] - N[i][1] * h]); }
  fill([...L, ...R.reverse()], color);
};
// Grow a shape outward, more on the side away from the light. This is the bold outer line.
const grow = (p: P[], w: number): P[] => {
  const m: P[] = [], out: P[] = [];
  for (const q of p) { const k = m.at(-1); if (!k || hypot(q[0] - k[0], q[1] - k[1]) > 0.8) m.push(q); }
  if (hypot(m[0][0] - m.at(-1)![0], m[0][1] - m.at(-1)![1]) < 0.8) m.pop();
  const n = m.length;
  const e = m.map((q, i): P => { const k = m[(i + 1) % n], l = hypot(k[0] - q[0], k[1] - q[1]) || 1; return [(k[1] - q[1]) / l, -(k[0] - q[0]) / l]; });
  const push = (q: P, d: P, k = 1) => { const h = w * k * (0.62 + 0.62 * max(0, -(d[0] * LIGHT[0] + d[1] * LIGHT[1]))) * (1 + 0.12 * noise(q[0] / 30, q[1] / 30, 8)); out.push([q[0] + d[0] * h, q[1] + d[1] * h]); };
  for (let i = 0; i < n; i++) { const a = e[(i + n - 1) % n], b = e[i], l = hypot(a[0] + b[0], a[1] + b[1]) || 1, c: P = [(a[0] + b[0]) / l, (a[1] + b[1]) / l], turn = a[0] * b[1] - a[1] * b[0]; if (turn > 0.35) { push(m[i], a); push(m[i], c, min(1.7, 2 / l)); push(m[i], b); } else push(m[i], c); }
  return out;
};
export type Look = {
  c: string | string[]; v?: F; h?: Family | number; // color or ramp, light, surface lines or an angle
  gap?: number; dark?: number; cross?: number | Family; w?: number; out?: number; seed?: number; lit?: number; mottle?: number; jit?: number; edge?: string; lines?: P[][]; // outline strokes, when they differ from the shape
};
// Block in, color, hatch and outline one form. Returns its outline for shadows and later marks.
export const form = (pts: Q[] | P[], o: Look): P[] => {
  const sp = spans(pts as Q[], true), P0 = loop(pts as Q[]), s = shape(P0), { gap = 4.6, dark = 0.52, w = 3.2, out = 7.5, seed = floor(s.box[0] + s.box[1] * 3), lit = 0.8, mottle = 0.09, jit = 0.09, edge = INK } = o;
  const C = typeof o.c === 'string' ? ramp(o.c) : o.c, v = o.v ?? (() => 0.62), deg = typeof o.h === 'number' ? o.h : 125, fam = Array.isArray(o.h) ? o.h : ruled(deg, gap, s.box);
  const wide = Array.isArray(o.h) ? o.h : ruled(deg, 7, s.box), W = Array.isArray(o.h) ? gap * 1.5 : 10;
  if (out) fill(grow(s.p, out), edge, true);
  fill(s.p, C[1]);
  if (mottle) lay(s, wide, (x, y) => noise(x / 26, y / 26, seed) + 0.1, (t) => (t > 0.05 ? W * min(1, t * 2.5) : 0), blend(C[1], C[0], 0.2), { seed, tint: mottle * 2, jit: jit * 4 });
  lay(s, wide, v, (t) => W * step(0.62, 0.46, t), C[2], { seed: seed + 1, tint: mottle, jit });
  lay(s, wide, v, (t) => W * step(0.36, 0.22, t), C[3], { seed: seed + 2, tint: mottle, jit });
  lay(s, wide, v, (t) => W * 0.8 * step(lit, lit + 0.16, t), C[0], { seed: seed + 3, tint: mottle, jit });
  if (dark) {
    lay(s, fam, v, (t) => gap * 1.22 * cap((dark - t) / (dark * 0.9)) ** 1.2, edge, { seed: seed + 4, jit });
    if (o.cross !== undefined) lay(s, Array.isArray(o.cross) ? o.cross : ruled(o.cross, gap * 1.15, s.box), v, (t) => gap * 0.8 * cap((dark * 0.62 - t) / (dark * 0.6)), edge, { seed: seed + 5, jit: 0.1 });
  }
  // Light bounced back from the ground, held just inside the shadow edge.
  if (out > 7) {
    const m = even([...s.p, s.p[0]], 4), N = normals(m); let L: P[] = [], R: P[] = [];
    const end = () => { if (L.length > 5) fill([...L, ...R.reverse()], blend(C[2], '#8f9ccc', 0.42)); L = []; R = []; };
    m.forEach((q, i) => { const k = step(0.5, 0.92, -(N[i][0] * LIGHT[0] + N[i][1] * LIGHT[1]) + 0.1 * noise(i / 7, seed, 6)) * 3; if (k > 0.3) { const a = 4.6, b = a + k; L.push([q[0] - N[i][0] * a, q[1] - N[i][1] * a]); R.push([q[0] - N[i][0] * b, q[1] - N[i][1] * b]); } else end(); });
    end();
  }
  if (w) for (const q of o.lines ?? sp) { const sm = s.p === P0 || o.lines ? 1 : -1; pull(q, w, edge, { a: 0, b: 0, side: sm, belly: 0.1, low: 0.3 }); }
  return s.p;
};
// Short tapered cuts that carry a black into the light.
export const feather = (A: Q[], B: Q[], n: number, w: number, color = INK, seed = 1, bow = 0) => { const a = even(line(A), 3), b = even(line(B), 3); for (let i = 0; i < n; i++) { const u = (i + 0.3 + 0.4 * rnd(seed, i)) / n, p = along(a, u), q = lerp(p, along(b, u), 0.45 + 0.55 * rnd(seed, i, 2)), m = lerp(p, q, 0.5); pull([p, [m[0] - (q[1] - p[1]) * bow, m[1] + (q[0] - p[0]) * bow], q], w * (0.7 + 0.6 * rnd(seed, i, 3)), color, { a: 0, b: 0.95, belly: 0 }); } };
// Specks kept inside a shape.
export const grit = (p: P[], n: number, r: number, color: string, seed = 1, where: F = () => 1) => { const s = shape(p); for (let i = 0; i < n; i++) { const x = mix(s.box[0], s.box[2], rnd(seed, i)), y = mix(s.box[1], s.box[3], rnd(seed, i, 2)), k = r * (0.35 + rnd(seed, i, 3) ** 2); if (s.sd(x, y) > k * 1.4 && rnd(seed, i, 4) < where(x, y)) fill(oval(x, y, k * (1 + 0.6 * rnd(seed, i, 5)), k, rnd(seed, i, 6) * 180, 7), color); } };
// A crack: a jagged pull with side branches.
export const crack = (a: P, b: P, w: number, seed = 1, color = INK, wild = 0.16) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(3, Math.round(l / 13)), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, p: Q[] = Array.from({ length: n + 1 }, (_, i) => { const q = lerp(a, b, i / n), k = i && i < n ? (rnd(seed, i) - 0.5) * l * wild : 0; return [q[0] + nx * k, q[1] + ny * k, 1]; }); pull(p, w, color, { a: 0, b: 0.9, belly: 0 }); for (let i = 1; i < n; i++) if (rnd(seed, i, 2) > 0.5) { const s = rnd(seed, i, 3) > 0.5 ? 1 : -1, r = l * 0.16 * (0.5 + rnd(seed, i, 4)), q = p[i]; pull([[q[0], q[1]], [q[0] + nx * s * r + (b[0] - a[0]) / l * r * 0.7, q[1] + ny * s * r + (b[1] - a[1]) / l * r * 0.7]], w * 0.6, color, { a: 0, b: 1, belly: 0 }); } };
export const rivet = (x: number, y: number, r: number, c: string | string[]) => { form(oval(x, y, r, r, 0, 18), { c, v: ball(x, y, r), gap: 3, w: 1.8, out: 0, mottle: 0 }); pull([[x - r * 0.5, y - r * 0.1], [x - r * 0.1, y - r * 0.5]], r * 0.35, STRAW, { a: 0.2, b: 0.2 }); };
// A tube as a form, hatched around its girth.
export const limb = (t: ReturnType<typeof tube>, o: Look, bow = 0.25) => { const n = t.left.length - 1; const e = t.m[n], b = t.m[n - 2], l = hypot(e[0] - b[0], e[1] - b[1]) || 1, tip: Q[] = t.R[n] < 3.2 ? [[e[0] + ((e[0] - b[0]) / l) * 7, e[1] + ((e[1] - b[1]) / l) * 7, 1]] : []; return form([...t.left.map((q, i): Q => (i === 0 || (i === n && !tip.length) ? [q[0], q[1], 1] : q)), ...tip, ...[...t.right].reverse().map((q, i): Q => ((i === 0 && !tip.length) || i === n ? [q[0], q[1], 1] : q))], { v: snake(t), h: between(t.left, t.right, o.gap ?? 4.6, bow), jit: 0.05, mottle: 0.05, ...o }); };
// An uneven patch: flaked paint, rust, a stain.
export const patch = (cx: number, cy: number, rx: number, ry: number, seed: number, rag = 0.35, deg = 0, n = 15): Q[] => { const c = cos(deg * PI / 180), s = sin(deg * PI / 180); return Array.from({ length: n }, (_, i): Q => { const a = (i / n) * TAU, k = 1 - rag + 2 * rag * rnd(seed, i), x = cos(a) * rx * k, y = sin(a) * ry * k; return rnd(seed, i, 3) > 0.45 ? [cx + x * c - y * s, cy + x * s + y * c, 1] : [cx + x * c - y * s, cy + x * s + y * c]; }); };
// A closed ring of tube: rims, links, coils.
export const hoop = (cx: number, cy: number, rx: number, ry: number, r: number, deg: number, o: Look, bow = 0.25) => {
  const c = cos(deg * PI / 180), s = sin(deg * PI / 180), n = max(20, Math.round((rx + ry) / 3)), at = (a: number, k: number): P => { const x = cos(a) * rx, y = sin(a) * ry, l = hypot(cos(a) * ry, sin(a) * rx) || 1, u = x + (cos(a) * ry / l) * k, v = y + (sin(a) * rx / l) * k; return [cx + u * c - v * s, cy + u * s + v * c]; };
  const row = (k: number) => Array.from({ length: n + 1 }, (_, i) => at(-PI / 2 - 0.02 + (i / n) * TAU, k)), a = row(r), b = row(-r), m = row(0);
  form([...a, ...[...b].reverse()], { jit: 0.05, mottle: 0.05, v: snake({ m, R: m.map(() => r) }), h: between(a, b, o.gap ?? 4.6, bow), lines: [a, [...b].reverse()], ...o });
  return { left: a, right: b, m };
};
export const solid = (p: Q[] | P[], color = INK) => fill(loop(p as Q[]), color);
export const flat = (c: string) => ({ c: [c, c, c, c], v: () => 1, dark: 0, w: 0, out: 0, mottle: 0, lit: 2 }) as Look;
