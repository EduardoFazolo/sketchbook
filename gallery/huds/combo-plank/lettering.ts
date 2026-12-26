// Bearing, a block alphabet for shouting. Every letter is one slab with rounded shoulders. The holes are
// round, like the bearing seat of a skate wheel, and every other gap is a knife slit with a round end.
// Units are 700 to the cap height, y runs up. `loud` is for headlines. `clear` has wider gaps for labels.
import { cut, oval, wind, type P, type Shape } from './kit.ts';

type Cut = { t: number; s: number; h: number; W: number; gap: number };
export type Face = { glyphs: Record<string, { s: Shape; w: number }>; gap: number };

function face({ t, s, h, W, gap }: Cut): Face {
  const G: Face['glyphs'] = {}, b = (700 - 2 * s) / 3, q = s / 2 - 0.5, v = s * 1.35, R = 150, e = 14, wd = (n: number) => n * W;
  const put = (name: string, w: number, parts: number[][][], holes: [number, number, number, number?][] = []) => {
    G[name] = { w, s: [...parts.map((p) => wind(cut(p, 14))), ...holes.map(([x, y, r, ry]) => wind(ry ? cut([[x - r, y - ry, r], [x + r, y - ry, r], [x + r, y + ry, r], [x - r, y + ry, r]], 18) : oval(x, y, r, r, 64), -1))] };
  };
  // A round hole opened to the right edge by one slit.
  const key = (cx: number, cy: number, r: number, edge: number, y: number, g: number): number[][] => {
    const a0 = Math.asin(Math.min(0.96, (y + g - cy) / r)), a1 = Math.asin((y - g - cy) / r) + 2 * Math.PI, o: number[][] = [[edge, y + g + 10, e]];
    for (let i = 0; i <= 40; i++) { const a = a0 + ((a1 - a0) * i) / 40; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    return [...o, [edge, y - g - 10, e]];
  };
  let w = wd(580);
  put('A', w, [[[0, 0, e], [w * 0.2, 700, 70], [w * 0.8, 700, 70], [w, 0, e], [w - t, 0, e], [w - t - 16, 135, 22], [t + 16, 135, 22], [t, 0, e]]], [[w / 2, 365, h * 0.95]]);
  w = wd(500); put('B', w, [[[0, 0, e], [0, 700, e], [w - 26, 700, R], [w - 26, 362, 110], [w - 140, 362], [w, 362, 110], [w, 0, R]]], [[w * 0.52, 528, h * 0.82], [w * 0.53, 180, h * 0.92]]);
  w = wd(510); put('C', w, [[[0, 0, 200], [0, 700, 200], [w, 700, 170], ...key(w * 0.52, 350, h * 1.25, w, 350, s * 0.55), [w, 0, 170]]]);
  w = wd(520); put('D', w, [[[0, 0, e], [0, 700, e], [w, 700, 230], [w, 0, 230]]], [[w * 0.5, 350, h * 1.0, h * 1.5]]);
  w = wd(430); put('E', w, [[[0, 0, e], [0, 700, e], [w, 700, e], [w, 700 - b, e], [t, 700 - b, q], [t, 700 - b - s, q], [w - 36, 700 - b - s, e], [w - 36, b + s, e], [t, b + s, q], [t, b, q], [w, b, e], [w, 0, e]]]);
  w = wd(420); put('F', w, [[[0, 0, e], [0, 700, e], [w, 700, e], [w, 700 - b, e], [t, 700 - b, q], [t, 700 - b - s, q], [w - 30, 700 - b - s, e], [w - 30, b + s - 20, e], [t + 6, b + s - 20, 20], [t + 6, 0, e]]]);
  w = wd(530); put('G', w, [[[0, 0, 200], [0, 700, 200], [w, 700, 170], ...key(w * 0.52, 350, h * 1.25, w, 350 + h * 0.62, s * 0.5), [w, 0, 90]]]);
  w = 2 * t + v; put('H', w, [[[0, 0, e], [0, 700, e], [t, 700, e], [t, 435, v / 2 - 1], [w - t, 435, v / 2 - 1], [w - t, 700, e], [w, 700, e], [w, 0, e], [w - t, 0, e], [w - t, 265, v / 2 - 1], [t, 265, v / 2 - 1], [t, 0, e]]]);
  w = t + 14; put('I', w, [[[0, 0, e], [0, 700, e], [w, 700, e], [w, 0, e]]]);
  w = wd(420); put('J', w, [[[0, 0, R], [0, 270, e], [w - t - v, 270, e], [w - t - v, 190, v / 2 - 1], [w - t, 190, v / 2 - 1], [w - t, 700, e], [w, 700, e], [w, 0, R]]]);
  w = wd(540); put('K', w, [[[0, 0, e], [0, 700, e], [t, 700, e], [t + 4, 430, 6], [w - t * 0.95, 700, e], [w + 6, 700, e], [w - 150 * W, 362, 6], [w + 16, 0, e], [w - t * 0.98, 0, e], [t + 4, 285, 6], [t, 0, e]]]);
  w = wd(410); put('L', w, [[[0, 0, e], [0, 700, e], [t + 8, 700, e], [t + 8, b, 18], [w, b, e], [w, 0, e]]]);
  w = 3 * t + v * 0.9; put('M', w, [[[0, 0, e], [0, 700, e], [t * 0.98, 700, e], [w / 2, 445, 12], [w - t * 0.98, 700, e], [w, 700, e], [w, 0, e], [w - t * 0.92, 0, e], [w - t * 0.92, 330, 6], [w / 2, 120, 16], [t * 0.92, 330, 6], [t * 0.92, 0, e]]]);
  w = 2 * t + v * 1.6; put('N', w, [[[0, 0, e], [0, 700, e], [t * 0.94, 700, e], [w - t * 0.92, 340, 6], [w - t * 0.92, 700, e], [w, 700, e], [w, 0, e], [w - t * 0.94, 0, e], [t * 0.92, 360, 6], [t * 0.92, 0, e]]]);
  w = wd(560); put('O', w, [[[0, 0, 235], [0, 700, 235], [w, 700, 235], [w, 0, 235]]], [[w / 2, 350, h * 1.32]]);
  w = wd(490); put('P', w, [[[0, 0, e], [0, 700, e], [w, 700, 190], [w, 235, 190], [t + 6, 235, 18], [t + 6, 0, e]]], [[w * 0.53, 468, h]]);
  w = wd(560); put('Q', w, [[[0, 0, 235], [0, 700, 235], [w, 700, 235], [w, 0, 235]], [[w * 0.5, 130, e], [w * 0.78, 150, e], [w + 20, -70, e], [w * 0.68, -70, e]]], [[w / 2, 370, h * 1.2]]);
  w = wd(510); put('R', w, [[[0, 0, e], [0, 700, e], [w - 6, 700, 180], [w - 6, 262, 170], [w - 105, 262, 0], [w + 14, 0, e], [w + 8 - t, 0, e], [t + v * 0.72, 232, 16], [t + 2, 232, 16], [t + 2, 0, e]]], [[w * 0.53, 484, h * 0.96]]);
  w = wd(490); put('S', w, [[[0, 0, R], [0, b, e], [w - t, b, q], [w - t, b + s, q], [0, b + s, 140], [0, 700, R], [w, 700, R], [w, 700 - b, e], [t, 700 - b, q], [t, 700 - b - s, q], [w, 700 - b - s, 140], [w, 0, R]]]);
  w = wd(480); put('T', w, [[[(w - t) / 2 - 4, 0, e], [(w - t) / 2 - 4, 700 - b, 18], [0, 700 - b, e], [0, 700, e], [w, 700, e], [w, 700 - b, e], [(w + t) / 2 + 4, 700 - b, 18], [(w + t) / 2 + 4, 0, e]]]);
  w = 2 * t + v; put('U', w, [[[0, 0, R], [0, 700, e], [t, 700, e], [t, b, v / 2 - 1], [w - t, b, v / 2 - 1], [w - t, 700, e], [w, 700, e], [w, 0, R]]]);
  w = wd(560); put('V', w, [[[w / 2 - t * 0.52, 0, e], [0, 700, e], [t, 700, e], [w / 2, 270, 14], [w - t, 700, e], [w, 700, e], [w / 2 + t * 0.52, 0, e]]]);
  w = wd(800); put('W', w, [[[w * 0.12, 0, e], [0, 700, e], [t * 0.95, 700, e], [w * 0.29, 290, 8], [w * 0.4, 560, e], [w * 0.6, 560, e], [w * 0.71, 290, 8], [w - t * 0.95, 700, e], [w, 700, e], [w * 0.88, 0, e], [w * 0.62, 0, e], [w / 2, 270, 8], [w * 0.38, 0, e]]]);
  w = wd(560); put('X', w, [[[0, 0, e], [w * 0.22, 350, 8], [0, 700, e], [t, 700, e], [w / 2, 505, 10], [w - t, 700, e], [w, 700, e], [w * 0.78, 350, 8], [w, 0, e], [w - t, 0, e], [w / 2, 195, 10], [t, 0, e]]]);
  w = wd(550); put('Y', w, [[[w / 2 - t * 0.52, 0, e], [w / 2 - t * 0.52, 270, 8], [0, 700, e], [t, 700, e], [w / 2, 470, 10], [w - t, 700, e], [w, 700, e], [w / 2 + t * 0.52, 270, 8], [w / 2 + t * 0.52, 0, e]]]);
  w = wd(480); put('Z', w, [[[0, 0, e], [0, b, e], [w * 0.42, 700 - b, 10], [0, 700 - b, e], [0, 700, e], [w, 700, e], [w, 700 - b, e], [w * 0.58, b, 10], [w, b, e], [w, 0, e]]]);
  const D = wd(480); w = D;
  put('0', w, [[[0, 0, 200], [0, 700, 200], [w, 700, 200], [w, 0, 200]]], [[w / 2, 350, h * 0.86, h * 1.9]]);
  w = t + 130; put('1', w, [[[w - t, 0, e], [w - t, 455, 10], [0, 425, e], [0, 580, e], [w - t + 10, 700, 30], [w, 700, e], [w, 0, e]]]);
  w = D; put('2', w, [[[0, 0, e], [0, 700 - b - s, 140], [w - t, 700 - b - s, q], [w - t, 700 - b, q], [0, 700 - b, e], [0, 700, R], [w, 700, R], [w, b + s, 140], [t, b + s, q], [t, b, q], [w, b, e], [w, 0, e]]]);
  put('3', w, [[[0, 0, R], [0, b, e], [w - t, b, q], [w - t, b + s, q], [70, b + s, e], [70, 700 - b - s, e], [w - t - 14, 700 - b - s, q], [w - t - 14, 700 - b, q], [0, 700 - b, e], [0, 700, R], [w - 14, 700, R], [w - 14, 352, 100], [w - 120, 352], [w, 352, 100], [w, 0, R]]]);
  { const x = w + 10, a = x - 74; put('4', x, [[[a - t, 0, e], [a - t, 140, e], [0, 140, e], [0, 320, e], [a - t * 1.35, 700, e], [a, 700, e], [a, 312, e], [x, 312, e], [x, 140, e], [a, 140, e], [a, 0, e]]], [[a - t - h * 0.42, 368, h * 0.74]]); }
  put('5', w, [[[0, 0, R], [0, b, e], [w - t, b, q], [w - t, b + s, q], [0, b + s, e], [0, 700, e], [w - 10, 700, e], [w - 10, 700 - b, e], [t, 700 - b, q], [t, 700 - b - s, q], [w, 700 - b - s, R], [w, 0, R]]]);
  { const c = b * 0.86, top = 700 - c - s; put('6', w, [[[0, 0, 200], [0, 700, 190], [w - 14, 700, 140], [w - 14, 700 - c, e], [t, 700 - c, q], [t, top, q], [w, top, 180], [w, 0, 200]]], [[w / 2 + 4, top / 2, h * 0.98]]); }
  G['9'] = { w, s: G['6'].s.map((c) => c.map(([x, y]): P => [w - x, 700 - y])) };
  w = wd(460); put('7', w, [[[w * 0.12, 0, e], [w - t * 1.06, 700 - b, 10], [0, 700 - b, e], [0, 700, e], [w, 700, e], [w, 500, e], [w * 0.12 + t * 1.1, 0, e]]]);
  w = D; put('8', w, [[[0, 0, 170], [0, 366, 105], [110, 366], [16, 366, 105], [16, 700, 160], [w - 16, 700, 160], [w - 16, 366, 105], [w - 110, 366], [w, 366, 105], [w, 0, 170]]], [[w / 2, 532, h * 0.84], [w / 2, 184, h * 0.96]]);
  const d = t * 0.98, dot = (y: number, x = 0) => [[x, y, 34], [x, y + d, 34], [x + d, y + d, 34], [x + d, y, 34]];
  put('.', d, [dot(0)]); put(':', d, [dot(60), dot(400)]);
  put(',', d, [[[0, 0, 20], [0, d, 34], [d, d, 34], [d, 0, 20], [d * 0.5, -130, 14], [d * 0.12, -130, 14], [d * 0.42, 0, 4]]]);
  put("'", d * 0.9, [[[d * 0.2, 440, 14], [0, 700, 20], [d * 0.9, 700, 20], [d * 0.7, 440, 14]]]);
  put('!', d + 10, [dot(0, 5), [[t * 0.2, 240, 20], [0, 700, 30], [d + 10, 700, 30], [d + 10 - t * 0.2, 240, 20]]]);
  put('-', wd(270), [[[0, 270, e], [0, 270 + b * 0.84, e], [wd(270), 270 + b * 0.84, e], [wd(270), 270, e]]]);
  put('+', 420, [[[0, 210 + 70, e], [0, 420, e], [140, 420, 4], [140, 560, e], [280, 560, e], [280, 420, 4], [420, 420, e], [420, 280, e], [280, 280, 4], [280, 140, e], [140, 140, e], [140, 280, 4]]]);
  put('=', wd(420), [[[0, 385, e], [0, 535, e], [wd(420), 535, e], [wd(420), 385, e]], [[0, 165, e], [0, 315, e], [wd(420), 315, e], [wd(420), 165, e]]]);
  { const k = t * 0.45, c = 215, x = 2 * c, y = 300, a = c - k * 0.72, p = k * 1.42; put('x', x, [[[0, y - a, e], [c - p, y, 6], [0, y + a, e], [c - a, y + c, e], [c, y + p, 6], [c + a, y + c, e], [x, y + a, e], [c + p, y, 6], [x, y - a, e], [c + a, y - c, e], [c, y - p, 6], [c - a, y - c, e]]]); }
  put('/', wd(380), [[[0, -40, e], [wd(380) - t, 740, e], [wd(380), 740, e], [t, -40, e]]]);
  { const r = 150, x = wd(600); put('%', x, [[[x * 0.22, 0, e], [x * 0.58, 700, e], [x * 0.78, 700, e], [x * 0.42, 0, e]], [[0, 700 - 2 * r, r], [0, 700, r], [2 * r * W, 700, r], [2 * r * W, 700 - 2 * r, r]], [[x - 2 * r * W, 0, r], [x - 2 * r * W, 2 * r, r], [x, 2 * r, r], [x, 0, r]]], [[r * W, 700 - r, h * 0.62], [x - r * W, r, h * 0.62]]); }
  w = wd(470); put('?', w, [dot(0, w * 0.5 - d * 0.55), [[0, 700 - b, e], [0, 700, R], [w, 700, R], [w, 335, 130], [w * 0.5 + d * 0.45, 335, 18], [w * 0.5 + d * 0.45, 232, e], [w * 0.5 - d * 0.55, 232, e], [w * 0.5 - d * 0.55, 700 - b - s, 24], [w - t, 700 - b - s, q], [w - t, 700 - b, q]]]);
  G[' '] = { w: 190, s: [] };
  return { glyphs: G, gap };
}
export const loud = face({ t: 190, s: 56, h: 66, W: 0.94, gap: 26 });
export const clear = face({ t: 152, s: 104, h: 80, W: 0.86, gap: 56 });

const tight: Record<string, number> = { LT: 60, TA: 60, AT: 60, AV: 50, VA: 50, PA: 40, LY: 70, FA: 40, KE: 10, '0,': 20, ',': 0, '4,': 20 };
export const pen = (f: Face, t: string, track = 0) => { let x = 0; const o: { s: Shape; x: number; w: number; c: string }[] = []; [...t].forEach((c, i) => { const g = f.glyphs[c]; if (!g) throw Error('No letter ' + c); if (i) x += f.gap + track - (tight[t[i - 1] + c] ?? 0); o.push({ s: g.s, x, w: g.w, c }); x += g.w; }); return { o, w: x }; };
export const width = (t: string, cap: number, f = clear, track = 0) => (pen(f, t, track).w * cap) / 700;
/** One line of capitals. x and y are the baseline point, cap is the letter height in pixels. */
export function word(t: string, x: number, y: number, cap: number, f = clear, align: 'l' | 'c' | 'r' = 'l', track = 0): Shape {
  const k = cap / 700, { o, w } = pen(f, t, track), x0 = x - (align === 'c' ? w / 2 : align === 'r' ? w : 0) * k;
  return o.flatMap((g) => g.s.map((c) => c.map(([a, b]): P => [x0 + (g.x + a) * k, y - b * k])));
}
