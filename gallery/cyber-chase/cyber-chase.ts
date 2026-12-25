// Night Courier, second cut. A chase in eight shots, each with its own angle.
// Everything is laid out in metres and seen through a free camera. frame(t) returns a Sketchbook study.
type P2 = [number, number]; type P3 = [number, number, number];
type Brush = { tip: string; load?: number; dry?: number; mix?: number; variation?: number; clip?: string };
type Stroke = { d: string; color: string; width: number; keep: boolean; pass: number; brush?: Brush };
export const W = 1600, H = 900;
const TAU = Math.PI * 2, { sin, cos, abs, min, max, floor, hypot, exp, round, PI } = Math;
const hash = (...n: number[]) => { let h = 2166136261; for (const v of n) { h = Math.imul(h ^ (floor(v * 1013) | 0), 16777619); h ^= h >>> 13; } h = Math.imul(h ^ (h >>> 16), 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const cap = (t: number, a = 0, b = 1) => max(a, min(b, t));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (a: number, b: number, x: number) => { const t = cap((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rgbs = new Map<string, number[]>();
const rgb = (h: string) => { let v = rgbs.get(h); if (!v) rgbs.set(h, (v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)))); return v; };
const blend = (a: string, b: string, t: number) => { const p = rgb(a), q = rgb(b), k = cap(t); return '#' + p.map((v, i) => round(mix(v, q[i], k)).toString(16).padStart(2, '0')).join(''); };
const alpha = (c: string, a: number) => c.slice(0, 7) + round(cap(a) * 255).toString(16).padStart(2, '0');
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], plus = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: P3): P3 => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp3 = (a: P3, b: P3, t: number): P3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const gauss = (v: number, s: number) => exp(-(v / s) * (v / s));

// ---- one frame's state
type Pal = { top: string; sky: string; low: string; high: string; hy: number; L: number; street: string; key: string; rim: string };
let T = 0, strokes: Stroke[] = [], eye: P3 = [0, 0, 0], R: P3 = [1, 0, 0], U: P3 = [0, 1, 0], D: P3 = [0, 0, 1], F = 1000, flip = false, pal: Pal;
const add = (d: string, color: string, width = 0, brush?: Brush) => { if (d) strokes.push({ d, color, width, keep: true, pass: 1, brush }); };
const aim = (from: P3, to: P3, roll = 0, zoom = 1000, up: P3 = [0, 1, 0]) => { eye = from; D = unit(sub(to, from)); const r = unit(cross(up, D)), u = cross(D, r), c = cos(roll), s = sin(roll); R = [r[0] * c + u[0] * s, r[1] * c + u[1] * s, r[2] * c + u[2] * s]; U = [u[0] * c - r[0] * s, u[1] * c - r[1] * s, u[2] * c - r[2] * s]; F = zoom; };
const view = (): P3 => (flip ? [eye[0], -eye[1], eye[2]] : eye); // the eye as the reflected world sees it
const see = (p: P3): P3 => { const a = p[0] - eye[0], b = (flip ? -p[1] : p[1]) - eye[1], c = p[2] - eye[2]; return [a * R[0] + b * R[1] + c * R[2], a * U[0] + b * U[1] + c * U[2], a * D[0] + b * D[1] + c * D[2]]; };
const lens = (q: P3): P2 => [W / 2 + (q[0] * F) / q[2], H / 2 - (q[1] * F) / q[2]];
const NEAR = 0.3, num = (v: number) => cap(v, -400000, 400000).toFixed(1);
const path = (p: P2[]) => { let s = 'M'; for (let i = 0; i < p.length; i++) s += (i ? 'L' : '') + num(p[i][0]) + ' ' + num(p[i][1]); return s + 'Z'; };
const poly = (pts: P3[]): string => {
  const q = pts.map(see); let out = q, cut = false; for (const v of q) if (v[2] < NEAR) cut = true;
  if (cut) { out = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; if (a[2] >= NEAR) out.push(a); if (a[2] >= NEAR !== b[2] >= NEAR) { const k = (NEAR - a[2]) / (b[2] - a[2]); out.push([mix(a[0], b[0], k), mix(a[1], b[1], k), NEAR]); } } }
  if (out.length < 3) return ''; const s = out.map(lens); let l = 1e9, r = -1e9, o = 1e9, b = -1e9;
  for (const [x, y] of s) { l = min(l, x); r = max(r, x); o = min(o, y); b = max(b, y); }
  return r < 0 || l > W || b < 0 || o > H || (r - l < .3 && b - o < .3) ? '' : path(s);
};
const flat = (p: P3[], c: string) => add(poly(p), c);
const spot = (x: number, y: number, w: number, c: string, load: number, dry = .3, tip = 'glow') => { if (w < 2.5 || load < .01 || x < -w || x > W + w || y < -w || y > H + w) return; add(`M${num(x)} ${num(y)}L${num(x + .6)} ${num(y)}`, c, min(1600, w), { tip, load: cap(load), dry, variation: 0 }); };
const dab = (p: P3, size: number, c: string, load: number, dry = .3, most = 900) => { const q = see(p); if (q[2] < .4) return; const [x, y] = lens(q); spot(x, y, min(most, (size * F) / q[2]), c, load, dry); };
const beam = (a: P3, b: P3, size: number, c: string, load: number, dry = .4, least = 3) => { const p = see(a), q = see(b); if (p[2] < .5 || q[2] < .5) return; const [x, y] = lens(p), [u, v] = lens(q), w = cap((size * F * 2) / (p[2] + q[2]), least, 300); if (max(x, u) < -w || min(x, u) > W + w || max(y, v) < -w || min(y, v) > H + w || hypot(x - u, y - v) > 4500) return; add(`M${num(x)} ${num(y)}L${num(u)} ${num(v + .3)}`, c, w, { tip: 'glow', load: cap(load), dry, variation: 0 }); };
const ribbon = (pts: P3[], wide: number | ((g: number) => number), c: string, least = .9) => { let d = ''; const q = pts.map(see); for (let i = 0; i + 1 < q.length; i++) { if (q[i][2] < NEAR || q[i + 1][2] < NEAR) continue; const [x, y] = lens(q[i]), [u, v] = lens(q[i + 1]), l = hypot(u - x, v - y); if (l < .2 || l > 5000 || max(x, u) < 0 || min(x, u) > W || max(y, v) < 0 || min(y, v) > H) continue; const g = (k: number) => max(least, ((typeof wide === 'number' ? wide : wide(k / (q.length - 1))) * F) / q[min(k, q.length - 1)][2]) / 2, a = g(i), b = g(i + 1), nx = -(v - y) / l, ny = (u - x) / l, e = .35; const ex = ((u - x) / l) * e, ey = ((v - y) / l) * e; d += path([[x + nx * a - ex, y + ny * a - ey], [u + nx * b + ex, v + ny * b + ey], [u - nx * b + ex, v - ny * b + ey], [x - nx * a - ex, y - ny * a - ey]]); } add(d, c); };
const far = (p: P3) => { const e = view(); return hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]); };
const smog = (y: number) => blend(pal.low, pal.high, abs(y) / pal.hy);
const air = (c: string, d: number, y: number, k = 1) => blend(c, smog(round(y / 12) * 12), round((1 - exp(-max(0, d) / pal.L)) * k * 30) / 30);

// ---- solids are drawn back to front from their true positions
type Solid = { a: P3; b: P3; draw: () => void; s?: number[] };
let solids: Solid[] = [];
const put = (a: P3, b: P3, draw: () => void) => solids.push({ a, b, draw });
const order = (A: Solid, B: Solid, e: P3): number => { let a = false, b = false, apart = false; for (let i = 0; i < 3; i++) { if (A.a[i] >= B.b[i] - .02) { apart = true; if (e[i] <= A.a[i]) a = true; if (e[i] >= B.b[i]) b = true; } else if (B.a[i] >= A.b[i] - .02) { apart = true; if (e[i] <= B.a[i]) b = true; if (e[i] >= A.b[i]) a = true; } } if (!apart) { const d = (S: Solid) => hypot(...S.a.map((v, i) => (v + S.b[i]) / 2 - e[i])); return d(A) > d(B) ? 1 : -1; } return a === b ? 0 : a ? 1 : -1; };
const drain = () => {
  const e = view(), live: Solid[] = [];
  for (const s of solids) {
    let l = 1e9, r = -1e9, o = 1e9, b = -1e9, front = false, back = false;
    for (let i = 0; i < 8; i++) { const q = see([i & 1 ? s.a[0] : s.b[0], i & 2 ? s.a[1] : s.b[1], i & 4 ? s.a[2] : s.b[2]]); if (q[2] < NEAR) { back = true; continue; } front = true; const [x, y] = lens(q); l = min(l, x); r = max(r, x); o = min(o, y); b = max(b, y); }
    if (!front) continue; if (back) { l = o = -1e5; r = b = 1e5; } if (r < -160 || l > W + 160 || b < -160 || o > H + 160) continue; s.s = [l, r, o, b]; live.push(s);
  }
  const reach = (s: Solid) => hypot(...s.a.map((v, i) => max(v - e[i], 0, e[i] - s.b[i]))); live.sort((a, b) => reach(b) - reach(a));
  const n = live.length, before: number[][] = live.map(() => []);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const p = live[i].s!, q = live[j].s!; if (p[0] > q[1] || q[0] > p[1] || p[2] > q[3] || q[2] > p[3]) continue; const k = order(live[i], live[j], e); if (k > 0) before[j].push(i); else if (k < 0) before[i].push(j); }
  const mark = new Uint8Array(n), visit = (i: number) => { if (mark[i]) return; mark[i] = 1; for (const j of before[i]) visit(j); live[i].draw(); }; for (let i = 0; i < n; i++) visit(i); solids = [];
};

