// The burial field: sky, abbey, markers, the opened grave and the ground in front of it.
import { type P, sin, cos, abs, max, min, PI, atan2, mix, ease, lerp, rnd, noise, fill, line, curve, Mask, flow, feather, rough, W, H, put, lineD } from './pen.ts';
import { INK, BONE, PAPER, FAR, MID } from './ink.ts';
import { Tone, form } from './tone.ts';
import { TIP } from './king.ts';

const ALL: P[] = [[0, 0], [W, 0], [W, H], [0, H]];
export const horizon = (x: number) => 652 + 16 * sin(x * 0.0031 + 1) + 7 * noise(x * 0.012, 2);
export const sky = () => {
  const m = new Mask([[0, 0], [W, 0], [W, 700], [0, 700]]);
  const bank = (x: number, y: number) => noise(x * 0.0026 + 3, y * 0.0085 + 0.35 * noise(x * 0.006, y * 0.01, 4), 7) * 0.65 + noise(x * 0.008, y * 0.022, 8) * 0.35;
  // the top middle is left clean on purpose: that is where the procession walks
  const quiet = (x: number, y: number) => ease(330, 170, y + 90 * noise(x * 0.006, 1)) * ease(120, 460, x + 160 * noise(y * 0.012, 5)) * ease(1840, 1500, x + 160 * noise(y * 0.012, 6));
  const tone = (x: number, y: number) => { const b = bank(x, y); return (0.75 * ease(0.47, 0.66, b) + 0.2 * ease(560, 0, y) * abs(x - 960) / 960) * (1 - quiet(x, y)) * ease(660, 520, y); };
  const ang = (x: number, y: number) => { const e = 6; return atan2(-(bank(x + e, y) - bank(x - e, y)), (bank(x, y + e) - bank(x, y - e)) + 0.05) * 0.35 - 0.06; };
  flow(m, ang, tone, FAR, { gap: 5.2, len: 170, seed: 3, full: 0.62 });
  flow(m, (x, y) => ang(x, y) + 0.5, (x, y) => (tone(x, y) - 0.42) * 1.3, FAR, { gap: 6, len: 60, seed: 6, full: 0.6 });
  for (const [x, y, s] of [[420, 330, 1], [468, 306, 0.8], [392, 372, 0.7], [560, 356, 0.8], [600, 420, 0.6], [1640, 356, 0.7]]) { // crows
    line([[x - 17 * s, y - 5 * s], [x - 8 * s, y - 9 * s], [x, y]], 4.4 * s, MID, { a: 0.6, b: 0.1 }); line([[x, y], [x + 8 * s, y - 11 * s], [x + 19 * s, y - 9 * s]], 4.4 * s, MID, { a: 0.1, b: 0.6 }); line([[x - 4 * s, y + 3 * s], [x + 4 * s, y - 1 * s]], 4 * s, MID);
  }
};

