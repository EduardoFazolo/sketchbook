// The inside: hull wall, window ring, the string, the console, and what the pilot has stuck up.
import { type Pt, H, T, W, LAMP, arc, band, box, brush, cap, curve, fill, glow, hex, holed, inside, layer, lerp, line, lit, mist, mix, plane, ramp, rgb, rnd, soft, turned, vary, within, closedPath } from './kit.ts';
import { hand, plate } from './letters.ts';
import { drawBoat, viewport } from './sea.ts';
import { TAUT, now, sag } from './state.ts';

export const CREAM = '#f4e3b8', INK = '#1d1512', WAX = '#e9e4cc', WAXRED = '#ff5a3c';
// The side panels turn toward the pilot, so their outer ends drop.
export const LEFT = 672, RIGHT = 1390;
export const leftWing = (f: () => void) => within([1, -0.07, 0, 1, 0, 0.07 * LEFT], f);
export const rightWing = (f: () => void) => within([1, 0.07, 0, 1, 0, -0.07 * RIGHT], f);

// ---- on and behind the glass
export function glass() {
  layer(2);
  const edge = closedPath(viewport(2));
  // The rim shades the water next to it, and the chart lamp leaves a warm smear on the right.
  soft('mist', [...viewport(18, 60), viewport(18, 60)[0]], 130, '#02080d', 0.6, 0.1, 0, edge);
  soft('glow', curve([[1690, 250], [1716, 380], [1700, 520]], false, 6), 120, '#c9732c', 0.16, 0.1, 0.2, edge);
  soft('glow', curve([[1664, 300], [1680, 380], [1672, 450]], false, 6), 16, '#ffd08a', 0.2, 0.2, 0.2, edge);
  soft('glow', curve([[238, 220], [226, 330], [236, 460]], false, 6), 20, '#7fb7c4', 0.14, 0.2, 0.2, edge);
  // Cold glass sweats. Drops gather low on the right.
  for (let i = 0; i < 46; i++) {
    const a = rnd(), x = lerp(1380, 1690, a) + vary(20), y = 690 - 300 * a ** 3 * rnd() - rnd() * 70, r = 1.4 + rnd() * 3.4;
    if (!inside(viewport(-14), x, y)) continue;
    fill('#0a2630', arc(x, y, r, 0, 360, r * 1.15, 10)); line('#e0a765', r * 0.4, arc(x, y, r * 0.65, 10, 100, r * 0.75, 4)); line('#a9d6d6', r * 0.35, [[x - r * 0.3, y - r * 0.5], [x - r * 0.2, y - r * 0.55]]);
  }
}

