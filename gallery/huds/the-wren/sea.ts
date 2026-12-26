// Outside the glass. Metres: x right, y up from the floor, z ahead of the pilot.
// The lost boat sits 18.0 m away and 12 degrees left of the bow, as the sonar says.
import { type Pt, W, arc, band, box, brush, cap, curve, ease, fill, glow, hex, inside, layer, lerp, line, mist, rad, ramp, rgb, rnd, soft, turned, vary, within } from './kit.ts';
import { plate } from './letters.ts';

export const FOCAL = 1071, EYE = 3, HORIZON = 404, RANGE = 18, OFF = -12;
const SX = RANGE * Math.sin(OFF * rad), SZ = RANGE * Math.cos(OFF * rad);
export const see = (x: number, y: number, z: number): Pt => [W / 2 + (FOCAL * x) / z, HORIZON + (FOCAL * (EYE - y)) / z];
const WREN = see(SX, 0, SZ);

// The window: a wide, soft-cornered viewport.
export const VIEW = { cx: 960, cy: 372, rx: 792, ry: 348, n: 3.5 };
export const viewport = (grow = 0, n = 180): Pt[] => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), p = 2 / VIEW.n;
  return [VIEW.cx + (VIEW.rx + grow) * Math.sign(c) * Math.abs(c) ** p, VIEW.cy + (VIEW.ry + grow) * Math.sign(s) * Math.abs(s) ** p];
});

// Two headlights cross on the wreck. Light falls off with distance and sideways from the aim.
const beam = (x: number, z: number) => {
  const aim = (SX / SZ) * z, wide = 2.1 + z * 0.17;
  return Math.exp(-(((x - aim) / wide) ** 2)) * Math.exp(-(((z - 16) / 9) ** 2)) * 1.05 + 0.1 * Math.exp(-z / 14);
};
// The dead boat's own lamp warms what is close to it.
const ember = (x: number, z: number, y = 0) => 0.95 / (1 + (Math.hypot(x - SX - 1.9, (z - SZ + 0.9) * 0.9, (y - 1) * 0.8) / 1.15) ** 2.6);
const under = (base: string, light: number, warm: number, z: number, tint = [0.68, 1.04, 0.96]) => {
  const b = rgb(base).map((v) => v / 255), fog = 1 - Math.exp(-Math.max(0, z - 6) / 26), k = tint, a = [0.018, 0.085, 0.12];
  const w = [1.5, 0.82, 0.26], haze = [0.02, 0.13, 0.18];
  return hex(b.map((v, i) => { const u = v * (a[i] + light * k[i] + warm * w[i]); return 255 * lerp(u, haze[i] * (0.4 + light), fog * 0.55); }));
};

export function sea() {
  layer(1);
  fill('#03121d', box(80, 0, 1760, 760));
  // Water, in long level drifts that brighten where the lamps have lit the haze.
  for (let y = 6; y < 640; y += 11) for (let x = 90; x < 1860; x += 74) {
    const px = x + vary(50), py = y + vary(8);
    const near = Math.exp(-(((px - 790) / 430) ** 2) - ((py - 440) / 205) ** 2);
    const wide = Math.exp(-(((px - 880) / 820) ** 2) - ((py - 400) / 330) ** 2);
    const col = ramp(0.12 + wide * 0.36 + near * 0.5 + vary(0.05), '#020a14', '#041a29', '#07303f', '#0f4c57', '#1f6c70', '#3a8b86');
    const L = 60 + rnd() * 90, sl = Math.sin(px / 210 + py / 90) * 9;
    brush(curve([[px - L, py + sl], [px, py - sl * 0.4], [px + L, py + sl * 0.6]], false, 4), 13 + rnd() * 14, col, 'flat', 0.85, 0.35, 0.1, 0.12);
  }
  // A far slope, just less black than the water.
  const slope: Pt[] = curve([[60, 470], [230, 452], [400, 424], [560, 440], [760, 462], [960, 470], [1130, 452], [1290, 404], [1420, 352], [1560, 336], [1700, 300], [1860, 270]], false, 6);
  fill('#041a26', [...slope, [1860, 760], [60, 760]]);
  for (let i = 0; i < 520; i++) {
    const x = 90 + rnd() * 1760, y0 = slope.find((p) => p[0] > x)?.[1] ?? 300, y = y0 + 20 + rnd() * 180;
    const fall = (slope.find((p) => p[0] > x + 30)?.[1] ?? y0) - (slope.find((p) => p[0] > x - 30)?.[1] ?? y0);
    brush([[x - 24, y - fall * 0.4], [x + 24, y + fall * 0.4 + vary(4)]], 9 + rnd() * 9, ramp(0.2 + 0.7 * Math.exp(-(((x - 800) / 420) ** 2)) + vary(0.15), '#020e18', '#04202d', '#0a3642'), 'flat', 0.8, 0.45, 0.1, 0.15);
  }
  mist(800, 470, 1100, '#1c6468', 0.34);
  // A chain jelly hangs in the dark to the right, lit by itself.
  const chain = curve([[1335, 236], [1392, 262], [1450, 318], [1524, 330], [1588, 296], [1640, 312]], false, 12);
  soft('glow', chain, 30, '#2a7fd0', 0.2);
  chain.forEach((p, i) => { if (i % 3 === 0) glow(p[0], p[1], 9 + 5 * Math.sin(i), '#8fd8ff', 0.75, 0.3); if (i % 7 === 0) line('#1c4a6c', 0.8, curve([p, [p[0] - 5, p[1] + 13], [p[0] + 3 + vary(4), p[1] + 24 + rnd() * 16]], false, 3)); });

  floor();
  layer(2);
  bones();
  dust();
}

