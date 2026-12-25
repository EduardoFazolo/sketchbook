// Let Sleeping Hills Lie. A farm on the back of a sleeping fox, just after a storm.
// The fur runs like plowed rows and the white tip of the tail is a flock of sheep.
type Pt = [number, number];
type Tip = 'flat' | 'round' | 'filbert' | 'fan' | 'bristle' | 'leaf' | 'glow' | 'mist' | 'glitter' | 'ripple';
type Brush = { tip: Tip; load?: number; dry?: number; mix?: number; variation?: number; clip?: string };
type Stroke = { d: string; color: string; width: number; keep: boolean; pass: number; brush?: Brush };
const W = 2000, H = 1500;
const strokes: Stroke[] = [];
let pass = 1;

let seed = 90417;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), seed | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
const vary = (a: number) => (rnd() * 2 - 1) * a;
const cap = (t: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, t));
const mixn = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (a: number, b: number, x: number) => { const t = cap((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const f = (n: number) => n.toFixed(1);
const at = (p: Pt) => f(p[0]) + ' ' + f(p[1]);
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c: number[]) => '#' + c.map((v) => Math.round(cap(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const blend = (a: string, b: string, t: number) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => mixn(v, q[i], cap(t)))); };
const ramp = (t: number, ...c: string[]) => { const p = cap(t) * (c.length - 1), i = Math.min(c.length - 2, Math.floor(p)); return blend(c[i], c[i + 1], p - i); };
// Smooth value noise for broken color and patches of light.
const lattice = Array.from({ length: 4096 }, rnd);
const noise = (x: number, y: number) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const g = (a: number, b: number) => lattice[((a * 73 + b * 151) % 4096 + 4096) % 4096];
  const s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  return mixn(mixn(g(i, j), g(i + 1, j), s), mixn(g(i, j + 1), g(i + 1, j + 1), s), t);
};

const add = (d: string, color: string, width: number, brush?: Brush) => strokes.push({ d, color, width, keep: true, pass, brush });
const line = (pts: Pt[]) => {
  let d = 'M' + at(pts[0]);
  if (pts.length === 2) return d + 'L' + at(pts[1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const q = i === pts.length - 2 ? pts[i + 1] : ([(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2] as Pt);
    d += 'Q' + at(pts[i]) + ' ' + at(q);
  }
  return d;
};
const fill = (pts: Pt[], color: string) => add('M' + pts.map(at).join('L') + 'Z', color, 0);
function spline(p: Pt[], closed = true, n = 12): Pt[] {
  const out: Pt[] = [], m = p.length, get = (i: number) => (closed ? p[(i + m) % m] : p[cap(i, 0, m - 1)]);
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)) as Pt);
    }
  }
  if (!closed) out.push(p[m - 1]);
  return out;
}
const inside = (p: Pt[], x: number, y: number) => {
  let hit = false;
  for (let i = 0, k = p.length - 1; i < p.length; k = i++) {
    const [ax, ay] = p[i], [bx, by] = p[k];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
};
const unit = (x: number, y: number): Pt => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

// Cover a shape with strokes that follow a direction field.
type Coat = { shape: Pt[]; flow: (x: number, y: number) => Pt; color: (x: number, y: number) => string; n: number; len: number; width: number; tip: Tip; load?: number; dry?: number; mix?: number; where?: (x: number, y: number) => number; top?: boolean };
function coat({ shape, flow, color, n, len, width, tip, load = 0.85, dry = 0.35, mix = 0, where }: Coat) {
  const xs = shape.map((p) => p[0]), ys = shape.map((p) => p[1]);
  const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const spots: Pt[] = [];
  for (let k = 0; spots.length < n && k < n * 12; k++) {
    const x = mixn(l, r, rnd()), y = mixn(t, b, rnd());
    if (inside(shape, x, y) && (!where || rnd() < where(x, y))) spots.push([x, y]);
  }
  for (const [x, y] of spots) {
    const pts: Pt[] = [[x, y]], reach = len * (0.6 + rnd() * 0.8);
    let [u, v] = [x, y];
    for (let k = 0; k < 4; k++) {
      const [dx, dy] = flow(u, v);
      const nx = u + (dx * reach) / 4, ny = v + (dy * reach) / 4;
      if (!inside(shape, nx, ny) && k) break;
      pts.push([(u = nx), (v = ny)]);
    }
    add(line(pts), color(x, y), width * (0.6 + rnd() * 0.75), { tip, load, dry, mix, variation: 0.35 });
  }
}

/* ---------- Sky: a storm pulling away to the right ---------- */
const HORIZON = 560;
fill([[0, 0], [W, 0], [W, 700], [0, 700]], '#4b626b');
for (let i = 0; i < 1500; i++) {
  const y = -20 + (i / 1500) ** 0.9 * 640, x = vary(1100) + 1000;
  const h = y / HORIZON;
  // Light breaks in low on the left. The storm hangs over the right.
  const gap = cap(ease(0.38, 1, h) * (1.15 - x / 2300) + (noise(x / 260, y / 70) - 0.5) * 0.55);
  const storm = noise(x / 330 + 9, y / 120 + 4);
  const c = blend(ramp(storm, '#1f2f3b', '#34495a', '#566d78'), ramp(gap, '#5b7480', '#b9b48f', '#efcf7e', '#fbe6a6'), ease(0.18, 0.75, gap));
  const w = 26 + rnd() * 52, l = 70 + rnd() * 150, tilt = -0.12 + vary(0.12);
  add(line([[x - l, y - l * tilt], [x, y + vary(12)], [x + l, y + l * tilt]]), c, w, { tip: rnd() < 0.5 ? 'filbert' : 'bristle', load: 0.8, dry: 0.4, mix: 0.25, variation: 0.3 });
}
// Rain falling out of the cloud, far away.
for (let i = 0; i < 46; i++) {
  const x = 1500 + rnd() * 560, y = 210 + rnd() * 120;
  add(line([[x, y], [x - 50, y + 170], [x - 120, y + 400]]), rnd() < 0.7 ? '#33495a' : '#8d9fa2', 50 + rnd() * 70, { tip: 'mist', load: 0.2, dry: 0.3, variation: 0.3 });
}
for (let i = 0; i < 70; i++) {
  const x = 1540 + rnd() * 500, y = 260 + rnd() * 240, l = 50 + rnd() * 110;
  add(line([[x, y], [x - l * 0.29, y + l]]), rnd() < 0.5 ? '#6d838c' : '#425866', 2 + rnd() * 2, { tip: 'leaf', load: 0.5, dry: 0.4, variation: 0.3 });
}

/* ---------- Far country ---------- */
function ridge(base: number, amp: number, scale: number, off: number, cols: [string, string], n: number, width: number) {
  const top = (x: number) => base - amp * noise(x / scale + off, off) - amp * 0.35 * noise((x / scale) * 2.7 + off, 3);
  const pts: Pt[] = [];
  for (let x = -20; x <= W + 20; x += 20) pts.push([x, top(x)]);
  fill([...pts, [W + 20, base + 170], [-20, base + 170]], blend(cols[0], cols[1], 0.4));
  for (let i = 0; i < n; i++) {
    const x = rnd() * W, y = top(x) + 4 + rnd() ** 1.4 * 150;
    const lit = cap(noise(x / 150 + off, y / 34) * 1.5 - 0.45 + (1 - x / W) * 0.3);
    const slope = (top(x + 30) - top(x - 30)) / 60, l = width * (1.2 + rnd() * 2.4);
    add(line([[x - l, y - l * slope], [x, y + vary(3)], [x + l, y + l * slope]]), blend(cols[0], cols[1], lit), width * (0.5 + rnd() * 0.6), { tip: rnd() < 0.5 ? 'filbert' : 'bristle', load: 0.85, dry: 0.4, mix: 0.2, variation: 0.35 });
  }
}
ridge(560, 120, 420, 2.2, ['#465f6c', '#93a08c'], 420, 16);
ridge(620, 100, 300, 7.6, ['#2f4b50', '#a39f5c'], 520, 18);
ridge(700, 90, 380, 12.3, ['#24403c', '#93923f'], 620, 20);

/* ---------- Meadow ---------- */
const sunlit = (x: number, y: number) => cap(noise(x / 340 + 3, y / 110) * 1.7 - 0.5 + (1 - x / W) * 0.35 - ease(1230, 1500, y) * 0.5);
fill([[0, 700], [W, 700], [W, H], [0, H]], '#2b4636');
for (let i = 0; i < 2600; i++) {
  const y = 690 + (i / 2600) * 830, x = rnd() * (W + 80) - 40, z = (y - 640) / 860;
  const w = 12 + 34 * z, l = w * (1.4 + rnd() * 2.2);
  const s = sunlit(x, y) + vary(0.12);
  add(line([[x - l, y + vary(6)], [x, y - 5 * z], [x + l, y + vary(6)]]), ramp(s, '#17302b', '#284a35', '#55702f', '#a39a3b', '#d9bd55'), w * (0.6 + rnd() * 0.7), { tip: rnd() < 0.45 ? 'filbert' : 'bristle', load: 0.85, dry: 0.4, mix: 0.2, variation: 0.4 });
}

/* ---------- The fox ---------- */
pass = 2;
const body = spline([[520, 780], [560, 625], [690, 490], [890, 408], [1120, 385], [1345, 430], [1515, 540], [1608, 690], [1622, 860], [1540, 1000], [1350, 1080], [1100, 1110], [850, 1100], [650, 1030], [545, 910]]);
const head = spline([[640, 712], [560, 730], [492, 792], [440, 848], [380, 898], [328, 934], [318, 962], [345, 992], [410, 1012], [490, 1030], [590, 1062], [700, 1040], [775, 955], [785, 840], [730, 750]]);
const farEar: Pt[] = [...spline([[500, 800], [510, 710], [536, 640], [574, 572]], false, 10), ...spline([[574, 572], [612, 636], [636, 700], [650, 770]], false, 10)];
const nearEar: Pt[] = [...spline([[584, 790], [600, 700], [642, 606], [704, 512]], false, 10), ...spline([[704, 512], [752, 610], [782, 710], [792, 830]], false, 10)];
const spine = spline([[1585, 690], [1622, 830], [1622, 1000], [1530, 1140], [1290, 1212], [1010, 1218], [740, 1180], [500, 1120], [310, 1060], [190, 975], [120, 850]], false, 16);
const girth = (t: number) => (t < 0.32 ? mixn(8, 124, ease(-0.05, 0.3, t)) : t < 0.7 ? mixn(124, 112, (t - 0.32) / 0.38) : 112 * (1 - cap((t - 0.7) / 0.3) ** 1.9) + 4);
const normal = (i: number): Pt => { const a = spine[Math.max(0, i - 1)], b = spine[Math.min(spine.length - 1, i + 1)], [x, y] = unit(b[0] - a[0], b[1] - a[1]); return [-y, x]; };
const last = spine.length - 1;
const tail: Pt[] = [];
for (let i = 0; i <= last; i++) { const [x, y] = spine[i], [u, v] = normal(i), r = girth(i / last); tail.push([x + u * r, y + v * r]); }
for (let i = last; i >= 0; i--) { const [x, y] = spine[i], [u, v] = normal(i), r = girth(i / last); tail.push([x - u * r, y - v * r]); }
// Position along the tail and across it. Side is +1 toward the sky.
function along(x: number, y: number) {
  let best = 0, d = Infinity;
  for (let i = 0; i <= last; i++) { const q = (spine[i][0] - x) ** 2 + (spine[i][1] - y) ** 2; if (q < d) { d = q; best = i; } }
  const [u, v] = normal(best), s = ((x - spine[best][0]) * u + (y - spine[best][1]) * v) / girth(best / last);
  return { t: best / last, s: cap(s, -1, 1), i: best };
}

// Raking light from the upper left.
const L = [-0.62, -0.6, 0.5];
const dome = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => {
  const u = (x - cx) / rx, v = (y - cy) / ry, z = Math.sqrt(Math.max(0.02, 1 - u * u - v * v)), n = Math.hypot(u, v, z);
  return (u * L[0] + v * L[1] + z * L[2]) / n;
};
const hollow = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => Math.exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2);
const fur = (t: number) => ramp(t, '#2c1720', '#4d1f1f', '#83301a', '#bd4c17', '#e2741d', '#f3a137', '#fbcf74');
const cream = (t: number) => ramp(t, '#3f3f55', '#75718a', '#b3a59f', '#e8d3aa', '#fdf1cf');