const abbey = () => {
  const gb = horizon(300) + 10;
  const block = (p: P[], t: number, seed: number) => { const q = rough(p, 1.3, seed, 5, true); fill(q, PAPER); const l = min(...p.map((v) => v[0])), r = max(...p.map((v) => v[0])), top = min(...p.map((v) => v[1])); flow(new Mask(q), () => 1.35, (x, y) => t * 0.6 + 0.55 * ease(0.5, 0.7, noise(x * 0.05, y * 0.02, seed)) + 0.5 * ease(mix(l, r, 0.55), r, x) * ease(gb, top, y) - 0.4 * ease(gb - 70, gb, y), MID, { gap: 3.6, len: 26, seed, full: 0.85 }); for (let y = top + 14; y < gb - 30; y += 9) for (let i = 0; i < 3; i++) { const x = mix(l, r, rnd(y, i, seed)); if (new Mask(q).has(x, y) && rnd(i, y) < 0.5) line([[x, y], [x + 9, y + 0.6]], 1.2, MID, { a: 0.1, b: 0.3 }); } line([...q, q[0]], 2, MID, { raw: true, a: 0, b: 0 }); return q; };
  const arch = (x: number, y: number, w: number, h: number, c = MID) => { const p = curve([[x - w, y], [x - w, y], [x - w, y - h * 0.55], [x, y - h], [x, y - h], [x + w, y - h * 0.55], [x + w, y], [x + w, y]]); fill(p, c); line([...curve([[x - w - 4, y], [x - w - 4, y - h * 0.55], [x, y - h - 7]])], 1.6, MID, { raw: true, a: 0, b: 0 }); };
  // nave wall, broken along the top
  block([[250, gb], [250, 520], [276, 512], [286, 530], [312, 526], [322, 500], [346, 506], [352, 536], [384, 540], [392, 560], [430, 566], [440, 604], [470, 610], [474, gb]], 0.12, 3);
  for (let i = 0; i < 5; i++) arch(276 + i * 38, gb - 24, 8, 56 - i * 6);
  // west front: a gable with an empty rose
  block([[138, gb], [138, 470], [150, 452], [150, 400], [160, 372], [170, 400], [172, 440], [208, 404], [224, 420], [252, 462], [258, 520], [262, gb]], 0.2, 5);
  const o: P = [208, 486]; fill(rough(Array.from({ length: 12 }, (_, i): P => [o[0] + cos(i / 12 * PI * 2) * 19, o[1] + sin(i / 12 * PI * 2) * 19]), 0.8, 3, 4), MID);
  for (let i = 0; i < 8; i++) line([[o[0], o[1]], [o[0] + cos(i * PI / 4) * 19, o[1] + sin(i * PI / 4) * 19]], 1.5, PAPER, { a: 0, b: 0 });
  arch(206, gb, 20, 78); arch(160, gb - 60, 5, 60); arch(247, gb - 60, 5, 46);
  // fallen tower
  block([[72, gb], [70, 560], [84, 548], [92, 566], [112, 572], [118, gb]], 0.3, 9);
};
// Breaking wheels on their poles, where a tree would have been kinder.
const wheels = () => {
  for (const [x, top, r, lean, tip] of [[1742, 372, 40, -0.05, 0.32], [1828, 440, 31, 0.07, 0.24], [1672, 486, 23, 0.03, 0.3]]) {
    const y0 = horizon(x) + 8, c: P = [x + lean * (y0 - top), top], e = (a: number, k = 1): P => [c[0] + cos(a) * r * k, c[1] + sin(a) * r * tip * k];
    line([[x, y0], [mix(x, c[0], 0.5) + 2, mix(y0, top, 0.5)], c], r * 0.17, MID, { a: 0, b: 0, belly: 0, seed: x }); line([[x + 2, y0], [c[0] + 1.6, top + 8]], 1.3, PAPER, { a: 0.1, b: 0.3 });
    for (let i = 0; i < 8; i++) line([c, e(i * PI / 4 + 0.2)], 2.6, MID, { a: 0, b: 0 });
    const rim: P[] = Array.from({ length: 41 }, (_, i) => e(i * PI / 20)); line(rim, r * 0.13, MID, { raw: true, a: 0, b: 0, belly: 0 }); line(rim.slice(0, 21).map(([u, v]): P => [u, v + 4]), 1.6, MID, { raw: true, a: 0.1, b: 0.1 });
    line([e(PI, 0.8), e(PI * 0.8, 0.2), e(0.3, 0.7)], r * 0.17, MID, { a: 0.2, b: 0.3 }); // whoever was left up there
    for (const [u, l] of [[2.5, 1.0], [1.0, 1.25], [0.5, 0.7]]) { const p = e(u); line([p, [p[0] + 2, p[1] + r * l * 0.5], [p[0] - 1, p[1] + r * l]], 2.6, MID, { a: 0, b: 0.6 }); }
    feather([[x - 12, y0], [x + 12, y0]], 14, MID, { side: 1, gap: 3, w: 1.6, slant: 0.9, prof: () => 1 });
  }
  for (const [x, y, k] of [[1716, 342, 1], [1772, 326, 0.8]]) { line([[x - 15 * k, y - 7 * k], [x - 6 * k, y - 8 * k], [x, y]], 4 * k, MID, { a: 0.6, b: 0.1 }); line([[x, y], [x + 7 * k, y - 10 * k], [x + 17 * k, y - 6 * k]], 4 * k, MID, { a: 0.1, b: 0.6 }); }
};
const marker = (x: number, y: number, s: number, kind: number, lean: number, c: string, lit: string) => {
  const f = (u: number, v: number): P => [x + (u * cos(lean) - v * sin(lean)) * s, y + (u * sin(lean) + v * cos(lean)) * s];
  const poly = (p: number[][], t = 0.35) => { const q = rough(p.map(([u, v]) => f(u, v)), 0.7 * s, x + kind, 3, true); if (c === INK) form(q, new Tone(t).grad(f(-6, -30), f(10, 0), t, 1.1), () => 1.2 + lean, { gap: 3.6, len: 30, line: 2.6, seed: x }); else { fill(q, lit); flow(new Mask(q), () => 1.1 + lean, (px) => 0.35 + 0.6 * ease(f(-6, 0)[0], f(8, 0)[0], px), c, { gap: 3.6, len: 26, full: 0.9, seed: x }); line([...q, q[0]], 1.7, c, { raw: true, a: 0, b: 0 }); } };
  if (kind === 0) poly([[-3.5, 4], [-3.5, -34], [-16, -33], [-16, -40], [-3.5, -41], [-3, -58], [3, -58], [3.5, -41], [16, -42], [16, -35], [3.5, -34], [3.5, 4]]);
  else if (kind === 1) { poly([[-14, 4], [-14, -30], [-9, -40], [0, -44], [9, -40], [14, -30], [14, 4]]); line([f(-7, -26), f(7, -26)], 1.6 * s, c); line([f(0, -34), f(0, -16)], 1.6 * s, c); }
  else if (kind === 2) { line([f(0, 5), f(1, -40)], 5 * s, c, { a: 0, b: 0.1 }); line([f(-11, -24), f(12, -31)], 4 * s, c, { a: 0.1, b: 0.1 }); }
  else poly([[-5, 4], [-4, -52], [0, -58], [4, -52], [5, 4]], 0.5);
  feather([f(-14, 5), f(14, 6)], 13 * s, c, { side: 1, gap: 3.4, w: 1.7, slant: 0.9, seed: x, prof: () => 1 });
};
export const field = () => {
  abbey(); wheels();
  const top: P[] = []; for (let x = 0; x <= W; x += 12) top.push([x, horizon(x)]);
  const g = [...top, [W, H] as P, [0, H] as P]; fill(g, PAPER);
  const m = new Mask(g);
  const hump = (x: number, y: number) => noise(x * 0.004, y * 0.016, 12);
  flow(m, (x, y) => 0.05 * sin(x * 0.006) + (hump(x + 8, y) - hump(x - 8, y)) * 2.2, (x, y) => 0.34 * ease(0.5, 0.66, hump(x, y)) * ease(650, 720, y) + 0.3 * ease(880, 990, y), MID, { gap: 5, len: 60, seed: 4, full: 0.8 });
  for (let i = 0; i < 620; i++) { // tussocks
    const y = mix(690, 960, rnd(i, 1) ** 0.8), x = W * rnd(i, 2), k = ease(650, 960, y); if (hump(x, y) < 0.42 + 0.12 * rnd(i, 3)) continue;
    let d = ''; for (let j = 0; j < 5 + 5 * k; j++) { const u = (rnd(i, j, 4) - 0.5) * (18 + 30 * k), l = (6 + 17 * k) * (0.5 + 0.7 * rnd(i, j, 5)); d += lineD([[x + u, y + 2 * rnd(i, j)], [x + u + l * 0.22, y - l * 0.6], [x + u + l * (0.25 + 0.4 * rnd(i, j, 6)), y - l]], 1.2 + 1.3 * k, { a: 0.03, b: 0.9, belly: 0 }); }
    put(d, y < 760 ? MID : INK);
  }
  line(top, 2, MID, { raw: true, a: 0, b: 0 });
  // markers, smallest and palest on the horizon
  const rows: [number, number, number, string][] = [[662, 0.42, 44, FAR], [682, 0.62, 30, MID], [716, 0.92, 19, MID], [764, 1.35, 11, INK]];
  for (const [r, [y, s, n, c]] of rows.entries()) for (let i = 0; i < n; i++) {
    const x = ((i + 0.2 + 0.6 * rnd(r, i)) / n) * W, yy = y + 12 * s * (rnd(r, i, 1) - 0.5) + (horizon(x) - 656) * 0.8;
    if (r === 3 && (x > 540 && x < 1640) || rnd(r, i, 2) < 0.16) continue;
    marker(x, yy, s * (0.8 + 0.4 * rnd(r, i, 3)), Math.floor(rnd(r, i, 4) * 4), (rnd(r, i, 5) - 0.42) * 0.5, c, PAPER);
  }
};

