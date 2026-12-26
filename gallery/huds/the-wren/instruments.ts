// Every reading on the console. Angles run clockwise from three o'clock, as the canvas does.
import { type Pt, LAMP, RED, T, arc, band, box, brush, cap, closedPath, curve, fill, glow, layer, lerp, line, lit, mist, mix, plane, rad, ramp, rnd, soft, turned, vary } from './kit.ts';
import { CREAM, INK, WAXRED, leftWing, rightWing, rivet, sheet, tape } from './cabin.ts';
import { hand, plate } from './letters.ts';
import { now } from './state.ts';

const at = (cx: number, cy: number, r: number, a: number): Pt => [cx + r * Math.cos(a * rad), cy + r * Math.sin(a * rad)];
const closed = (p: Pt[]) => [...p, p[0]];

// A turned metal ring, brightest where it faces the chart lamp.
function bezel(cx: number, cy: number, r: number, w: number, base: string) {
  const q = T([cx, cy]), to = Math.atan2(LAMP[1] - q[1], LAMP[0] - q[0]) / rad;
  mist(cx - r * 0.1, cy + r * 0.09, r * 2.7, '#070808', 0.85, 0);
  fill('#0c0b0a', arc(cx, cy, r + 2));
  for (const [o, u, sign] of [[w * 0.24, w * 0.52, 1], [w * 0.76, w * 0.5, -1]]) for (let a = 0; a < 360; a += 11) {
    const c = Math.cos((a + 9 - to) * rad) * sign, spark = Math.max(0, Math.cos((a + 9 - to) * rad * 2.0)) ** 6;
    brush(arc(cx, cy, r - o, a, a + 20, r - o, 5), u, lit(base, q[0], q[1], 0.75 + 0.6 * c + 0.5 * spark), 'flat', 0.95, 0.12, 0.05, 0.1);
  }
  fill('#0a0908', arc(cx, cy, r - w));
}
// A dial face with its own small bulb at the top.
function face(cx: number, cy: number, r: number, hot: string, warm: string, edge: string) {
  fill(warm, arc(cx, cy, r));
  for (let i = 0; i < r * 1.7; i++) { const a = rnd() * 360, d = Math.sqrt(rnd()) * (r - 9), p = at(cx, cy, d, a), u = Math.hypot(p[0] - cx, p[1] - cy + r * 0.5) / (r * 1.5); brush(arc(cx, cy, Math.max(4, d), a, a + 620 / Math.max(14, d), Math.max(4, d), 4), 12, ramp(u + vary(0.05), hot, warm, edge), 'flat', 0.8, 0.35, 0.1, 0.05); }
}
const glare = (cx: number, cy: number, r: number, k = 1) => { soft('glow', arc(cx, cy, r * 0.84, -62, -14, r * 0.84, 10), r * 0.12, '#ffe9c0', 0.3 * k, 0.1); soft('glow', arc(cx, cy, r * 0.86, 150, 200, r * 0.86, 10), r * 0.1, '#7fb9c4', 0.16 * k, 0.1); };
function needle(cx: number, cy: number, a: number, L: number, back: number, w: number, color: string) {
  turned(cx + 3, cy + 5, a, () => fill('#000000', [[-back, -w * 0.7], [0, -w * 0.6], [L, -0.8], [L, 0.8], [0, w * 0.6], [-back, w * 0.7]]));
  turned(cx, cy, a, () => { fill(color, [[-back, -w * 0.8], [0, -w * 0.6], [L * 0.86, -w * 0.32], [L, 0], [L * 0.86, w * 0.32], [0, w * 0.6], [-back, w * 0.8]]); });
}
// Number wheels behind a slot.
function drums(s: string, x: number, y: number, w: number, h: number, dark = true) {
  const n = s.length;
  fill('#050505', box(x - 5, y - 5, n * w + 10, h + 10, 4)); line(lit('#d9b98a', ...T([x, y]), 1), 1.4, [[x - 3, y + h + 5], [x + n * w + 3, y + h + 5]]);
  [...s].forEach((c, i) => {
    const u = x + i * w, hi = dark ? '#3a322a' : '#fff3cf', lo = dark ? '#120e0c' : '#b98a4e';
    for (let k = 0; k < 6; k++) fill(mix(hi, lo, (Math.abs(k - 2.3) / 3) ** 1.5), box(u + 0.8, y + (k * h) / 6, w - 1.6, h / 6 + 0.4));
    plate(c, u + w / 2, y + h * 0.83, h * 0.66, dark ? CREAM : INK, { w: 1.7 });
  });
}
const tag = (s: string, x: number, y: number, h: number, align = 0.5) => { const q = T([x, y]); plate(s, x + 0.8, y + 1.4, h, '#0a0c0b', { align, w: 1.7 }); plate(s, x, y, h, mix(lit('#f4e8c8', q[0], q[1], 1.5), '#e9c98f', 0.45), { align, w: 1.6 }); };