// ---- the city
type Box = { a: P3; b: P3; id: number; shops?: boolean };
const walls = ['#1d2b2e', '#26292a', '#1a2628', '#302a25', '#182423', '#2a2f2c'];
const lampWarm = ['#ffb75e', '#ffd9a0', '#ff9440'], lampCold = ['#c9f2dc', '#8fe0d6'];
const signInk = ['#ff3a2b', '#ffb02a', '#e9fff2', '#2fe6c8', '#ff3a2b', '#f4e02a'];
const street = (seed: number, half: number, long: number, rows: number, tall: [number, number], from = -120): Box[] => {
  const out: Box[] = [];
  for (let r = 0; r < rows; r++) for (const s of [-1, 1]) { let z = from + r * 9, k = 0; while (z < long + r * 50) {
    const id = seed * 7919 + r * 1000 + (s > 0 ? 500 : 0) + k++, len = 15 + hash(id, 1) * 21 + r * 7, x = half + [0, 38, 84, 140, 210][r] + (r ? 6 : 1.8) * hash(id, 2), wide = [32, 38, 48, 60, 70][r], h = mix(tall[0], tall[1], hash(id, 3) ** 1.6) * (1 + r * .16);
    const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, n: number, shops = false) => out.push({ a: [s > 0 ? x0 : -x1, y0, z0], b: [s > 0 ? x1 : -x0, y1, z1], id: id * 7 + n, shops });
    const cut = h * (.38 + hash(id, 4) * .3), inset = 2 + hash(id, 5) * 5; box(x, x + wide, 0, cut, z, z + len, 0, r === 0); box(x + inset, x + wide - 2, cut, h, z + 1.5, z + len - 1.5, 1);
    if (r < 2 && hash(id, 6) > .45) { const y = 14 + hash(id, 7) * cut * .55, o = 2 + hash(id, 8) * (half > 9 ? 3.2 : 1.6); box(x - o, x, y, y + 6 + hash(id, 9) * 15, z + len * .2, z + len * (.5 + hash(id, 10) * .35), 2); }
    if (hash(id, 11) > .4) box(x + wide * .3, x + wide * .7, h, h + 5 + hash(id, 12) * 16, z + len * .25, z + len * .7, 3);
    z += len + (k % 5 === 4 ? 13 : .9);
  } }
  return out;
};
type Ink = Map<string, string>;
const facade = (B: Box, axis: 0 | 2, s: number) => {
  const len = axis ? B.b[0] - B.a[0] : B.b[2] - B.a[2], h = B.b[1] - B.a[1], X = s > 0 ? B.b[axis] : B.a[axis], e = view();
  const at = (u: number, v: number, o = 0): P3 => (axis ? [B.a[0] + u, B.a[1] + v, X + s * o] : [X + s * o, B.a[1] + v, B.a[2] + u]);
  if (!poly([at(0, 0), at(len, 0), at(len, h), at(0, h)])) return;
  const layers: Ink[] = [new Map(), new Map(), new Map(), new Map(), new Map()], ink = (k: number, c: string, d: string) => { if (d) layers[k].set(c, (layers[k].get(c) ?? '') + d); };
  const rect = (u: number, v: number, w: number, t: number, o = 0) => poly([at(u, v, o), at(u + w, v, o), at(u + w, v + t, o), at(u, v + t, o)]);
  const eu = axis ? e[0] - B.a[0] : e[2] - B.a[2], ev = e[1] - B.a[1];
  const nub = (u: number, v: number, w: number, t: number, o: number, c: string) => { if (ev > v + t) ink(3, blend(c, pal.high, .35), poly([at(u, v + t), at(u + w, v + t), at(u + w, v + t, o), at(u, v + t, o)])); if (ev < v) ink(3, blend(c, '#000000', .5), poly([at(u, v), at(u + w, v), at(u + w, v, o), at(u, v, o)])); if (eu < u) ink(3, blend(c, '#000000', .3), poly([at(u, v), at(u, v + t), at(u, v + t, o), at(u, v, o)])); if (eu > u + w) ink(3, blend(c, '#000000', .3), poly([at(u + w, v), at(u + w, v + t), at(u + w, v + t, o), at(u + w, v, o)])); ink(4, c, rect(u, v, w, t, o)); };
  const nu = max(1, round(len / 9)), nv = max(1, round(h / 12)), pw = len / nu, ph = h / nv, base = blend(walls[floor(hash(B.id, 20) * 6)], axis ? '#0a1012' : '#3a4a48', axis ? .3 : .12);
  const warm = hash(B.id, 21) < .62, busy = .1 + hash(B.id, 22) * .26;
  for (let iu = 0; iu < nu; iu++) { const style = floor(hash(B.id, axis, s, iu) * 5), pipe = hash(B.id, iu, 23) < .42;
    for (let iv = 0; iv < nv; iv++) {
      const u0 = iu * pw, v0 = iv * ph, y = B.a[1] + v0 + ph / 2, d = far(at(u0 + pw / 2, v0 + ph / 2)), px = F / d, seed = hash(B.id, axis, iu, iv, s), shop = B.shops && !axis && iv === 0;
      const body = rect(u0 - .04, v0 - .04, pw + .08, ph + .08); if (!body) continue;
      const tone = blend(blend(base, '#0b1113', seed * .35), pal.street, .5 * exp(-y / 13)), fog = (c: string, k = 1) => air(c, d, y, k); ink(0, fog(tone), body);
      const dark = fog(blend(tone, '#04080a', .62)), light = fog(blend(tone, pal.key, .2));
      if (px > 2) { ink(1, dark, rect(u0, v0, .16, ph)); if (px > 5) { ink(1, light, rect(u0 + .16, v0, .07, ph)); for (let k = 0; k < 4; k++) { const u = u0 + hash(seed, k) * pw, t = ph * (.2 + .6 * hash(seed, k, 1)); ink(1, alpha(dark, .5), poly([at(u, v0 + ph), at(u + .25 + hash(seed, k, 2) * .6, v0 + ph), at(u + .2, v0 + ph - t)])); } } }
      if (shop) { if (px > 3) shopFront(at, u0, pw, ph, seed, d, ink, nub, rect); continue; }
      const kind = seed > .86 ? 4 : style, fh = 3.05, nf = max(1, floor(ph / fh)), fp = ph / nf;
      for (let f = 0; f < nf; f++) {
        const v = v0 + f * fp;
        if (kind === 0 || kind === 3) { const nc = max(2, round(pw / (kind ? 3 : 2.2))), cw = pw / nc; for (let c = 0; c < nc; c++) { const q = hash(seed, f, c), u = u0 + c * cw + cw * .18, ww = cw * .64, wh = fp * (kind ? .62 : .5), on = q < busy + (hash(seed, f) < .2 ? .3 : 0); if (!on && px < 3.2) continue; const d2 = rect(u, v + fp * .22, ww, wh); if (on) { const l = warm ? lampWarm[floor(q * 977) % 3] : lampCold[floor(q * 977) % 2]; ink(2, fog(blend(l, tone, .12 + .5 * hash(q, 3)), .72), d2); if (px > 13) { ink(3, fog(blend(l, tone, .7), .8), rect(u, v + fp * .22, ww, wh * (.2 + .4 * hash(q, 4)))); ink(4, dark, rect(u + ww * .48, v + fp * .22, .09, wh)); } } else ink(2, dark, d2);
          if (px > 7 && hash(q, 8) < .3) nub(u + ww * .1, v + .02, min(1.05, ww * .8), fp * .2, .55, fog(blend(tone, '#8b9a94', .3))); }
          if (kind === 3 && px > 3) { nub(u0 + .3, v, pw - .6, .22, 1, fog(blend(tone, '#7b8880', .2))); if (px > 9) { let bars = ''; for (let b = 0; b < pw - .8; b += .5) bars += rect(u0 + .4 + b, v + .22, .06, .85, 1); ink(4, dark, bars + rect(u0 + .3, v + 1.05, pw - .6, .08, 1)); } } }
        else if (kind === 1) { ink(1, dark, rect(u0 + .3, v + fp * .3, pw - .6, fp * .42)); if (hash(seed, f, 5) < busy * 1.7) { const u = u0 + .3 + hash(seed, f, 6) * pw * .5, l = warm ? lampWarm[f % 3] : lampCold[f % 2]; ink(2, fog(blend(l, tone, .25), .72), rect(u, v + fp * .36, min(pw - .6 - (u - u0 - .3), pw * (.2 + .5 * hash(seed, f, 7))), fp * .3)); } }
        else if (kind === 2) { if (px > 3) for (let c = 0; c < 6; c++) ink(1, dark, rect(u0 + (c + .5) * (pw / 6), v, .22, fp)); if (hash(seed, f, 9) < .22) ink(2, fog(f % 2 ? '#ff4a2e' : '#ffc06a', .6), rect(u0 + pw * .45, v + 1, .5, .5)); }
        else if (px > 2.5) for (let c = 0; c < 4; c++) ink(1, dark, rect(u0 + .7, v + (c + .2) * (fp / 4), pw - 1.4, fp * .12));
      }
      if (px > 3 && iv % 2 === 0) nub(u0, v0 + ph - .35, pw, .35, .5, fog(blend(tone, '#7b8880', .16)));
      if (px > 4 && pipe) { nub(u0 + pw * .86, v0, .34, ph, .5, fog(blend(tone, seed > .5 ? '#7a4a2c' : '#6d7c76', .45))); nub(u0 + pw * .86 - .08, v0 + ph * .5, .5, .3, .58, dark); }
    } }
  for (const l of layers) for (const [c, d] of l) add(d, c);
};
type Draw = (k: number, c: string, d: string) => void;
const mark = (at: (u: number, v: number) => P3, seed: number, w: number) => { // invented writing on a unit cell
  let d = ''; const bar = (a: P2, b: P2) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1, x = ((b[1] - a[1]) / l) * w, y = ((b[0] - a[0]) / l) * w; d += poly([at(a[0] - x, a[1] + y), at(b[0] - x, b[1] + y), at(b[0] + x, b[1] - y), at(a[0] + x, a[1] - y)]); };
  const g = [.1, .5, .9]; bar([.06, g[floor(hash(seed, 1) * 3)]], [.94, g[floor(hash(seed, 1) * 3)]]); bar([g[floor(hash(seed, 2) * 3)], .04], [g[floor(hash(seed, 2) * 3)], .96]);
  for (let k = 0; k < 3; k++) { const a = floor(hash(seed, k, 3) * 3), b = floor(hash(seed, k, 4) * 3), v = hash(seed, k, 5); if (v < .4) bar([.2, g[a]], [.8, g[a]]); else if (v < .7) bar([g[a], .2], [g[a], .7]); else if (v < .88) bar([g[a], g[b]], [g[(a + 1) % 3], g[(b + 1) % 3]]); else bar([.32, .28], [.44, .4]); } return d;
};
function shopFront(at: (u: number, v: number, o?: number) => P3, u0: number, pw: number, ph: number, seed: number, d: number, ink: Draw, nub: (u: number, v: number, w: number, t: number, o: number, c: string) => void, rect: (u: number, v: number, w: number, t: number, o?: number) => string) {
  const px = F / d, c = signInk[floor(seed * 977) % 6], warm = seed < .66, lit = warm ? '#ffb057' : '#bff2df', fog = (k: string) => air(k, d, 3, .7), shut = hash(seed, 40) < .2;
  if (shut) { for (let k = 0; k < 9; k++) ink(1, fog('#0c1416'), rect(u0 + .5, .2 + k * .4, pw - 1, .16)); }
  else {
    ink(1, fog(lit), rect(u0 + .5, .1, pw - 1, 3.5)); ink(2, fog(blend(lit, '#5a2c12', warm ? .45 : .6)), rect(u0 + .5, 2.5, pw - 1, 1.1)); ink(2, fog(blend(lit, '#fff6df', .55)), rect(u0 + .5, 2.35, pw - 1, .12));
    if (px > 9) { for (let r = 0; r < 3; r++) { ink(3, fog('#3a2116'), rect(u0 + .7, 1.35 + r * .5, pw - 1.4, .07)); for (let k = 0; k < pw * 2.4; k++) if (hash(seed, r, k) < .7) ink(3, fog(['#c3331f', '#f0d23c', '#1f5b50', '#6b3a1e', '#f2ead0'][floor(hash(seed, r, k, 1) * 5)]), rect(u0 + .8 + k * .38, 1.42 + r * .5, .16 + .14 * hash(seed, k), .14 + .22 * hash(seed, r, k, 2))); }
      ink(4, fog('#1b1210'), rect(u0 + .5, .1, pw - 1, 1)); ink(4, fog('#8a3a1a'), rect(u0 + .5, 1.02, pw - 1, .1)); const m = u0 + 1.2 + hash(seed, 41) * (pw - 3); ink(4, fog('#130d0d'), poly([at(m, .9), at(m + .9, .9), at(m + .82, 1.75), at(m + .62, 1.88), at(m + .62, 2.16), at(m + .3, 2.16), at(m + .3, 1.88), at(m + .08, 1.75)])); }
    const aw = hash(seed, 42) < .5 ? '#7c1d14' : '#164a44'; ink(4, fog(blend(aw, '#000000', .2)), poly([at(u0 + .2, 3.7, .1), at(u0 + pw - .2, 3.7, .1), at(u0 + pw - .2, 3.1, 1.6), at(u0 + .2, 3.1, 1.6)])); for (let k = 0; k < 8; k += 2) { const a = u0 + .2 + (k * (pw - .4)) / 8, b = a + (pw - .4) / 8; ink(4, fog('#d8c79a'), poly([at(a, 3.7, .1), at(b, 3.7, .1), at(b, 3.1, 1.6), at(a, 3.1, 1.6)])); }
  }
  nub(u0 + .3, 4.1, pw - .6, 1.9, .5, fog('#0c1112')); const n = max(2, floor((pw - 1) / 1.7)), pow = power(seed * 91);
  for (let k = 0; k < n; k++) { const g = mark((a, b) => at(u0 + .7 + k * 1.7 + a * 1.35, 4.4 + b * 1.3, .52), seed * 1000 + k, .09); ink(4, fog(blend('#1c1412', c, pow)), g); }
  if (px > 6) { ink(4, fog(blend('#1c1412', c, pow)), rect(u0 + .4, 4.2, pw - .8, .09, .52) + rect(u0 + .4, 5.82, pw - .8, .09, .52)); }
  if (ph > 8) for (let k = 0; k < 3; k++) { const u = u0 + .8 + k * (pw / 3.2); const on = hash(seed, k, 44) < .5; ink(2, fog(on ? '#f0a95c' : '#0b1214'), rect(u, 7, pw / 4.4, ph - 8.4)); if (px > 8) { const ww = pw / 4.4, hh = ph - 8.4; if (on) { ink(3, fog('#b86f34'), rect(u, 7 + hh * .62, ww, hh * .38)); ink(3, fog('#7c3f20'), rect(u, 7, ww * .24, hh)); if (hash(seed, k, 45) < .5) ink(3, fog('#1c1210'), rect(u + ww * .45, 7, ww * .3, hh * .46) + rect(u + ww * .52, 7 + hh * .46, ww * .16, hh * .13)); } else ink(3, fog('#1d3134'), poly([at(u, 7 + hh * .3), at(u + ww, 7 + hh * .75), at(u + ww, 7 + hh * .95), at(u, 7 + hh * .5)])); ink(4, fog('#0a0f10'), rect(u + ww * .48, 7, .09, hh) + rect(u, 7 + hh * .6, ww, .09)); } if (px > 8) nub(u, 6.5, 1, .55, .6, fog('#56645f')); }
}
const power = (i: number) => { const q = hash(i, 35); return q > .8 ? (hash(i, floor(T * 11)) > .8 ? .3 : 1) : 1; };
const drawBox = (B: Box) => {
  const e = view(); if (e[1] > B.b[1]) { const d = far(lerp3(B.a, B.b, .5)), y = B.b[1], q = (i: number, c: string) => flat([[B.a[0] + i, y, B.a[2] + i], [B.b[0] - i, y, B.a[2] + i], [B.b[0] - i, y, B.b[2] - i], [B.a[0] + i, y, B.b[2] - i]], air(c, d, y)); q(0, '#4b5a57'); q(.8, '#182225'); if (F / d > 2) { const w = B.b[0] - B.a[0], l = B.b[2] - B.a[2]; for (let k = 0; k < 7; k++) { const x = B.a[0] + 1.5 + hash(B.id, k, 50) * (w - 6), z = B.a[2] + 1.5 + hash(B.id, k, 51) * (l - 6), a = 1 + 3 * hash(B.id, k, 52), c = air(k % 3 ? '#2b3937' : '#3f3428', d, y); flat([[x, y, z], [x + a, y, z], [x + a, y, z + 2], [x, y, z + 2]], c); if (k === 3) { flat(disk([x + 2, y + .1, z + 2], 1.9, 1), air('#0c1315', d, y)); for (let b = 0; b < 5; b++) { const g = (b / 5) * TAU + T * 6; flat([[x + 2, y + .15, z + 2], [x + 2 + cos(g) * 1.7, y + .15, z + 2 + sin(g) * 1.7], [x + 2 + cos(g + .45) * 1.7, y + .15, z + 2 + sin(g + .45) * 1.7]], air('#4f625d', d, y)); } } } } }
  if (e[1] < B.a[1]) flat([[B.a[0], B.a[1], B.a[2]], [B.b[0], B.a[1], B.a[2]], [B.b[0], B.a[1], B.b[2]], [B.a[0], B.a[1], B.b[2]]], air('#0a1011', far(lerp3(B.a, B.b, .5)), B.a[1]));
  if (e[2] < B.a[2]) facade(B, 2, -1); if (e[2] > B.b[2]) facade(B, 2, 1); if (e[0] < B.a[0]) facade(B, 0, -1); if (e[0] > B.b[0]) facade(B, 0, 1);
};
const disk = (c: P3, r: number, axis: number, n = 20): P3[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, p: P3 = [...c]; p[(axis + 1) % 3] += cos(a) * r; p[(axis + 2) % 3] += sin(a) * r; return p; });
const plain = (a: P3, b: P3, c: string) => { const e = view(), d = far(lerp3(a, b, .5)), f = (k: string) => air(k, d, a[1]); const q = (p: P3[], k: string) => flat(p, f(k)); if (e[1] > b[1]) q([[a[0], b[1], a[2]], [b[0], b[1], a[2]], [b[0], b[1], b[2]], [a[0], b[1], b[2]]], blend(c, '#9fb4ac', .28)); if (e[1] < a[1]) q([[a[0], a[1], a[2]], [b[0], a[1], a[2]], [b[0], a[1], b[2]], [a[0], a[1], b[2]]], blend(c, '#000000', .55)); for (const i of [0, 2] as const) { const o = 2 - i, put2 = (x: number, k: string) => { const p = (u: number, v: number): P3 => { const r: P3 = [0, v, 0]; r[i] = x; r[o] = u; return r; }; q([p(a[o], a[1]), p(b[o], a[1]), p(b[o], b[1]), p(a[o], b[1])], k); }; if (e[i] < a[i]) put2(a[i], i ? blend(c, '#000000', .25) : c); if (e[i] > b[i]) put2(b[i], i ? blend(c, '#000000', .25) : c); } };