const HX = 1345, HY = 850, HR = 262;
const haunch = spline(Array.from({ length: 14 }, (_, i): Pt => { const a = (i / 14) * Math.PI * 2; return [HX + Math.cos(a) * HR * (1 + 0.04 * Math.sin(a * 2)), HY + Math.sin(a) * HR * 0.93]; }));
const bodyLight = (x: number, y: number) => {
  let t = 0.3 + 0.62 * dome(x, y, 1070, 800, 590, 430);
  t -= 0.42 * hollow(x, y, 800, 960, 130, 170); // the head's shadow
  t -= 0.34 * hollow(x, y, 1080, 1110, 480, 75); // where the tail rests
  t -= 0.3 * hollow(x, y, HX - 262, HY + 40, 62, 190); // fold in front of the haunch
  return t + (noise(x / 95, y / 60) - 0.5) * 0.2;
};
const haunchLight = (x: number, y: number) => 0.25 + 0.66 * dome(x, y, HX, HY, HR * 1.06, HR) - 0.36 * hollow(x, y, HX, 1105, 300, 62) + (noise(x / 80 + 5, y / 55) - 0.5) * 0.18;
const wrap = (cx: number, cy: number, rx: number, ry: number) => (x: number, y: number): Pt => unit(-(y - cy) / (ry * ry), (x - cx) / (rx * rx));
const back = wrap(1050, 1300, 640, 900), round = wrap(HX - 30, HY + 350, 300, 560);

