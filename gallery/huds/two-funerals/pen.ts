// A pen-and-ink kit. Every mark is a filled ribbon, so weight can change along its length,
// and shading is only ever lines: they swell until they touch, and that is where black begins.
export type P = [number, number];
export type Stroke = { d: string; color: string; width: number; pass: number; brush?: object };
export const { sin, cos, abs, min, max, floor, hypot, round, PI, atan2, sqrt } = Math;
export const W = 1920, H = 1080;
export const cap = (t: number, a = 0, b = 1) => max(a, min(b, t));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (a: number, b: number, x: number) => { const t = cap((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: P, b: P, t: number): P => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
export const dist = (a: P, b: P) => hypot(a[0] - b[0], a[1] - b[1]);
export const rnd = (...n: number[]) => {
  let h = 2166136261;
  for (const v of n) { h = Math.imul(h ^ (floor(v * 1013) | 0), 16777619); h ^= h >>> 13; }
  h = Math.imul(h ^ (h >>> 16), 0x5bd1e995);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
export const noise = (x: number, y: number, s = 0) => {
  const i = floor(x), j = floor(y), u = ease(0, 1, x - i), v = ease(0, 1, y - j);
  return mix(mix(rnd(i, j, s), rnd(i + 1, j, s), u), mix(rnd(i, j + 1, s), rnd(i + 1, j + 1, s), u), v);
};

export const strokes: Stroke[] = [];
export const put = (d: string, color: string) => { if (d) strokes.push({ d, color, width: 0, pass: 1 }); };
// Move and scale everything drawn since a mark, around a fixed point.
export const place = (from: number, c: P, k: number, dx = 0, dy = 0) => {
  for (let i = from; i < strokes.length; i++) strokes[i].d = strokes[i].d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => (c[0] + (x - c[0]) * k + dx).toFixed(2) + ' ' + (c[1] + (y - c[1]) * k + dy).toFixed(2));
};
export const path = (p: P[]) => 'M' + p.map((q) => q[0].toFixed(2) + ' ' + q[1].toFixed(2)).join('L') + 'Z';
export const fill = (p: P[], color: string) => put(path(p), color);

// A smooth line through hand-placed points. A repeated point makes a corner.
export const curve = (p: P[], closed = false, res = 10): P[] => {
  const n = p.length, out: P[] = [];
  if (n < 3) return n === 2 ? Array.from({ length: res + 1 }, (_, i) => lerp(p[0], p[1], i / res)) : p;
  const at = (i: number) => closed ? p[((i % n) + n) % n] : p[cap(i, 0, n - 1)];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    if (b[0] === c[0] && b[1] === c[1]) continue;
    const l1 = sqrt(dist(a, b)), l2 = sqrt(dist(b, c)), l3 = sqrt(dist(c, d));
    const tan = (k: 0 | 1): P => [
      l1 ? l2 * ((b[k] - a[k]) / l1 - (c[k] - a[k]) / (l1 + l2) + (c[k] - b[k]) / l2) : c[k] - b[k],
      l3 ? l2 * ((c[k] - b[k]) / l2 - (d[k] - b[k]) / (l2 + l3) + (d[k] - c[k]) / l3) : c[k] - b[k]];
    const [x1, x2] = tan(0), [y1, y2] = tan(1);
    for (let j = 0; j < res; j++) {
      const t = j / res, t2 = t * t, t3 = t2 * t, h1 = 2 * t3 - 3 * t2 + 1, h2 = t3 - 2 * t2 + t, h3 = 3 * t2 - 2 * t3, h4 = t3 - t2;
      out.push([h1 * b[0] + h2 * x1 + h3 * c[0] + h4 * x2, h1 * b[1] + h2 * y1 + h3 * c[1] + h4 * y2]);
    }
  }
  if (!closed) out.push(p[n - 1]);
  return out;
};
export const even = (p: P[], step = 3): P[] => {
  const L = [0];
  for (let i = 1; i < p.length; i++) L.push(L[i - 1] + dist(p[i], p[i - 1]));
  const T = L[L.length - 1], n = max(6, round(T / step)), out: P[] = [];
  let k = 0;
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * T;
    while (k < p.length - 2 && L[k + 1] < s) k++;
    out.push(lerp(p[k], p[k + 1], cap((s - L[k]) / (L[k + 1] - L[k] || 1))));
  }
  return out;
};
export const normals = (p: P[]): P[] => p.map((_, i) => {
  const a = p[max(0, i - 1)], b = p[min(p.length - 1, i + 1)], l = dist(a, b) || 1;
  return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
});
export const pick = (p: P[], u: number): P => { const x = cap(u) * (p.length - 1), i = min(p.length - 2, floor(x)); return lerp(p[i], p[i + 1], x - i); };

