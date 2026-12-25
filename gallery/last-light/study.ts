// Last Light, Sixth Floor Up. A city street seen from above the rooftops at sunset.
// The city is laid out in metres, seen through one camera and lit by one sun, then painted.
type Pt = [number, number];
type V = [number, number, number];
type Tip = 'flat' | 'round' | 'filbert' | 'fan' | 'bristle' | 'leaf' | 'glow' | 'mist' | 'glitter' | 'ripple';
type Brush = { tip: Tip; load?: number; dry?: number; mix?: number; variation?: number; clip?: string };
type Stroke = { d: string; color: string; width: number; keep: boolean; pass: number; brush?: Brush };
const W = 1800, H = 2250;
const strokes: Stroke[] = [];
let pass = 1;

let seed = 7741;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), seed | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
const vary = (a: number) => (rnd() * 2 - 1) * a;
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const cap = (t: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, t));
const mixn = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (a: number, b: number, x: number) => { const t = cap((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const f1 = (n: number) => n.toFixed(1);
const at = (p: Pt) => f1(p[0]) + ' ' + f1(p[1]);
const cache = new Map<string, number[]>();
const rgb = (h: string) => { let c = cache.get(h); if (!c) { c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); if (cache.size < 5000) cache.set(h, c); } return c; };
const hex = (c: number[]) => '#' + c.map((v) => Math.round(cap(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const blend = (a: string, b: string, t: number) => { const p = rgb(a), q = rgb(b), k = cap(t); return hex([0, 1, 2].map((i) => mixn(p[i], q[i], k))); };
const ramp = (t: number, ...c: string[]) => { const p = cap(t) * (c.length - 1), i = Math.min(c.length - 2, Math.floor(p)); return blend(c[i], c[i + 1], p - i); };
const mul = (a: string, m: number[]) => hex(rgb(a).map((v, i) => v * m[i]));

const add = (d: string, color: string, width: number, brush?: Brush) => strokes.push({ d, color, width, keep: true, pass, brush });
const line = (p: Pt[]) => {
  let d = 'M' + at(p[0]);
  if (p.length === 2) return d + 'L' + at(p[1]);
  for (let i = 1; i < p.length - 1; i++) d += 'Q' + at(p[i]) + ' ' + at(i === p.length - 2 ? p[i + 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]);
  return d;
};
const area = (p: Pt[]) => { let a = 0; for (let i = 0, k = p.length - 1; i < p.length; k = i++) a += p[k][0] * p[i][1] - p[i][0] * p[k][1]; return a / 2; };
const flat = (p: Pt[], color: string) => { if (p.length > 2 && Math.abs(area(p)) > 0.4) add('M' + p.map(at).join('L') + 'Z', color, 0); };
// Keep the part of one convex shape that lies inside another.
function clipTo(p: Pt[], c: Pt[]): Pt[] {
  const s = Math.sign(area(c)) || 1;
  let out = p;
  for (let i = 0; i < c.length && out.length; i++) {
    const a = c[i], b = c[(i + 1) % c.length], src = out;
    const side = (q: Pt) => s * ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]));
    out = [];
    for (let k = 0; k < src.length; k++) {
      const q = src[k], r = src[(k + 1) % src.length], u = side(q), v = side(r);
      if (u >= 0) out.push(q);
      if (u >= 0 !== v >= 0) { const t = u / (u - v); out.push([mixn(q[0], r[0], t), mixn(q[1], r[1], t)]); }
    }
  }
  return out;
}
function hull(p: Pt[]): Pt[] {
  const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (q: Pt[]) => { const o: Pt[] = []; for (const r of q) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (r[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (r[0] - o[o.length - 2][0]) <= 1e-9) o.pop(); o.push(r); } o.pop(); return o; };
  return [...half(s), ...half(s.reverse())];
}

/* ---------- Camera and sun ---------- */
const rad = Math.PI / 180, EYE: V = [0, 64, 0], F = 1400, CX = 1050, CY = 1125;
const cosP = Math.cos(22 * rad), sinP = Math.sin(22 * rad);
const depth = (p: V) => (p[2] - EYE[2]) * cosP - (p[1] - EYE[1]) * sinP;
const shot = (p: V): Pt => { const d = Math.max(0.5, depth(p)); return [CX + (F * (p[0] - EYE[0])) / d, CY - (F * ((p[1] - EYE[1]) * cosP + (p[2] - EYE[2]) * sinP)) / d]; };
const px = (p: V) => F / Math.max(0.5, depth(p)); // pixels per metre
const frame: Pt[] = [[-60, -60], [W + 60, -60], [W + 60, H + 60], [-60, H + 60]];
function view(p: V[]): Pt[] {
  const o: V[] = [], n = 1.5;
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length], u = depth(a), v = depth(b);
    if (u > n) o.push(a);
    if (u > n !== v > n) { const t = (n - u) / (v - u); o.push([0, 1, 2].map((k) => mixn(a[k], b[k], t)) as V); }
  });
  return o.length < 3 ? [] : clipTo(o.map(shot), frame);
}
const face3 = (p: V[], color: string) => flat(view(p), color);
const SUN: V = [-Math.sin(18 * rad) * Math.cos(13 * rad), Math.sin(13 * rad), Math.cos(18 * rad) * Math.cos(13 * rad)];
const sunAt = shot([EYE[0] + SUN[0] * 9000, EYE[1] + SUN[1] * 9000, SUN[2] * 9000]);
const HORIZON = shot([0, 64, 90000])[1];

type Box = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Box => ({ x0, x1, y0, y1, z0, z1 });
const world: Box[] = [];
const hits = (p: V, d: V, far: number, list: Box[], skip?: Box) => {
  for (const b of list) {
    if (b === skip) continue;
    let lo = 0.02, hi = far;
    for (let k = 0; k < 3; k++) {
      const a = k === 0 ? b.x0 : k === 1 ? b.y0 : b.z0, c = k === 0 ? b.x1 : k === 1 ? b.y1 : b.z1;
      if (Math.abs(d[k]) < 1e-9) { if (p[k] < a || p[k] > c) { lo = 1; hi = 0; break; } continue; }
      const u = (a - p[k]) / d[k], v = (c - p[k]) / d[k];
      lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v));
      if (lo > hi) break;
    }
    if (lo < hi) return true;
  }
  return false;
};
const hidden = (p: V, own?: Box) => hits(p, [EYE[0] - p[0], EYE[1] - p[1], EYE[2] - p[2]], 1, world, own);

/* ---------- Color: gold where the sun lands, violet and blue where it does not ---------- */
type Side = 'top' | 'west' | 'east' | 'front';
const hazeAt = (x: number) => ramp(Math.abs(x - sunAt[0]) / 1300, '#ffdca0', '#ffc293', '#f3a795', '#d79aa9');
function tone(base: string, lit: boolean, p: V, side: Side) {
  const d = Math.hypot(p[0], p[1] - EYE[1], p[2]);
  let c: string;
  if (lit) c = blend(mul(base, side === 'top' ? [1.12, 0.96, 0.8] : [1.16, 1, 0.84]), side === 'top' ? '#ffcb86' : '#ffb25c', 0.29);
  else {
    c = blend(mul(base, [0.6, 0.5, 0.84]), side === 'east' ? '#824f92' : side === 'top' ? '#5a66b0' : '#4553a6', 0.44);
    c = blend(c, '#1f2f66', cap(1 - p[1] / 36) * (side === 'top' ? 0.28 : 0.42));
  }
  if (lit && side === 'top' && p[1] < 0.2) c = blend(c, '#ffb768', 0.42);
  const h = 1 - Math.exp(-((d / 560) ** 1.35));
  return blend(c, hazeAt(shot(p)[0]), h * (lit ? 0.85 : 0.92));
}