function pelt(shape: Pt[], light: (x: number, y: number) => number, flow: (x: number, y: number) => Pt, n: number, tint: (t: number, x: number, y: number) => string = fur, size = 1) {
  fill(shape, tint(0.42, shape[0][0], shape[0][1]));
  const shade = (j: number) => (x: number, y: number) => tint(light(x, y) + vary(j), x, y);
  coat({ shape, flow, color: shade(0.05), n: Math.round(n * 0.3), len: 120 * size, width: 46 * size, tip: size < 1 ? 'leaf' : 'filbert', load: 0.95, dry: 0.2 });
  coat({ shape, flow, color: shade(0.08), n, len: 84 * size, width: 21 * size, tip: size < 1 ? 'leaf' : 'bristle', load: 0.9, dry: 0.4 });
  coat({ shape, flow, color: shade(0.13), n: Math.round(n * 1.5), len: 52 * size, width: 8.5 * mixn(1, size, 0.5), tip: 'leaf', load: 0.95, dry: 0.2 });
}
pelt(body, bodyLight, back, 1500);
pelt(haunch, haunchLight, round, 620);

/* Fields: rows of stubble on the flank, with hedges between them. */
pass = 3;
const hedge = (pts: Pt[], size: number) => {
  const p = spline(pts, false, 14);
  p.forEach(([x, y], i) => {
    if (rnd() < 0.12) return;
    const r = size * (0.7 + rnd() * 0.6);
    add(line([[x - r * 0.4, y + 2], [x + r * 0.4, y + 1]]), '#2a1b1c', r * 1.1, { tip: 'round', load: 0.9, dry: 0.3, variation: 0.2 });
    add(line([[x - r * 0.45, y - r * 0.35], [x + r * 0.1, y - r * 0.45]]), i % 3 ? '#5f5a22' : '#96822d', r * 0.8, { tip: 'round', load: 0.9, dry: 0.4, variation: 0.5 });
  });
};
const field = (corner: Pt[], rows: number, a: string, b: string) => {
  const [p, q, r, s] = corner, bow = 14;
  for (let k = 0; k <= rows; k++) {
    const t = k / rows, l: Pt = [mixn(p[0], s[0], t), mixn(p[1], s[1], t)], m: Pt = [mixn(q[0], r[0], t), mixn(q[1], r[1], t)];
    const mid: Pt = [(l[0] + m[0]) / 2, (l[1] + m[1]) / 2 - bow];
    add(line([l, mid, m]), k % 2 ? a : b, 6 + t * 3, { tip: 'bristle', load: 0.75, dry: 0.55, variation: 0.4 });
  }
};
field([[905, 470], [1075, 452], [1062, 560], [872, 585]], 13, '#fbd685', '#a8431a');
field([[1100, 452], [1290, 478], [1300, 575], [1090, 560]], 13, '#d9a23c', '#7a2c1c');
field([[850, 615], [1055, 588], [1040, 720], [818, 740]], 14, '#ef9a35', '#8e3519');
hedge([[888, 455], [858, 590], [806, 748]], 13);
hedge([[1088, 440], [1076, 570], [1050, 735]], 13);
hedge([[850, 602], [960, 580], [1080, 574], [1200, 584], [1312, 590]], 12);