function floor() {
  // Silt, painted far to near in dabs that lie flat and catch the lamps on their upper side.
  for (let z = 44; z > 8.6; z *= 0.972) {
    const y = see(0, 0, z)[1], gap = (FOCAL * 1.15) / z, w = Math.max(6, (FOCAL * 0.3) / z);
    for (let px = 90; px < 1840; px += Math.min(80, Math.max(26, gap * 0.8))) {
      const sx = px + vary(gap * 0.5), x = ((sx - W / 2) * z) / FOCAL, hump = 0.5 + 0.5 * Math.sin(x * 1.7 + z * 2.1) * Math.sin(z * 1.3 - x * 0.4);
      const l = beam(x, z) * (0.72 + 0.45 * hump), e = ember(x, z);
      const col = under(ramp(rnd(), '#a8a288', '#c4bb9b', '#97a08d'), l + vary(0.05) * l, e, z);
      const L = Math.min(62, gap * (0.45 + rnd() * 0.5));
      brush([[sx - L, y + 2 + vary(3)], [sx, y - hump * w * 0.25], [sx + L, y + 2 + vary(3)]], w * (0.7 + rnd() * 0.6), col, 'filbert', 0.9, 0.3, 0.1, 0.1);
    }
  }
  // Stones and small life, each with a shadow falling away from the lamps.
  for (let i = 0; i < 90; i++) {
    const z = 10.4 + rnd() * 18, x = vary(z * 0.72), [px, py] = see(x, 0, z), r = (FOCAL * (0.05 + rnd() * 0.12)) / z, l = beam(x, z), e = ember(x, z);
    fill(under('#2c3a3c', l * 0.4, e * 0.2, z), arc(px + r * 0.5, py - r * 0.1, r * 1.7, 0, 360, r * 0.4, 12));
    fill(under('#6d7468', l * 0.8, e, z), arc(px, py - r * 0.45, r, 0, 360, r * 0.66, 12));
    brush([[px - r * 0.6, py - r * 0.75], [px + r * 0.4, py - r * 0.9]], r * 0.55, under('#d0ccb0', l, e, z), 'filbert', 0.8, 0.3);
  }
}