/* ---------- A flat side of something, measured in metres ---------- */
type Face = { side: Side; b: Box; w: number; h: number; p: (a: number, c: number) => V };
const faces = (b: Box): Record<Side, Face> => ({
  top: { side: 'top', b, w: b.x1 - b.x0, h: b.z1 - b.z0, p: (a, c) => [b.x0 + a, b.y1, b.z0 + c] },
  west: { side: 'west', b, w: b.z1 - b.z0, h: b.y1 - b.y0, p: (a, c) => [b.x0, b.y0 + c, b.z0 + a] },
  east: { side: 'east', b, w: b.z1 - b.z0, h: b.y1 - b.y0, p: (a, c) => [b.x1, b.y0 + c, b.z0 + a] },
  front: { side: 'front', b, w: b.x1 - b.x0, h: b.y1 - b.y0, p: (a, c) => [b.x0 + a, b.y0 + c, b.z0] },
});
const seen = (s: Face) => (s.side === 'top' ? s.b.y1 < EYE[1] : s.side === 'west' ? s.b.x0 > EYE[0] : s.side === 'east' ? s.b.x1 < EYE[0] : s.b.z0 > EYE[2]);
const quad = (s: Face, a: number, c: number, w: number, h: number): V[] => [s.p(a, c), s.p(a + w, c), s.p(a + w, c + h), s.p(a, c + h)];
// Exact outlines of the shadows that fall on a side.
function shadows(s: Face, list: Box[]): Pt[][] {
  const out: Pt[][] = [], rect: Pt[] = [[0, 0], [s.w, 0], [s.w, s.h], [0, s.h]];
  if (s.side === 'east' || s.side === 'front') return out;
  for (const b of list) {
    if (b === s.b || b.z1 < s.b.z0 - 0.01) continue;
    const pts: Pt[] = [], top = s.side === 'top', P = top ? s.b.y1 : s.b.x0;
    if (top ? b.y1 <= P + 0.03 : b.x0 >= P - 0.03) continue;
    for (const x of [b.x0, top ? b.x1 : Math.min(b.x1, P)]) for (const y of [top ? Math.max(b.y0, P) : b.y0, b.y1]) for (const z of [b.z0, b.z1]) {
      const t = top ? (y - P) / SUN[1] : (x - P) / SUN[0];
      pts.push(top ? [x - SUN[0] * t - s.b.x0, z - SUN[2] * t - s.b.z0] : [z - SUN[2] * t - s.b.z0, y - SUN[1] * t - s.b.y0]);
    }
    if (Math.max(...pts.map((q) => q[0])) < 0 || Math.min(...pts.map((q) => q[0])) > s.w || Math.max(...pts.map((q) => q[1])) < 0 || Math.min(...pts.map((q) => q[1])) > s.h) continue;
    const c = clipTo(hull(pts), rect);
    if (c.length > 2 && Math.abs(area(c)) > 0.02) out.push(c);
  }
  return out;
}
const sunny = (s: Face, p: V, near: Box[]) => s.side !== 'east' && s.side !== 'front' && !hits(p, SUN, 2000, world, s.b) && !(near.length && hits(p, SUN, 2000, near, s.b));

function paint(s: Face, base: string, near: Box[] = [], hold?: Pt[], texture = 1) {
  if (!seen(s)) return;
  const outline = view(quad(s, 0, 0, s.w, s.h)), size = Math.abs(area(outline));
  if (size < 1) return;
  const put = (p: V[], c: string) => { const q = view(p); flat(hold ? clipTo(q, hold) : q, c); };
  const can = s.side === 'top' || s.side === 'west', dark = shadows(s, near.length ? [...world, ...near] : world);
  put(quad(s, 0, 0, s.w, s.h), tone(base, can && !dark.length, s.p(s.w / 2, s.h / 2), s.side));
  const nu = Math.ceil(cap(Math.sqrt(size) / 170, 1, 4)), nv = Math.ceil(cap(Math.sqrt(size) / 110, 1, 7));
  for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) {
    const [a, c, w, h] = [(s.w * i) / nu, (s.h * k) / nv, s.w / nu, s.h / nv], m = s.p(a + w / 2, c + h / 2), e = 0.04;
    if (nu * nv > 1) put(quad(s, a, c, w + (i < nu - 1 ? e : 0), h + (k < nv - 1 ? e : 0)), tone(base, can, m, s.side));
    for (const d of dark) put(clipTo(d, [[a, c], [a + w, c], [a + w, c + h], [a, c + h]]).map(([u, v]) => s.p(u, v)), tone(base, false, m, s.side));
  }
  if (size < 700 || !texture) return;
  const n = Math.min(420, size / 520) * texture, wide = cap(Math.sqrt(size) / 15, 4, 24);
  for (let i = 0; i < n; i++) {
    const a = rnd() * s.w, c = rnd() * s.h, m = s.p(a, c), k = px(m), q = shot(m);
    if (q[0] < -20 || q[0] > W + 20 || q[1] < -20 || q[1] > H + 20) continue;
    const l = (wide * (1.4 + rnd() * 2.6)) / k, up = s.side !== 'top' && rnd() < 0.35;
    const pad = (wide * 0.4) / k, a1 = up ? a : a + l, c1 = up ? c + l : c;
    if (a < pad || c < pad || a1 > s.w - pad || c1 > s.h - pad) continue;
    const m1 = s.p(a1, c1), lit = sunny(s, m, near);
    if (lit !== sunny(s, m1, near) || hidden(m, s.b)) continue;
    const q1 = shot(m1);
    if (hold && (clipTo([q, [q[0] + 1, q[1]], [q[0], q[1] + 1]], hold).length < 3 || clipTo([q1, [q1[0] + 1, q1[1]], [q1[0], q1[1] + 1]], hold).length < 3)) continue;
    let col = tone(base, lit, m, s.side);
    col = rnd() < 0.5 ? blend(col, lit ? '#fff0c4' : '#7f8fd6', rnd() * 0.24) : blend(col, lit ? '#f0795a' : '#2a2c66', rnd() * 0.22);
    add(line([q, [(q[0] + q1[0]) / 2 + vary(1.5), (q[1] + q1[1]) / 2 + vary(1.5)], q1]), col, wide * (0.4 + rnd() * 0.6), { tip: rnd() < 0.6 ? 'bristle' : 'flat', load: 0.6, dry: 0.6, variation: 0.25 });
  }
}
const solid = (b: Box, base: string, near: Box[] = [], texture = 0, roof = base) => { const s = faces(b); paint(s.front, base, near, undefined, texture); paint(s.west, base, near, undefined, texture); paint(s.east, base, near, undefined, texture); paint(s.top, roof, near, undefined, texture); };
const wire = (a: V, b: V, color: string, w: number, sag = 0, tip: Tip = 'flat') => {
  const p: Pt[] = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; p.push(shot([mixn(a[0], b[0], t), mixn(a[1], b[1], t) - sag * 4 * t * (1 - t), mixn(a[2], b[2], t)])); }
  add(line(sag ? p : [p[0], p[8]]), color, w, { tip, load: 1, dry: 0, variation: 0.05 });
};

/* ---------- Sky ---------- */
const skyAt = (x: number, y: number) => {
  const d = Math.hypot((x - sunAt[0]) * 0.8, (y - sunAt[1]) * 1.15);
  return blend(ramp(d / 1020, '#fff0be', '#ffdc94', '#ffbd82', '#f8a08e', '#c79bc0', '#7fa6d2', '#55acc8', '#3f9fc0'), hazeAt(x), ease(HORIZON - 230, HORIZON + 10, y) * 0.85);
};
for (let y = 0; y < 800; y += 25) for (let x = 0; x < W; x += 30) flat([[x, y], [x + 31, y], [x + 31, y + 26], [x, y + 26]], skyAt(x + 15, y + 12));
for (let i = 0; i < 1700; i++) {
  const x = rnd() * (W + 200) - 100, y = -10 + rnd() * (HORIZON + 40), c = skyAt(x, y);
  const a = Math.atan2(y - sunAt[1], (x - sunAt[0]) * 1.6) + Math.PI / 2, l = 40 + rnd() * 80, flatten = 0.25;
  add(line([[x - Math.cos(a) * l, y - Math.sin(a) * l * flatten], [x, y + vary(6)], [x + Math.cos(a) * l, y + Math.sin(a) * l * flatten]]), blend(c, rnd() < 0.5 ? '#fff3cf' : '#e98aa0', rnd() * 0.1), 24 + rnd() * 30, { tip: rnd() < 0.6 ? 'filbert' : 'bristle', load: 0.85, dry: 0.35, mix: 0.3, variation: 0.2 });
}
// Evening clouds: violet bodies with their sun sides on fire.
const cloud = (cx: number, cy: number, w: number, h: number) => {
  const puffs = Array.from({ length: 13 }, (_, i): [number, number, number] => { const t = i / 12; return [cx + (t - 0.5) * w, cy - Math.sin(t * Math.PI) ** 0.8 * h * (0.45 + rnd() * 0.55), h * (0.22 + 0.3 * Math.sin(t * Math.PI) * (0.6 + rnd() * 0.6))]; });
  for (let i = 0; i < 230; i++) {
    const [x, y, r] = pick(puffs), a = rnd() * 6.28, q = Math.sqrt(rnd()) * r, u = x + Math.cos(a) * q * 1.4, v = Math.min(cy + 6, y + Math.sin(a) * q);
    const face = cap(0.5 + ((sunAt[0] - cx > 0 ? 1 : -1) * Math.cos(a) * 0.35 - Math.sin(a) * 0.3) * (q / r) + vary(0.14) - (v - cy + h * 0.5) / h * 0.4);
    add(line([[u - 12 - rnd() * 16, v + 2], [u, v - 4], [u + 12 + rnd() * 16, v + 2]]), ramp(face, '#8d84bd', '#c088b0', '#f59a93', '#ffc792', '#fff0c8'), 11 + rnd() * 17, { tip: 'filbert', load: 0.85, dry: 0.3, mix: 0.25, variation: 0.2 });
  }
};
cloud(1500, 330, 640, 150); cloud(1080, 440, 360, 80); cloud(130, 420, 340, 90); cloud(980, 110, 300, 56);
add(`M${at(sunAt)}l1 0`, '#ffe9a8', 700, { tip: 'glow', load: 0.6, dry: 0, variation: 0 });
flat(Array.from({ length: 40 }, (_, i): Pt => [sunAt[0] + Math.cos(i * 0.157) * 58, sunAt[1] + Math.sin(i * 0.157) * 58]), '#fffbe6');

