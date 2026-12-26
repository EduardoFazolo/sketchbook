// Two alphabets made with the same tools as the marks.
// `latin` sets plain capitals for whoever has to read this sheet. `glyph` writes the fleet's own script.
import { bar, box, Clay, coil, join, lip, poly, slab } from './clay.ts';

const S = 19, T = 14; // upright and level strokes, on a capital 100 high
const bowl = (x: number, y: number, w: number, h: number, a: number, b: number) => slab(x, y, w, h, a, b).cut(slab(x + S, y + T, w - S * 2, h - T * 2, Math.max(0, a - S), Math.max(0, b - S)));
const stem = (x = 0) => box(x, 0, S, 100);
const O = bowl(0, 0, 74, 100, 32, 32), ess = (a: number) => slab(0, 0, 70, 100, a, 32).cut(slab(S, T, 90, 29, Math.max(0, a - S), 0), slab(-20, 57, 90 - S, 29, 0, 14));
const P = box(0, 0, S, 100).add(bowl(0, 0, 70, 60, 0, 28));
const cast: Record<string, () => Clay> = {
  A: () => slab(0, 0, 74, 100, 32, 0).cut(slab(S, T, 74 - S * 2, 42, 13, 0), box(S, 70, 74 - S * 2, 40)),
  B: () => bowl(0, 0, 72, 57, 0, 20).add(bowl(0, 43, 74, 57, 0, 28)),
  C: () => O.cut(box(40, 33, 50, 34)), D: () => slab(0, 0, 74, 100, 0, 38).cut(slab(S, T, 74 - S * 2, 72, 0, 19), poly([54, -1], [75, -1], [75, 20])),
  E: () => slab(0, 0, 62, 100, 26, 0).cut(slab(S, T, 60, 29, 8, 0), box(S, 57, 60, 29)), F: () => slab(0, 0, 62, 100, 26, 0).cut(slab(S, T, 60, 29, 8, 0), box(S, 57, 60, 60)),
  G: () => O.cut(box(40, 30, 50, 16)).add(box(38, 46, 36, T), box(74 - S, 46, S, 26)), H: () => join(stem(), stem(55), box(0, 43, 74, T)),
  I: () => stem(), J: () => slab(0, 0, 62, 100, 0, 32).cut(slab(-20, -20, 82 - S, 106, 0, 13)).add(box(0, 72, S, 28)),
  K: () => stem().add(poly([S, 43], [48, 0], [72, 0], [37, 50], [74, 100], [50, 100], [S, 57])), L: () => stem().add(box(0, 100 - T, 60, T)),
  M: () => slab(0, 0, 104, 100, 32, 0).cut(slab(S, T, 23.5, 100, 13, 0), box(61.5, T, 23.5, 100)), N: () => slab(0, 0, 74, 100, 32, 0).cut(slab(S, T, 74 - S * 2, 100, 13, 0)),
  O: () => O, P: () => P, Q: () => O.add(poly([42, 62], [58, 62], [84, 108], [64, 108])), R: () => P.add(poly([30, 56], [51, 56], [74, 100], [52, 100])),
  S: () => ess(32), T: () => box(0, 0, 70, T).add(stem(25.5)), U: () => slab(0, 0, 74, 100, 0, 32).cut(slab(S, -20, 74 - S * 2, 106, 0, 13)),
  V: () => poly([0, 0], [21, 0], [39, 70], [57, 0], [78, 0], [49, 100], [29, 100]), W: () => slab(0, 0, 104, 100, 0, 32).cut(box(S, -20, 23.5, 106), slab(61.5, -20, 23.5, 106, 0, 13)),
  X: () => poly([0, 0], [23, 0], [76, 100], [53, 100]).add(poly([53, 0], [76, 0], [23, 100], [0, 100])), Y: () => poly([0, 0], [22, 0], [38, 36], [54, 0], [76, 0], [47.5, 58], [47.5, 100], [28.5, 100], [28.5, 58]),
  Z: () => join(box(0, 0, 68, T), box(0, 100 - T, 68, T), poly([45, T - 1], [68, T - 1], [23, 101 - T], [0, 101 - T])),
  0: () => O.add(box(29, 42, 16, 16)), 1: () => stem(16).add(poly([0, 14], [18, 0], [18, 20], [0, 32])), 2: () => slab(0, 0, 70, 100, 32, 0).cut(box(-20, T, 90 - S, 29), box(S, 57, 90, 29)).add(box(0, T, S, 14)),
  3: () => slab(0, 0, 70, 100, 0, 32).cut(box(-20, T, 90 - S, 29), slab(-20, 57, 90 - S, 29, 0, 14)), 4: () => join(box(48, 0, S, 100), box(0, 62, 78, T), poly([28, 0], [48, 0], [20, 64], [0, 64])),
  5: () => ess(0), 6: () => slab(0, 0, 72, 100, 32, 32).cut(slab(S, T, 90, 29, 13, 0), slab(S, 57, 72 - S * 2, 29, 0, 13)), 7: () => box(0, 0, 68, T).add(poly([46, 0], [68, 0], [38, 100], [17, 100])),
  8: () => slab(0, 0, 72, 100, 32, 32).cut(slab(S, T, 72 - S * 2, 29, 13, 0), slab(S, 57, 72 - S * 2, 29, 0, 13)), 9: () => slab(0, 0, 72, 100, 32, 32).cut(slab(S, T, 72 - S * 2, 29, 13, 0), slab(-20, 57, 92 - S, 29, 0, 13)),
  '.': () => box(0, 84, 17, 16), ',': () => poly([4, 84], [21, 84], [12, 114], [0, 114]), ':': () => box(0, 24, 17, 16).add(box(0, 84, 17, 16)), '-': () => box(0, 43, 36, T), '/': () => poly([34, 0], [50, 0], [16, 100], [0, 100]),
};
const made = new Map<string, { d: Clay; w: number }>();
const letter = (c: string) => {
  if (!made.has(c)) { const d = cast[c](); made.set(c, { d, w: d.box()[2] }); }
  return made.get(c)!;
};
export const wide = (t: string, size: number, track = 14) => [...t].reduce((x, c) => x + (c === ' ' ? 40 : letter(c).w + track), -track) * size / 100;
// x is the left edge, y the top of the capitals, size their height.
export const latin = (t: string, x: number, y: number, size: number, track = 14) => {
  let at = 0, d = '';
  for (const c of t) {
    if (c === ' ') { at += 40; continue; }
    const l = letter(c);
    d += l.d.scale(size / 100).move(x + (at * size) / 100, y).d();
    at += l.w + track;
  }
  return d;
};

