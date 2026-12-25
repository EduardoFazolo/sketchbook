// Open Book. One outfit, front and side.
// Two flat wool covers, front and back, joined down each side by pleated silk pages.
// Heights live in one table (Y) and both views are drawn from it.
type P = [number, number, number?]; // the third value marks a corner
type XY = [number, number];
const W = 2700, H = 2900;
const strokes: any[] = [];

/* ---------- Small tools ---------- */
let seed = 90210;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), seed | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const jig = (a: number) => (rnd() * 2 - 1) * a;
const cap = (t: number, a = 0, b = 1) => Math.max(a, Math.min(b, t));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (a: number, b: number, x: number) => { const t = cap((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const f1 = (n: number) => n.toFixed(1);
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c: number[]) => '#' + c.map((v) => Math.round(cap(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const blend = (a: string, b: string, t: number) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => mix(v, q[i], cap(t)))); };
const alpha = (c: string, a: number) => c + Math.round(cap(a) * 255).toString(16).padStart(2, '0');
const ramp = (c: string[], t: number) => { const p = cap(t) * (c.length - 1), i = Math.min(c.length - 2, Math.floor(p)); return blend(c[i], c[i + 1], p - i); };
const raw = (p: XY[], color: string) => { if (p.length > 2) strokes.push({ d: 'M' + p.map((q) => f1(q[0]) + ' ' + f1(q[1])).join('L') + 'Z', color, width: 0, keep: true }); };

// Smooth curve through points. A point with a third value is a corner.
function spline(p: P[], closed = false): XY[] {
  const n = p.length, out: XY[] = [], at = (i: number) => (closed ? p[(i + n) % n] : p[cap(i, 0, n - 1)]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i), b = at(i + 1), len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const tan = (j: number): XY => { const q = at(j), u = at(j - 1), v = at(j + 1); const lu = Math.hypot(q[0] - u[0], q[1] - u[1]) || 1, lv = Math.hypot(v[0] - q[0], v[1] - q[1]) || 1, k = len / (lu + lv); return [(v[0] - u[0]) * k, (v[1] - u[1]) * k]; };
    const chord: XY = [b[0] - a[0], b[1] - a[1]];
    let ta = tan(i), tb = tan(i + 1);
    if (a[2]) ta = b[2] ? chord : [1.5 * chord[0] - tb[0] / 2, 1.5 * chord[1] - tb[1] / 2];
    if (b[2]) tb = a[2] ? chord : [1.5 * chord[0] - ta[0] / 2, 1.5 * chord[1] - ta[1] / 2];
    const m = Math.max(2, Math.ceil(len / 7));
    for (let k = 0; k < m; k++) { const t = k / m, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((c) => (2 * t3 - 3 * t2 + 1) * (a[c] as number) + (t3 - 2 * t2 + t) * ta[c] + (3 * t2 - 2 * t3) * (b[c] as number) + (t3 - t2) * tb[c]) as XY); }
  }
  if (!closed) out.push([p[n - 1][0], p[n - 1][1]]);
  return out;
}
const lengths = (p: XY[]) => { const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return l; };
function along(p: XY[]) { const l = lengths(p), all = l[l.length - 1]; return (t: number): [number, number, number, number] => { const d = cap(t) * all; let i = 1; while (i < l.length - 1 && l[i] < d) i++; const a = p[i - 1], b = p[i], f = (d - l[i - 1]) / (l[i] - l[i - 1] || 1), n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [mix(a[0], b[0], f), mix(a[1], b[1], f), (b[0] - a[0]) / n, (b[1] - a[1]) / n]; }; }
// x of a curve at a height. Used to hang one part on another.
const xAt = (p: XY[], y: number) => { for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i]; if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) return mix(a[0], b[0], (y - a[1]) / (b[1] - a[1])); } return p[y < p[0][1] ? 0 : p.length - 1][0]; };

// A pen line with a swelling, tapering body.
function ink(pts: P[] | XY[], w: number, color: string, o: { a?: number; b?: number; wob?: number; raw?: boolean; al?: number } = {}) {
  const line = o.raw ? (pts as XY[]) : spline(pts as P[]), at = along(line), len = lengths(line).pop()!, n = Math.max(4, Math.min(140, Math.ceil(len / 7)));
  const { a = 0.25, b = 0.2, wob = 0.22 } = o, ph = rnd() * 9, l: XY[] = [], r: XY[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, [x, y, dx, dy] = at(t); const k = (w / 2) * mix(a, 1, ease(0, 0.3, t)) * mix(b, 1, ease(0, 0.35, 1 - t)) * (1 + wob * Math.sin(ph + t * len * 0.021) + jig(0.05)); l.push([x - dy * k, y + dx * k]); r.push([x + dy * k, y - dx * k]); }
  raw(l.concat(r.reverse()), o.al === undefined ? color : alpha(color, o.al));
}
const dot = (x: number, y: number, r: number, c: string, ry = r) => raw(Array.from({ length: 22 }, (_, i): XY => [x + r * Math.cos(i * 0.2856), y + ry * Math.sin(i * 0.2856)]), c);

// An outline that is hairline toward the light and heavy away from it.
function rim(poly: XY[], w: number, color: string) {
  const len = lengths([...poly, poly[0]]).pop()!, at = along([...poly, poly[0]]), n = Math.min(420, Math.ceil(len / 7)); let turn = 0; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; turn += p[0] * q[1] - q[0] * p[1]; });
  const sg = turn > 0 ? 1 : -1, k: number[] = [], pts: number[][] = [];
  for (let i = 0; i < n; i++) { const p = at(i / n); pts.push(p); k.push(0.5 - 0.5 * ((p[3] * sg) * LIGHT[0] - (p[2] * sg) * LIGHT[1]) / 0.75); }
  const kk = k.map((_, i) => { let s = 0; for (let j = -3; j <= 3; j++) s += k[(i + j + n) % n]; return s / 7; });
  for (let from = 0; from < n; from += 60) { const l: XY[] = [], r: XY[] = []; for (let i = from; i <= Math.min(n, from + 60); i++) { const [x, y, dx, dy] = pts[i % n], h = (w / 2) * mix(0.32, 1.25, cap(kk[i % n])) * (1 + 0.16 * Math.sin(i * 0.31)); l.push([x - dy * h, y + dx * h]); r.push([x + dy * h, y - dx * h]); } raw(l.concat(r.reverse()), color); }
}

/* ---------- Cloth: a height map lit from the upper left, laid down in strokes ---------- */
type Fold = { p: P[]; w: number; a: number; w1?: number; skew?: number; in?: number; out?: number };
type Bump = { x: number; y: number; rx: number; ry: number; a: number };
type Dark = { p: P[]; w: number; a: number; w1?: number };
type Pass = { w: number; len: number; k: number; v?: number; al?: number; fuzz?: number };
type Cloth = { ramp: string[]; puff?: number; round?: number; folds?: Fold[]; bumps?: Bump[]; dark?: Dark[]; dir?: (x: number, y: number) => number; passes?: Pass[]; amb?: number; kd?: number; spec?: number; gloss?: number; steps?: number; tone?: (x: number, y: number, t: number) => number; step?: number; smooth?: boolean; edge?: string | null; ew?: number };
const LIGHT = (() => { const v = [-0.56, -0.5, 0.66], n = Math.hypot(...v); return v.map((x) => x / n); })();
const HALF = (() => { const v = [LIGHT[0], LIGHT[1], LIGHT[2] + 1], n = Math.hypot(...v); return v.map((x) => x / n); })();