function depth() {
  const cx = 960, cy = 932, R = 128, ang = (d: number) => 135 + (270 * d) / 3000;
  bezel(cx, cy, 146, 18, '#c2994f');
  face(cx, cy, R, '#fff0c6', '#f0cd8c', '#b87a3c');
  // Past 2500 the paint is red.
  fill('#d23a22', band(arc(cx, cy, 116, ang(2500), ang(3000)), 19));
  for (let i = 0; i < 26; i++) { const a = lerp(ang(2500) + 2, ang(3000) - 8, rnd()); brush(arc(cx, cy, 110 + rnd() * 12, a, a + 6, undefined, 3), 5, ramp(rnd(), '#c22f1c', '#e4502f', '#b92a1a'), 'flat', 0.8, 0.4); }
  for (let d = 0; d <= 3000; d += 100) { const big = d % 500 === 0; line(INK, big ? 4.4 : 2, [at(cx, cy, big ? 103 : 112, ang(d)), at(cx, cy, 124, ang(d))]); }
  for (let d = 0; d <= 3000; d += 500) { const p = at(cx, cy, d === 0 || d === 3000 ? 87 : 84, ang(d)), end = d === 0 || d === 3000; plate(String(d / 100), p[0], p[1] + (d === 2500 ? 17 : end ? 9 : 11), end ? 19 : 22, d >= 2500 ? '#8f1d10' : INK, { w: 1.9, gap: 2.2 }); }
  plate('DEPTH', cx, cy - 42, 16, '#5b3417', { w: 1.8, gap: 3 }); plate('X100 M', cx, cy - 23, 11, '#5b3417', { w: 1.6 });
  needle(cx, cy, ang(now.depth), 116, 30, 11, '#17110f');
  fill('#17110f', arc(cx, cy, 14)); fill('#c98f45', arc(cx, cy, 8)); fill('#ffe2a0', arc(cx + 2, cy - 2, 3));
  drums(String(now.depth), cx - 40, cy + 34, 20, 36);
  drums(String(now.bar), cx - 45, cy + 87, 15, 22); plate('BAR', cx + 26, cy + 104, 13, INK, { w: 1.8 });
  glare(cx, cy, R);
  glow(cx, cy - 20, 420, '#ff9d42', 0.16);
}
function warnings() {
  const [x, y] = RED;
  const lamp = (cx: number, cy: number, r: number, on: boolean) => {
    fill('#080807', arc(cx - 2, cy + 3, r + 9)); bezel(cx, cy, r + 7, 8, '#b9a27a');
    if (on) {
      fill('#e81c08', arc(cx, cy, r));
      for (let i = 0; i < 60; i++) { const a = rnd() * 360, d = Math.sqrt(rnd()) * r * 0.82; brush(arc(cx, cy, d + 2, a, a + 50, undefined, 4), r * 0.24, ramp(d / r, '#ffe9c4', '#ff8a4e', '#fb3a16', '#dc1606'), 'round', 0.9, 0.2); }
      fill('#ffdcae', arc(cx + 1, cy - 1, r * 0.24)); fill('#fff6de', arc(cx + 2, cy - 2, r * 0.13));
    } else {
      fill('#2a1110', arc(cx, cy, r));
      for (let i = 0; i < 18; i++) { const a = rnd() * 360, d = rnd() * r * 0.75; brush(arc(cx, cy, d + 1, a, a + 60, undefined, 4), r * 0.3, ramp(rnd(), '#33201c', '#211412', '#3d2720'), 'round', 0.85, 0.3); }
      line('#d9a06c', r * 0.13, arc(cx, cy, r * 0.6, -70, -15));
    }
  };
  lamp(x, y, 34, true); lamp(x, 950, 15, false); lamp(x, 1026, 15, false);
  tag('HULL', x, y - 54, 23); tag('LEAK', x, 990, 14); tag('FIRE', x, 1066, 14);
  glow(x + 20, y - 40, 760, '#f01400', 0.2, 0); glow(x, y, 330, '#f41a04', 0.5, 0.1); glow(x, y, 90, '#ff5a30', 0.35, 0.1);
}
function compass() {
  const x = 960, y = 700, px = 4.3;
  mist(x, y + 60, 330, '#050707', 0.4, 0);
  fill('#0b0b0a', box(x - 143, y - 3, 286, 84, 14)); plane(box(x - 140, y - 4, 280, 80, 13), '#a07a3e', { step: 8, w: 11, len: 70, facing: (_, v) => 1.5 - (v - y) / 62, vari: 0.1 });
  fill('#080706', box(x - 121, y + 9, 242, 54, 7));
  const slot = box(x - 118, y + 12, 236, 48, 5);
  for (let i = 0; i < 59; i++) { const u = (i + 0.5) / 59 * 2 - 1; fill(mix('#fff0c4', '#8a5a2c', Math.abs(u) ** 2.4), box(x - 118 + i * 4, y + 12, 4.3, 48)); }
  for (let d = 30; d <= 120; d++) {
    const u = (d - now.heading) * px;
    if (Math.abs(u) > 112) continue;
    if (d % 5 === 0) line(INK, d % 15 ? 2 : 3.4, [[x + u, y + 14], [x + u, y + (d % 15 ? 23 : 29)]]);
    if (d % 15 === 0) plate(d === 90 ? 'E' : String(d).padStart(3, '0'), x + u, y + 54, 18, d === 90 ? '#9c2412' : INK, { w: 1.9, gap: 2.2 });
  }
  // Orange bug: the contact's bearing. The fixed pointer is the bow.
  const b = x + (now.bearing - now.heading) * px;
  fill('#e2571c', [[b - 9, y + 5], [b + 9, y + 5], [b, y + 24]]); line('#7a240a', 1, [[b - 9, y + 5], [b + 9, y + 5], [b, y + 24], [b - 9, y + 5]]);
  fill('#120d0b', [[x - 10, y + 1], [x + 10, y + 1], [x, y + 20]]); line('#120d0b', 2.4, [[x, y + 10], [x, y + 33]]);
  for (const s of [-1, 1]) rivet(x + s * 131, y + 36, 4.5);
  soft('glow', [[x - 40, y + 14], [x + 100, y + 14]], 10, '#fff4d0', 0.25, 0.1, 0, closedPath(slot));
}
function sonar() {
  const cx = 500, cy = 868, R = 116, k = R / 30, on = (rel: number, m: number): Pt => at(cx, cy, m * k, rel - 90);
  fill('#0c0f0e', arc(cx, cy, 142)); plane(arc(cx, cy, 140), '#5a6a5f', { step: 11, w: 14, len: 40, facing: (_, v) => 1.1 - (v - cy) / 400 });
  bezel(cx, cy, 134, 17, '#4d5550');
  fill('#03201f', arc(cx, cy, R));
  const clip = closedPath(arc(cx, cy, R));
  // The beam turns clockwise and leaves a fading trail.
  const head = 24;
  for (let i = 0; i < 64; i++) { const a = head - i * 4.1; fill(mix('#1f8f79', '#032322', (i / 64) ** 0.55), [[cx, cy], ...arc(cx, cy, R, a - 90 - 4.4, a - 90)]); }
  glow(cx, cy, 300, '#1c8f7d', 0.24, 0, clip);
  // Floor clutter, then the ribs as short arcs, then one hard echo.
  for (let i = 0; i < 90; i++) { const a = rnd() * 360, m = 4 + rnd() * 25, p = on(a, m); fill(mix('#0c4a42', '#3fae93', rnd() * 0.7), arc(p[0], p[1], 1 + rnd() * 1.6, 0, 360, 1, 6)); }
  const spine = (t: number): [number, number] => { const x = lerp(-10.4, 5, t), z = lerp(21.7, 12.9, t); return [Math.atan2(x, z) / rad, Math.hypot(x, z)]; };
  for (let i = 0; i < 20; i++) { const [a, m] = spine(i / 19), w = 1 + 2 * Math.sin((Math.PI * i) / 19); for (const s of [-1, 1]) { const p = on(a + s * 1.2, m + s * w); glow(p[0], p[1], 14, '#4fe0b4', 0.35, 0.2, clip); fill('#6fd9b6', arc(p[0], p[1], 1.9, 0, 360, 1.5, 7)); } }
  for (const m of [10, 20]) line('#3fa58c', 1.5, closed(arc(cx, cy, m * k)));
  // What the window shows.
  for (const a of [-36, 36]) line('#2f8f7b', 1.6, [on(a, 2.5), on(a, 29.6)]);
  for (const m of [10, 20, 30]) { const p = on(180, m === 30 ? 27.6 : m); fill('#052a28', box(p[0] - 15, p[1] - 9, 30, 18, 5)); plate(String(m), p[0], p[1] + 7, 14, '#9df0d2', { w: 1.6 }); }
  fill('#b9ffe2', [[cx, cy - 9], [cx + 6, cy + 7], [cx, cy + 3], [cx - 6, cy + 7]]);
  const c = on(now.bearing - now.heading, now.range);
  glow(c[0], c[1], 74, '#8dffd2', 0.75, 0.2, clip); fill('#f2fff4', arc(c[0], c[1], 7, 0, 360, 5, 14));
  line('#ff9b3f', 2.6, closed(arc(c[0], c[1], 16)));
  for (let a = 0; a < 360; a += 30) line('#d8cfae', a % 90 ? 1.8 : 3.4, [at(cx, cy, 119, a), at(cx, cy, 126, a)]);
  glare(cx, cy, R, 0.8); glow(cx, cy, 460, '#1f9f8c', 0.14);
  tag('BEARING', 345, 1040, 15, 0); drums(String(now.bearing).padStart(3, '0'), 440, 1019, 18, 27);
  tag('RANGE', 520, 1040, 15, 0); drums(String(now.range), 590, 1019, 18, 27); tag('M', 636, 1040, 15, 0);
}
function oxygen() {
  const cx = 1272, cy = 860, R = 86, ang = (h: number) => 150 + h * 30;
  bezel(cx, cy, 100, 14, '#8f9a92');
  face(cx, cy, R, '#33291f', '#231b16', '#120e0c');
  for (let h = 0; h <= 8; h += 0.5) line(CREAM, h % 1 ? 1.8 : 3.4, [at(cx, cy, h % 1 ? 76 : 71, ang(h)), at(cx, cy, 83, ang(h))]);
  for (let h = 0; h <= 8; h += 2) { const p = at(cx, cy, 54, ang(h)); plate(String(h), p[0], p[1] + 9, 19, CREAM, { w: 1.8 }); }
  // The pilot's red: from here on there is not enough air to climb home.
  const red = arc(cx, cy, 78, ang(0), ang(now.up), undefined, 14);
  brush(red, 11, WAXRED, 'round', 0.92, 0.5, 0, 0.15); line(WAXRED, 4.5, [at(cx, cy, 62, ang(now.up)), at(cx, cy, 90, ang(now.up))]);
  plate('OXYGEN', cx, cy + 63, 13, CREAM, { w: 1.7, gap: 2 }); plate('HOURS', cx, cy + 42, 11, '#dcb57c', { w: 1.7, gap: 2 });
  needle(cx, cy, ang(now.oxygen), 74, 20, 9, '#ffdf9a');
  fill('#0f0c0a', arc(cx, cy, 11)); fill('#c98f45', arc(cx, cy, 6));
  glare(cx, cy, R, 0.9); glow(cx, cy - 20, 260, '#ff9d42', 0.14);
  const mins = Math.floor((now.up * 60) / 10 + 0.5) * 10, s = `UP TAKES ${Math.floor(mins / 60)} H ${mins % 60}`;
  tape(cx, 973, 204, 28, -1.5, '#dcc791', 0.95);
  turned(cx, 973, -1.5, () => { brush([[-92, 1], [-78, 0]], 8, WAXRED, 'round', 0.95, 0.4); hand(s, 10, 8, 17, '#241a1c', { align: 0.5, w: 1.6 }); });
}
function battery() {
  const x = 1172, y = 996, w = 200, h = 78, cx = x + w / 2, cy = y + 146, R = 124, ang = (p: number) => 247 + p * 0.46;
  mist(cx - 6, cy - 80, 250, '#060606', 0.6, 0);
  fill('#0b0a09', box(x - 6, y - 5, w + 12, h + 12, 9)); plane(box(x - 5, y - 6, w + 10, h + 10, 8), '#33302c', { step: 7, w: 9, len: 50, facing: (_, v) => 1.7 - (v - y) / 60 });
  fill('#f0cd8c', box(x + 6, y + 5, w - 12, h - 12, 4));
  for (let i = 0; i < 60; i++) { const u = x + 22 + rnd() * (w - 44), v = y + 12 + rnd() * (h - 26); brush([[u - 11, v], [u + 11, v]], 9, ramp((v - y) / h + vary(0.1), '#fff0c6', '#f0cd8c', '#cf9550'), 'flat', 0.8, 0.35, 0.1, 0.05); }
  for (let p = 0; p <= 100; p += 10) line(INK, p % 50 ? 2 : 3.6, [at(cx, cy, p % 50 ? R - 1 : R - 6, ang(p)), at(cx, cy, R + 6, ang(p))]);
  line(INK, 1.8, arc(cx, cy, R + 6, ang(0), ang(100)));
  line('#d23a22', 5, arc(cx, cy, R + 1, ang(0), ang(20)));
  plate('0', x + 27, y + 41, 16, INK, { w: 1.8 }); plate('100', x + w - 29, y + 41, 16, INK, { w: 1.8 });
  plate('BATTERY %', cx, y + 63, 13, INK, { w: 1.8, gap: 2.8 });
  line('#8a5a2c', 3, [at(cx + 2, cy + 3, 100, ang(now.battery)), at(cx + 2, cy + 3, R + 4, ang(now.battery))]); line('#a51d0f', 3.4, [at(cx, cy, 98, ang(now.battery)), at(cx, cy, R + 5, ang(now.battery))]);
  soft('glow', [[x + 110, y + 10], [x + 180, y + 10]], 14, '#fff4d8', 0.3, 0.1);
}