/* ---------- The town plan ---------- */
const PAINT = ['#e58f6b', '#f2d0a4', '#dd8488', '#8fd0c2', '#f2a878', '#c9634f', '#b8a2d2', '#f5e2c6', '#6eaab6', '#efa98f', '#e9c9b8'];
const ROOF = ['#d8a08a', '#c5b2a6', '#dcc8b2', '#9db59c', '#b99db0', '#c98d78'];
type House = { b: Box; color: string; roof: string; bay: number; floor: number; style: number; things: Thing[]; name?: string };
type Thing = { kind: 'hut' | 'ac' | 'tank' | 'bed' | 'pool' | 'panel' | 'mast' | 'wash' | 'shade'; b: Box; color: string };
// Cross streets split the city into blocks.
const blocks: Pt[] = [[8, 94], [112, 204], [218, 318], [332, 440], [454, 590], [606, 790], [806, 1050]];
const inner: Record<string, [number, number, string][]> = {
  L0: [[38, 46, '#c9634f'], [57, 31, '#93c4b8'], [76, 40, '#f2d0a4'], [94, 12, '#dd8488']],
  R0: [[15, 60, '#c9634f'], [41, 82, '#f3c3ae'], [60, 41, '#f5e2c6'], [78, 54, '#7fd2cc'], [94, 33, '#eab94f']],
  L1: [[132, 9, '#eab94f'], [150, 11, '#b8a2d2'], [172, 14, '#f5e2c6'], [188, 18, '#e58f6b'], [204, 27, '#dd8488']],
  R1: [[130, 38, '#dd8488'], [152, 50, '#f2d0a4'], [168, 30, '#93c4b8'], [188, 62, '#c9634f'], [204, 40, '#f5e2c6']],
};
const rows = [12, 31, 52, 74, 98, 124, 152, 184, 220, 260, 305, 355, 410, 470, 540, 620];
const houses: House[][] = blocks.map(() => []);
blocks.forEach(([z0, z1], n) => {
  for (const side of [-1, 1]) for (let r = rows.length - 2; r >= 0; r--) {
    if (rows[r] > z1 * 0.85 + 60) continue;
    const plan = r === 0 ? inner[(side < 0 ? 'L' : 'R') + n] : undefined;
    const list: [number, number, number, string][] = [];
    if (plan) { let z = z0; for (const [end, h, c] of plan) { list.push([z, end, h, c]); z = end; } }
    else for (let z = z0; z < z1 - 1; ) {
      let end = z + 13 + rnd() * 12 + n * 2.5; if (z1 - end < 9) end = z1;
      const tall = n > 1 && rnd() < 0.1 + n * 0.015 ? 34 + rnd() * 46 : 0;
      list.push([z, end, Math.min(side < 0 && r < 4 && n < 3 ? [30, n === 1 ? 15 : 21, 36, 46][r] : side < 0 && r > 1 && r < 7 && n > 2 && n < 5 ? 56 : n < 2 ? 47 : 200, 15 + rnd() ** 1.3 * 26 + tall), pick(PAINT)]); z = end;
    }
    for (const [a, c, h, color] of list.reverse()) {
      const u = rows[r] + (r ? 0.8 : 0), v = rows[r + 1] - (r % 2 ? 0 : 0.8);
      const b = side < 0 ? box(-v, -u, 0, h, a, c) : box(u, v, 0, h, a, c);
      if (px([side * u, h, c]) * u > 1500 && r > 2) continue;
      houses[n].push({ b, color, roof: pick(ROOF), bay: 2.7 + rnd() * 1.1, floor: 3.2 + rnd() * 0.5, style: Math.floor(rnd() * 4), things: [] });
      world.push(b);
    }
  }
});
// One slim tower down in the sun's path lays its shadow up the wall on the right.
{ const t = houses[2].find((h) => h.b.x1 < -74 && h.b.x1 > -76 && h.b.z1 > 292)!; Object.assign(t.b, { x0: -84, y1: 108, z0: 287, z1: 303 }); t.color = '#6eaab6'; }
const hero = houses[0].find((h) => h.b.x1 === -12 && h.b.z0 === 8)!, wall = houses[0].find((h) => h.b.x0 === 12 && h.b.z1 === 41)!;
const TRACK = box(-240, 240, 8.4, 10, 98, 108), TRAIN = box(-70, 38, 10.4, 14, 101, 105);
// The line itself casts no shadow here. The sunbeam on the avenue matters more.

/* ---------- Ground ---------- */
const slab = (x0: number, x1: number, z0: number, z1: number, c: string, texture = 0) => paint(faces(box(x0, x1, -0.1, 0, z0, z1)).top, c, [], undefined, texture);
slab(-900, 900, 20, 1100, '#8f88a6');
for (let z = 20; z < 700; z += z < 220 ? 14 : 40) { const e = z + (z < 220 ? 14 : 40); slab(-8, 8, z, e, '#8a84a4', 0.8); slab(-12, -8, z, e, '#e2c8b6', 0.5); slab(8, 12, z, e, '#e2c8b6', 0.5); }
for (const [, end] of blocks.slice(0, 5)) {
  const next = blocks.find((b) => b[0] > end)![0];
  slab(-160, 160, end, next, '#8a84a4', 0.6);
  for (const z of [end + 0.6, next - 3.6]) for (let x = -7.4; x < 7; x += 1.7) slab(x, x + 0.95, z, z + 3, '#fff1da');
  for (const x of [-11.6, 8.6]) for (let z = end + 1; z < next - 1; z += 1.7) slab(x, x + 3, z, z + 0.95, '#fff1da');
}
for (let z = 24; z < 420; z += 6) if (!(z > 90 && z < 112) && !(z > 200 && z < 218)) { slab(-4.1, -3.95, z, z + 3, '#ffe9c4'); slab(3.95, 4.1, z, z + 3, '#ffe9c4'); slab(-0.3, -0.1, z, z + 6, '#ffc64f'); slab(0.1, 0.3, z, z + 6, '#ffc64f'); }

