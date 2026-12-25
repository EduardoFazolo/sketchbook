// Costermonger, a display roman for selling things. Every outline below is drawn by hand as numbers.
// Rules of the family: plump rounds, an inside shape that leans like the core of a cut apple,
// serifs sliced to a point, and one apple pip used for dots, commas, quotes and terminals.
import { Contour, Glyph, M, meet, ribbon, type Pt } from './pen.ts';

export const CAP = 700, XH = 494, ASC = 752, DESC = -222;
const O = 13;

export type Face = { glyphs: Record<string, Glyph>; bear: Record<string, [number, number]>; hair: number; kern: (a: string, b: string) => number; adv: (c: string) => number };

export function cutFace(H = 30, loose = 0): Face {
  const V = 140, VO = 154, v = 120, vo = 130, T = H - 4, TH = H + 8;
  const G: Record<string, Glyph> = {}, bear: Face['bear'] = {};
  let g = new Glyph();
  const make = (name: string, l: number, r: number, f: () => void) => { g = new Glyph(); f(); G[name] = g; bear[name] = [l, r]; };

  // A leg between two heights, straight or leaning, with a sliced serif wherever a length is given.
  const leg = (x0: number, x1: number, y0: number, X0: number, X1: number, y1: number, s: { bl?: number; br?: number; tl?: number; tr?: number; b?: number; top?: [Pt, Pt] } = {}) => {
    const { bl = 0, br = 0, tl = 0, tr = 0, b = 62 } = s, FA = 0.82, FB = 0.72;
    const at = (a: number, z: number, y: number) => a + ((z - a) * (y - y0)) / (y1 - y0);
    const L = (y: number) => at(x0, X0, y), Rr = (y: number) => at(x1, X1, y);
    const aL = Math.atan2(y1 - y0, X0 - x0) * 180 / Math.PI, aR = Math.atan2(y1 - y0, X1 - x1) * 180 / Math.PI;
    // The bracket shrinks on the closed side of a leaning leg.
    const B = (open: number) => T + b * Math.max(0.3, Math.min(1.1, 0.3 + (open - 58) / 45));
    const bR = B(aR), bL = B(180 - aL), tL = B(aL), tR = B(180 - aR);
    const p = M(x0 - bl, y0).l(x1 + br, y0);
    if (br) p.l(x1 + br - 5, y0 + T).c(Rr(y0 + bR), y0 + bR, 180, aR, FA, FB);
    if (s.top) p.l(...s.top[1], ...s.top[0]);
    else {
      p.l(Rr(tr ? y1 - tR : y1), tr ? y1 - tR : y1);
      if (tr) p.c(X1 + tr - 5, y1 - T, aR, 0, FB, FA).l(X1 + tr, y1);
      p.l(X0 - tl, y1);
      if (tl) p.l(X0 - tl + 5, y1 - T).c(L(y1 - tL), y1 - tL, 0, aL - 180, FA, FB);
    }
    p.l(L(bl ? y0 + bL : y0), bl ? y0 + bL : y0);
    if (bl) p.c(x0 - bl + 5, y0 + T, aL - 180, 180, FB, FA);
    return p;
  };
  const stem = (x0: number, x1: number, y0: number, y1: number, s = {}) => leg(x0, x1, y0, x0, x1, y1, s);
  // Lowercase stem whose head is one slanted slice.
  const flag = (x0: number, x1: number, y0: number, y1: number, s: { bl?: number; br?: number; len?: number } = {}) => {
    const { bl = 0, br = 0, len = 62 } = s, b = 52, p = M(x0 - bl, y0).l(x1 + br, y0);
    if (br) p.l(x1 + br - 5, y0 + T).c(x1, y0 + T + b, 180, 90, 0.82, 0.72);
    p.l(x1, y1 + 6).l(x1 - 14, y1 + 6).c(x0 - len, y1 - 46, 212, 186, 0.8).l(x0 - len, y1 - 46 - T * 0.8).c(x0, y1 - 46 - T - 46, -6, -90, 0.85, 0.75);
    p.l(x0, bl ? y0 + T + b : y0);
    if (bl) p.c(x0 - bl + 5, y0 + T, -90, 180, 0.72, 0.82);
    return p;
  };
  const box = (a: number, b: number, c: number, d: number) => M(a, b).l(c, b, c, d, a, d);
  // Round letter: an upright plump outside and a leaning inside.
  const oval = (cx: number, cy: number, rx: number, ry: number, dx = 0, dy = 0, f = 1.06, f2 = f) =>
    M(cx - dx, cy + ry).c(cx - rx, cy + dy, 180, -90, f2, f).c(cx + dx, cy - ry, -90, 0, f, f2).c(cx + rx, cy - dy, 0, 90, f2, f).c(cx - dx, cy + ry, 90, 180, f, f2);
  const ring = (cx: number, cy: number, rx: number, ry: number, th: number, dx = 30, dy = 40, h = H) => {
    g.add(oval(cx, cy, rx, ry)); g.cut(oval(cx, cy, rx - th, ry - h, dx, dy, 1.1, 0.96));
  };
  // The pip. Round at the bottom, sharp at the top, leaning a little to the right.
  const pip = (cx: number, cy: number, r = 76, lean = -24, long = 1.5) => {
    const a = lean * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return M(0, long * r).c(r, 0, -38, -90, 0.95, 1.05).c(0, -r, -90, 180, 1.02).c(-r, 0, 180, 90, 1.02).c(0, long * r, 90, 38, 1.05, 0.95)
      .map((x, y): Pt => [cx + x * c - y * s, cy + x * s + y * c]);
  };
  const comma = (cx: number, cy: number, r = 76) =>
    M(cx, cy + r).c(cx + r, cy - 6, 0, -90, 1.05).c(cx - r * 0.75, cy - r * 2.45, -90, 218, 1.05).l(cx - r * 0.88, cy - r * 2.22).c(cx + r * 0.12, cy - r * 0.98, 40, 96).c(cx - r, cy, 172, 90, 1).c(cx, cy + r, 90, 0, 1.05);

  /* ---------- Capitals ---------- */
  const beakUp = (x: number, w: number, deep: number, y = CAP) => M(x - w, y).l(x, y, x + 8, y - deep, x - 8, y - deep).c(x - w, y - TH, 100, 180, 0.9, 0.95);
  const beakDown = (x: number, w: number, deep: number) => M(x - w, 0).l(x, 0, x + 14, deep, x - 3, deep).c(x - w, TH, -102, 180, 0.9, 0.95);
  const cs = { bl: 58, br: 58, tl: 58, tr: 58 };

  make('I', 38, 38, () => g.add(stem(0, V, 0, CAP, cs)));
  make('H', 38, 38, () => g.add(stem(0, V, 0, CAP, cs), stem(400, 400 + V, 0, CAP, cs), box(V - 5, 345, 405, 345 + TH)));
  make('E', 38, 34, () => g.add(stem(0, V, 0, CAP, { bl: 58, tl: 58 }), box(100, 0, 300, TH), box(100, CAP - TH, 300, CAP), beakDown(484, 250, 205), beakUp(456, 230, 185),
    box(V - 5, 345, 290, 345 + TH), M(250, 345 + TH).c(338, 470, 0, 82, 0.95).l(352, 470, 352, 258, 338, 258).c(250, 345, 98, 180, 0.95)));
  make('F', 38, 20, () => g.add(stem(0, V, 0, CAP, { bl: 58, tl: 58, br: 74 }), box(100, CAP - TH, 300, CAP), beakUp(462, 240, 200),
    box(V - 5, 330, 290, 330 + TH), M(250, 330 + TH).c(334, 460, 0, 82, 0.95).l(348, 460, 348, 238, 334, 238).c(250, 330, 98, 180, 0.95)));
  make('L', 38, 22, () => g.add(stem(0, V, 0, CAP, { bl: 58, tl: 58, tr: 66 }), box(100, 0, 300, TH), beakDown(470, 255, 235)));
  make('T', 22, 22, () => g.add(stem(250, 250 + V, 0, CAP, { bl: 68, br: 68 }), box(150, CAP - TH, 490, CAP), beakUp(628, 235, 215),
    beakUp(628, 235, 215).map((x, y) => [640 - x, y])));
  make('D', 38, 30, () => {
    g.add(stem(0, V, 0, CAP, { bl: 58, tl: 58 }), M(70, CAP).l(290, CAP).c(666, 350, 0, -90, 1.04, 1.08).c(290, 0, -90, 180, 1.08, 1.04).l(70, 0));
    g.cut(M(120, CAP - TH).l(262, CAP - TH).c(666 - VO, 330, 0, -90, 1, 1.12).c(286, TH, -90, 180, 1.06, 0.96).l(120, TH));
  });
  make('B', 38, 28, () => {
    g.add(stem(0, V, 0, CAP, { bl: 58, tl: 58 }));
    g.add(M(70, CAP).l(290, CAP).c(494, 540, 0, -90, 1.04, 1.06).c(300, 364, -90, 180, 1.06, 1).l(70, 364));
    g.cut(M(120, CAP - TH).l(262, CAP - TH).c(494 - 142, 530, 0, -90, 1.02, 1.08).c(262, 364 + H, -90, 180, 1.02).l(120, 364 + H));
    g.add(M(70, 364 + H).l(300, 364 + H).c(552, 192, 0, -90, 1, 1.06).c(300, 0, -90, 180, 1.06, 1.04).l(70, 0));
    g.cut(M(120, 364).l(272, 364).c(552 - VO, 184, 0, -90, 1.02, 1.08).c(284, TH, -90, 180, 1.06, 1).l(120, TH));
  });
  make('P', 38, 14, () => {
    g.add(stem(0, V, 0, CAP, { bl: 58, tl: 58, br: 74 }));
    g.add(M(70, CAP).l(300, CAP).c(548, 508, 0, -90, 1.04, 1.07).c(300, 306, -90, 180, 1.07, 1.02).l(70, 306));
    g.cut(M(120, CAP - TH).l(268, CAP - TH).c(548 - VO, 496, 0, -90, 1.02, 1.1).c(278, 306 + H, -90, 180, 1.04, 0.98).l(120, 306 + H));
  });
  make('R', 38, 4, () => {
    g.add(stem(0, V, 0, CAP, { bl: 58, tl: 58, br: 48 }));
    g.add(M(70, CAP).l(300, CAP).c(530, 526, 0, -90, 1.04, 1.07).c(300, 346, -90, 180, 1.07, 1.02).l(70, 346));
    g.cut(M(120, CAP - TH).l(268, CAP - TH).c(530 - VO, 516, 0, -90, 1.02, 1.1).c(272, 346 + H, -90, 180, 1.04, 0.98).l(120, 346 + H));
    g.add(M(230, 346 + H).l(330, 346 + H).c(548, 214, 0, -90, 1.02, 1.05).l(548, 128).c(612, 32, -90, 0, 1).c(676, 104, 0, 82, 1).l(694, 100).c(566, -12, -98, 180, 1.05).c(404, 128, 180, 90, 1.08).l(404, 224).c(272, 346, 90, 180, 1.05).l(230, 346));
  });
  make('O', 30, 30, () => ring(356, 350, 356, 350 + O, VO, 40, 52));
  make('Q', 30, 26, () => {
    ring(356, 350, 356, 350 + O, VO, 40, 52);
    g.add(M(270, 30).c(424, 94, 62, -36, 1).c(770, -96, -38, 8, 1).l(774, -112).c(600, -172, 216, 180, 1).c(370, -4, 180, 122, 1).l(270, 30));
  });
  make('C', 30, 30, () => g.add(
    M(368, CAP + O).c(0, 346, 180, -90, 1.06).c(376, -O, -90, 0, 1.06).c(636, 176, 0, 66, 1).l(618, 184).c(404, -O + TH, 246, 180, 1.02).c(VO, 372, 180, 90, 1, 1.1).c(352, CAP + O - H, 90, 0, 1.1, 1).c(588, 462, 0, -82, 1).l(606, 462, 606, 708, 586, 708).c(556, 650, 250, 150, 1).c(368, CAP + O, 146, 180, 1)));
  make('G', 30, 26, () => g.add(
    M(368, CAP + O).c(0, 346, 180, -90, 1.06).c(376, -O, -90, 0, 1.06).c(640, 72, 0, 40, 1).l(640, 200, 500, 200, 500, 92).c(400, -O + TH, 228, 180, 0.9, 1).c(VO, 372, 180, 90, 1, 1.1).c(352, CAP + O - H, 90, 0, 1.1, 1).c(590, 482, 0, -82, 1).l(608, 482, 608, 708, 588, 708).c(558, 652, 250, 144, 1).c(368, CAP + O, 146, 180, 1),
    stem(500, 640, 72, 318, { tl: 66, tr: 48, b: 52 })));
  make('J', 8, 34, () => g.add(stem(188, 188 + V, 300, CAP, { tl: 62, tr: 58 }),
    M(188 + V, 320).l(188 + V, 168).c(128, -O, -90, 180, 1.05).c(0, 98, 180, 90, 1.04).c(72, 168, 90, 0, 1.04).c(138, 100, 0, -90, 1.02).c(152, -O + H, -90, 0, 1, 0.95).c(188, 150, 0, 90, 1).l(188, 320)));
  make('U', 26, 26, () => g.add(stem(0, V, 340, CAP, { tl: 58, tr: 58 }), stem(462, 462 + TH, 340, CAP, { tl: 62, tr: 58 }),
    M(0, 360).l(0, 216).c(262, -O, -90, 0, 1.06).c(462 + TH, 210, 0, 90, 1.06).l(462 + TH, 360, 462, 360, 462, 212).c(290, -O + TH + 6, -90, 180, 1.06, 1).c(V, 214, 180, 90, 1.02, 1.08).l(V, 360)));
  make('N', 28, 28, () => g.add(stem(60, 60 + TH, 0, CAP, { bl: 60, br: 60, tl: 60 }), stem(530, 530 + TH, 88, CAP, { tl: 60, tr: 58 }),
    M(60, CAP).l(172, CAP, 530 + TH, 90, 530 + TH, -O, 508, -O, 60, CAP - 142)));
  make('M', 28, 32, () => {
    g.add(stem(58, 58 + TH, 0, CAP, { bl: 58, br: 58, tl: 58 }), stem(590, 590 + V, 0, CAP, { bl: 58, br: 58, tr: 58 }));
    g.add(M(58, CAP).l(200, CAP, 400, 190, 372, 0, 350, 0, 58, CAP - 132));
    g.add(M(590, CAP).l(640, CAP, 640, CAP - 60, 590, CAP - 90, 372, 0, 350, 0, 356, 104));
  });
  const vee = (w: number, h: number, th: number, tn: number, s: number, y = h): Contour[] => {
    // Thick arm down from the left, thin arm up to the right, both sliced to one narrow foot.
    const foot = w * 0.5 + 8, half = 15, a: Pt = [0, h], b: Pt = [foot - half, -O], c: Pt = [w, h], e: Pt = [foot + half, -O];
    const thinIn: Pt = [w - tn, h], thinDir: Pt = [thinIn[0] - (c[0] - e[0]), -O];
    const thickIn: Pt = [th, h], thickDir: Pt = [thickIn[0] + (b[0] - a[0]), -O], crotch = meet(thinIn, thinDir, thickIn, thickDir);
    const slope = (p: Pt, q: Pt) => (t: number): Pt => [p[0] + ((q[0] - p[0]) * t) / (h + O), h - t];
    const L = slope(a, b), Li = slope(thickIn, thickDir), Rr = slope(c, e), Ri = slope(thinIn, thinDir), d = T + 60, k = T + 32, z = s + 18, dn = Math.atan2(-(h + O), b[0]) * 180 / Math.PI, up = Math.atan2(h + O, c[0] - e[0]) * 180 / Math.PI;
    return [M(-s, h).l(th + z, h, th + z - 5, h - T).c(...Li(k), 180, dn, 0.82, 0.72).l(...crotch).l(...Ri(k)).c(w - tn - z + 5, h - T, up, 180, 0.72, 0.82).l(w - tn - z, h, w + s, h, w + s - 5, h - T).c(...Rr(d), 180, up - 180, 0.86, 0.76).l(...e).l(...b).l(...L(d)).c(-s + 5, h - T, dn + 180, 180, 0.76, 0.86)];
  };
  make('V', 6, 6, () => g.add(...vee(610, CAP, 156, TH + 6, 48)));
  make('W', 6, 6, () => {
    const a = vee(500, CAP, 150, TH + 6, 46), b = vee(500, CAP, 150, TH + 6, 46).map((p) => p.map((x, y) => [x + 384, y]));
    g.add(...a, ...b);
  });
  make('A', 6, 6, () => {
    const w = 636, apex = w * 0.5 - 14, th = 156, tn = TH + 6, h = CAP + O, s = 48;
    const oL: Pt = [0, 0], aL: Pt = [apex - 16, h], oR: Pt = [w, 0], aR: Pt = [apex + 16, h], iL: Pt = [tn, 0], iL2: Pt = [tn + aL[0], h], iR: Pt = [w - th, 0], iR2: Pt = [w - th + aR[0] - w, h];
    const top = meet(iL, iL2, iR, iR2), at = (p: Pt, q: Pt, y: number): Pt => [p[0] + ((q[0] - p[0]) * y) / h, y], d = T + 60, k = T + 32, z = s + 18;
    const uL = Math.atan2(h, aL[0]) * 180 / Math.PI, dR = Math.atan2(-h, w - aR[0]) * 180 / Math.PI;
    g.add(M(-s, 0).l(tn + z, 0, tn + z - 5, T).c(...at(iL, iL2, k), 180, uL, 0.82, 0.72).l(...top).l(...at(iR, iR2, k)).c(w - th - z + 5, T, dR, 180, 0.72, 0.82).l(w - th - z, 0, w + s, 0, w + s - 5, T).c(...at(oR, aR, d), 180, dR + 180, 0.86, 0.76).l(...aR, ...aL).l(...at(oL, aL, d)).c(-s + 5, T, uL - 180, 180, 0.76, 0.86));
    g.add(M(...at(iL, iL2, 206)).l(...at(iR, iR2, 206), ...at(iR, iR2, 206 + TH), ...at(iL, iL2, 206 + TH)));
  });
  make('Y', 2, 2, () => {
    g.add(stem(232, 232 + V, 0, 300, { bl: 66, br: 66 }));
    g.add(leg(232, 232 + V, 300, 0, 160, CAP, { tl: 46, tr: 58 }));
    g.add(leg(V + 190 - H, 232 + V, 300, 556, 556 + TH + 4, CAP, { tl: 58, tr: 46 }));
  });
  make('X', 8, 8, () => {
    g.add(leg(432, 600, 0, 16, 184, CAP, { bl: 42, br: 46, tl: 46, tr: 42 }));
    g.add(leg(20, 20 + TH + 8, 0, 520, 520 + TH + 8, CAP, { bl: 46, br: 62, tl: 62, tr: 46 }));
  });
  // The heavy leg of K and k is cut along the thin arm it grows from.
  const kick = (arm: number[], out: number[], lean: number, s: { bl: number; br: number; b?: number }) => {
    const [ax0, ax1, ay0, aX0, aX1, ay1] = arm, [x0, x1] = out, lo: Pt = [(ax0 + ax1) / 2, ay0], hi: Pt = [(aX0 + aX1) / 2, ay1];
    const up = (x: number): Pt => meet([x, 0], [x + Math.cos(lean * Math.PI / 180), Math.sin(lean * Math.PI / 180)], lo, hi), l = up(x0), q = up(x1);
    const far = (x: number) => x + Math.cos(lean * Math.PI / 180) / Math.sin(lean * Math.PI / 180) * 600;
    return leg(x0, x1, 0, far(x0), far(x1), 600, { ...s, top: [l, q] });
  };
  make('K', 38, 4, () => {
    const arm = [72, 72 + TH + 10, 177.4, 502, 502 + TH + 10, CAP] as const;
    g.add(stem(0, V, 0, CAP, { bl: 58, br: 44, tl: 58, tr: 48 }), leg(...arm, { tl: 60, tr: 48 }), kick([...arm], [466, 634], 121, { bl: 56, br: 40 }));
  });
  make('Z', 28, 28, () => g.add(box(110, CAP - TH, 520, CAP), beakUp(560, 235, 200).map((x, y) => [560 - x, y]), M(372, CAP).l(536, CAP, 536, CAP - 12, 167, 0, 0, 0, 0, 12), box(20, 0, 380, TH), beakDown(552, 250, 220)));

  const ess = (w: number, h: number, th: number, bh: number) => {
    // Two bowls off one spine. The upper bowl is smaller and the thick runs through the middle.
    const t = h + O, X = (k: number) => k * w, Y = (k: number) => k * h, n = w * 0.034, hu = H, hl = H + 3, A = -31;
    g.add(M(X(0.47), t).c(X(0.045), Y(0.74), 180, -90, 1.04, 1.06).c(X(0.375), Y(0.462), -90, A, 1.02, 1).c(X(0.735), Y(0.196), A, -90, 1, 1.1)
      .c(X(0.48), -O + hl, -90, 180, 1.04, 1).c(X(0.075), bh, 180, 97, 1).l(X(0.075) - n, bh, X(0.03), -8, X(0.03) + n * 1.05, -8).c(X(0.155), 0.074 * h, 72, -35, 0.9, 1).c(X(0.52), -O, -35, 0, 1)
      .c(X(1), Y(0.27), 0, 90, 1.04, 1.06).c(X(0.66), Y(0.558), 90, 180 + A, 1.02, 1).c(X(0.31), Y(0.812), 180 + A, 90, 1, 1.1).c(X(0.49), t - hu, 90, 0, 1.04, 1).c(X(0.865), h - bh * 0.98, 0, -83, 1).l(X(0.865) + n, h - bh * 0.98, X(0.905), h + 6, X(0.905) - n * 1.05, h + 6).c(X(0.79), h - 0.07 * h, 252, 145, 0.9, 1).c(X(0.47), t, 145, 180, 1));
  };
  make('S', 34, 34, () => ess(520, CAP, V, 226));

  /* ---------- Lowercase ---------- */
  const fs = { bl: 46, br: 46 };
  const arch = (x: number, r: number, foot = true, top = XH) => {
    // Leaves the stem thin, gathers weight over the shoulder and drops into the next stem.
    g.add(M(x - 30, top - 150).l(x - 30, top - 118).c(x + (r - x) * 0.56, top + O, 58, 0, 0.86, 1).c(r, top - 150, 0, -90, 1.05, 1.02).l(r, 60, r - v, 60, r - v, top - 172).c(x + (r - x) * 0.325, top + O - 44, 90, 180, 1.02, 0.95).c(x - 6, top - 158, 180, 246, 0.95, 0.8));
    if (foot) g.add(stem(r - v, r, 0, 200, { ...fs, b: 52 }));
  };
  make('n', 26, 24, () => { g.add(flag(0, v, 0, XH, fs)); arch(v, 442); });
  make('h', 26, 24, () => { g.add(flag(0, v, 0, ASC, fs)); arch(v, 442); });
  make('m', 26, 24, () => { g.add(flag(0, v, 0, XH, fs)); arch(v, 430); arch(430, 740); });
  make('r', 26, 4, () => {
    g.add(flag(0, v, 0, XH, { bl: 46, br: 62 }));
    g.add(M(v - 30, XH - 160).l(v - 30, XH - 128).c(286, XH + O, 62, 0, 0.9, 1).c(368, XH - 72, 0, -90, 1.05).c(300, XH - 142, -90, 180, 1.04).c(234, XH - 78, 180, 90, 1.04).c(212, XH - 34, 90, 194, 0.95, 0.9).c(v - 6, XH - 178, 200, 262, 0.9, 0.9));
  });
  make('i', 26, 24, () => { g.add(flag(0, v, 0, XH, fs)); g.add(pip(54, 634, 72)); });
  make('l', 26, 24, () => g.add(flag(0, v, 0, ASC, fs)));
  make('j', -40, 30, () => {
    g.add(flag(120, 120 + v, 100, XH));
    g.add(M(120 + v, 130).l(120 + v, -46).c(72, DESC, -90, 180, 1.05).c(-44, -130, 180, 90, 1.04).c(20, -68, 90, 0, 1.04).c(78, -128, 0, -90, 1.02).c(94, DESC + H, -90, 0, 1, 0.95).c(120, -60, 0, 90, 1).l(120, 130));
    g.add(pip(174, 634, 72));
  });
  make('u', 26, 26, () => {
    g.add(flag(0, v, 150, XH), flag(322, 322 + v, 100, XH));
    g.add(M(0, 200).l(0, 140).c(168, -O, -90, 0, 1.05).c(332, 96, 0, 56, 1, 0.9).l(332, 132).c(206, 34, 242, 180, 0.85, 1).c(v, 154, 180, 90, 0.98, 1.02).l(v, 200));
    g.add(stem(322, 322 + v, 0, 160, { br: 46, b: 52 }));
  });
  make('o', 24, 24, () => ring(256, XH / 2, 256, XH / 2 + O, vo, 28, 34));
  const bowl = (s: 1 | -1, x: number, w: number) => {
    // Shared by b d p q. The bowl meets the stem on two thin joins.
    const e = x + s * w, f = (k: number) => x + s * w * k, a = (d: number) => (s > 0 ? d : 180 - d);
    g.add(M(x - s * 20, 392).c(f(0.56), XH + O, a(52), a(0), 0.85, 1).c(e, 246, a(0), a(-90), 1.05).c(f(0.52), -O, a(-90), a(180), 1.05).c(x - s * 20, 74, a(180), a(136), 1, 0.85));
    g.cut(M(x + s * 0, 362).c(f(0.36), XH + O - 40, a(56), a(0), 0.85, 1).c(e - s * vo, 236, a(0), a(-90), 1, 1.1).c(f(0.37), -O + H + 4, a(-90), a(180), 1.06, 1).c(x + s * 0, 98, a(180), a(124), 1, 0.95));
  };
  make('b', 26, 24, () => { g.add(flag(0, v, 88, ASC)); g.add(M(0, 90).l(0, -4, 12, -4).c(v + 24, 40, 62, -32, 1).l(v, 90)); bowl(1, v, 362); });
  make('p', 26, 24, () => { g.add(flag(0, v, DESC, XH, { bl: 46, br: 56 })); bowl(1, v, 362); });
  make('q', 24, 20, () => { g.add(stem(362, 362 + v, DESC, 382, { bl: 56, br: 46 })); g.add(M(356, 380).l(362 + v, 380, 362 + v, XH + 12, 362 + v - 14, XH + 12).c(356, 404, 236, 156, 1)); bowl(-1, 362, 362); });
  make('d', 24, 26, () => { g.add(flag(362, 362 + v, 100, ASC)); g.add(stem(362, 362 + v, 0, 160, { br: 46, b: 52 })); bowl(-1, 362, 362); });
  make('c', 24, 18, () => g.add(
    M(252, XH + O).c(0, 240, 180, -90, 1.06).c(258, -O, -90, 0, 1.06).c(436, 122, 0, 62, 1).l(420, 132).c(290, 32, 238, 180, 0.95, 1).c(vo, 260, 180, 90, 1, 1.1).c(240, XH + O - H, 90, 0, 1.08, 1).c(276, 392, 0, -90, 0.95, 0.9).c(346, 304, -90, 0, 1.04).c(418, 380, 0, 90, 1.04).c(252, XH + O, 90, 180, 1.05)));
  make('e', 24, 20, () => {
    g.add(M(252, XH + O).c(0, 240, 180, -90, 1.06).c(258, -O, -90, 0, 1.06).c(456, 126, 0, 62, 1).l(440, 136).c(296, 34, 238, 180, 0.95, 1).c(vo, 226, 180, 90, 1, 1.02).l(464, 282).c(252, XH + O, 90, 180, 1.06));
    g.cut(M(vo + 2, 226 + H + 6).l(340, 262 + H + 10).c(232, XH + O - H, 90, 180, 1.06, 1).c(vo + 2, 226 + H + 6, 180, -90, 1, 1.02));
  });
  make('a', 22, 22, () => {
    g.add(M(222, XH + O).c(398, 330, 0, -90, 1.06, 1.04).l(398, 104).c(436, 34, -90, 0, 1).c(480, 74, 0, 74, 1).l(494, 68).c(398, -12, -110, 180, 1).c(288, 76, 180, 100, 1).l(278, 200, 278, 344).c(194, XH + O - H, 90, 180, 1.04, 1).c(158, 424, 180, -90, 0.95, 0.9).c(94, 312, -90, 180, 1).c(28, 380, 180, 90, 1.04).c(222, XH + O, 90, 0, 1.05));
    g.add(M(290, 298).c(0, 128, 188, -90, 1, 1).c(136, -O, -90, 0, 1.05).c(290, 78, 0, 58, 1, 0.9));
    g.cut(M(278, 298 - H - 4).c(vo - 4, 144, 190, -90, 1, 1).c(196, 44, -90, 0, 1.05).c(278, 86, 0, 54, 1, 0.9));
  });
  make('s', 26, 26, () => ess(380, XH, v, 166));
  make('t', 14, 14, () => g.add(
    M(58, XH - 30).l(58, 118).c(182, -O, -90, 0, 1.05).c(322, 96, 0, 68, 1).l(306, 104).c(222, 38, 244, 180, 0.95, 1).c(178, 100, 180, 90, 1).l(178, 640).l(160, 640).c(0, XH - T, 256, 180, 0.95, 0.7).l(0, XH - TH, 70, XH - TH),
    box(100, XH - TH, 304, XH)));
  make('f', 14, -30, () => {
    g.add(stem(62, 62 + v, 0, 560, { bl: 46, br: 62 }), box(0, XH - TH, 298, XH));
    g.add(M(62, 540).l(62, 560).c(262, ASC + O, 90, 180 - 180, 1.05).c(374, 676, 0, -90, 1.05).c(306, 606, -90, 180, 1.04).c(240, 670, 180, 90, 1.04).c(220, ASC + O - H, 90, 180, 0.95, 0.9).c(182, 580, 180, -90, 1).l(182, 540));
  });
  // The f lends its pip to the i.
  make('ﬁ', 14, 24, () => {
    g.add(stem(62, 62 + v, 0, 560, { bl: 46, br: 58 }), stem(364, 364 + v, 0, XH, fs), box(0, XH - TH, 400, XH), M(250, ASC + O).c(488, 640, 0, -90, 1.02).c(416, 566, -90, 180, 1.04).c(344, 640, 180, 90, 1.04).c(268, ASC + O - H, 90, 180, 0.95, 0.9).l(230, ASC + O - H, 230, ASC + O));
    g.add(M(62, 540).l(62, 560).c(250, ASC + O, 90, 0, 1.05).l(250, ASC + O - H).c(182, 580, 180, -90, 1).l(182, 540));
  });
  make('g', 22, 6, () => {
    ring(206, 332, 206, 162 + O, 116, 22, 24);
    g.add(M(300, 452).c(412, 486, 38, 8, 1).c(470, 506, 20, 0, 1).c(530, 446, 0, -90, 1.04).c(474, 392, -90, 180, 1.04).c(414, 440, 180, 90, 1).c(384, 460, 90, 186, 0.95, 0.9).c(320, 442, 186, 208, 1));
    g.add(M(172, 172).c(38, 74, 200, -90, 1).c(112, -16, -90, -14, 1).c(-6, -118, 200, -90, 1, 1.02).c(222, DESC - 8, -90, 0, 1.06).c(474, -62, 0, 90, 1.05).c(318, 76, 90, 180, 1.05).l(196, 80).c(142, 116, 180, 90, 1).c(206, 170, 90, 16, 1));
    g.cut(M(176, -28).l(318, -36).c(384, -92, 0, -90, 1.04).c(236, DESC - 8 + H, -90, 180, 1.05).c(100, -112, 180, 90, 1.04).c(176, -28, 90, 12, 1));
  });
  make('v', 4, 4, () => g.add(...vee(436, XH, 132, TH + 2, 38)));
  make('w', 4, 4, () => { const p = () => vee(384, XH, 128, TH + 2, 38); g.add(...p(), ...p().map((k) => k.map((x, y) => [x + 288, y]))); });
  make('y', 4, 4, () => {
    g.add(...vee(436, XH, 132, TH + 2, 38));
    g.add(M(228, 40).l(241, -O).l(203, -112).c(74, DESC, 249, 180, 1).c(-26, -148, 180, 90, 1.04).c(34, -88, 90, 0, 1.04).c(92, -146, 0, -90, 1.02).c(108, DESC + H + 2, -90, 0, 1, 0.9).c(162, -110, 0, 69, 1).l(201, -O, 215, 30));
  });
  make('x', 6, 6, () => {
    g.add(leg(292, 432, 0, 10, 150, XH, { bl: 34, br: 36, tl: 36, tr: 34, b: 46 }));
    g.add(leg(12, 12 + TH + 6, 0, 364, 364 + TH + 6, XH, { bl: 36, br: 50, tl: 50, tr: 36, b: 46 }));
  });
  make('k', 26, 4, () => {
    const arm = [60, 60 + TH + 8, 119.6, 356, 356 + TH + 8, XH] as const;
    g.add(flag(0, v, 0, ASC, { bl: 46, br: 36 }), leg(...arm, { tl: 50, tr: 38, b: 50 }), kick([...arm], [326, 468], 119, { bl: 46, br: 34, b: 50 }));
  });
  make('z', 24, 24, () => g.add(box(90, XH - TH, 360, XH), beakUp(400, 180, 150, XH).map((x, y) => [400 - x, y]), M(246, XH).l(384, XH, 384, XH - 10, 142, 0, 0, 0, 0, 10), box(20, 0, 260, TH), beakDown(396, 190, 164)));

  /* ---------- Figures ---------- */
  make('0', 28, 28, () => ring(284, 350, 284, 350 + O, 146, 28, 60));
  make('1', 34, 34, () => g.add(stem(130, 130 + V, 0, 560, { bl: 84, br: 84 }), M(130, 540).l(270, 540, 270, CAP + 6, 252, CAP + 6).c(16, 566, 224, 184, 0.9).l(16, 566 - T).c(130, 470, 0, -90, 0.9)));
  make('2', 26, 26, () => g.add(
    M(264, CAP + O).c(506, 534, 0, -90, 1.06).c(196, 116, -90, 227, 1.05, 1).l(372, 116).c(486, 226, 0, 78, 1).l(504, 226, 486, 0, 0, 0, 0, 34).c(358, 506, 44, 90, 0.95, 1.05).c(238, CAP + O - H, 90, 180, 1.05).c(164, 604, 180, -90, 0.95, 0.9).c(92, 482, -90, 180, 1).c(14, 562, 180, 90, 1.04).c(264, CAP + O, 90, 0, 1.05)));
  make('3', 26, 28, () => g.add(
    M(254, CAP + O).c(478, 548, 0, -90, 1.06).c(338, 384, -90, 196, 1).c(520, 194, -8, -90, 1.02, 1.05).c(244, -O, -90, 180, 1.06).c(0, 134, 180, 90, 1.05).c(76, 214, 90, 0, 1.04).c(150, 134, 0, -90, 1.02).c(228, -O + H, -90, 0, 0.9, 0.95).c(372, 196, 0, 90, 1.04).c(218, 358, 90, 180, 1.04).l(160, 358, 160, 358 + H, 206, 358 + H).c(336, 546, 0, 90, 1.02).c(240, CAP + O - H, 90, 180, 1.04).c(168, 610, 180, -90, 0.95, 0.9).c(98, 506, -90, 180, 1).c(24, 580, 180, 90, 1.04).c(254, CAP + O, 90, 0, 1.05)));
  make('4', 18, 24, () => {
    g.add(M(0, 172).l(0, 208, 372, CAP + 6, 462, CAP + 6, 462, 300, 322, 300, 322, 172)); g.cut(M(62, 172 + TH).l(322, 172 + TH, 322, 566));
    g.add(stem(322, 462, 0, CAP - 100, { bl: 64, br: 58 }), box(300, 172, 556, 172 + TH));
  });
  make('5', 28, 28, () => g.add(
    M(66, CAP).c(250, 692, -6, 0, 1).c(450, CAP + 8, 0, 14, 1).l(464, CAP + 4).c(300, 566, 238, 180, 1).c(66 + H, 590, 180, 168, 1).l(66 + H, 384).c(274, 446, 40, 0, 0.95, 1).c(520, 222, 0, -90, 1.06).c(244, -O, -90, 180, 1.06).c(0, 134, 180, 90, 1.05).c(76, 214, 90, 0, 1.04).c(150, 134, 0, -90, 1.02).c(228, -O + H, -90, 0, 0.9, 0.95).c(372, 214, 0, 90, 1.04).c(240, 446 - H - 6, 90, 180, 1.04).c(66 + H - 2, 326, 180, 236, 0.9, 0.9).l(66, 326)));
  const six = () => {
    ring(272, 220, 272, 220 + O, 144, 26, 34);
    g.add(M(0, 220).c(330, CAP + O, 90, 0, 1.06).c(500, 582, 0, -90, 1.05).c(428, 508, -90, 180, 1.04).c(358, 578, 180, 90, 1.04).c(322, CAP + O - H, 90, 180, 0.95, 0.9).c(144, 330, 180, -90, 1.02, 1.05).l(144, 254));
  };
  make('6', 28, 26, six);
  make('9', 26, 28, () => { six(); g = g.map((x, y) => [544 - x, CAP - y]); });
  make('7', 24, 6, () => g.add(M(18, CAP).l(512, CAP, 512, 664).c(300, 0, 236, -94, 0.95).l(146, 0).c(406, 584, 84, 52, 1).l(140, 584).c(20, 462, 180, -100, 1).l(0, 462)));
  make('8', 28, 28, () => {
    g.add(oval(268, 534, 226, 166 + O)); g.cut(oval(268, 536, 226 - 116, 166 + O - H, 24, 24, 1.08, 0.98));
    g.add(oval(270, 186, 270, 186 + O)); g.cut(oval(270, 184, 270 - 142, 186 + O - H - 2, 28, 24, 1.08, 0.98));
  });

  /* ---------- Points and signs ---------- */
  const dotY = 62;
  make('.', 34, 34, () => g.add(pip(0, dotY, 76)));
  make(',', 34, 34, () => g.add(comma(0, dotY, 76)));
  make(':', 40, 40, () => g.add(pip(0, dotY, 74), pip(0, 372, 74)));
  make(';', 40, 40, () => g.add(comma(0, dotY, 74), pip(0, 372, 74)));
  make('…', 34, 34, () => g.add(pip(0, dotY, 74), pip(236, dotY, 74), pip(472, dotY, 74)));
  make('!', 44, 44, () => g.add(pip(0, dotY, 78), M(-14, 226).l(14, 226).c(86, 640, 84, 90, 1).c(0, CAP + O, 90, 180, 1.02).c(-86, 640, 180, -90, 1.02).c(-14, 226, -90, -84, 1)));
  make('?', 26, 26, () => {
    g.add(pip(206, dotY, 78));
    g.add(M(212, CAP + O).c(440, 536, 0, -90, 1.06).c(222, 226, -90, -90, 1).l(192, 226).c(292, 536, 90, 90, 1).c(192, CAP + O - H, 90, 180, 1.04).c(144, 606, 180, -90, 0.95, 0.9).c(74, 500, -90, 180, 1).c(0, 576, 180, 90, 1.04).c(212, CAP + O, 90, 0, 1.05));
  });
  make("'", 34, 34, () => g.add(M(-10, 452).l(10, 452, 52, CAP + 20).c(-52, CAP + 20, 120, -120, 0.7)));
  make('"', 34, 34, () => { for (const k of [0, 156]) g.add(M(k - 10, 452).l(k + 10, 452, k + 52, CAP + 20).c(k - 52, CAP + 20, 120, -120, 0.7)); });
  const q = 66, qy = 652;
  make('’', 26, 26, () => g.add(comma(0, qy, q)));
  make('”', 26, 26, () => g.add(comma(0, qy, q), comma(172, qy, q)));
  const open = (x: number) => comma(0, 0, q).map((a, b) => [x - a, qy - 97 - b]);
  make('‘', 26, 26, () => g.add(open(0)));
  make('“', 26, 26, () => g.add(open(0), open(172)));
  make('-', 34, 34, () => g.add(M(0, 206).l(8, 288, 226, 288, 218, 206)));
  make('–', 34, 34, () => g.add(M(0, 212).l(7, 284, 440, 284, 433, 212)));
  make('—', 34, 34, () => g.add(M(0, 212).l(7, 284, 780, 284, 773, 212)));
  make('+', 40, 40, () => g.add(box(0, 268, 420, 342), box(173, 95, 247, 515)));
  make('=', 40, 40, () => g.add(box(0, 352, 420, 426), box(0, 184, 420, 258)));
  make('×', 40, 40, () => { for (const a of [45, -45]) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); g.add(box(-205, -37, 205, 37).map((x, y) => [x * c - y * s + 200, x * s + y * c + 305])); } });
  make('/', 10, 10, () => g.add(M(0, -90).l(70, -90, 400, 790, 330, 790)));
  make('(', 34, 14, () => g.add(M(270, 792).c(0, 318, 212, -90, 1.0).c(270, -156, -90, -32, 1.0).l(282, -138).c(122, 318, 142, 90, 1).c(282, 774, 90, 38, 1)));
  make(')', 14, 34, () => { g.add(...G['('].parts); g = g.map((x, y) => [282 - x, y]); });
  make('*', 24, 24, () => { for (let k = 0; k < 5; k++) { const a = k * 72 * Math.PI / 180; g.add(M(0, -14).c(46, 124, 52, 90, 1).c(0, 176, 90, 180, 1.05).c(-46, 124, 180, -90, 1.05).c(0, -14, -90, -52, 1).map((x, y): Pt => [x * Math.cos(a) - y * Math.sin(a) + 170, x * Math.sin(a) + y * Math.cos(a) + 556])); } });
  make('·', 34, 34, () => g.add(pip(0, 290, 70)));
  make('#', 24, 24, () => {
    for (const x of [96, 306]) g.add(M(x, 0).l(x + 74, 0, x + 178, CAP, x + 104, CAP));
    g.add(M(0, 208).l(6, 208 + 48, 566, 256, 560, 208), M(38, 448).l(44, 496, 604, 496, 598, 448));
  });
  make('%', 26, 26, () => {
    ring(158, 522, 158, 178 + O, 92, 16, 22); ring(610, 178, 158, 178 + O, 92, 16, 22);
    g.add(M(136, -20).l(180, -20, 634, CAP + 20, 590, CAP + 20));
  });
  make('$', 32, 32, () => { ess(500, CAP, V, 214); g.add(box(232, -92, 232 + TH, 40), box(232, CAP - 40, 232 + TH, 792)); });
  make('€', 14, 26, () => {
    g.add(...G['C'].parts.map((p) => p.map((x, y) => [x * 0.9 + 70, y])));
    g.add(M(0, 386).l(14, 386 + TH, 440, 386 + TH, 426, 386), M(0, 268).l(14, 268 + TH, 404, 268 + TH, 390, 268));
  });
  make('£', 26, 26, () => g.add(
    M(300, CAP + O).c(486, 574, 0, -90, 1.05).c(414, 504, -90, 180, 1.04).c(346, 570, 180, 90, 1.04).c(306, CAP + O - H, 90, 180, 0.95, 0.9).c(238, 548, 180, -90, 1).c(206, 118, -90, 232, 1).l(376, 118).c(496, 222, 0, 80, 1).l(514, 222, 496, 0, 0, 0, 0, 32).c(96, 520, 40, 90, 0.8, 1).c(300, CAP + O, 90, 0, 1.05),
    M(14, 336).l(20, 336 + TH, 386, 336 + TH, 380, 336)));
  make('&', 26, 10, () => {
    g.add(M(546, 0).l(790, 0, 785, T).c(660, 98, 180, 130, 0.86, 0.76).l(442, 358).c(272, 626, 130, 90, 1, 1.05).c(290, CAP + O - H, 90, 0, 1.05, 1).l(290, CAP + O).c(152, 566, 180, -90, 1.05).c(246, 358, -90, -50, 1.05, 1).l(546, 0));
    g.add(ribbon([284, CAP + O - H / 2, 0, H], [394, 580, -90, 94], [258, 402, 211, 48], [78, 178, -90, 156], [274, 14, 0, 54], [506, 146, 52, 38], [652, 380, 66, 34]));
    g.add(M(552, 372 + T).l(557, 372, 751, 372, 756, 372 + T));
  });
  make('@', 28, 28, () => {
    g.add(oval(372, 290, 152, 196, 14, 24)); g.cut(oval(376, 290, 74, 164, 18, 30, 1.08, 0.98));
    g.add(ribbon([668, -46, 208, 26], [414, -118, 180, 38], [44, 268, 90, 88], [424, 664, 0, 38], [796, 336, -90, 78], [622, 110, 180, 36], [536, 200, 90, 72], [562, 480, 83, 72]));
  });
  make('™', 20, 20, () => { const s = 0.36; g.add(...G['T'].parts.map((p) => p.map((x, y): Pt => [x * s, y * s + 440])), ...G['M'].parts.map((p) => p.map((x, y): Pt => [x * s + 268, y * s + 440]))); });

  /* ---------- Fit ---------- */
  for (const k in G) { const [x] = G[k].box(); if (x) G[k] = G[k].map((a, b) => [a - x, b]); bear[k][0] += loose; bear[k][1] += loose; }
  bear[' '] = [115 + loose, 115 + loose];
  const wide: Record<string, number> = {};
  for (const k in G) wide[k] = G[k].box()[2];
  const adv = (c: string) => c === ' ' ? bear[' '][0] * 2 : (wide[c] ?? 0) + bear[c][0] + bear[c][1];

  // Edge profile every 20 units, for optical kerning.
  const rows = Array.from({ length: 52 }, (_, i) => -230 + i * 20);
  const edge = (k: string) => {
    const lo = rows.map(() => 1e4), hi = rows.map(() => -1e4);
    for (const p of G[k].parts) { const f = p.flat(20); f.push(f[0]); for (let i = 1; i < f.length; i++) { const [a, b] = f[i - 1], [c, d] = f[i]; const y0 = Math.min(b, d), y1 = Math.max(b, d); rows.forEach((y, r) => { if (y < y0 - 1 || y > y1 + 1) return; const t = d === b ? 0 : Math.max(0, Math.min(1, (y - b) / (d - b))), x = a + (c - a) * t; lo[r] = Math.min(lo[r], x, d === b ? c : x); hi[r] = Math.max(hi[r], x, d === b ? c : x); }); } }
    return { l: lo.map((x) => x + bear[k][0]), r: hi.map((x) => wide[k] - x + bear[k][1]) };
  };
  const edges: Record<string, ReturnType<typeof edge>> = {}, memo: Record<string, number> = {};
  const lower = (c: string) => /[acegmnopqrsuvwxyzﬁ]/.test(c), low = (c: string) => /[.,…]/.test(c), high = (c: string) => /[’‘“”'"*™]/.test(c);
  const kern = (a: string, b: string) => {
    if (!G[a] || !G[b]) return 0;
    const key = a + b; if (key in memo) return memo[key];
    const A = (edges[a] ??= edge(a)).r, B = (edges[b] ??= edge(b)).l, DEEP = 150;
    let top = lower(a) || lower(b) ? XH : CAP, bot = 0;
    if (low(a) || low(b)) top = 240;
    if (high(a) || high(b)) { top = CAP; bot = 420; }
    let sum = 0, n = 0, near = 1e4;
    rows.forEach((y, i) => {
      if (y >= bot && y <= top) { sum += Math.min(A[i], DEEP) + Math.min(B[i], DEEP); n++; }
      for (const j of [i - 1, i, i + 1]) if (A[i] < 5e3 && B[j] < 5e3) near = Math.min(near, A[i] + B[j]);
    });
    const sign = /[^A-Za-z0-9ﬁ]/.test(key), gap = sum / n, want = TARGET + loose * 2 + (sign ? 14 : 0);
    let k = gap > want ? (want - gap) * 0.72 : (want - gap) * 0.5;
    k = Math.max(k, Math.max(-190, MIN + (sign ? 12 : 0) + loose - near));
    return (memo[key] = Math.round(k + (HAND[key] ?? 0)));
  };
  return { glyphs: G, bear, hair: H, kern, adv };
}
const TARGET = 113, MIN = 36;
const HAND: Record<string, number> = { 'e’': 24, '’v': 26, 'n’': 10, '’t': 14, '’s': 14, Fi: 26, 'g.': 16 };