function cloth(poly: XY[], o: Cloth) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const s = o.step ?? 2; x0 -= s * 2; y0 -= s * 2;
  const nx = Math.ceil((x1 - x0) / s) + 3, ny = Math.ceil((y1 - y0) / s) + 3, mask = new Uint8Array(nx * ny), hgt = new Float32Array(nx * ny), drk = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    const y = y0 + j * s, xs: [number, number][] = [];
    for (let i = 0, k = poly.length - 1; i < poly.length; k = i++) { const a = poly[k], b = poly[i]; if (a[1] > y !== b[1] > y) xs.push([a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), b[1] > a[1] ? 1 : -1]); }
    xs.sort((a, b) => a[0] - b[0]); let w = 0;
    for (let q = 0; q < xs.length - 1; q++) { w += xs[q][1]; if (w) for (let i = Math.max(0, Math.ceil((xs[q][0] - x0) / s)); i <= Math.min(nx - 1, Math.floor((xs[q + 1][0] - x0) / s)); i++) mask[j * nx + i] = 1; }
  }
  if (o.puff) { // a soap film pinned at the outline rounds any silhouette
    const u = new Float32Array(nx * ny), R = (o.round ?? 60) / s, c = 1 / (R * R);
    for (let it = 0; it < Math.min(260, 40 + R * 7); it++) for (let par = 0; par < 2; par++) for (let j = 1; j < ny - 1; j++) for (let i = 1 + ((j + par) & 1); i < nx - 1; i += 2) { const q = j * nx + i; if (mask[q]) { const v = (u[q - 1] + u[q + 1] + u[q - nx] + u[q + nx] + 2 * c) / (4 + c * 2); u[q] += 1.7 * (v - u[q]); } }
    for (let q = 0; q < u.length; q++) if (mask[q]) hgt[q] += o.puff * Math.sqrt(cap(u[q] * (2 - cap(u[q]))));
  }
  const stamp = (f: { p: P[]; w: number; w1?: number; skew?: number }, put: (q: number, d: number, t: number) => void) => {
    const line = spline(f.p), l = lengths(line), all = l[l.length - 1], best = new Map<number, [number, number]>(), wm = Math.max(f.w, f.w1 ?? 0) * 2.6;
    for (let k = 1; k < line.length; k++) {
      const a = line[k - 1], b = line[k], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, L = Math.sqrt(L2);
      for (let j = Math.max(0, Math.floor((Math.min(a[1], b[1]) - wm - y0) / s)); j <= Math.min(ny - 1, Math.ceil((Math.max(a[1], b[1]) + wm - y0) / s)); j++) for (let i = Math.max(0, Math.floor((Math.min(a[0], b[0]) - wm - x0) / s)); i <= Math.min(nx - 1, Math.ceil((Math.max(a[0], b[0]) + wm - x0) / s)); i++) {
        const q = j * nx + i; if (!mask[q]) continue;
        const x = x0 + i * s, y = y0 + j * s, t = cap(((x - a[0]) * dx + (y - a[1]) * dy) / L2), ex = x - a[0] - t * dx, ey = y - a[1] - t * dy, d = Math.hypot(ex, ey), sg = dx * ey - dy * ex > 0 ? 1 : -1, was = best.get(q);
        if (d < wm && (!was || d < Math.abs(was[0]))) best.set(q, [d * sg, (l[k - 1] + t * L) / all]);
      }
    }
    for (const [q, [d, t]] of best) { const w = mix(f.w, f.w1 ?? f.w, t) * (1 + (f.skew ?? 0) * Math.sign(d)); put(q, d / w, t); }
  };
  for (const f of o.folds ?? []) stamp(f, (q, d, t) => (hgt[q] += f.a * Math.exp(-d * d) * ease(0, f.in ?? 0.25, t) * ease(0, f.out ?? 0.25, 1 - t)));
  for (const f of o.dark ?? []) stamp(f, (q, d) => (drk[q] += f.a * Math.exp(-d * d)));
  for (const b of o.bumps ?? []) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const e = ((x0 + i * s - b.x) / b.rx) ** 2 + ((y0 + j * s - b.y) / b.ry) ** 2; if (e < 7) hgt[j * nx + i] += b.a * Math.exp(-e); }
  const tone = new Float32Array(nx * ny), { amb = 0.16, kd = 0.62, spec = 0, gloss = 20, steps = 0 } = o;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const q = j * nx + i; if (!mask[q]) continue;
    const hx = i > 0 && i < nx - 1 ? (mask[q + 1] && mask[q - 1] ? hgt[q + 1] - hgt[q - 1] : mask[q + 1] ? 2 * (hgt[q + 1] - hgt[q]) : 2 * (hgt[q] - hgt[q - 1])) / (2 * s) : 0;
    const hy = j > 0 && j < ny - 1 ? (mask[q + nx] && mask[q - nx] ? hgt[q + nx] - hgt[q - nx] : mask[q + nx] ? 2 * (hgt[q + nx] - hgt[q]) : 2 * (hgt[q] - hgt[q - nx])) / (2 * s) : 0;
    const n = Math.hypot(hx, hy, 1), lam = Math.max(0, (-hx * LIGHT[0] - hy * LIGHT[1] + LIGHT[2]) / n), sp = Math.max(0, (-hx * HALF[0] - hy * HALF[1] + HALF[2]) / n);
    let t = amb + kd * lam + spec * sp ** gloss - drk[q]; const x = x0 + i * s, y = y0 + j * s;
    if (o.tone) t = o.tone(x, y, t);
    if (steps) { const k = cap(t) * steps, b = Math.floor(k); t = mix(t, (b + ease(0.32, 0.68, k - b)) / steps, 0.62); }
    tone[q] = cap(t);
  }
  const cell = (x: number, y: number) => { const i = Math.round((x - x0) / s), j = Math.round((y - y0) / s); return i < 0 || j < 0 || i >= nx || j >= ny || !mask[j * nx + i] ? -1 : j * nx + i; };
  let sum = 0, cnt = 0; for (let q = 0; q < tone.length; q++) if (mask[q]) { sum += tone[q]; cnt++; }
  raw(poly, ramp(o.ramp, sum / Math.max(1, cnt)));
  // Smooth ground for skin and leather: level runs of one tone.
  if (o.smooth) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; ) { const q = j * nx + i; if (!mask[q]) { i++; continue; } const v = Math.round(tone[q] * 70); let e = i; while (e < nx && mask[j * nx + e] && Math.round(tone[j * nx + e] * 70) === v) e++; const a = x0 + (i - (i && mask[q - 1] ? 0.5 : 0)) * s, b = x0 + (e - (mask[j * nx + e] ? 0.5 : 1)) * s + 0.5, y = y0 + (j - 0.5) * s; raw([[a, y], [b, y], [b, y + s + 0.5], [a, y + s + 0.5]], ramp(o.ramp, v / 70)); i = e; }
  const dir = o.dir ?? (() => Math.PI / 2);
  for (const ps of o.passes ?? [{ w: 13, len: 90, k: 2 }, { w: 6, len: 46, k: 2.2 }, { w: 3, len: 30, k: 1.2 }]) {
    const n = Math.ceil((cnt * s * s * ps.k) / (ps.w * ps.len * 0.7)), seeds: number[] = [];
    // Every stroke begins at a random covered cell, stops at the outline and where the tone turns.
    for (let k = 0, tries = 0; k < n && tries < n * 30; tries++) { const q = Math.floor(rnd() * tone.length); if (mask[q]) { seeds.push(q); k++; } }
    for (const q of seeds) {
      const sx = x0 + (q % nx) * s + jig(s / 2), sy = y0 + Math.floor(q / nx) * s + jig(s / 2), t0 = tone[q], w = ps.w * (0.65 + 0.6 * rnd()), wander = jig(ps.fuzz ?? 0.09), st = Math.max(3, ps.w * 0.7);
      const walk = (sg: number) => { const out: XY[] = []; let x = sx, y = sy; const lim = (ps.len / 2) * (0.5 + rnd()); for (let d = 0; d < lim; d += st) { const a = dir(x, y) + wander, dx = Math.cos(a) * sg, dy = Math.sin(a) * sg; x += dx * st; y += dy * st; const c = cell(x, y); if (c < 0 || Math.abs(tone[c] - t0) > 0.055 || cell(x - dy * w * 0.55, y + dx * w * 0.55) < 0 || cell(x + dy * w * 0.55, y - dx * w * 0.55) < 0) break; out.push([x, y]); } return out; };
      const line: XY[] = [...walk(-1).reverse(), [sx, sy], ...walk(1)]; if (line.length < 3) continue;
      const l: XY[] = [], r: XY[] = [], m = line.length - 1;
      line.forEach((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(m, i + 1)], g = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = (w / 2) * Math.sqrt(Math.sin(Math.PI * mix(0.06, 0.94, i / m))); l.push([p[0] - ((b[1] - a[1]) / g) * k, p[1] + ((b[0] - a[0]) / g) * k]); r.push([p[0] + ((b[1] - a[1]) / g) * k, p[1] - ((b[0] - a[0]) / g) * k]); });
      const c = ramp(o.ramp, t0 + jig(ps.v ?? 0.03)); raw(l.concat(r.reverse()), ps.al ? alpha(c, ps.al) : c);
    }
  }
  if (o.edge !== null) rim(poly, o.ew ?? 3.2, o.edge ?? blend(o.ramp[0], '#120d14', 0.35));
}

/* ---------- Palette ---------- */
const PAPER = '#cbc9c3', INK = '#191521';
const WOOL = ['#1b0f12', '#331f1f', '#55352f', '#7d574a', '#b08d7a'];
const IVORY = ['#746c86', '#a89fae', '#d3c8c2', '#f0e6d6', '#fffaf0'];
const RED = ['#5c0f18', '#9c1d22', '#d63a26', '#ee5f3a', '#ffa479'];
const HIDE = ['#0a070c', '#1a1318', '#2e2329', '#5f4d55', '#e6d8d8'];
const SKIN = ['#5f3027', '#8f523c', '#b87a57', '#d59d76', '#f3c9a3'];
const HAIR = ['#09070c', '#151015', '#251b20', '#4f3c42', '#a08988'];

const FELT: Pass[] = [{ w: 5, len: 44, k: 0.9, v: 0.02, al: 0.4 }, { w: 1.7, len: 11, k: 0.55, v: 0.11, al: 0.55, fuzz: 1.1 }];

/* ---------- One table of heights for both views ---------- */
const Y = { crown: 286, fringe: 392, brow: 416, eye: 444, nose: 502, mouth: 531, chin: 572, bob: 554, collar: 594, neck: 654, dip: 690, shoulder: 690, ear: 820, arm: 872, bust: 890, waist: 1078, seat: 1310, pocket: 1335, hem: 2290, pages: 2272, ankle: 2592, sole: 2766, ribbon: 2440 };
const STRAPS = [882, 972, 1062, 1152, 1242];
const mirror = (p: P[]): P[] => p.map(([x, y, c]) => [-x, y, c]);
const shift = (p: XY[], dx: number, dy = 0): XY[] => p.map(([x, y]) => [x + dx, y + dy]);

/* ---------- Parts ---------- */
// A limb or a finger: a centre line with a half-width along it.
function tube(c: P[], w: [number, number][], ends = 0) {
  const at = along(spline(c)), hw = (t: number) => { let i = 1; while (i < w.length - 1 && w[i][0] < t) i++; const a = w[i - 1], b = w[i]; return mix(a[1], b[1], ease(a[0], b[0], t)); };
  const map = (t: number, u: number): XY => { const [x, y, dx, dy] = at(t), k = hw(t) * u; return [x - dy * k, y + dx * k]; };
  const n = 48, l: XY[] = [], r: XY[] = []; for (let i = 0; i <= n; i++) { l.push(map(i / n, 1)); r.push(map(i / n, -1)); }
  const [ex, ey, dx, dy] = at(1), e = hw(1), tip: XY[] = ends ? Array.from({ length: 17 }, (_, i) => { const a = ((i + 1) / 18) * Math.PI; return [ex - dy * e * Math.cos(a) + dx * e * ends * Math.sin(a), ey + dx * e * Math.cos(a) + dy * e * ends * Math.sin(a)] as XY; }) : [];
  return { map, at, hw, poly: [...l, ...tip, ...r.reverse()] };
}
type Tube = ReturnType<typeof tube>;
const angleOf = (t: Tube) => { const s = Array.from({ length: 41 }, (_, i) => t.at(i / 40)); return (x: number, y: number) => { let b = s[0], d = 1e9; for (const q of s) { const e = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (e < d) { d = e; b = q; } } return Math.atan2(b[3], b[2]); }; };

function sleeve(t: Tube, folds: Fold[], dark: Dark[], cuff: number, inner = 1) {
  cloth(t.poly, { ramp: IVORY, puff: 40, round: 30, folds, dark, dir: angleOf(t), amb: 0.2, kd: 0.74, smooth: true, passes: [{ w: 4, len: 40, k: 0.6, v: 0.02, al: 0.4 }], edge: '#4a4258', ew: 3 });
  // Ribs run the length of the sleeve and crowd toward the edges as it turns away.
  for (let k = -8; k <= 8; k++) { const u = Math.sin((k / 9) * 1.45), pts: XY[] = []; for (let i = 0; i <= 60; i++) pts.push(t.map(i / 60, u)); ink(pts, 1.7, k > 2 ? '#6f6580' : '#9a8f9c', { raw: true, a: 0.6, b: 0.8, wob: 0.5, al: 0.62 }); }
  // Creases gather in the crook of the elbow and above the cuff.
  for (const [a, b, u, v, w] of [[0.5, 0.535, 0.96, -0.2, 5], [0.54, 0.54, 0.97, -0.45, 5.5], [0.585, 0.55, 0.96, 0.1, 4.5], [0.47, 0.5, 0.8, 0.2, 3.6], [cuff - 0.012, cuff - 0.03, 0.9, -0.5, 3.6], [cuff - 0.03, cuff - 0.012, -0.95, 0.2, 3.4]]) { const m: XY = t.map((a + b) / 2 + 0.008, inner * (u + v) / 2); ink([t.map(a, inner * u), m, t.map(b, inner * v)], w, '#5f5672', { a: 0.9, b: 0.03, al: 0.62 }); ink(shift([t.map(a, inner * u), m, t.map(b, inner * v)], -1, -4), w * 0.6, '#fffaf0', { a: 0.3, b: 0.03, al: 0.4 }); }
  const ring: XY[] = Array.from({ length: 13 }, (_, i) => { const u = i / 6 - 1; const p = t.map(cuff + 0.006 * (1 - u * u), u); return p; });
  ink(ring, 2.6, '#6a6076', { raw: true, a: 0.7, b: 0.7 });
  for (let k = -5; k <= 5; k++) { const u = Math.sin((k / 5.6) * 1.4); ink([t.map(cuff + 0.01, u), t.map(1, u)], 2, '#7d7288', { raw: true, a: 0.8, b: 0.8, al: 0.6 }); }
}
const skin = (poly: XY[], o: Partial<Cloth> = {}) => cloth(poly, { ramp: SKIN, puff: 13, round: 15, step: 1, amb: 0.2, kd: 0.72, steps: 0, smooth: true, passes: [{ w: 3.4, len: 18, k: 0.7, v: 0.012, al: 0.5 }], edge: '#4b231f', ew: 2.2, ...o });
function finger(c: P[], w0: number, w1: number, nail?: number, root = 1) {
  const t = tube(c, [[0, w0 * root], [0.3, w0 * 0.94], [0.55, w0], [1, w1]], 1.3); skin(t.poly, { puff: w0 * 0.95, round: w0 * 0.95, dir: angleOf(t), edge: null });
  ink([...t.poly, t.poly[0]].slice(4, -5), 2.5, '#4b231f', { raw: true, a: 0.2, b: 0.2, wob: 0.1 });
  if (nail !== undefined) { const [x, y, dx, dy] = t.at(1), v0 = nail * w1 * 0.3, a = w1 * 0.66 * (1 - Math.abs(nail) * 0.35); raw(Array.from({ length: 20 }, (_, i): XY => { const q = (i / 20) * 6.283, u = Math.cos(q) * w1 * 1.15 + w1 * 0.25, v = Math.sin(q) * a + v0; return [x + dx * u - dy * v, y + dy * u + dx * v]; }), '#a3202a'); ink([[x - dx * w1 * 0.4 - dy * (v0 - a * 0.3), y - dy * w1 * 0.4 + dx * (v0 - a * 0.3)], [x + dx * w1 * 0.9 - dy * (v0 - a * 0.3), y + dy * w1 * 0.9 + dx * (v0 - a * 0.3)]], 1.5, '#f2a08c', { a: 0.4, b: 0.2 }); }
}