// Signs hang off the walls, wires sag between them, and cars fill the lanes.
const signs = (seed: number, half: number, from: number, to: number, step: number, top: number) => {
  for (let i = 0, z = from; z < to; i++, z += step) {
    const s = i % 2 ? 1 : -1, r = (k: number) => hash(seed, i, k), w = min(half * .42, 2 + r(1) * 2.8), n = 2 + floor(r(2) * 5), y = 7 + r(3) ** 1.4 * top, c = signInk[floor(r(4) * 6)], x0 = s > 0 ? half - w : -half, hgt = n * w * .95 + .7, zz = z + r(5) * step * .6, solid = i % 5 === 2, pw = power(seed + i);
    if (r(6) < .7) put([x0, y, zz], [x0 + w, y + hgt, zz + .5], () => {
      const front = view()[2] < zz ? zz : zz + .5, dir = front === zz ? 1 : -1, P = (u: number, v: number): P3 => [x0 + (dir > 0 ? u : w - u), y + v, front], d = far([x0, y, zz]), col = air(blend('#1a1413', c, pw), d * .45, y); if (F / d < .5) return;
      dab([x0 + w / 2, y + hgt / 2, zz], hgt * 1.9, c, .2 * pw, .1, 700); plain([x0, y, zz], [x0 + w, y + hgt, zz + .5], solid ? blend('#1a1413', c, pw * .9) : '#0b1011'); if (solid) flat([P(0, 0), P(w, 0), P(w, hgt), P(0, hgt)], col); else for (const [u, v, a, b] of [[.12, .12, w - .24, .1], [.12, hgt - .22, w - .24, .1], [.12, .12, .1, hgt - .24], [w - .22, .12, .1, hgt - .24]]) flat([P(u, v), P(u + a, v), P(u + a, v + b), P(u, v + b)], col);
      let g = ''; for (let k = 0; k < n; k++) g += mark((a, b) => P(w * .17 + a * w * .66, .55 + k * w * .95 + b * w * .72), seed * 100 + i * 10 + k, .085); add(g, solid ? air('#0d0b0a', d * .5, y) : col); if (!solid && F / d > 8) { let h2 = ''; for (let k = 0; k < n; k++) h2 += mark((a, b) => P(w * .17 + a * w * .66, .55 + k * w * .95 + b * w * .72), seed * 100 + i * 10 + k, .03); add(h2, blend(col, '#ffffff', .75 * pw)); }
    });
    else { const S = 6 + r(7) * 9, h2 = 5 + r(8) * 8, yy = 13 + r(9) * top, X = s * (half - .1); put([min(X, X - s * .5), yy, zz], [max(X, X - s * .5), yy + h2, zz + S], () => screen(X - s * .5, -s, yy, zz, S, h2, seed + i, c)); }
  }
};
const screen = (X: number, s: number, y: number, z: number, w: number, h: number, id: number, c: string) => {
  const d = far([X, y, z]), P = (u: number, v: number): P3 => [X, y + v, z + (s > 0 ? w - u : u)], q = (u: number, v: number, a: number, b: number) => poly([P(u, v), P(u + a, v), P(u + a, v + b), P(u, v + b)]), f = (k: string) => air(k, d * .45, y); if ((view()[0] - X) * s < 0) return;
  dab([X, y + h / 2, z + w / 2], w * 2.2, c, .22, 0, 900); add(q(-.3, -.3, w + .6, h + .6), f('#080c0d')); add(q(0, 0, w, h), f(blend(c, '#0a0d0d', .82)));
  const oval = (u: number, v: number, a: number, b: number) => poly(Array.from({ length: 26 }, (_, i) => P(cap(u + cos((i / 26) * TAU) * a, 0, w), cap(v + sin((i / 26) * TAU) * b, 0, h))));
  const kind = floor(hash(id, 70) * 3);
  if (kind === 0) { const m = h / 2, open = 1 - .95 * max(0, 1 - abs(((T + id) % 2.7) - 1.3) / .1), lid: P3[] = [], lo: P3[] = []; for (let a = 0; a <= 16; a++) { const g = a / 16, v = sin(g * PI) * h * .34 * open + .06; lid.push(P(w * .08 + g * w * .84, m + v)); lo.unshift(P(w * .08 + g * w * .84, m - v * .8)); } flat([...lid, ...lo], f('#f6efe0')); const lx = w / 2 + sin(T * 2 + id) * w * .13, r = min(h * .27, w * .2); add(oval(lx, m, r, min(r, h * .3 * open)), f(c)); add(oval(lx, m, r * .5, min(r * .5, h * .28 * open)), f('#0b0d0d')); add(oval(lx - r * .35, m + r * .35 * open, r * .15, r * .15 * open), '#ffffff'); }
  else if (kind === 1) { let g = ''; const cell = h / 2.3; for (let r = 0; r < 2; r++) for (let k = 0; k < w / cell + 1; k++) { const u = k * cell - ((T * 3.5) % cell) + .2; if (u < 0 || u > w - cell) continue; g += mark((a, b) => P(u + a * cell * .8, .4 + r * cell * 1.08 + b * cell * .8), id * 10 + r * 40 + k + floor((T * 3.5) / cell), .08); } add(g, f(c)); }
  else { let a = ''; for (let k = 0; k < 16; k++) { const v = h * (.12 + .7 * abs(sin(T * 4 + k * 1.7 + id) * sin(T * 2.3 + k * .7))); a += q((k + .2) * (w / 16), .3, w / 26, v); } add(a, f(c)); add(q(w * .08, h * .84, w * (.2 + .6 * ((T * .7 + hash(id)) % 1)), h * .06), f('#f6efe0')); }
  if (F / d > 5) { let l = ''; for (let v = .2; v < h; v += .55) l += q(0, v, w, .16); add(l, alpha('#050809', .42)); }
};
const wires = (seed: number, half: number, from: number, to: number, step: number, lo: number, hi: number) => { for (let i = 0, z = from; z < to; i++, z += step) { const r = (k: number) => hash(seed, i, k), y = mix(lo, hi, r(1)), y2 = y + (r(2) - .5) * 9, z2 = z + (r(3) - .5) * 14, sag = 1.5 + r(4) * 4; for (let n = 0; n < 1 + floor(r(5) * 4); n++) { const pts = Array.from({ length: 11 }, (_, k): P3 => { const g = k / 10; return [mix(-half, half, g), mix(y, y2, g) + n * .5 - sin(g * PI) * (sag + n * .35), mix(z, z2, g)]; }); put([-half, min(y, y2) - sag - 2, min(z, z2)], [half, max(y, y2) + 2, max(z, z2) + .1], () => ribbon(pts, .09, air('#070b0c', far(pts[5]), y), .9)); } } };
const cars = (seed: number, n: number, half: number, span: [number, number], levels: number[]) => {
  for (let i = 0; i < n; i++) { const r = (k: number) => hash(seed, i, k), way = i % 2 ? 1 : -1, y = levels[floor(r(1) * levels.length)] + r(2) * 2, x = way * (half * .22 + r(3) * half * .42), v = 14 + r(4) * 16, L = span[1] - span[0], z = span[0] + ((((r(5) * L + way * v * T) % L) + L) % L), paint = ['#3b4644', '#6b2a1c', '#22302f', '#7a6a3a', '#8d9691'][floor(r(6) * 5)];
    put([x - 1.1, y - .2, z - 2.5], [x + 1.1, y + 1.6, z + 2.5], () => { const d = far([x, y, z]), fr: Frame = { o: [x, y, z], r: [way, 0, 0], u: [0, 1, 0], f: [0, 0, way] }; if (F / d > 5) { loft(fr, [[-2.3, .8, .35, .85], [-1.9, .95, .15, 1], [.9, .98, .1, .95], [2.1, .8, .2, .6], [2.4, .6, .3, .5]], paint, d); loft(fr, [[-1.5, .7, .95, 1.05], [-.8, .68, .95, 1.5], [.4, .66, .95, 1.45], [1.3, .6, .8, .9]], '#0d1618', d); }
      const col = '#ff2a1c', hd = '#fff0cf'; for (const s of [-.65, .65]) { const a: P3 = [x + s, y + .62, z - way * 2.35], b: P3 = [x + s, y + .45, z + way * 2.45]; if (dot(sub(view(), a), [0, 0, -way]) > 0) { flat([[a[0] - .22, a[1], a[2]], [a[0] + .22, a[1], a[2]], [a[0] + .22, a[1] + .14, a[2]], [a[0] - .22, a[1] + .14, a[2]]], '#ff8a70'); dab(a, 2.2, col, .8, .45, 260); } if (dot(sub(view(), b), [0, 0, way]) > 0) { flat([[b[0] - .2, b[1], b[2]], [b[0] + .2, b[1], b[2]], [b[0] + .2, b[1] + .16, b[2]], [b[0] - .2, b[1] + .16, b[2]]], '#ffffff'); dab(b, 3.6, hd, .8, .5, 320); } }
      beam([x, y + .6, z - way * 2.4], [x, y + .6, z - way * 6.5], .7, col, .4, .4, 2); if (y > 3) dab([x, y - .1, z], 3, '#7fe8d8', .3, .2, 260); }); }
};

