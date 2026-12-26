// Haldric the Unburied: a king who has hauled himself out of his own grave.
import { type P, sin, cos, abs, min, PI, atan2, hypot, mix, ease, lerp, rnd, noise, fill, line, curve, Mask, feather, spatter, rough, even, normals, dist } from './pen.ts';
import { INK, BONE } from './ink.ts';
import { Tone, form, tube, plate, swell } from './tone.ts';

const frame = (o: P, s: number, a: number) => (x: number, y: number): P => [o[0] + (x * cos(a) - y * sin(a)) * s, o[1] + (x * sin(a) + y * cos(a)) * s];
const undo = (o: P, s: number, a: number) => (x: number, y: number): P => { const dx = (x - o[0]) / s, dy = (y - o[1]) / s; return [dx * cos(a) + dy * sin(a), -dx * sin(a) + dy * cos(a)]; };
export const TIP: P = [846, 922];
const GRIP: P = [1352, 742];

// Clumps of pelt. Each clump is a few hairs that meet at one tip, never a comb.
const pelt = (edge: P[], reach: number, color: string, o: { gap?: number; w?: number; slant?: number; side?: number; seed?: number; from?: number; to?: number } = {}) => {
  const { gap = 15, w = 3, slant = 0.7, side = 1, seed = 1, from = 0, to = 1 } = o, p = even(curve(edge), 2), N = normals(p), n = Math.round((p.length * 2 * (to - from)) / gap);
  for (let i = 0; i < n; i++) {
    const k = min(p.length - 1, Math.round(mix(from, to, (i + rnd(seed, i)) / n) * (p.length - 1))), l = reach * (0.45 + 0.85 * rnd(seed, i, 1)), s = slant * (0.5 + rnd(seed, i, 2)), t: P = [-N[k][1], N[k][0]];
    const d: P = [N[k][0] * side + t[0] * s, N[k][1] * side + t[1] * s], tip: P = [p[k][0] + d[0] * l, p[k][1] + d[1] * l];
    for (let h = 0; h < 5; h++) { const j = (h - 2) * gap * 0.3 + (rnd(seed, i, h) - 0.5) * 4, r: P = [p[k][0] + t[0] * j, p[k][1] + t[1] * j], c: P = [mix(r[0], tip[0], 0.55) + t[0] * l * 0.1, mix(r[1], tip[1], 0.55) + t[1] * l * 0.1]; line([r, c, lerp(tip, r, 0.22 * rnd(seed, i, h, 1))], w * (0.6 + 0.7 * rnd(seed, i, h, 2)), color, { a: 0.04, b: 0.9, belly: 0, shake: 0.2 }); }
  }
};

// Rust, soot and old blows: plate is never evenly lit.
const wear = (seed: number, k = 1) => (x: number, y: number, t: number) => t + k * (0.55 * ease(0.56, 0.78, noise(x * 0.028, y * 0.02, seed)) + 0.3 * ease(0.62, 0.8, noise(x * 0.09, y * 0.07, seed + 1)) - 0.06);
const cape = () => {
  const p: P[] = [[900, 470], [930, 380], [1010, 330], [1130, 318], [1290, 322], [1400, 356], [1470, 430], [1530, 540], [1572, 640], [1640, 720], [1738, 776], [1690, 782], [1760, 830], [1680, 822], [1700, 872], [1600, 850], [1560, 930], [900, 930], [876, 800], [880, 640]];
  const q = rough(p, 1.6, 3, 4), T = new Tone(1.05);
  const folds: P[][] = [[[1420, 420], [1490, 560], [1560, 690], [1690, 790]], [[1440, 500], [1500, 640], [1560, 760], [1660, 838]], [[1450, 600], [1490, 720], [1530, 820], [1580, 900]], [[1470, 440], [1532, 580], [1600, 700], [1726, 780]], [[1430, 660], [1452, 770], [1490, 900]], [[930, 500], [904, 640], [900, 800], [912, 920]], [[960, 560], [936, 700], [940, 900]], [[1400, 700], [1410, 800], [1430, 900]]];
  for (const [i, f] of folds.entries()) T.light(f, 17 + 6 * rnd(i), 0.55, i > 4 && i < 7 ? 1 : 1);
  form(q, T, (x, y) => x > 1200 ? mix(1.25, 0.55, ease(640, 860, y)) - ease(1500, 1700, x) * 0.1 : 1.65, { dark: true, gap: 4, len: 120, line: 0, seed: 6 });
  pelt([[936, 400], [980, 346], [1060, 322], [1160, 318], [1290, 322], [1396, 354], [1466, 426], [1530, 540], [1574, 640]], 22, INK, { side: 1, gap: 13, w: 4.4, slant: 0.9, seed: 9 });
  for (const [i, f] of folds.entries()) line(f.map(([x, y]): P => [x, y]), 2.2, BONE, { a: 0.4, b: 0.5, seed: i });
};