/* Tail */
pass = 2;
const tailFlow = (x: number, y: number): Pt => { const { i, s } = along(x, y), a = spine[Math.max(0, i - 1)], b = spine[Math.min(last, i + 1)], [u, v] = unit(b[0] - a[0], b[1] - a[1]), n = normal(i); return unit(u + n[0] * s * 0.28, v + n[1] * s * 0.28); };
const tailLight = (x: number, y: number) => { const { s, t } = along(x, y); return 0.5 + 0.4 * s - 0.12 * s * s - ease(0.25, 0, t) * 0.25 + (noise(x / 80 + 2, y / 40) - 0.5) * 0.2; };
const tailTint = (t: number, x: number, y: number) => { const a = along(x, y).t + (noise(x / 26, y / 14) - 0.5) * 0.12; return blend(fur(t), cream(t + 0.12), ease(0.7, 0.75, a)); };
// A dark bed under the tail so it sits in the grass.
coat({ shape: tail.map(([x, y]): Pt => [x + 6, y + 34]), flow: () => unit(1, vary(0.1)), color: () => ramp(rnd(), '#101f20', '#1b3029'), n: 420, len: 110, width: 34, tip: 'bristle', dry: 0.5 });
pelt(tail, tailLight, tailFlow, 1050, tailTint);

const rump = spline([[1470, 640], [1560, 600], [1622, 690], [1632, 800], [1600, 880], [1530, 860]]);
coat({ shape: rump, flow: back, color: (x, y) => fur(bodyLight(x, y) + 0.04 + vary(0.08)), n: 200, len: 80, width: 24, tip: 'bristle', load: 0.95, dry: 0.25 });
coat({ shape: rump, flow: back, color: (x, y) => fur(bodyLight(x, y) + 0.04 + vary(0.12)), n: 330, len: 56, width: 9, tip: 'leaf', load: 0.95, dry: 0.2 });