// ---- machines are lofted from cross-sections and lit by facet
type Frame = { o: P3; r: P3; u: P3; f: P3 };
const from = (F0: Frame, p: P3): P3 => [0, 1, 2].map((i) => F0.o[i] + F0.r[i] * p[0] + F0.u[i] * p[1] + F0.f[i] * p[2]) as P3;
let KEY: P3 = unit([-.4, .8, -.3]);
const shade = (c: string, n: P3) => { const k = dot(n, KEY), lit = k > .72 ? 1 : k > .3 ? .72 : k > -.15 ? .42 : .16; let out = blend(blend(c, '#060b0d', .78), c, lit); if (lit === 1) out = blend(out, '#fff7e0', .22); if (n[1] < -.4) out = blend(out, pal.street, .3); return out; };
const loft = (fr: Frame, sec: [number, number, number, number, number?][], c: string, d = 0, glow?: (n: P3) => string) => {
  const ring = ([z, w, y0, y1, x = 0]: number[]): P3[] => { const h = y1 - y0, a = min(w, h / 2) * .55; return ([[w, y0 + a], [w, y1 - a], [w - a, y1], [a - w, y1], [-w, y1 - a], [-w, y0 + a], [a - w, y0], [w - a, y0]] as P2[]).map(([u, v]) => from(fr, [u + x, v, z])); };
  const rs = sec.map((s) => ring(s as number[])), e = view(), tones = new Map<string, string>(); let all = '';
  const facet = (p: P3[], mid: P3) => { let n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0]))); const m = lerp3(p[0], p[2], .5); if (dot(n, sub(m, mid)) < 0) n = [-n[0], -n[1], -n[2]]; if (dot(n, sub(e, m)) <= 0) return; const q = poly(p); if (!q) return; const col = d ? air(glow ? glow(n) : shade(c, n), d, m[1]) : glow ? glow(n) : shade(c, n); all += q; tones.set(col, (tones.get(col) ?? '') + q); };
  const mids = rs.map((r) => lerp3(r[0], r[4], .5));
  for (let i = 0; i + 1 < rs.length; i++) for (let k = 0; k < 8; k++) facet([rs[i][k], rs[i][(k + 1) % 8], rs[i + 1][(k + 1) % 8], rs[i + 1][k]], lerp3(mids[i], mids[i + 1], .5));
  const L = rs.length - 1; facet(rs[0], mids[1]); facet(rs[L], mids[L - 1]); if (F / (d || 6) > 40) add(all, blend(c, '#060b0d', .5), 0); for (const [k, q] of tones) add(q, k);
};
// A limb: the hull of two balls, with two cel tones leaning toward the light.
const limb = (a: P3, ra: number, b: P3, rb: number, c: string) => {
  const p = see(a), q = see(b); if (p[2] < .25 || q[2] < .25) return; const A = lens(p), B = lens(q), r0 = (ra * F) / p[2], r1 = (rb * F) / q[2], lx = dot(KEY, R), ly = -dot(KEY, U) * (flip ? -1 : 1);
  const hull = (k: number, o: number) => { const x = A[0] + lx * r0 * o, y = A[1] + ly * r0 * o, u = B[0] + lx * r1 * o, v = B[1] + ly * r1 * o, g = Math.atan2(v - y, u - x), pts: P2[] = [], l = hypot(u - x, v - y), off = l > abs(r0 - r1) * k ? Math.asin(cap(((r0 - r1) * k) / (l || 1), -1, 1)) : 0; for (let i = 0; i <= 10; i++) { const h = g + PI / 2 - off + (i / 10) * (PI + 2 * off); pts.push([x + cos(h) * r0 * k, y + sin(h) * r0 * k]); } for (let i = 0; i <= 10; i++) { const h = g - PI / 2 + off + (i / 10) * (PI - 2 * off); pts.push([u + cos(h) * r1 * k, v + sin(h) * r1 * k]); } return path(pts); };
  add(hull(1, 0), blend(c, '#060b0d', .72)); add(hull(.84, -.12), blend(blend(c, '#060b0d', .72), pal.rim, .22)); add(hull(.8, .16), blend(c, '#060b0d', .34)); add(hull(.5, .42), c);
};
type Pose = { p: P3; f: P3; bank: number; pitch?: number };
const frameOf = (m: Pose, size = 1): Frame => { const f = unit(m.f), r0 = unit(cross([0, 1, 0], f)), u0 = cross(f, r0), c = cos(m.bank), s = sin(m.bank), S = (v: P3): P3 => [v[0] * size, v[1] * size, v[2] * size]; return { o: m.p, f: S(f), r: S([r0[0] * c - u0[0] * s, r0[1] * c - u0[1] * s, r0[2] * c - u0[2] * s]), u: S([u0[0] * c + r0[0] * s, u0[1] * c + r0[1] * s, u0[2] * c + r0[2] * s]) }; };
const YEL = '#f5c518', RED = '#c9371f', INKY = '#1b2426';
const courier = (m: Pose, look = 0, thrust = 1) => {
  const fr = frameOf(m, 1.12), L = (x: number, y: number, z: number) => from(fr, [x, y, z]), e = view(), depth = (p: P3) => see(p)[2], near = depth(m.p), px = F / near; if (near < .3) return;
  if (px < 9) { limb(L(0, .7, -.9), .22, L(0, .7, .9), .2, YEL); limb(L(0, 1, -.1), .28, L(0, 1.6, .25), .2, RED); dab(L(0, .85, -1.2), 3, '#ff2a1c', .9, .5); dab(L(0, .8, 1.1), 3, '#e9fff2', .8, .5); return; }
  const side = dot(sub(e, m.p), fr.r) > 0 ? 1 : -1, parts: [number, () => void][] = [], part = (p: P3, draw: () => void, lift = 0) => parts.push([depth(p) - lift, draw]);
  const quad = (p: P3[], c: string) => flat(p.map((q) => from(fr, q)), c);
  const wheel = (z: number, c: string, light: string) => part(L(0, .44, z), () => {
    const N = 26, Rw = .52, wd = .13, tread = new Map<string, string>(), inner = new Map<string, string>(), pt = (x: number, r: number, i: number): P3 => L(x, .44 + sin((i / N) * TAU) * r, z + cos((i / N) * TAU) * r);
    const annulus = (x: number, a: number, b: number) => { const o = poly(Array.from({ length: N }, (_, i) => pt(x, a, i))), n = poly(Array.from({ length: N }, (_, i) => pt(x, b, N - i))); return o && n ? o + n : ''; };
    add(annulus(-side * wd, Rw, .33), '#070c0e'); for (let i = 0; i < N; i++) { const a = ((i + .5) / N) * TAU, nn = unit(sub(L(0, .44 + sin(a), z + cos(a)), L(0, .44, z))); for (const [r, s] of [[Rw, 1], [.33, -1]]) { const n: P3 = [nn[0] * s, nn[1] * s, nn[2] * s], c0 = L(0, .44 + sin(a) * r, z + cos(a) * r); if (dot(n, sub(e, c0)) < 0) continue; const k = s < 0 ? light : shade('#39464a', n), into = s < 0 ? inner : tread; into.set(k, (into.get(k) ?? '') + poly([pt(-wd, r, i), pt(wd, r, i), pt(wd, r, i + 1), pt(-wd, r, i + 1)])); } } for (const [k, d] of inner) add(d, k); for (const [k, d] of tread) add(d, k); let seam = '', lug = ''; for (let i = 0; i < N; i++) { const a = ((i + .5) / N) * TAU, c0 = L(0, .44 + sin(a) * Rw, z + cos(a) * Rw), n = unit(sub(c0, L(0, .44, z))); if (dot(n, sub(e, c0)) < 0) continue; seam += poly([pt(-.028, Rw + .004, i), pt(.028, Rw + .004, i), pt(.028, Rw + .004, i + 1), pt(-.028, Rw + .004, i + 1)]); for (const q of [-1, 1]) lug += poly([pt(q * .05, Rw + .003, i + .2), pt(q * wd, Rw + .003, i + .5), pt(q * wd, Rw + .003, i + .8), pt(q * .05, Rw + .003, i + .5)]); } add(lug, '#0a1012'); add(seam, c); const facing = abs(dot(unit(sub(e, L(0, .44, z))), unit(fr.r)));
    add(annulus(side * wd, Rw, .33), '#141c1f'); add(annulus(side * (wd + .004), .47, .445), '#3c4a4c'); add(annulus(side * (wd + .01), .39, .345), c); add(annulus(side * (wd + .012), .375, .36), '#ffffff');
    let ro = ''; for (let i = 0; i < 5; i++) { const a = i * 5.2 + T * 38; ro += poly([pt(side * (wd + .014), .345, a), pt(side * (wd + .014), .33, a + 1), pt(side * (wd + .014), .27, a + .8), pt(side * (wd + .014), .29, a)]); } add(ro, '#5d6b69');
    const q = Array.from({ length: 25 }, (_, i) => lens(see(pt(side * wd, .37, (i / 24) * N)))); add('M' + q.map((v) => num(v[0]) + ' ' + num(v[1])).join('L'), c, max(3, .24 * px), { tip: 'glow', load: .12 + .7 * facing, dry: .4, variation: 0 }); dab(L(0, -.12, z), 2.2 * thrust, c, .55 * thrust, .25);
  });
  wheel(1.2, '#bff7ea', '#5fc9ba'); wheel(-1.1, '#ff3a22', '#a5281a');
  for (const s of [-1, 1]) { part(L(s * .19, .7, .8), () => { limb(L(s * .19, .98, .6), .05, L(s * .19, .44, 1.2), .045, '#8fa09b'); limb(L(s * .19, .44, 1.2), .09, L(s * .2, .44, 1.18), .08, INKY); }, s === side ? .12 : -.12); part(L(s * .19, .45, -.6), () => { limb(L(s * .19, .46, -.15), .075, L(s * .19, .44, -1.1), .055, '#5f6e6b'); limb(L(s * .22, .3, -.1), .07, L(s * .24, .52, -1.2), .085, '#3f4b4b'); dab(L(s * .24, .53, -1.3), .9, '#ff7a2a', .8 * thrust, .5); }, s === side ? .16 : -.16); }
  part(L(0, .42, .05), () => { loft(fr, [[-.55, .16, .3, .62], [-.3, .24, .2, .66], [.35, .25, .18, .66], [.58, .14, .3, .6]], '#39474a'); const x = side * .256; for (let k = 0; k < 5; k++) quad([[x, .26 + k * .07, -.22], [x, .26 + k * .07, .3], [x, .295 + k * .07, .3], [x, .295 + k * .07, -.22]], k === 2 ? '#ff5a2a' : '#0c1315'); }, .02);
  part(L(0, .78, .05), () => {
    loft(fr, [[-1.3, .05, .9, 1.0], [-1.0, .13, .78, .99], [-.5, .19, .66, .92], [-.05, .23, .6, .9], [.3, .27, .52, 1.02], [.62, .24, .58, 1.1], [.92, .16, .72, 1.02], [1.14, .07, .8, .92]], YEL);
    const x = side * .262; quad([[side * .235, .62, .0], [x, .58, .3], [side * .245, .66, .6], [side * .245, .74, .6], [x, .67, .3], [side * .235, .7, 0]], '#101719'); quad([[side * .272, .8, .2], [side * .275, .86, .36], [side * .262, .9, .56], [side * .262, .95, .56], [side * .275, .92, .36], [side * .272, .85, .2]], '#fff4cf'); quad([[side * .2, .7, -.5], [side * .225, .66, -.12], [side * .225, .7, -.12], [side * .2, .74, -.5]], RED);
    if (dot(sub(e, L(0, .9, 1)), fr.f) > 0) { quad([[-.15, .8, 1.06], [.15, .8, 1.06], [.11, .92, 1.08], [-.11, .92, 1.08]], '#f4fff8'); quad([[-.2, .68, .98], [.2, .68, .98], [.18, .72, .99], [-.18, .72, .99]], '#9ff5e4'); dab(L(0, .86, 1.12), 3.4, '#d9fff2', .75, .55); }
    if (dot(sub(e, L(0, .9, -1)), fr.f) < 0) { quad([[-.13, .86, -1.2], [.13, .86, -1.2], [.1, .96, -1.29], [-.1, .96, -1.29]], '#ff5a3c'); dab(L(0, .9, -1.32), 1.8, '#ff2a1c', .85, .5); }
    quad([[-.17, 1.05, .8], [.17, 1.05, .8], [.12, 1.32, .52], [-.12, 1.32, .52]], alpha('#9fe8dc', .34));
  });
  part(L(0, 1.2, -.85), () => { loft(fr, [[-1.12, .25, 1.0, 1.5], [-1.08, .28, .97, 1.53], [-.6, .28, .97, 1.53], [-.56, .25, 1.0, 1.5]], '#e4e2d2'); const fish = (P: (u: number, v: number) => P3) => { quad([P(-.23, .19), P(.23, .19), P(.23, .235), P(-.23, .235)], RED); quad([P(-.23, -.24), P(.23, -.24), P(.23, -.2), P(-.23, -.2)], '#1c2527'); quad([P(-.17, 0), P(-.06, .1), P(.05, .07), P(.1, .01), P(.18, .1), P(.18, -.1), P(.1, -.02), P(.05, -.08), P(-.06, -.1)], '#c9371f'); quad([P(-.12, .02), P(-.09, .05), P(-.06, .02), P(-.09, -.01)], '#fff4cf'); }; fish((u, v) => [side * .284, 1.25 + v, -.84 - u * side * -1]); if (dot(sub(e, L(0, 1.2, -1.12)), fr.f) < 0) fish((u, v) => [u * .95, 1.25 + v, -1.122]); });
  // Rider
  const flap = sin(T * 21) * .03, Y = '#d8452a';
  for (const s of [-1, 1]) { const o = s === side ? .14 : -.14;
    part(L(s * .2, .85, 0), () => { limb(L(s * .14, 1.0, -.38), .145, L(s * .31, .92, .2), .105, '#3a4649'); limb(L(s * .31, .92, .2), .108, L(s * .26, .5, -.22), .078, '#2f3a3d'); limb(L(s * .3, .94, .2), .075, L(s * .3, .84, .18), .06, YEL); limb(L(s * .25, .47, -.24), .075, L(s * .26, .42, .02), .06, '#0f1618'); }, o);
    part(L(s * .3, 1.2, .35), () => { limb(L(s * .23, 1.4, .24), .115, L(s * .39, 1.15, .36), .085, Y); limb(L(s * .39, 1.15, .36), .088, L(s * .31, 1.09, .66), .06, Y); limb(L(s * .31, 1.09, .64), .066, L(s * .3, 1.08, .72), .06, '#11181a'); limb(L(s * .38, 1.22, .34), .034, L(s * .31, 1.36, .27), .034, YEL); }, o + .02); }
  part(L(0, 1.05, .62), () => limb(L(-.33, 1.06, .7), .03, L(.33, 1.06, .7), .03, '#5f6e6b'), .02);
  part(L(0, 1.25, -.12), () => { limb(L(0, 1.04, -.4), .185, L(0, 1.36, .14), .225, Y); limb(L(-.14, 1.4, .2), .15, L(.14, 1.4, .2), .15, Y); limb(L(0, 1.0, -.42), .15, L(0, 1.02, -.36), .15, '#12191b');
    const back = dot(sub(e, L(0, 1.3, -.2)), plus([0, 0, 0], plus(fr.u, fr.f, -1))) > 0; if (back) { quad([[-.05, 1.12, -.5], [.05, 1.12, -.5], [.05, 1.56, .08], [-.05, 1.56, .08]], YEL); } });
  for (const s of [-1, 1]) part(L(s * .1, .95, -.62), () => { const p: P3[] = [], q: P3[] = []; for (let i = 0; i <= 5; i++) { const g = i / 5, w = sin(T * 19 - g * 5 + s) * .1 * g; p.push([s * (.05 + g * .05), 1.12 + w - g * .02, -.45 - g * .75]); q.unshift([s * (.24 + g * .2), 1.04 + w * 1.3 - g * .05, -.42 - g * .65]); } quad([...p, ...q], s === side ? '#a5301c' : '#7c2415'); }, s === side ? .1 : -.1);
  part(L(0, 1.6, .42), () => helmet(fr, look, px), .1);
  void flap; parts.sort((a, b) => b[0] - a[0]).forEach((p) => p[1]());
};
const helmet = (fr: Frame, look: number, px: number) => {
  const c = cos(look), s = sin(look), tilt = -.04, O: P3 = [0, 1.63, .42], H2 = (x: number, y: number, z: number) => { const y1 = y * cos(tilt) - z * sin(tilt), z1 = y * sin(tilt) + z * cos(tilt); return from(fr, [O[0] + x * c + z1 * s, O[1] + y1, O[2] - x * s + z1 * c]); }, e = view();
  limb(H2(0, -.24, -.06), .09, H2(0, -.1, -.02), .1, '#12191b');
  const at = (a: number, b: number, k = 1): P3 => { const chin = b < -.15 ? 1 + .22 * cap((-.15 - b) / .5) * max(0, cos(a)) : 1; return H2(sin(a) * cos(b) * .172 * k, sin(b) * .2 * k, cos(a) * cos(b) * .2 * k * chin); };
  const shell = new Map<string, string>(); let all = ''; const NA = px > 260 ? 180 : 24, NB = px > 260 ? 84 : 12;
  for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) { const a = (i / NA) * TAU, b = -1 + (j / NB) * (PI / 2 + 1), a1 = a + TAU / NA, b1 = b + (PI / 2 + 1) / NB, p = [at(a, b), at(a1, b), at(a1, b1), at(a, b1)], m = at((a + a1) / 2, (b + b1) / 2), n = unit(sub(m, H2(0, 0, 0))); if (dot(n, sub(e, m)) < 0) continue; const q = poly(p); all += q; const col = shade('#dfe3d6', n); shell.set(col, (shell.get(col) ?? '') + q); }
  add(all, '#7f8a84'); for (const [k, d] of shell) add(d, k);
  const patch = (a0: number, a1: number, b0: (g: number) => number, b1: (g: number) => number, k: number, col: string) => { const up: P3[] = [], dn: P3[] = [], N = 22; for (let i = 0; i <= N; i++) { const g = i / N, a = mix(a0, a1, g), p = at(a, 0, 1), n = sub(p, H2(0, 0, 0)); if (dot(n, sub(e, p)) < 0) continue; up.push(at(a, b1(g), k)); dn.unshift(at(a, b0(g), k)); } if (up.length > 1) flat([...up, ...dn], col); };
  const V0 = -1.2, V1 = 1.2, lo = (g: number) => -.3 + .16 * (2 * g - 1) ** 2, hi = (g: number) => .42 - .14 * (2 * g - 1) ** 2;
  patch(V0 - .06, V1 + .06, (g) => lo(g) - .06, (g) => hi(g) + .06, 1.012, '#10181a'); patch(V0, V1, lo, hi, 1.02, '#16302f'); patch(V0, V1, (g) => mix(lo(g), hi(g), .55), hi, 1.022, '#22504b');
  // City lights slide around the visor.
  for (let i = 0; i < 13; i++) { const g = (((hash(i, 88) - T * (.9 + .5 * hash(i, 89))) % 1) + 1) % 1, a = mix(V0, V1, g), w = .025 + .09 * hash(i, 90), k = signInk[i % 6], y0 = hash(i, 91) * .35, y1 = y0 + .25 + .35 * hash(i, 92); patch(max(V0, a - w), min(V1, a + w), (h) => mix(lo(mix(g - .04, g + .04, h)), hi(mix(g - .04, g + .04, h)), y0), (h) => mix(lo(mix(g - .04, g + .04, h)), hi(mix(g - .04, g + .04, h)), y1), 1.024, alpha(k, .8)); }
  patch(-.95, -.35, (g) => .27 + .03 * g, (g) => .33 + .03 * g, 1.028, '#ffffffd0'); patch(-.2, .2, () => -.72, () => -.6, 1.03, '#1b2426'); for (const q of [-1, 1]) patch(q * .42 - .13, q * .42 + .13, () => -.66, () => -.58, 1.03, '#1b2426');
  patch(-.13, .13, () => .56, () => 1.35, 1.012, RED); for (const q of [-1, 1]) { const a = q * 1.62; patch(a - .2, a + .2, () => -.12, () => .2, 1.03, '#1b2426'); patch(a - .09, a + .09, () => -.02, () => .1, 1.05, '#ff5a3c'); }
};
const trail = (ride: (t: number) => Pose, long = .9, load = .75) => { const pts: P3[] = []; for (let k = 0; k <= 22; k++) { const m = ride(max(-.6, T0 - (k / 22) * long)), fr = frameOf(m, 1.12); pts.push(from(fr, [0, .9, -1.3])); } for (let k = 0; k < 22; k++) beam(pts[k], pts[k + 1], .5 * (1 - k / 24), '#ff2a1c', load * (1 - k / 23), .35, 2.5); ribbon(pts, (g) => .09 * (1 - g), '#ffb59a', .4); };
const drone = (p: P3, f: P3, target: P3, i: number) => put([p[0] - 1.7, p[1] - .7, p[2] - 1.7], [p[0] + 1.7, p[1] + .8, p[2] + 1.7], () => {
  const fr = frameOf({ p, f, bank: sin(T * 5 + i * 2) * .22 }, 1.25), L = (x: number, y: number, z: number) => from(fr, [x, y, z]), d = far(p), strobe = floor(T * 9 + i) % 2, e = view(); if (F / d < 5) { dab(p, 4, strobe ? '#ff2a1c' : '#58b8ff', .9, .5); return; }
  for (const s of [-1, 1]) for (const z of [-.8, .75]) { limb(L(s * .3, .05, z * .4), .07, L(s * 1, .1, z), .06, '#4b5a5a'); flat(Array.from({ length: 20 }, (_, k) => L(s * 1.05 + cos((k / 20) * TAU) * .46, .14, z + sin((k / 20) * TAU) * .46)), '#0e1618'); flat(Array.from({ length: 20 }, (_, k) => L(s * 1.05 + cos((k / 20) * TAU) * .36, .17, z + sin((k / 20) * TAU) * .36)), alpha('#9fb7b0', .4)); }
  loft(fr, [[-1, .16, -.1, .18], [-.6, .36, -.22, .32], [.3, .42, -.28, .34], [.8, .28, -.2, .2], [1, .12, -.12, .08]], '#5a6a6c'); loft(fr, [[-.5, .2, .3, .46], [.2, .2, .3, .46]], strobe ? '#ff4a30' : '#7cc8ff', 0, () => (strobe ? '#ff4a30' : '#7cc8ff')); dab(L(0, .45, -.1), 4.5, strobe ? '#ff2a1c' : '#3aa0ff', .75, .4);
  if (dot(sub(e, p), fr.f) > 0) { const c = L(0, -.03, 1.02), q = see(c); if (q[2] > .4) { const [x, y] = lens(q), r = (.13 * F) / q[2], o = (k: number): string => path(Array.from({ length: 16 }, (_, a) => [x + cos((a / 16) * TAU) * r * k, y + sin((a / 16) * TAU) * r * k] as P2)); add(o(1.5), '#0b1011'); add(o(1), '#ff3a22'); add(o(.45), '#fff0d8'); spot(x, y, r * 13, '#ff3a22', .75, .5); } }
  const a = L(0, -.15, .9), dir = unit(sub(target, a)), side = unit(cross(dir, sub(a, eye))), len = min(22, hypot(...sub(target, a))); for (const [k, o] of [[1, .035], [.66, .045], [.33, .06]]) { const end = plus(a, dir, len), w = len * .085 * k; flat([plus(a, side, .06), plus(end, side, w), plus(end, side, -w), plus(a, side, -.06)], alpha('#e9fff2', o)); }
});