// One syllable per tile. The body says the consonant, the seed's place says the vowel, a wire cut marks a name.
const bodies: (() => Clay)[] = [
  () => slab(0, 0, 100, 100, 50).cut(slab(24, 24, 52, 52, 26)), () => slab(0, 0, 100, 24).add(slab(0, 0, 24, 100)),
  () => slab(0, 0, 24, 100).add(slab(38, 0, 24, 100)), () => slab(0, 38, 100, 62, 50).cut(box(24, 62, 52, 40)),
  () => slab(0, 0, 100, 24).add(slab(38, 0, 24, 100)), () => slab(0, 0, 62, 62, 50).add(box(38, 50, 24, 50)),
  () => bar(0, 100, 100, 0, 24).and(box(0, 0, 100, 100)).add(box(0, 76, 60, 24)), () => lip(50, 50, 50).cut(box(-5, 50, 60, 60)),
  () => slab(0, 76, 100, 24).add(slab(0, 38, 62, 24)), () => slab(38, 0, 62, 100, 40).cut(slab(62, 24, 40, 52, 16)),
  () => slab(0, 0, 100, 62, 50).cut(slab(24, 24, 52, 40, 20)), () => slab(0, 0, 24, 100).add(slab(0, 76, 100, 24), box(24, 38, 38, 24)),
  () => slab(0, 0, 100, 24).add(slab(0, 38, 100, 24)), () => slab(76, 0, 24, 100).add(slab(0, 38, 80, 24)),
];
const seats = [[80, 80], [20, 80], [80, 20], [20, 20], [50, 50]];
export const glyph = (n: number, x: number, y: number, size: number) => {
  const b = bodies[n % 14](), seed = (i: number) => slab(seats[i][0] - 17, seats[i][1] - 17, 34, 34, 17), free = [4, 0, 3, 1, 2].sort((a, c) => ((a * 7 + n * 3) % 5) - ((c * 7 + n * 3) % 5));
  // The seed takes the first seat where the body leaves it most room.
  const seat = free.map((i) => { const o = seed(i).and(b).box(); return { i, a: Math.max(0, o[2] - o[0]) * Math.max(0, o[3] - o[1]) }; }).sort((p, q) => p.a - q.a)[0].i;
  let g = b.cut(seed(seat).grow(9)).add(seed(seat));
  if (n % 7 === 3) g = g.cut(coil('M-10 60L60 -10', 8));
  return g.scale(size / 100).move(x, y).d();
};
export const word = (seed: number, count: number, x: number, y: number, size: number, gap = 0.28) => Array.from({ length: count }, (_, i) => glyph(seed * 5 + i * 9 + (i >> 2) * 17, x + i * size * (1 + gap), y, size)).join('');