/* ---------- Windows ---------- */
function windows(h: House, s: Face) {
  if (!seen(s)) return;
  const mid = s.p(s.w / 2, s.h / 2), shop = h.b.x0 === 12 || h.b.x1 === -12 ? 4.6 : 1.5;
  const cols = Math.max(1, Math.floor((s.w - 1.2) / h.bay)), lead = (s.w - cols * h.bay) / 2, floors = Math.floor((s.h - shop - 1.6) / h.floor);
  if (px(mid) * 1.3 < 2) return;
  for (let j = 0; j < floors; j++) for (let i = 0; i < cols; i++) {
    const w = [1.35, 1.1, h.bay * 0.78, 1.5][h.style], t = [1.9, 2.25, 1.65, 1.6][h.style];
    const a = lead + i * h.bay + (h.bay - w) / 2, c = shop + j * h.floor + (h.floor - t) / 2, m = s.p(a + w / 2, c + t / 2), q = shot(m), k = px(m);
    if (q[0] < -80 || q[0] > W + 80 || q[1] < -80 || q[1] > H + 80 || hidden(m, h.b)) continue;
    const lit = sunny(s, m, []), on = rnd() < (lit ? 0.06 : 0.3), r = rnd();
    const far = 1 - Math.exp(-((depth(m) / 560) ** 1.35)), air = (c: string) => blend(c, hazeAt(q[0]), far * 0.85);
    const glass = air(on ? pick(['#ffd277', '#ffb552', '#ffe3a0']) : lit ? ramp(r, '#3f6b94', '#5f8fae', '#a9b6b4', '#ffe7a8') : ramp(r, '#232c62', '#33478a', '#5273b0'));
    if (k * w < 7) { face3(quad(s, a, c, w, t), glass); continue; }
    const trim = tone(blend(h.color, '#fff4e0', 0.62), lit, m, s.side), deep = tone(blend(h.color, '#40264f', 0.6), lit, m, s.side);
    face3(quad(s, a - 0.16, c - 0.2, w + 0.32, t + 0.42), trim);
    face3(quad(s, a, c, w, t), deep);
    face3(quad(s, a + 0.09, c, w - 0.09, t - 0.14), glass);
    if (k * w > 11) {
      if (!on) face3([s.p(a + w * 0.15, c), s.p(a + w * 0.45, c), s.p(a + w * 0.9, c + t - 0.14), s.p(a + w * 0.55, c + t - 0.14)], blend(glass, lit ? '#fff2c8' : '#8fa6e0', 0.35));
      else if (r < 0.6) face3(quad(s, a + 0.09, c, w * 0.26, t - 0.14), air('#f08a4a'));
      face3(quad(s, a + w / 2 - 0.04, c, 0.09, t - 0.1), trim); face3(quad(s, a, c + t * 0.55, w, 0.09), trim);
      if (h.style === 1 || (h.style === 3 && r < 0.5)) for (const e of [-0.68, w + 0.16]) { const sh = tone(h.style === 1 ? '#4f9c98' : '#c65a55', lit, m, s.side); face3(quad(s, a + e, c - 0.05, 0.52, t + 0.1), sh); if (k > 14) for (let y = 0.2; y < t; y += 0.34) face3(quad(s, a + e + 0.06, c + y, 0.4, 0.07), blend(sh, '#2a2450', 0.35)); }
      face3(quad(s, a - 0.24, c - 0.32, w + 0.48, 0.16), blend(trim, '#fff6e0', 0.4));
      face3(quad(s, a - 0.16, c - 0.5, w + 0.32, 0.18), deep);
      // Window boxes
      if (rnd() < 0.2 && k > 9) { face3(quad(s, a - 0.1, c - 0.42, w + 0.2, 0.42), tone('#a5523f', lit, m, s.side)); for (let e = 0; e < 12; e++) { const g = shot(s.p(a + rnd() * w, c + rnd() * 0.36)); add(`M${at(g)}l1 .5`, tone(pick(['#5ea36a', '#3f8a63', '#ff6f8d', '#ffd05a']), lit, m, s.side), k * 0.24, { tip: 'round', load: 1, dry: 0.1, variation: 0.3 }); } }
    }
  }
}
function shops(h: House, s: Face) {
  if (!seen(s) || px(s.p(s.w / 2, 0)) < 4) return;
  const n = Math.max(1, Math.round(s.w / 6.5)), w = s.w / n;
  for (let i = 0; i < n; i++) {
    const a = i * w, m = s.p(a + w / 2, 2), out = s.side === 'east' ? 1.9 : -1.9, tint = pick(['#e2524a', '#2f9c95', '#f0b13e', '#f27c8c', '#4f78c4']);
    face3(quad(s, a + 0.3, 0.1, w - 0.6, 3.9), tone('#5b3b5c', false, m, s.side));
    face3(quad(s, a + 0.6, 0.6, w - 1.2, 2.7), pick(['#ffd37a', '#ffbe62', '#ffe5a8']));
    face3(quad(s, a + w * 0.5, 0.1, 0.25, 3.2), tone('#5b3b5c', false, m, s.side));
    const lip = (u: number, v: number, y: number): V => { const p = s.p(u, y); return [p[0] + out * v, p[1], p[2]]; };
    const cuts = 6;
    for (let k = 0; k < cuts; k++) { const u = a + 0.3 + ((w - 0.6) * k) / cuts, v = u + (w - 0.6) / cuts; face3([lip(u, 0, 4), lip(v, 0, 4), lip(v, 1, 3), lip(u, 1, 3)], tone(k % 2 ? '#fff0dc' : tint, false, [m[0], 16, m[2]], s.side)); }
    const g = shot([m[0] + out * 0.8, 0.2, m[2]]);
    if (px(m) > 7) add(`M${at(g)}l1 0`, '#ffb552', px(m) * 11, { tip: 'glow', load: 0.34, dry: 0, variation: 0 });
  }
}