// ---- the hologram: a face written in scan lines
const line = (k: [number, number][], y: number) => { if (y <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (y < k[i][0]) { const g = (y - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return mix(k[i - 1][1], k[i][1], g * g * (3 - 2 * g)); } return k[k.length - 1][1]; };
const hologram = (c: P3, size: number, yaw: number, pitch: number, gaze: P2, N = 124) => {
  const wide: [number, number][] = [[-1.5, .5], [-1.22, .36], [-1, .3], [-.86, .4], [-.6, .56], [-.15, .67], [.3, .7], [.6, .64], [.85, .44], [1.02, .02]], deep: [number, number][] = [[-1.5, .3], [-1.2, .32], [-1.02, .5], [-.88, .74], [-.5, .78], [0, .78], [.3, .82], [.6, .74], [.85, .5], [1.02, .02]], backs: [number, number][] = [[-1.5, .4], [-.9, .42], [-.3, .72], [.3, .86], [.7, .7], [1.02, .02]];
  const blink = 1 - .94 * max(0, 1 - abs(((T + 1.1) % 3.1) - 1.5) / .09);
  const hairAt = (a: number, y: number) => y > .4 + .03 * sin(a * 9) || (abs(a) > .92 + .1 * cap((.4 - y) / 1.2) && y > -.8 + .05 * sin(a * 7));
  const point = (a: number, y: number): P3 => { const w = line(wide, y), sx = sin(a), cz = cos(a), hair = hairAt(a, y), x = w * sx, front = cz > 0; let z = front ? line(deep, y) * cz ** .75 : line(backs, y) * cz; if (front && !hair) { const ax = abs(x), nose = y > -.24 ? cap((.28 - y) / .5) : cap((y + .33) / .09); z += .2 * gauss(x, .075 + .035 * nose) * nose - .1 * gauss(ax - .27, .14) * gauss(y - .08, .1) + .05 * gauss(y - .24, .06) * gauss(ax - .22, .2) + .07 * gauss(x, .17) * (gauss(y + .47, .045) + gauss(y + .57, .05)) + .07 * gauss(x, .17) * gauss(y + .86, .1) + .05 * gauss(ax - .42, .14) * gauss(y + .1, .12); } if (hair) { const g = y > .1 ? Math.sqrt(max(0, 1 - ((y - .1) / .94) ** 2)) ** .9 : 1 - .06 * ((.1 - y) / .9) ** 2; return [sx * .83 * g, y * 1.08, cz * .93 * g]; } return [x, y, z]; };
  const cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch), place = (p: P3): P3 => { const y = p[1] * cp - p[2] * sp, z = p[1] * sp + p[2] * cp; return [c[0] + (p[0] * cy + z * sy) * size, c[1] + y * size, c[2] + (-p[0] * sy + z * cy) * size]; };
  const e = view(), lamp = unit([.55, .5, .7]), bins = ['', '', '', '', ''], M = 200, dy = 2.55 / N;
  dab([c[0], c[1], c[2] + (e[2] < c[2] ? size : -size)], size * 4.6, '#ff2a1c', .42, .05, 1600);
  for (let j = 0; j < N; j++) {
    const y = -1.5 + j * dy + ((T * .1) % 1) * dy, tear = hash(floor(T * 8), floor(j / 5)) > .95 ? (hash(floor(T * 24), j >> 2) - .5) * .22 : 0, fade = cap((y + 1.5) / .35), row: { q: P2 | null; b: number }[] = [];
    for (let i = 0; i <= M; i++) {
      const a = -PI + (i / M) * TAU, p = point(a, y), h = .02, n = unit(cross(sub(point(a + h, y), p), sub(point(a, y + h), p))); const w = place([p[0] + tear, p[1], p[2]]), nw = sub(place(n), c), v = sub(e, w), q = see(w); if (dot(nw, v) <= 0 || q[2] < 1) { row.push({ q: null, b: 0 }); continue; }
      const face = dot(unit(nw), unit(v)); let b = .13 + .82 * max(0, dot(n, lamp)) ** 1.7 + .5 * (1 - face) ** 3; const ax = abs(p[0]), s = p[0] < 0 ? -1 : 1;
      if (hairAt(a, y)) b = (.08 + .34 * b) * (.45 + .55 * (.5 + .5 * sin(a * 58 + sin(y * 3) * 1.5))) + .5 * gauss(y - .62 - .05 * sin(a * 21), .07) * max(0, cos(a - .5)) ** 2;
      else if (p[2] > 0) { const lid = .066 * blink * (1 - ((ax - .27) / .16) ** 2), u = (ax - .27) / .15; if (abs(u) < 1 && y < .08 + lid && y > .08 - lid * .6) { b = 1.08; const ix = p[0] - s * .27 - gaze[0] * .045, iy = y - .098 - gaze[1] * .02, r = hypot(ix, iy); if (r < .074) b = r < .033 ? 0 : .34; if (hypot(ix + .018, iy - .02) < .015) b = 1.2; } else if (abs(u) < 1.15 && abs(y - .085 - max(0, lid)) < .03) b = 0; else if (gauss(ax - .29, .15) > .32 && abs(y - .265 + (ax - .29) ** 2 * 1.1) < .03) b = .04; else if (ax < .19 && y < -.425 && y > -.62) b = abs(y + .52) < .012 ? .01 : b * .7 + .22; else if (ax < .1 && abs(y + .3) < .02 && ax > .03) b = .03; }
      row.push({ q: lens(q), b: cap(b, 0, 1.15) * fade });
    }
    const gap = (dy * size * F) / max(1, see(c)[2]);
    for (let i = 0; i < M; i++) { const A = row[i], B = row[i + 1]; if (!A.q || !B.q) continue; const m = (A.b + B.b) / 2; if (m < .03) continue; const th = (b: number) => gap * (.07 + .43 * min(1, b)), k = m > 1.02 ? 4 : m > .74 ? 3 : m > .34 ? 2 : m > .14 ? 1 : 0, x = .3; bins[k] += path([[A.q[0] - x, A.q[1] - th(A.b)], [B.q[0] + x, B.q[1] - th(B.b)], [B.q[0] + x, B.q[1] + th(B.b)], [A.q[0] - x, A.q[1] + th(A.b)]]); }
  }
  ['#7d1a14', '#c22a1c', '#ff4a2c', '#ff9468', '#fff0dc'].forEach((k, i) => add(bins[i], k));
};

// ---- weather, ground and sky
const sky = () => { add(`M0 0L${W} 0L${W} ${H}L0 ${H}Z`, pal.top); const f = unit([D[0], 0, D[2]]), q = see([eye[0] + f[0] * 4000, eye[1], eye[2] + f[2] * 4000]); if (q[2] < 200) return; const [x, y] = lens(q), a = Math.atan2(-R[1], hypot(R[0], R[2])), dx = cos(a), dy = sin(a); for (const [o, w, c, l] of [[-330, 720, pal.sky, .5], [-120, 460, blend(pal.sky, pal.low, .5), .7], [30, 330, pal.low, .85], [330, 600, pal.low, .8]] as [number, number, string, number][]) add(`M${num(x - dx * 1700 - dy * o)} ${num(y - dy * 1700 + dx * o)}L${num(x + dx * 1700 - dy * o)} ${num(y + dy * 1700 + dx * o)}`, c, w, { tip: 'mist', load: l, dry: 0, variation: 0 }); };
const road = (half: number, z0: number, z1: number, wet = false) => { const e = view(); for (let z = z1 - 24; z >= z0; z -= 24) { const d = hypot(max(0, z - e[2], e[2] - z - 24), e[1]); flat([[-half - 4, 0, z], [half + 4, 0, z], [half + 4, 0, z + 24.1], [-half - 4, 0, z + 24.1]], wet ? alpha(air('#0d1517', d, 0), .66) : air('#141d1f', d, 0)); } let l = ''; for (let z = z0; z < z1; z += 8) for (const x of [-half * .33, 0, half * .33]) l += poly([[x - .09, .01, z], [x + .09, .01, z], [x + .09, .01, z + 3.6], [x - .09, .01, z + 3.6]]); add(l, alpha('#d8cfa0', wet ? .3 : .42)); };
const rain = (vel: P3, n = 560, load = 1) => { let fine = '', bold = ''; const S: P3 = [30, 24, 30], C = plus(eye, D, 13); for (let i = 0; i < n; i++) { const wrap = (v: number, k: number) => C[k] - S[k] / 2 + ((((v - C[k] + S[k] / 2) % S[k]) + S[k]) % S[k]), p: P3 = [wrap(hash(i, 95) * 30 + T * 1.5, 0), wrap(hash(i, 96) * 24 - T * 26, 1), wrap(hash(i, 97) * 30, 2)], a = see(p), b = see([p[0] - .04 - vel[0] * .017, p[1] + .55 - vel[1] * .017, p[2] - vel[2] * .017]); if (a[2] < 1.6 || b[2] < 1.6) continue; const A = lens(a), B = lens(b), l = hypot(B[0] - A[0], B[1] - A[1]) || 1, h = cap(5 / a[2], .4, 1.3), nx = (-(B[1] - A[1]) / l) * h, ny = ((B[0] - A[0]) / l) * h; if (A[0] < -60 || A[0] > W + 60 || A[1] < -60 || A[1] > H + 60) continue; const s = path([[A[0] - nx, A[1] - ny], B, [A[0] + nx, A[1] + ny]]); if (a[2] < 7) bold += s; else fine += s; } add(fine, alpha('#bfe6dc', .42 * load)); add(bold, alpha('#e2fff6', .3 * load)); };
const steam = (p: P3, size: number, id: number, c: string, load = .3) => { for (let k = 0; k < 6; k++) { const g = (T * .35 + k / 6 + hash(id)) % 1; dab([p[0] + sin(g * 5 + id) * size * .2, p[1] + g * size * 1.5, p[2]], size * (.35 + g), c, load * sin(g * PI), 0, 900); } };
const corners = (c = '#020506', load = .55) => { for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H]]) add(`M${x} ${y}L${x + 1} ${y}`, c, 880, { tip: 'mist', load, dry: 0, variation: 0 }); };

