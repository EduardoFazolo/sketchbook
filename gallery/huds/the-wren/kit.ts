// The Wren: shared tools. One stroke list, one seeded random stream, one transform, one lamp.
export type Pt = [number, number];
type Tip = 'flat' | 'round' | 'filbert' | 'fan' | 'bristle' | 'leaf' | 'glow' | 'mist' | 'glitter' | 'ripple';
export type Brush = { tip: Tip; load?: number; dry?: number; mix?: number; variation?: number; clip?: string };
export type Stroke = { d: string; color: string; width: number; keep: boolean; pass: number; brush?: Brush };
export const W = 1920, H = 1080;
export const strokes: Stroke[] = [];
const state = { pass: 1, m: [1, 0, 0, 1, 0, 0] };
export const layer = (n: number) => { state.pass = n; };

let seed = 2380;
export const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), seed | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
export const vary = (a: number) => (rnd() * 2 - 1) * a;
export const cap = (t: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, t));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (a: number, b: number, x: number) => { const t = cap((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rad = Math.PI / 180;

// ---- color
export const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const hex = (c: number[]) => '#' + c.map((v) => Math.round(cap(v, 0, 255)).toString(16).padStart(2, '0')).join('');
export const mix = (a: string, b: string, t: number) => { const p = rgb(a), q = rgb(b), k = cap(t); return hex(p.map((v, i) => lerp(v, q[i], k))); };
export const ramp = (t: number, ...c: string[]) => { const p = cap(t) * (c.length - 1), i = Math.min(c.length - 2, Math.floor(p)); return mix(c[i], c[i + 1], p - i); };

// The cabin is lit by the chart lamp on the right, the sea in the window and whichever warning lamp is on.
export const LAMP: Pt = [1735, 690], RED: Pt = [728, 852];
export function lit(base: string, x: number, y: number, facing = 1) {
  const b = rgb(base);
  const key = 1.75 * facing / (1 + (Math.hypot(x - LAMP[0], (y - LAMP[1]) * 1.15) / 520) ** 2);
  const fill = 0.42 * facing * Math.exp(-(((x - 960) / 560) ** 2) - ((y - 930) / 330) ** 2);
  // A small reading light over the orders on the left.
  const note = 0.62 * facing / (1 + (Math.hypot(x - 170, (y - 770) * 0.9) / 215) ** 2.6);
  const sea = 0.2 * Math.exp(-(((x - 760) / 760) ** 2) - ((y - 520) / 330) ** 2);
  const red = 0.55 / (1 + (Math.hypot(x - RED[0], y - RED[1]) / 92) ** 2.4);
  const L = [0.2 + key + fill + note + sea * 0.35 + red * 1.5, 0.17 + note * 0.74 + key * 0.69 + fill * 0.64 + sea * 1.05 + red * 0.16, 0.21 + note * 0.48 + key * 0.37 + fill * 0.36 + sea * 1.25 + red * 0.14];
  // Bright paint rolls off instead of clipping.
  return hex(b.map((v, i) => { const u = (v / 255) * L[i]; return 255 * (u < 0.7 ? u : 0.7 + 0.3 * (1 - Math.exp(-(u - 0.7) / 0.3))); }));
}

// ---- transform
export const T = ([x, y]: Pt): Pt => { const m = state.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; };
export const size = () => { const m = state.m; return Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])); };
export function within(m: number[], f: () => void) {
  const a = state.m;
  state.m = [a[0] * m[0] + a[2] * m[1], a[1] * m[0] + a[3] * m[1], a[0] * m[2] + a[2] * m[3], a[1] * m[2] + a[3] * m[3], a[0] * m[4] + a[2] * m[5] + a[4], a[1] * m[4] + a[3] * m[5] + a[5]];
  f();
  state.m = a;
}
export const turned = (x: number, y: number, deg: number, f: () => void, k = 1) => { const c = Math.cos(deg * rad) * k, s = Math.sin(deg * rad) * k; within([c, s, -s, c, x, y], f); };