/* ---------- Roofs and what people keep on them ---------- */
function furnish(h: House) {
  const { b } = h, w = b.x1 - b.x0, d = b.z1 - b.z0, y = b.y1 - 0.9, m: V = [(b.x0 + b.x1) / 2, b.y1, (b.z0 + b.z1) / 2];
  if (b.y1 > EYE[1] - 3 || px(m) < 2.4 || h === hero) return;
  const put = (kind: Thing['kind'], a: number, c: number, u: number, v: number, t: number, color: string) => {
    const t2 = box(b.x0 + a, b.x0 + a + u, y, y + t, b.z0 + c, b.z0 + c + v);
    if (t2.x1 > b.x1 - 0.8 || t2.z1 > b.z1 - 0.8 || h.things.some((o) => o.b.x0 < t2.x1 + 0.4 && o.b.x1 > t2.x0 - 0.4 && o.b.z0 < t2.z1 + 0.4 && o.b.z1 > t2.z0 - 0.4)) return;
    h.things.push({ kind, b: t2, color });
  };
  const x = () => 1 + rnd() * (w - 5), z = () => 1 + rnd() * (d - 5);
  put('hut', x(), z(), 3.4, 4, 2.9, blend(h.color, '#fff0dc', 0.3));
  if (rnd() < 0.42) put('tank', x(), z(), 3.2, 3.2, 6.6, pick(['#a8623f', '#8f5a48', '#c47a4c']));
  if (rnd() < 0.2 && w > 14) put('pool', 2 + rnd() * 3, 2 + rnd() * 3, 5, 8, 0.15, '#4fd0cf');
  for (let i = 0; i < 6; i++) { const r = rnd(); if (r < 0.34) put('ac', x(), z(), 1.8, 1.5, 1.3, '#d9d6dc'); else if (r < 0.6) put('bed', x(), z(), 1.4, 3.6, 0.6, '#a86848'); else if (r < 0.7) put('panel', x(), z(), 3.6, 2, 0.7, '#3c5fa8'); else if (r < 0.8) put('mast', x(), z(), 0.2, 0.2, 5.5, '#6b4b62'); else if (r < 0.9) put('wash', x(), z(), 5, 0.3, 1.9, '#fff'); else put('shade', x(), z(), 2.6, 2.6, 2.3, pick(['#ff6f61', '#ffd05a', '#48b3ac', '#ff9fb0'])); }
}
const disc = (x: number, y: number, z: number, r: number, n = 14): V[] => Array.from({ length: n }, (_, i): V => [x + Math.cos((i / n) * 6.2832) * r, y, z + Math.sin((i / n) * 6.2832) * r]);
const foliage = (x: number, y: number, z: number, r: number, cols: string[], n: number, lit: boolean) => {
  const [cx, cy] = shot([x, y, z]), k = px([x, y, z]);
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.28, q = Math.sqrt(rnd()) * r * k, u = Math.cos(a) * q, v = Math.sin(a) * q * 0.9;
    const l = cap(0.48 - (u * 0.45 + v * 0.75) / (r * k) * 0.62 + vary(0.16)), w = r * k * (0.24 + rnd() * 0.2);
    const raw = ramp(l, ...cols), col = blend(tone(raw, lit && l > 0.42, [x, 30, z], 'top'), raw, 0.38);
    add(line([[cx + u - w * 0.3, cy + v], [cx + u + w * 0.3, cy + v - w * 0.1]]), col, w, { tip: 'round', load: 0.95, dry: 0.25, variation: 0.35 });
  }
};
function thing(t: Thing, near: Box[], own: Box) {
  const { b, color } = t, m: V = [(b.x0 + b.x1) / 2, b.y1, (b.z0 + b.z1) / 2], k = px(m), others = near.filter((o) => o !== b);
  const lit = !hits(m, SUN, 2000, world, own) && !hits(m, SUN, 2000, others);
  if (hidden(m, own)) return;
  if (t.kind === 'hut' || t.kind === 'ac') {
    solid(b, color, others, t.kind === 'hut' ? 0.8 : 0, blend(color, '#fff0dc', 0.2));
    if (t.kind === 'hut') { face3(quad(faces(b).front, 1.1, 0, 1.1, 2.1), tone('#3f8f92', false, m, 'front')); if (k > 7) face3(quad(faces(b).front, 1.3, 1.2, 0.7, 0.6), '#ffd277'); }
    else if (k > 6) { face3(disc(m[0], b.y1, m[2], 0.55), tone('#6f6a86', lit, m, 'top')); face3(disc(m[0], b.y1, m[2], 0.2), tone('#d9d6dc', lit, m, 'top')); }
  } else if (t.kind === 'tank') {
    const r = 1.55, [x, , z] = m, y0 = b.y0 + 2.2, y1 = b.y1 - 1.3;
    for (const [u, v] of [[-1.1, 1.1], [1.1, 1.1], [-1.1, -1.1], [1.1, -1.1]]) wire([x + u, b.y0, z + v], [x + u, y0, z + v], tone('#6a3f4c', false, m, 'front'), k * 0.2);
    wire([x - 1.1, b.y0, z - 1.1], [x + 1.1, y0, z - 1.1], tone('#6a3f4c', false, m, 'front'), k * 0.1); wire([x + 1.1, b.y0, z - 1.1], [x - 1.1, y0, z - 1.1], tone('#6a3f4c', false, m, 'front'), k * 0.1);
    const n = 20, lo = disc(x, y0, z, r, n), hi = disc(x, y1, z, r, n), tip: V = [x, b.y1, z], cone = disc(x, y1, z, r * 1.12, n);
    const glow = (i: number) => { const a = ((i + 0.5) / n) * 6.2832; return cap((Math.cos(a) * SUN[0] + Math.sin(a) * SUN[2]) * 1.5 + 0.35); };
    const order = Array.from({ length: n }, (_, i) => i).sort((p, q) => depth(lo[q]) - depth(lo[p]));
    for (const i of order) { const e = (i + 1) % n; face3([lo[i], lo[e], hi[e], hi[i]], blend(tone(i % 2 ? color : blend(color, '#5b2f3f', 0.16), false, m, 'front'), tone(color, true, m, 'west'), lit ? glow(i) : 0)); }
    if (k > 9) for (const y of [0.25, 0.6, 0.9]) { const p = disc(x, mixn(y0, y1, y), z, r * 1.01, 40).filter((v) => v[2] < z + 0.2).sort((p, q) => p[0] - q[0]).map(shot); add(line(p), tone('#5a3140', false, m, 'front'), k * 0.07, { tip: 'flat', load: 1, dry: 0, variation: 0 }); }
    for (const i of order) { const e = (i + 1) % n; face3([cone[i], cone[e], tip], blend(tone('#7b5570', false, m, 'front'), tone('#e59a6c', true, m, 'top'), lit ? glow(i) * 0.95 : 0)); }
  } else if (t.kind === 'pool') {
    const g = grown(b, 0.6); face3(quad(faces(g).top, 0, 0, g.x1 - g.x0, g.z1 - g.z0), tone('#fff0dc', lit, m, 'top')); paint(faces(b).top, '#46d3d0', others, undefined, 0.6);
    for (let i = 0; i < 12; i++) { const p: V = [mixn(b.x0 + 0.4, b.x1 - 1.2, rnd()), b.y1, mixn(b.z0 + 0.4, b.z1 - 0.4, rnd())]; wire(p, [p[0] + 0.9, p[1], p[2] + 0.1], tone('#e4fff4', lit, m, 'top'), Math.max(1, k * 0.1), 0, 'leaf'); }
  } else if (t.kind === 'bed') {
    solid(b, color, others); for (let z = b.z0 + 0.4; z < b.z1; z += 0.7) foliage(m[0], b.y1 + 0.3, z, 0.7, ['#2f6a5c', '#4f9a5f', '#a7c45a', '#ffe08a'], 9, lit);
  } else if (t.kind === 'panel') { const s: V[] = [[b.x0, b.y0 + 0.2, b.z0], [b.x1, b.y0 + 0.2, b.z0], [b.x1, b.y1 + 0.4, b.z1], [b.x0, b.y1 + 0.4, b.z1]]; face3(s, tone('#36589f', false, m, 'top')); for (let i = 1; i < 4; i++) { const u = mixn(b.x0, b.x1, i / 4); wire([u, b.y0 + 0.2, b.z0], [u, b.y1 + 0.4, b.z1], '#a8bfe8', Math.max(0.8, k * 0.06)); } }
  else if (t.kind === 'mast') { wire([m[0], b.y0, m[2]], [m[0], b.y1, m[2]], tone('#5a3d58', false, m, 'front'), Math.max(1, k * 0.09)); for (const y of [0.6, 1.1, 1.6]) wire([m[0] - 0.8 + y * 0.2, b.y1 - y, m[2]], [m[0] + 0.8 - y * 0.2, b.y1 - y, m[2]], tone('#5a3d58', false, m, 'front'), Math.max(0.8, k * 0.06)); }
  else if (t.kind === 'wash') {
    for (const x of [b.x0, b.x1]) wire([x, b.y0, m[2]], [x, b.y1, m[2]], tone('#6a4a5c', false, m, 'front'), Math.max(1, k * 0.09)); wire([b.x0, b.y1, m[2]], [b.x1, b.y1, m[2]], '#fff0dc', Math.max(0.7, k * 0.04), 0.15);
    for (let x = b.x0 + 0.3; x < b.x1 - 0.8; x += 0.95) { const l = 0.8 + rnd() * 0.7, c = pick(['#fff3e0', '#ff7a70', '#ffd05a', '#58b8b0', '#fff3e0', '#f59fb2']); face3([[x, b.y1 - 0.1, m[2]], [x + 0.75, b.y1 - 0.1, m[2]], [x + 0.85, b.y1 - l, m[2] - 0.25], [x + 0.08, b.y1 - l, m[2] - 0.2]], blend(tone(c, lit, m, 'west'), c, 0.35)); }
  } else {
    wire([m[0], b.y0, m[2]], [m[0], b.y1, m[2]], '#fff0dc', Math.max(1, k * 0.08)); const rim = disc(m[0], b.y1 - 0.5, m[2], 1.45, 10);
    rim.forEach((p, i) => face3([p, rim[(i + 1) % 10], [m[0], b.y1, m[2]]], tone(i % 2 ? '#fff3e0' : color, lit, m, 'top')));
  }
}
const grown = (b: Box, e: number): Box => box(b.x0 - e, b.x1 + e, b.y0, b.y1, b.z0 - e, b.z1 + e);