const chest = () => {
  const lame = (p: P[], cut: P[] | null, T: Tone, seed: number, w = 3.6) => {
    form(rough(p, 0.8, seed, 4), T.op(wear(seed)), (x, y) => (x - 1158) * -0.0036 + 0.12, { gap: 3.4, len: 80, line: w, seed });
    if (cut) line(cut, 1.8, INK, { a: 0.1, b: 0.1 });
  };
  // skirt plates first, each tucked under the one above
  for (let i = 3; i >= 0; i--) {
    const y = 700 + i * 36, w = 104 + i * 17, x = 1160 + i * 4, p: P[] = [[x - w, y - 22], [x - w - 8, y + 20], [x - w * 0.5, y + 42], [x, y + 52], [x + w * 0.5, y + 42], [x + w + 8, y + 18], [x + w, y - 22], [x, y - 6]];
    const T = new Tone(0).op((px, py) => plate(swell((px - x) / (w * 1.12), (py - y - 40) / 90 - 0.25) - 0.08)).dark([[x - w, y - 4], [x - w * 0.5, y + 12], [x, y + 20], [x + w * 0.5, y + 12], [x + w, y - 6]], 22, i ? 0.9 : 0.2, -1);
    lame(p, [[x - w - 2, y + 12], [x - w * 0.5, y + 34], [x, y + 44], [x + w * 0.5, y + 34], [x + w, y + 10]], T, 50 + i);
  }
  const body: P[] = [[1016, 470], [1060, 440], [1150, 432], [1250, 440], [1304, 474], [1318, 540], [1304, 620], [1272, 690], [1210, 716], [1160, 726], [1108, 716], [1052, 690], [1020, 624], [1004, 550]];
  const T = new Tone(0).op((x, y) => plate(swell((x - 1150) / 178, (y - 570) / 320) - (x > 1156 ? 0.1 : 0)));
  T.dark([[1156, 440], [1150, 520], [1152, 640], [1160, 724]], 40, 0.75, -1).light([[1147, 450], [1141, 560], [1146, 700]], 11, 0.8);
  T.dark([[1030, 440], [1080, 474], [1160, 484], [1250, 470], [1300, 440]], 70, 1.1, 1);
  T.dark([[1040, 676], [1100, 700], [1160, 710], [1216, 700], [1282, 672]], 18, 0.6, -1).light([[1036, 680], [1100, 706], [1160, 716], [1216, 706]], 6, 0.9);
  lame(body, [[1028, 662], [1100, 696], [1160, 706], [1216, 696], [1290, 660]], T, 8, 4.4);
  for (let i = 0; i < 34; i++) { const x = 1020 + 270 * rnd(i, 1), y = 500 + 190 * rnd(i, 2), a = -1 + 0.5 * rnd(i, 3), l = 8 + 30 * rnd(i, 4) ** 2; line([[x, y], [x + cos(a) * l, y + sin(a) * l]], 1.3, x < 1130 ? INK : BONE, { a: 0.1, b: 0.7 }); }
  // the wound that killed him, once: one long blow, plate curled back from it
  const hole: P[] = [[1108, 520], [1124, 532], [1140, 530], [1152, 550], [1172, 556], [1170, 574], [1190, 590], [1184, 606], [1204, 630], [1196, 644], [1206, 672], [1184, 660], [1172, 664], [1160, 642], [1142, 640], [1140, 618], [1120, 606], [1124, 588], [1108, 572], [1114, 550]];
  const lip = hole.map(([x, y], i): P => { const dx = x - 1156, dy = y - 596, l = hypot(dx, dy) || 1, nx = dx / l * 0.9 + (dx + dy * -0.5) / l * 0.4, k = i % 2 ? 6 : 17 + 9 * rnd(i, 4); return [x + nx * k, y + dy / l * k * 0.6]; });
  for (let i = 0; i < hole.length; i++) { const j = (i + 1) % hole.length, q = [hole[i], lip[i], lip[j], hole[j]], up = hole[i][1] - 596 + (hole[i][0] - 1156) * 0.4 < 0; fill(q, up ? INK : BONE); line([lip[i], lip[j]], 2.2, INK, { a: 0, b: 0 }); line([hole[i], lip[i]], 1.6, INK, { a: 0, b: 0.3 }); }
  fill(hole, INK);
  const m = new Mask(hole);
  for (let i = 0; i < 4; i++) { const y = 560 + i * 25, x = 1118 + i * 14; feather([[x, y + 8], [x + 26, y - 1], [x + 58, y + 4]], 7, BONE, { side: -1, gap: 3, w: 1.6, slant: 0.4, seed: i, m, prof: (u) => 0.5 + sin(u * PI) }); }
  for (const [x, y, x2, y2] of [[1108, 520, 1080, 494], [1206, 672, 1226, 696], [1114, 560, 1078, 572], [1200, 632, 1236, 622], [1080, 494, 1064, 492]]) line([[x, y], [(x + x2) / 2 + 3, (y + y2) / 2 - 3], [x2, y2]], 2.8, INK, { a: 0, b: 0.8 });
  for (const [x, l] of [[1176, 60], [1188, 92], [1200, 44], [1150, 34]]) line([[x, 652], [x + 2, 652 + l * 0.5], [x - 1, 652 + l]], 3.4, INK, { a: 0, b: 0.5 });
  spatter([1190, 720], 40, 26, INK, 2, 4, 0.7, 1.2);
};