// Silk folded like pages. The outer edge of every fold is dyed, so shut pages read as solid red.
// top and bottom give each fold a place; bottom rows zigzag between the folds.
function pages(top: XY[], mid: XY[] | null, bot: XY[], o: { lean: number; red: number; shade?: (i: number) => number }) {
  const n = top.length, path = (a: XY, m: XY | null, b: XY): XY[] => (m ? spline([a, m, b]) : [a, b]);
  const half = (i: number, k: number): XY => { const s = [top, mid ?? top, bot][k]; return [mix(s[i][0], s[i + 1][0], 0.62 + o.lean), mix(s[i][1], s[i + 1][1], 0.5) - (k === 2 ? 15 : 0)]; };
  for (let i = 0; i < n - 1; i++) {
    const L = path(top[i], mid && mid[i], bot[i]), V = path(half(i, 0), mid && half(i, 1), half(i, 2)), R = path(top[i + 1], mid && mid[i + 1], bot[i + 1]), sh = o.shade?.(i) ?? 0;
    const face = (A: XY[], B: XY[], t0: number, lit: boolean) => {
      const a = along(A), b = along(B), m = 26, q: XY[] = [], r: XY[] = []; for (let k = 0; k <= m; k++) { const u = a(k / m), v = b(k / m); q.push([u[0], u[1]]); r.push([v[0], v[1]]); }
      raw([...q, ...r.slice().reverse()], ramp(IVORY, t0 - sh));
      // fine silk sheen pulled down each face
      for (let z = 0; z < 7; z++) { const u = (z + 0.5) / 7, s0 = rnd() * 0.5, s1 = s0 + 0.25 + rnd() * 0.4, pts: XY[] = []; for (let k = 0; k <= 12; k++) { const t = cap(mix(s0, s1, k / 12)), c = a(t), d = b(t); pts.push([mix(c[0], d[0], u), mix(c[1], d[1], u)]); } const g = lit ? mix(0.12, -0.2, u) : mix(-0.12, 0.08, u); ink(pts, 4.5, ramp(IVORY, t0 - sh + g), { raw: true, a: 0.1, b: 0.1, al: 0.75 }); }
      return { a, b };
    };
    const A = face(L, V, 0.84, true), B = face(V, R, 0.4, false);
    const dye = (f: { a: any; b: any }, fromA: boolean, c0: number) => { const m = 40, q: XY[] = [], r: XY[] = []; for (let k = 0; k <= m; k++) { const t = k / m, u = f.a(t), v = f.b(t), w = Math.hypot(v[0] - u[0], v[1] - u[1]) || 0.01, e = cap((o.red * (1 + 0.03 * Math.sin(t * 23 + i))) / w); const x = fromA ? u : v, y = fromA ? v : u; q.push([x[0], x[1]]); r.push([mix(x[0], y[0], e), mix(x[1], y[1], e)]); } raw([...q, ...r.reverse()], ramp(RED, c0 - sh * 0.7)); };
    dye(A, true, 0.62); dye(B, false, 0.34);
    ink(V, 2.4, '#4c3f5c', { raw: true, a: 0.5, b: 0.9, al: 0.75 });
    ink(L, 2, '#6d1020', { raw: true, a: 0.6, b: 0.8, al: 0.85 });
    ink([bot[i], half(i, 2), bot[i + 1]], 2.4, '#5a2634', { raw: true, a: 0.8, b: 0.8 });
  }
}
// Shut pages, above the last strap.
function block(poly: XY[], lines: [XY[], XY[]], n: number) {
  cloth(poly, { ramp: RED, puff: 16, round: 40, amb: 0.1, kd: 0.68, passes: [{ w: 6, len: 60, k: 2 }], edge: '#4a0c1a', ew: 2.4 });
  const a = along(lines[0]), b = along(lines[1]);
  for (let i = 1; i < n; i++) { const pts: XY[] = []; for (let k = 0; k <= 30; k++) { const u = a(k / 30), v = b(k / 30); pts.push([mix(u[0], v[0], i / n), mix(u[1], v[1], i / n)]); } ink(pts, 2.6, '#6b1020', { raw: true, a: 0.8, b: 0.8 }); ink(shift(pts, -2.6), 1.5, '#ff9478', { raw: true, a: 0.3, b: 0.3, al: 0.75 }); }
}
function strap(p: P[], w: number, studs: XY[]) {
  const t = tube(p, [[0, w], [1, w]]); ink(shift(spline(p), 1, w + 4), 9, '#0b0a18', { raw: true, a: 0.8, b: 0.8, al: 0.42 });
  cloth(t.poly, { ramp: HIDE, puff: 7, round: 9, step: 2, amb: 0.12, kd: 0.5, spec: 0.32, gloss: 24, dir: angleOf(t), passes: [{ w: 3, len: 24, k: 2 }], ew: 2 });
  for (const [x, y] of studs) { dot(x + 1, y + 1.6, 5, '#050306'); dot(x, y, 4.4, '#77706c'); dot(x - 0.6, y - 0.7, 3.2, '#c9c2b8'); dot(x - 1.4, y - 1.6, 1.3, '#ffffff'); }
}
const stitches = (line: XY[], c: string, gap = 11) => { const at = along(line), len = lengths(line).pop()!; for (let d = gap; d < len - gap; d += gap) { const a = at(d / len), b = at((d + gap * 0.56) / len); ink([[a[0], a[1]], [b[0], b[1]]], 1.9, c, { raw: true, a: 0.8, b: 0.8 }); } };