function roof(h: House) {
  const { b } = h, m: V = [(b.x0 + b.x1) / 2, b.y1, (b.z0 + b.z1) / 2];
  if (b.y1 >= EYE[1]) return;
  const s = faces(b).top;
  if (px(m) < 3) return paint(s, h.roof);
  const cope = blend(h.color, '#fff0d6', 0.5), e = 0.55, low = b.y1 - 0.9;
  paint(s, cope, [], undefined, 0);
  const rim = view(quad(s, e, e, s.w - 2 * e, s.h - 2 * e));
  if (rim.length < 3) return;
  flat(rim, tone(h.color, false, m, 'front'));
  if (b.x1 > 0) flat(clipTo(view([[b.x1 - e, low, b.z0 + e], [b.x1 - e, b.y1, b.z0 + e], [b.x1 - e, b.y1, b.z1 - e], [b.x1 - e, low, b.z1 - e]]), rim), tone(h.color, !hits([b.x1 - e - 0.1, b.y1 - 0.2, m[2]], SUN, 2000, world, b), m, 'west'));
  const floor = box(b.x0 + e, b.x1 - e, 0, low, b.z0 + e, b.z1 - e);
  const near = [box(b.x0, b.x0 + e, low, b.y1, b.z0, b.z1), box(b.x0, b.x1, low, b.y1, b.z1 - e, b.z1), ...h.things.filter((t) => t.kind !== 'wash' && t.kind !== 'pool').map((t) => (t.kind === 'tank' ? box(t.b.x0, t.b.x1, t.b.y0 + 2.2, t.b.y1 - 0.6, t.b.z0, t.b.z1) : t.kind === 'shade' ? box(t.b.x0, t.b.x1, t.b.y1 - 0.5, t.b.y1, t.b.z0, t.b.z1) : t.b))];
  const others = world.filter((o) => o !== b), i = world.indexOf(b);
  world.splice(i, 1); paint(faces(floor).top, h.roof, near, rim, 1); world.splice(i, 0, b);
  void others;
  // The edges that face the sun catch fire.
  const w = cap(px(m) * 0.12, 1, 5), hot = !hits([b.x0 + 0.1, b.y1 + 0.05, m[2]], SUN, 2000, world, b);
  if (hot) { wire([b.x0, b.y1, b.z1], [b.x1, b.y1, b.z1], '#fff0b8', w); wire([b.x0, b.y1, b.z0], [b.x0, b.y1, b.z1], '#ffe7a4', w * 0.8); }
  for (const t of [...h.things].sort((p, q) => q.b.z0 - p.b.z0)) thing(t, near, b);
}
function build(h: House) {
  const s = faces(h.b), size = px([h.b.x0, h.b.y1, h.b.z0]);
  for (const f of [s.front, s.west, s.east]) {
    if (!seen(f)) continue;
    if (hidden(f.p(f.w / 2, f.h - 0.5), h.b) && hidden(f.p(0.5, f.h - 0.5), h.b) && hidden(f.p(f.w - 0.5, f.h - 0.5), h.b)) { paint(f, h.color, [], undefined, 0); continue; }
    paint(f, h.color);
    if (size > 5) {
      const c = blend(h.color, '#fff0d6', 0.5), m = f.p(f.w / 2, f.h);
      const strip = (y: number, t: number, k: string) => { const lit = f.side === 'west'; for (let i = 0; i < 6; i++) { const a = (f.w * i) / 6, q = f.p(a + f.w / 12, f.h - y); face3(quad(f, a, f.h - y, f.w / 6 + 0.02, t), tone(k, lit && sunny(f, q, []), q, f.side)); } };
      strip(1.1, 1.1, c); strip(1.45, 0.35, blend(h.color, '#3a2452', 0.55)); void m;
      if (h.b.x0 === 12 || h.b.x1 === -12) strip(f.h - 4.9, 0.4, c);
    }
    windows(h, f);
    if ((f.side === 'west' && h.b.x0 === 12) || (f.side === 'east' && h.b.x1 === -12)) shops(h, f);
  }
  roof(h);
}

/* ---------- Street life ---------- */
function tree(x: number, z: number, r: number) {
  const lit = !hits([x, 6, z], SUN, 2000, world), k = px([x, 5, z]);
face3(disc(x + 0.6, 0.02, z - 0.8, r * 0.72), tone('#6a6494', false, [x, 0, z], 'top'));
  if (lit && x < 0) { const sh = tone('#54507e', false, [x, 0, z], 'top'), g = (l: number, o = 0): V => [x + o - SUN[0] * l, 0.02, z - SUN[2] * l]; face3([g(0, -0.15), g(0, 0.15), g(20, 0.15), g(20, -0.15)], sh); face3(disc(g(20)[0], 0.02, g(20)[2], r).map((v): V => [v[0] - (v[2] - g(20)[2]) * -0.32 * -1, 0.02, g(20)[2] + (v[2] - g(20)[2]) * 2.4]), sh); }
  wire([x, 0, z], [x, 4.5, z], tone('#6a4050', false, [x, 4, z], 'front'), Math.max(1, k * 0.3));
  foliage(x, 5.4, z, r, ['#a04f86', '#d9688f', '#ff93a6', '#ffc4b4', '#fff0d0'], Math.round(cap(k * 3, 7, 46)), lit);
}
function car(x: number, z: number, c: string, away: boolean) {
  const k = px([x, 1, z]), b = box(x - 0.95, x + 0.95, 0.25, 1.1, z, z + 4.5), cab = box(x - 0.8, x + 0.8, 1.1, 1.75, z + (away ? 0.9 : 1.2), z + (away ? 3.3 : 3.6));
  face3([[b.x0 - 0.2, 0, b.z0 - 0.5], [b.x1 + 0.5, 0, b.z0 - 0.5], [b.x1 + 0.5, 0, b.z1], [b.x0 - 0.2, 0, b.z1]], tone('#4c4775', false, [x, 0, z], 'top'));
  const lift = (n: string) => blend(n, c, 0.5);
  const lit = sunny(faces(b).top, [x, 1.2, z + 2], []);
  const m: V = [x, lit ? 1 : 16, z];
  if (lit) face3([[b.x0, 0, b.z0], [b.x0 + 2.1, 0, b.z0 - 6.5], [b.x1 + 2.1, 0, b.z0 - 6.5], [b.x1, 0, b.z1]], tone('#4c4775', false, [x, 0, z], 'top'));
  for (const [q, n] of [[b, c], [cab, '#2c3b72']] as [Box, string][]) { const s = faces(q); const glassy = q === cab ? (o: string) => blend(o, '#2c3b72', 0.45) : lift; face3(quad(s.front, 0, 0, s.front.w, s.front.h), glassy(tone(n, false, m, 'front'))); const w = x > 0 ? s.west : s.east; face3(quad(w, 0, 0, w.w, w.h), glassy(tone(n, lit && x > 0, m, w.side))); face3(quad(s.top, 0, 0, s.top.w, s.top.h), lift(tone(q === cab ? c : n, lit, m, 'top'))); }
  for (const u of [-0.65, 0.65]) { const p = shot([x + u, 0.75, z]); add(`M${at(p)}l.6 0`, away ? '#ff4d4d' : '#fff3c4', Math.max(1.6, k * 0.34), { tip: 'round', load: 1, dry: 0, variation: 0 }); add(`M${at(p)}l1 0`, away ? '#ff5a4a' : '#ffe2a0', k * (away ? 2 : 3.4), { tip: 'glow', load: 0.5, dry: 0, variation: 0 }); }
}
function person(p: V, coat: string, hair: string, size = 1.7, lit = false, reach?: V) {
  const k = px(p), [x, y] = shot(p), t = shot([p[0], p[1] + size, p[2]]), h = y - t[1], s = (u: number, v: number): Pt => [x + u * h, y - v * h];
  const cast = shot([p[0] - SUN[0] * 5, p[1], p[2] - SUN[2] * 5]); add(line([[x, y], cast]), tone('#5a4a78', false, [p[0], 30, p[2]], 'top'), h * 0.2, { tip: 'leaf', load: 0.8, dry: 0.2, variation: 0 });
  const c = tone(coat, lit, [p[0], 40, p[2]], 'top'), side = tone(coat, false, [p[0], 40, p[2]], 'front');
  if (h < 14) { add(line([[x, y], [x, y - h * 0.7]]), blend(c, coat, 0.4), h * 0.4, { tip: 'round', load: 1, dry: 0 }); add(`M${at(s(0, 0.86))}l.5 0`, hair, h * 0.28, { tip: 'round', load: 1, dry: 0 }); return; }
  flat([s(-0.13, 0.4), s(0.13, 0.4), s(0.11, 0), s(0.03, 0), s(0, 0.28), s(-0.04, 0), s(-0.12, 0)], '#2d2a5c');
  flat([s(-0.12, 0.83), s(0.12, 0.83), s(0.19, 0.34), s(-0.19, 0.34)], side); flat([s(-0.12, 0.83), s(-0.02, 0.83), s(-0.06, 0.34), s(-0.19, 0.34)], c);
  const head = Array.from({ length: 18 }, (_, i): Pt => s(Math.cos(i * 0.349) * 0.088, 0.92 + Math.sin(i * 0.349) * 0.1)); flat(head, hair); flat(head.slice(6, 12), blend(hair, '#ffc27a', lit ? 0.6 : 0.1));
  if (reach) { const q = shot(reach); for (const u of [-0.1, 0.1]) add(line([s(u, 0.78), [(s(u, 0.78)[0] + q[0]) / 2 + u * h * 0.5, (s(u, 0.78)[1] + q[1]) / 2], q]), u < 0 ? c : side, h * 0.075, { tip: 'round', load: 1, dry: 0, variation: 0 }); }
  void k;
}
const festoon = (a: V, b: V, n: number, sag: number) => {
  wire(a, b, '#3a2a55', Math.max(1.2, px(b) * 0.05), sag);
  for (let i = 1; i < n; i++) { const t = i / n, p: V = [mixn(a[0], b[0], t), mixn(a[1], b[1], t) - sag * 4 * t * (1 - t) - 0.15, mixn(a[2], b[2], t)], q = shot(p), k = px(p); add(`M${at(q)}l1 0`, '#ffc562', k * 1.7, { tip: 'glow', load: 0.55, dry: 0, variation: 0 }); add(`M${at(q)}l.6 .4`, '#fff4cc', Math.max(2.4, k * 0.24), { tip: 'round', load: 1, dry: 0, variation: 0 }); }
};