export const display = cutFace(30), caption = cutFace(46, 14);

/* ---------- Setting ---------- */
const join = (t: string) => t.replace(/fi/g, 'ﬁ');
export function measure(text: string, size: number, track = 0, face = display) {
  text = join(text);
  let x = 0; const ch = [...text];
  ch.forEach((c, i) => { x += face.adv(c) + (i < ch.length - 1 ? face.kern(c, ch[i + 1]) + track : 0); });
  return x * size / 1000;
}
// Returns one path. The visible ink, not the side bearing, sits on x.
export function set(text: string, x: number, y: number, size: number, o: { track?: number; face?: Face; align?: 'l' | 'c' | 'r' } = {}) {
  const { track = 0, face = display, align = 'l' } = o, ch = [...join(text)], k = size / 1000;
  const first = (face.bear[ch[0]]?.[0] ?? 0) * k, last = (face.bear[ch.at(-1)!]?.[1] ?? 0) * k, w = measure(text, size, track, face) - first - last;
  let at = (align === 'l' ? x : align === 'c' ? x - w / 2 : x - w) - first, d = '';
  ch.forEach((c, i) => {
    const gl = face.glyphs[c];
    if (!gl && c !== ' ') throw Error('No glyph for ' + c);
    if (gl) for (const p of gl.parts) d += p.d(at + face.bear[c][0] * k, y, k);
    at += (face.adv(c) + (i < ch.length - 1 ? face.kern(c, ch[i + 1]) + track : 0)) * k;
  });
  return d;
}
export const inkWidth = (text: string, size: number, track = 0, face = display) => { const ch = [...join(text)]; return measure(text, size, track, face) - (face.bear[ch[0]][0] + face.bear[ch.at(-1)!][1]) * size / 1000; };