// The ribbon between two pressures. Always wound the same way, so many can share one path.
const ribbon = (p: P[], half: number[]) => {
  const N = normals(p), L: P[] = [], R: P[] = [];
  for (let i = 0; i < p.length; i++) {
    L.push([p[i][0] + N[i][0] * half[i], p[i][1] + N[i][1] * half[i]]);
    R.push([p[i][0] - N[i][0] * half[i], p[i][1] - N[i][1] * half[i]]);
  }
  return path([...L, ...R.reverse()]);
};
const LIGHT: P = [-0.62, -0.78]; // up and to the left
export type Nib = { a?: number; b?: number; seed?: number; side?: number; raw?: boolean; belly?: number; shake?: number };
// One pull of a flexible nib. a and b are taper lengths, side adds weight on the edge facing away from the light.
export const lineD = (pts: P[], w: number, o: Nib = {}) => {
  const { a = 0.3, b = 0.45, seed = pts[0][0] * 0.13 + pts[0][1] * 0.37, side = 0, belly = 0.3, shake = 0.5 } = o;
  const p = even(o.raw ? pts : curve(pts), 2.6), n = p.length - 1, N = normals(p), half: number[] = [];
  const q = p.map((v, i): P => {
    const k = (noise(i * 0.09, seed, 3) - 0.5) * 2 * shake * min(1, w / 2.2 + 0.3);
    return [v[0] + N[i][0] * k, v[1] + N[i][1] * k];
  });
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    let k = min(1, a ? (s / a) ** 0.8 : 1) * min(1, b ? ((1 - s) / b) ** 0.85 : 1);
    k *= 1 - belly + belly * 1.35 * sin(PI * s);
    k *= 0.86 + 0.32 * noise(i * 0.05, seed, 9);
    if (side) k *= 0.42 + 1.05 * max(0, -side * (N[i][0] * LIGHT[0] + N[i][1] * LIGHT[1])) ** 1.1;
    half.push(max(0.28, (w * k) / 2));
  }
  return ribbon(q, half);
};
export const line = (pts: P[], w: number, color: string, o: Nib = {}) => put(lineD(pts, w, o), color);
// A closed contour made of several overlapping pulls, heavier in the shade, thin or missing in the light.
export const contour = (pts: P[], w: number, color: string, o: { raw?: boolean; lift?: number; seed?: number; lo?: number } = {}) => {
  const { lift = 0.15, seed = 1, lo = 0.3 } = o;
  const p = even(o.raw ? [...pts, pts[0]] : [...curve(pts, true), curve(pts, true)[0]], 2.6), n = p.length, N = normals(p);
  let ar = 0;
  for (let i = 0; i < n - 1; i++) ar += p[i][0] * p[i + 1][1] - p[i + 1][0] * p[i][1];
  const s = ar > 0 ? 1 : -1, half: number[] = [];
  for (let i = 0; i < n; i++) {
    let sh = 0;
    for (let k = -4; k <= 4; k++) { const m = N[(i + k + n) % n]; sh += max(0, -s * (m[0] * LIGHT[0] + m[1] * LIGHT[1])) / 9; }
    const e = noise(i * 0.022, seed, 5), gone = sh < 0.12 && e < lift ? 0 : 1;
    half.push(gone * max(0.25, (w * (lo + 1.1 * sh ** 1.1) * (0.8 + 0.4 * noise(i * 0.05, seed, 6))) / 2));
  }
  put(ribbon(p, half), color);
};