// ---- paper on the left panel
function orders() {
  turned(174, 830, -1.4, () => {
    sheet(-148, -76, 296, 156, '#efe0b6', 1.75);
    const ink = '#1f2338', soften = '#5d4b44';
    hand('REACH THE BOTTOM', -108, -40, 17, soften, { w: 1.4 }); line(soften, 2, curve([[-112, -46], [-10, -50], [92, -47]], false, 6)); hand('1', -134, -40, 17, soften, { w: 1.4 });
    hand('2', -136, 10, 27, ink, { w: 1.7 }); hand('FIND THE WREN', -108, 10, 27, ink, { w: 1.7 });
    brush([[-108, 21], [0, 18], [112, 20]], 4.5, '#c32a18', 'round', 0.9, 0.5); brush([[-96, 27], [20, 25], [104, 26]], 3.5, '#c32a18', 'round', 0.85, 0.6);
    hand('3', -135, 58, 17, ink, { w: 1.5 }); hand('BRING HER LOG HOME', -108, 58, 17, ink, { w: 1.5 });
  });
  tape(40, 762, 62, 20, -34, '#cdb67f', 1.3); tape(306, 752, 62, 20, 30, '#cdb67f', 1.3);
}
function samples() {
  const x0 = 26, y = 1000, gap = 50, floorY = y + 2;
  mist(174, 965, 360, '#060807', 0.4, 0);
  fill('#0a0c0b', box(14, 926, 312, 84, 6)); fill(lit('#3a2b1c', 170, 960, 0.8), box(18, 930, 304, 72, 4));
  for (let i = 0; i < 26; i++) { const u = 40 + rnd() * 250; brush([[u - 16, 936 + rnd() * 60], [u + 16, 936 + rnd() * 60]], 9, lit('#4a3520', u, 960, 0.7 + rnd() * 0.4), 'flat', 0.8, 0.4); }
  for (let i = 0; i < now.slots; i++) {
    const x = x0 + i * gap, full = i < now.samples, cx = x + 22, body = box(x + 2, 944, 40, 56, 8), clip = closedPath(body);
    const water = ['#2f6a5c', '#174f86', '#5d6a3a', '#49506e'][i] ?? '#1c211f';
    fill('#0a0d0c', box(x, 942, 44, 60, 9)); fill(full ? water : '#262a26', body);
    if (full) {
      for (let k = 0; k < 12; k++) { const v = 958 + rnd() * 36; brush([[cx - 10, v], [cx + 10, v]], 7, mix(water, rnd() < 0.5 ? '#ffffff' : '#000000', rnd() * 0.18), 'flat', 0.7, 0.4); }
      fill('#0f1614', box(x + 3, 945, 38, 7, 3));
    }
    if (i === 0) for (const [a, l] of [[-60, 15], [-90, 26], [-120, 18], [-75, 30], [-105, 24]]) { const p = at(cx, 997, l, a); line('#ff7d55', 4, [[cx, 998], p]); line('#ffc49a', 1.6, [[cx + 1, 992], p]); }
    if (i === 1) { fill('#bfeaff', [...arc(cx, 972, 11, 180, 360, 11), ...curve([[cx + 11, 972], [cx + 5, 976], [cx, 972], [cx - 5, 976], [cx - 11, 972]], false, 3)]); for (const o of [-7, -2, 3, 8]) line('#8fd4ff', 1.6, curve([[cx + o, 974], [cx + o + 3, 982], [cx + o - 2, 992]], false, 4)); glow(cx, 972, 110, '#3fa8ff', 0.6, 0.1); }
    if (i === 2) { for (let a = 0; a < 5; a++) line('#f0c15a', 3.4, curve([[cx, 984], at(cx, 984, 9, a * 72 - 80), at(cx, 984, 17, a * 72 - 60)], false, 4)); fill('#ffe9a8', arc(cx, 984, 4)); }
    if (i === 3) { for (const o of [-8, 0, 8]) { line('#e9e0cf', 5, curve([[cx + o * 0.6, 999], [cx + o * 0.9, 982], [cx + o * 1.2, 970 + Math.abs(o) * 0.5]], false, 4)); fill('#e2324a', arc(cx + o * 1.2, 966 + Math.abs(o) * 0.5, 3.6, 0, 360, 6)); } }
    fill('#0a0a09', box(x + 3, 930, 38, 14, 4)); brush([[x + 6, 936], [x + 38, 936]], 11, lit('#b98d4a', cx, 936, 1.7), 'flat', 0.95, 0.2); line(lit('#ffe0a0', cx, 933, 2), 1.4, [[x + 8, 932], [x + 38, 932]]);
    soft('glow', [[x + 36, 954], [x + 36, 992]], 7, '#ffdca8', 0.4, 0.2, 0, clip); soft('glow', [[x + 7, 956], [x + 7, 990]], 5, '#8fc3cf', 0.3, 0.2, 0, clip);
  }
  fill('#0a0c0b', box(14, floorY, 312, 8)); brush([[16, floorY + 3], [170, floorY + 3], [324, floorY + 3]], 7, lit('#a07a4a', 200, floorY, 1.5), 'flat', 0.95, 0.2);
  tape(174, 1022, 250, 22, 0.6, '#dcc791', 1.6);
  hand('SAMPLES', 66, 1031, 17, '#241a1c', { w: 1.6 });
  hand(`${now.samples} OF ${now.slots}`, 206, 1031, 17, '#241a1c', { w: 1.6 });
}