// A stack of overlapping shoulder lames.
const pauldron = (c: P, s: number, a: number, flip: number, seed: number) => {
  for (let i = 4; i >= 0; i--) {
    const o: P = [c[0] + flip * (8 + i * 15), c[1] + i * 31], g0 = frame(o, s * (1 - i * 0.06), a + flip * i * 0.07), g = (x: number, y: number) => g0(x * flip, y), inv = undo(o, s * (1 - i * 0.06), a + flip * i * 0.07);
    const top = i ? -36 : -78, p = [[-104, 34], [-112, 4], [-92, i ? -22 : -44], [-48, top], [6, top - 6], [58, top + 10], [96, i ? -20 : -40], [116, 6], [110, 40], [64, 24], [6, 18], [-54, 22]].map(([u, v]) => g(u, v));
    const T = new Tone(0).op((x, y) => { const [u, v] = inv(x, y); return plate(swell(u / 122, (v + (i ? 26 : 26)) / (i ? 80 : 80)) - 0.1); }).op(wear(seed + i, i ? 0.7 : 1));
    const edge = [[-104, 26], [-54, 13], [6, 9], [64, 15], [110, 31]].map(([u, v]) => g(u, v));
    T.light(edge, 8, 0.9); if (i) T.dark([[-100, -14], [-50, -34], [6, -42], [60, -28], [100, -8]].map(([u, v]) => g(u, v)), 42, 1.1, flip);
    form(rough(p, 0.9, seed + i, 4), T, (x, y) => { const [u] = inv(x, y); return a + flip * i * 0.07 + PI / 2 - u * 0.0085; }, { gap: 3.5, len: 60, line: 4, seed: seed + i });
    line(edge, 2, INK, { a: 0.1, b: 0.1 });
    if (!i) { // a beaten ridge over the crown of the shoulder, and the cuts it has taken
      line([[-6, -82], [2, -50], [4, -20], [6, 8]].map(([u, v]) => g(u, v)), 2.6, INK, { a: 0.1, b: 0.2 }); feather([[-6, -82], [2, -50], [4, -20], [6, 8]].map(([u, v]) => g(u, v)), 15, INK, { side: -flip, gap: 3.2, w: 1.7, slant: 0.4, seed });
      line([[-92, 12], [-48, -4], [4, -8], [62, -2], [106, 16]].map(([u, v]) => g(u, v)), 1.8, INK, { a: 0.1, b: 0.1 });
      for (const [u, v, l, b] of [[-60, -40, 34, 0.5], [-38, -62, 24, 0.8], [44, -52, 40, 1.1], [70, -30, 22, 0.7]]) { const q = [g(u, v), g(u + l * 0.5 * b, v + l * 0.45), g(u + l * b, v + l)]; line(q, 3.6, INK, { a: 0.2, b: 0.6 }); line(q.map(([x, y]): P => [x + 2.4, y + 1]), 1.4, BONE, { a: 0.2, b: 0.6 }); }
    }
    for (const u of [-84, -30, 30, 86]) { const q = g(u, 2 + abs(u) * 0.12); fill(rough([[q[0] - 3, q[1]], [q[0], q[1] - 3], [q[0] + 3, q[1]], [q[0], q[1] + 3]], 0.3, u, 2), INK); }
    for (let k = 0; k < 5; k++) { const u = -80 + 160 * rnd(seed, i, k), v = -30 + 30 * rnd(seed, i, k, 1); line([g(u, v), g(u + 14 * rnd(k, i), v + 9)], 1.4, k % 2 ? INK : BONE, { a: 0.1, b: 0.6 }); }
  }
};