// ---- marks
const out = (p: Pt) => { const q = T(p); return q[0].toFixed(1) + ' ' + q[1].toFixed(1); };
const push = (d: string, color: string, width: number, brush?: Brush) => strokes.push({ d, color, width, keep: true, pass: state.pass, ...(brush && { brush }) });
const ringArea = (p: Pt[]) => { let a = 0; for (let i = 0, k = p.length - 1; i < p.length; k = i++) a += p[k][0] * p[i][1] - p[i][0] * p[k][1]; return a; };
export const closedPath = (p: Pt[]) => 'M' + p.map(out).join('L') + 'Z';
export const fill = (color: string, ...rings: Pt[][]) => push(rings.map(closedPath).join(''), color, 0);
// The first ring is solid and the rest are holes in it.
export const holed = (color: string, solid: Pt[], ...holes: Pt[][]) => {
  const w = Math.sign(ringArea(solid));
  fill(color, solid, ...holes.map((h) => (Math.sign(ringArea(h)) === w ? h.slice().reverse() : h)));
};
export const brush = (pts: Pt[], width: number, color: string, tip: Tip = 'flat', load = 0.95, dry = 0.2, mixing = 0.05, variation = 0.25) =>
  push('M' + pts.map(out).join('L'), color, width * size(), { tip, load, dry, mix: mixing, variation });
export const soft = (tip: 'glow' | 'mist' | 'glitter', pts: Pt[], width: number, color: string, load: number, dry = 0.1, variation = 0, clip?: string) =>
  push('M' + (pts.length > 1 ? pts : [pts[0], [pts[0][0] + 0.6, pts[0][1]] as Pt]).map(out).join('L'), color, width * size(), { tip, load, dry, variation, ...(clip && { clip }) });
export const glow = (x: number, y: number, w: number, color: string, load: number, dry = 0.1, clip?: string) => soft('glow', [[x, y]], w, color, load, dry, 0, clip);
export const mist = (x: number, y: number, w: number, color: string, load: number, dry = 0.1, clip?: string) => soft('mist', [[x, y]], w, color, load, dry, 0, clip);

// ---- shapes
export const arc = (cx: number, cy: number, r: number, a0 = 0, a1 = 360, ry = r, n = Math.max(6, Math.ceil((Math.abs(a1 - a0) * Math.max(r, ry)) / 260))): Pt[] =>
  Array.from({ length: n + (Math.abs(a1 - a0) < 360 ? 1 : 0) }, (_, i) => { const a = (a0 + ((a1 - a0) * i) / n) * rad; return [cx + r * Math.cos(a), cy + ry * Math.sin(a)]; });
export const box = (x: number, y: number, w: number, h: number, r = 0): Pt[] => {
  if (!r) return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  return [...arc(x + w - r, y + r, r, -90, 0), ...arc(x + w - r, y + h - r, r, 0, 90), ...arc(x + r, y + h - r, r, 90, 180), ...arc(x + r, y + r, r, 180, 270)];
};
// A curve through its points.
export function curve(p: Pt[], closed = false, n = 8): Pt[] {
  const o: Pt[] = [], N = p.length, g = (i: number) => (closed ? p[(i + N) % N] : p[cap(i, 0, N - 1)]);
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      o.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)) as Pt);
    }
  }
  if (!closed) o.push(p[N - 1]);
  return o;
}
// A band of changing width along a line, as an outline.
export function band(p: Pt[], w: number | ((t: number) => number)): Pt[] {
  const L: Pt[] = [], R: Pt[] = [];
  p.forEach((q, i) => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const h = (typeof w === 'number' ? w : w(i / (p.length - 1))) / 2, nx = (-(b[1] - a[1]) / l) * h, ny = ((b[0] - a[0]) / l) * h;
    L.push([q[0] + nx, q[1] + ny]); R.push([q[0] - nx, q[1] - ny]);
  });
  return [...L, ...R.reverse()];
}
// An even line with round ends, exact enough for ticks and engraved letters.
export function rods(lines: Pt[][], w: number): Pt[][] {
  const r = w / 2, o: Pt[][] = [];
  for (const p of lines) for (let i = 0; i < Math.max(1, p.length - 1); i++) {
    const a = p[i], b = p[i + 1] ?? a, t = Math.atan2(b[1] - a[1], b[0] - a[0]) / rad;
    o.push([...arc(b[0], b[1], r, t - 90, t + 90, r, 5), ...arc(a[0], a[1], r, t + 90, t + 270, r, 5)]);
  }
  return o;
}
export const line = (color: string, w: number, ...lines: Pt[][]) => fill(color, ...rods(lines, w));
export const inside = (p: Pt[], x: number, y: number) => { let c = false; for (let i = 0, k = p.length - 1; i < p.length; k = i++) if (p[i][1] > y !== p[k][1] > y && x < ((p[k][0] - p[i][0]) * (y - p[i][1])) / (p[k][1] - p[i][1]) + p[i][0]) c = !c; return c; };