/* ---------- Paint the city, far to near ---------- */
// Towers beyond the last street.
for (let i = 0; i < 90; i++) { const z = 1900 - i * 9, x = vary(1) * z * 0.85, w = 18 + rnd() * 34, h = 30 + rnd() ** 2.4 * (Math.abs(x) < 420 ? 210 : 120), b = box(x, x + w, 0, h, z, z + w); if (Math.abs(x + w / 2) < 32) continue; for (const f of [faces(b).front, x > 0 ? faces(b).west : faces(b).east]) face3(quad(f, 0, 0, f.w, f.h), tone(pick(PAINT), f.side === 'west', f.p(f.w / 2, f.h / 2), f.side)); }
const streetSide = (lo: number, hi: number) => {
  const items: [number, () => void][] = [];
  for (let z = lo + 5; z < Math.min(hi, 430); z += 8.5) for (const x of [-9.7, 9.7]) if (rnd() < 0.82) { const u = z + vary(1), r = 2 + rnd() * 0.7; items.push([u, () => tree(x, u, r)]); }
  for (let z = lo + 2; z < Math.min(hi, 420); z += 7 + rnd() * 9) for (const [x, away] of [[2.1, 1], [6, 1], [-2.1, 0], [-6, 0]]) if (rnd() < 0.5) { const u = z + vary(2), c = pick(['#ffc93c', '#ffc93c', '#ffc93c', '#f4efe8', '#e8564f', '#4fa8b8', '#5a5f9e']); items.push([u, () => car(x, u, c, !!away)]); }
  for (let i = 0; i < (Math.min(hi, 260) - lo) * 0.75; i++) { const z = mixn(lo, Math.min(hi, 260), rnd()), x = (rnd() < 0.5 ? -1 : 1) * (8.4 + rnd() * 3), c = pick(['#ff7a70', '#fff0dc', '#ffd05a', '#48b3ac', '#7a6bc0']); items.push([z, () => person([x, 0, z], c, '#3a2446', 1.7, !hits([x, 1, z], SUN, 2000, world))]); }
  if (lo < 60) for (let i = 0; i < 26; i++) { const z = (rnd() < 0.5 ? 96 : 110) + vary(1.2), x = vary(7), c = pick(['#ff7a70', '#fff0dc', '#ffd05a', '#48b3ac', '#f59fb2']); if (z < 98) items.push([z, () => person([x, 0, z], c, '#3a2446', 1.75, !hits([x, 1, z], SUN, 2000, world))]); }
  items.sort((a, b) => b[0] - a[0]).forEach((i) => i[1]());
};
houses.flat().forEach(furnish);
for (let n = blocks.length - 1; n >= 0; n--) {
  pass = n > 1 ? 1 : 2;
  if (n === 0) {
    // The elevated line crosses the first avenue.
    for (const x of [-11, 11]) for (const z of [99.5, 106]) solid(box(x - 0.6, x + 0.6, 0, 8.4, z, z + 1.2), '#5f8f8c');
    solid(TRACK, '#6fa39c', [], 0.7, '#a58a8c'); const s = faces(TRACK).front;
    for (let x = -60; x < 60; x += 2.4) { const a = x - TRACK.x0; face3([s.p(a, 0.15), s.p(a + 0.3, 0.15), s.p(a + 2.4, 1.45), s.p(a + 2.1, 1.45)], '#34486f'); face3([s.p(a + 2.1, 0.15), s.p(a + 2.4, 0.15), s.p(a + 0.3, 1.45), s.p(a, 1.45)], '#34486f'); }
    solid(TRAIN, '#f3e4d2', [], 0.3, '#d9cdc6'); const t = faces(TRAIN).front;
    face3(quad(t, 0, 0, t.w, 3.6), '#d9c2da'); face3(quad(t, 0, 3.1, t.w, 0.5), '#f0d8d0'); face3(quad(t, 0, 0.35, t.w, 0.6), '#e2504f');
    for (let a = 0.8; a < t.w - 1; a += 2.1) { const door = Math.round(a / 2.1) % 4 === 2; face3(quad(t, a, door ? 0.3 : 1.25, 1.5, door ? 2.7 : 1.45), door ? '#c98f7a' : '#ffd98a'); if (door) face3(quad(t, a + 0.25, 1.4, 1, 1.2), '#ffe9b4'); }
    for (let a = 17.6; a < t.w; a += 17.6) face3(quad(t, a, 0, 0.35, 3.6), '#4a3560');
  }
  for (const h of houses[n]) build(h);
  streetSide(blocks[n][0] + (n ? 0 : 22), blocks[n][1]);
}

/* ---------- The near roof ---------- */
pass = 3;
{
  const y = 45.1, X = hero.b, put = (kind: Thing['kind'], x: number, z: number, u: number, v: number, t: number, color: string) => hero.things.push({ kind, b: box(x, x + u, y, y + t, z, z + v), color });
  hero.roof = '#d99a80';
  put('tank', -27.5, 32.2, 3.4, 3.4, 8, '#b5683f'); put('hut', -22.8, 32, 3.8, 4, 3, '#f2d0a4'); put('bed', -14.4, 15.5, 1.3, 5.5, 0.6, '#a86848'); put('bed', -18.2, 34.2, 4, 1.4, 0.6, '#a86848');
  roof(hero);
  // Supper is laid. One chair is still empty.
  const tb = box(-18, -15.6, y, y + 0.8, 24, 26); face3([[tb.x0 + 0.6, y + 0.01, tb.z0 - 2.4], [tb.x1 + 0.9, y + 0.01, tb.z0 - 2.4], [tb.x1 + 0.2, y + 0.01, tb.z1], [tb.x0, y + 0.01, tb.z1]], tone('#b8788a', false, [-17, 45, 25], 'top'));
  for (const [x, z, c] of [[-19.3, 24.5, '#48a39c'], [-15.1, 24.5, '#e8564f']] as [number, number, string][]) { solid(box(x, x + 0.75, y + 0.4, y + 0.5, z, z + 0.8), c); solid(box(x < -17 ? x : x + 0.68, x < -17 ? x + 0.08 : x + 0.75, y + 0.5, y + 1.15, z, z + 0.8), c); }
  const s = faces(tb), warm: V = [-17, 46, 25];
  face3(quad(s.front, 0, 0.15, s.front.w, 0.65), tone('#fff3e0', false, warm, 'front')); face3(quad(s.east, 0, 0.15, s.east.w, 0.65), tone('#fff3e0', false, warm, 'east'));
  for (let i = 0; i < 6; i++) for (let k = 0; k < 5; k++) face3(quad(s.top, i * 0.4, k * 0.4, 0.41, 0.41), tone((i + k) % 2 ? '#fff6e6' : '#ff8478', true, warm, 'top'));
  for (const [x, z] of [[-17.5, 25], [-16.1, 25]]) { face3(disc(x, y + 0.82, z, 0.27), '#fffaf0'); face3(disc(x, y + 0.83, z, 0.17), '#f5b84a'); }
  { const v = shot([-16.8, y + 0.82, 25.5]), k = px([-16.8, y, 25.5]); flat([[v[0] - k * 0.09, v[1]], [v[0] + k * 0.09, v[1]], [v[0] + k * 0.06, v[1] - k * 0.36], [v[0] - k * 0.06, v[1] - k * 0.36]], '#3f9c98'); foliage(-16.8, y + 1.4, 25.5, 0.26, ['#d9486a', '#ff7f8a', '#ffd05a'], 9, true); }
  for (const [x, z] of [[-20, 21.5], [-12.4, 21.5], [-12.4, 29.5], [-20, 30]]) wire([x, y, z], [x, y + 3.2, z], '#5a3d58', px([x, y, z]) * 0.09);
  festoon([-20, y + 3.2, 21.5], [-12.4, y + 3.2, 29.5], 10, 0.5); festoon([-20, y + 3.2, 30], [-12.4, y + 3.2, 21.5], 10, 0.5);
}