// ---- sets
const TEAL: Pal = { top: '#050c10', sky: '#0f3035', low: '#3f7f73', high: '#12333a', hy: 190, L: 330, street: '#8a4a1c', key: '#a7d8c8', rim: '#5fd6c2' };
const SODIUM: Pal = { top: '#0a0d0d', sky: '#2c2417', low: '#a8662a', high: '#20302e', hy: 85, L: 170, street: '#b0601f', key: '#ffd9a0', rim: '#58c9b8' };
const RUST: Pal = { top: '#0c0707', sky: '#2a100b', low: '#8f3018', high: '#241513', hy: 60, L: 95, street: '#b23a18', key: '#ffc79a', rim: '#ff7a4a' };
const avenue = street(3, 14, 620, 3, [70, 190]), alley = street(9, 5.6, 520, 1, [60, 110]);
const overlook = (() => { const out: Box[] = []; for (let i = 0; i < 175; i++) { const x = (hash(i, 1, 77) - .5) * 900, z = 70 + hash(i, 2, 77) ** .8 * 900, w = 18 + hash(i, 3, 77) * 26, l = 18 + hash(i, 4, 77) * 24, gap = abs(x - 58) < 95 && z < 470, h = gap ? 26 + hash(i, 5, 77) * 42 : 60 + hash(i, 5, 77) ** 1.5 * 190 + (abs(x) > 180 ? 40 : 0); if (out.some((b) => x < b.b[0] + 5 && x + w > b.a[0] - 5 && z < b.b[2] + 5 && z + l > b.a[2] - 5)) continue; out.push({ a: [x, 0, z], b: [x + w, h * .7, z + l], id: 40000 + i * 9 }, { a: [x + 3, h * .7, z + 3], b: [x + w - 3, h, z + l - 3], id: 40001 + i * 9 }); if (i % 2) out.push({ a: [x + w * .35, h, z + l * .35], b: [x + w * .6, h + 14 + 20 * hash(i, 6), z + l * .6], id: 40002 + i * 9 }); } return out; })();
const FACE: P3 = [62, 126, 330];
const skyline = () => { for (const b of overlook) put(b.a, b.b, () => drawBox(b)); put([FACE[0] - 90, 20, 325], [FACE[0] + 90, 250, 335], () => { for (const [k, o] of [[1, .05], [.6, .07], [.3, .1]]) flat([[FACE[0] - 6, 40, 330], [FACE[0] + 6, 40, 330], [FACE[0] + 62 * k, FACE[1] - 30, 330], [FACE[0] - 62 * k, FACE[1] - 30, 330]], alpha('#ff4a2c', o)); hologram(FACE, faceSize, faceYaw, -.04, faceGaze); });
  overlook.forEach((b, i) => { if (i % 5 === 0 && b.b[1] > 90) { const x = b.a[0], z = b.a[2] - .5, w = 7, n = 5, y = b.b[1] * .45, c = signInk[i % 6]; put([x + 1, y, z], [x + 1 + w, y + n * 7 + 1, z + .4], () => { const d = far([x, y, z]), col = air(c, d * .5, y); dab([x + 4, y + 17, z], 60, c, .16, .1); flat([[x + 1, y, z], [x + 1 + w, y, z], [x + 1 + w, y + n * 7 + 1, z], [x + 1, y + n * 7 + 1, z]], air('#090e0f', d * .6, y)); let g = ''; for (let k = 0; k < n; k++) g += mark((u, v) => [x + 2 + u * 5, y + 1 + k * 7 + v * 5.4, z - .1], i * 9 + k, .09); add(g, col); }); } });
  for (let i = 0; i < 90; i++) { const way = i % 2 ? 1 : -1, lane = i % 3, L = 700, x = -350 + ((((hash(i, 61) * L + way * 34 * T) % L) + L) % L), z = 130 + lane * 75 + hash(i, 62) * 6, y = 62 + lane * 26 + (way > 0 ? 6 : 0) + hash(i, 63) * 3; put([x - 2, y, z - 1], [x + 2, y + 1, z + 1], () => { const c = way > 0 ? '#ff3a22' : '#fff0cf'; dab([x, y, z], 6, c, .7, .5); ribbon([[x - 3, y, z], [x + 3, y, z]], .6, blend(c, '#ffffff', .4), 1.4); }); } };