/* ---------- Front ---------- */
function front() {
  // Boots
  for (const s of [-1, 1]) {
    const hip = s < 0 ? -58 : 66, ank = s < 0 ? -44 : 116, toe = s < 0 ? -50 : 162;
    const c = (y: number) => mix(hip, ank, (y - 2270) / 315), shaft = (k: number): P[] => ([[2270, 45], [2370, 44], [2480, 35], [2580, 27]] as XY[]).map(([y, w], i) => [c(y) + k * (w + (k * s > 0 ? 2 : 0)), y, i ? undefined : 1]);
    const foot: P[] = s < 0 ? [[ank - 32, 2652], [toe - 37, 2714], [toe - 29, 2752], [toe - 8, 2770], [toe + 10, 2768], [toe + 31, 2738], [toe + 36, 2706], [ank + 33, 2650]] : [[ank - 26, 2640], [toe - 54, 2700], [toe - 36, 2738], [toe + 6, 2762], [toe + 34, 2763], [toe + 45, 2744], [toe + 30, 2706], [ank + 44, 2645]];
    const L: P[] = [...shaft(-1), ...foot, ...shaft(1).reverse()];
    if (s > 0) cloth(spline([[ank - 36, 2650], [ank - 40, 2700], [ank - 34, 2756, 1], [ank - 2, 2758, 1], [ank + 4, 2700], [ank, 2650]], true), { ramp: ['#2a1710', '#5a3421', '#8a5736', '#b57f52', '#dcb184'], puff: 8, round: 14, step: 2, passes: [{ w: 5, len: 40, k: 2 }], ew: 2 });
    if (s > 0) { for (let y = 2690; y < 2750; y += 9) ink([[ank - 38, y], [ank - 18, y + 1], [ank + 3, y]], 1.7, '#3b2115', { a: 0.6, b: 0.6 }); ink([[ank - 34, 2754], [ank - 1, 2755]], 6, '#a81f26', { a: 0.9, b: 0.9 }); }
    boot(spline(L, true), [{ p: [[c(2300) - 6, 2300], [ank - 10, 2560]], w: 13, a: 5 }], [
      { p: [[ank - 30, 2572], [ank, 2584], [ank + 28, 2570]], w: 5, a: 0.2 }, { p: [[ank - 28, 2606], [ank, 2614], [ank + 30, 2600]], w: 5, a: 0.17 }, { p: [[hip - 50, 2290], [hip + 50, 2290]], w: 34, a: 0.35 }],
      [[[c(2330) - 15, 2330], [c(2440) - 16, 2440], [ank - 9, 2545]], [[toe - 14, 2664], [toe - 17, 2700], [toe - 10, 2730]]]);
    ink(s < 0 ? [[toe - 32, 2748], [toe - 8, 2770], [toe + 10, 2768], [toe + 33, 2736]] : [[toe - 36, 2738], [toe + 8, 2765], [toe + 34, 2765], [toe + 45, 2742]], 6, '#7d4f33', { a: 0.5, b: 0.5 });
  }
  ribbon([[4, 2280], [8, 2340], [-3, 2395], [6, Y.ribbon]], 6.5, 1);

  // Neck, knit body and sleeves
  hairBack();
  skin(spline([[-38, 520], [-38, 575], [-42, 606], [42, 606], [38, 575], [38, 520]], true), { dark: [{ p: [[-46, 560], [0, 594], [46, 560]], w: 26, a: 0.34 }] });
  const yoke = spline([[-50, 646], [-100, 668], [-150, 690], [-168, 730], [-130, 760], [130, 760], [168, 730], [150, 690], [100, 668], [50, 646]], true);
  cloth(yoke, { ramp: IVORY, puff: 14, round: 40, amb: 0.2, kd: 0.7, passes: [{ w: 8, len: 50, k: 2 }], edge: '#4a4258' });
  for (let k = -9; k <= 9; k++) ink([[k * 7, 650], [k * 17, 700]], 1.7, '#9a8f9c', { a: 0.6, b: 0.8, al: 0.6 });
  const collar = tube([[0, Y.collar], [0, 672]], [[0, 47], [0.5, 48], [1, 62]]);
  const cp: XY[] = spline([[-47, Y.collar, 1], [-20, Y.collar + 9], [20, Y.collar + 9], [47, Y.collar, 1], [49, 632], [64, 672, 1], [0, 696], [-64, 672, 1], [-49, 632]], true);
  cloth(cp, { ramp: IVORY, puff: 26, round: 40, step: 2, amb: 0.2, kd: 0.74, dark: [{ p: [[-60, 588], [60, 588]], w: 12, a: 0.22 }], passes: [{ w: 5, len: 30, k: 2 }], edge: '#4a4258', ew: 3 });
  for (let k = -8; k <= 8; k++) { const u = Math.sin((k / 9) * 1.45), a = collar.map(0, -u), b = collar.map(1, -u); ink([[a[0], a[1] + 9 * (1 - u * u)], [mix(a[0], b[0], 0.3), 632], [b[0], b[1] + 18 * (1 - u * u)]], 2, '#8c8092', { a: 0.7, b: 0.7, al: 0.75 }); }

  // Her right arm hangs. Her left hand is in the pocket behind the cover's edge.
  const right = tube([[-128, 690], [-180, 870], [-206, 1055], [-212, 1200], [-200, 1342]], [[0, 24], [0.12, 34], [0.27, 36], [0.52, 29], [0.66, 30], [0.93, 20], [1, 23]]);
  const left = tube([[128, 690], [188, 870], [240, 1050], [216, 1190], [178, 1322]], [[0, 24], [0.12, 34], [0.27, 36], [0.52, 30], [0.66, 30], [0.93, 21], [1, 23]]);
  handDown(-200, 1338);
  sleeve(right, [{ p: [[-236, 1022], [-208, 1042], [-180, 1040]], w: 9, a: 9 }, { p: [[-238, 1070], [-212, 1078], [-182, 1062]], w: 8, a: 7 }, { p: [[-190, 1010], [-196, 960], [-186, 900]], w: 9, a: 7 }], [{ p: [[-140, 780], [-158, 1000], [-184, 1180], [-184, 1330]], w: 14, a: 0.26 }, { p: [[-130, 700], [-186, 716]], w: 30, a: 0.34 }], 0.88, -1);

  // Pages, seen edge-on at the sides
  const sil = spline([[146, 836], [146, 890], [138, 980], [130, Y.waist], [142, 1160], [160, 1262], [190, 1500], [232, 1800], [280, 2100], [318, Y.pages - 8]]);
  const edge = spline([[178, Y.shoulder, 1], [160, 762], [142, 826], [135, Y.arm, 1], [127, 960], [120, Y.waist], [126, 1170], [138, 1262], [152, 1500], [169, 1800], [185, 2100], [196, Y.hem, 1]]);
  for (const s of [-1, 1]) {
    const E = (y: number) => xAt(edge, y) - 12, S = (y: number) => xAt(sil, y);
    const row = (y: number, y2: number, n: number, pw: number): XY[] => Array.from({ length: n }, (_, i): XY => { const t = i / (n - 1); return [s * mix(E(y), S(y2), t ** pw), mix(y, y2, t)]; });
    const fly = s > 0 ? 1.12 : 0.9; let t = row(1236, 1236, 7, 1), m = row(1760, 1735, 7, 0.95), b = row(Y.pages, Y.pages - (s > 0 ? 34 : 18), 7, 0.9);
    m.forEach((p, i) => (p[0] += s * (i / 6) * (fly - 1) * 60 + 4 * Math.sin(i * 2.3))); b.forEach((p, i) => { p[0] = s * (E(Y.pages) + (Math.abs(p[0]) - E(Y.pages)) * (fly + 0.1)) + 7 * Math.sin(i * 2.1 + s); p[1] += 5 * Math.sin(i * 1.9); });
    if (s < 0) { t = t.reverse(); m = m.reverse(); b = b.reverse(); }
    
    pages(t, m, b, { lean: s * 0.1, red: 9.5, shade: (i) => (s > 0 ? 0.12 + (5 - i) * 0.045 : 0.02 + i * 0.05) });
    const a: XY[] = [], c: XY[] = []; for (let y = 826; y <= 1250; y += 12) { a.push([s * E(y), y]); c.push([s * S(y), y]); }
    block([...a, ...c.slice().reverse()], [a, c], 5);
  }
  sleeve(left, [{ p: [[276, 1010], [248, 1036], [222, 1040]], w: 11, a: 10 }, { p: [[280, 1072], [252, 1066], [222, 1050]], w: 9, a: 8 }, { p: [[270, 1110], [244, 1100], [222, 1076]], w: 9, a: 6 }], [{ p: [[230, 900], [270, 1040], [244, 1200], [200, 1330]], w: 14, a: 0.26 }, { p: [[130, 700], [190, 716]], w: 30, a: 0.34 }], 0.87);
  { const q = (u: number, v: number): P => [u, v]; const back = spline([[156, 1310], [146, 1346], [128, 1392], [150, 1424], [172, 1392], [190, 1352], [198, 1326]], true); skin(back, { edge: null, puff: 9, round: 24, dark: [{ p: [[156, 1318], [200, 1332]], w: 9, a: 0.16 }] });
    ink([q(200, 1330), q(190, 1354), q(172, 1394), q(152, 1422)], 3, '#4b231f', { a: 0.6, b: 0.4 }); finger([[181, 1326], [177, 1358], [166, 1384], [152, 1404]], 9.6, 6.6, 0.4, 0.2); }

  // The front cover
  const half: P[] = edge.map((p) => p), neckline: P[] = [[-75, Y.neck, 1], [-40, 678], [0, Y.dip], [40, 678], [75, Y.neck, 1]];
  const R = edge, Lh = mirror(edge as P[]) as XY[];
  const nl = spline(neckline), hem = spline([[200, Y.hem], [110, 2305], [0, 2310], [-110, 2305], [-200, Y.hem]]);
  const cover = [...nl, ...R, ...hem, ...Lh.slice().reverse()];
  cloth(cover, { ramp: WOOL, puff: 34, round: 90, amb: 0.03, kd: 0.72, steps: 6,
    bumps: [{ x: -54, y: Y.bust, rx: 48, ry: 64, a: 15 }, { x: 54, y: Y.bust, rx: 48, ry: 64, a: 15 }, { x: 72, y: 1800, rx: 46, ry: 170, a: 16 }],
    folds: [
      { p: [[-58, 930], [-60, 1150], [-78, 1500], [-104, 1900], [-128, 2310]], w: 13, w1: 28, a: 14, in: 0.5, out: 0.01, skew: 0.25 },
      { p: [[-30, 1180], [-24, 1500], [-34, 1900], [-52, 2312]], w: 12, w1: 24, a: 13, in: 0.5, out: 0.01, skew: -0.2 },
      { p: [[54, 940], [48, 1200], [28, 1600], [14, 1950], [4, 2312]], w: 12, w1: 23, a: 12, in: 0.4, out: 0.01, skew: 0.2 },
      { p: [[84, 1900], [70, 2100], [58, 2312]], w: 15, w1: 24, a: 13, in: 0.4, out: 0.01 }, { p: [[104, 1880], [122, 2090], [132, 2312]], w: 14, w1: 26, a: 13, in: 0.4, out: 0.01, skew: -0.2 },
      { p: [[-122, 1078], [-84, 1092], [-34, 1074]], w: 8, a: 4, in: 0.02, out: 0.8 }, { p: [[122, 1080], [88, 1096], [40, 1086]], w: 8, a: 4, in: 0.02, out: 0.8 }],
    dark: [{ p: [[-104, 968], [-54, 984], [0, 958], [54, 984], [104, 968]], w: 26, a: 0.05 }, { p: [[150, 760], [130, 1078], [160, 1700], [190, 2290]], w: 34, a: 0.14 }],
    dir: (x, y) => Math.PI / 2 - (x / 200) * 0.09 * ease(1100, 2000, y), smooth: true, passes: FELT, edge: '#12090c', ew: 4.6 });
  // Pressed hinge and saddle stitch, a finger's width in from each edge
  for (const s of [-1, 1]) {
    const g: XY[] = edge.filter((p) => p[1] > 696).map(([x, y]) => [s * (x - 19), y]);
    ink(g, 4.4, '#1a0e10', { raw: true, a: 0.8, b: 0.8 }); ink(shift(g, 3, 0), 1.8, '#8f6656', { raw: true, a: 0.6, b: 0.6, al: 0.7 }); stitches(shift(g, s * 7), '#8f6656');
    ink(edge.filter((p) => p[1] > 700).map(([x, y]): XY => [s * (x - 3), y]), 2.4, '#b48a76', { raw: true, al: s < 0 ? 0.85 : 0.35 });
  }
  ink(shift(nl, 0, 4), 2.6, '#b48a76', { raw: true, al: 0.7 }); ink(shift(hem, 0, -4), 2, '#8f6656', { raw: true, al: 0.5 });
  // The turned corner
  ink([[-34, 700], [6, 772], [70, 872]], 30, '#0c0608', { al: 0.38 }); ink([[-36, 694], [6, 760], [68, 858]], 14, '#0c0608', { al: 0.5 });
  const flap = spline([[77, Y.neck, 1], [30, 672], [-42, Y.dip - 6, 1], [-6, 742], [34, 800], [74, Y.ear + 30, 1], [92, 780], [92, 706]], true);
  cloth(flap, { ramp: RED, puff: 12, round: 34, amb: 0.06, kd: 0.8, step: 2, steps: 5, smooth: true, folds: [{ p: [[84, 662], [36, 688], [-34, 696]], w: 14, a: 11, in: 0.02, out: 0.02 }, { p: [[40, 720], [58, 780], [74, 850]], w: 16, a: 6, in: 0.5, out: 0.1 }], dark: [{ p: [[92, 700], [84, 850]], w: 14, a: 0.16 }, { p: [[70, 700], [10, 716]], w: 12, a: 0.1 }], dir: () => 1.05, passes: [{ w: 5, len: 50, k: 0.8, v: 0.03, al: 0.45 }], edge: '#4a0c1a', ew: 3 });
  // Five straps
  STRAPS.forEach((y, i) => { for (const s of [-1, 1]) { const o = xAt(sil, y) + 3, n = xAt(edge, y) - 46; strap([[s * o, y - 3], [s * (n + 24), y + 3], [s * n, y + 4]], 7.5, [[s * (n + 10), y + 4]]); } });
  headFront();
}

const boot = (poly: XY[], folds: Fold[], dark: Dark[], shine: P[][]) => {
  cloth(poly, { ramp: HIDE, puff: 26, round: 32, step: 1.6, folds, dark, amb: 0.08, kd: 0.42, spec: 0.55, gloss: 26, steps: 4, smooth: true, passes: [{ w: 4, len: 40, k: 0.6, v: 0.015, al: 0.4 }], edge: '#07050a', ew: 3.4 });
  for (const s of shine) ink(s, 5.5, '#efe6ea', { a: 0.05, b: 0.05, al: 0.8 });
};
function ribbon(p: P[], w: number, turns = 0) { // a flat silk tape that turns over as it falls
  const at = along(spline(p)), n = 90; let l: XY[] = [], r: XY[] = [], was = 0;
  const flush = (s: number) => { if (l.length > 1) { const q = [...l, ...r.slice().reverse()]; raw(q, s > 0 ? RED[2] : RED[1]); rim(q, 1.9, '#5a0f1e'); if (s > 0) ink(l.map((v, i): XY => [mix(v[0], r[i][0], 0.35), mix(v[1], r[i][1], 0.35)]), 2, RED[4], { raw: true, a: 0.1, b: 0.1, al: 0.7 }); } };
  for (let i = 0; i <= n; i++) { const t = i / n, [x, y, dx, dy] = at(t), k = turns ? Math.cos(Math.PI * turns * ease(0.4, 1, t)) : 1, s = k >= 0 ? 1 : -1, h = w * Math.max(0.16, Math.abs(k)); if (was && s !== was) { flush(was); l = l.slice(-1); r = r.slice(-1); } l.push([x - dy * h, y + dx * h]); r.push([x + dy * h, y - dx * h]); was = s; }
  flush(was);
}
function hairBack() { raw(spline([[-100, 420], [-112, 540, 1], [-60, 548], [60, 548], [112, 540, 1], [100, 420]], true), '#0b080e'); }