const BONE = [0.92, 1.0, 0.9];
// ---- the whale. It came to rest on its back, so the ribs stand up like the frame of an unbuilt boat.
const TAIL: Pt = [-10.4, 21.7], HEAD: Pt = [5, 12.9];
const spine = (t: number): Pt => [lerp(TAIL[0], HEAD[0], t), lerp(TAIL[1], HEAD[1], t)];
const across: Pt = [0.5, 0.866];
function rib(t: number, side: number, snap = 1) {
  const [x0, z0] = spine(t), tall = 1.6 + 2.75 * Math.sin(Math.PI * cap((t - 0.06) / 0.86)) ** 0.8, out = 0.8 + 1.65 * Math.sin(Math.PI * cap((t - 0.04) / 0.9));
  const pts: Pt[] = [], deep: number[] = [];
  for (let i = 0; i <= 22 * snap; i++) {
    const u = i / 22, o = out * Math.sin(0.1 + u * (side > 0 ? 2.55 : 2.3)) * side, y = tall * u ** 1.25 * (1.06 - 0.06 * u ** 4) + 0.04, x = x0 + across[0] * o * 1.25 - (side > 0 ? 0.55 : 0.3) * u ** 1.8, z = z0 + across[1] * o;
    pts.push(see(x, y, z)); deep.push(z);
    if (i === 0) deep[0] = z;
  }
  const z = deep[Math.floor(deep.length / 2)], k = FOCAL / z, wide = (u: number) => k * (0.3 - 0.15 * (u * snap) ** 1.4) * (snap < 1 || u < 0.8 ? 1 : 1 - 0.8 * ((u - 0.8) / 0.2) ** 1.6);
  const mid = pts[Math.floor(pts.length / 2)], xm = ((mid[0] - W / 2) * z) / FOCAL, l = beam(xm, z), e = ember(xm, z, 1.4) * (side > 0 ? 1.1 : 0.5);
  // Foot in the silt.
  mist(pts[0][0], pts[0][1] + 3, k * 1.1, under('#1c2a2c', l * 0.3, e * 0.3, z), 0.7);
  fill(under('#59625a', l * 0.55, e * 0.7, z), band(pts, wide));
  const strip = (off: number, w: number, base: string, lum: number, warm: number, n: number) => {
    for (let q = 0; q < n; q++) {
      const a = Math.floor(rnd() * pts.length * 0.75), b = Math.min(pts.length - 1, a + 5 + Math.floor(rnd() * 8));
      const part = pts.slice(a, b).map((p, i, s): Pt => { const g = s[Math.max(0, i - 1)], h = s[Math.min(s.length - 1, i + 1)], d = Math.hypot(h[0] - g[0], h[1] - g[1]) || 1, m = wide((a + i) / (pts.length - 1)) * off; return [p[0] - ((h[1] - g[1]) / d) * m, p[1] + ((h[0] - g[0]) / d) * m]; });
      if (part.length < 3) continue;
      const up = 1 - 0.34 * (a / pts.length);
      brush(part, w * k, under(base, lum * up * (1 + vary(0.16)), warm * (1.25 - (a / pts.length) * 0.9), z, BONE), 'round', 0.88, 0.3, 0.05, 0.12);
    }
  };
  strip(0.12, 0.09, '#d9d6b8', l * 0.86, e, 8);
  strip(-0.2, 0.06, '#efe9cb', l * 1.12, e * 0.7, 6);
  strip(0.34, 0.05, '#66756e', l * 0.4, e * 1.3, 4);
  if (snap < 1) { const p = pts.at(-1)!; fill(under('#d2ccb0', l * 0.8, e, z, BONE), [[p[0] - k * 0.11, p[1] + k * 0.05], [p[0] - k * 0.06, p[1] - k * 0.1], [p[0] - k * 0.01, p[1] - k * 0.02], [p[0] + k * 0.06, p[1] - k * 0.07], [p[0] + k * 0.1, p[1] + k * 0.03], [p[0], p[1] + k * 0.08]]); }
}
function vertebra(t: number) {
  const [x, z] = spine(t), p = see(x, 0, z), k = FOCAL / z, r = 0.2 + 0.16 * Math.sin(Math.PI * cap(t)), l = beam(x, z), e = ember(x, z);
  mist(p[0] + 4, p[1] + 2, k * r * 4, '#04141c', 0.45);
  fill(under('#6c7468', l * 0.7, e, z), band([[p[0], p[1]], [p[0] - k * 0.14, p[1] - k * r * 2.6]], (u) => k * (0.17 - 0.08 * u)));
  fill(under('#838873', l * 0.8, e, z), arc(p[0], p[1] - k * r * 0.5, k * r * 1.05, 0, 360, k * r * 0.86, 16));
  brush([[p[0] - k * r * 0.6, p[1] - k * r * 0.8], [p[0] + k * r * 0.5, p[1] - k * r]], k * r * 0.55, under('#dedabb', l, e, z), 'filbert', 0.85, 0.35);
  brush([[p[0] - k * 0.03, p[1] - k * r], [p[0] - k * 0.13, p[1] - k * r * 2.4]], k * 0.06, under('#e6e0c2', l, e, z), 'round', 0.8, 0.3);
}
function jaws() {
  // The two jawbones stand ahead of the ribs like a pair of low gates, mostly out of the light.
  for (const [x, z, long, tall, l0] of [[4.9, 15.6, 4.2, 1.75, 0.2], [4.3, 12.8, 4.9, 1.5, 0.3]]) {
    const k = FOCAL / z, at = (u: number): Pt => see(x + u * long, tall * Math.sin(Math.PI * u) ** 0.75 * (1.12 - 0.3 * u) - 0.05, z - u * 1.1), p = curve(Array.from({ length: 15 }, (_, i) => at(i / 14)), false, 4);
    const w = (u: number) => k * (0.3 - 0.19 * u + 0.1 * Math.exp(-((u / 0.09) ** 2)));
    fill(under('#59625a', l0 * 0.5, 0, z, BONE), band(p, w));
    for (let i = 0; i < 60; i++) {
      const a = Math.floor(rnd() * (p.length - 12)), o = vary(0.36), u = a / p.length;
      brush(p.slice(a, a + 12).map(([x1, y1], q): Pt => [x1, y1 + o * w((a + q) / p.length)]), w(u) * 0.28, under(o < 0 ? '#e6e2c6' : '#5f6a62', l0 * lerp(1.35, 0.5, u) * (o < 0 ? 1.15 : 0.5), 0, z, BONE), 'round', 0.88, 0.3, 0.05, 0.08);
    }
    for (const u of [0.01, 0.99]) { const q = at(u); soft('mist', [[q[0] - k * 0.5, q[1] + 8], [q[0] + k * 0.5, q[1] + 8]], k * 0.46, under('#7c8478', beam(x + u * long, z) * 0.8, 0, z), 0.9); }
  }
}