const plateTube = (a: P, b: P, prof: number[][], seed: number, o: { ring?: number[]; w?: number } = {}) => {
  const t = tube(a, b, prof), T = new Tone(0).op((x, y) => plate(t.lit(x, y) - 0.06)).op(wear(seed, 0.8));
  for (const u of o.ring ?? []) T.dark([t.pt(u, 90), t.pt(u, 0), t.pt(u, -90)], 24, 0.9, -1).light([t.pt(u - 0.02, 90), t.pt(u - 0.02, -90)], 6, 0.9);
  form(rough(t.poly, 0.8, seed, 4, true), T, t.ang(0.45), { gap: 3.5, len: 60, line: o.w ?? 4, seed });
  for (const u of o.ring ?? []) { const h = prof[Math.floor(prof.length / 2)]; line([t.pt(u, h[1] * 1.05), t.pt(u + 0.03, 0), t.pt(u, -h[2] * 1.05)], 3, INK, { a: 0.05, b: 0.05, belly: 0 }); }
  return t;
};
const finger = (j: P[], w: number, seed: number) => {
  for (let i = j.length - 2; i >= 0; i--) { const k = 1 - i * 0.12; plateTube(j[i], j[i + 1], i === j.length - 2 ? [[0, w * k, w * k], [0.6, w * 0.8 * k, w * 0.8 * k], [1.05, 1.2, 1.2]] : [[-0.08, w * k * 0.8, w * k * 0.8], [0.12, w * k * 1.1, w * k * 1.1], [1, w * 0.92 * k, w * 0.92 * k]], seed + i, { w: 2.6 }); }
};