let faceSize = 58, faceYaw = PI + .3, faceGaze: P2 = [0, 0];
const canyon = (set: Box[], z0: number, z1: number) => { for (const b of set) if (b.b[2] > z0 && b.a[2] < z1) put(b.a, b.b, () => drawBox(b)); };
const bridge = (half: number, y: number, z: number, h = 5, l = 6) => put([-half - 1, y, z], [half + 1, y + h, z + l], () => { plain([-half - 1, y, z], [half + 1, y + h, z + l], '#26312f'); const e = view(), d = far([0, y, z]), f = e[2] < z ? z - .05 : z + l + .05; if (e[2] > z && e[2] < z + l) return; let w = '', p = ''; for (let x = -half; x < half; x += 2) { w += poly([[x, y + 1.4, f], [x + 1.6, y + 1.4, f], [x + 1.6, y + 3.9, f], [x, y + 3.9, f]]); if (hash(x, z) > .5) { const q = x + ((T * (hash(x) - .5) * 2 + 40) % 1.1); p += poly([[q, y + 1.4, f], [q + .55, y + 1.4, f], [q + .45, y + 3, f], [q + .1, y + 3, f]]); } } add(w, air('#ffb75e', d, y, .7)); add(p, air('#1a1210', d, y)); let hz = ''; for (let x = -half; x < half; x += 1.6) hz += poly([[x, y + .2, f], [x + .8, y + .2, f], [x + 1.2, y + .8, f], [x + .4, y + .8, f]]); add(hz, air(YEL, d, y)); });
const crowd = (x0: number, x1: number, z0: number, z1: number, n: number, seed: number) => { for (let i = 0; i < n; i++) { const r = (k: number) => hash(seed, i, k), way = i % 2 ? 1 : -1, L = z1 - z0, z = z0 + ((((r(1) * L + way * T * (1 + r(2))) % L) + L) % L), x = mix(x0, x1, r(3)), h = 1.6 + r(4) * .25, st = sin(T * 7 + i), c = signInk[floor(r(5) * 6)], coat = ['#0f1719', '#1f2a2b', '#33211a', '#142421', '#3a3322'][floor(r(6) * 5)]; put([x - .5, 0, z - .5], [x + .5, 2.4, z + .5], () => { const d = far([x, 1, z]), k = air(coat, d, 1, .7); if (F / d < 6) return; limb([x, .85, z], .09, [x, .08, z + st * .32 * way], .07, k); limb([x, .85, z], .09, [x, .08, z - st * .32 * way], .07, k); limb([x, h * .52, z], .2, [x, h * .8, z], .19, k); limb([x, h * .93, z], .12, [x, h * .97, z], .11, r(7) < .5 ? '#c98a5e' : k); if (r(8) < .5) { const y = h + .3; flat([[x, y + .28, z], [x - .1, y, z - .7], [x + .3, y - .02, z], [x, y, z + .7]], '#10181a'); flat([[x, y + .28, z], [x - .1, y, z - .7], [x - .25, y - .04, z - .2], [x - .25, y - .04, z + .2], [x, y, z + .7]], alpha(c, .85)); dab([x, y - .1, z], 1.5, c, .4); } }); } };