// Fingers go down first and the back of the hand covers their roots.
function handDown(x: number, y: number) { // back of a relaxed right hand, thumb toward the thigh
  const q = (u: number, v: number): P => [x + u, y + v];
  finger([q(8, 14), q(24, 44), q(28, 74), q(23, 100)], 10, 6.4, 0.6);
  finger([q(-14, 60), q(-20, 98), q(-18, 122), q(-12, 138)], 7.6, 5, -0.5); finger([q(-7, 62), q(-11, 106), q(-9, 136), q(-3, 156)], 8.4, 5.5, -0.2);
  finger([q(10, 60), q(13, 104), q(13, 132), q(8, 153)], 8.6, 5.6, 0.4); finger([q(2, 62), q(1, 110), q(2, 142), q(4, 164)], 8.8, 5.7, 0);
  const back = spline([q(-18, -10), q(-23, 28), q(-23, 66), q(-12, 80), q(4, 84), q(18, 74), q(21, 40), q(17, -10)], true); skin(back, { edge: null, puff: 9, round: 24, dark: [{ p: [q(-20, -4), q(18, -4)], w: 9, a: 0.16 }, { p: [q(-6, 76), q(-6, 60)], w: 3, a: 0.08 }, { p: [q(5, 80), q(5, 62)], w: 3, a: 0.08 }] });
  ink([q(-18, -8), q(-23, 28), q(-22.5, 70)], 2.4, '#4b231f', { a: 0.7, b: 0.3 }); ink([q(17, -8), q(20, 18), q(21, 46), q(19, 70)], 2.4, '#4b231f', { a: 0.5, b: 0.2 });
  for (const [u, v] of [[-13, 72], [-3, 77], [8, 76]]) ink([q(u - 3, v), q(u, v + 2.5), q(u + 3.5, v)], 1.8, '#8f523c', { a: 0.2, b: 0.2 });
}

function eye(cx: number, cy: number, s: number, k = 1) { // s: +1 outer corner on the right
  const q = (u: number, v: number): P => [cx + s * u * k, cy + v * k];
  raw(spline([q(-21, 5), q(-10, -9), q(6, -12), q(23, -4), q(10, 8), q(-8, 9)], true), '#e9dcd2');
  raw(spline([q(-9, -11), q(0, -12.5), q(9, -11), q(11, -1), q(6, 8), q(-5, 8.5), q(-10, 0)], true), '#3a2018'); dot(cx + s * 0.5 * k, cy - 1.5, 5 * k, '#0d070a'); dot(cx - 3.4 * k, cy - 5 * k, 2.1 * k, '#fffaf0');
  ink([q(-22, 6), q(-10, -9), q(6, -13), q(21, -6), q(31, -13)], 6.2 * k, '#140b10', { a: 0.25, b: 0.05 });
  ink([q(-14, 9), q(2, 10), q(17, 4), q(24, -4)], 2 * k, '#4b2420', { a: 0.2 });
  ink([q(-18, -7), q(-4, -20), q(12, -20), q(26, -12)], 2.4 * k, '#6b352a', { a: 0.1 });
}
function headFront() {
  const face = spline([[0, 330], [58, 342], [82, 395], [83, 450], [73, 500], [48, 545], [22, 568], [0, Y.chin], [-22, 568], [-48, 545], [-73, 500], [-83, 450], [-82, 395], [-58, 342]], true);
  skin(face, { puff: 40, round: 70, step: 1.8, amb: 0.3, kd: 0.6,
    bumps: [{ x: 0, y: 478, rx: 11, ry: 34, a: 9 }, { x: 0, y: 496, rx: 13, ry: 10, a: 5 }, { x: -46, y: 484, rx: 24, ry: 20, a: 4 }, { x: 46, y: 484, rx: 24, ry: 20, a: 4 }, { x: 0, y: 557, rx: 18, ry: 13, a: 5 }],
    dark: [{ p: [[-60, 434], [-42, 430], [-24, 440]], w: 13, a: 0.12 }, { p: [[24, 440], [42, 430], [60, 434]], w: 13, a: 0.12 }, { p: [[74, 470], [60, 506], [38, 526]], w: 15, a: 0.13 }, { p: [[-76, 480], [-62, 510]], w: 12, a: 0.08 }, { p: [[-14, 511], [0, 515], [14, 511]], w: 6, a: 0.16 }, { p: [[-12, 546], [12, 546]], w: 6, a: 0.13 }, { p: [[-80, 396], [0, 400], [80, 396]], w: 13, a: 0.24 }],
    dir: (x, y) => Math.atan2(1, x * 0.012), passes: [{ w: 5, len: 26, k: 0.8, v: 0.012, al: 0.5 }], edge: '#4b231f', ew: 3 });
  for (const s of [-1, 1]) { raw(spline([[s * 20, 446], [s * 34, 428], [s * 54, 426], [s * 70, 432], [s * 60, 442], [s * 40, 434]], true), '#8a3f3338'); eye(s * 40, Y.eye, s, 0.86); ink([[s * 20, Y.brow + 3], [s * 36, Y.brow - 2], [s * 54, Y.brow - 3], [s * 70, Y.brow + 6]], 6.5, '#22141a', { a: 0.55, b: 0.08, wob: 0.04 }); }
  // Nose: one shadow side, nostrils, a light on the tip
  ink([[13, 452], [9, 472], [15, 492]], 3, '#8f523c', { a: 0.05, b: 0.4, al: 0.7 }); ink([[15, 490], [18, 499], [11, 504]], 3, '#5f3027', { a: 0.3, b: 0.3 }); ink([[-15, 491], [-17, 499], [-10, 503]], 2.6, '#6e3b2c', { a: 0.3, b: 0.3 });
  ink([[-10, 503], [-6, 501], [-2, 505]], 3.6, '#3f1c1b', { a: 0.3, b: 0.2 }); ink([[2, 505], [6, 501], [11, 503]], 3.8, '#3f1c1b', { a: 0.2, b: 0.3 }); dot(-3, 489, 2.3, '#f3c9a3', 3.6);
  // Mouth
  raw(spline([[-29, 531, 1], [-14, 523], [-5, 519], [0, 521.5], [5, 519], [14, 523], [29, 531, 1], [12, 532], [0, 533.5], [-12, 532]], true), '#8f1626');
  raw(spline([[-29, 531, 1], [-12, 532], [0, 533.5], [12, 532], [29, 531, 1], [15, 543], [0, 546.5], [-15, 543]], true), '#c22c35');
  ink([[-30, 530], [-12, 532], [0, 534], [12, 532], [30, 530]], 2.8, '#3d0a16', { a: 0.4, b: 0.4 }); ink([[-10, 539], [-2, 540.5], [5, 540]], 3.4, '#f3a596', { a: 0.1, b: 0.1 });
  // Bob and fringe
  const lock = (s: number): P[] => [[s * 8, Y.crown + 8], [s * 60, 300], [s * 100, 338], [s * 118, 400], [s * 124, 470], [s * 122, Y.bob - 8, 1], [s * 100, Y.bob + 1], [s * 74, Y.bob, 1], [s * 80, 500], [s * 82, 440], [s * 76, 390], [s * 50, 350]];
  const comb = (x: number, y: number) => { const w = 1 / (1 + Math.exp((y - 380) / 22)); return Math.atan2(1, (x / 60) * w * 1.6 - (x / 124) * 0.05); };
  for (const s of [-1, 1]) hair(spline(lock(s), true), comb, []);
  hair(spline([[0, Y.crown], [-46, 294], [-84, 330], [-88, Y.fringe + 2, 1], [-40, Y.fringe + 5], [0, Y.fringe + 6], [40, Y.fringe + 5], [88, Y.fringe + 2, 1], [84, 330], [46, 294]], true), (x, y) => Math.atan2(1, (x / 88) * (1 - ease(296, 384, y)) * 1.7), []);
  for (let i = 0; i < 34; i++) { const x = mix(-84, 84, (i + rnd()) / 34); ink([[x * 0.2, 294], [x * 0.86, 338], [x, Y.fringe + 4 + jig(4)]], 1.8 + rnd() * 1.4, pickHair(), { a: 0.1, b: 0.3, al: 0.85 }); }
  // A band of light where the crown turns
  for (let i = 0; i < 46; i++) { const x = mix(-78, 78, (i + rnd()) / 46), y = 346 + 0.0016 * x * x + jig(3), l = 9 + rnd() * 9; ink([[x * 0.86, y - l], [x * 0.93, y], [x * 0.97, y + l]], 2 + rnd() * 1.6, ['#7d666d', '#a08988', '#5d484f'][i % 3], { a: 0.05, b: 0.05, al: 0.75 }); }
}
const pickHair = () => ['#09070c', '#09070c', '#1d161b', '#3a2c33', '#6d565c'][Math.floor(rnd() * 5)];
function hair(poly: XY[], dir: (x: number, y: number) => number, gloss: number[][]) {
  cloth(poly, { ramp: HAIR, puff: 26, round: 40, step: 2.5, amb: 0.02, kd: 0.4, dir, passes: [{ w: 7, len: 90, k: 2, v: 0.03 }, { w: 2.6, len: 80, k: 2.4, v: 0.07 }], tone: (x, y, t) => t + gloss.reduce((a, [gx, gy, rx, ry]) => a + 0.42 * Math.exp(-(((x - gx) / rx) ** 2) - ((y - gy) / ry) ** 2), 0), edge: '#070509', ew: 3 });
}