const leftArm = () => { // his right arm, planted on the ground to haul himself up
  const t = tube([934, 520], [880, 650], [[0, 48, 44], [1, 40, 38]]); mail(t, 3);
  plateTube([868, 668], [806, 800], [[0, 40, 44], [0.12, 46, 50], [0.6, 36, 38], [0.92, 28, 30], [1, 36, 38]], 61, { ring: [0.3, 0.62] });
  cop([876, 654], 42, 64, 2.6);
  const h: P = [800, 812];
  const palm = rough([[768, 800], [800, 786], [838, 800], [846, 834], [820, 850], [770, 846], [754, 824]], 1, 3, 4); form(palm, new Tone(0).op((x, y) => plate(swell((x - 800) / 50, (y - 822) / 38))), () => 1.2, { line: 3.4, seed: 5, len: 40 });
  finger([[766, 828], [738, 830], [718, 850], [712, 874]], 11, 70); finger([[784, 840], [762, 852], [748, 874], [748, 896]], 12, 74); finger([[806, 844], [794, 864], [786, 886], [788, 904]], 12, 78); finger([[832, 836], [834, 860], [828, 882], [832, 898]], 11, 82);
};
const mail = (t: ReturnType<typeof tube>, seed: number) => {
  fill(rough(t.poly, 2, seed, 4, true), INK);
  for (let r = 0; r < 26; r++) for (let k = -8; k <= 8; k++) { const u = r / 25, v = (k + (r % 2) * 0.5) / 8, p = t.pt(u, v * 44), l = t.lit(p[0], p[1]); if (rnd(seed, r, k) > ease(0.05, 0.8, l) * 1.2) continue; line([t.pt(u, v * 44 - 2.6), t.pt(u + 0.022, v * 44), t.pt(u, v * 44 + 2.6)], 1.5, BONE, { a: 0.2, b: 0.3, shake: 0 }); }
};
const cop = (c: P, r: number, seed: number, a = 0, wing = true) => {
  const g = frame(c, r / 50, a), inv = undo(c, r / 50, a);
  if (wing) form(rough([[-6, -34], [30, -62], [72, -58], [92, -20], [76, 28], [36, 46], [0, 34]].map(([x, y]) => g(x, y)), 0.7, seed, 4), new Tone(0).op((x, y) => { const [u, v] = inv(x, y); return plate(swell((u - 30) / 80, v / 70) - 0.2 - 0.004 * u); }).op(wear(seed)), (x, y) => { const [u, v] = inv(x, y); return atan2(v, u + 10) + a; }, { gap: 3.4, len: 46, line: 3.6, seed });
  const p = [[-46, -14], [-30, -42], [4, -48], [36, -30], [50, 2], [34, 34], [0, 44], [-34, 30]].map(([x, y]) => g(x, y));
  const T = new Tone(0).op((x, y) => { const [u, v] = inv(x, y); return plate(swell(u / 54, v / 50) - 0.05 - (v > u * 0.25 ? 0.3 : 0)); }).op(wear(seed + 2, 0.7));
  form(rough(p, 0.6, seed, 4), T, (x, y) => { const [u, v] = inv(x, y); return a + (v > u * 0.25 ? 0.9 : -0.6) + u * 0.006; }, { gap: 3.4, len: 40, line: 4, seed: seed + 1 });
  line([g(-44, -10), g(0, 1), g(48, 12)], 2.6, INK, { a: 0.1, b: 0.1 });
};
const rightArm = () => {
  mail(tube([1420, 510], [1496, 650], [[0, 48, 50], [1, 40, 44]]), 7);
  plateTube([1500, 668], [1384, 744], [[0, 48, 44], [0.14, 54, 50], [0.6, 40, 40], [0.9, 30, 32], [1, 40, 42]], 63, { ring: [0.34, 0.66] });
  cop([1500, 660], 46, 66, -0.1);
};