// Where a form is on the page, so shading can stay inside it.
export class Mask {
  a = new Uint8Array(W * H); x0 = W; y0 = H; x1 = 0; y1 = 0;
  constructor(...polys: P[][]) { for (const p of polys) this.add(p); }
  add(p: P[], v = 1) {
    const ys = p.map((q) => q[1]), top = max(0, floor(min(...ys))), bot = min(H - 1, Math.ceil(max(...ys)));
    for (let y = top; y <= bot; y++) {
      const xs: number[] = [], yy = y + 0.5;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > yy !== p[j][1] > yy) xs.push(p[i][0] + ((yy - p[i][1]) / (p[j][1] - p[i][1])) * (p[j][0] - p[i][0]));
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const l = max(0, round(xs[i])), r = min(W, round(xs[i + 1]));
        if (r > l) { this.a.fill(v, y * W + l, y * W + r); if (v) { this.x0 = min(this.x0, l); this.x1 = max(this.x1, r); this.y0 = min(this.y0, y); this.y1 = max(this.y1, y); } }
      }
    }
    return this;
  }
  cut(...polys: P[][]) { for (const p of polys) this.add(p, 0); return this; }
  has(x: number, y: number) { return x >= 0 && y >= 0 && x < W && y < H && this.a[floor(y) * W + floor(x)] === 1; }
}

export type Field = (x: number, y: number) => number;
// Engraved shading. Lines run along an angle field, keep an even distance, and thicken with the tone.
export const flow = (m: Mask, ang: Field, tone: Field, color: string, o: { gap?: number; len?: number; seed?: number; full?: number; lo?: number; wander?: number } = {}) => {
  const { gap = 6, len = 130, seed = 1, full = 1.05, lo = 0.1, wander = 0.1 } = o, cell = gap, gw = Math.ceil(W / cell) + 2;
  const grid = new Map<number, number[]>(), pts: number[] = [];
  const near = (x: number, y: number, d: number, me: number) => {
    const cx = floor(x / cell), cy = floor(y / cell);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const k of grid.get((cy + j) * gw + cx + i) ?? [])
      if (pts[k + 2] !== me && hypot(pts[k] - x, pts[k + 1] - y) < d) return true;
    return false;
  };
  const seeds: [number, number, number][] = [];
  for (let y = m.y0; y <= m.y1; y += gap * 0.8) for (let x = m.x0; x <= m.x1; x += gap * 0.8) seeds.push([x + rnd(x, y, seed) * gap, y + rnd(y, x, seed) * gap, rnd(x, seed, y)]);
  seeds.sort((a, b) => a[2] - b[2]);
  let id = 0, d = '';
  for (const [sx, sy] of seeds) {
    if (!m.has(sx, sy)) continue;
    const me = ++id, bar = lo + 0.22 * rnd(me, seed, 4) ** 1.5, long = len * (0.45 + 0.8 * rnd(me, seed, 5));
    if (tone(sx, sy) < bar || near(sx, sy, gap * 0.86, me)) continue;
    const side = (s: number) => {
      const out: P[] = []; let x = sx, y = sy;
      for (let t = 0; t < long / 2; t += 2.6) {
        const a = ang(x, y) + (noise(x * 0.012, y * 0.012, seed + 7) - 0.5) * wander * 2;
        x += cos(a) * 2.6 * s; y += sin(a) * 2.6 * s;
        if (!m.has(x, y) || tone(x, y) < bar || near(x, y, gap * 0.52, me)) break;
        out.push([x, y]);
      }
      return out;
    };
    const p = [...side(-1).reverse(), [sx, sy] as P, ...side(1)], n = p.length - 1;
    if (n < 4) continue;
    for (const q of p) { const k = floor(q[1] / cell) * gw + floor(q[0] / cell), g = grid.get(k); if (g) g.push(pts.length); else grid.set(k, [pts.length]); pts.push(q[0], q[1], me); }
    const e = min(9, n * 0.4);
    d += ribbon(p, p.map((q, i) => max(0.24, (gap * full * cap(tone(q[0], q[1])) ** 1.25 * min(1, i / e) ** 0.7 * min(1, (n - i) / e) ** 0.7 * (0.85 + 0.3 * noise(i * 0.08, me, seed))) / 2)));
  }
  put(d, color);
};