function bones() {
  for (let t = 0.02; t < 0.2; t += 0.042) vertebra(t);
  const at = Array.from({ length: 11 }, (_, i) => 0.2 + i * 0.059);
  at.forEach((t) => rib(t, 1));
  jaws();
  for (let t = 0.2; t < 0.8; t += 0.05) vertebra(t);
  boat();
  // Near side. Two are broken off where the boat came down.
  at.forEach((t, i) => rib(t, -1, [1, 1, 0.84, 0.42, 0.26, 0.2, 0.3, 0.2, 0.36, 1, 1][i]));
}

// ---- the Wren. One-man boat, same yard as ours: glass nose, hatch tower, side tank, skids.
export const hullShape = (): Pt[] => curve([[-2.45, 0.98], [-1.7, 0.42], [-0.6, 0.2], [0.7, 0.2], [1.45, 0.42], [1.62, 1.08], [1.4, 1.74], [0.7, 1.98], [-0.6, 1.94], [-1.7, 1.56]], true, 8).map(([x, y]) => [x, -y]);
// color(base, x, y, facing) decides the light, so the photo and the real boat share one drawing.
export function drawBoat(color: (base: string, x: number, y: number, k: number) => string, fine: number, lamp: boolean) {
  const px = 1 / 60.85, body = hullShape(), P = (x: number, y: number): Pt => [x, -y];
  const bar = (c: string, w: number, ...p: Pt[]) => fill(c, band(p, w));
  // Tail fins, screw and shroud.
  fill(color('#8a7a3e', -2.5, 1.4, 0.5), [P(-1.7, 1.45), P(-2.55, 2.05), P(-2.95, 2.05), P(-2.75, 1.2), P(-2.2, 0.98)]);
  fill(color('#6f6432', -2.5, 0.6, 0.36), [P(-1.7, 0.5), P(-2.6, -0.02), P(-2.95, 0.04), P(-2.7, 0.8), P(-2.2, 0.98)]);
  fill(color('#4d4a3a', -2.7, 1, 0.3), box(-3.02, -1.46, 0.36, 0.96, 0.1));
  bar(color('#b9a65c', -2.7, 1.4, 0.9), 0.07, P(-2.99, 1.38), P(-2.69, 1.42));
  // Skids.
  for (const [x0, x1] of [[-1.2, -1.3], [0.7, 0.62]]) bar(color('#5d5838', x0, 0.1, 0.45), 0.1, P(x0, 0.4), P(x1, 0.02));
  bar(color('#7c7446', -0.2, 0, 0.6), 0.11, P(-1.75, 0.03), P(1.15, 0.0), P(1.36, 0.14));
  // Tower and hatch.
  fill(color('#93823d', -0.2, 2.2, 0.6), box(-0.72, -2.42, 0.96, 0.62, 0.1));
  for (let i = 0; i < 7 * fine; i++) { const x = -0.62 + rnd() * 0.72; brush([P(x, 2.34), P(x + vary(0.04), 1.92)], 0.12, color(rnd() < 0.7 ? '#d6b652' : '#a98534', x, 2.2, 0.95 - 0.55 * ((x + 0.7) / 0.9) ** 2), 'flat', 0.85, 0.35); }
  bar(color('#e2ca72', -0.2, 2.5, 1), 0.13, P(-0.8, 2.44), P(0.3, 2.44));
  // Hull, stroke by stroke along its length.
  fill(color('#8f7c34', 0, 1, 0.5), body);
  for (let i = 0; i < 230 * fine; i++) {
    const y = 0.26 + rnd() * 1.66, h = (y - 1.08) / 0.9, L = 0.16 + rnd() * 0.42, x = -2.2 + rnd() * 3.6, sq = Math.sqrt(Math.max(0, 1 - h * h));
    if (![-1, 1].every((q) => inside(body, x + q * (L + 0.05), -y - 0.06) && inside(body, x + q * (L + 0.05), -y + 0.06))) continue;
    const k = (0.3 + 0.78 * sq) * (h > 0 ? 1.05 : 0.8 + 0.2 * (1 + h)), rust = Math.sin(x * 5.1 + 1) * Math.sin(y * 7 + x * 2);
    const base = rust > 0.72 ? '#8a4a22' : rnd() < 0.16 ? '#efd98c' : ramp(rnd(), '#d9b445', '#c49c36', '#e0c160');
    const bend = 0.1 * (x + 0.2) ** 2 * -h * 0.35;
    brush([P(x - L, y + bend), P(x, y + 0.01), P(x + L, y + bend * 0.7)], 0.1 + rnd() * 0.09, color(base, x, y, k), 'flat', 0.88, 0.32, 0.08, 0.14);
  }
  // Seams, a white band and her name.
  for (const x of [-1.32, 0.86]) line(color('#4e4522', x, 1, 0.4), 1.4 * px, curve([P(x, 0.34), P(x + 0.07, 1.05), P(x, 1.84)], false, 5));
  fill(color('#e9e2c4', -0.2, 1.4, 0.92), curve([P(-1.2, 1.18), P(0, 1.2), P(0.78, 1.18), P(0.78, 1.66), P(0, 1.7), P(-1.2, 1.66)], true, 1));
  const h = 0.32;
  within([1, 0, 0, 1, 0, 0], () => plate('WREN', -0.22, -1.27, h, color('#1c2a30', -0.2, 1.4, 0.55), { gap: 3.6, w: 2 }));
  // Ballast tank.
  fill(color('#5c5226', -0.3, 0.6, 0.4), box(-1.36, -0.94, 2.0, 0.46, 0.22));
  for (let i = 0; i < 26 * fine; i++) { const x = -1.12 + rnd() * 1.5, y = 0.56 + rnd() * 0.3; brush([P(x - 0.16, y), P(x + 0.16, y)], 0.08, color(rnd() < 0.8 ? '#cfa53a' : '#8a5324', x, y, 0.45 + (y - 0.56) * 2), 'flat', 0.85, 0.35); }
  // Glass nose.
  const g = P(1.55, 1.06);
  fill(color('#6a6136', 1.5, 1, 0.6), arc(g[0], g[1], 0.94, 0, 360, 0.94, 40));
  fill(color('#2c2c24', 1.5, 1, 0.5), arc(g[0], g[1], 0.82, 0, 360, 0.82, 40));
  if (!lamp) {
    fill('#33302a', arc(g[0], g[1], 0.77, 0, 360, 0.77, 32));
    fill('#8b8574', band(arc(g[0], g[1], 0.6, 190, 260), 0.1));
    return;
  }
  fill('#e8942c', arc(g[0], g[1], 0.77, 0, 360, 0.77, 40));
  for (let i = 0; i < 70; i++) { const a = rnd() * 360, r = 0.1 + Math.sqrt(rnd()) * 0.56, u = r / 0.7; brush(arc(g[0], g[1], r, a, a + 46, r, 5), 0.12, ramp(u + vary(0.12), '#fff2c0', '#ffd070', '#f6a339', '#c5641f'), 'round', 0.9, 0.3, 0.1, 0.12); }
  // An empty seat, a wheel and the lamp somebody left burning.
  fill('#5b2a16', curve([P(1.12, 0.42), P(1.06, 0.98), P(1.18, 1.22), P(1.4, 1.16), P(1.42, 0.78), P(1.74, 0.7), P(1.8, 0.4)], true, 4));
  fill('#6e3417', band(arc(2.0, -0.78, 0.17, 0, 360, 0.21, 16).concat([[2.17, -0.78]]), 0.045));
  line('#6e3417', 0.035, [P(1.62, 1.82), P(1.62, 1.6)]);
  fill('#fffbe6', arc(1.62, -1.47, 0.12, 0, 360, 0.15, 14));
  fill('#3c3524', band(arc(g[0], g[1], 0.8, 0, 360, 0.8, 40).concat([[g[0] + 0.8, g[1]]]), 0.07));
  fill('#ffe7a8', band(arc(g[0], g[1], 0.63, 200, 262), 0.05));
}