const sword = () => {
  const G = GRIP, T0 = TIP, L = dist(G, T0), a = atan2(T0[1] - G[1], T0[0] - G[0]);
  const f = (u: number, v: number): P => [G[0] + cos(a) * u - sin(a) * v, G[1] + sin(a) * u + cos(a) * v], inv = undo(G, 1, a), s = 46;
  const nick = (u: number, k: number) => -(noise(u * 0.05, k) > 0.74 ? 9 * noise(u * 0.3, k + 1) : 0) + noise(u * 0.13, k + 2) * 2;
  const top: P[] = [], low: P[] = [], mid: P[] = [];
  for (let u = s; u <= L; u += 5) { const w = mix(40, 33, u / L); top.push(f(u, w + nick(u, 3))); low.push(f(u, -w - nick(u, 6))); mid.push(f(u, -2)); }
  const face = [...top, ...mid.slice().reverse()], under = [...mid, ...low.slice().reverse()];
  const A = new Tone(0.05).op((x, y, t) => { const [u, v] = inv(x, y); return t + 0.8 * ease(s + 90, s, u) + 0.9 * ease(L - 110, L, u) + 0.75 * ease(0.5, 0.72, noise(u * 0.014, v * 0.03, 4)) + 0.6 * ease(16, 2, v); });
  form(face, A, () => a + PI / 2 - 0.5, { gap: 3.3, len: 40, line: 0, seed: 4 });
  const B = new Tone(1.05).op((x, y, t) => { const [u, v] = inv(x, y); return t - 0.62 * ease(-16, -34, v) * ease(0.3, 0.6, noise(u * 0.02, 9)); });
  form(under, B, () => a + PI / 2 + 0.6, { dark: true, gap: 4, len: 26, line: 0, seed: 9 });
  line(top, 3, INK, { raw: true, a: 0, b: 0, belly: 0 }); line(mid, 2.4, INK, { raw: true, a: 0, b: 0, belly: 0 }); line(mid.map((p) => [p[0] + sin(a) * -16, p[1] + cos(a) * 16]), 1.4, INK, { raw: true, a: 0.1, b: 0.3 });
  for (let i = 0; i < 14; i++) { const u = s + 60 + i * 21, r = (k: number) => rnd(i, k) * 9 - 4.5; line([f(u, 6), f(u + r(1), 20)], 2, INK, { a: 0.1, b: 0.2 }); if (i % 3) line([f(u - 5, 10 + r(2) * 0.4), f(u + 6 + r(3) * 0.4, 14)], 1.8, INK, { a: 0.1, b: 0.3 }); }
  for (const [u, v, l] of [[190, 38, 26], [300, 37, 18], [410, 35, 22], [250, 38, 10]]) line([f(u, v), f(u + 6, v - l * 0.5), f(u + 1, v - l)], 2.4, INK, { a: 0, b: 0.8 });
  // grip and pommel
  plateTube(f(s, 0), f(-96, 0), [[0, 10, 10], [1, 9, 9]], 90, { w: 3 }); for (let i = 0; i < 12; i++) line([f(-86 + i * 11, -10), f(-81 + i * 11, 10)], 2.2, INK, { a: 0, b: 0 });
  const pm = f(-108, 0); cop(pm, 18, 91, a, false);
  const gd = tube(f(s, 104), f(s, -108), [[0, 5, 8], [0.06, 12, 12], [0.2, 7, 8], [0.42, 9, 9], [0.5, 15, 16], [0.58, 9, 9], [0.8, 7, 8], [0.94, 12, 12], [1, 5, 8]]);
  form(rough(gd.poly, 0.7, 5, 4, true), new Tone(0).op((x, y) => plate(gd.lit(x, y) - 0.05)), gd.ang(0.3), { gap: 3.2, len: 30, line: 3.6 });
  // the gauntlet closing over the grip
  const hd = (u: number, v: number) => f(u - 26, v);
  const back = rough([hd(-46, 26), hd(-20, 42), hd(24, 40), hd(46, 24), hd(44, 2), hd(-44, 2)], 0.8, 5, 4);
  form(back, new Tone(0).op((x, y) => { const [u, v] = inv(x, y); return plate(swell(-(u + 26) / 60, -(v - 18) / 34)); }), () => a + PI / 2, { line: 3.6, len: 30, seed: 40 });
  for (let i = 0; i < 4; i++) { const u = 34 - i * 23; plateTube(hd(u, 12), hd(u - 6, -24), [[0, 11, 11], [0.2, 13, 12], [0.55, 11, 11], [0.62, 12, 12], [1, 9, 9]], 92 + i, { w: 2.8, ring: [0.58] }); }
};