// The pilot's marks. The string is tied wall to wall. As the sea squeezes the hull the walls come together and it sags.
function marks() {
  layer(3);
  const y = (d: number) => TAUT + sag(d);
  for (const d of [1000, 1500, 2000]) {
    brush([[984, y(d) + 1], [1000, y(d)], [1022, y(d) - 1]], 5, WAX, 'round', 0.9, 0.5, 0, 0.1);
    hand(String(d), 1034, y(d) + 8, 23, WAX, { w: 1.5 }, true);
  }
  hand('HULL', 926, 116, 29, WAX, { w: 1.5, align: 1 }, true);
  hand('SQUEEZE', 926, 154, 29, WAX, { w: 1.5, align: 1 }, true);
  const r = y(now.limit);
  for (const o of [0, 2.5]) brush([[806, r + 3 + o], [900, r + o * 0.5], [1010, r + 1 - o * 0.4], [1118, r - 2 + o]], 6, WAXRED, 'round', 0.95, 0.35, 0, 0.1);
  hand('2500 TURN BACK', 962, r + 41, 29, WAXRED, { w: 1.7, align: 0.5 }, true);
}
function string() {
  const drop = sag(now.depth), half = 652, y = (x: number) => { const t = Math.min(1, Math.abs(x - 960) / half); return TAUT + 26 * t + (drop) * (1 - 0.55 * t - 0.45 * t * t) - 0; };
  const pts = Array.from({ length: 61 }, (_, i): Pt => { const x = 960 - half + (i / 60) * 2 * half; return [x, y(x)]; });
  line('#1a0f0a', 5.4, pts.map(([a, b]): Pt => [a, b + 1.4]));
  pts.slice(1).forEach((p, i) => line(mix('#d9b27a', '#ffe3ac', cap((p[0] - 500) / 900)), 3.6, [pts[i], p]));
  for (let i = 0; i < 150; i++) { const x = 960 - half + 12 + (i / 150) * (2 * half - 24), v = y(x); line('#8a5c34', 0.9, [[x - 1.6, v + 1.3], [x + 1.6, v - 1.3]]); }
  // Eye bolts, knots, loose ends.
  for (const s of [-1, 1]) {
    const x = 960 + s * (half + 6), v = y(960 + s * half);
    line('#120c0a', 9, arc(x + 2, v + 3, 11)); line(s > 0 ? '#e0a050' : '#8d7a55', 6, [...arc(x, v, 11), [x + 11, v]]); line(s > 0 ? '#ffe2a4' : '#c7c2a0', 1.6, arc(x, v, 12, 200, 300));
    line('#caa069', 5, [[x - s * 10, v - 5], [x - s * 13, v + 6]]); line('#e9c78c', 2.4, curve([[x - s * 12, v + 4], [x - s * 8, v + 18], [x - s * 15, v + 30]], false, 5));
  }
  // A brass nut keeps it honest. Its middle is the reading.
  const c = y(960), hexa = (r: number): Pt[] => arc(960, c, r, 0, 300, r, 5);
  glow(960, c, 90, '#ffb14a', 0.22);
  fill('#2a1408', arc(961, c + 1.5, 14, 0, 300, 14, 5)); fill('#c98a35', hexa(12.5)); fill('#ffe09a', [[948, c], [953.7, c - 10.8], [966.2, c - 10.8], [963, c - 6], [956, c - 6], [952.5, c]]); fill('#7d4a19', arc(960, c, 6.6, 0, 360, 6.6, 14)); line('#ffe3ac', 3.4, [[953, c - 1], [967, c - 1]]);
}

