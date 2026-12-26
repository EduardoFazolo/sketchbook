// The sexton's hand: letters as he would cut them on a marker, written with one broad nib held at a fixed slant.
// Each glyph is a list of pen pulls on a 100-unit body, y down, 0 at the cap line and 100 at the foot.
import { type P, sin, cos, max, curve, even, noise, rnd, lineD, normals, put, path } from './pen.ts';

type Glyph = { w: number; s: number[][] };
const G: Record<string, Glyph> = {
  A: { w: 68, s: [[34, 2, 22, 48, 2, 100], [16, 0, 34, 0], [28, 0, 46, 46, 66, 100], [12, 68, 34, 62, 54, 64]] },
  B: { w: 62, s: [[12, -4, 13, 50, 12, 98], [4, 4, 34, 0, 48, 20, 38, 42, 16, 48], [18, 48, 46, 50, 58, 74, 44, 95, 6, 99]] },
  C: { w: 60, s: [[40, 0, 14, 16, 6, 52, 16, 88, 38, 100, 58, 86], [36, 0, 50, 2, 58, 14]] },
  D: { w: 72, s: [[14, 0, 13, 50, 14, 98], [2, 6, 34, 0, 62, 20, 67, 56, 48, 90, 6, 100]] },
  E: { w: 58, s: [[38, 0, 14, 16, 6, 52, 16, 88, 38, 100, 57, 86], [34, 0, 46, 2, 54, 12], [8, 52, 28, 48, 48, 48]] },
  F: { w: 54, s: [[16, 0, 15, 60, 12, 112], [4, 8, 28, 0, 54, 5], [16, 50, 30, 45, 46, 47]] },
  G: { w: 66, s: [[40, 0, 14, 16, 6, 52, 16, 88, 36, 100, 58, 88], [36, 0, 50, 2, 58, 14], [58, 58, 58, 76, 57, 104], [40, 60, 52, 56, 68, 58]] },
  H: { w: 64, s: [[12, -26, 13, 40, 12, 99], [12, 54, 34, 38, 54, 52, 57, 82, 46, 110]] },
  I: { w: 24, s: [[11, 0, 12, 50, 11, 99], [3, 6, 11, 0], [11, 99, 20, 93]] },
  L: { w: 52, s: [[12, -26, 13, 40, 12, 96], [12, 97, 32, 99, 50, 86]] },
  M: { w: 90, s: [[34, 4, 13, 26, 8, 66, 18, 100], [34, 2, 45, 12, 45, 50, 44, 98], [46, 16, 64, 0, 78, 22, 82, 62, 72, 102]] },
  N: { w: 70, s: [[12, 2, 13, 50, 10, 100], [4, 4, 18, 4, 40, 54, 60, 98], [60, 0, 61, 50, 60, 98]] },
  O: { w: 74, s: [[38, 0, 13, 16, 6, 50, 14, 86, 36, 100], [36, 0, 62, 14, 69, 50, 60, 84, 34, 100]] },
  R: { w: 64, s: [[12, 0, 13, 50, 12, 100], [3, 6, 34, 0, 51, 20, 42, 42, 18, 51], [28, 50, 44, 76, 66, 98]] },
  S: { w: 54, s: [[36, 0, 14, 8, 12, 30, 32, 48, 50, 66, 46, 90, 24, 100], [34, 0, 44, 1, 51, 12], [26, 100, 12, 98, 4, 86]] },
  T: { w: 58, s: [[3, 10, 24, 0, 57, 4], [32, 4, 18, 28, 16, 66, 28, 98, 50, 88]] },
  U: { w: 70, s: [[12, 0, 11, 54, 20, 94, 38, 98, 58, 78], [58, 0, 59, 50, 58, 90, 68, 96]] },
  '0': { w: 64, s: [[34, 0, 12, 18, 7, 52, 14, 86, 32, 100], [32, 0, 54, 16, 58, 50, 52, 84, 30, 100]] },
  '1': { w: 36, s: [[5, 18, 20, 2], [20, 0, 21, 50, 19, 99], [6, 99, 20, 96, 34, 98]] },
  '2': { w: 60, s: [[6, 20, 20, 1, 42, 3, 50, 24, 36, 56, 6, 96], [4, 97, 26, 90, 40, 100, 58, 88]] },
  '3': { w: 56, s: [[6, 12, 24, 0, 44, 8, 42, 32, 20, 46], [20, 46, 44, 50, 51, 74, 38, 96, 18, 101, 3, 88]] },
  '5': { w: 56, s: [[16, 2, 32, 5, 52, 0], [16, 2, 14, 24, 11, 46], [11, 46, 34, 40, 51, 58, 46, 88, 24, 101, 4, 90]] },
  '7': { w: 56, s: [[4, 12, 22, 1, 54, 5], [52, 5, 34, 44, 22, 102]] },
  '8': { w: 58, s: [[44, 14, 28, 0, 10, 14, 18, 38, 44, 60, 50, 84, 28, 101], [46, 10, 44, 28, 16, 56, 6, 82, 28, 101]] },
  '9': { w: 58, s: [[50, 22, 32, 0, 10, 12, 8, 38, 24, 54, 48, 40], [50, 14, 52, 50, 36, 84, 16, 104]] },
};
const TILT = 0.62;
const nib = (raw: number[], x: number, y: number, k: number, w: number, seed: number, grow: number) => {
  const pts: P[] = [];
  for (let i = 0; i < raw.length; i += 2) pts.push([x + (raw[i] + (rnd(seed, i) - 0.5) * 2.4) * k, y + (raw[i + 1] + (rnd(seed, i, 1) - 0.5) * 2.4) * k]);
  const p = even(curve(pts), max(1, k * 5)), h = w / 2, L: P[] = [], R: P[] = [], N = normals(p), hair = w * 0.24 + grow;
  p.forEach(([a, b], i) => { const e = 1 + 0.16 * (noise(i * 0.35, seed, 3) - 0.5), v = 1 + 0.16 * (noise(i * 0.35, seed, 4) - 0.5); L.push([a + cos(TILT) * h * e, b - sin(TILT) * h * e]); R.push([a - cos(TILT) * h * v, b + sin(TILT) * h * v]); });
  // quads are wound one way each, so the turn of a curve never leaves a hole
  let d = '';
  for (let i = 0; i < p.length - 1; i++) { const q = [L[i], L[i + 1], R[i + 1], R[i]]; let a = 0; q.forEach((c, j) => { const e = q[(j + 1) % 4]; a += c[0] * e[1] - e[0] * c[1]; }); d += path(a < 0 ? q.reverse() : q); }
  const A = p.map((q, i): P => [q[0] + N[i][0] * hair / 2, q[1] + N[i][1] * hair / 2]), B = p.map((q, i): P => [q[0] - N[i][0] * hair / 2, q[1] - N[i][1] * hair / 2]).reverse();
  return { fat: d, thin: path([...A, ...B]) + (grow ? lineD(L, grow, { raw: true, a: 0, b: 0, belly: 0 }) + lineD(R, grow, { raw: true, a: 0, b: 0, belly: 0 }) : '') };
};
const TRACK = 13;
export const measure = (t: string, size: number, track = TRACK) => [...t].reduce((a, c) => a + (c === ' ' ? 40 : G[c].w + track), -track) * size / 100;
// align 0 starts at x, 0.5 centers on it, 1 ends at it. y is the foot of the letters.
export const write = (t: string, x: number, y: number, size: number, color: string, o: { align?: number; weight?: number; track?: number; rim?: string; seed?: number } = {}) => {
  const { align = 0, weight = 17, track = TRACK, rim, seed = 1 } = o, k = size / 100, x0 = x - align * measure(t, size, track);
  for (const layer of rim ? [rim, color] : [color]) {
    let u = x0, grow = layer === rim ? size * 0.22 : 0;
    [...t].forEach((c, i) => {
      if (c === ' ') { u += 40 * k; return; }
      const g = G[c]; if (!g) throw new Error('No glyph for ' + c);
      g.s.forEach((s, j) => { const r = nib(s, u, y - size + (rnd(seed, i, 9) - 0.5) * 2.5 * k, k, weight * k * (s.length < 7 && j ? 0.9 : 1), seed * 100 + i * 10 + j, grow); put(r.fat, layer); put(r.thin, layer); });
      u += (g.w + track) * k;
    });
  }
};