const head = () => {
  const O: P = [1128, 372], S = 1.2, R = 0.06, f = frame(O, S, R), F = (p: number[][]) => p.map(([x, y]) => f(x, y)), inv = undo(O, S, R);
  // cloth falling behind the jaw to the shoulder, torn into strips
  const veil = rough(F([[20, -56], [56, -44], [72, -8], [78, 40], [98, 84], [128, 112], [120, 118], [138, 150], [112, 132], [104, 166], [86, 128], [74, 170], [58, 122], [40, 146], [28, 96], [10, 60]]), 0.8, 4, 3);
  const V = new Tone(0.35).grad(f(20, 0), f(80, 0), 0.55, 1);
  for (const [i, p] of [[[48, -40], [58, 20], [70, 80], [88, 126]], [[60, -30], [70, 30], [88, 84], [112, 128]], [[34, 0], [44, 60], [60, 118]], [[24, 40], [36, 90], [42, 140]]].entries()) V.dark(F(p), 13, 0.9, i % 2 ? 1 : 1).light(F(p.map(([x, y]) => [x + 5, y])), 6, 0.9);
  form(veil, V, (x, y) => { const [, v] = inv(x, y); return PI / 2 - 0.1 - 0.35 * ease(20, 130, v); }, { gap: 3.2, len: 80, line: 3, seed: 3, turn: 0.5 });
  // face: what the cloth shows of it
  const face = rough(F([[-44, -50], [-52, -26], [-49, -8], [-51, 6], [-56, 20], [-51, 38], [-47, 56], [-38, 74], [-22, 88], [-2, 90], [18, 82], [34, 66], [46, 44], [54, 14], [56, -18], [50, -50], [10, -60]]), 0.7, 7, 3);
  const T = new Tone(0.06);
  T.grad(f(2, 0), f(44, 12), 0, 1.15).grad(f(0, 56), f(14, 86), 0, 1).grad(f(0, -26), f(0, -52), 0.1, 0.95);
  T.blob(f(-28, -3), 19, 18, 1.2, 0.1, 0.5).blob(f(14, -4), 25, 19, 1.2, -0.12, 0.5).blob(f(-46, 34), 9, 26, 0.7, 0.1, 0.8);
  T.dark(F([[-44, -20], [-28, -21], [-14, -10], [4, -23], [22, -26], [42, -14]]), 17, 0.9, 1);
  T.light(F([[-46, -30], [-26, -31], [-12, -22], [6, -34], [26, -36]]), 9, 0.7);
  T.dark(F([[-9, -6], [-13, 10], [-20, 26]]), 15, 0.85, -1).light(F([[-14, -8], [-19, 8], [-27, 24]]), 6, 0.9);
  T.blob(f(-18, 32), 14, 9, 1.2, -0.2, 0.6);
  T.dark(F([[46, 2], [26, 16], [14, 32], [12, 52]]), 24, 1, -1).light(F([[40, 2], [22, 12], [8, 26]]), 8, 0.8);
  T.dark(F([[-50, 18], [-42, 30], [-38, 48]]), 10, 0.7, -1);
  T.blob(f(-14, 58), 29, 14, 1.2, -0.06, 0.45).dark(F([[-34, 68], [-16, 71], [6, 66]]), 11, 0.8, 1);
  for (const [x, y, x2, y2] of [[-30, 50, -40, 38], [-16, 48, -18, 38], [2, 50, 10, 38], [8, 56, 26, 52], [4, 62, 20, 74], [-12, 65, -10, 80], [-28, 62, -36, 74]]) T.dark(F([[x, y], [(x + x2) / 2 + 1, (y + y2) / 2], [x2, y2]]), 5, 0.9);
  T.dark(F([[-34, -50], [-40, -38], [-46, -28]]), 7, 0.7, 1).dark(F([[4, -52], [0, -40], [-6, -30]]), 7, 0.6, 1).dark(F([[30, -50], [36, -34], [46, -22], [50, 6]]), 10, 0.8, 1);
  form(face, T, (x, y) => { const [u, v] = inv(x, y); return R + PI / 2 + u * 0.007 * (v > 10 ? -1 : 0.6) + 0.25; }, { gap: 2.7, len: 46, line: 3, seed: 5, cross: 0.42, turn: 0.95, wander: 0.2 });
  for (const [x, y, r] of [[-29, -4, 1.7], [12, -5, 2.1]]) { const p = f(x, y); fill([[p[0] - r * 1.5, p[1]], [p[0], p[1] - r], [p[0] + r * 1.5, p[1]], [p[0], p[1] + r]], BONE); }
  // stitches where the cloth was closed over his mouth, most of them bitten through
  for (let i = 0; i < 6; i++) { const x = -35 + i * 8; line(F([[x, 45 + rnd(i) * 3], [x + 2, 50 + rnd(i, 1) * 3]]), 2, INK, { a: 0, b: 0 }); if (i % 2 === 0) line(F([[x + 1, 48], [x + 2, 57], [x + 1, 66]]), 1.5, BONE, { a: 0, b: 0.1 }); }
  // crown: square iron nails set in a band
  for (const [i, [x, t, w]] of [[-50, -112, 7], [-33, -140, 8], [-11, -176, 9.5], [15, -122, 9], [36, -158, 8.5], [54, -108, 7]].entries()) {
    const y = -50 - 9 * cos(x / 40), l = x * 0.16, c = [x + l + w * 0.1, t], broke = i === 3;
    const left = F(broke ? [[x - w, y], [x - w * 0.7, t + 6], [x - 1, t - 4], [x + w * 0.1, y]] : [[x - w, y], [x + l * 0.8 - w * 0.55, t + 16], c, [x + w * 0.1, y]]), right = F(broke ? [[x + w * 0.1, y], [x - 1, t - 4], [x + w * 0.7, t + 14], [x + w, y]] : [[x + w * 0.1, y], c, [x + l * 0.8 + w * 0.5, t + 18], [x + w, y]]);
    fill(left, BONE); fill(right, INK);
    feather([left[3], left[2]], w * 1.1, INK, { side: -1, gap: 2.6, w: 1.4, slant: 0.2, seed: i, prof: (u) => 1 - 0.4 * u, m: new Mask(left) }); line([left[0], left[1], left[2]], 2.2, INK, { raw: true, a: 0, b: 0 });
    for (let k = 0; k < 3; k++) { const p = lerp(left[0], left[1], 0.2 + 0.25 * k + 0.1 * rnd(i, k)); line([p, [p[0] + 5, p[1] + 3]], 1.6, INK, { a: 0, b: 0.5 }); }
  }
  const band = rough(F([[-56, -46], [-44, -58], [-16, -66], [18, -67], [48, -58], [62, -42], [62, -26], [44, -42], [16, -50], [-16, -49], [-42, -42], [-55, -29]]), 0.7, 9, 3);
  const B = new Tone(0.1).grad(f(-20, 0), f(56, 0), 0.05, 1.1).dark(F([[-55, -32], [-42, -45], [-16, -52], [16, -53], [44, -45], [62, -29]]), 7, 0.8, -1).blob(f(-46, -46), 10, 14, 0.7);
  form(band, B, (x, y) => { const [u] = inv(x, y); return PI / 2 + u * 0.004; }, { gap: 2.7, len: 20, line: 3.4 });
  for (const [x, y] of [[-34, -52], [-4, -58], [28, -57]]) { const p = f(x, y); fill(rough([[p[0] - 4, p[1]], [p[0], p[1] - 4], [p[0] + 4, p[1]], [p[0], p[1] + 4]], 0.4, x, 2), INK); line([[p[0] - 3, p[1] - 1], [p[0], p[1] - 3]], 1.4, BONE); }
  for (const [x, l] of [[-30, 18], [-3, 34], [29, 22]]) line(F([[x, -48], [x + 1, -48 + l * 0.6], [x - 1, -48 + l]]), 2, INK, { a: 0, b: 0.4 });
};