/* ---------- Side, facing left: her left side ---------- */
function side() {
  const bootSide = (dx: number, dy: number, far: boolean) => {
    const s = (p: P[]): P[] => p.map(([x, y, c]) => [x + dx, y + dy, c]);
    cloth(spline(s([[24, 2676, 1], [78, 2668, 1], [77, 2720], [72, Y.sole, 1], [30, Y.sole, 1], [28, 2724]]), true), { ramp: ['#2a1710', '#5a3421', '#8a5736', '#b57f52', '#dcb184'], puff: 8, round: 14, step: 2, dir: () => 0, passes: [{ w: 5, len: 40, k: 2 }], ew: 2.4 });
    for (let y = 2690; y < 2762; y += 9) ink(s([[29, y], [52, y + 1], [76, y - 1]]), 1.7, '#3b2115', { a: 0.6, b: 0.6 });
    ink(s([[30, 2762], [73, 2762]]), 6, '#a81f26', { a: 0.9, b: 0.9 });
    boot(spline(s([[-46, 2262, 1], [-42, 2380], [-26, 2490], [-14, 2580], [-28, 2636], [-74, 2690], [-128, 2722], [-164, 2742], [-172, 2756], [-150, 2766], [-90, 2766], [-50, 2758], [-8, 2718], [26, 2690, 1], [78, 2682, 1], [80, 2640], [64, 2580], [62, 2500], [72, 2400], [66, 2262, 1]]), true),
      [{ p: s([[4, 2290], [14, 2560]]), w: 18, a: 4 }], [{ p: s([[-12, 2584], [20, 2600], [62, 2592]]), w: 6, a: 0.18 }, { p: s([[-24, 2622], [14, 2636], [60, 2622]]), w: 6, a: 0.16 }, { p: s([[-50, 2290], [70, 2290]]), w: 40, a: 0.35 }, ...(far ? [{ p: s([[10, 2270], [30, 2700]]), w: 80, a: 0.12 }] : [])],
      far ? [] : [s([[-24, 2350], [-14, 2450], [-2, 2560]]), s([[-46, 2676], [-88, 2706], [-130, 2732]])]);
    ink(s([[-170, 2760], [-146, 2768], [-88, 2768], [-48, 2760], [-6, 2720], [27, 2693]]), 6.5, '#7d4f33', { a: 0.5, b: 0.3 });
  };
  // Far leg steps forward, near heel lifts behind.
  const step = (from: number, f: (x: number, y: number) => XY) => { for (let i = from; i < strokes.length; i++) strokes[i].d = strokes[i].d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_: string, x: string, y: string) => { const [u, v] = f(+x, +y); return f1(u) + ' ' + f1(v); }); };
  let at0 = strokes.length; bootSide(-96, -10, true); step(at0, (x, y) => [x - 24 + Math.max(0, 2600 - y) * 0.17, y]);
  at0 = strokes.length; bootSide(6, 0, false); step(at0, (x, y) => { const a = -0.2 * ease(-128, -70, x), dx = x + 100, dy = y - 2762, c = Math.cos(a), s = Math.sin(a); return [16 + dx * c - dy * s, 2762 + dx * s + dy * c]; });

  // Pocketed far side stays hidden. Neck and collar lean forward from the spine.
  skin(spline([[-30, 540], [-28, 584], [-30, 606], [64, 602], [62, 570], [70, 520]], true), { dark: [{ p: [[-40, 580], [20, 592], [70, 560]], w: 22, a: 0.3 }] });
  const cp = spline([[-33, Y.collar + 4, 1], [16, Y.collar + 8], [68, Y.collar - 6, 1], [70, 630], [82, 676, 1], [10, 700], [-56, 692, 1], [-38, 640]], true);
  cloth(cp, { ramp: IVORY, puff: 26, round: 40, step: 2, amb: 0.2, kd: 0.74, dark: [{ p: [[-40, 594], [70, 588]], w: 12, a: 0.2 }], passes: [{ w: 5, len: 30, k: 2 }], edge: '#4a4258' });
  for (let k = -8; k <= 8; k++) { const u = Math.sin((k / 9) * 1.45); ink([[18 + u * 51, 597 + 6 * (1 - u * u) - u * 4], [16 + u * 53, 640], [12 + u * 68, 690]], 2, '#8c8092', { a: 0.7, b: 0.7, al: 0.75 }); }

  const F = spline([[4, Y.neck - 2, 1], [-30, 674], [-54, Y.dip, 1], [-84, 764], [-118, 846], [-132, Y.bust], [-126, 956], [-112, Y.waist], [-116, 1180], [-124, 1290], [-140, 1500], [-164, 1800], [-188, 2100], [-206, Y.hem, 1]]);
  const B = spline([[4, Y.neck - 2, 1], [40, 652], [68, 660], [92, 728], [106, 820], [98, 950], [82, Y.waist], [100, 1180], [132, Y.seat - 10], [146, 1400], [172, 1600], [236, 1900], [298, 2120], [350, Y.hem - 16, 1]]);
  const FE = spline([[6, Y.shoulder, 1], [-34, 740], [-52, 810], [-46, Y.arm, 1], [-42, 960], [-38, Y.waist], [-44, 1170], [-54, 1262], [-76, 1500], [-104, 1800], [-130, 2100], [-150, Y.hem, 1]]);
  const BE = spline([[6, Y.shoulder, 1], [48, 738], [66, 806], [58, Y.arm, 1], [52, 960], [46, Y.waist], [54, 1170], [68, 1262], [96, 1500], [160, 1800], [230, 2090], [290, Y.hem - 6, 1]]);

  // Pages
  const n = 14, row = (y: number, a: XY[], b: XY[], drop: number, over = 0): XY[] => Array.from({ length: n }, (_, i): XY => { const t = i / (n - 1); return [mix(xAt(a, y) + over, xAt(b, y) - over, t), y + drop * Math.sin(Math.PI * t)]; });
  // Through the armhole, the knit body
  cloth(spline([[-60, 700, 1], [-60, 900, 1], [70, 900, 1], [74, 700, 1]], true), { ramp: IVORY, amb: -0.1, kd: 0.6, smooth: true, dark: [{ p: [[-60, 850], [70, 850]], w: 26, a: 0.2 }], passes: [], edge: null });
  for (let k = 0; k < 9; k++) ink([[-20 + k * 11, 700], [-14 + k * 10, 860]], 2, '#6f6580', { a: 0.8, b: 0.8, al: 0.7 });
  const top = row(1238, FE, BE, 0, -6), mid = row(1760, FE, BE, 0, -10), bot = row(Y.pages, FE, BE, 14, -14);
  mid.forEach((p, i) => (p[0] += 9 * Math.sin(i * 1.7))); bot.forEach((p, i) => { p[0] += 13 * Math.sin(i * 1.7 + 0.5); p[1] += 7 * Math.sin(i * 1.15 + 1) - 6 * (i / 13); });
  
  pages(top, mid, bot, { lean: -0.05, red: 9.5, shade: (i) => 0.24 * Math.exp(-(((i - 0.2) / 1.5) ** 2)) + 0.2 * Math.exp(-(((i - 12.4) / 1.6) ** 2)) + 0.05 * Math.sin(i * 2.1) });
  const a: XY[] = [], c: XY[] = []; for (let y = 826; y <= 1252; y += 12) { a.push([xAt(FE, y) - 6, y]); c.push([xAt(BE, y) + 6, y]); }
  const scoop = spline([a[0], [mix(a[0][0], c[0][0], 0.5), 852], c[0]] as P[]);
  block([...scoop, ...c, ...a.slice().reverse()], [a.map(([x, y], i): XY => [x, Math.max(y, 855)]), c.map(([x, y], i): XY => [x, Math.max(y, 855)])], 11); ink(shift(scoop, 0, 2), 4.5, '#5c0f18', { raw: true, a: 0.8, b: 0.8 });

  // Two covers
  const hemF = spline([[-150, Y.hem], [-178, 2299], [-206, Y.hem]]), hemB = spline([[290, Y.hem - 6], [322, 2290], [350, Y.hem - 16]]);
  const wool = { ramp: WOOL, amb: 0.08, kd: 0.68, steps: 5, smooth: true, passes: FELT, edge: '#12090c', ew: 4 };
  cloth([...FE, ...hemF, ...F.slice().reverse()], { ...wool, puff: 20, round: 40, bumps: [{ x: -96, y: Y.bust, rx: 40, ry: 50, a: 16 }, { x: -110, y: 1850, rx: 34, ry: 110, a: 6 }], folds: [{ p: [[-106, 940], [-86, 1150], [-100, 1500], [-134, 1900], [-172, 2290]], w: 9, a: 8, w1: 15, in: 0.3, out: 0.02 }], dark: [{ p: [[-124, 962], [-60, 980]], w: 16, a: 0.12 }] });
  cloth([...BE, ...hemB, ...B.slice().reverse()], { ...wool, amb: 0.02, puff: 20, round: 40, bumps: [{ x: 98, y: 1310, rx: 46, ry: 80, a: 16 }, { x: 84, y: 820, rx: 34, ry: 70, a: 9 }], folds: [{ p: [[46, 1078], [62, 1090], [78, 1082]], w: 8, a: 4 }, { p: [[60, 1150], [82, 1130], [84, 1096]], w: 8, a: 4 }, { p: [[112, 1330], [130, 1560], [200, 1860], [312, 2280]], w: 12, a: 10, w1: 18, out: 0.02 }], dark: [{ p: [[116, 1390], [124, 1500]], w: 18, a: 0.08 }] });
  for (const [E, s] of [[FE, -1], [BE, 1]] as [XY[], number][]) {
    const g = E.filter((p) => p[1] > (s < 0 ? 712 : 800)).map(([x, y]): XY => [x + s * 13, y]);
    ink(g, 4, '#1a0e10', { raw: true, a: 0.1, b: 0.8 }); ink(shift(g, 2.6), 1.6, '#8f6656', { raw: true, al: 0.6 }); stitches(shift(g, -s * 5.5), '#8f6656');
    ink(E.filter((p) => p[1] > 720).map(([x, y]): XY => [x + s * 2.5, y]), 2.6, '#b48a76', { raw: true, al: 0.8 });
  }
  // Straps join cover to cover
  STRAPS.forEach((y) => { const l = xAt(FE, y) - 30, r = xAt(BE, y) + 30; strap([[l, y + 4], [mix(l, r, 0.3), y], [mix(l, r, 0.7), y], [r, y + 4]], 7.5, [[l + 10, y + 3.5], [r - 10, y + 3.5]]); });
  // Bookmark, sewn in at the nape
  ribbon([[70, 662], [97, 726], [112, 820], [106, 950], [94, 1060], [112, 1180], [146, 1300], [168, 1420], [214, 1600], [262, 1780], [330, 1950], [368, 2100], [360, 2230], [388, 2330], [418, 2392]], 6.5, 3);

  // Near arm swings forward and clears the straps
  handSide(-272, 1262);
  const arm = tube([[10, 700], [-56, 868], [-142, 1024], [-212, 1144], [-274, 1266]], [[0, 30], [0.12, 37], [0.24, 37], [0.5, 30], [0.66, 30], [0.93, 20], [1, 23]]);
  sleeve(arm, [{ p: [[-176, 1006], [-144, 1012], [-112, 1040]], w: 11, a: 9 }, { p: [[-184, 1050], [-152, 1046], [-118, 1064]], w: 9, a: 7 }, { p: [[-60, 800], [-40, 850], [-36, 900]], w: 11, a: 6 }], [{ p: [[46, 760], [-10, 900], [-104, 1050], [-250, 1240]], w: 16, a: 0.26 }, { p: [[-36, 720], [0, 704], [44, 726]], w: 18, a: 0.26 }], 0.88);
  // Shoulder cap over the sleeve head
  const capTop = spline([[-55, 768, 1], [-38, 732], [4, 704], [47, 742], [69, 814, 1], [80, 700, 1], [68, 661, 1], [36, 651], [4, 652], [-28, 672], [-56, 700, 1]], true);
  cloth(capTop, { ...wool, puff: 0, step: 2, amb: 0.1, edge: null }); ink([[-54, 766], [-38, 732], [4, 704], [47, 742], [68, 812]], 4.4, '#12090c', { a: 0.05, b: 0.05 }); ink([[-54, 758], [-40, 729], [4, 700], [50, 739], [69, 802]], 2.2, '#b48a76', { al: 0.85 });
  // The turned corner stands off the chest
  ink([[-46, 700], [-78, 782], [-88, 862]], 14, '#0c0608', { al: 0.45 });
  const flap = spline([[4, Y.neck - 4, 1], [-26, 668], [-60, Y.dip - 6, 1], [-96, 760], [-134, Y.ear + 30, 1], [-88, 772], [-40, 706]], true);
  cloth(flap, { ramp: RED, puff: 9, round: 22, amb: 0.06, kd: 0.8, step: 2, steps: 5, smooth: true, dark: [{ p: [[4, 664], [-50, 750], [-112, 836]], w: 12, a: 0.16 }], dir: () => 2.1, passes: [{ w: 5, len: 50, k: 0.8, v: 0.03, al: 0.45 }], edge: '#4a0c1a', ew: 3 });
  headSide();
}

