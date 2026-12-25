// A small brush-and-ink kit: every mark is a filled shape whose edges are the two sides of a nib.
export type P = [number, number];
export type Stroke = { d: string; color: string; width: number; keep: boolean; pass: number };
export const { sin, cos, abs, min, max, floor, hypot, round, PI, atan2, sqrt, acos } = Math, TAU = PI * 2;
export const cap = (t: number, a = 0, b = 1) => max(a, min(b, t));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (a: number, b: number, x: number) => { const t = cap((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mod = (a: number, n: number) => ((a % n) + n) % n;
export const lerp = (a: P, b: P, t: number): P => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
export const rnd = (...n: number[]) => { let h = 2166136261; for (const v of n) { h = Math.imul(h ^ (floor(v * 1013) | 0), 16777619); h ^= h >>> 13; } h = Math.imul(h ^ (h >>> 16), 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

export let strokes: Stroke[] = [];
export const reset = () => { strokes = []; };
export const put = (d: string, color: string) => { if (d) strokes.push({ d, color, width: 0, keep: true, pass: 1 }); };
export const trace = (p: P[]) => { let s = ''; for (let i = 0; i < p.length; i++) s += (i ? 'L' : 'M') + p[i][0].toFixed(2) + ' ' + p[i][1].toFixed(2); return s + 'Z'; };
export const fill = (p: P[], color: string) => { if (p.length < 3) return; if (p.some((q) => !(abs(q[0]) + abs(q[1]) < 1e6))) throw new Error('bad point in ' + color); let l = 1e9, r = -1e9; for (const q of p) { l = min(l, q[0]); r = max(r, q[0]); } if (r < -60 || l > 1660) return; put(trace(p), color); };

// Smooth curve through hand-placed points.
export const curve = (p: P[], closed = false, res = 10): P[] => {
  const n = p.length, out: P[] = []; if (n < 3) return n === 2 ? Array.from({ length: res + 1 }, (_, i) => lerp(p[0], p[1], i / res)) : p;
  const at = (i: number) => (closed ? p[mod(i, n)] : p[cap(i, 0, n - 1)]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), l1 = sqrt(hypot(b[0] - a[0], b[1] - a[1])) || 1, l2 = sqrt(hypot(c[0] - b[0], c[1] - b[1])) || 1, l3 = sqrt(hypot(d[0] - c[0], d[1] - c[1])) || 1;
    const m = (k: 0 | 1): [number, number] => { // centripetal tangents keep tight bends free of loops
      const t1 = l2 * ((b[k] - a[k]) / l1 - (c[k] - a[k]) / (l1 + l2) + (c[k] - b[k]) / l2), t2 = l2 * ((c[k] - b[k]) / l2 - (d[k] - b[k]) / (l2 + l3) + (d[k] - c[k]) / l3);
      return [t1, t2];
    };
    const [x1, x2] = m(0), [y1, y2] = m(1);
    for (let j = 0; j < res; j++) { const t = j / res, t2 = t * t, t3 = t2 * t, h1 = 2 * t3 - 3 * t2 + 1, h2 = t3 - 2 * t2 + t, h3 = -2 * t3 + 3 * t2, h4 = t3 - t2; out.push([h1 * b[0] + h2 * x1 + h3 * c[0] + h4 * x2, h1 * b[1] + h2 * y1 + h3 * c[1] + h4 * y2]); }
  }
  if (!closed) out.push(p[n - 1]); return out;
};
// Even spacing along a path, so weight never bunches at the control points.
export const even = (p: P[], step = 4): P[] => {
  const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const T = L[L.length - 1], n = max(16, round(T / step)), out: P[] = []; let k = 0;
  for (let i = 0; i <= n; i++) { const s = (i / n) * T; while (k < p.length - 2 && L[k + 1] < s) k++; out.push(lerp(p[k], p[k + 1], cap((s - L[k]) / (L[k + 1] - L[k] || 1)))); }
  return out;
};
export const normals = (p: P[]): P[] => p.map((_, i) => { const a = p[max(0, i - 1)], b = p[min(p.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });

type Nib = { a?: number; b?: number; side?: number; belly?: number; seed?: number; raw?: boolean; least?: number };
const SHADE: P = [-.55, .835]; // light falls from the upper right, so lines swell on the lower left
// One brush stroke. a and b are the taper lengths, side turns on shadow-side weight, belly presses the middle.
export const ink = (pts: P[], w: number, color: string, o: Nib = {}) => {
  const p = even(o.raw ? pts : curve(pts), 3.5), n = p.length - 1, N = normals(p), { a = .3, b = .45, side = 0, belly = .25, seed = 0, least = .06 } = o, L: P[] = [], R: P[] = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n; let k = min(1, a ? (s / a) ** .75 : 1) * min(1, b ? ((1 - s) / b) ** .8 : 1);
    k *= 1 - belly + belly * sin(PI * s) * 1.3; k *= 1 + .14 * sin(s * 9 + seed * 5.1) * sin(s * 4.3 + seed);
    if (side) k *= .5 + .95 * max(0, side * (N[i][0] * SHADE[0] + N[i][1] * SHADE[1])) ** 1.2;
    const h = (w * max(least, k)) / 2; L.push([p[i][0] + N[i][0] * h, p[i][1] + N[i][1] * h]); R.push([p[i][0] - N[i][0] * h, p[i][1] - N[i][1] * h]);
  }
  fill([...L, ...R.reverse()], color);
};
// Closed contour, clockwise on screen, heavy on the shadow side and thin where light hits.
export const outline = (pts: P[], w: number, color: string, lo = .4, raw = false) => {
  const p = even(raw ? [...pts, pts[0]] : [...curve(pts, true), pts[0]], 3.5); p.pop(); const n = p.length, out: P[] = [], inn: P[] = [], K: number[] = [], Ns: P[] = [];
  for (let i = 0; i < n; i++) { const a = p[mod(i - 1, n)], b = p[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, N: P = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; Ns.push(N); K.push(lo + (1.35 - lo) * max(0, N[0] * SHADE[0] + N[1] * SHADE[1]) ** 1.1); }
  for (let i = 0; i <= n; i++) { const j = i % n; let k = 0; for (let q = -4; q <= 4; q++) k += K[mod(j + q, n)] / 9; const h = w * k, N = Ns[j]; out.push([p[j][0] + N[0] * h * .7, p[j][1] + N[1] * h * .7]); inn.push([p[j][0] - N[0] * h * .3, p[j][1] - N[1] * h * .3]); }
  fill([...out, ...inn.reverse()], color);
};
export const shape = (pts: P[], color: string, w: number, line: string, lo = .4, raw = false) => { fill(raw ? pts : curve(pts, true), color); if (w) outline(pts, w, line, lo, raw); };
// Tapered cuts laid from one curve toward another.
export const hatch = (A: P[], B: P[], n: number, w: number, color: string, o: { from?: number; to?: number; bow?: number; seed?: number; reach?: number } = {}) => {
  const { from = 0, to = 1, bow = 0, seed = 1, reach = 1 } = o, a = even(A, 3), b = even(B, 3), pick = (p: P[], u: number) => { const x = cap(u) * (p.length - 1), i = min(p.length - 2, floor(x)); return lerp(p[i], p[i + 1], x - i); };
  for (let i = 0; i < n; i++) { const u = mix(from, to, (i + .5) / n), p = pick(a, u), q = lerp(p, pick(b, u), reach * (.62 + .38 * rnd(seed, i))), m = lerp(p, q, .5), dx = q[0] - p[0], dy = q[1] - p[1]; ink([p, [m[0] - dy * bow, m[1] + dx * bow], q], w * (.75 + .5 * rnd(seed, i, 2)), color, { a: .06, b: .85, belly: 0 }); }
};
export type Frame = { o: P; a: number };
export const on = (f: Frame, x: number, y: number): P => { const c = cos(f.a), s = sin(f.a); return [f.o[0] + x * c - y * s, f.o[1] + x * s + y * c]; };
// Two bones to a target. bend picks the side the joint points to.
export const reach = (a: P, t: P, l1: number, l2: number, bend: number): { j: P; e: P; a1: number; a2: number } => {
  const dx = t[0] - a[0], dy = t[1] - a[1], d = cap(hypot(dx, dy), abs(l1 - l2) + 2, (l1 + l2) * .999), base = atan2(dy, dx), k = acos(cap((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), a1 = base - bend * k, j: P = [a[0] + cos(a1) * l1, a[1] + sin(a1) * l1], e: P = [a[0] + cos(base) * d, a[1] + sin(base) * d];
  return { j, e, a1, a2: atan2(e[1] - j[1], e[0] - j[0]) };
};
// A smooth periodic track through [phase, ...values] keys.
export const track = (keys: number[][], q: number): number[] => {
  const n = keys.length, t = mod(q - keys[0][0], 1) + keys[0][0]; let i = 0; while (i < n - 1 && keys[i + 1][0] <= t) i++;
  const K = (j: number) => { const k = keys[mod(j, n)]; return [k[0] + floor(j / n), ...k.slice(1)]; }, a = K(i - 1), b = K(i), c = K(i + 1), d = K(i + 2), h = c[0] - b[0], u = (t - b[0]) / h;
  return b.slice(1).map((_, m) => { const k = m + 1, s = (c[k] - b[k]) / h, s0 = (b[k] - a[k]) / (b[0] - a[0]), s1 = (d[k] - c[k]) / (d[0] - c[0]), m1 = (s0 * h + s * (b[0] - a[0])) / (h + b[0] - a[0]), m2 = (s1 * h + s * (d[0] - c[0])) / (h + d[0] - c[0]), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * h * m1 + (3 * u2 - 2 * u3) * c[k] + (u3 - u2) * h * m2; });
};
// Flesh or plate around a bent chain of bones. Each station is [bone, along, front, back].
export const limb = (J: P[], st: number[][]): { front: P[]; back: P[] } => {
  const dir = J.slice(1).map((p, i) => { const l = hypot(p[0] - J[i][0], p[1] - J[i][1]) || 1; return [(p[0] - J[i][0]) / l, (p[1] - J[i][1]) / l] as P; }), front: P[] = [], back: P[] = [];
  for (const [b, t, f, k] of st) {
    const p = lerp(J[b], J[b + 1], t), blendTo = t < .3 ? b - 1 : t > .7 ? b + 1 : b, w = t < .3 ? .5 * (1 - t / .3) : t > .7 ? .5 * ((t - .7) / .3) : 0, o = dir[cap(blendTo, 0, dir.length - 1)], d = dir[b], x = mix(d[0], o[0], w), y = mix(d[1], o[1], w), l = hypot(x, y) || 1, n: P = [y / l, -x / l];
    front.push([p[0] + n[0] * f, p[1] + n[1] * f]); back.push([p[0] - n[0] * k, p[1] - n[1] * k]);
  }
  return { front, back };
};
// Keep the part of a polygon on one side of the line through c with normal n.
export const cut = (p: P[], c: P, n: P): P[] => { const d = p.map((q) => (q[0] - c[0]) * n[0] + (q[1] - c[1]) * n[1]), out: P[] = []; for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; if (d[i] >= 0) out.push(p[i]); if (d[i] >= 0 !== d[j] >= 0) out.push(lerp(p[i], p[j], d[i] / (d[i] - d[j]))); } return out; };