// ---- chart. North is up. 4.2 m to a unit, contours every 100 m, deeper to the north east.
function chart() {
  const X = 1412, Y = 760, w = 486, h = 292;
  turned(X + w / 2, Y + h / 2, -1.6, () => {
    const x0 = -w / 2, y0 = -h / 2;
    sheet(x0, y0, w, h, '#ecdcae', 1);
    const q = (c: string, x: number, y: number, k = 1) => { const p = T([x, y]); return lit(c, p[0], p[1], k); };
    const frame = box(x0 + 14, y0 + 14, w - 28, h - 28);
    const iso = (d: number) => Array.from({ length: 25 }, (_, i): Pt => { const u = i / 24, v = y0 + 14 + u * (h - 28), o = (d - 2384) * 0.62; return [cap(52 + o + (u - 0.42) * 165 + 20 * Math.sin(u * 7 + d * 0.006) + 9 * Math.sin(u * 13 + d * 0.02), x0 + 14, -x0 - 14), v]; });
    // Washes of blue, one more for each step down.
    for (const [d, c] of [[2100, '#d6d7b4'], [2200, '#bccdb4'], [2300, '#9dbfb2'], [2400, '#7dabaa'], [2500, '#5f9099']] as [number, string][]) {
      const p = iso(d); fill(q(c, 100, 0, 0.98), [...p, [-x0 - 14, -y0 - 14], [-x0 - 14, y0 + 14]]);
    }
    for (let i = 0; i < 110; i++) { const u = x0 + 40 + rnd() * (w - 80), v = y0 + 26 + rnd() * (h - 52), z = 2384 + (u - 52 - ((v - y0 - 14) / (h - 28) - 0.42) * 165) / 0.62; brush([[u - 16, v + 4], [u + 16, v - 4]], 12, q(ramp((z - 2050) / 480, '#e4dcb4', '#cfd3b4', '#b4c9b3', '#94b9af', '#739fa2'), u, v, 0.96 + vary(0.05)), 'flat', 0.5, 0.65, 0.3, 0.05); }
    for (let u = x0 + 94; u < -x0 - 20; u += 80) line(q('#9aa794', u, 0, 0.9), 0.8, [[u, y0 + 14], [u, -y0 - 14]]);
    for (let v = y0 + 74; v < -y0 - 20; v += 80) line(q('#9aa794', 0, v, 0.9), 0.8, [[x0 + 14, v], [-x0 - 14, v]]);
    for (const d of [2100, 2200, 2300, 2400, 2500]) line(q('#3c6a74', 60, 0, 0.9), d === 2500 ? 3 : 1.7, iso(d));
    for (const [d, i] of [[2100, 20], [2200, 21], [2300, 21], [2400, 21], [2500, 15]]) { const p = iso(d)[i]; fill(q('#d3d6b6', p[0], p[1], 0.95), box(p[0] - 23, p[1] - 10, 46, 20, 4)); plate(String(d), p[0], p[1] + 6.5, 13, q('#1e4650', p[0], p[1], 0.8), { w: 1.7, gap: 2 }); }
    line(q('#4a3a2a', 0, 0, 0.8), 2, [...frame, frame[0]]);
    // North arrow and scale.
    const nx = x0 + 44, ny = y0 + 62; fill(q(INK, nx, ny), [[nx, ny - 20], [nx + 7, ny + 16], [nx, ny + 9]]); line(q(INK, nx, ny), 1.6, [[nx, ny - 20], [nx - 7, ny + 16], [nx, ny + 9], [nx, ny - 20]]); plate('N', nx, ny - 26, 13, q(INK, nx, ny), { w: 1.8 });
    // The pencil track, a tick for each half hour, and where the Wren was last heard.
    const goal = iso(2384).reduce((a, p) => (Math.abs(p[1] + 20) < Math.abs(a[1] + 20) ? p : a)), lead = (now.bearing - 90) * rad, here: Pt = [goal[0] - 13 * Math.cos(lead), goal[1] - 13 * Math.sin(lead)], back = (now.heading - 90) * rad;
    const track = curve([[-176, 96], [-150, 50], [-104, 66], [-84, 20], [-40, 34], [here[0] - 44 * Math.cos(back), here[1] - 44 * Math.sin(back)], here], false, 8), pencil = q('#2b2730', 0, 0, 0.8);
    for (let i = 0; i + 1 < track.length; i++) line(pencil, 2.6 + vary(0.5), [track[i], track[i + 1]]);
    [0, 8, 16, 24, 32, 40].forEach((i) => line(pencil, 3, [[track[i][0] - 2, track[i][1] - 6], [track[i][0] + 2, track[i][1] + 6]]));
    line(q('#c32a18', 54, 0, 1.05), 3.6, curve(arc(goal[0], goal[1], 30, -70, 300, 27, 16), false, 3));
    for (const s of [-1, 1]) line(q('#c32a18', 54, 0, 1.05), 3.8, [[goal[0] - 7, goal[1] - 7 * s], [goal[0] + 7, goal[1] + 7 * s]]);
    turned(here[0], here[1], now.heading - 90, () => fill(q('#1a1518', 40, -14), [[6, 0], [-9, -7], [-5, 0], [-9, 7]]));
    hand('LAST HEARD', 40, -84, 20, q('#c32a18', 100, -80, 1.05), { w: 1.6, align: 0.5 }); hand('2384 M', 60, -58, 20, q('#c32a18', 100, -60, 1.05), { w: 1.6, align: 0.5 });
    hand('START', -166, 118, 17, pencil, { w: 1.4 });
  });
  tape(1424, 778, 66, 22, -42, '#cdb67f', 1); tape(1430, 1046, 66, 22, 38, '#cdb67f', 1); tape(1886, 1040, 66, 22, -40, '#cdb67f', 0.8);
}

export function instruments() {
  layer(3);
  leftWing(() => { orders(); samples(); sonar(); });
  rightWing(chart);
  oxygen(); battery(); depth(); compass(); warnings();
}