const slab = (p: P[], h: number, seed: number, carve = false) => {
  // the thickness first, then the worn face
  const lo = p.map(([x, y]): P => [x, y + h]); fill(rough([...p, ...lo.slice().reverse()], 1, seed, 5, true), INK); for (let i = 0; i < p.length; i++) fill([p[i], p[(i + 1) % p.length], lo[(i + 1) % p.length], lo[i]], INK);
  const q = rough(p, 1.2, seed, 5, true), a = atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]);
  form(q, new Tone(0.12).op((x, y, t) => t + 0.7 * ease(0.5, 0.72, noise(x * 0.03, y * 0.05, seed))), () => a + 0.9, { gap: 3.6, len: 36, line: 3.4, seed });
  for (let i = 0; i < 3; i++) { const s = pickEdge(p, rnd(seed, i)), e: P = [mix(s[0], (p[0][0] + p[2][0]) / 2, 0.7), mix(s[1], (p[0][1] + p[2][1]) / 2, 0.6)]; line([s, [mix(s[0], e[0], 0.5) + 6, mix(s[1], e[1], 0.5) - 2], e], 2.4, INK, { a: 0, b: 0.8 }); }
};
const pickEdge = (p: P[], u: number): P => { const i = Math.floor(u * p.length) % p.length; return lerp(p[i], p[(i + 1) % p.length], (u * 7.3) % 1); };
export const grave = () => {
  // earth thrown up round the hole he came out of
  const p: P[] = [[770, 1010], [812, 978], [862, 958], [900, 930], [934, 906], [950, 874], [984, 848], [1030, 832], [1120, 850], [1230, 838], [1350, 850], [1460, 832], [1570, 852], [1660, 880], [1760, 930], [1700, 1010]];
  const q = rough(p, 5, 6, 6), T = new Tone(1.05);
  for (let i = 0; i < 16; i++) { const x = 720 + i * 64, y = 850 + 26 * rnd(i, 3); T.light([[x, y + 14], [x + 30, y], [x + 64, y + 12]], 22, 0.6 + 0.2 * rnd(i), 1); }
  form(q, T, (x, y) => 0.7 + noise(x * 0.02, y * 0.02, 3) * 0.8, { dark: true, gap: 4.2, len: 26, line: 0, seed: 5 });
  slab([[930, 838], [1034, 806], [1080, 838], [972, 872]], 20, 3); slab([[1090, 858], [1236, 846], [1262, 884], [1108, 900]], 22, 4); slab([[1410, 822], [1540, 846], [1510, 884], [1386, 858]], 20, 6); slab([[1290, 862], [1370, 852], [1392, 884], [1310, 896]], 16, 7);
  for (let i = 0; i < 34; i++) { const x = 930 + 720 * rnd(i, 1), y = 852 + 60 * rnd(i, 2), s = 4 + 10 * rnd(i, 3) ** 2; clod([x, y], s, i); }
};
export const clod = (c: P, s: number, seed: number) => { const p: P[] = Array.from({ length: 7 }, (_, i): P => [c[0] + cos(i * 0.9) * s * (0.7 + 0.6 * rnd(seed, i)), c[1] + sin(i * 0.9) * s * (0.6 + 0.5 * rnd(seed, i, 1))]); fill(p, INK); line([p[3], p[4], p[5]], max(1.2, s * 0.24), BONE, { a: 0.1, b: 0.3 }); };
export const impact = () => { // the stroke has only just landed: earth is still in the air
  const [x, y] = TIP;
  for (let i = 0; i < 30; i++) { const a = -PI * (0.1 + 0.8 * rnd(i, 1)), d = 34 + 130 * rnd(i, 2) ** 1.4; clod([x + cos(a) * d * 1.1, y + sin(a) * d * 0.8], 2.5 + 8 * rnd(i, 3) ** 2, 100 + i); }
  for (let i = 0; i < 26; i++) { const a = -PI * (0.05 + 0.9 * (i + rnd(i)) / 26), r0 = 26 + 20 * rnd(i, 5), r1 = r0 + 24 + 74 * rnd(i, 6), k = 0.72; line([[x + cos(a) * r0 * 1.2, y + sin(a) * r0 * k], [x + cos(a) * r1 * 1.2, y + sin(a) * r1 * k]], 2.6, INK, { a: 0.05, b: 0.9 }); }
  fill(rough([[x - 40, y + 4], [x - 16, y - 12], [x + 14, y - 14], [x + 50, y + 2], [x + 40, y + 20], [x - 10, y + 18]], 4, 3), INK);
  for (const [a, l] of [[2.8, 110], [2.3, 70], [0.35, 90], [1.2, 50], [3.3, 70]]) line([[x + cos(a) * 34, y + 6 + sin(a) * 14], [x + cos(a + 0.15) * l * 0.7, y + 6 + sin(a + 0.2) * l * 0.35], [x + cos(a) * l, y + 6 + sin(a) * l * 0.4]], 5, INK, { a: 0, b: 0.9 });
};
// The near ground is one wet black, high in both lower corners so the page has somewhere to put things.
export const foreground = () => {
  const edge: P[] = [[-20, 806], [90, 812], [210, 822], [330, 828], [440, 864], [540, 926], [660, 960], [800, 968], [960, 962], [1120, 958], [1260, 946], [1380, 906], [1480, 862], [1600, 832], [1740, 806], [1830, 792], [1940, 786]];
  const c = curve(edge); fill([...c, [W + 20, H + 20], [-20, H + 20]], INK);
  const tuft = (n: number, l: number, w: number, col: string, dy: number, seed: number) => { let i = 0; for (; i < n; i++) { const p = c[Math.floor(rnd(seed, i) * (c.length - 1))]; if (col === BONE && (p[0] < 580 || p[0] > 1420)) continue; const x = p[0] + 40 * (rnd(seed, i, 1) - 0.5), y = p[1] + dy + 6 * rnd(seed, i, 2), k = l * (0.4 + 0.9 * rnd(seed, i, 3) ** 1.6), a = 0.25 + 0.7 * (rnd(seed, i, 4) - 0.35); line([[x, y], [x + a * k * 0.3, y - k * 0.6], [x + a * k, y - k]], w * (0.7 + 0.6 * rnd(seed, i, 5)), col, { a: 0.02, b: 0.95, belly: 0 }); } };
  tuft(520, 44, 3.2, INK, 8, 1); tuft(90, 26, 1.3, BONE, 20, 2);
  marker(34, 826, 2.1, 1, -0.13, INK, BONE); marker(1786, 822, 2.0, 0, 0.16, INK, BONE); marker(1660, 846, 1.4, 1, 0.1, INK, BONE);
  tuft(160, 40, 3.4, INK, 34, 7);
};