function handSide(x: number, y: number) { // back of a left hand, swinging forward, thumb leading
  const q = (u: number, v: number): P => { const c = -0.36, s = 0.933; return [x + c * u - s * v, y + s * u + c * v]; }; // u along the hand, v toward the thumb
  const g = (p: number[][], a: number, b: number, n: number) => finger(p.map(([u, v]) => q(u, v)), a, b, n);
  g([[14, 10], [44, 34], [74, 42], [100, 39]], 10.5, 6.6, -0.5);
  g([[58, -18], [92, -26], [118, -24], [134, -18]], 7.4, 5, -0.4); g([[62, -8], [106, -15], [136, -12], [156, -4]], 8.2, 5.5, -0.2);
  g([[62, 15], [106, 21], [136, 23], [160, 17]], 8.6, 5.6, 0.3); g([[64, 4], [112, 3], [144, 6], [168, 9]], 8.6, 5.7, 0);
  const back = spline([q(-10, -18), q(30, -26), q(66, -26), q(82, -12), q(85, 5), q(76, 21), q(40, 25), q(-10, 18)], true); skin(back, { edge: null, puff: 9, round: 24, dark: [{ p: [q(-4, -20), q(-4, 20)], w: 9, a: 0.16 }, { p: [q(78, -6), q(58, -4)], w: 3, a: 0.08 }, { p: [q(80, 9), q(58, 7)], w: 3, a: 0.08 }] });
  ink([q(-8, -18), q(30, -26), q(68, -26)], 3, '#4b231f', { a: 0.6, b: 0.2 }); ink([q(-8, 18), q(18, 23)], 2.4, '#4b231f', { a: 0.6, b: 0.2 }); ink([q(38, 27), q(58, 24), q(74, 21)], 2, '#4b231f', { a: 0.2, b: 0.2 });
  for (const [u, v] of [[72, -14], [78, -3], [76, 9]]) ink([q(u, v - 3.4), q(u + 2.6, v), q(u, v + 3.4)], 1.8, '#8f523c', { a: 0.2, b: 0.2 });
}

function headSide() {
  const prof: P[] = [[-84, 350], [-93, 380], [-95, 408], [-89, 434], [-94, 450], [-107, 474], [-121, 489], [-118, 498], [-103, 504], [-100, 512], [-106, 521], [-105, 527], [-98, 531.5], [-103, 538], [-101, 545], [-93, 551], [-95, 560], [-93, 570], [-80, 580], [-60, 582], [-20, 568], [24, 530], [40, 470], [30, 380], [-20, 340]];
  skin(spline(prof, true), { puff: 34, round: 60, step: 1.8, amb: 0.3, kd: 0.6, bumps: [{ x: -52, y: 486, rx: 24, ry: 18, a: 4 }], dark: [{ p: [[-84, 432], [-66, 430]], w: 11, a: 0.12 }, { p: [[-28, 480], [-46, 512], [-60, 530]], w: 16, a: 0.1 }, { p: [[-60, 588], [0, 566]], w: 12, a: 0.22 }, { p: [[-104, 396], [-30, 398]], w: 12, a: 0.22 }, { p: [[-108, 506], [-92, 504]], w: 5, a: 0.14 }, { p: [[-100, 549], [-88, 550]], w: 5, a: 0.12 }], passes: [{ w: 5, len: 26, k: 0.8, v: 0.012, al: 0.5 }], edge: '#4b231f', ew: 3 });
  // Eye in profile: a wedge opening forward
  raw(spline([[-86, 440, 1], [-78, 433], [-60, 443, 1], [-74, 450]], true), '#e9dcd2'); raw(spline([[-86, 438], [-81, 434], [-77, 442], [-80, 450], [-85, 448]], true), '#2b1712');
  ink([[-90, 437], [-79, 432], [-66, 438], [-52, 434]], 6, '#140b10', { a: 0.4, b: 0.05 }); ink([[-90, 438], [-97, 433]], 3.2, '#140b10', { a: 0.9, b: 0.1 }); ink([[-83, 451], [-73, 450], [-61, 443]], 2, '#4b2420'); ink([[-86, 424], [-72, 424], [-56, 432]], 2.4, '#6b352a', { a: 0.1 });
  raw(spline([[-88, 432], [-74, 424], [-52, 428], [-58, 440], [-76, 430]], true), '#8a3f3338');
  ink([[-93, Y.brow + 3], [-78, Y.brow - 5], [-60, Y.brow - 2], [-44, Y.brow + 8]], 7.5, '#22141a', { a: 0.5, b: 0.08 });
  ink([[-105, 501], [-99, 498], [-95, 502]], 3.6, '#3f1c1b', { a: 0.3, b: 0.2 }); ink([[-98, 487], [-92, 495], [-96, 504]], 2.8, '#6e3b2c', { a: 0.1, b: 0.3 });
  raw(spline([[-100, 514, 1], [-106.5, 521], [-105, 527], [-98, 531.5, 1], [-78, 531, 1], [-90, 522]], true), '#8f1626'); raw(spline([[-98, 531.5, 1], [-103.5, 538], [-100.5, 545], [-90, 540], [-78, 531, 1]], true), '#c22c35'); ink([[-99, 531.5], [-88, 532], [-76, 530]], 2.6, '#3d0a16', { b: 0.3 });
  // Bob: jaw length in front, shorter at the nape
  const poly = spline([[-60, 306], [-10, Y.crown], [56, 292], [110, 328], [138, 392], [138, 456], [116, 526, 1], [60, 536], [-10, Y.bob - 2], [-32, Y.bob + 1, 1], [-38, 500], [-42, 440], [-48, Y.fringe + 3, 1], [-103, Y.fringe + 1, 1], [-102, 352]], true);
  hair(poly, (x, y) => { const k = ease(300, 420, y), away = (x + 6) / 105; return Math.atan2(1, away * (1 - k) * 2 + 0.06 - 0.22 * ease(60, 130, x) * k); }, []);
  for (let i = 0; i < 52; i++) { const t = (i + rnd()) / 52, x = mix(-100, 114, t), y = x < -46 ? Y.fringe + jig(4) : mix(Y.bob, 524, (x + 32) / 148) + jig(3); ink([[mix(-20, 20, t), 292], [mix(-96, 134, t), mix(348, 380, Math.abs(t * 2 - 1))], [mix(-102, 134, t), Math.min(y, 440)], [x, y]].filter((_, k) => k !== 2 || x > -46) as P[], 1.6 + rnd() * 1.4, pickHair(), { a: 0.1, b: 0.3, al: 0.8 }); }
  for (let i = 0; i < 64; i++) { const u = (i + rnd()) / 64, x = mix(-88, 122, u), y = 352 + 15 * Math.sin(u * 2.6) + jig(3), l = 9 + rnd() * 10, k = (x - 5) / 130; ink([[x - k * l * 0.55, y - l], [x, y], [x + k * l * 0.3, y + l]], 2 + rnd() * 1.6, ['#7d666d', '#a08988', '#5d484f'][i % 3], { a: 0.05, b: 0.05, al: 0.72 }); }
}

/* ---------- Page ---------- */
const FX = 640, SX = 1500;
const table = (rows: XY[]) => (y: number) => { if (y <= rows[0][0]) return rows[0][1]; for (let i = 1; i < rows.length; i++) if (y <= rows[i][0]) return mix(rows[i - 1][1], rows[i][1], ease(rows[i - 1][0], rows[i][0], y)); return rows[rows.length - 1][1]; };
// The pose is one gentle bend through the whole drawing, so seams and shading travel together.
const swayF = table([[640, 4], [760, 2], [1078, -12], [1290, -30], [1800, -18], [2290, -2], [2600, 0]]), tiltF = table([[600, 0], [690, -0.05], [900, -0.03], [1078, 0.012], [1260, 0.05], [1700, 0.03], [2290, 0.022], [2420, 0]]);
const swayS = table([[640, 2], [740, 8], [900, 2], [1260, -14], [1700, -6], [2290, 0]]);
const turnHead = (x: number, y: number, a: number, k: number, px: number): XY => { const e = 1 - ease(590, 640, y), s = Math.sin(a * e), c = Math.cos(a * e), m = mix(1, k, e), u = (x - px) * m, v = (y - 575) * m; return [px + u * c - v * s, 575 + u * s + v * c]; };
const poseF = (x: number, y: number): XY => { const [u, v] = y < 640 ? turnHead(x, y, 0.055, 0.93, 0) : [x, y]; return [u + swayF(v), v + u * tiltF(v)]; };
const poseS = (x: number, y: number): XY => { const [u, v] = y < 640 ? turnHead(x, y, 0.03, 0.93, 10) : [x, y]; return [u + swayS(v), v]; };
const place = (from: number, ox: number, pose: (x: number, y: number) => XY) => { for (let i = from; i < strokes.length; i++) strokes[i].d = strokes[i].d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_: string, x: string, y: string) => { const [u, v] = pose(+x, +y); return f1(u + ox) + ' ' + f1(v); }); };

// Single-stroke lettering on a ten-high grid. A tilde marks a curved stroke.
const GLYPH: Record<string, string> = { A: '0a 30 6a/16 56', B: '00 0a/~00 40 52 35 05/~05 45 67 4a 0a', C: '~62 40 13 05 17 4a 68', D: '00 0a/~00 40 65 4a 0a', E: '50 00 0a 5a/05 45', F: '50 00 0a/05 45', G: '~62 40 13 05 17 4a 67/36 66 6a', H: '00 0a/60 6a/05 65', I: '00 0a', J: '~40 47 2a 08', K: '00 0a/50 05 6a', L: '00 0a 5a', M: '0a 10 47 70 8a', N: '0a 00 6a 60', O: '~30 02 08 3a 68 62 30', P: '0a 00/~00 50 63 45 05', Q: '~30 02 08 3a 68 62 30/47 7b', R: '0a 00/~00 50 63 45 05/35 6a', S: '~51 30 02 35 68 3a 09', T: '00 60/30 3a', U: '~00 07 3a 67 60', V: '00 3a 60', W: '00 2a 43 6a 80', X: '00 6a/60 0a', Y: '00 35 60/35 3a', Z: '00 60 0a 6a', ',': '19 0b', '.': '09 0a', '-': '05 35' };
const GWIDE: Record<string, number> = { I: 0, M: 8, W: 8, J: 4, L: 5, E: 5, F: 5, ',': 1, '.': 0, '-': 3 };
function letter(text: string, x: number, y: number, h: number, color = '#2b2023', w = h * 0.115, track = 3.4) {
  const u = h / 10; for (const ch of text.toUpperCase()) { if (ch === ' ') { x += u * 5.4; continue; }
    for (const s of GLYPH[ch].split('/')) { const curved = s[0] === '~', p = s.replace('~', '').split(' ').map((q): P => { const a = parseInt(q[0], 16), b = parseInt(q[1], 16); return [x + a * u * 0.92 + (10 - b) * u * 0.05 + jig(u * 0.2), y + b * u + jig(u * 0.2), curved ? undefined : 1]; }); ink(p, w, color, { a: 0.75, b: 0.6, wob: 0.12 }); }
    x += ((GWIDE[ch] ?? 6) * 0.92 + track) * u; }
  return x;
}
const soft = (d: string, w: number, color: string, load: number) => strokes.push({ d, color, width: w, keep: true, brush: { tip: 'mist', load, dry: 0.1, mix: 0, variation: 0 } });