const collar = () => {
  const e: P[] = [[966, 452], [1010, 420], [1070, 436], [1130, 466], [1200, 462], [1270, 430], [1330, 408], [1376, 430]];
  const p = rough([[940, 440], [990, 376], [1080, 344], [1200, 334], [1316, 332], [1380, 362], [1408, 420], [1350, 476], [1270, 500], [1190, 512], [1110, 508], [1030, 490], [970, 480]], 3, 4); fill(p, INK);
  pelt([[1392, 430], [1340, 470], [1260, 494], [1180, 504], [1100, 500], [1020, 482], [950, 456]], 34, INK, { side: 1, gap: 10, w: 7, slant: 0.4, seed: 3 });
  for (let r = 0; r < 5; r++) pelt([[1384 - r * 6, 412 - r * 10], [1330, 446 - r * 15], [1250, 472 - r * 16], [1180, 484 - r * 16], [1100, 480 - r * 16], [1030, 462 - r * 15], [962, 438 - r * 9]], 26, BONE, { side: 1, gap: 17, w: 1.7, slant: 0.5, seed: 11 + r, from: r < 3 ? 0.02 : 0.3 });
};

export const kingBody = () => { cape(); chest(); rightArm(); pauldron([1396, 440], 0.98, 0.5, 1, 20); pauldron([926, 448], 0.96, -0.42, -1, 30); collar(); head(); };
export const kingReach = () => { leftArm(); pauldron([926, 448], 0.96, -0.42, -1, 30); };
export { sword };