function boat() {
  const k = FOCAL / SZ, [bx, by] = WREN;
  // Weight in the silt.
  soft('mist', [[bx - 150, by + 10], [bx + 95, by + 14]], 46, '#04161c', 0.85, 0.2);
  turned(bx, by + 4, 4.5, () => {
    drawBoat((base, x, y, f) => {
      const l = 1.12 * f * (0.78 + 0.22 * Math.exp(-(((x - 0.2) / 1.7) ** 2)));
      return under(base, l, 0.1 * f + 0.16 * f * ease(-0.2, 1.6, x), SZ, [1.02, 0.98, 0.86]);
    }, 1, true);
    // Silt has settled on every upward face, and soft things have moved in.
    for (let i = 0; i < 34; i++) { const x = -1.75 + rnd() * 3, y = 1.56 + 0.4 * Math.sqrt(Math.max(0, 1 - ((x + 0.1) / 2.05) ** 2)); if (x > -0.78 && x < 0.3) continue; brush([[x - 0.12, -y], [x + 0.12, -y - 0.01]], 0.09, under('#b9b79c', 0.62 + vary(0.1), 0, SZ), 'filbert', 0.8, 0.4); }
    for (const [x, y, r] of [[-1.05, 2.02, 0.13], [-1.34, 1.9, 0.09], [0.14, 2.56, 0.1], [-0.52, 2.58, 0.07], [0.72, 2.06, 0.09]]) {
      fill(under('#c9b9a6', 0.7, 0, SZ), band([[x, -y + 0.12], [x, -y - r * 0.6]], r * 0.8));
      for (let a = -70; a <= 70; a += 20) line(under('#f3dfd0', 0.95, 0, SZ), 0.022, [[x, -y - r * 0.6], [x + Math.sin(a * rad) * r * 1.5, -y - r * 0.6 - Math.cos(a * rad) * r * 1.3]]);
    }
  }, k);
  const [gx, gy] = [bx + 1.62 * k, by - 0.93 * k];
  glow(gx, gy, 640, '#e8801e', 0.36, 0.1); glow(gx, gy, 250, '#ffa63c', 0.5, 0.1); glow(gx + 2, gy - 22, 60, '#fff0b8', 0.7, 0.2);
}

function dust() {
  // Headlight shafts, then snow: flecks that only shine inside them.
  for (const x of [470, 1330]) for (let i = 0; i < 3; i++) soft('mist', [[x + vary(30), 790], [lerp(x, WREN[0], 0.55), 640 + vary(12)], [WREN[0] + vary(60), 470]], 130 + i * 80, '#7fd0c4', 0.035);
  for (let i = 0; i < 430; i++) {
    const x = 150 + rnd() * 1640, y = 30 + rnd() * 670, b = Math.exp(-(((x - 780) / 390) ** 2) - ((y - 450) / 260) ** 2), r = 0.7 + rnd() ** 3 * 2.4;
    if (rnd() > 0.25 + b) continue;
    line(ramp(b * 0.9 + vary(0.2), '#164350', '#4d8c8d', '#b9d8c4', '#f0f3da'), r, [[x, y], [x + vary(1.6), y + rnd() * 2.6]]);
  }
  for (let i = 0; i < 16; i++) glow(220 + rnd() * 1480, 60 + rnd() * 620, 12 + rnd() * 26, '#8fd3cf', 0.16, 0);
}
