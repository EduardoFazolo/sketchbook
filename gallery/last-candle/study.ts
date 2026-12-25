// The Last Candle, drawn flat. Nine wax kings swore to burn until morning. One is still lit.
// The town that lives along his arm scrapes up what he loses and hauls it back to him.
// Every contour, plane and fold is a 2D path placed by hand. Brushes only follow those paths.
type Pt = [number, number];
type Brush = { tip: string; load?: number; dry?: number; mix?: number; variation?: number; clip?: string };
type Stroke = { d: string; color: string; width: number; keep: boolean; pass: number; brush?: Brush };
const W = 1800, H = 1200, strokes: Stroke[] = [];
let pass = 1;

/* ---------- Drawing tools ---------- */
let seed = 4171;
const r = () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), seed | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const vary = (a: number) => (r() * 2 - 1) * a, pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
const cap = (t: number, lo = 0, hi = 1) => (t < lo ? lo : t > hi ? hi : t), mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (a: number, b: number, x: number) => { const t = cap((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const f1 = (n: number) => n.toFixed(1), at = (p: Pt) => f1(p[0]) + ' ' + f1(p[1]);
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c: number[]) => '#' + c.map((v) => Math.round(cap(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const blend = (a: string, b: string, t: number) => { const p = rgb(a), q = rgb(b), k = cap(t); return hex(p.map((v, i) => mix(v, q[i], k))); };
const ramp = (t: number, ...c: string[]) => { const p = cap(t) * (c.length - 1), i = Math.min(c.length - 2, Math.floor(p)); return blend(c[i], c[i + 1], p - i); };
const jitter = (c: string, a = 7) => { const l = vary(a), h = vary(a * 0.6); return hex(rgb(c).map((v, i) => v + l + [h, 0, -h][i])); };
const add = (d: string, color: string, width: number, brush?: Brush) => strokes.push({ d, color, width, keep: true, pass, brush });
// A smooth curve through hand-placed points. Mark a point with 1 to keep it as a corner.
type Mark = [number, number, number?];
const curve = (p: Mark[], closed = false, n = 7): Pt[] => {
  const out: Pt[] = [], L = p.length, get = (i: number) => p[closed ? (i + L) % L : cap(i, 0, L - 1)];
  for (let i = 0; i < (closed ? L : L - 1); i++) {
    const b = get(i), c = get(i + 1), a = b[2] ? b : get(i - 1), d = c[2] ? c : get(i + 2);
    for (let k = 0; k < n; k++) { const t = k / n, u = t * t, v = u * t; out.push([0, 1].map((j) => 0.5 * (2 * b[j]! + (c[j]! - a[j]!) * t + (2 * a[j]! - 5 * b[j]! + 4 * c[j]! - d[j]!) * u + (3 * b[j]! - a[j]! - 3 * c[j]! + d[j]!) * v)) as Pt); }
  }
  if (!closed) out.push([p[L - 1][0], p[L - 1][1]]);
  return out;
};
const flat = (p: Pt[], color: string) => { add('M' + p.map(at).join('L') + 'Z', color, 0); return p; };
const shape = (p: Mark[], color: string) => flat(curve(p, true), color);
const inside = (p: Pt[], x: number, y: number) => { let hit = false; for (let i = 0, k = p.length - 1; i < p.length; k = i++) if (p[i][1] > y !== p[k][1] > y && x < ((p[k][0] - p[i][0]) * (y - p[i][1])) / (p[k][1] - p[i][1]) + p[i][0]) hit = !hit; return hit; };
const box = (p: Pt[]) => [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))];
const line = (p: Pt[]) => { let d = 'M' + at(p[0]); if (p.length === 2) return d + 'L' + at(p[1]); for (let i = 1; i < p.length - 1; i++) d += 'Q' + at(p[i]) + ' ' + at(i === p.length - 2 ? p[i + 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]); return d; };
// A band along a curve whose width is drawn too: widths are given along its length.
const band = (p: Mark[], widths: number[], shift = 0, n = 7): Pt[] => {
  const c = curve(p, false, n), a: Pt[] = [], b: Pt[] = [];
  c.forEach((q, i) => {
    const u = c[Math.max(0, i - 1)], v = c[Math.min(c.length - 1, i + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, nx = -(v[1] - u[1]) / l, ny = (v[0] - u[0]) / l;
    const t = (i / (c.length - 1)) * (widths.length - 1), k = Math.min(widths.length - 2, Math.floor(t)), e = t - k, w = mix(widths[k], widths[k + 1], e * e * (3 - 2 * e)) / 2;
    a.push([q[0] + nx * w * (1 + shift), q[1] + ny * w * (1 + shift)]); b.push([q[0] - nx * w * (1 - shift), q[1] - ny * w * (1 - shift)]);
  });
  return a.concat(b.reverse());
};
const ribbon = (p: Mark[], widths: number[], color: string, shift = 0) => flat(band(p, widths, shift), color);
// Ink line: thin at the ends, heavier where the hand pressed.
const ink = (p: Mark[], w: number, color = '#0d101c', press = 0.5) => ribbon(p, [w * 0.12, w * mix(0.6, 1, press), w, w * 0.65, w * 0.08], color);
const dab = (p: Pt[], color: string, w: number, tip = 'bristle', dry = 0.35, load = 0.95, variation = 0.12) => add(line(p), color, w, { tip, dry, load, variation });
const glow = (x: number, y: number, color: string, w: number, load: number, dry = 0) => add(`M${f1(x)} ${f1(y)}l1 0`, color, w, { tip: 'glow', load, dry, variation: 0 });
const mist = (p: Pt[], color: string, w: number, load: number) => add(line(p), color, w, { tip: 'mist', load, dry: 0, variation: 0.1 });
// Directions for the brush, taken from guide curves drawn over the form.
type Flow = (x: number, y: number) => number;
const along = (guides: Mark[][]): Flow => {
  const s: number[][] = []; for (const g of guides) { const c = curve(g, false, 5); for (let i = 1; i < c.length; i++) { const a = Math.atan2(c[i][1] - c[i - 1][1], c[i][0] - c[i - 1][0]); s.push([c[i][0], c[i][1], Math.cos(a), Math.sin(a)]); } }
  return (x, y) => { let u = 0, v = 0; for (const [a, b, c, d] of s) { const w = 1 / ((a - x) ** 2 + (b - y) ** 2 + 60) ** 1.5; u += c * w; v += d * w; } return Math.atan2(v, u); };
};
// Lay strokes inside a shape, along its flow. They stop at the edge the way a careful hand does.
type Lay = { n: number; w: [number, number]; len: [number, number]; dir: Flow; color: (x: number, y: number) => string | undefined; tip?: string; dry?: number; load?: number; spill?: number; jit?: number };
const brushIn = (p: Pt[], o: Lay) => {
  const [x0, y0, x1, y1] = box(p);
  for (let i = 0; i < o.n; i++) {
    let x = mix(x0, x1, r()), y = mix(y0, y1, r()), tries = 0;
    while (!inside(p, x, y) && tries++ < 12) { x = mix(x0, x1, r()); y = mix(y0, y1, r()); }
    if (tries > 12 || x < -40 || y < -40 || x > W + 40 || y > H + 40) continue;
    const c = o.color(x, y); if (!c) continue;
    const w = mix(o.w[0], o.w[1], r() ** 1.5), l = mix(o.len[0], o.len[1], r()), n = Math.max(2, Math.ceil(l / 12)), q: Pt[] = [[x, y]], m = (w / 2) * (1 - (o.spill ?? 0));
    let a = o.dir(x, y) + vary(0.06);
    for (let k = 0; k < n; k++) { const u = x + (Math.cos(a) * l) / n, v = y + (Math.sin(a) * l) / n, nx = -Math.sin(a) * m, ny = Math.cos(a) * m, ex = Math.cos(a) * m * 1.2, ey = Math.sin(a) * m * 1.2; if (!inside(p, u + nx + ex, v + ny + ey) || !inside(p, u - nx + ex, v - ny + ey)) break; x = u; y = v; q.push([x, y]); a = o.dir(x, y); }
    if (q.length < 2) continue;
    dab(q, jitter(c, o.jit ?? 5), w, o.tip ?? 'bristle', o.dry ?? 0.4, o.load ?? 0.9);
  }
};
// Smooth random wander, for hand tremor and cloud banding.
const h1 = (i: number, j: number) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const wander = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(h1(i, j), h1(i + 1, j), u), mix(h1(i, j + 1), h1(i + 1, j + 1), u), v); };

/* ---------- Palette and the one light ---------- */
const INK = '#0c0f1b', FLAME: Pt = [1030, 170];
const near = (x: number, y: number, reach: number) => Math.exp(-Math.hypot(x - FLAME[0], y - FLAME[1]) / reach);
// Lit wax cools as it gets further from the flame. Shaded wax goes from umber to slate.
const litWax = (x: number, y: number) => { const d = Math.hypot(x - FLAME[0], y - FLAME[1]); return ramp(d / 1150, '#fff3c6', '#ffdb8e', '#f3b361', '#d58843', '#a96539', '#7c5342', '#5b4d50'); };
const halfWax = (x: number, y: number) => { const d = Math.hypot(x - FLAME[0], y - FLAME[1]); return ramp(d / 1000, '#e08a3a', '#b8622f', '#8d4d34', '#66453f', '#4b444f', '#3d4557'); };
const darkWax = (x: number, y: number) => { const d = Math.hypot(x - FLAME[0], y - FLAME[1]); return ramp(d / 1000, '#7c3a28', '#55313a', '#3a2f40', '#2b3044', '#232c41', '#1d2639'); };

/* ---------- Storm ---------- */
const wind: Flow = (x, y) => -0.16 - 0.5 * Math.exp(-(((x - 640) / 270) ** 2)) * Math.exp(-((y / 520) ** 2)) + 0.62 * Math.exp(-(((x - 1330) / 330) ** 2)) * Math.exp(-((y / 520) ** 2)) + 0.4 * (wander(x / 300, y / 190) - 0.5);
const sky = (x: number, y: number) => {
  const a = -0.16 + 0.25 * (x / W - 0.4), v = y - x * Math.tan(a) * 0.9, b = 0.62 * wander(x / 520 + 4, v / 95) + 0.38 * wander(x / 210 + 9, v / 38);
  const low = ease(150, 860, y), t = cap(low * 0.62 + (b - 0.5) * 0.75 + 0.18);
  const c = ramp(t, '#0b101d', '#121a2b', '#1b2a3e', '#2a3f54', '#40596c', '#5d7886');
  const g = near(x, y, 135);
  return blend(blend(c, '#7a3c2a', cap(near(x, y, 260) * 1.15)), '#e99a45', cap(g * 1.25));
};
{
  flat([[0, 0], [W, 0], [W, H], [0, H]], '#182437');
  const page: Pt[] = [[-60, -60], [W + 60, -60], [W + 60, H], [-60, H]];
  brushIn(page, { n: 1500, w: [55, 95], len: [120, 260], dir: wind, color: sky, tip: 'filbert', dry: 0.1, load: 1, jit: 3 });
  brushIn(page, { n: 4200, w: [16, 40], len: [90, 260], dir: wind, color: sky, tip: 'bristle', dry: 0.35, jit: 6 });
  // Torn cloud edges
  brushIn(page, { n: 1700, w: [5, 13], len: [60, 220], dir: wind, color: (x, y) => (y < 900 ? blend(sky(x, y), r() < 0.5 ? '#8aa0aa' : '#070b15', 0.1 + 0.16 * r()) : undefined), dry: 0.6, jit: 4 });
}

/* ---------- The kings who went out ---------- */
const crownOf = (x: number, y: number, s: number, tilt: number, c: string, spikes: number[], snow: string) => {
  const q = (a: number, b: number): Pt => [x + (a * Math.cos(tilt) - b * Math.sin(tilt)) * s, y + (a * Math.sin(tilt) + b * Math.cos(tilt)) * s];
  spikes.forEach((h, i) => { const a = -0.28 + (0.56 * i) / (spikes.length - 1); flat([q(a - 0.03, 0), q(a + a * 0.24, -h), q(a + 0.03, 0)], c); });
  flat([q(-0.31, 0.06), q(-0.32, -0.05), q(-0.1, -0.075), q(0.12, -0.075), q(0.32, -0.05), q(0.31, 0.06), q(0.1, 0.035), q(-0.1, 0.035)], c); ink([q(-0.3, -0.055), q(0, -0.085), q(0.3, -0.055)], s * 0.022, snow, 0.8);
};
// One tone of wax, darker where it turns under, lost in the ground mist at his feet.
const dead = (outline: Mark[], c: string, fog: string, y0: number, y1: number, guides: Mark[][], n: number, w: number) => { const p = shape(outline, c); brushIn(p, { n, w: [w * 0.5, w * 1.3], len: [w * 3, w * 9], dir: along(guides), color: (x, y) => blend(blend(blend(c, INK, 0.34 * wander(x / (w * 2.2), y / (w * 14))), '#6f8794', 0.16 * r()), fog, ease(y0, y1, y) * 0.92), dry: 0.4 }); return p; };
{ // Far left, only shoulders left of him
  const c = '#40586a', fog = '#5f7986'; dead([[400, 960], [414, 820], [440, 716], [470, 664], [488, 640], [494, 612], [512, 622], [526, 604], [544, 624], [562, 618], [570, 648], [604, 684], [632, 760], [650, 860], [664, 960]], c, fog, 690, 900, [[[500, 640], [450, 780], [420, 950]], [[560, 640], [620, 780], [650, 950]]], 120, 11);
  ink([[448, 704], [470, 664], [488, 642]], 6, '#8fa5b0'); ink([[568, 648], [604, 684], [626, 742]], 6, '#8fa5b0');
}
{ // Right edge, slid sideways against nothing
  const c = '#33495a', fog = '#5b7482'; dead([[1560, 980], [1590, 850], [1626, 740], [1662, 668], [1704, 628], [1738, 610], [1734, 574], [1720, 536], [1728, 496], [1760, 470], [1806, 470], [1860, 500], [1880, 980]], c, fog, 720, 960, [[[1740, 620], [1660, 720], [1590, 940]], [[1790, 500], [1800, 700], [1800, 950]]], 150, 14);
  ribbon([[1734, 540], [1722, 590], [1728, 660], [1720, 720]], [16, 22, 12, 2], '#2a3d4d'); ribbon([[1760, 560], [1756, 640], [1762, 720]], [20, 16, 2], '#2a3d4d'); ink([[1724, 528], [1744, 520], [1766, 528]], 7, '#1c2a38');
  ink([[1632, 726], [1664, 664], [1704, 626], [1738, 608]], 8, '#90a6b1'); crownOf(1776, 484, 190, -0.42, '#263747', [0.24, 0.12, 0.34, 0.26], '#8fa5b0');
}
mist([[-40, 880], [400, 860], [900, 860], [1900, 880]], '#5b7583', 240, 0.42);
{ // Nearest, bowed toward the one still burning
  const c = '#22323f', fog = '#4c6574';
  dead([[-60, 1040], [-60, 560], [-10, 524], [60, 494], [128, 478], [178, 452], [206, 414], [250, 392], [304, 394], [340, 420], [352, 460], [350, 492], [368, 516], [354, 530], [350, 560], [334, 584], [372, 588], [416, 622], [446, 690], [462, 772], [500, 790], [546, 812], [574, 858], [588, 940], [600, 1040]], c, fog, 760, 1010, [[[130, 490], [60, 640], [20, 1000]], [[200, 480], [190, 700], [170, 1000]], [[330, 440], [330, 560], [300, 760], [290, 1000]], [[400, 610], [440, 760], [420, 1000]], [[480, 790], [540, 860], [560, 1000]]], 420, 18);
  // His chest is in the shadow of his head, his arm lies along his thigh
  shape([[196, 560], [250, 590], [330, 588], [352, 640], [340, 740], [300, 820], [240, 800], [206, 700]], '#172330'); for (const [p, w] of [[[[214, 520], [208, 610], [226, 720], [214, 830]], 26], [[[250, 540], [254, 640], [246, 760], [256, 860]], 30], [[[290, 560], [296, 660], [286, 760], [292, 830]], 26], [[[324, 570], [330, 650], [318, 730], [324, 790]], 20]] as [Mark[], number][]) { ribbon(p, [2, w * 1.1, w * 0.9, w * 0.5, 2], '#1b2835'); ribbon(p.map(([a, b]) => [a + w * 0.22, b] as Mark), [2, w * 0.3, w * 0.2, 1], '#3b5161'); }
  ribbon([[404, 640], [420, 730], [400, 810], [340, 846]], [2, 26, 26, 4], '#182430'); ribbon([[470, 800], [420, 822], [360, 858], [330, 900]], [4, 20, 24, 6], '#1a2733');
  // Face gone soft: a socket, the run of a nose
  shape([[288, 474, 1], [306, 462], [332, 462], [346, 474, 1], [330, 488], [306, 490]], '#17232f'); ink([[292, 478], [316, 484], [342, 476]], 4, '#0f1822'); ribbon([[322, 494], [314, 530], [300, 556]], [2, 12, 2], '#1a2733'); ink([[288, 462], [316, 448], [346, 460]], 7, '#40586a'); ink([[352, 470], [364, 510], [352, 526]], 5, '#40586a'); ribbon([[352, 516], [356, 566], [350, 610]], [10, 9, 2], '#22323f');
  for (const [p, w] of [[[[-20, 526], [60, 492], [128, 476], [174, 452]], 10], [[[366, 586], [414, 620], [444, 684]], 9], [[[470, 776], [504, 788], [546, 810], [572, 850]], 9]] as [Mark[], number][]) ink(p, w, '#8aa0ac', 0.8);
  crownOf(276, 402, 268, 0.3, '#18242f', [0.2, 0.32, 0.1, 0.36, 0.28, 0.14], '#8aa0ac');
}
mist([[-40, 990], [300, 960], [640, 990]], '#56707e', 170, 0.5);

/* PARTS */
/* ---------- The last king: robe ---------- */
pass = 2;
FLAME[0] = 1016; FLAME[1] = 150;
const drip = (x: number, y: number, l: number, w: number, lit: string, dark: string, line = true) => {
  const s = vary(4), side = (k: number, g: number): Mark[] => [[x + k * w * 1.05 * g, y - w * 0.9], [x + k * w * 0.62 * g, y + l * 0.1], [x + s * 0.5 + k * w * 0.42 * g, y + l * 0.42], [x + s + k * w * 0.36 * g, y + l * 0.76], [x + s + k * w * 0.58 * g, y + l * 0.9]];
  const form = (g: number, dx: number, c: string, top = 0) => shape([...side(-1, g).slice(top), [x + s, y + l * (g > 0.8 ? 1.02 : 0.97)], ...side(1, g).slice(top).reverse()].map(([a, b]) => [a + dx, b] as Mark), c);
  if (line) form(1.2, 1.4, INK, 1); form(1, 0, dark); form(0.52, -w * 0.13, lit); add(`M${f1(x + s - w * 0.2)} ${f1(y + l * 0.88)}l.4 ${f1(w * 0.25)}`, blend(lit, '#fff0c8', 0.45), w * 0.24, { tip: 'round', load: 1, dry: 0, variation: 0 });
};
// A band whose color changes along its length, laid in overlapping touches.
const fade = (p: Mark[], widths: number[], color: (t: number) => string, dx = 0) => {
  const c = curve(p, false, 14), n = c.length - 1, W2 = (t: number) => { const u = t * (widths.length - 1), k = Math.min(widths.length - 2, Math.floor(u)), e = u - k; return mix(widths[k], widths[k + 1], e * e * (3 - 2 * e)) / 2; };
  const edge = c.map((q, i) => { const u = c[Math.max(0, i - 1)], v = c[Math.min(n, i + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, w = W2(i / n); return [[q[0] + dx - ((v[1] - u[1]) / l) * w, q[1] + ((v[0] - u[0]) / l) * w], [q[0] + dx + ((v[1] - u[1]) / l) * w, q[1] - ((v[0] - u[0]) / l) * w]] as [Pt, Pt]; });
  for (let i = 0; i < n; i += 2) { const j = Math.min(n, i + 3), m = edge.slice(i, j + 1); flat([...m.map((e) => e[0]), ...m.map((e) => e[1]).reverse()], color(i / n)); }
};
const robe = shape([[1216, 418], [1290, 446], [1392, 474], [1490, 536], [1572, 634], [1628, 762], [1676, 900], [1730, 1040], [1790, 1160], [1840, 1270], [520, 1270], [560, 1120], [640, 980], [730, 880], [800, 760], [862, 650], [960, 560], [1100, 500]], '#28303f');
const fall: Mark[][] = [[[1250, 450], [1330, 600], [1380, 800], [1400, 1200]], [[1400, 480], [1500, 640], [1590, 860], [1700, 1200]], [[1160, 500], [1200, 700], [1210, 1000], [1200, 1200]], [[960, 580], [1000, 760], [1010, 960], [1000, 1200]], [[860, 660], [830, 820], [740, 960], [640, 1200]]];
const down = along(fall);
brushIn(robe, { n: 1500, w: [14, 34], len: [70, 220], dir: down, color: (x, y) => blend(darkWax(x, y), halfWax(x, y), 0.15 + 0.55 * wander(x / 46, y / 260)), dry: 0.3, jit: 5 });
// Drapery. Long shadows open and close as they fall, and some split round a ridge.
const valley = (p: Mark[], feather: Mark[], c = '#161b29') => { const q = shape(p, c); brushIn(q, { n: 26, w: [4, 11], len: [40, 120], dir: along([feather]), color: () => pick(['#0f1320', '#1d2334', '#271f2b']), dry: 0.45 }); const m = curve(feather); for (let i = 0; i < 9; i++) { const k = Math.floor(r() * (m.length - 8)), o = vary(30); dab(m.slice(k, k + 7).map(([x, y]) => [x + o, y] as Pt), pick(['#1b2030', '#30262f', '#3a2b30']), 3 + 5 * r(), 'bristle', 0.65, 0.7); } };
valley([[1262, 514], [1296, 560], [1340, 660], [1372, 770], [1376, 900], [1352, 900], [1338, 800], [1316, 700], [1284, 610]], [[1270, 530], [1330, 680], [1364, 890]]);
valley([[1380, 556], [1424, 612], [1476, 720], [1512, 860], [1470, 852], [1462, 780], [1430, 700], [1440, 790], [1424, 850], [1410, 740], [1396, 650]], [[1390, 570], [1450, 710], [1490, 850]]);
valley([[1512, 622], [1566, 706], [1616, 830], [1664, 990], [1700, 1100], [1636, 1000], [1590, 860], [1552, 740]], [[1520, 640], [1600, 820], [1680, 1060]]);
valley([[1176, 560], [1214, 640], [1236, 760], [1244, 900], [1190, 900], [1200, 780], [1190, 670]], [[1184, 580], [1220, 760], [1220, 890]]);
for (const [p, w] of [[[[1238, 500], [1296, 624], [1330, 780], [1338, 890]], 24], [[[1318, 520], [1382, 640], [1420, 790], [1430, 860]], 30], [[[1420, 560], [1486, 660], [1542, 800], [1572, 880]], 26], [[[1540, 640], [1600, 760], [1650, 900]], 16]] as [Mark[], number][]) { const c = curve(p); for (let i = 0; i < c.length - 5; i += 2) { const t = i / c.length, [x, y] = c[i], o = vary(w * 0.3); dab(c.slice(i, i + 6).map(([a, b]) => [a + o, b] as Pt), jitter(blend(litWax(x, y), halfWax(x, y), 0.35 + 0.65 * t), 9), w * (0.75 - 0.5 * t) * (0.6 + 0.5 * r()), 'bristle', 0.35 + 0.35 * t); } }
// The top of the shoulder takes the light full on
const shoulder = shape([[1212, 424], [1290, 447], [1392, 475], [1490, 538], [1570, 636], [1594, 700], [1552, 668], [1500, 612], [1452, 590], [1420, 560], [1370, 552], [1330, 524], [1282, 520], [1240, 492]], '#c27f42');
brushIn(shoulder, { n: 260, w: [7, 18], len: [30, 90], dir: along([[[1212, 440], [1390, 495], [1500, 570], [1590, 690]]]), color: (x, y) => blend(litWax(x, y), halfWax(x, y), ease(-10, 95, y - (424 + (x - 1212) * 0.28 + Math.max(0, x - 1430) * 0.75)) * 0.8), dry: 0.3, jit: 9 });
ink([[1216, 420], [1290, 446], [1392, 474], [1490, 536], [1572, 634]], 4, '#5a2a1c', 0.4); ink([[1572, 634], [1628, 762], [1676, 900], [1730, 1040], [1790, 1160]], 7);
ink([[1580, 636], [1636, 762], [1684, 900], [1738, 1040]], 3.4, '#7e98a6', 0.8);

/* ---------- The raised arm ---------- */
// Sleeve, slipped to the elbow
const sleeve = shape([[566, 600], [600, 574], [660, 590], [716, 628], [772, 690], [840, 720], [900, 700], [930, 780], [880, 860], [780, 900], [690, 930], [600, 960], [540, 930], [508, 850], [516, 760], [540, 670]], '#2b3142');
brushIn(sleeve, { n: 420, w: [9, 24], len: [40, 130], dir: along([[[580, 600], [530, 760], [540, 940]], [[650, 600], [620, 760], [640, 930]], [[760, 700], [760, 800], [740, 920]], [[880, 720], [890, 790], [850, 870]]]), color: (x, y) => blend(darkWax(x, y), halfWax(x, y), cap((x - 520) / 320 + (wander(x / 28, y / 160) - 0.5))), dry: 0.3 });
// It hangs from the wrist and drags from the elbow, so the folds fan out between the two.
for (const [p, g] of [
  [[[902, 716, 1], [862, 772], [790, 822], [700, 850], [622, 884, 1], [704, 874], [804, 852], [874, 800]], [[890, 740], [800, 834], [640, 880]]],
  [[[634, 684, 1], [622, 760], [594, 850], [562, 936], [596, 944], [628, 862], [646, 770]], [[636, 700], [620, 820], [580, 936]]],
  [[[704, 690, 1], [708, 740], [684, 796], [636, 842, 1], [694, 822], [730, 768], [726, 712]], [[714, 700], [710, 770], [650, 836]]],
  [[[806, 728, 1], [790, 766], [748, 802, 1], [800, 784], [826, 740]], [[812, 734], [790, 776], [754, 800]]],
  [[[564, 650, 1], [548, 740], [528, 830], [534, 904, 1], [556, 826], [572, 730]], [[562, 670], [548, 780], [534, 890]]],
  [[[760, 884, 1], [716, 902], [676, 926], [716, 922]], [[756, 888], [690, 922]]],
] as [Mark[], Mark[]][]) valley(p, g, '#191e2d');
for (const [p, w, n] of [[[[886, 806], [810, 864], [706, 888], [630, 902]], 13, 16], [[[656, 690], [656, 780], [638, 868], [608, 942]], 12, 14], [[[738, 700], [742, 768], [704, 826], [650, 850]], 11, 12], [[[838, 742], [812, 786], [760, 806]], 8, 7], [[[580, 660], [572, 760], [552, 850]], 8, 7]] as [Mark[], number, number][]) { const c = curve(p, false, 10); for (let i = 0; i < n; i++) { const k = Math.floor(r() ** 1.4 * (c.length - 10)), t = k / c.length, o = vary(w * 0.45), [x, y] = c[k]; dab(c.slice(k, k + 10).map(([a, b]) => [a + o, b + o * 0.4] as Pt), jitter(blend(litWax(x, y), halfWax(x, y), 0.45 + 0.55 * t + vary(0.15)), 8), w * (0.25 + 0.4 * r()) * (1 - 0.4 * t), 'bristle', 0.45, 0.85); } }
brushIn(sleeve, { n: 120, w: [6, 15], len: [40, 110], dir: along([[[716, 640], [772, 700], [840, 730], [900, 712]], [[640, 700], [740, 770], [880, 750]]]), color: (x, y) => (x > 700 && y < 770 ? blend(halfWax(x, y), litWax(x, y), 0.25 * r()) : undefined), dry: 0.35 });
ink([[712, 632], [772, 692], [840, 722], [902, 704], [930, 770]], 5, '#e09a4e', 0.8); ink([[566, 600], [540, 670], [516, 760], [508, 850], [540, 930]], 7); ink([[930, 780], [880, 860], [780, 900], [690, 930]], 6, INK, 0.8);
const forearm = shape([[590, 636], [574, 580], [576, 520], [584, 470], [590, 436], [664, 440], [676, 478], [694, 540], [712, 604], [716, 660], [660, 690], [610, 680]], '#8a5238');
brushIn(forearm, { n: 200, w: [6, 17], len: [40, 130], dir: along([[[584, 440], [576, 540], [600, 660]], [[660, 440], [690, 540], [716, 650]]]), color: (x, y) => { const t = (x - (576 + Math.max(0, y - 560) * 0.1)) / 125; return t < 0.24 ? blend('#2c3448', '#54424a', t * 3) : t < 0.52 ? blend('#6a4038', '#b5682f', (t - 0.24) * 3) : blend('#d58f45', '#ffdf98', cap((t - 0.5) * 1.8)); }, dry: 0.25, jit: 8 });
// Tendons and a run of wax down the wrist
ink([[640, 452], [654, 520], [668, 600]], 5, '#7c3f26'); ink([[618, 462], [620, 530], [636, 610]], 6, '#4a2a2c');
ribbon([[566, 596], [606, 640], [664, 662], [718, 634]], [3, 17, 15, 3], '#e6a452'); ribbon([[562, 608], [604, 654], [664, 678], [722, 648]], [2, 12, 12, 2], '#33202a');
ink([[592, 432], [576, 520], [574, 580], [588, 632]], 7); ink([[668, 446], [692, 540], [714, 620]], 4, '#8b4522');

/* ---------- The hand that keeps the wind off ---------- */
// A finger: shaded back, lit inner side, light bleeding through at the edge.
function finger(p: Mark[], w: number[], back: string, lit: string, hot: string, crease: number[]) {
  { const n = 25, w0 = w; w = Array.from({ length: n }, (_, i) => { const t = i / (n - 1), u = t * (w0.length - 1), k = Math.min(w0.length - 2, Math.floor(u)); let b = 0; for (const q of crease) b += Math.exp(-(((t - q) / 0.055) ** 2)); return mix(w0[k], w0[k + 1], u - k) * (0.93 + 0.13 * b); }); }
  const c = curve(p), side = (k: number, a: number, b: number) => c.map((q, i): Mark => { const u = c[Math.max(0, i - 1)], v = c[Math.min(c.length - 1, i + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, t = i / (c.length - 1), e = mix(a, b, t); void k; return [q[0] - ((v[1] - u[1]) / l) * e, q[1] + ((v[0] - u[0]) / l) * e]; }).filter((_, i) => i % 5 === 0 || i === c.length - 1);
  const e = c[c.length - 1], e0 = c[c.length - 4], tw = w[w.length - 1], ta = Math.atan2(e[1] - e0[1], e[0] - e0[0]), tip = (k: number, col: string, dy = 0) => flat(Array.from({ length: 18 }, (_, i): Pt => { const a = (i / 18) * 6.283, u = Math.cos(a) * tw * 0.8 * k, v = Math.sin(a) * tw * 0.5 * k; return [e[0] + u * Math.cos(ta) - v * Math.sin(ta) - Math.sin(ta) * dy, e[1] + u * Math.sin(ta) + v * Math.cos(ta) + Math.cos(ta) * dy]; }), col);
  ribbon(p, w.map((q, i) => (i ? q + 5 : q)), INK); tip(1.24, INK); ribbon(p, w, back); tip(1, back);
  ribbon(side(1, w[1] * 0.1, w[w.length - 1] * 0.1), w.map((q) => q * 0.72), blend(back, lit, 0.55));
  ribbon(side(1, w[1] * 0.2, w[w.length - 1] * 0.16), w.map((q) => q * 0.52), lit); for (let i = 0; i <= crease.length; i++) { const q = side(1, w[1] * 0.27, w[w.length - 1] * 0.2), a = i ? crease[i - 1] + 0.04 : 0.02, b = i < crease.length ? crease[i] - 0.03 : 0.97, m = q.slice(Math.round(a * (q.length - 1)), Math.round(b * (q.length - 1)) + 1); if (m.length > 1) ribbon(m, [1, w[1] * 0.2, w[1] * 0.24, w[1] * 0.12, 1], hot); }
  for (let i = 0; i < 46; i++) { const k = Math.floor(r() * (c.length - 6)), n = 5 + Math.floor(r() * 6), o = vary(0.36), m = c.slice(k, k + n).map((q, j): Pt => { const g = Math.min(c.length - 1, k + j + 1), h = Math.max(0, k + j - 1), l = Math.hypot(c[g][0] - c[h][0], c[g][1] - c[h][1]) || 1, e = o * w[1] * (1 - 0.4 * ((k + j) / c.length)); return [q[0] - ((c[g][1] - c[h][1]) / l) * e, q[1] + ((c[g][0] - c[h][0]) / l) * e]; }); dab(m, jitter(o < -0.12 ? blend(back, '#b5682f', 0.5 * r()) : o < 0.14 ? blend(back, lit, 0.45 + 0.5 * r()) : blend(lit, hot, r()), 8), 2.5 + 4.5 * r(), 'bristle', 0.5, 0.8); }
  // The far edge glows where wax is thin
  ribbon(side(1, -w[1] * 0.4, -w[w.length - 1] * 0.38), [1, 3.4, 3, 1], '#d9632a');
  tip(0.62, lit, tw * 0.16); tip(0.3, hot, tw * 0.22);
  for (const t of crease) { const i = Math.round(t * (c.length - 1)), [x, y] = c[i], u = c[Math.max(0, i - 1)], v = c[Math.min(c.length - 1, i + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]), nx = -(v[1] - u[1]) / l, ny = (v[0] - u[0]) / l, m = w[1] * 0.42; ink([[x + nx * m, y + ny * m], [x + nx * m * 0.3 + ny * 3, y + ny * m * 0.3 - nx * 3], [x - nx * m * 0.45, y - ny * m * 0.45]], 3.4, '#8f4a24'); ink([[x + nx * m + ny * 6, y + ny * m - nx * 6], [x + nx * m * 0.3 + ny * 9, y + ny * m * 0.3 - nx * 9]], 2.2, '#b56a34'); }
}
const back = '#5a3a3c';
finger([[728, 352], [768, 330], [796, 298], [806, 250]], [46, 45, 40, 38, 34, 25], '#8d5134', '#f2b768', '#fff0c0', [0.62]);
finger([[728, 268], [738, 214], [756, 152], [802, 104], [858, 90]], [34, 37, 38, 34, 32, 29, 21], '#8d5134', '#f5bd6c', '#fff3c8', [0.52, 0.76]);
finger([[698, 262], [704, 204], [718, 140], [764, 82], [832, 60]], [36, 39, 40, 36, 34, 30, 22], '#7a4636', '#f3b665', '#fff0c0', [0.5, 0.76]);
finger([[668, 274], [672, 220], [688, 164], [728, 112], [784, 92]], [36, 38, 39, 35, 33, 28, 20], '#6a3f38', '#eca95a', '#ffe9b0', [0.5, 0.76]);
finger([[634, 306], [640, 240], [660, 196], [696, 166], [738, 158]], [34, 36, 38, 33, 31, 26, 19], back, '#dc9348', '#ffdc98', [0.5, 0.76]);
const palm = shape([[590, 446], [592, 392], [602, 334], [614, 284], [626, 262], [644, 256], [656, 250], [664, 238], [680, 234], [692, 236], [700, 226], [714, 222], [728, 226], [738, 226], [752, 232], [760, 262], [750, 306], [738, 344], [724, 386], [704, 424], [672, 456]], '#a9683a');
brushIn(palm, { n: 170, w: [7, 18], len: [26, 76], dir: along([[[606, 440], [612, 340], [656, 240]], [[690, 430], [722, 340], [746, 240]]]), color: (x, y) => { const t = (x - (592 + Math.max(0, 440 - y) * 0.24)) / 128; return t < 0.2 ? blend('#33344a', '#5a3a3c', t * 5) : t < 0.44 ? blend('#7a4636', '#c5793a', (t - 0.2) * 4) : blend('#e3a355', '#fff0bf', cap((t - 0.44) * 2)); }, dry: 0.25, jit: 8 });
for (let i = 0; i < 26; i++) { const x = 594 + i * 2.9, t = i / 26; dab(curve([[x + 4, 398 + vary(14)], [x + 2, 440], [x + 6 + t * 10, 492 + vary(20)]]), jitter(t < 0.25 ? blend('#33344a', '#6a4038', t * 4) : t < 0.55 ? blend('#7a4636', '#c5793a', (t - 0.25) * 3) : blend('#d99648', '#ffe3a0', (t - 0.55) * 2), 8), 6 + 5 * r(), 'bristle', 0.35); }
// Ball of the thumb, the hollow it folds round, and a pad under each finger
const pad = (p: Mark[], n: number, c: string[], g: Mark[][], w: [number, number] = [5, 12]) => brushIn(curve(p, true), { n, w, len: [18, 54], dir: along(g), color: () => pick(c), dry: 0.42, jit: 7 });
pad([[664, 344], [690, 300], [716, 280], [724, 300], [702, 336], [680, 384], [664, 400]], 34, ['#c27a3e', '#b06a38', '#d08a48'], [[[714, 286], [684, 340], [668, 396]]]);
pad([[690, 424], [724, 388], [746, 346], [750, 316], [724, 322], [698, 356], [680, 408]], 40, ['#ffe6a8', '#ffd78e', '#fff0c4'], [[[742, 322], [716, 370], [690, 420]]]);
for (const [x, y, c] of [[700, 244, '#f3bd6e'], [738, 244, '#ffe2a0']] as [number, number, string][]) pad([[x - 14, y + 8], [x - 9, y - 10], [x + 6, y - 13], [x + 15, y - 2], [x + 10, y + 14], [x - 4, y + 18]], 9, [c, blend(c, '#fff0c0', 0.25)], [[[x - 12, y + 6], [x, y - 6], [x + 14, y + 2]]], [4, 8]);
ink([[752, 300], [716, 314], [690, 350], [678, 412]], 5, '#8f4a24'); ink([[744, 266], [704, 276], [662, 306]], 4, '#9a5328'); ink([[752, 252], [712, 258], [664, 282]], 3, '#a86132');
for (const [x, y] of [[653, 252], [694, 237], [734, 229]]) ink([[x + 2, y - 16], [x, y - 2], [x - 6, y + 14]], 5, '#7c4026');
for (const p of [[[614, 284], [625, 262], [642, 256], [654, 252]], [[655, 252], [665, 239], [680, 235], [693, 237]], [[694, 237], [702, 227], [716, 223], [733, 229]], [[734, 229], [743, 226], [753, 233], [760, 254]]] as Mark[][]) ink(p, 4, '#8f4a24', 0.7);
ink([[760, 250], [760, 280], [750, 308], [740, 322]], 5, '#6b3220', 0.7); ink([[738, 366], [722, 392], [704, 424], [684, 450]], 5, '#8f4a24', 0.7);
ink([[590, 446], [592, 392], [602, 334], [613, 284], [624, 246]], 8);
for (const [x, y, l, w] of [[598, 440, 74, 9], [612, 452, 40, 7], [680, 452, 60, 9], [700, 422, 46, 7], [744, 160, 0, 0]] as number[][]) if (l) drip(x, y, l, w, x > 650 ? '#ffdf9c' : '#8a5a48', x > 650 ? '#b4672f' : '#33344a');
const hang = (x: number, y: number, l: number, w: number, c: string, web: string) => { const b = vary(5), p: Mark[] = [[x - 1, y - 16], [x, y + l * 0.12], [x + b * 0.3, y + l * 0.45], [x + b * 0.5, y + l * 0.75], [x + b * 0.5, y + l * 0.93], [x + b * 0.5, y + l]], g = (k: number, e: string) => (t: number) => blend(web, e, cap(t * k)); fade(p, [w * 2.1, w * 1.15, w * 0.72, w * 0.62, w * 0.8, 2], g(2.4, '#171a28')); fade(p, [w * 1.7, w * 0.85, w * 0.48, w * 0.4, w * 0.58, 1], g(2, c)); fade(p.map(([a, q]) => [a - w * 0.1, q] as Mark), [1, w * 0.26, w * 0.18, w * 0.14, w * 0.24, 0.5], g(1.6, blend(c, '#d8955a', 0.5))); };
for (const [x, y, l, w] of [[550, 922, 118, 18], [572, 934, 50, 11], [634, 938, 78, 14], [656, 932, 32, 9], [740, 902, 40, 10]]) hang(x, y, l, w, blend('#33303f', '#7a5046', 0.3 + 0.5 * r()), '#2a2c3e');

/* ---------- Head ---------- */
const HA = 20 * (Math.PI / 180), HS = 430, hx = (a: number, b: number, k?: number): Mark => [1120 + (a * Math.cos(HA) + b * Math.sin(HA)) * HS, 572 + (-a * Math.sin(HA) + b * Math.cos(HA)) * HS, k];
const hp = (p: Mark[]) => p.map(([a, b, k]) => hx(a, b, k));
const neck = shape(hp([[0.36, -0.42], [0.42, -0.2], [0.5, 0.0], [0.3, 0.2], [0.0, 0.3], [-0.14, 0.1], [-0.02, -0.1]]), '#2c2430');
brushIn(neck, { n: 90, w: [8, 20], len: [40, 110], dir: along([hp([[0.36, -0.4], [0.36, 0.1]]), hp([[0.05, -0.1], [0.05, 0.25]])]), color: (x, y) => blend('#2c2430', '#5e3630', r() * 0.8), dry: 0.3 });
const FACE: Mark[] = [[-0.29, -0.76], [-0.315, -0.67], [-0.345, -0.6], [-0.372, -0.55], [-0.352, -0.512], [-0.33, -0.488], [-0.362, -0.44], [-0.41, -0.385], [-0.452, -0.325], [-0.49, -0.27], [-0.487, -0.238], [-0.452, -0.222], [-0.405, -0.226], [-0.388, -0.205], [-0.402, -0.172], [-0.408, -0.148], [-0.378, -0.132], [-0.392, -0.108], [-0.385, -0.084], [-0.352, -0.066], [-0.362, -0.03], [-0.345, 0.012], [-0.28, 0.036], [-0.18, 0.02], [-0.04, -0.04], [0.1, -0.12], [0.16, -0.22], [0.22, -0.34], [0.33, -0.4], [0.4, -0.52], [0.4, -0.68], [0.3, -0.8], [0.02, -0.84]];
const face = shape(hp(FACE), '#a9623a');
const faceFlow = along([hp([[-0.3, -0.74], [-0.34, -0.56]]), hp([[-0.33, -0.48], [-0.46, -0.28]]), hp([[-0.2, -0.7], [-0.16, -0.4], [-0.24, -0.1], [-0.28, 0.02]]), hp([[0.0, -0.7], [0.04, -0.4], [-0.08, -0.08]]), hp([[0.3, -0.7], [0.26, -0.4]])]);
// Modelled in planes: forehead and nose toward the light, everything under the brow away from it
brushIn(face, { n: 420, w: [7, 20], len: [26, 84], dir: faceFlow, color: (x, y) => { const d = Math.hypot(x - 1010, y - 235); return ramp(d / 430, '#ffcf80', '#eda552', '#cc7c3c', '#9a5535', '#6b3e38'); }, dry: 0.25, jit: 8 });
const plane = (p: Mark[], c: string) => shape(hp(p), c), fline = (p: Mark[], w: number, c = '#2a1420') => ink(hp(p), w, c);
// Socket: the brow throws it into shade, the heavy lid catches a little back
plane([[-0.335, -0.518, 1], [-0.27, -0.54], [-0.18, -0.548], [-0.09, -0.525], [-0.05, -0.49, 1], [-0.085, -0.43], [-0.15, -0.388], [-0.225, -0.378], [-0.29, -0.4], [-0.32, -0.45]], '#6b3530');
plane([[-0.325, -0.512, 1], [-0.25, -0.535], [-0.16, -0.538], [-0.07, -0.5, 1], [-0.12, -0.482], [-0.2, -0.492], [-0.27, -0.48], [-0.312, -0.455]], '#2a141f');
plane([[-0.305, -0.436, 1], [-0.275, -0.474], [-0.22, -0.492], [-0.16, -0.482], [-0.105, -0.445, 1], [-0.16, -0.424], [-0.22, -0.412], [-0.27, -0.417]], '#a45c37'); plane([[-0.287, -0.45], [-0.262, -0.474], [-0.215, -0.484], [-0.17, -0.474], [-0.2, -0.462], [-0.245, -0.452]], '#e6a158');
fline([[-0.318, -0.43], [-0.272, -0.414], [-0.22, -0.407], [-0.16, -0.418], [-0.095, -0.442], [-0.065, -0.45]], 8, '#190b14'); fline([[-0.29, -0.4], [-0.225, -0.372], [-0.15, -0.38], [-0.095, -0.41]], 4.4, '#3f1d24'); fline([[-0.27, -0.375], [-0.215, -0.352], [-0.15, -0.358]], 3, '#7c4029'); fline([[-0.285, -0.487], [-0.22, -0.507], [-0.15, -0.497], [-0.1, -0.47]], 3, '#7c4029');
// Brow shelf
plane([[-0.37, -0.565], [-0.33, -0.595], [-0.25, -0.61], [-0.15, -0.595], [-0.07, -0.555], [-0.09, -0.53], [-0.17, -0.55], [-0.26, -0.55], [-0.335, -0.528]], '#ffd88f'); fline([[-0.345, -0.516], [-0.27, -0.538], [-0.17, -0.538], [-0.08, -0.515]], 6);
fline([[-0.3, -0.655], [-0.2, -0.668], [-0.1, -0.655], [-0.0, -0.66]], 3.4, '#a65a30'); fline([[-0.31, -0.625], [-0.22, -0.64], [-0.12, -0.628]], 3, '#a65a30');
// Nose
plane([[-0.33, -0.49], [-0.365, -0.44], [-0.412, -0.385], [-0.454, -0.325], [-0.488, -0.27], [-0.455, -0.275], [-0.41, -0.33], [-0.36, -0.395], [-0.31, -0.465]], '#ffe3a4');
plane([[-0.31, -0.45], [-0.36, -0.385], [-0.41, -0.32], [-0.43, -0.275], [-0.38, -0.27], [-0.33, -0.31], [-0.29, -0.375]], '#b0623a'); plane([[-0.425, -0.262], [-0.395, -0.29], [-0.355, -0.285], [-0.335, -0.25], [-0.36, -0.222], [-0.405, -0.226]], '#8a4731');
plane([[-0.485, -0.24], [-0.452, -0.25], [-0.41, -0.248], [-0.4, -0.228], [-0.452, -0.222]], '#4d2428'); fline([[-0.39, -0.29], [-0.35, -0.292], [-0.325, -0.255], [-0.345, -0.222]], 4.4);
// Cheekbone and the hollow beneath it
plane([[-0.27, -0.365], [-0.18, -0.35], [-0.08, -0.375], [0.02, -0.42], [0.08, -0.42], [0.02, -0.37], [-0.08, -0.322], [-0.18, -0.3], [-0.26, -0.318]], '#eda65a');
const hatch = (g: Mark[][], n: number, w: [number, number], colors: string[], len = 0.6) => { const c = g.map((q) => curve(hp(q), false, 12)); for (let i = 0; i < n; i++) { const t = r() * (c.length - 1), k = Math.min(c.length - 2, Math.floor(t)), e = t - k, m = c[k].map((q, j): Pt => [mix(q[0], c[k + 1][j][0], e), mix(q[1], c[k + 1][j][1], e)]), L = len * (0.45 + 0.75 * r()), s0 = Math.floor(r() * m.length * (1 - L)); dab(m.slice(s0, s0 + Math.max(4, Math.ceil(m.length * L))), jitter(pick(colors), 6), mix(w[0], w[1], r()), 'bristle', 0.45); } };
// The cheek has sunk. Strokes run from the ear down to the corner of the mouth.
hatch([[[0.13, -0.37], [-0.02, -0.3], [-0.14, -0.265], [-0.215, -0.24]], [[0.14, -0.3], [0.0, -0.22], [-0.1, -0.18], [-0.19, -0.16]], [[0.12, -0.2], [0.02, -0.13], [-0.08, -0.08], [-0.17, -0.08]]], 90, [5, 12], ['#74402f', '#5f3330', '#8a4c32'], 0.55);
hatch([[[0.1, -0.345], [-0.02, -0.285], [-0.12, -0.262], [-0.19, -0.25]], [[0.08, -0.27], [-0.02, -0.21], [-0.1, -0.19], [-0.16, -0.18]]], 34, [4, 9], ['#4b2529', '#582c2c', '#3f1f28'], 0.5);
// Temple, jaw and the shadow the crown throws
hatch([[[-0.02, -0.64], [-0.03, -0.55], [-0.02, -0.46]], [[0.1, -0.64], [0.1, -0.52], [0.08, -0.44]]], 34, [5, 10], ['#a0562f', '#8a4a30', '#b8693a'], 0.7);
hatch([[[-0.3, -0.7], [-0.14, -0.735], [0.04, -0.73], [0.3, -0.66]], [[-0.31, -0.65], [-0.14, -0.69], [0.04, -0.69], [0.3, -0.62]]], 40, [6, 12], ['#6d3527', '#874628', '#552a26'], 0.4);
hatch([[[-0.33, -0.02], [-0.24, -0.02], [-0.1, -0.05], [0.06, -0.12]], [[-0.3, 0.03], [-0.2, 0.02], [-0.05, -0.03], [0.1, -0.11]]], 40, [5, 10], ['#4b2529', '#3a1d27', '#643632'], 0.5);
hatch([[[-0.27, -0.6], [-0.18, -0.625], [-0.06, -0.6]], [[-0.27, -0.66], [-0.18, -0.68], [-0.06, -0.66]]], 26, [4, 9], ['#ffdc96', '#f7c274'], 0.6);
fline([[-0.09, -0.46], [-0.03, -0.45], [0.02, -0.47]], 3, '#6a3426'); fline([[-0.095, -0.44], [-0.04, -0.42], [0.01, -0.43]], 3, '#6a3426'); fline([[-0.26, -0.345], [-0.2, -0.33], [-0.13, -0.335]], 3, '#a65a30'); fline([[-0.26, -0.19], [-0.235, -0.13], [-0.25, -0.07]], 3.6, '#4b2529');
fline([[-0.335, -0.24], [-0.3, -0.2], [-0.275, -0.14], [-0.285, -0.09]], 5.5, '#3a1a22');
// Mouth, a little open, breathing
plane([[-0.402, -0.165], [-0.36, -0.176], [-0.31, -0.16], [-0.295, -0.138], [-0.34, -0.138], [-0.385, -0.135]], '#a35735'); plane([[-0.39, -0.134], [-0.34, -0.14], [-0.297, -0.136], [-0.33, -0.118], [-0.386, -0.114]], '#1a0c14'); plane([[-0.392, -0.108], [-0.35, -0.116], [-0.315, -0.112], [-0.33, -0.088], [-0.38, -0.082]], '#cf8344');
fline(FACE.slice(2, 13), 5, '#5a2418'); fline(FACE.slice(12, 23), 5, '#2a1420');

/* ---------- Beard and hair, run to tallow ---------- */
const lock = (p: Mark[], w: number, lit: number) => {
  const k = 0.8 + 0.4 * r(), W2 = [w * 0.42, w * 1.1 * k, w * 0.92, w * 0.66 / k, w * 0.5, w * 0.38, w * 0.24, w * 0.02], q = curve(p, false, 2), hue = (dark: number) => (t: number) => { const [x, y] = q[Math.min(q.length - 1, Math.floor(t * q.length))]; const l = lit * (1 - 0.75 * t); return blend(blend(darkWax(x, y), halfWax(x, y), cap(1.15 - dark)), litWax(x, y), cap(l * (1 - dark))); };
  fade(p, W2.map((v, i) => (i === 7 ? 1.5 : i ? v + 5 : v)), () => '#130f1a'); fade(p, W2, hue(0.75)); fade(p, W2.map((v) => v * 0.62), hue(0.3), -w * 0.12); fade(p, W2.map((v, i) => v * (i < 3 ? 0.24 : 0.2)), hue(-0.1), -w * 0.2);
  const e = q[q.length - 1];
  const c = curve(p); for (let i = 0; i < 5; i++) { const n = Math.floor(r() * c.length * 0.5), o = vary(w * 0.3); dab(c.slice(n, n + 12).map(([a, b]) => [a + o, b] as Pt), jitter(hue(o < 0 ? 0.1 : 0.9)(n / c.length), 10), 2 + 3 * r(), 'bristle', 0.6, 0.8); }
};
const J = (a: number, b: number) => { const q = hx(a, b); return [q[0], q[1]] as Mark; };
shape([J(-0.36, 0.0), J(-0.2, 0.0), J(0.0, -0.08), J(0.14, -0.16), [1210, 640], [1190, 760], [1120, 860], [1040, 900], [960, 890], [920, 800], [930, 700]], '#1f1a28');
for (const [a, e, m, w, l] of [
  [J(0.12, -0.15), [1180, 800], [1196, 660], 44, 0.1], [J(0.05, -0.1), [1130, 872], [1160, 700], 48, 0.14], [J(-0.02, -0.06), [1068, 838], [1106, 720], 44, 0.2], [J(-0.3, 0.0), [900, 806], [950, 700], 34, 0.62], [J(-0.12, -0.02), [1046, 912], [1066, 740], 50, 0.24],
  [J(-0.2, 0.0), [972, 872], [1006, 730], 46, 0.36], [J(-0.27, 0.02), [936, 900], [972, 750], 44, 0.5], [J(-0.16, 0.01), [1010, 852], [1030, 740], 36, 0.3], [J(-0.33, 0.0), [932, 748], [958, 680], 26, 0.72],
] as [Mark, Mark, Mark, number, number][]) lock([a, [mix(a[0], m[0], 0.55) - 4, mix(a[1], m[1], 0.5)], m, [mix(m[0], e[0], 0.55) + 5, mix(m[1], e[1], 0.5)], e], w, l);
// Short tufts hide where the beard takes root
for (let i = 0; i < 30; i++) { const t = r(), a = J(mix(-0.35, 0.13, t), mix(-0.02, -0.17, t ** 1.3) + 0.05 * Math.sin(t * 3.1) + vary(0.012)), l = 34 + 44 * r(), x = a[0], y = a[1], w = 7 + 9 * r(), q: Mark[] = [[x, y - 10], [x - 3, y + l * 0.3], [x - 2 + vary(4), y + l * 0.65], [x + 4 + vary(6), y + l]]; ribbon(q.map(([u, v]) => [u + 1.5, v + 1] as Mark), [1, w + 4, w + 2, 1], '#24151d'); ribbon(q, [1, w, w * 0.8, 0.5], blend(blend(halfWax(x, y), '#4a2a2c', 0.3 * r()), litWax(x, y), 0.5 * (1 - t))); ink(q.map(([u, v]) => [u - w * 0.18, v + 4] as Mark), w * 0.24, blend(litWax(x, y), halfWax(x, y), t), 0.7); }
// Moustache
for (const [a, m, e, w, l] of [[J(-0.355, -0.205), J(-0.31, -0.12), [962, 690], 17, 0.55], [J(-0.37, -0.2), J(-0.35, -0.13), [936, 668], 14, 0.8], [J(-0.33, -0.21), J(-0.265, -0.13), [992, 688], 16, 0.4]] as [Mark, Mark, Mark, number, number][]) lock([a, m, [(m[0] + e[0]) / 2, (m[1] + e[1]) / 2 - 4], e], w, l);
// Hair falls from under the band, across the ear and over the shoulder
for (const [a, m, e, w, l] of [
  [J(0.4, -0.58), [1262, 470], [1330, 640], 46, 0.5], [J(0.35, -0.6), [1240, 500], [1290, 722], 48, 0.42], [J(0.28, -0.62), [1222, 520], [1252, 670], 44, 0.36], [J(0.21, -0.64), [1206, 510], [1220, 744], 46, 0.32], [J(0.14, -0.65), [1170, 500], [1184, 640], 40, 0.36], [J(0.08, -0.66), [1140, 480], [1158, 690], 38, 0.42], [J(0.02, -0.67), [1100, 440], [1116, 600], 30, 0.52],
] as [Mark, Mark, Mark, number, number][]) lock([a, [(a[0] + m[0]) / 2 + 6, (a[1] + m[1]) / 2 - 6], m, [(m[0] + e[0]) / 2 + 2, (m[1] + e[1]) / 2], e], w, l);

/* ---------- Crown ---------- */
const spike = (a: number, b: number, h: number, lean: number, w: number, c: string, light: string) => { const p = hx(a, b), q = hx(a + lean, b - h), nx = w * 0.5; flat([[p[0] - nx, p[1]], [p[0] - nx * 0.6, mix(p[1], q[1], 0.5)], [q[0], q[1]], [p[0] + nx * 0.75, mix(p[1], q[1], 0.45)], [p[0] + nx, p[1]]], c); ink([[p[0] + nx * 0.5, p[1] - 4], [mix(p[0], q[0], 0.5) + nx * 0.4, mix(p[1], q[1], 0.5)], [q[0] + 1, q[1] + 3]], w * 0.34, light); };
const stub = (a: number, b: number, h: number, w: number, lean = 0, dark = 0) => {
  const p = hx(a, b), q = hx(a + lean, b - h), x = q[0], y = q[1], c = blend('#eda855', '#7a4636', dark), l = blend('#fff0c0', '#c47c40', dark);
  shape([[p[0] - w * 0.52, p[1] + 6], [x - w * 0.5, y + 8], [x - w * 0.46, y - 2], [x - w * 0.2, y + 5], [x + w * 0.1, y - 3], [x + w * 0.44, y + 1], [x + w * 0.52, y + 10], [p[0] + w * 0.54, p[1] + 6]], INK); shape([[p[0] - w * 0.46, p[1] + 4], [x - w * 0.44, y + 10], [x - w * 0.4, y + 1], [x - w * 0.18, y + 8], [x + w * 0.1, y], [x + w * 0.4, y + 4], [x + w * 0.46, y + 12], [p[0] + w * 0.48, p[1] + 4]], c);
  ribbon([[x + (x < 1010 ? w * 0.18 : -w * 0.18), y + 8], [(x + p[0]) / 2 + (x < 1010 ? w * 0.2 : -w * 0.2), (y + p[1]) / 2], [p[0] + (x < 1010 ? w * 0.2 : -w * 0.2), p[1]]], [w * 0.4, w * 0.36, w * 0.2], l); ink([[x, y + 4], [x + 1, y - 6], [x + 5, y - 13]], 4, '#1a0d12');
};
for (const [a, h, l] of [[-0.2, 0.2, -0.03], [-0.02, 0.17, 0], [0.16, 0.22, 0.03], [0.3, 0.16, 0.04]]) spike(a, -0.8, h, l, 13, '#4a2a22', '#e08a3a');
// The burnt-out bowl of his skull
shape(hp([[-0.31, -0.72], [-0.3, -0.82], [-0.2, -0.865], [-0.06, -0.86], [0.03, -0.885], [0.14, -0.865], [0.28, -0.84], [0.38, -0.76], [0.4, -0.66], [0.1, -0.72]]), '#ffd98f'); shape(hp([[-0.24, -0.835], [-0.08, -0.845], [0.04, -0.865], [0.16, -0.845], [0.27, -0.815], [0.1, -0.8], [-0.08, -0.8]]), '#fff6d6');
brushIn(curve(hp([[-0.31, -0.72], [-0.29, -0.8], [0.0, -0.8], [0.3, -0.78], [0.39, -0.72], [0.38, -0.64], [0.1, -0.71]]), true), { n: 60, w: [6, 14], len: [20, 60], dir: () => 1.3, color: () => pick(['#f3b25c', '#ffdc96', '#e39743']), dry: 0.3 });
const rim = band(hp([[-0.345, -0.665], [-0.2, -0.712], [0.02, -0.735], [0.24, -0.705], [0.425, -0.615]]), [36, 40, 42, 40, 34]); flat(band(hp([[-0.35, -0.663], [-0.2, -0.71], [0.02, -0.733], [0.24, -0.703], [0.43, -0.612]]), [44, 48, 50, 48, 42]), INK); flat(rim, '#43303a');
brushIn(rim, { n: 70, w: [3, 8], len: [30, 90], dir: along([hp([[-0.345, -0.665], [0.02, -0.735], [0.425, -0.615]])]), color: (x) => blend('#6a4438', pick(['#2a1f2b', '#8d5a3c', '#332633']), r()), dry: 0.4 });
ink(hp([[-0.335, -0.71], [-0.2, -0.757], [0.02, -0.78], [0.24, -0.75], [0.41, -0.66]]), 6, '#ffc878', 0.8); ink(hp([[-0.335, -0.628], [-0.2, -0.67], [0.02, -0.692], [0.24, -0.662], [0.41, -0.575]]), 4, '#8d5a3c', 0.8);
for (const a of [-0.27, -0.13, 0.03, 0.18, 0.32]) { const q = hx(a, -0.735 + 0.55 * (a - 0.02) ** 2 + (a > 0.1 ? 0.012 : 0)); shape([[q[0] - 7, q[1]], [q[0], q[1] - 9], [q[0] + 7, q[1]], [q[0], q[1] + 9]], '#1a141f'); ink([[q[0] - 5, q[1] - 2], [q[0], q[1] - 8], [q[0] + 5, q[1] - 2]], 2.6, '#e39a4a'); }
for (const [a, b, h, l, w] of [[-0.335, -0.7, 0.2, -0.045, 17], [-0.235, -0.735, 0.16, -0.04, 15], [-0.12, -0.76, 0.27, -0.02, 18], [0.02, -0.775, 0.15, 0.0, 15], [0.15, -0.77, 0.26, 0.03, 18], [0.27, -0.735, 0.15, 0.05, 15], [0.39, -0.665, 0.27, 0.1, 17]]) spike(a, b, h, l, w, '#2b1f28', '#f0a551');
stub(-0.335, -0.7, 0.13, 32, -0.035); stub(-0.12, -0.76, 0.09, 30); stub(0.15, -0.77, 0.12, 32, 0.01); stub(0.39, -0.665, 0.11, 32, 0.035, 0.25); stub(0.27, -0.735, 0.06, 26, 0.02, 0.1);
for (const [a, b, l, w] of [[-0.35, -0.7, 60, 10], [-0.31, -0.68, 38, 8], [-0.23, -0.72, 26, 8], [-0.13, -0.73, 76, 10], [-0.1, -0.74, 40, 7], [0.04, -0.755, 30, 8], [0.13, -0.74, 88, 11], [0.17, -0.74, 48, 8], [0.29, -0.71, 40, 8], [0.38, -0.65, 80, 10], [0.41, -0.63, 46, 8]]) { const q = hx(a, b); drip(q[0], q[1], l, w, '#ffe2a0', '#b4672f'); }

/* ---------- The last flame ---------- */
{
  const T = (p: Mark[], k: number, dx = 0, dy = 0): Mark[] => p.map(([a, b, c]) => [1000 + (a - 1000) * k * 0.92 + dx, 206 + (b - 206) * k * 0.9 + dy, c]);
  const tongue: Mark[] = [[984, 210], [964, 190], [955, 160], [965, 130], [986, 104], [1000, 78, 1], [1006, 94], [1024, 66], [1046, 40], [1092, 4, 1], [1076, 38], [1072, 66], [1060, 92], [1070, 90], [1092, 66, 1], [1086, 100], [1070, 126], [1074, 128], [1088, 120, 1], [1068, 160], [1048, 186], [1022, 206]];
  glow(1016, 130, '#ff8a30', 780, 0.36); glow(1016, 130, '#ffac50', 360, 0.4);
  shape(T(tongue, 1.04, 0, 2), '#c9501c'); shape(T(tongue, 0.97), '#f5832a'); shape(T(tongue, 0.84, 1), '#ffb547'); shape(T(tongue, 0.66, 3), '#ffe08c'); shape(T(tongue, 0.46, 4, -4), '#fffbe8');
  const up = along([[[974, 200], [966, 146], [1010, 88], [1086, 10]], [[1030, 200], [1060, 134], [1084, 80]]]);
  brushIn(curve(T(tongue, 1), true), { n: 150, w: [2.5, 8], len: [24, 90], dir: up, color: (x, y) => { const d = Math.abs(x - 1008 - Math.max(0, 200 - y) * 0.26) / 40 + cap((130 - y) / 130) * 0.7; return ramp(d, '#fffdf0', '#fff0b4', '#ffc85c', '#ff9a34', '#e8641f'); }, dry: 0.35, jit: 5 });
  
  // What the wind tears off
  for (let i = 0; i < 90; i++) { const q = r() ** 1.3, x = 1100 + q * 620 + vary(16), y = 30 + 210 * q ** 1.6 + vary(16 + 80 * q), a = wind(x, y) + vary(0.4), l = 3 + 8 * r(); dab([[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]], blend('#ffd27a', '#d9501c', q + vary(0.3)), (1.4 + 2.2 * r()) * (1 - q * 0.5), 'round', 0, 1); if (r() < 0.3) glow(x, y, '#ff8c30', 16, 0.4); }
  ink([[998, 214], [1000, 196], [1008, 180]], 9, '#3a140c', 0.9); glow(1016, 120, '#ffe0a0', 190, 0.5, 0.2);
}

/* ---------- The arm the town lives on ---------- */
pass = 3;
const TOP: Mark[] = [[872, 928], [960, 900], [1080, 886], [1200, 872], [1330, 856], [1450, 842], [1560, 846], [1660, 884]];
const top = curve(TOP), topAt = (x: number) => { let i = 1; while (i < top.length - 1 && top[i][0] < x) i++; const a = top[i - 1], b = top[i]; return mix(a[1], b[1], cap((x - a[0]) / (b[0] - a[0] || 1))); };
// Shadow the arm throws down his robe
shape([[880, 1000], [1000, 1040], [1300, 1090], [1560, 1110], [1700, 1040], [1790, 1180], [1790, 1260], [800, 1260], [840, 1120]], '#131827');
brushIn(curve([[870, 1030], [1000, 1040], [1300, 1090], [1560, 1100], [1710, 1050], [1770, 1150], [1700, 1180], [840, 1180]], true), { n: 420, w: [9, 24], len: [40, 120], dir: along([[[900, 1040], [880, 1180]], [[1160, 1060], [1200, 1180]], [[1440, 1090], [1400, 1180]], [[1700, 1050], [1750, 1180]]]), color: (x, y) => blend(blend('#141927', '#2b2c3c', wander(x / 30, y / 200)), '#32455c', 0.55 * ease(1080, 1170, y) * r()), dry: 0.4 });
const arm = shape([...TOP, [1716, 940], [1730, 1010], [1690, 1068], [1590, 1100], [1440, 1108], [1290, 1090], [1130, 1068], [1000, 1054], [900, 1040], [876, 1010], [866, 966]], '#3a2f3c');
brushIn(arm, { n: 620, w: [10, 26], len: [50, 170], dir: along([[[880, 960], [1200, 930], [1560, 910], [1700, 980]], [[890, 1020], [1200, 1040], [1500, 1070], [1700, 1030]]]), color: (x, y) => { const t = (y - topAt(x)) / 200; return blend(blend(litWax(x, y), halfWax(x, y), 0.55 + 0.4 * r()), '#1c2336', cap(t * 1.25 + (wander(x / 90, y / 24) - 0.5) * 0.5)); }, dry: 0.3, jit: 7 });
// Cloth of the sleeve dragged tight round the elbow, and hanging underneath
for (const [p, g] of [
  [[[1664, 918, 1], [1596, 944], [1528, 996], [1486, 1066, 1], [1544, 1014], [1612, 972], [1680, 946]], [[1660, 926], [1570, 980], [1500, 1056]]],
  [[[1704, 992, 1], [1640, 1012], [1590, 1056], [1574, 1094, 1], [1632, 1054], [1706, 1022]], [[1700, 1000], [1630, 1036], [1584, 1086]]],
  [[[1514, 922, 1], [1462, 958], [1420, 1006], [1398, 1062, 1], [1442, 1012], [1490, 972]], [[1506, 930], [1440, 990], [1404, 1050]]],
] as [Mark[], Mark[]][]) { valley(p, g, '#1a1e2d'); const c = curve(g); for (let i = 0; i < 9; i++) { const k = Math.floor(r() * (c.length - 7)), o = vary(5), [x, y] = c[k]; dab(c.slice(k, k + 7).map(([a, b]) => [a - 7 + o, b - 17 + o] as Pt), jitter(blend('#8f5f48', '#4a3a42', k / c.length + vary(0.2)), 7), 3 + 6 * r(), 'bristle', 0.5, 0.8); void x; void y; } }
ink([[1650, 878], [1716, 940], [1732, 1010], [1692, 1068], [1620, 1096]], 6, INK, 0.7); ink([[1668, 888], [1712, 942], [1725, 1000]], 3, '#8f5f48', 0.7);
const under = (x: number) => 1040 + 62 * ease(900, 1440, x) - 40 * ease(1540, 1720, x);
for (const [x, l, w] of [[948, 70, 16], [968, 26, 9], [1066, 34, 11], [1160, 92, 21], [1184, 52, 13], [1306, 26, 10], [1404, 40, 12], [1424, 96, 22], [1452, 58, 14], [1562, 32, 11], [1622, 74, 17], [1642, 40, 11]]) hang(x, under(x), l, w, blend('#2c2c3c', '#75504a', 0.3 + 0.6 * r()), '#25273a');
// Two ledges scraped flat for building
const ledge = (o: number, a: number, b: number) => { const p: Mark[] = []; for (let x = a; x <= b; x += 46) p.push([x, topAt(x) + o + 5 * Math.sin(x * 0.05 + o)]); return p; };
for (const [o, a, b, w] of [[34, 930, 1640, 15], [76, 980, 1580, 17]]) { const p = ledge(o, a, b); ribbon(p.map(([x, y]) => [x, y + 13] as Mark), [2, w, w * 1.1, w, 2], '#1b1c2b'); ribbon(p, [2, w, w, w, 2], '#a46c48'); ribbon(p.map(([x, y]) => [x, y - 4] as Mark), [1, 5, 6, 5, 1], '#dc9d5e'); for (let i = 0; i < 26; i++) { const x = mix(a + 20, b - 20, r()); drip(x, topAt(x) + o + 9, 10 + 24 * r(), 4 + 3 * r(), '#b97b4e', '#4c3335', false); } }
ink(TOP, 6, '#e0a05c', 0.9);

/* ---------- The town ---------- */
type House = { x: number; y: number; w: number; h: number; k: number; s: number; d: 1 | -1; t: number };
function house({ x, y, w, h, k, s, d, t }: House) {
  // Gable front, one long side, a roof with snow on it. The flame is up and to the left.
  const g = w / 2, sx = d * s, sy = -s * 0.16, wall = blend('#3a2830', '#241d2a', t), side = d > 0 ? blend(wall, INK, 0.45) : blend(wall, '#7d4c36', 0.45), warm = near(x, y, 620) * 2.2, snow = blend('#8493a3', '#eab273', cap(0.35 + warm)), cool = blend('#465469', '#7c6660', cap(warm));
  const A: Pt = [x - g, y], B: Pt = [x + g, y], C: Pt = [x + g, y - h], D: Pt = [x - g, y - h], E: Pt = [x + vary(1.2), y - h - k], S = (p: Pt): Pt => [p[0] + sx, p[1] + sy], near2 = d > 0 ? [B, C] : [A, D], o = w * 0.13;
  flat([near2[0], near2[1], S(near2[1]), S(near2[0])], side);
  flat([A, B, C, E, D], wall); ink([[A[0], A[1]], [D[0], D[1]]], 1.8, d > 0 ? '#8a5238' : INK);
  // Roof planes
  const eL: Pt = [D[0] - o, D[1] + o * 1.1], eR: Pt = [C[0] + o, C[1] + o * 1.1], pk: Pt = [E[0], E[1] - 2];
  if (d > 0) { flat([pk, eR, S(eR), S(pk)], cool); flat([[pk[0] - 1, pk[1] - 1.5], [pk[0] + 4, pk[1] + 4], S([pk[0] + 4, pk[1] + 4]), S([pk[0] - 1, pk[1] - 1.5])], snow); } else flat([pk, eL, S(eL), S(pk)], snow);
  const far = d > 0 ? eR : eL, n = Math.round(s / 7); for (let i = 1; i < n; i++) { const u = i / n + vary(0.04), a: Pt = [mix(pk[0], pk[0] + sx, u), mix(pk[1], pk[1] + sy, u)], b: Pt = [mix(far[0], far[0] + sx, u), mix(far[1], far[1] + sy, u)], e = 0.25 + 0.5 * r(); if (r() < 0.75) ink([[mix(a[0], b[0], e), mix(a[1], b[1], e)], [mix(a[0], b[0], 0.97), mix(a[1], b[1], 0.97)]], 1.5, d > 0 ? '#2c3347' : '#8f664e'); }
  ink([[eL[0], eL[1]], [(eL[0] + pk[0]) / 2, (eL[1] + pk[1]) / 2], [pk[0], pk[1]]], 4.4, blend(snow, '#ffd9a0', 0.4), 1); ink([[pk[0], pk[1]], [(eR[0] + pk[0]) / 2, (eR[1] + pk[1]) / 2], [eR[0], eR[1]]], 3.8, cool, 1);
  // Timbers, door and windows
  ink([[x - g, y - h], [x, y - h - 0.5], [x + g, y - h]], 1.8, '#120e18', 1); if (w > 22) { ink([[x - g * 0.4, y - h], [x - g * 0.42, y - 1]], 1.6, '#120e18', 1); ink([[x + g * 0.42, y - h], [x + g * 0.4, y - 1]], 1.6, '#120e18', 1); }
  const pane = (u: number, v: number, a: number, b: number, sk = 0) => { const c = pick(['#ffbf5e', '#ff9f3e', '#ffd68a']); flat([[u, v], [u + a, v + sk], [u + a, v + b + sk], [u, v + b]], c); if (a > 3) ink([[u + a / 2, v], [u + a / 2, v + b]], 0.9, '#3a1d18', 1); glow(u + a / 2, v + b / 2, '#ff8f38', 26, 0.3, 0.1); };
  if (r() < 0.82) { const a = w * 0.2; if (r() < 0.6) pane(x - g * 0.72, y - h * 0.72, a, h * 0.36); if (r() < 0.6) pane(x + g * 0.32, y - h * 0.72, a, h * 0.36); if (r() < 0.45) pane(x - a * 0.4, y - h - k * 0.42, a * 0.8, k * 0.22); }
  flat([[x - w * 0.09, y], [x - w * 0.09, y - h * 0.5], [x + w * 0.09, y - h * 0.5], [x + w * 0.09, y]], '#110d17');
  for (const u of [0.25, 0.62]) if (r() < 0.5) pane((d > 0 ? x + g : x - g) + sx * u, y - h * 0.68 + sy * u, d * 5, h * 0.3, -0.8);
  if (r() < 0.55) { const u = 0.35 + 0.4 * r(), cx = pk[0] + sx * u + d * 5, cy = pk[1] + sy * u + 4; flat([[cx - 3, cy + 6], [cx - 3, cy - 11], [cx + 4, cy - 11.5], [cx + 4, cy + 8]], '#2a2029'); ink([[cx - 4, cy - 11.5], [cx + 5, cy - 12]], 3, snow, 1); if (r() < 0.6) { const g = 0.6 + 0.9 * r(), v = vary(8); dab(curve([[cx, cy - 14], [cx + 5 * g, cy - 26 * g], [cx + 24 * g, cy - 34 * g + v], [cx + 48 * g, cy - 33 * g + v], [cx + 84 * g, cy - 46 * g + v]]), '#8b7a76', 9 + 5 * r(), 'mist', 0, 0.2); } }
  mist([[x - g - 3, y + 1], [x + g + 3, y + 1]], blend(snow, '#c08a5e', 0.4), 6, 0.6);
}
function tower(x: number, y: number, w: number, h: number, k: number, open = false) {
  const g = w / 2; flat([[x - g, y], [x - g * 0.88, y - h], [x + g * 0.88, y - h], [x + g, y]], '#2b2230'); flat([[x - g, y], [x - g * 0.88, y - h], [x - g * 0.3, y - h], [x - g * 0.34, y]], '#6d4539');
  for (let i = 0; i < h / 9; i++) { const v = y - 5 - i * 9, u = x - g * 0.8 + r() * w * 0.6; ink([[u, v], [u + w * 0.2, v + 0.6]], 1.4, r() < 0.5 ? '#8d5a42' : '#171320', 1); }
  for (let v = 0.25; v < 0.8; v += 0.27) if (r() < 0.85) { const q = y - h * v; flat([[x - 2, q], [x - 2, q - 9], [x + 0.5, q - 12], [x + 3, q - 9], [x + 3, q]], '#ffbf5e'); glow(x, q - 5, '#ff8f38', 28, 0.32); }
  flat([[x - g * 1.15, y - h], [x + g * 1.15, y - h], [x + g * 1.05, y - h - 6], [x - g * 1.05, y - h - 6]], '#1a1520'); ink([[x - g * 1.15, y - h - 6], [x + g * 1.15, y - h - 6]], 3, '#d59a63', 1);
  let b = y - h - 6;
  if (open) { for (const u of [-0.85, -0.05, 0.75]) flat([[x + g * u - 2, b], [x + g * u - 2, b - 26], [x + g * u + 3, b - 26], [x + g * u + 3, b]], '#241c28'); shape([[x - 7, b - 5, 1], [x - 5, b - 18], [x, b - 22], [x + 6, b - 18], [x + 8, b - 5, 1]], '#e0a055'); ink([[x - 6, b - 5], [x + 8, b - 5]], 2.4, '#fff0c0', 1); glow(x, b - 10, '#ffa045', 60, 0.4); b -= 26; }
  flat([[x - g * 1.35, b], [x - g * 0.4, b - k * 0.45], [x, b - k], [x + g * 0.42, b - k * 0.45], [x + g * 1.35, b]], '#45506a'); flat([[x - g * 1.35, b], [x - g * 0.4, b - k * 0.45], [x, b - k], [x - g * 0.12, b - k * 0.4], [x - g * 0.42, b]], '#e8b074'); ink([[x, b - k + 2], [x, b - k - 12]], 2, INK, 1);
}
// Back row stands against his beard and robe, then each ledge in front of it
const row = (o: number, list: number[][]) => { for (const [x, w, h, k, s, d, t] of list) if (w < 0) tower(x, topAt(x) + o + 3, -w, h, k, d === 2); else house({ x, y: topAt(x) + o + 2, w, h, k, s, d: d as 1 | -1, t }); };
row(-2, [[944, 26, 19, 21, 30, 1, 0.3], [1546, 28, 20, 24, 34, -1, 0.7], [1012, 30, 24, 27, 34, 1, 0.2], [1462, 30, 24, 25, 40, -1, 0.5], [1500, -20, 62, 44, 0, 1, 0], [1392, 27, 22, 26, 36, 1, 0.6], [1066, -19, 70, 46, 0, 1, 0], [1100, 28, 26, 25, 36, 1, 0.1], [1160, 32, 30, 32, 34, -1, 0.4], [1340, 34, 26, 30, 38, -1, 0.3], [1214, 26, 26, 24, 26, 1, 0.5], [1276, -34, 116, 74, 0, 2, 0], [1308, 27, 24, 24, 30, 1, 0.2], [1236, 30, 22, 28, 20, -1, 0.1]]);
row(33, [[964, 25, 17, 21, 28, 1, 0.5], [1604, 26, 18, 22, 32, -1, 0.8], [1030, 28, 20, 25, 34, 1, 0.3], [1526, 30, 21, 26, 34, -1, 0.4], [1092, 25, 19, 22, 28, -1, 0.6], [1450, 27, 20, 25, 34, 1, 0.7], [1142, 32, 22, 28, 36, 1, 0.1], [1396, 31, 22, 27, 40, -1, 0.3], [1216, 27, 20, 24, 30, 1, 0.4], [1318, 26, 19, 24, 30, 1, 0.5], [1262, 34, 24, 31, 22, -1, 0.2]]);
row(75, [[1012, 27, 17, 22, 30, 1, 0.6], [1552, 28, 18, 24, 34, -1, 0.7], [1086, 31, 20, 27, 32, 1, 0.3], [1478, 32, 21, 28, 38, -1, 0.5], [1160, 26, 18, 23, 28, -1, 0.5], [1414, 26, 18, 22, 28, 1, 0.6], [1214, 33, 22, 28, 38, 1, 0.2], [1338, 34, 22, 30, 40, -1, 0.4], [1292, -18, 46, 34, 0, 1, 0]]);

/* ---------- His other hand, laid down as a ramp ---------- */
for (const [k, j, e, w] of [[[724, 974], [664, 1012], [636, 1124], 42], [[766, 994], [710, 1040], [686, 1142], 45], [[808, 1012], [758, 1062], [738, 1152], 44], [[850, 1026], [808, 1076], [794, 1156], 39]] as [Pt, Pt, Pt, number][]) {
  // Two planes to a finger: the first joint faces the flame, the rest drops into its own shade
  const mid: Mark = [mix(j[0], e[0], 0.45) - 6, mix(j[1], e[1], 0.45)], c: Mark[] = [k, [mix(k[0], j[0], 0.55), mix(k[1], j[1], 0.5) - 4], j, mid, e];
  ribbon(c, [w, w + 7, w + 7, w * 0.92 + 6, w * 0.8 + 6], INK); const f = ribbon(c, [w * 0.9, w, w, w * 0.9, w * 0.76], '#2b2a3a');
  brushIn(f, { n: 80, w: [4, 11], len: [20, 60], dir: along([c]), color: (x, y) => { const d = (y - j[1]) / 60 + (x - j[0]) / 90; return d < 0.0 ? undefined : blend(blend('#a06a48', '#38303e', cap(d * 0.95 + vary(0.15))), '#36485e', 0.4 * ease(1060, 1140, y) * r()); }, dry: 0.4 });
  const top = shape([[k[0] + 12, k[1] - w * 0.42], [mix(k[0], j[0], 0.5) - 8, mix(k[1], j[1], 0.5) - w * 0.46], [j[0] - w * 0.26, j[1] - w * 0.36], [j[0] - w * 0.5, j[1] + w * 0.14, 1], [j[0] - w * 0.1, j[1] + w * 0.16], [j[0] + w * 0.42, j[1] + w * 0.3, 1], [mix(k[0], j[0], 0.5) + 10, mix(k[1], j[1], 0.5) + w * 0.24], [k[0] + 22, k[1] + 8]], '#b87846');
  brushIn(top, { n: 34, w: [4, 10], len: [16, 44], dir: along([[k, j]]), color: (x, y) => blend('#eab068', '#96603f', cap(((x - j[0]) * 0.4 + (y - j[1]) * 0.9 + 26) / 40 + vary(0.2))), dry: 0.35 });
  ink([[k[0] + 6, k[1] - w * 0.44], [mix(k[0], j[0], 0.5) - 9, mix(k[1], j[1], 0.5) - w * 0.47], [j[0] - w * 0.3, j[1] - w * 0.34], [j[0] - w * 0.5, j[1] + w * 0.12]], 4, '#ffd08a', 0.7);
  ink([[j[0] - w * 0.46, j[1] + w * 0.2], [mid[0] - w * 0.4, mid[1]], [e[0] - w * 0.34, e[1] - 14]], 4.4, '#e39f5c', 0.4);
  for (let i = 0; i < 16; i++) { const o = vary(0.4), l = 10 + 26 * r(), x = j[0] + o * w - 2, y = j[1] + w * (0.12 + o * 0.12); dab([[x, y], [x - l * 0.2, y + l * 0.5], [x - l * 0.32, y + l]], jitter(blend('#c98a54', '#6d4a44', cap(0.3 + o + vary(0.25))), 8), 3 + 5 * r(), 'bristle', 0.55, 0.8); }
  ink([[j[0] - w * 0.36, j[1] - w * 0.06], [j[0] - w * 0.04, j[1] + w * 0.06], [j[0] + w * 0.28, j[1] + w * 0.06]], 2.8, '#7c4a34'); ink([[j[0] - w * 0.28, j[1] - w * 0.18], [j[0] + w * 0.02, j[1] - w * 0.07], [j[0] + w * 0.24, j[1] - w * 0.08]], 2, '#8f5a3c');
}
// The back of the hand goes on last, a knuckle over the root of each finger
const slab = shape([[884, 916], [850, 911], [796, 912], [748, 928], [712, 950], [700, 968], [708, 984], [726, 984], [746, 992], [766, 1007], [788, 1012], [808, 1026], [830, 1031], [848, 1043], [866, 1046], [888, 1038]], '#6d4a41');
brushIn(slab, { n: 190, w: [6, 16], len: [26, 80], dir: along([[[900, 936], [800, 936], [712, 972]], [[900, 1000], [840, 1010], [790, 1020]]]), color: (x, y) => blend('#dc9d5c', '#33293a', cap((y - 912 - Math.max(0, 820 - x) * 0.5) / 92 + vary(0.12))), dry: 0.3 });
ink([[702, 970], [710, 985], [727, 985], [747, 993], [767, 1008], [789, 1013], [809, 1027], [831, 1032], [849, 1044]], 3.6, '#2a1a24', 0.8);
for (const [x, y] of [[722, 966], [762, 988], [806, 1008], [850, 1024]]) { ink([[x - 14, y + 6], [x - 4, y - 7], [x + 14, y - 5]], 5, '#efb572', 0.8); ink([[x + 12, y - 2], [x + 50, y - 18], [x + 88, y - 26]], 5, '#40272d', 0.4); }
ink([[900, 918], [850, 910], [796, 911], [748, 927], [710, 950]], 5, '#ffc67e', 0.8);
// Cuff
ribbon([[890, 906], [872, 956], [880, 1010], [902, 1056]], [10, 34, 36, 12], '#232131'); ribbon([[878, 906], [860, 956], [868, 1010], [888, 1050]], [4, 10, 9, 2], '#c98850'); ink([[896, 930], [890, 980], [900, 1030]], 5, '#11131e');

/* ---------- The near ground ---------- */
const ground = shape([[-60, 996], [70, 974], [200, 966], [330, 978], [440, 1002], [548, 1040], [650, 1086], [770, 1116], [920, 1130], [1080, 1150], [1260, 1158], [1460, 1150], [1660, 1130], [1860, 1100], [1860, 1260], [-60, 1260]], '#26344a');
brushIn(ground, { n: 900, w: [9, 26], len: [70, 220], dir: along([[[0, 985], [200, 970], [440, 1004], [640, 1084], [920, 1130], [1300, 1158], [1800, 1110]], [[0, 1120], [300, 1110], [700, 1170], [1300, 1190]]]), color: (x, y) => { const e = curve([[0, 985], [200, 966], [440, 1002], [650, 1086], [920, 1130], [1260, 1158], [1800, 1110]], false, 4); let t = 1e9; for (const q of e) t = Math.min(t, Math.abs(q[0] - x) < 60 ? y - q[1] : 1e9); const v = cap(t / 170 + (wander(x / 130, y / 22) - 0.5) * 0.7); return ramp(v, blend('#7d8390', '#c08a60', Math.exp(-(((x - 620) / 300) ** 2)) * 0.9), '#4a5a72', '#2b3a52', '#1a2436', '#111827'); }, dry: 0.35, jit: 5 });
ink([[340, 980], [440, 1002], [548, 1040], [650, 1086]], 6, '#f0b06a', 0.8); ink([[-20, 990], [70, 974], [200, 966], [330, 978]], 4, '#93a0ac', 0.8);

/* ---------- The hauler ---------- */
{
  const fx = 356, fy = 986, u = 196, P = (a: number, b: number): Mark => [fx + a * u, fy - b * u], Z = (p: number[][], c: string) => shape(p.map(([a, b, k]) => [...P(a, b).slice(0, 2), k] as unknown as Mark), c), K = (p: number[][], w: number, c: string, press = 0.7) => ink(p.map(([a, b]) => P(a, b)), w, c, press);
  // Shadows thrown back toward us
  shape([[352, 990], [300, 1010], [210, 1062], [120, 1130], [170, 1134], [270, 1072], [352, 1016], [392, 994]], '#152033'); shape([[60, 986], [200, 984], [150, 1010], [60, 1060], [-40, 1104], [-60, 1040]], '#152033');
  // Tracks behind the sled
  for (const o of [0, 26]) ink([[-20, 1006 + o], [40, 994 + o * 0.6], [110, 988 + o * 0.4]], 5, '#152033', 0.9);
  // Sled
  K([[-1.52, 0.2], [-1.56, 0.08], [-1.44, 0.015], [-1.1, 0.0], [-0.72, 0.012], [-0.58, 0.07], [-0.55, 0.19]], 9, INK, 0.95); for (const a of [-1.36, -1.06, -0.76]) K([[a, 0.0], [a + 0.01, 0.13]], 8, INK, 0.95); Z([[-1.52, 0.125, 1], [-0.56, 0.135, 1], [-0.56, 0.175, 1], [-1.52, 0.165, 1]], '#2a1d22'); K([[-1.5, 0.172], [-1.0, 0.18], [-0.57, 0.182]], 3, '#c98447', 0.95);
  // What he lost today: stubs and slabs of old wax
  const chunk = (a: number, b: number, w: number, h: number, lean: number, l: number) => { const L = a - w / 2, R = a + w / 2, T = b + h, q = lean; Z([[L, b, 1], [L - 0.012 + q * 0.4, b + h * 0.5], [L + q, T - 0.02], [L + w * 0.2 + q, T + 0.035], [L + w * 0.42 + q, T - 0.012], [L + w * 0.66 + q, T + 0.02], [R + q, T - 0.03], [R + 0.012 + q * 0.4, b + h * 0.45], [R, b, 1]], INK); Z([[L + 0.012, b + 0.006, 1], [L + 0.002 + q * 0.4, b + h * 0.5], [L + 0.014 + q, T - 0.03], [L + w * 0.2 + q, T + 0.02], [L + w * 0.42 + q, T - 0.026], [L + w * 0.66 + q, T + 0.006], [R - 0.012 + q, T - 0.04], [R - 0.002 + q * 0.4, b + h * 0.45], [R - 0.012, b + 0.006, 1]], '#56647a'); Z([[R - w * 0.36, b + 0.008, 1], [R - w * 0.3 + q * 0.5, b + h * 0.5], [R - w * 0.42 + q, T - 0.024], [R - w * 0.3 + q, T + 0.002], [R - 0.014 + q, T - 0.042], [R - 0.004 + q * 0.4, b + h * 0.45], [R - 0.014, b + 0.008, 1]], blend('#d8955a', '#9a6c56', l)); K([[R - 0.02, b + 0.02], [R - 0.012 + q * 0.4, b + h * 0.5], [R - 0.024 + q, T - 0.05]], 5, '#ffcf8a'); for (let i = 0; i < 3; i++) { const p = P(L + w * (0.1 + 0.28 * i) + q, T - 0.03); drip(p[0], p[1], u * h * (0.25 + 0.4 * r()), 6, i < 2 ? '#7d8a9c' : '#edb072', i < 2 ? '#414d63' : '#a4683f', false); } };
  chunk(-1.36, 0.18, 0.2, 0.34, -0.03, 0.6); chunk(-0.78, 0.18, 0.2, 0.25, 0.04, 0.0); chunk(-1.09, 0.18, 0.25, 0.52, 0.01, 0.2); chunk(-1.22, 0.18, 0.16, 0.16, -0.01, 0.6); chunk(-0.92, 0.18, 0.2, 0.13, 0.01, 0.3);
  for (const p of [[[-1.5, 0.15], [-1.47, 0.36], [-1.43, 0.52], [-1.3, 0.6], [-1.18, 0.7], [-1.08, 0.715], [-0.97, 0.69], [-0.86, 0.54], [-0.72, 0.42], [-0.62, 0.15]], [[-1.38, 0.15], [-1.22, 0.33], [-1.08, 0.41], [-0.96, 0.4], [-0.8, 0.28], [-0.66, 0.15]]]) { K(p, 6, '#120d14', 1); K(p.map(([a, b]) => [a, b + 0.006]), 2.2, '#8a6a4e', 1); }
  K([[-0.55, 0.17], [-0.38, 0.32], [-0.2, 0.58], [-0.1, 0.7]], 4.4, '#130f18', 0.9); K([[-0.55, 0.14], [-0.36, 0.25], [-0.14, 0.44], [0.0, 0.58]], 4.4, '#130f18', 0.9);
  // Legs, driving against the load
  Z([[-0.12, 0.42], [0.04, 0.42], [-0.06, 0.24], [-0.17, 0.11], [-0.2, 0.05], [-0.12, 0.0], [-0.13, -0.025], [-0.29, -0.012], [-0.28, 0.06], [-0.22, 0.2]], '#0f111c'); Z([[0.02, 0.42], [0.2, 0.4], [0.22, 0.26], [0.2, 0.1], [0.3, 0.035], [0.31, -0.005], [0.12, -0.012], [0.1, 0.1], [0.1, 0.24]], '#141725'); K([[0.2, 0.36], [0.225, 0.24], [0.21, 0.1], [0.3, 0.045]], 4, '#c47c47');
  // Cloak, torn, thrown ahead by the wind
  Z([[0.1, 0.78], [0.26, 0.66], [0.42, 0.6], [0.6, 0.62], [0.8, 0.7, 1], [0.7, 0.58], [0.76, 0.53, 1], [0.6, 0.49], [0.62, 0.42, 1], [0.44, 0.4], [0.28, 0.32], [0.1, 0.36]], '#1a1d2c'); K([[0.24, 0.67], [0.42, 0.61], [0.6, 0.63], [0.78, 0.695]], 6, '#f0aa62'); K([[0.2, 0.56], [0.4, 0.51], [0.62, 0.53]], 5, '#2d3146'); K([[0.18, 0.46], [0.36, 0.44], [0.54, 0.47]], 4, '#0c0e18'); K([[0.46, 0.41], [0.6, 0.435]], 3, '#8f5a40');
  Z([[0.02, 0.88], [-0.1, 0.85], [-0.18, 0.76], [-0.21, 0.62], [-0.2, 0.46], [-0.25, 0.32], [-0.31, 0.2, 1], [-0.22, 0.23], [-0.18, 0.17, 1], [-0.1, 0.25], [-0.02, 0.2, 1], [0.05, 0.28], [0.15, 0.25, 1], [0.22, 0.36], [0.24, 0.52], [0.25, 0.68], [0.2, 0.8], [0.12, 0.87]], '#161925');
  for (const p of [[[-0.15, 0.72], [-0.17, 0.5], [-0.25, 0.26]], [[-0.06, 0.4], [-0.1, 0.32], [-0.12, 0.25]], [[0.08, 0.42], [0.08, 0.34], [0.06, 0.29]], [[0.17, 0.62], [0.16, 0.46], [0.17, 0.32]]]) { K(p, 7, '#262b3e'); K(p.map(([a, b]) => [a + 0.025, b]), 5, '#0b0d17'); }
  // Mantle and hood, head down into the pull
  Z([[-0.16, 0.8], [-0.08, 0.88], [0.04, 0.9], [0.17, 0.87], [0.27, 0.78], [0.24, 0.68], [0.12, 0.64], [-0.04, 0.65], [-0.17, 0.7]], '#1f2333'); K([[0.05, 0.9], [0.17, 0.875], [0.275, 0.785], [0.25, 0.69]], 6, '#ffbe75'); K([[-0.12, 0.76], [0.0, 0.7], [0.14, 0.7]], 4, '#0d0f1a');
  Z([[0.04, 0.86], [-0.02, 0.9], [-0.09, 0.93, 1], [-0.01, 0.985], [0.07, 1.05], [0.16, 1.075], [0.235, 1.03], [0.27, 0.955], [0.285, 0.9, 1], [0.24, 0.87], [0.14, 0.84]], '#171a28'); K([[-0.075, 0.935], [0.0, 0.99], [0.08, 1.055], [0.16, 1.08], [0.238, 1.035], [0.275, 0.955]], 6, '#ffcf8e'); K([[0.02, 0.97], [0.08, 0.93], [0.12, 0.87]], 5, '#2c3148'); K([[0.12, 1.02], [0.17, 0.95], [0.18, 0.88]], 6, '#0b0d17'); K([[0.2, 1.0], [0.235, 0.94], [0.235, 0.89]], 4, '#8a5a44');
  // A new wick for him, coiled over one shoulder
  for (const [A, B, lean, w, c] of [[0.115, 0.235, 0.0, 7, '#5f554f'], [0.08, 0.2, 0.03, 7, '#85755f'], [0.095, 0.215, -0.02, 6.4, '#a08d72']] as [number, number, number, number, string][]) { const q: number[][] = []; for (let j = 0; j <= 20; j++) { const a = (j / 20) * 6.283; q.push([-0.09 + A * Math.sin(2 * a) * (Math.cos(a) < 0 ? 1.15 : 0.8) - lean * Math.cos(a) + 0.03 * Math.cos(a), 0.585 + B * Math.cos(a)]); } K(q, w + 4, '#0d0b13', 1); K(q, w, c, 1); for (let j = 0; j < q.length - 1; j++) for (const e of [0.2, 0.7]) { const x = mix(q[j][0], q[j + 1][0], e), y = mix(q[j][1], q[j + 1][1], e), l = cap((x + 0.1) * 5 + (y - 0.5) * 1.6); K([[x - 0.012, y - 0.01], [x + 0.012, y + 0.014]], 2.4, blend('#3a323c', '#ffdca4', l), 1); } }
  for (let i = 0; i < 4; i++) { const y = 0.555 + i * 0.02; K([[-0.15, y - 0.006], [-0.09, y + 0.012], [-0.03, y + 0.004]], 6, '#0d0b13', 1); K([[-0.145, y - 0.004], [-0.09, y + 0.013], [-0.036, y + 0.006]], 3, blend('#85755f', '#ffd9a0', i * 0.15), 1); }
  K([[-0.09, 0.8], [-0.02, 0.86], [0.08, 0.84]], 5, '#85755f', 1);
  K([[0.02, 0.4], [0.06, 0.33], [0.04, 0.22], [0.075, 0.14]], 6, '#100d16', 0.9); K([[0.02, 0.4], [0.06, 0.33], [0.04, 0.22], [0.075, 0.14]], 3.6, '#a08d72', 0.9);
  // Lighting pole
  K([[0.37, -0.02], [0.4, 0.7], [0.46, 1.5]], 7, INK, 1); K([[0.382, 0.0], [0.412, 0.7], [0.47, 1.5]], 2.4, '#e09a54', 1); K([[0.46, 1.48], [0.48, 1.6], [0.56, 1.63], [0.62, 1.56], [0.6, 1.49]], 5.5, INK, 0.9); K([[0.49, 1.61], [0.56, 1.645], [0.625, 1.575]], 2.4, '#ffc27a', 0.9);
  Z([[0.16, 0.8], [0.28, 0.76], [0.42, 0.8], [0.45, 0.73], [0.36, 0.67], [0.22, 0.66]], '#1b1e2d'); Z([[0.38, 0.81], [0.45, 0.81], [0.46, 0.72], [0.39, 0.71]], '#0e0f19'); K([[0.26, 0.775], [0.38, 0.81], [0.46, 0.8], [0.465, 0.73]], 4.4, '#ffbe75');
}

/* ---------- The night shift ---------- */
const soul = (x: number, y: number, h: number, coat: string, light = '#ffbe75', lamp = 0, load = 0) => {
  shape([[x - h * 0.2, y], [x - h * 0.17, y - h * 0.5], [x - h * 0.1, y - h * 0.76], [x + h * 0.1, y - h * 0.76], [x + h * 0.19, y - h * 0.45], [x + h * 0.2, y]], coat); shape([[x - h * 0.12, y - h * 0.74], [x - h * 0.1, y - h * 0.94], [x + h * 0.02, y - h * 1.04], [x + h * 0.13, y - h * 0.92], [x + h * 0.12, y - h * 0.74]], coat);
  ink([[x - h * 0.1, y - h * 0.96], [x + h * 0.02, y - h * 1.05], [x + h * 0.13, y - h * 0.94]], h * 0.09, light, 0.9); ink([[x - h * 0.18, y - h * 0.5], [x - h * 0.11, y - h * 0.76]], h * 0.08, light, 0.9);
  if (load) shape([[x - h * 0.34, y - h * 0.42], [x - h * 0.36, y - h * 0.78], [x - h * 0.1, y - h * 0.84], [x - h * 0.08, y - h * 0.42]], '#e9c18a');
  if (lamp) { const u = x + lamp * h * 0.42, v = y - h * 0.5; ink([[x + lamp * h * 0.1, y - h * 0.62], [u, v - h * 0.08]], 1.8, coat, 1); glow(u, v, '#ff9a40', h * 3, 0.42); shape([[u - 2, v - 3], [u + 2, v - 3], [u + 2.4, v + 3], [u - 2.4, v + 3]], '#ffe6ae'); }
};
const ladder = (p: Mark[], w: number, c: string, light: string) => { const q = curve(p, false, 16); for (const s of [-1, 1]) { ink(p.map(([a, b]) => [a + (s * w) / 2, b] as Mark), 3.6, c, 1); ink(p.map(([a, b]) => [a + (s * w) / 2 - 1, b] as Mark), 1.3, light, 1); } let d = 0; for (let i = 1; i < q.length; i++) { d += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); if (d > 7.5) { d = 0; ink([[q[i][0] - w / 2, q[i][1]], [q[i][0], q[i][1] + 0.8], [q[i][0] + w / 2, q[i][1]]], 2, light, 1); } } };
ladder([[1362, 492], [1318, 420], [1270, 340], [1232, 268]], 11, '#1a0f14', '#d58a48');
ladder([[1508, 806], [1486, 730], [1468, 660], [1452, 592]], 10, '#120d16', '#b5743f');
for (const [x, y, l] of [[1340, 462, 1], [1296, 390, 0], [1250, 306, 1]]) soul(x, y, 21, '#23151b', '#ffd08a', 0, l); soul(1476, 700, 20, '#1a1320', '#ffbe75', 0, 1); soul(1500, 786, 20, '#1a1320', '#ffbe75');
soul(1392, 480, 22, '#2a171b', '#ffd08a', 1); soul(1424, 494, 21, '#2a171b', '#ffd08a', 0, 1);
// One of them stands at the wick
soul(1088, 200, 25, '#31151a', '#fff0c0'); ink([[1096, 186], [1064, 176], [1030, 180]], 3, '#31151a', 1);
// The road up his fingers
for (const [x, y, h, l, k] of [[560, 1040, 27, 1, 0], [604, 1058, 26, 0, 1], [668, 992, 23, 1, 0], [724, 940, 22, 0, 1], [800, 912, 21, 1, 0], [850, 908, 20, 0, 0], [902, 914, 20, 1, 1]]) soul(x, y, h, '#17131d', '#ffbe75', l, k);
for (const [x, o, l] of [[985, 34, 1], [1180, 76, 1], [1240, 76, 0], [1375, 34, 0], [1384, 76, 1], [1580, 34, 1]]) soul(x, topAt(x) + o + 1, 16, '#15111a', '#ffbe75', l);

/* ---------- Snow on the wind ---------- */
for (const [p, w, l] of [[[[-40, 1000], [160, 962], [380, 968], [620, 1050]], 46, 0.3], [[[420, 1000], [640, 1070], [900, 1110], [1200, 1118]], 60, 0.32], [[[900, 1128], [1300, 1136], [1840, 1070]], 70, 0.34]] as [Mark[], number, number][]) mist(curve(p), '#7f94a3', w, l);
for (let i = 0; i < 1000; i++) {
  const x = r() * W, y = r() * H, lee = Math.exp(-(((x - 960) / 210) ** 2) - ((y - 220) / 220) ** 2) + Math.exp(-(((x - 1000) / 190) ** 2) - ((y - 480) / 170) ** 2);
  if (r() < lee * 1.3) continue;
  const a = wind(x, y) + 0.1 + vary(0.12), n = r() ** 9, l = 2 + 9 * r() ** 2 + 40 * n, c = blend(blend('#4d6377', '#b9c9d2', r() ** 1.8), '#ffcf90', near(x, y, 260));
  if (l < 5) add(`M${f1(x)} ${f1(y)}l.8 .3`, c, 1.4 + 1.6 * r(), { tip: 'round', load: 0.9, dry: 0, variation: 0 }); else dab([[x, y], [x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5], [x + Math.cos(a + 0.08) * l, y + Math.sin(a + 0.08) * l]], c, 1.1 + 0.9 * r() + 2 * n, 'round', 0.3, 0.8);
}

export const study = { title: 'The Last Candle', width: W, height: H, paper: '#182437', strokes };