// Working heights, carried across from one view to the other
for (const [name, y] of [['SHOULDER', Y.shoulder], ['WAIST', Y.waist], ['PAGES OPEN', STRAPS[4]], ['HEM', Y.hem], ['FLOOR', Y.sole]] as [string, number][]) { ink([[110, y + jig(2)], [700, y + jig(2)], [1300, y + jig(2)], [1960, y + jig(2)]], 1.8, '#8d8984', { a: 0.5, b: 0.2, al: 0.6 }); letter(name, 112, y - 26, 15, '#77716d', 1.9); }
soft('M560 2768L840 2768', 54, '#77716c', 0.5); soft('M700 2776L960 2782', 44, '#8d8883', 0.3);
soft('M1250 2768L1640 2768', 54, '#77716c', 0.5); soft('M1500 2776L1820 2782', 44, '#8d8883', 0.3);
let mark = strokes.length; front(); place(mark, FX, poseF);
mark = strokes.length; side(); place(mark, SX, poseS);

// Notes: cloth, trim and the hem seen from above
{
  const X = 2130, lead = '#2b2023';
  letter('Open Book', X, 300, 58, lead, 6.4); letter('Shut from the front.', X, 388, 19, lead, 2.3); letter('Open from the side.', X, 422, 19, lead, 2.3);
  const swatch = (x: number, y: number, w: number, h: number, a: number, pink: number, cut = 1e9) => { const c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number): XY => [x + w / 2 + (u - w / 2) * c - (v - h / 2) * s, y + h / 2 + (u - w / 2) * s + (v - h / 2) * c], out: XY[] = [], run = (x0: number, y0: number, x1: number, y1: number) => { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 13), nx = (y1 - y0) / Math.hypot(x1 - x0, y1 - y0), ny = -(x1 - x0) / Math.hypot(x1 - x0, y1 - y0); for (let i = 0; i < n; i++) { const k = i % 2 ? pink : 0, u = mix(x0, x1, i / n), v = mix(y0, y1, i / n); if (u + v < cut) out.push(at(u + nx * k, v + ny * k)); } }; run(0, 0, w, 0); run(w, 0, w, h); run(w, h, 0, h); run(0, h, 0, 0); raw(shift(out, 6, 8), '#4a434355'); return { out, at }; };
  const S = 196, G = 236, y1 = 560, y2 = 900;
  // Wool, one corner turned to its dyed facing
  { const { out, at } = swatch(X, y1, S, S, -0.03, 7, 2 * S - 80); cloth(out, { ramp: WOOL, amb: 0.08, kd: 0.6, step: 2, smooth: true, bumps: [{ x: X + 60, y: y1 + 70, rx: 70, ry: 60, a: 7 }], passes: FELT, edge: '#12090c', ew: 2.4 }); raw([at(S + 2, S - 78), at(S - 60, S - 70), at(S - 86, S - 6)], '#0c060866'); const c = [at(S + 1, S - 84), at(S - 68, S - 66), at(S - 84, S + 1)]; cloth(c, { ramp: RED, puff: 10, round: 30, step: 2, smooth: true, amb: 0.08, kd: 0.76, passes: [], edge: '#4a0c1a', ew: 2.4 }); }
  letter('Double wool,', X, y1 + 222, 15, lead, 1.9); letter('red silk facing', X, y1 + 247, 15, lead, 1.9);
  // Pages, shut at the top and opening
  { const x = X + G, n = 9, top = Array.from({ length: n }, (_, i): XY => [x + 58 + i * 10, y1 - 4]), bot = Array.from({ length: n }, (_, i): XY => [x - 2 + i * 25, y1 + 198 + 5 * Math.sin(i * 1.4)]); raw(shift([...top, ...bot.slice().reverse()], 6, 8), '#4a434355'); pages(top, null, bot, { lean: 0, red: 7.5 }); }
  letter('Pleated silk,', X + G, y1 + 222, 15, lead, 1.9); letter('edges dyed red', X + G, y1 + 247, 15, lead, 1.9);
  // Rib knit
  { const { out, at } = swatch(X, y2, S, S - 20, 0.03, 0); cloth(out, { ramp: IVORY, amb: 0.2, kd: 0.68, step: 2, smooth: true, bumps: [{ x: X + 70, y: y2 + 60, rx: 80, ry: 60, a: 8 }], passes: [], edge: '#4a4258', ew: 2.4 }); for (let i = 1; i < 22; i++) { ink([at(i * 8.9, 3), at(i * 8.9, S - 23)], 2.8, '#8c8092', { a: 0.8, b: 0.8, al: 0.8 }); for (let v = 8; v < S - 24; v += 7) ink([at(i * 8.9 - 6.4, v), at(i * 8.9 - 4.4, v + 3.4), at(i * 8.9 - 2.4, v)], 1.1, '#a99fae', { al: 0.8 }); } }
  letter('Fine rib knit', X, y2 + 202, 15, lead, 1.9);
  // Leather and stud
  { const { out, at } = swatch(X + G, y2, S, S - 20, -0.02, 0); cloth(out, { ramp: HIDE, amb: 0.1, kd: 0.4, spec: 0.5, gloss: 16, step: 2, smooth: true, folds: [{ p: [at(20, 150) as P, at(90, 90) as P, at(190, 40) as P], w: 22, a: 7 }], passes: [], edge: '#07050a', ew: 2.4 }); const [u, v] = at(S / 2, S / 2 - 10); dot(u + 3, v + 5, 17, '#050306'); dot(u, v, 15, '#77706c'); dot(u - 2, v - 2, 11.5, '#c9c2b8'); dot(u - 5, v - 6, 4, '#ffffff'); }
  letter('Calf leather,', X + G, y2 + 202, 15, lead, 1.9); letter('steel studs', X + G, y2 + 227, 15, lead, 1.9);
  // Hem from above
  const plan = (cx: number, cy: number, gap: number, spread: number, skew: number) => { for (const s of [-1, 1]) { const n = 15, z: P[] = Array.from({ length: n }, (_, i): P => { const v = i / (n - 1); return [cx + s * (70 + (i % 2 ? spread : 0)) + skew * v * 0.5, cy - gap + 2 * gap * v, 1]; }); ink(z, 3, '#8d3a34', { a: 0.9, b: 0.9 }); z.forEach((p, i) => i % 2 && dot(p[0], p[1], 4.2, '#d63a26')); }
    ink([[cx - 78 + skew * 0.5, cy + gap + 7], [cx + skew * 0.5, cy + gap + 18], [cx + 78 + skew * 0.5, cy + gap + 7]], 11, '#55352f', { a: 0.9, b: 0.9, wob: 0.05 }); ink([[cx - 78, cy - gap - 7], [cx, cy - gap - 18], [cx + 78, cy - gap - 7]], 11, '#55352f', { a: 0.9, b: 0.9, wob: 0.05 }); };
  // One strap, close up
  { const y0 = 1300, ys = 1500, yb = 1850, R = X + 432, e1 = spline([[X + 132, y0], [X + 126, ys], [X + 78, yb]]), e2 = spline([[X + 300, y0], [X + 306, ys], [X + 356, yb]]);
    raw([[X + 6, y0 + 8], [R + 6, y0 + 8], [R + 6, yb + 8], [X + 6, yb + 8]], '#4a434355');
    const n = 10, tp = Array.from({ length: n }, (_, i): XY => [mix(X + 118, X + 314, i / (n - 1)), ys]), bt = Array.from({ length: n }, (_, i): XY => [mix(X + 44, X + 392, i / (n - 1)), yb + 24]); pages(tp, null, bt, { lean: 0, red: 13 });
    const a = e1.filter((p) => p[1] < ys + 8).map(([x, y]): XY => [x - 6, y]), c = e2.filter((p) => p[1] < ys + 8).map(([x, y]): XY => [x + 6, y]); block([...a, ...c.slice().reverse()], [a, c], n);
    raw([[X - 12, yb], [R + 12, yb], [R + 12, yb + 44], [X - 12, yb + 44]], PAPER); raw([[X + 6, yb], [R + 6, yb], [R + 6, yb + 8], [X + 6, yb + 8]], '#4a434355');
    for (const [E, s, far] of [[e1, -1, X], [e2, 1, R]] as [XY[], number, number][]) { ink(shift(E, -s * 6), 12, '#0c0608', { raw: true, a: 1, b: 1, al: 0.35 }); cloth([[far, y0], ...E, [far, yb]], { ramp: WOOL, amb: s < 0 ? 0.1 : 0.03, kd: 0.6, smooth: true, passes: FELT, edge: '#12090c', ew: 3 }); const g = shift(E, s * 30); ink(g, 7, '#1a0e10', { raw: true, a: 1, b: 1 }); ink(shift(g, 4), 2.4, '#8f6656', { raw: true, a: 1, b: 1 }); stitches(shift(g, -s * 14), '#a87d6a', 20); ink(shift(E, s * 5), 4, '#b48a76', { raw: true, a: 1, b: 1, al: 0.8 }); }
    const st = tube([[X + 62, ys - 2], [X + 216, ys - 12], [X + 370, ys - 2]], [[0, 18], [1, 18]]); ink(shift(spline([[X + 64, ys + 16], [X + 216, ys + 8], [X + 370, ys + 16]]), 2, 8), 22, '#0b0a18', { raw: true, a: 1, b: 1, al: 0.42 });
    cloth(st.poly, { ramp: HIDE, puff: 14, round: 17, step: 1.5, smooth: true, amb: 0.1, kd: 0.45, spec: 0.5, gloss: 22, dir: () => 0, passes: [{ w: 2, len: 30, k: 0.3, v: 0.03, al: 0.5 }], edge: '#07050a', ew: 3 });
    for (const x of [X + 86, X + 346]) { dot(x + 2, ys + 1, 12, '#050306'); dot(x, ys - 3, 10.5, '#77706c'); dot(x - 1.4, ys - 4.6, 8, '#c9c2b8'); dot(x - 4, ys - 7.6, 3, '#ffffff'); } }
  letter('Five straps hold the', X, 1884, 15, lead, 1.9); letter('pages shut to the hip.', X, 1909, 15, lead, 1.9);
  letter('Hem from above', X, 2130, 19, lead, 2.3);
  plan(X + 100, 2290, 34, 26, 0); plan(X + G + 96, 2290, 84, 26, 0);
  letter('Standing', X + 50, 2424, 15, lead, 1.9); letter('Walking', X + G + 52, 2424, 15, lead, 1.9);
  letter('Front', FX - 40, 2856, 19, lead, 2.3); letter('Side', SX - 60, 2856, 19, lead, 2.3);
}
place(0, 0, (x, y) => [x, y - 100]);
export const study = { title: 'Open Book', width: W, height: H, paper: PAPER, strokes };