/* Head */
const muzzle: Pt = [322, 950];
const headFlow = (x: number, y: number): Pt => unit(x - muzzle[0] + 30, (y - muzzle[1]) * 0.85 - 18);
const headLight = (x: number, y: number) => 0.34 + 0.58 * dome(x, y, 610, 905, 250, 205) + 0.12 * hollow(x, y, 430, 870, 90, 50) - 0.2 * hollow(x, y, 700, 1050, 190, 46) + (noise(x / 60 + 8, y / 40) - 0.5) * 0.14;
const earFlow = (bx: number, by: number, tx: number, ty: number) => (): Pt => unit(tx - bx + vary(30), ty - by);
const earTint = (y0: number, y1: number) => (t: number, x: number, y: number) => blend(fur(t), ramp(t, '#120d14', '#33222a', '#6b4a45'), ease(y1, y0, y + (noise(x / 12, y / 12) - 0.5) * 50));
// Hairs that close each ear to a point.
const tip = (a: Pt[], b: Pt[], w: number) => {
  for (let i = 0; i < 9; i++) { const t = i / 8, from: Pt = [mixn(a[0][0], b[0][0], t), a[0][1] + vary(12)], to: Pt = [mixn(a[1][0], b[1][0], t), a[1][1] + rnd() * 6]; add(line([from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], to]), ramp(rnd(), '#150f16', '#2f2028', '#4b3034'), w * 0.6, { tip: 'leaf', load: 1, dry: 0.1, variation: 0.2 }); }
};
pelt(farEar, () => 0.4 + vary(0.06), earFlow(570, 760, 574, 572), 260, earTint(605, 675), 0.45);
tip([[524, 690], [574, 562]], [[622, 690], [576, 562]], 32);
// Cheek and jaw are pale. The edge between the colors is broken by the fur.
const pale = (x: number, y: number) => {
  const edge = x < 470 ? mixn(944, 940, (x - 320) / 150) : x < 600 ? mixn(940, 962, (x - 470) / 130) : mixn(962, 900, (x - 600) / 170);
  return ease(-9, 9, y - edge + (noise(x / 16, y / 9) - 0.5) * 34);
};
const headTint = (t: number, x: number, y: number) => blend(fur(t + 0.04), cream(t + 0.2), pale(x, y));
// Shadow the head throws on the shoulder.
coat({ shape: head.map(([x, y]): Pt => [x + 34, y + 22]), flow: back, color: () => ramp(rnd(), '#2c1720', '#5a221d'), n: 260, len: 70, width: 26, tip: 'bristle', dry: 0.5, load: 0.7 });
coat({ shape: head.map(([x, y]): Pt => [x - 4, y + 44]), flow: tailFlow, color: (x, y) => blend(ramp(rnd(), '#35202c', '#6a2c20'), ramp(rnd(), '#454460', '#69668a'), ease(0.7, 0.75, along(x, y).t)), n: 420, len: 60, width: 20, tip: 'bristle', dry: 0.45, load: 0.8, where: (x, y) => (y > 960 ? 1 : 0) });
pelt(head, headLight, headFlow, 620, headTint);
pelt(nearEar, (x) => 0.78 - (x - 610) / 330 + vary(0.05), earFlow(690, 800, 704, 512), 440, earTint(560, 640), 0.45);
tip([[636, 636], [702, 500]], [[756, 636], [706, 500]], 40);
const inner = spline([[634, 772], [648, 690], [698, 590], [722, 690], [722, 784]], true, 8);
coat({ shape: inner, flow: earFlow(682, 780, 700, 575), color: () => ramp(rnd(), '#4a2526', '#7b3f30', '#b98262'), n: 150, len: 60, width: 9, tip: 'bristle' });

for (const [cx, cy, rx, ry] of [[574, 775, 84, 34], [690, 806, 112, 44]]) {
  const root = Array.from({ length: 16 }, (_, i): Pt => [cx + Math.cos(i * 0.3927) * rx, cy + Math.sin(i * 0.3927) * ry]);
  coat({ shape: root, flow: (x, y) => unit(x - muzzle[0], (y - muzzle[1]) * 1.15), color: (x, y) => fur(headLight(x, y + 30) + 0.06 + vary(0.1)), n: 130, len: 62, width: 11, tip: 'leaf', dry: 0.2, load: 0.95 });
}

pass = 3;
// Closed eye: one heavy lid line, a crease above and a pale brow.
add(line([[404, 892], [426, 874], [456, 886], [490, 900], [526, 896], [552, 880], [574, 852]]), '#1b1016', 17, { tip: 'leaf', load: 1, dry: 0, variation: 0.05 });
add(line([[430, 878], [474, 897], [520, 898], [556, 876]]), '#1b1016', 8, { tip: 'round', load: 1, dry: 0, variation: 0 });
add(line([[464, 852], [506, 850], [548, 836]]), '#6d2a1b', 7, { tip: 'leaf', load: 0.8, dry: 0.4, variation: 0.2 });
add(line([[470, 838], [506, 832], [540, 820]]), '#fbd17c', 8, { tip: 'leaf', load: 0.8, dry: 0.4, variation: 0.2 });
// Nose and the line of the mouth.
fill(spline([[306, 942], [322, 924], [348, 926], [354, 944], [336, 964], [314, 962]], true, 8), '#17121a');
add(line([[318, 936], [330, 931], [342, 933]]), '#8893a4', 5, { tip: 'round', load: 0.8, dry: 0.3, variation: 0.2 });
add(line([[334, 964], [372, 982], [430, 986], [482, 972]]), '#3b2630', 6, { tip: 'leaf', load: 1, dry: 0.1, variation: 0.1 });
for (const [x, y] of [[384, 956], [402, 962], [396, 946], [420, 955]]) add(line([[x, y], [x + 1.5, y + 1]]), '#3b2630', 5, { tip: 'round', load: 1, dry: 0, variation: 0 });