// Paint a surface: a flat ground, then short strokes that take their color from the light.
export function plane(poly: Pt[], base: string, o: { step?: number; w?: number; len?: number; dir?: number; facing?: (x: number, y: number) => number; vari?: number; tip?: Tip; dry?: number; wear?: number; holes?: Pt[][] } = {}) {
  const { step = 16, w = 20, len = 70, dir = 0, facing = () => 1, vari = 0.06, tip = 'flat', dry = 0.22, wear = 0.045, holes = [] } = o;
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  // The ground takes its color from the darkest corner, so gaps between strokes read as shadow.
  const grounds = [[x0, y0], [x1, y0], [x0, y1], [x1, y1], [(x0 + x1) / 2, (y0 + y1) / 2]].map(([x, y]) => { const q = T([x, y]); return lit(base, q[0], q[1], facing(x, y)); });
  holed(grounds.sort((a, b) => rgb(a)[1] - rgb(b)[1])[x1 - x0 < 320 ? 3 : 1], poly, ...holes);
  if (x1 - x0 >= 320) {
    const clip = closedPath(poly) + holes.map((h) => closedPath(Math.sign(ringArea(h)) === Math.sign(ringArea(poly)) ? h.slice().reverse() : h)).join('');
    for (let y = y0; y <= y1 + 40; y += 46) for (let x = x0; x <= x1 + 40; x += 46) { const q = T([x, y]); if (q[0] > -60 && q[0] < W + 60 && q[1] < H + 60) mist(x, y, 150, lit(base, q[0], q[1], 0.86 * facing(x, y)), 0.85, 0, clip); }
  }
  const c = Math.cos(dir * rad), s = Math.sin(dir * rad), ok = (x: number, y: number) => inside(poly, x, y) && !holes.some((h) => inside(h, x, y));
  const marks: [number, number][] = [];
  const up = Math.abs(s) > 0.7, sx = up ? step : len * 0.5, sy = up ? len * 0.5 : step;
  for (let y = y0; y <= y1; y += sy) for (let x = x0; x <= x1; x += sx) marks.push([x + vary(sx * 0.5), y + vary(sy * 0.5)]);
  for (const [x, y] of marks) {
    const L = len * (0.5 + rnd() * 0.7) / 2, m = w * 0.55;
    const ends: Pt[] = [[x - c * L, y - s * L], [x + c * L, y + s * L]];
    if (![[-1, -1], [-1, 1], [1, -1], [1, 1], [0, -1], [0, 1]].every(([u, v]) => ok(x + c * L * u - s * m * v, y + s * L * u + c * m * v))) continue;
    const q = T([x, y]);
    let col = lit(base, q[0], q[1], facing(x, y) * (1 + vary(wear)));
    if (rnd() < 0.12) col = mix(col, rnd() < 0.5 ? '#26313a' : '#a8743f', 0.1);
    brush(ends, w * (0.7 + rnd() * 0.5), col, tip, 0.9, dry, 0.12, vari);
  }
}