// ---- hull wall and ring
function wall() {
  layer(1);
  const room = box(-20, -20, W + 40, H + 40), hole = viewport(16);
  plane(room, '#626a60', { holes: [hole], step: 17, w: 24, len: 80, dir: 90, facing: () => 0.8 });
  // Frames of the pressure hull behind the ring.
  for (const x of [196, 1724]) { fill(lit('#33403d', x, 60, 0.5), box(x - 16, -10, 44, 150)); plane(box(x - 20, -10, 34, 150), '#6f7f73', { step: 11, w: 12, len: 60, dir: 90 }); for (let y = 24; y < 130; y += 44) rivet(x - 3, y, 5); }
  // Pipes down both walls.
  pipe([[1868, -20], [1868, 250], [1882, 300], [1882, 470]], 26, '#8c5a35'); pipe([[1826, 150], [1836, 260], [1836, 560]], 15, '#6b7d78');
  pipe([[34, 250], [34, 520], [60, 580], [60, 800]], 24, '#8c5a35'); pipe([[92, 230], [92, 480], [112, 540], [112, 800]], 14, '#6b7d78');
  for (const [x, y] of [[1868, 190], [1882, 420], [34, 330], [60, 640]]) { fill(lit('#3b3a34', x, y), box(x - 19, y - 9, 38, 18, 4)); brush([[x - 15, y - 4], [x + 15, y - 4]], 6, lit('#b9a37b', x, y, 1.2), 'flat', 0.9, 0.3); }
}
export function rivet(x: number, y: number, r: number) {
  const p = T([x, y]), a = Math.atan2(LAMP[1] - p[1], LAMP[0] - p[0]);
  fill(lit('#1d2322', p[0], p[1], 0.5), arc(x - Math.cos(a) * r * 0.35, y - Math.sin(a) * r * 0.35 + 1, r * 1.25, 0, 360, r * 1.25, 14));
  fill(lit('#7f8a7c', p[0], p[1], 0.9), arc(x, y, r, 0, 360, r, 14));
  fill(lit('#efe6cc', p[0], p[1], 1.4), arc(x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.35 - 0.6, r * 0.42, 0, 360, r * 0.42, 9));
}
function pipe(p: Pt[], w: number, base: string) {
  const c = curve(p, false, 10);
  soft('mist', c.map(([x, y]): Pt => [x - w * 0.5, y + 4]), w * 2, '#0c0f10', 0.5);
  for (const [off, k, u] of [[0, 0.45, 1], [0.12, 0.8, 0.62], [0.2, 1.25, 0.3], [0.24, 1.9, 0.1]]) for (let i = 0; i + 4 < c.length; i += 3) { const s = c.slice(i, i + 6).map(([x, y]): Pt => [x + w * off * (x > 960 ? -1 : 1), y]); brush(s, w * u, lit(base, s[0][0], s[0][1], k), 'flat', 0.95, 0.15, 0.05, 0.12); }
}
function ring() {
  const outer = viewport(50), rim = viewport(8), lip = viewport(0);
  soft('mist', [...viewport(60, 80), viewport(60, 80)[0]].map(([x, y]): Pt => [x - 4, y + 6]), 56, '#0a0c0d', 0.55);
  holed('#1a2120', outer, lip);
  const N = 180, o = viewport(0, N);
  for (let row = 0; row < 7; row++) {
    const g = 11 + row * 6, p = viewport(g, N);
    for (let i = 0; i < N; i += 3) {
      const s = Array.from({ length: 8 }, (_, k) => p[(i + k + row) % N]), m = s[4], n = o[(i + 4 + row) % N], a = Math.atan2(m[1] - n[1], m[0] - n[0]);
      // Rounded section: the inner half leans to the window, the outer half to the room.
      const tilt = (row - 3) / 3, to = Math.atan2(LAMP[1] - m[1], LAMP[0] - m[0]), face = 0.7 + 0.5 * tilt * Math.cos(a - to) + 0.14 * (1 - Math.abs(tilt));
      let c = lit('#90a18f', m[0], m[1], cap(face, 0.2, 1.4));
      if (row < 2) c = mix(c, '#3f8184', 0.34 * Math.exp(-(((m[0] - 760) / 560) ** 2)));
      if (rnd() < 0.05) c = mix(c, '#6b3b1f', 0.5);
      brush(s, 8.5, c, 'flat', 0.92, 0.25, 0.06, 0.16);
    }
  }
  holed('#0b1214', rim, lip);
  const inner = viewport(1, N);
  for (let i = 0; i < N; i += 2) { const m = inner[i], low = cap((m[1] - 330) / 380); line(mix('#12343c', '#6fb9b2', low * Math.exp(-(((m[0] - 780) / 420) ** 2)) * 0.9), 2, [inner[i], inner[(i + 1) % N], inner[(i + 2) % N]]); }
  const bolts = viewport(31, 36);
  bolts.forEach(([x, y]) => { if (y < 735) rivet(x, y, 7.5); });
}

// ---- console
function console_() {
  const lipY = 744;
  soft('mist', [[-20, 800], [300, 770], [672, 742], [1390, 742], [1700, 760], [1940, 785]], 70, '#070a0b', 0.7);
  leftWing(() => slab([[-30, lipY], [LEFT, lipY], [LEFT, 1130], [-30, 1130]], 1.0));
  rightWing(() => slab([[RIGHT, lipY], [W + 30, lipY], [W + 30, 1130], [RIGHT, 1130]], 0.95));
  slab([[LEFT, lipY], [RIGHT, lipY], [RIGHT, 1100], [LEFT, 1100]], 1);
  leftWing(() => { rivet(656, 776, 6); rivet(348, 776, 6); });
  for (const [x, v] of [[1372, 770], [1372, 1060], [1140, 770], [796, 1062]]) rivet(x, v, 5.5);
  for (const x of [LEFT, RIGHT]) { line('#0d1110', 5, [[x, lipY + 3], [x, 1090]]); line(lit('#c8c3a4', x + 5, 900, 1), 1.5, [[x + 4, lipY + 14], [x + 4, 1090]]); }
}
function slab(p: Pt[], k: number) {
  const x0 = p[0][0], x1 = p[1][0], y = p[0][1];
  plane(p, '#7c7f6b', { step: 14, w: 26, len: 46, dir: -24, dry: 0.12, vari: 0.03, wear: 0.05, facing: (_, v) => k * (0.98 - 0.22 * cap((v - y) / 340)) });
  // Rolled front edge.
  for (const [o, w, f] of [[1, 20, 0.45], [-3, 11, 1.15], [-6, 4, 1.9]]) for (let x = x0; x < x1; x += 60) { const a = Math.min(x1, x + 84), q = T([x, y]); brush([[x, y + o], [(x + a) / 2, y + o + vary(0.5)], [a, y + o]], w, lit('#8c9c8a', q[0], q[1], f), 'flat', 0.95, 0.15, 0.05, 0.12); }
  soft('mist', [[x0, y + 18], [x1, y + 18]], 18, '#0b0e0d', 0.4);
}