/* ---------- Life on the hill ---------- */
function tree(x: number, y: number, s: number, tone = 0) {
  add(line([[x, y + 2], [x + vary(1), y - s * 0.7]]), '#1f1619', s * 0.13, { tip: 'flat', load: 1, dry: 0.1, variation: 0.1 });
  for (let i = 0; i < 9; i++) {
    const a = rnd() * 6.28, r = s * 0.3 * Math.sqrt(rnd()), u = x + Math.cos(a) * r, v = y - s * 0.86 + Math.sin(a) * r * 1.1;
    const lit = cap(0.5 - (u - x) / s - (v - y + s * 0.86) / s + vary(0.15) + tone);
    add(line([[u - s * 0.1, v], [u + s * 0.1, v - s * 0.04]]), ramp(lit, '#16241f', '#34472a', '#8a7d2e', '#dcae49'), s * 0.32, { tip: 'round', load: 0.9, dry: 0.35, variation: 0.35 });
  }
}
// A windbreak runs along the backbone.
const crest = (x: number) => { let y = Infinity; for (const [u, v] of body) if (Math.abs(u - x) < 26 && v < y) y = v; return y; };
for (let x = 1150; x < 1560; x += 21 + rnd() * 15) tree(x, crest(x) + 9, 30 + rnd() * 26 - (x - 1150) * 0.025);
for (const [x, s] of [[742, 34], [768, 44], [800, 36]]) tree(x, crest(x) + 10, s, 0.12);

function house(x: number, y: number, s: number) {
  const p = (u: number, v: number): Pt => [x + u * s, y + v * s];
  fill([p(-1, 0), p(-1, -0.85), p(0.1, -0.85), p(0.1, 0.03)], '#f1dcae');
  fill([p(0.1, 0.03), p(0.1, -0.85), p(0.52, -1.45), p(0.95, -0.85), p(0.95, 0)], '#8d8791');
  fill([p(-1.14, -0.8), p(-0.62, -1.5), p(0.54, -1.52), p(0.06, -0.78)], '#8a2f22');
  fill([p(0.5, -1.55), p(1.08, -0.78), p(0.98, -0.74), p(0.5, -1.4)], '#4a1b1d');
  fill([p(-0.46, -1.4), p(-0.46, -1.86), p(-0.24, -1.86), p(-0.24, -1.4)], '#5b3a35');
  fill([p(-0.78, -0.3), p(-0.78, -0.62), p(-0.52, -0.62), p(-0.52, -0.3)], '#3a3644');
  fill([p(0.38, -0.32), p(0.38, -0.7), p(0.68, -0.7), p(0.68, -0.32)], '#ffd866');
  fill([p(-0.32, 0.01), p(-0.32, -0.56), p(-0.08, -0.56), p(-0.08, 0.01)], '#4d2a24');
  add(line([p(0.52, -0.5), p(0.54, -0.5)]), '#ffc14a', s * 1.9, { tip: 'glow', load: 0.45, dry: 0.3, variation: 0 });
}
const homeX = 985, homeY = crest(985) + 12;
// Smoke leans with the last of the wind.
for (let i = 0; i < 40; i++) {
  const t = i / 40, x = homeX - 15 + t * 250 + vary(8 + t * 22), y = homeY - 84 - 150 * t ** 0.75 + vary(6 + t * 16);
  add(line([[x - 10 - 24 * t, y + 8], [x + 12 + 30 * t, y - 6]]), ramp(t + vary(0.2), '#f2e2bb', '#b9b7a6', '#77898f'), 11 + t * 34, { tip: 'mist', load: 0.32 * (1 - t * 0.7), dry: 0.3, variation: 0.3 });
}
house(homeX, homeY, 42);
tree(homeX - 74, homeY + 2, 58, 0.1);
tree(homeX + 66, homeY + 2, 40);

// A path from the tail to the front door.
const path = spline([[1195, 1100], [1150, 1010], [1098, 930], [1120, 850], [1082, 770], [1064, 660], [1080, 560], [1040, 470], [980, homeY + 6]], false, 12);
path.forEach(([x, y], i) => {
  if (!i) return;
  const [u, v] = path[i - 1], w = mixn(5, 15, cap((y - 390) / 700));
  add(line([[u, v], [x, y]]), blend('#f6d79a', '#b9785a', cap((y - 700) / 380) + vary(0.12)), w, { tip: 'filbert', load: 0.9, dry: 0.3, variation: 0.25 });
});