// ---- the cut
let T0 = 0;
const dir = (g: (t: number) => P3, t: number): P3 => { const a = g(t - .03), b = g(t + .03); return unit(sub(b, a)); };
const shake = (k: number): P3 => [(sin(T * 31) + sin(T * 47 + 1)) * k, (sin(T * 37 + 2) + sin(T * 53)) * k, 0];
type Shot = { d: number; draw: (t: number) => void };
const shots: Shot[] = [
  { d: 2.35, draw: (t) => { // A ledge over the city, then the drop.
    pal = TEAL; KEY = unit([.7, .5, .55]); faceSize = 84; FACE[1] = 152; faceYaw = PI + .5 - .2 * ease(0, 2.6, t); faceGaze = [.75, -.5];
    const go = max(0, t - 1.4), rise = .1 * sin(t * 3) + .32 * ease(.5, 1.3, t), at = (q: number): P3 => { const g = max(0, q - 1.4); return [-2.5 + 11 * g ** 1.7, 120.35 + .1 * sin(q * 3) + .32 * ease(.5, 1.3, q) - 8 * g * g + 1.7 * g, 1.9 + 12 * g ** 1.7]; };
    const fall = go > 0 ? unit(lerp3([.8, 0, .62], dir(at, t), ease(0, .55, go) * .8)) : unit([.8, 0, .62]);
    aim([mix(-.55, -.4, ease(0, 3, t)), mix(121.5, 123.2, ease(1.2, 2.5, t)), mix(-3.9, -1.2, ease(.6, 2.5, t))], [mix(-1.2, 6, ease(1.3, 2.4, t)), 124.7 - 13 * ease(1.45, 2.7, t) ** 1.3, 24], mix(-.035, .07, ease(1.6, 3, t)), 960); sky(); skyline(); drain();
    for (const [y, l] of [[620, .28], [760, .3]]) add(`M-60 ${y}L${W + 60} ${y - 20}`, pal.low, 260, { tip: 'mist', load: l * .6, dry: 0, variation: 0 });
    const roof = 120, post = () => { const z = 7, X = -8.6, P = (u: number, v: number): P3 => [X + u, 118.4 + v, z]; dab([X + 1.4, 124, z], 15, '#ffb02a', .42, .05, 1500); plain([X, 118.4, z], [X + 2.8, 130, z + .5], '#0c1112'); for (const [u, v, a, b] of [[.12, 0, .1, 11.5], [2.58, 0, .1, 11.5]]) flat([P(u, v), P(u + a, v), P(u + a, v + b), P(u, v + b)], '#ffb02a'); for (const [w, c] of [[.095, '#ffb02a'], [.035, '#fff3d0']] as [number, string][]) { let g = ''; for (let k = 0; k < 5; k++) g += mark((a, b) => P(.55 + a * 1.7, .3 + k * 2.3 + b * 1.8), 300 + k, w); add(g, c); } for (const u of [.4, 2.2]) ribbon([[X + u, 112, z + .6], [X + u, 131, z + .6]], .12, '#0a1011'); }, ledge = () => { flat([[-30, roof, -12], [30, roof, -12], [30, roof, 3.4], [-30, roof, 3.4]], '#101a1c'); let g = ''; for (let x = -12; x < 12; x += 2.4) g += poly([[x, roof + .01, -8], [x + .05, roof + .01, -8], [x + .05, roof + .01, 3], [x, roof + .01, 3]]); add(g, '#060b0c'); for (const [x, z, w, l] of [[-1.7, 0, 3.1, 1.25], [2.7, 1.3, 2.4, .9], [-5.4, -.2, 1.6, .8]]) { const q = (k: number, c: string) => flat(Array.from({ length: 40 }, (_, i): P3 => { const a = (i / 40) * TAU, r = 1 + .1 * sin(a * 3 + x) + .05 * sin(a * 7 + z); return [x + cos(a) * w * k * r, roof + .02, z + sin(a) * l * k * r]; }), c); q(1, '#132428'); q(.97, '#0c1c1f'); let warm = '', cold = '', red = ''; for (let i = 0; i < 130; i++) { const u = (hash(i, x, 1) - .5) * 1.7, v = (hash(i, x, 2) - .5) * 1.6, g = .5 + .5 * sin(T * 5 + i * 2.3); if (u * u + v * v > .72) continue; const X = x + u * w, Z = z + v * l, h = (.05 + .3 * hash(i, 3)) * (.4 + g), st = poly([[X - h, roof + .03, Z], [X, roof + .03, Z - .018], [X + h, roof + .03, Z], [X, roof + .03, Z + .018]]); if (X > .3) red += st; else if (X < -4) warm += st; else if (i % 2) cold += st; else if (X < -2.4) red += st; else cold += st; } add(red, '#e0482ec0'); add(cold, '#8fe0d0a0'); add(warm, '#ffb02ac0'); let rings = ''; for (let i = 0; i < 11; i++) { const g = (T * 2.2 + hash(i, x, 5)) % 1, u = (hash(i, x, 6) - .5) * 1.2, v = (hash(i, x, 7) - .5) * 1.2, R0 = .03 + g * .16; const c0: P3 = [x + u * w, roof + .03, z + v * l], o = poly(disk(c0, R0, 1, 14)), n = poly(disk(c0, R0 * .84, 1, 14).reverse()); if (o && n) rings += o + n; } add(rings, '#9fd0c650'); } plain([-30, roof, 3.4], [30, roof + .34, 3.9], '#2a3634'); let hz = ''; for (let x = -24; x < 24; x += 1.4) hz += poly([[x, roof + .08, 3.39], [x + .7, roof + .08, 3.39], [x + .95, roof + .27, 3.39], [x + .25, roof + .27, 3.39]]); add(hz, '#c79c14'); };
    const me: Pose = { p: at(t), f: fall, bank: -.06 + .1 * go }; post(); if (me.p[1] < roof - .4) { courier(me, .3, 1.5); ledge(); } else { ledge();  dab([me.p[0], roof, me.p[2]], 4.2, '#ff5a2a', .4 + .4 * ease(.8, 1.7, t), .1); courier(me, mix(.75, 0, ease(.9, 1.6, t)), .7 + rise * 3 + go); if (t < 1.9) steam([-1.8, roof, 3.6], 2.6, 4, '#9fd6c8', .2 + .3 * ease(1.2, 1.8, t)); }
    rain([0, 0, 0], 620); corners();
  } },
  { d: 2.2, draw: (t) => { // Straight down.
    pal = { ...SODIUM, L: 210, hy: 170, high: '#18302f' }; KEY = unit([.4, .7, .4]); const at = (q: number): P3 => [-1 + 3.2 * sin(q * 1.6), 160 - 52 * q - 4 * q * q, 175 + 9 * q * q], me = at(t), k = ease(1.5, 2.2, t);
    aim([me[0] * .5 + shake(.02)[0], me[1] + mix(8.5, 6, t / 2.2), me[2] - mix(2.2, 5.5, k)], [me[0] * .9, me[1] - 24, me[2] + mix(1, 16, k)], 0, 780, [sin(.75 - t * .62), 0, cos(.75 - t * .62)]); add(`M0 0L${W} 0L${W} ${H}L0 ${H}Z`, pal.low); road(14, 40, 400); canyon(avenue, 40, 400); signs(3, 14, 40, 380, 3.4, 90); wires(5, 14, 60, 330, 9, 18, 96); cars(8, 130, 14, [20, 420], [1, 1, 14, 30, 46, 62]); bridge(14, 74, 196); bridge(14, 30, 152); bridge(14, 46, 236);
    const ride = (q: number): Pose => ({ p: at(q), f: unit([.12 * cos(q * 1.6), -1, .42 + .5 * q]), bank: .5 * sin(q * 2.2) }); put(plus(me, [-1.4, -1.4, -1.4]), plus(me, [1.4, 1.4, 1.4]), () => { trail(ride, .5); courier(ride(t), 0, 1.4); }); drain(); rain([0, -52, 0], 420); corners();
  } },
  { d: 2.3, draw: (t) => { // Facing the rider, with the law behind.
    pal = SODIUM; KEY = unit([.5, .5, .7]); const at = (q: number): P3 => [2.6 * sin(q * 2 + .4), 11 + 1.2 * sin(q * 2.6), 130 + 27 * q], me = at(t), ride = (q: number): Pose => ({ p: at(q), f: dir(at, q), bank: -.5 * cos(q * 2 + .4) }), s = shake(.014);
    aim([me[0] * .55 + mix(2.4, -2.1, ease(0, 2.3, t)) + s[0], me[1] + mix(.25, 1.1, t / 2.3) + s[1], me[2] + mix(4, 4.9, t / 2.3)], [me[0] * .8, me[1] + 1.15, me[2] - 5], .13 * sin(t * 2), 820); sky(); road(14, -110, 200); canyon(avenue, -120, me[2] + 8); signs(3, 14, -90, me[2] + 4, 6, 40); wires(5, 14, -60, me[2] + 2, 13, 16, 40); cars(8, 64, 14, [-110, 330], [1, 1, 24, 34]); bridge(14, 21, 95); bridge(14, 26, 30);
    for (const [i, x, y, z] of [[0, -4.2, 1.9, -8], [1, 4, 2.9, -11]]) { const n = 1 - .35 * ease(.3, 2, t), p = plus(me, [x + sin(t * 3 + i * 2) * .9, y + sin(t * 4 + i) * .5, z * n]); drone(p, unit(sub(me, p)), plus(me, [0, .6, 0]), i); }
    put(plus(me, [-1.3, -.3, -1.6]), plus(me, [1.3, 2.4, 1.6]), () => { trail(ride, .5, .5); courier(ride(t), .22 * sin(t * 2.3), 1); }); drain(); rain([0, 0, 27], 480); corners();
  } },
  { d: 2.7, draw: (t) => { // Side on, through the wet market.
    pal = { ...SODIUM, L: 120, low: '#8a5a2c' }; KEY = unit([-.55, .75, .1]); const at = (q: number): P3 => [4.6, 1.15 + .12 * sin(q * 5), 236 + 17 * q + 1.4 * sin(q * 1.7)], me = at(t), ride = (q: number): Pose => ({ p: at(q), f: [0, 0, 1], bank: .05 * sin(q * 3) }); aim([-.3, mix(.75, 1.25, t / 2.7), 236 + 17 * t + mix(1.6, -.5, ease(0, 2.7, t))], [5, 1.95, 236 + 17 * t + mix(.7, .3, t / 2.7)], -.02, 720);
    const scene = (ref: boolean) => { const a = me[2] - 45, b = me[2] + 45; for (const q of avenue) if (q.b[2] > a && q.a[2] < b && q.a[0] > 0) put(q.a, q.b, () => drawBox(q)); signs(3, 14, a - (a % 6), b, 6, 14); crowd(9.6, 13, a - (a % 100), a - (a % 100) + 200, 105, 5);
      for (let z = floor(a / 11) * 11; z < b; z += 11) { const i = z / 11, c = signInk[floor(hash(i, 3) * 6)]; put([9.4, 0, z], [11, 3.2, z + 3.4], () => { const d = far([9.4, 1, z]), f = (k: string) => air(k, d, 2, .6); plain([9.6, 0, z], [10.8, 1, z + 3.4], '#33231a'); let g = ''; for (let k = 0; k < 9; k++) g += poly(disk([9.58, 1.08, z + .3 + k * .35], .14, 0, 9)); add(g, f(['#e0581f', '#d9c22a', '#3f8a5a', '#c43322'][abs(i) % 4])); for (const k of [.05, 3.25]) ribbon([[9.6, 0, z + k], [9.6, 2.9, z + k]], .09, f('#0e1516')); flat([[9.3, 2.55, z - .2], [9.3, 2.55, z + 3.6], [10.9, 3.15, z + 3.6], [10.9, 3.15, z - .2]], f(blend(c, '#1a1210', .45))); for (let k = 0; k < 4; k++) flat([[9.29, 2.25, z - .1 + k * .95], [9.29, 2.25, z + .7 + k * .95], [9.29, 2.6, z + .7 + k * .95], [9.29, 2.6, z - .1 + k * .95]], f(blend(c, '#ffffff', .1))); dab([9.6, 1.9, z + 1.7], 1.1, '#fff0c4', .9, .7); dab([9.6, 1.6, z + 1.7], 5, '#ffb057', .45, .1); }); if (!ref && i % 2) put([9.2, .2, z + 5], [9.3, 5, z + 5.1], () => steam([9.3, .1, z + 5], 3, i, '#d9c4a0', .24)); }
      for (let z = floor(a / 26) * 26 + 9; z < b; z += 26) put([7.6, 0, z], [8.4, 9, z + .8], () => { plain([7.6, 0, z], [8.4, 9, z + .8], '#2c3735'); let g = ''; for (let k = 0; k < 4; k++) g += poly([[7.59, .5 + k * .5, z], [7.59, .75 + k * .5, z], [7.59, 1 + k * .5, z + .8], [7.59, .75 + k * .5, z + .8]]); add(g, '#c79c14'); });
      put(plus(me, [-.6, -.3, -1.7]), plus(me, [.6, 2.4, 1.7]), () => { trail(ride, .55, .7); courier(ride(t), 0, .9); }); const p = plus(me, [2.2, 3.1 + sin(t * 4) * .2, -5.6 + 1.6 * ease(.5, 2.4, t)]); drone(p, unit([-.3, -.2, 1]), plus(me, [0, .5, 0]), 1); };
    sky(); flip = true; scene(true); drain(); flip = false; road(14, me[2] - 60, me[2] + 60, true); let rip = ''; for (let i = 0; i < 260; i++) { const x = -1.5 + hash(i, 1) * 11, z = me[2] - 22 + ((((hash(i, 2) * 44 - me[2]) % 44) + 44) % 44), g = (T * 2.6 + hash(i, 3)) % 1, w = .1 + g * .5; rip += poly([[x, .01, z - w], [x + .035, .01, z], [x, .01, z + w], [x - .035, .01, z]]); } add(rip, alpha('#ffe2b0', .4)); scene(false); drain();
    for (let z = floor(me[2] / 21) * 21 - 21; z < me[2] + 40; z += 21) { const x = .9; plain([x, 0, z], [x + .35, 9, z + .5], '#0b1112'); } rain([0, 0, 17], 460); corners();
  } },
  { d: 1.6, draw: (t) => { // From the gutter, looking up.
    pal = { ...TEAL, L: 230, hy: 230, low: '#5a5f3e', high: '#1d4a4d', top: '#1f4c4b', sky: '#2f6a62' }; KEY = unit([.2, .8, -.4]); const at = (q: number): P3 => [2.9 + .5 * q, 3.3 + 2.6 * q, 304.8 + 6 * q + 9 * q * q], me = at(t), k = ease(.25, 1.6, t); aim([-.6, .45, 309], [mix(4.6, 5.5, k), mix(5.6, 19, k), mix(307.5, 331, k)], mix(-.12, .32, k), 640, [0, 1, .02]); add(`M0 0L${W} 0L${W} ${H}L0 ${H}Z`, pal.top); spot(W / 2, H * .3, 1500, '#8fb88a', .4, 0);
    canyon(avenue, 180, 470); signs(3, 14, 210, 440, 4.6, 60); wires(5, 14, 240, 420, 7, 15, 70); bridge(14, 33, 352); bridge(14, 58, 284); cars(8, 90, 14, [180, 470], [22, 32, 44, 58]); const ride = (q: number): Pose => ({ p: at(q), f: unit([.16, .06, 1]), bank: .5 - .3 * q }); put(plus(me, [-1.5, -.8, -1.6]), plus(me, [1.5, 2.4, 1.6]), () => { trail(ride, .8, .9); courier(ride(t), 0, 1.5); });
    for (const [i, x, y, z] of [[0, -3, 3.4, -8], [1, 1.6, 5, -11]]) { const p = plus(at(t), [x, y, z]); drone(p, unit([.1, -.1, 1]), me, i); } drain(); rain([0, 0, 0], 700, 1.3); corners();
  } },
  { d: 2.3, draw: (t) => { // Low on the rear wheel through a tight alley.
    pal = RUST; KEY = unit([-.3, .7, -.6]); const at = (q: number): P3 => [2.1 * sin(q * 2.7 + .5), 8.5 + 1.6 * sin(q * 2.1), 60 + 31 * q], me = at(t), bank = (q: number) => -.8 * cos(q * 2.7 + .5), ride = (q: number): Pose => ({ p: at(q), f: dir(at, q), bank: bank(q) }), s = shake(.012), back = at(t - .13);
    aim([back[0] * .82 + mix(-1.2, 1.3, ease(.4, 1.8, t)) + s[0], back[1] + 2.35 + s[1], me[2] - 4.3], [me[0] * .7, me[1] + .9, me[2] + 9], bank(t) * .42, 700); sky(); road(5.6, 20, 360); canyon(alley, 20, 380); signs(12, 5.6, 40, 330, 4.4, 14); wires(14, 5.6, 60, 330, 6, 13, 26); cars(4, 16, 5.6, [-120, 360], [.6]);
    for (let i = 0; i < 9; i++) { const z = 84 + i * 21, y = i % 2 ? 4.2 : 13.4, r = .45 + .3 * hash(i, 9); put([-6, y - r, z], [6, y + r, z + 2 * r], () => { const d = far([0, y, z]), k = air(i % 3 ? '#5c4536' : '#4a5550', d, y); limb([-6, y, z + r], r, [6, y, z + r], r, k); for (const x of [-3, 0, 3]) limb([x, y, z + r], r * 1.15, [x + .3, y, z + r], r * 1.15, blend(k, '#000000', .25)); }); } for (let i = 0; i < 12; i++) { const z = 80 + i * 15, x = i % 2 ? 4.6 : -4.6; put([x - .2, 3, z], [x + .2, 12, z + .2], () => steam([x, 4, z], 4, i, '#ff9a5a', .24)); }
    put(plus(me, [-1.5, -.8, -1.4]), plus(me, [1.5, 2.3, 1.7]), () => { trail(ride, .22, .7); courier(ride(t), 0, 1.2); }); drain(); rain([0, 0, 31], 360, .8); corners('#050202', .6);
  } },
  { d: 1.6, draw: (t) => { // The face behind the visor.
    pal = TEAL; KEY = unit([-.6, .45, .65]); const me: Pose = { p: [0, 0, 0], f: [0, 0, 1], bank: .12 * sin(t * 2.4) }, s = shake(.0022); aim([mix(-1.15, -.85, ease(0, 1.6, t)) + s[0], 1.86 + s[1], mix(1.55, 1.75, t / 1.6)], [mix(.1, .03, t / 1.6), 1.79, .42], .07 - .05 * t, 2150); add(`M0 0L${W} 0L${W} ${H}L0 ${H}Z`, '#0b1c1f');
    spot(250, 250, 1300, '#2f7a6e', .55, 0); spot(1400, 700, 1200, '#a8501f', .55, 0); for (let i = 0; i < 46; i++) { const v = 500 + 1500 * hash(i, 1), L = W + 700, x = L - 350 - (((hash(i, 2) * L + v * T) % L) + L) % L, y = 40 + hash(i, 3) * 820, r = 16 + 62 * hash(i, 4) ** 2, c = signInk[floor(hash(i, 5) * 6)]; const o = Array.from({ length: 16 }, (_, k): P2 => [x + cos((k / 16) * TAU) * r + (cos((k / 16) * TAU) > 0 ? v * .035 : 0), y + sin((k / 16) * TAU) * r]); add(path(o), alpha(c, .2 + .3 * hash(i, 6))); if (i % 3 === 0) spot(x, y, r * 5, c, .3, .1); }
    courier(me, .1 + mix(.12, -.75, ease(.35, .8, t)), 1); rain([0, 0, 24], 200, 1.1); corners('#020506', .6);
  } },
  { d: 3.6, draw: (t) => { // The city watches them go.
    pal = { ...TEAL, L: 300 }; KEY = unit([.2, .5, .8]); const g = ease(0, 3.2, t), at = (q: number): P3 => [13 + 11.5 * q, 104.5 + 5 * sin(q * .8), 193 - 9 * q], me = at(t); faceSize = 62; FACE[1] = 122; faceYaw = PI + mix(.62, -.5, ease(.1, 3, t)); faceGaze = [mix(.9, -.9, ease(0, 2.6, t)), -.3];
    aim([mix(24, 40, g), mix(110, 116, g), mix(180, 148, g)], [mix(30, 60, g), mix(119, 120, g), 330], mix(.03, -.02, g), mix(760, 800, g)); sky(); skyline(); const ride = (q: number): Pose => ({ p: at(q), f: dir(at, q), bank: .12 * sin(q * 2) }); put(plus(me, [-1.8, -.4, -1]), plus(me, [1.8, 2.4, 1]), () => { trail(ride, 1.6, .95); courier(ride(t), 0, 1.4); }); drain();
    rain([0, 0, 0], 560); corners(); const dim = ease(3.05, 3.55, t); if (dim > 0) add(`M0 0L${W} 0L${W} ${H}L0 ${H}Z`, alpha('#020506', dim));
  } },
];
export const DUR = shots.reduce((a, s) => a + s.d, 0);
export function frame(t: number) {
  strokes = []; solids = []; flip = false; let k = 0, q = t; while (k < shots.length - 1 && q >= shots[k].d - 1e-6) q -= shots[k++].d;
  T0 = q; T = q + k * 7.3; shots[k].draw(q);
  return { title: 'Night Courier', width: W, height: H, paper: '#050c10', strokes };
}
export const study = frame(3);
export const film = { fps: 30, seconds: DUR, draw: (time: number) => frame(time) };