/* ---------- Lines across the street ---------- */
const washing = (a: V, b: V, sag: number) => {
  wire(a, b, '#fff0dc', Math.max(1, px(b) * 0.04), sag);
  for (let t = 0.12; t < 0.88; t += 0.052 + rnd() * 0.03) {
    const g = (u: number): V => [mixn(a[0], b[0], u), mixn(a[1], b[1], u) - sag * 4 * u * (1 - u), mixn(a[2], b[2], u)], p = g(t), q = g(t + 0.04), l = 0.9 + rnd() * 1.1, c = pick(['#fff6e8', '#ff7468', '#ffd05a', '#4db5ad', '#fff6e8', '#f79ab0', '#3f93d8']);
    face3([p, q, [q[0] + 0.12, q[1] - l, q[2] - 0.4], [p[0] + 0.12, p[1] - l, p[2] - 0.4]], blend(tone(c, true, [p[0], 40, p[2]], 'west'), c, 0.45)); face3([[mixn(p[0], q[0], 0.55), p[1], p[2]], q, [q[0] + 0.12, q[1] - l, q[2] - 0.4], [mixn(p[0], q[0], 0.7) + 0.12, q[1] - l, p[2] - 0.4]], blend(blend(tone(c, true, [p[0], 40, p[2]], 'west'), c, 0.45), '#a05a98', 0.25));
  }
};
washing([-12, 23, 43], [12, 26, 45], 1.8); washing([-12, 37, 67], [12, 40, 69], 2);
festoon([-12, 22, 86], [12, 25, 84], 16, 2.2);

/* ---------- The kite ---------- */
const kid: V = [-15.7, 45.1, 31], hand: V = [-14.75, 46.75, 31.3], K: Pt = [1180, 236];
person(kid, '#ffcf3f', '#4a2438', 1.5, true, hand);
person([-14.1, 45.1, 27.6], '#e8485a', '#3a2038', 1.78, true);
{ // The cat has seen the pigeons.
  const c: V = [-12.35, 46, 19.6], k = px(c) * 0.62, [x, y] = shot(c), q = (u: number, v: number): Pt => [x + u * k, y - v * k], ink = '#2b2148';
  add(line([q(-0.2, 0.06), q(-0.5, -0.02), q(-0.62, 0.22), q(-0.5, 0.36)]), ink, k * 0.09, { tip: 'round', load: 1, dry: 0, variation: 0 });
  flat([q(-0.3, 0), q(-0.34, 0.22), q(-0.16, 0.5), q(0.02, 0.62), q(0.2, 0.5), q(0.22, 0)], ink); flat([q(-0.34, 0.22), q(-0.16, 0.5), q(0.02, 0.62), q(-0.04, 0.5), q(-0.24, 0.2)], '#ffb872');
  flat([q(-0.1, 0.6), q(-0.12, 0.98), q(0.02, 0.88), q(0.14, 0.9), q(0.26, 1), q(0.28, 0.72), q(0.2, 0.56), q(0.02, 0.52)], ink); flat([q(-0.1, 0.6), q(-0.12, 0.98), q(-0.05, 0.92), q(-0.05, 0.6)], '#ffb872');
}
{
  const h = shot(hand), [x, y] = K; add(`M${at(h)}Q${f1(mixn(h[0], x, 0.62))} ${f1(mixn(h[1], y, 0.36))} ${f1(x)} ${f1(y + 20)}`, '#fff3d6', 2.2, { tip: 'flat', load: 1, dry: 0, variation: 0 });
  const p = (u: number, v: number): Pt => [x + (u * 0.93 + v * 0.36) * 78, y + (v * 0.93 - u * 0.36) * 78];
  flat([p(0, -1), p(0.68, -0.2), p(0, 1.15)], '#d6304a'); flat([p(0, -1), p(-0.68, -0.2), p(0, 1.15)], '#ff6a4d'); flat([p(0, -1), p(-0.68, -0.2), p(0, -0.2)], '#ffd257'); flat([p(0, -0.2), p(0.68, -0.2), p(0, 1.15)], '#2f9fa0');
  const tail: Pt[] = Array.from({ length: 9 }, (_, i): Pt => { const t = i / 8, q = p(0, 1.15); return [q[0] + t * 150 * 0.3 + Math.sin(t * 8) * 22, q[1] + t * 170]; }); add(line(tail), '#fff3d6', 2.6, { tip: 'flat', load: 1, dry: 0, variation: 0 });
  tail.slice(1).forEach(([u, v], i) => { const c = ['#ff6a4d', '#ffd257', '#2f9fa0', '#f79ab0'][i % 4]; flat([[u, v], [u - 14, v - 8], [u - 13, v + 9]], c); flat([[u, v], [u + 14, v - 9], [u + 13, v + 8]], c); });
}

/* ---------- Pigeons turning over the street ---------- */
function bird(x: number, y: number, s: number, turn: number, lift: number) {
  const p = (u: number, v: number): Pt => [x + (u * Math.cos(turn) - v * Math.sin(turn)) * s, y + (u * Math.sin(turn) + v * Math.cos(turn)) * s];
  const wing = (k: number, a: string, b: string) => { flat([p(0.18, 0), p(0.12, -0.42 * k * lift), p(-0.12, -1.02 * k * lift), p(-0.32, -0.96 * k * lift), p(-0.24, -0.4 * k * lift), p(-0.2, 0)], a); flat([p(0.05, -0.42 * k * lift), p(-0.12, -1.02 * k * lift), p(-0.32, -0.96 * k * lift), p(-0.24, -0.4 * k * lift)], b); };
  wing(1, '#fff0d2', '#ffc98c'); wing(-1, '#c9b8da', '#8d86c4');
  flat([p(-0.3, 0.06), p(-0.62, 0.16), p(-0.68, 0), p(-0.62, -0.13), p(-0.3, -0.06)], '#d9c4d8');
  flat([p(0.5, 0), p(0.4, -0.09), p(0.1, -0.13), p(-0.34, -0.06), p(-0.34, 0.06), p(0.1, 0.13), p(0.4, 0.09)], '#fff6e4'); flat([p(0.5, 0), p(0.4, 0.09), p(0.1, 0.13), p(-0.34, 0.06), p(0.1, 0.03)], '#b5a6d2'); flat([p(0.5, -0.03), p(0.6, 0), p(0.5, 0.03)], '#f29a4a');
}
for (const [x, y, s, a, l] of [[905, 1010, 40, -0.5, 1], [985, 940, 32, -0.35, 0.8], [842, 1098, 46, -0.75, 0.9], [1052, 884, 27, -0.2, 1], [1000, 1068, 36, -0.45, 0.65], [800, 1206, 56, -1, 1], [902, 1168, 44, -0.8, 0.75], [1116, 838, 22, -0.1, 0.85], [820, 1350, 66, -1.25, 0.95]] as number[][]) bird(x, y, s, a, l);

/* ---------- Air ---------- */
add(`M${f1(sunAt[0] + 260)} ${f1(HORIZON - 10)}L${f1(CX)} ${f1(HORIZON + 10)}`, '#ffd79a', 420, { tip: 'glow', load: 0.42, dry: 0, variation: 0 });
add(`M${at(sunAt)}l1 0`, '#fff0c0', 1500, { tip: 'glow', load: 0.24, dry: 0, variation: 0 });

export const study = { title: 'Last Light, Sixth Floor Up', width: W, height: H, paper: '#ffc593', strokes };