// ---- paper and tape
export function sheet(x: number, y: number, w: number, h: number, base: string, k = 1) {
  soft('mist', [[x + 6, y + h + 2], [x + w - 6, y + h + 2]], 26, '#080706', 0.6); soft('mist', [[x - 1, y + 10], [x - 1, y + h - 6]], 20, '#080706', 0.5);
  plane(box(x, y, w, h), base, { step: 13, w: 18, len: 70, dir: 4, facing: () => k, wear: 0.05, vari: 0.06, dry: 0.45 });
}
export function tape(x: number, y: number, w: number, h: number, deg: number, base = '#d8c18a', k = 1) {
  turned(x, y, deg, () => {
    const l = -w / 2, t = -h / 2, zig = (s: number): Pt[] => Array.from({ length: 5 }, (_, i): Pt => [s * w / 2 + (i % 2 ? 2 : -1) * s, t + (i / 4) * h * 1]);
    const q = T([0, 0]);
    fill(lit('#17120e', q[0], q[1], 0.4), box(l - 1, t + 3, w + 2, h));
    fill(lit(base, q[0], q[1], k), [...zig(-1).reverse(), ...zig(1)]);
    for (let i = 0; i < w / 14; i++) brush([[l + 4 + rnd() * (w - 26), vary(h * 0.32)], [l + 18 + rnd() * (w - 26), vary(h * 0.32)]], h * 0.24, lit(base, q[0], q[1], k * (0.92 + rnd() * 0.16)), 'flat', 0.7, 0.6, 0.2, 0.08);
  });
}
function photo() {
  turned(98, 122, -5, () => {
    sheet(-74, -78, 148, 160, '#f3ead2', 2.1);
    const x = -63, y = -67, w = 126, h = 108, tone = (c: string, k = 1) => hex(rgb(c).map((v, i) => v * k * [1.0, 0.88, 0.76][i]));
    fill(tone('#8fb6bd'), box(x, y, w, h));
    for (let i = 0; i < 34; i++) { const v = y + 6 + rnd() * 62, u = x + 14 + rnd() * (w - 30); brush([[u - 10, v], [u + 12, v + vary(2)]], 9, tone(ramp((v - y) / 70, '#7fa9b8', '#a9c4bf', '#ead9b0')), 'flat', 0.8, 0.4); }
    fill(tone('#5f7f86'), box(x, y + 66, w, 12)); fill(tone('#8b7455'), box(x, y + 76, w, h - 76));
    for (let i = 0; i < 9; i++) line(tone('#6d5840'), 1, [[x + 1, y + 79 + i * 3.6], [x + w - 1, y + 79 + i * 3.6]]);
    turned(-4, y + 84, 0, () => drawBoat((b, _x, v, k) => tone(b, 0.5 + 0.62 * k + 0.08 * v), 0.5, false), 17);
    // Her pilot, waving.
    fill(tone('#2f3f55'), band([[48, y + 86], [48, y + 62]], 9)); line(tone('#2f3f55'), 3.4, [[51, y + 64], [56, y + 52], [54, y + 43]]); line(tone('#2f3f55'), 3.2, [[45, y + 65], [42, y + 76]]); fill(tone('#d79a6c'), arc(48, y + 54, 5, 0, 360, 5.6, 12)); fill(tone('#b5382c'), arc(48, y + 52, 5.6, 180, 360, 5, 8)); fill(tone('#d79a6c'), arc(54, y + 42, 2, 0, 360, 2, 8));
    hand('THE WREN', 0, 66, 15, '#1c1a24', { align: 0.5, w: 1.3 });
  });
  tape(98, 40, 70, 20, -8, '#cdb67f', 1.4);
}
function rating() {
  turned(1815, 92, 1, () => {
    fill('#0c0c0b', box(-72, -38, 146, 82, 5)); plane(box(-74, -42, 146, 82, 5), '#c39a4e', { step: 9, w: 11, len: 50, facing: (x) => 1.5 + x / 260, vari: 0.1 });
    plate('TEST DEPTH', 0, -14, 14, '#1b120b', { w: 1.6 }); plate('2500 M', 0, 24, 26, '#1b120b', { w: 1.7 });
    for (const [x, y] of [[-66, -34], [64, -34], [-66, 32], [64, 32]]) fill('#3a2512', arc(x, y, 2.6, 0, 360, 2.6, 8));
  });
}
function chartLamp() {
  const [x, y] = [1796, 610];
  const neck = curve([[1950, 380], [1900, 392], [1852, 450], [1846, 520], [1822, 566]], false, 12);
  line('#0c0c0b', 17, neck); for (let i = 0; i + 1 < neck.length; i++) { line(lit('#8a7a55', neck[i][0], neck[i][1], i % 2 ? 0.7 : 1.05), 12, [neck[i], neck[i + 1]]); line(lit('#e6cf97', neck[i][0], neck[i][1], 1), 2, [[neck[i][0] - 3, neck[i][1]], [neck[i + 1][0] - 3, neck[i + 1][1]]]); }
  turned(x, y, 24, () => {
    const cone: Pt[] = [[-20, -46], [20, -46], [34, -26], [74, 36], [-74, 36], [-34, -26]];
    fill('#0e1714', cone.map(([a, b]): Pt => [a * 1.03, b + 2]));
    for (let i = 0; i < 46; i++) { const u = vary(1), k = 0.3 + 0.9 * Math.exp(-(((u + 0.35) / 0.4) ** 2)); brush([[u * 17, -42], [u * 32, -24], [u * 66, 31]], 9, mix('#173a31', '#6ea183', k * (0.55 + rnd() * 0.3)), 'flat', 0.9, 0.25, 0.05, 0.12); }
    brush([[-12, -40], [-19, -22], [-36, 24]], 5, '#cfe6bd', 'round', 0.7, 0.5);
    fill('#fff1c4', arc(0, 36, 73, 0, 360, 13)); fill('#ffffff', arc(-4, 39, 34, 0, 360, 9)); line('#f0b45c', 3, [...arc(0, 36, 74, 0, 360, 13.5), [74, 36]]);
  });
  glow(1780, 652, 430, '#ff9a3c', 0.42, 0.1); glow(1782, 648, 170, '#ffd48a', 0.6, 0.1);
}
function mug() {
  const [x, y] = [1222, 743];
  turned(x, y, 0, () => {
    line('#0e1b22', 9, arc(-36, -26, 15, 80, 290, 17)); line(lit('#c9d3cc', x - 40, y - 26, 0.9), 6, arc(-36, -26, 15, 80, 290, 17));
    const body: Pt[] = [[-34, -58], [34, -58], [31, 0], [-31, 0]];
    fill(lit('#7d8c8c', x, y, 0.5), body);
    for (let i = 0; i < 40; i++) { const u = vary(0.95); brush([[u * 32, -55], [u * 29.5, -3]], 6, lit(i % 9 ? '#dfe0cf' : '#b9c3bb', x + u * 30, y - 30, 0.55 + 0.95 * cap(u * 0.8 + 0.42) ** 1.4), 'flat', 0.9, 0.25, 0.05, 0.08); }
    fill('#111d24', arc(0, -58, 34, 0, 360, 8)); fill('#3a1c0e', arc(0, -56, 30, 0, 360, 6)); line('#27406b', 3.4, [...arc(0, -58, 34, 0, 360, 8), [34, -58]]); line('#ffcf8c', 1.4, arc(0, -58, 34, 10, 70, 8));
  });
  for (const [o, s] of [[-8, 1], [9, -1]]) soft('mist', curve([[x + o, 672], [x + o + 9 * s, 648], [x + o - 7 * s, 622], [x + o + 8 * s, 590]], false, 6), 17, '#a9c3bd', 0.2, 0.2, 0.5);
}

export function cabin() { wall(); marks(); ring(); layer(3); string(); photo(); rating(); layer(2); mug(); console_(); }
export function finish() { layer(3); chartLamp(); }