// Washing hung between the ears.
const wire = (t: number): Pt => [mixn(578, 698, t), mixn(588, 532, t) + 44 * 4 * t * (1 - t) * 0.6];
add(line([0, 0.25, 0.5, 0.75, 1].map(wire)), '#1d1a20', 2.4, { tip: 'flat', load: 1, dry: 0, variation: 0 });
[['#fdf3d6', 13, 24], ['#c8402c', 11, 17], ['#fdf3d6', 16, 21], ['#4f8190', 11, 19], ['#f0c04e', 10, 15]].forEach(([c, w, h], i) => {
  const [x, y] = wire(0.15 + i * 0.165), a = w as number, b = h as number;
  fill([[x - a / 2, y], [x + a / 2, y - 2], [x + a / 2 + 4, y + b - 3], [x - a / 2 + 4, y + b]], c as string);
});

/* The flock */
function sheep(x: number, y: number, s: number, way: number) {
  add(line([[x - s * 0.5, y + s * 0.42], [x + s * 0.6, y + s * 0.44]]), '#1b2f2a', s * 0.5, { tip: 'round', load: 0.8, dry: 0.4, variation: 0.1 });
  for (const u of [-0.32, -0.12, 0.18, 0.36]) add(line([[x + u * s, y + s * 0.1], [x + u * s, y + s * 0.46]]), '#241b22', s * 0.12, { tip: 'flat', load: 1, dry: 0, variation: 0 });
  add(line([[x - s * 0.3, y], [x + s * 0.3, y]]), '#a79c9c', s * 0.78, { tip: 'round', load: 1, dry: 0.1, variation: 0.15 });
  for (const [u, v, w] of [[-0.42, 0, 0.5], [0.34, -0.02, 0.5], [-0.2, -0.22, 0.5], [0.12, -0.24, 0.52], [-0.05, 0.02, 0.5]]) add(line([[x + (u - 0.06) * s, y + v * s], [x + (u + 0.06) * s, y + (v - 0.03) * s]]), blend('#fdf0cd', '#d9cbb6', cap(v * 2 + 0.3 + vary(0.3))), s * w, { tip: 'round', load: 1, dry: 0.1, variation: 0.1 });
  add(line([[x + way * s * 0.55, y - s * 0.16], [x + way * s * 0.72, y - s * 0.04]]), '#2b2028', s * 0.32, { tip: 'round', load: 1, dry: 0, variation: 0.1 });
}
const flock: [number, number, number, number][] = [];
const drove = spline([[205, 1000], [150, 915], [104, 838], [96, 786], [170, 752], [290, 742], [370, 722], [402, 704]], false, 20);
for (let k = 0; k < 9000 && flock.length < 105; k++) {
  const t = rnd() ** 1.25, [a, b] = drove[Math.floor(t * (drove.length - 1))];
  const wide = t < 0.35 ? mixn(74, 46, t / 0.35) : mixn(46, 9, (t - 0.35) / 0.65);
  const x = a + (rnd() + rnd() - 1) * wide * 1.35, y = b + (rnd() + rnd() - 1) * wide * 0.8, s = mixn(9, 33, cap((y - 700) / 270));
  if (x < 12 || flock.some(([u, v, w]) => Math.hypot(u - x, (v - y) * 1.5) < (s + w) * (0.5 + t * 0.2))) continue;
  flock.push([x, y, s, rnd() < 0.85 ? (y > 790 ? -1 : 1) : (y > 790 ? 1 : -1)]);
}
flock.sort((a, b) => a[1] - b[1]).forEach((s) => sheep(...s));

// The shepherd, one finger up. The dog has understood.
function shepherd(x: number, y: number, s: number) {
  const p = (u: number, v: number): Pt => [x + u * s, y + v * s];
  add(line([p(-0.5, 0.04), p(1.5, 0.12)]), '#152722', s * 0.18, { tip: 'round', load: 0.8, dry: 0.4 });
  fill([p(-0.16, 0), p(-0.12, -0.5), p(0.14, -0.5), p(0.18, 0), p(0.05, 0), p(0.01, -0.3), p(-0.04, 0)], '#22202b');
  fill([p(-0.26, -0.32), p(-0.17, -0.98), p(0.15, -0.98), p(0.27, -0.32)], '#2f5a6b');
  fill([p(-0.26, -0.32), p(-0.17, -0.98), p(-0.06, -0.98), p(-0.1, -0.32)], '#6fa0a3');
  fill(spline([p(-0.11, -1.02), p(-0.1, -1.24), p(0.04, -1.3), p(0.14, -1.16), p(0.08, -1.0)], true, 6), '#d99a6c');
  fill([p(-0.3, -1.2), p(-0.1, -1.26), p(-0.06, -1.42), p(0.12, -1.42), p(0.16, -1.25), p(0.3, -1.18)], '#7b4a24');
  add(line([p(0.13, -0.9), p(0.34, -0.8), p(0.2, -1.02)]), '#24475a', s * 0.11, { tip: 'round', load: 1, dry: 0, variation: 0 });
  add(line([p(0.2, -1.02), p(0.12, -1.14)]), '#d99a6c', s * 0.07, { tip: 'round', load: 1, dry: 0, variation: 0 });
  add(line([p(-0.36, 0.04), p(-0.36, -1.3), p(-0.46, -1.44), p(-0.58, -1.3)]), '#4b2d1e', s * 0.06, { tip: 'flat', load: 1, dry: 0, variation: 0 });
}
shepherd(142, 1282, 88);
{
  const [x, y] = [262, 1272];
  fill(spline([[x - 24, y - 4], [x - 20, y - 26], [x - 4, y - 32], [x + 16, y - 20], [x + 24, y], [x, y + 2]], true, 6), '#1d1a22');
  fill(spline([[x - 30, y - 38], [x - 16, y - 48], [x - 4, y - 38], [x - 10, y - 26], [x - 24, y - 28]], true, 6), '#1d1a22');
  fill([[x - 16, y - 44], [x - 11, y - 58], [x - 4, y - 42]], '#1d1a22');
  fill([[x - 14, y - 24], [x - 6, y - 24], [x - 8, y - 6], [x - 14, y - 8]], '#f3e6c6');
}