// Strokes that start heavy on an edge and flick off it. The way folds, rims and fur are turned.
export const feather = (edge: P[], reach: number, color: string, o: { side?: number; gap?: number; w?: number; slant?: number; seed?: number; from?: number; to?: number; raw?: boolean; prof?: (u: number) => number; bow?: number; m?: Mask } = {}) => {
  const { side = 1, gap = 5, w = 2.4, slant = 0.5, seed = 1, from = 0, to = 1, bow = 0.12, prof = (u) => sin(PI * cap(u)) ** 0.6, m } = o;
  const p = even(o.raw ? edge : curve(edge), 2), N = normals(p), n = p.length - 1, cnt = max(2, round((n * 2 * (to - from)) / gap));
  let d = '';
  for (let i = 0; i < cnt; i++) {
    const u = mix(from, to, (i + 0.25 + 0.5 * rnd(seed, i)) / cnt), k = min(n, round(u * n)), l = reach * prof((u - from) / (to - from)) * (0.55 + 0.6 * rnd(seed, i, 2) ** 0.8);
    if (l < 3) continue;
    const nx = N[k][0] * side, ny = N[k][1] * side, tx = -N[k][1], ty = N[k][0], a: P = p[k];
    const e: P = [a[0] + (nx + tx * slant) * l, a[1] + (ny + ty * slant) * l], c: P = [mix(a[0], e[0], 0.5) + tx * l * bow, mix(a[1], e[1], 0.5) + ty * l * bow];
    let q = curve([a, c, e], false, 6);
    if (m) { const bad = q.findIndex((v) => !m.has(v[0], v[1])); if (bad >= 0) q = q.slice(0, bad); if (q.length < 4) continue; }
    d += lineD(q, w * (0.7 + 0.6 * rnd(seed, i, 3)), { a: 0.03, b: 0.95, belly: 0, raw: true, shake: 0.2 });
  }
  put(d, color);
};
// A crease in cloth: a wet black spindle with hatching pulled off one side.
export const fold = (pts: P[], w: number, reach: number, side: number, color: string, seed = 1, gap = 4.6, m?: Mask) => {
  line(pts, w, color, { a: 0.35, b: 0.7, belly: 0.5, seed });
  if (reach) feather(pts, reach, color, { side, gap, w: max(1.3, w * 0.42), seed, slant: 0.55, m });
};
export const spatter = (c: P, r: number, n: number, color: string, size = 2.4, seed = 1, sx = 1, sy = 1) => {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = rnd(seed, i) * PI * 2, q = r * rnd(seed, i, 1) ** 0.8, s = size * rnd(seed, i, 2) ** 3 + 0.35, x = c[0] + cos(a) * q * sx, y = c[1] + sin(a) * q * sy;
    d += path(Array.from({ length: 7 }, (_, k): P => [x + cos(k * 0.9) * s * (0.7 + 0.6 * rnd(seed, i, k)), y + sin(k * 0.9) * s * (0.7 + 0.6 * rnd(seed, i, k, 1))]));
  }
  put(d, color);
};
// Roughen a hand-placed outline so nothing is ruler straight.
export const rough = (p: P[], amp: number, seed = 1, step = 5, raw = false): P[] => {
  const q = even(raw ? [...p, p[0]] : curve(p, true), step); q.pop();
  const N = normals(q);
  return q.map((v, i): P => { const k = (noise(i * 0.6, seed, 2) - 0.5) * 2 * amp; return [v[0] + N[i][0] * k, v[1] + N[i][1] * k]; });
};