/* ---------- Grass in front, bending in the fox's breath ---------- */
for (let i = 0; i < 2300; i++) {
  const near = rnd(), x = rnd() * W;
  const under = along(x, 1200), low = spine[under.i][1] + girth(under.t);
  const y = near < 0.35 && x > 420 && x < 1640 ? low + 10 + rnd() * 26 : 1290 + rnd() ** 0.8 * 230;
  const z = cap((y - 1180) / 320), h = 24 + 74 * z * (0.5 + rnd()), lean = 0.25 + vary(0.35);
  const s = sunlit(x, y) * 0.9 + 0.1 + vary(0.2);
  add(line([[x, y], [x + h * lean * 0.3, y - h * 0.6], [x + h * lean, y - h]]), ramp(s, '#122823', '#28482f', '#5f7430', '#b3a540', '#ecd070'), 4 + 8 * z, { tip: 'leaf', load: 0.95, dry: 0.15, variation: 0.35 });
}
// Seed heads and poppies.
const clumps: Pt[] = [[1040, 1395], [1330, 1360], [1690, 1405], [1880, 1340]];
for (let i = 0; i < 64; i++) {
  const [a, b] = clumps[i % 4], x = a + (rnd() + rnd() - 1) * 190, y = b + (rnd() + rnd() - 1) * 75, r = 7 + (y - 1270) / 13, turn = vary(0.35);
  const p = (u: number, v: number): Pt => [x + (u * Math.cos(turn) - v * Math.sin(turn)) * r, y + (u * Math.sin(turn) + v * Math.cos(turn)) * r];
  add(line([p(0, 0.3), [x + 4, y + r * 3], [x + vary(8), y + r * 5]]), '#3f5a2c', r * 0.22, { tip: 'leaf', load: 1, dry: 0 });
  fill(spline([p(-1, -0.45), p(-0.5, -0.78), p(0, -0.55), p(0.55, -0.8), p(1, -0.4), p(0.75, 0.35), p(0, 0.6), p(-0.75, 0.35)], true, 6), '#8e1f1b');
  fill(spline([p(-1, -0.42), p(-0.45, -0.3), p(0.1, -0.42), p(0.95, -0.35), p(0.7, 0.35), p(0, 0.58), p(-0.72, 0.35)], true, 6), '#d8391f');
  add(line([p(-0.7, -0.05), p(-0.3, 0.2), p(0.05, 0.3)]), '#ff8446', r * 0.4, { tip: 'filbert', load: 0.9, dry: 0.3, variation: 0.3 });
}
// Warm breath in cold air.
for (let i = 0; i < 26; i++) {
  const t = i / 26, x = 292 - t * 150, y = 962 + 24 * Math.sin(t * 5) + t * 40;
  add(line([[x + 10, y], [x - 20 - 20 * t, y + vary(10)]]), '#f7e7bf', 16 + 50 * t, { tip: 'mist', load: 0.16 * (1 - t), dry: 0.3, variation: 0.3 });
}
// Low sun catches everything from the left.
add('M-60 610L-59 610', '#ffdc7a', 900, { tip: 'glow', load: 0.26, dry: 0, variation: 0 });
// Swifts after the rain.
for (const [x, y, s] of [[1330, 190, 15], [1385, 226, 11], [1290, 246, 10], [1448, 172, 9], [1420, 262, 8]]) {
  add(line([[x - s, y - s * 0.5], [x - s * 0.3, y - s * 0.4], [x, y]]), '#131b24', s * 0.32, { tip: 'leaf', load: 1, dry: 0 });
  add(line([[x + s, y - s * 0.7], [x + s * 0.3, y - s * 0.45], [x, y]]), '#131b24', s * 0.32, { tip: 'leaf', load: 1, dry: 0 });
}

export const study = { title: 'Let Sleeping Hills Lie', width: W, height: H, paper: '#4b626b', strokes };
