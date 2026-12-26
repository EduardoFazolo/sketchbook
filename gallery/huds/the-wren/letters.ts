// Two alphabets. PLATE is a single-line engraver's letter with round ends, cut as if by a small router.
// HAND is the pilot's: quick capitals with round E's, a leaning T and an open 4.
// Letters are 10 units tall, y runs up. M and L are lines, Q bends, A sweeps an ellipse: cx cy rx ry from to.
import { type Pt, arc, brush, fill, rnd, rods, turned, vary } from './kit.ts';

const PLATE: Record<string, [number, string]> = {
  A: [7, 'M0 0L3.5 10L7 0M1.2 3.3L5.8 3.3'], B: [6.2, 'M3.5 5.3L0 5.3M0 0L0 10L3.5 10A3.5 7.65 2.35 2.35 90 -90A3.5 2.65 2.7 2.65 90 -90L0 0'],
  C: [6.4, 'A3.7 5 3.7 5 42 318'], D: [6.6, 'M0 0L0 10L2.4 10A2.4 5 4.2 5 90 -90L0 0'], E: [5.4, 'M5.4 0L0 0L0 10L5.4 10M0 5.2L4.4 5.2'],
  F: [5.2, 'M0 0L0 10L5.2 10M0 5.2L4.2 5.2'], G: [7, 'A3.7 5 3.7 5 44 350L7.3 4.6L4.4 4.6'], H: [6.4, 'M0 0L0 10M6.4 0L6.4 10M0 5.2L6.4 5.2'],
  I: [0, 'M0 0L0 10'], J: [4.6, 'M4.6 10L4.6 2.6A2.3 2.6 2.3 2.6 0 -170'], K: [6, 'M0 0L0 10M5.8 10L0 3.9M2 6L6 0'], L: [5, 'M0 10L0 0L5 0'],
  M: [7.6, 'M0 0L0 10L3.8 3L7.6 10L7.6 0'], N: [6.4, 'M0 0L0 10L6.4 0L6.4 10'], O: [7.4, 'A3.7 5 3.7 5 90 450'], P: [5.8, 'M0 0L0 10L3.2 10A3.2 7.4 2.6 2.6 90 -90L0 4.8'],
  Q: [7.4, 'A3.7 5 3.7 5 90 450M4.6 2.6L7.4 -.6'], R: [6.1, 'M0 0L0 10L3.3 10A3.3 7.4 2.6 2.6 90 -90L0 4.8M3 4.8L6.1 0'], S: [6, 'A3 7.55 2.75 2.45 32 270A3 2.55 3 2.55 90 -148'],
  T: [6.4, 'M0 10L6.4 10M3.2 10L3.2 0'], U: [6.4, 'M0 10L0 3.2A3.2 3.2 3.2 3.2 180 360L6.4 10'], V: [6.8, 'M0 10L3.4 0L6.8 10'], W: [9.2, 'M0 10L2.3 0L4.6 8.6L6.9 0L9.2 10'],
  X: [6.4, 'M0 0L6.4 10M0 10L6.4 0'], Y: [6.6, 'M0 10L3.3 4.8L6.6 10M3.3 4.8L3.3 0'], Z: [6, 'M0 10L6 10L0 0L6 0'],
  0: [6, 'A3 5 3 5 90 450'], 1: [2.4, 'M0 8L2.4 10L2.4 0'], 2: [6, 'A3 7.1 2.9 2.9 165 -38L0 0L6 0'], 3: [5.9, 'A2.9 7.6 2.45 2.4 148 -90A2.9 2.6 2.95 2.6 90 -150'],
  4: [6.4, 'M4.7 0L4.7 10L0 3L6.4 3'], 5: [6, 'M5.4 10L1 10L.6 5.4A2.9 3.2 3.1 3.2 132 -146'], 6: [6.1, 'A3.05 3.15 3.05 3.15 180 540M0 3.15Q.1 8 4.7 10'],
  7: [6, 'M0 10L6 10Q2.8 5.4 2.2 0'], 8: [5.9, 'A2.95 7.6 2.45 2.4 -90 270A2.95 2.6 2.95 2.6 90 450'], 9: [6.1, 'A3.05 6.85 3.05 3.15 0 360M6.1 6.85Q6 2 1.4 0'],
  '.': [0, 'M0 0L0 .1'], '-': [3.6, 'M0 4.8L3.6 4.8'], '°': [2.6, 'A1.3 8.7 1.3 1.3 0 360'], '/': [4.4, 'M0 -1L4.4 11'], '%': [8, 'A1.7 8.1 1.7 1.9 0 360M1 0L7 10A6.3 1.9 1.7 1.9 0 360'], '+': [5, 'M0 4.8L5 4.8M2.5 2.3L2.5 7.3'],
};
const HAND: Record<string, [number, string]> = {
  A: [5.6, 'M0 0Q2 6 3.1 10Q4.2 6 5.6 -.3M.9 3.7Q3 4.3 5.2 3.4'], B: [5, 'M.5 10Q.3 5 .4 0M.2 9.6Q5 10.8 4.5 7.6Q4 5.5 .8 5.4Q5.8 5.6 5.2 2.4Q4.6 -.5 .3 .2'],
  C: [5, 'M5 8.7Q3.4 10.6 1.6 8.8Q-.6 5.6 .5 2.2Q2 -1.2 5.2 1.3'], D: [5.4, 'M.6 9.8Q.3 5 .5 .1M0 9.7Q5.6 10 5.5 5.2Q5.3 -.2 .2 .1'],
  E: [4.8, 'M4.7 9.2Q1.2 11 .7 7.9Q.6 5.6 3.4 5.4Q.1 5.4 .1 2.6Q.4 -.9 5 .9'], F: [4.8, 'M.8 0Q.4 5 .7 9.8Q3 9.5 5.2 10M.6 5.5Q2.4 5.2 4.2 5.7'],
  G: [5.4, 'M5 8.8Q3.2 10.8 1.4 8.4Q-.6 4.8 .8 1.6Q2.8 -1 5.2 1.6L5.2 4.6Q4 4.8 2.9 4.5'], H: [5.4, 'M.5 10Q.2 5 .4 0M5.2 10.2Q4.9 5 5.2 -.2M.3 5.1Q3 5.7 5.1 5'],
  I: [.4, 'M.3 10Q0 5 .2 0'], J: [4, 'M4 10Q4.2 4 3.6 1.6Q2 -1.4 0 1.4'], K: [5, 'M.4 10Q.2 5 .4 0M4.8 9.8Q2.6 6.4 .5 4.8Q3 3.4 5.2 -.2'], L: [4.6, 'M.5 10Q0 4 .3 .3Q2.4 -.2 4.8 .4'],
  M: [6.8, 'M0 0Q.8 6 1 10Q2.6 6.4 3.5 3.8Q4.6 7 6 10.2Q6.4 5 6.8 -.2'], N: [5.6, 'M.2 0Q.5 5 .4 9.8Q2.8 5 5 .3Q5.2 5 5.4 10.3'], O: [5.8, 'M3.2 10Q-.3 10 .1 4.8Q.5 -.2 3 0Q6 .3 5.8 5.2Q5.5 10.2 2.4 9.7'],
  P: [4.8, 'M.6 0Q.3 5 .5 9.8Q5.4 11 4.9 7.2Q4.3 4.4 .5 4.9'], Q: [6, 'M3.2 10Q-.3 10 .1 4.8Q.5 -.2 3 0Q6 .3 5.8 5.2Q5.5 10.2 2.4 9.7M3.6 2.4L6.4 -1.2'], R: [5.2, 'M.5 0Q.3 5 .4 9.8Q5.4 11 4.8 7.4Q4.2 5.2 .6 5Q3 3.2 5.4 -.4'],
  S: [4.8, 'M4.6 9Q2.6 10.9 .9 8.8Q-.2 6.6 2.5 5.3Q5.4 3.6 4.4 1.4Q2.6 -1.3 0 1.2'], T: [5.6, 'M0 9.5Q3 10 5.8 10.3M3 9.9Q2.6 5 2.8 -.2'], U: [5.4, 'M.4 10Q-.4 .6 2.4 0Q5.2 -.2 5 10.2M5 4Q5 1.6 5.6 0'],
  V: [5.4, 'M0 10Q1.6 5 2.6 0Q3.8 5.4 5.6 10.4'], W: [7.6, 'M0 10Q.9 5 1.9 .2Q3 4.6 3.9 7.6Q4.7 4 5.7 0Q6.6 5.4 7.8 10.4'], X: [5, 'M0 .2Q2.6 5 5 10M.4 10Q2.8 5 5.2 -.2'],
  Y: [5.2, 'M0 10Q1.2 6 2.8 5M5.2 10.3Q3.4 5 1.8 -.6'], Z: [5, 'M.2 9.6Q2.6 9.8 5 9.9Q2 5 0 .3Q2.6 .2 5.2 .6'],
  0: [5, 'M2.8 10Q0 9.4 .1 4.8Q.4 -.2 2.6 0Q5.2 .4 5 5.4Q4.6 10 2.2 9.8'], 1: [1.6, 'M0 8.2Q1.2 9 1.6 10.1Q1.3 5 1.4 0'], 2: [5, 'M.3 7.8Q1.2 10.6 3.4 9.9Q5.6 8.4 3.6 5Q2 2.2 0 .4Q2.6 .3 5.2 .5'],
  3: [4.8, 'M.4 9.2Q3.8 11 4.4 8Q4.2 5.7 1.7 5.4Q5.2 5.2 4.8 2.2Q3.6 -1.4 0 .9'], 4: [5.2, 'M1.4 10Q.9 6.6 .2 4.1Q2.8 3.9 5.4 4.2M3.9 7.6Q3.6 3.6 3.7 -.4'], 5: [5, 'M5 10Q3 9.8 1.2 9.9Q.8 7.6 .6 5.7Q4.8 6.8 4.8 3.2Q4.2 -1.2 0 .8'],
  6: [4.8, 'M4 10Q.6 7.4 .2 3.4Q.4 -.2 2.6 0Q5 .6 4.6 3.4Q3.6 6.2 .5 3.8'], 7: [5, 'M0 9.6Q2.8 9.6 5.2 10Q2.8 5 1.8 -.4M1.4 5Q3 5.2 4.6 5.1'], 8: [4.8, 'M4.2 9Q2 10.8 .8 8.6Q.6 6.6 2.6 5.3Q5.2 3.6 4.4 1.2Q2.4 -1 .4 1.4Q.2 3.6 2.6 5.3Q4.8 7 4.2 9'],
  9: [4.8, 'M4.5 8Q3.6 10.6 1.4 9.6Q-.4 7.6 1 5.6Q3.4 4.6 4.6 8Q4.4 3 3.2 -.4'], '.': [.3, 'M0 .2L.2 0'], ',': [.6, 'M.5 .6L0 -1.6'], '?': [4.4, 'M0 8Q1 10.8 3.2 9.8Q5 8 3 5.6Q1.8 4.4 2 2.8M1.9 .3L2 0'], '-': [3.4, 'M0 4.8L3.4 5'], '=': [4, 'M0 6L4 6.2M0 3.4L4 3.6'], "'": [.4, 'M.4 10.4L.1 8.2'], '+': [4, 'M0 4.6L4 4.8M2 2.6L2 6.8'],
};

function trace(d: string): Pt[][] {
  const o: Pt[][] = [];
  for (const [, c, body] of d.matchAll(/([MLQA])([^MLQA]*)/g)) {
    const v = (body.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (c === 'M') { o.push([[v[0], v[1]]]); continue; }
    if (c === 'L') { o.at(-1)!.push([v[0], v[1]]); continue; }
    if (c === 'Q') { const p = o.at(-1)!, a = p.at(-1)!; for (let i = 1; i <= 7; i++) { const t = i / 7, m = 1 - t; p.push([m * m * a[0] + 2 * m * t * v[0] + t * t * v[2], m * m * a[1] + 2 * m * t * v[1] + t * t * v[3]]); } continue; }
    const n = Math.max(6, Math.round(Math.abs(v[5] - v[4]) / 15)), s = arc(v[0], v[1], v[2], v[4], v[5], v[3], n);
    if (Math.abs(v[5] - v[4]) >= 360) s.push(s[0]);
    const p = o.at(-1), e = p?.at(-1);
    if (p && e && Math.hypot(e[0] - s[0][0], e[1] - s[0][1]) < 1.2) p.push(...s); else o.push(s);
  }
  return o;
}
const cut = new Map<string, Pt[][]>();
const shape = (set: typeof PLATE, name: string, c: string) => { const k = name + c; if (!cut.has(k)) { if (!set[c]) throw Error('No letter ' + c); cut.set(k, trace(set[c][1])); } return cut.get(k)!; };

type Opt = { align?: number; gap?: number; w?: number };
export const plateWidth = (s: string, h: number, gap = 2.3) => { let x = 0; for (const c of s) x += (c === ' ' ? 2.6 : PLATE[c][0]) + gap; return ((x - gap) * h) / 10; };
// Engraved text. y is the baseline. align 0 left, .5 center, 1 right.
export function plate(s: string, x: number, y: number, h: number, color: string, { align = 0.5, gap = 2.3, w = 1.35 }: Opt = {}) {
  const k = h / 10, rows: Pt[][] = [];
  let u = x - plateWidth(s, h, gap) * align;
  for (const c of s) {
    if (c === ' ') { u += (2.6 + gap) * k; continue; }
    for (const p of shape(PLATE, 'p', c)) rows.push(p.map(([a, b]): Pt => [u + a * k, y - b * k]));
    u += (PLATE[c][0] + gap) * k;
  }
  fill(color, ...rods(rows, w * k));
}
export const handWidth = (s: string, h: number, gap = 1.9) => { let x = 0; for (const c of s) x += (c === ' ' ? 2.4 : HAND[c][0]) + gap; return ((x - gap) * h) / 10; };
// Handwriting. Ink is an even pen line, and wax drags over the surface.
export function hand(s: string, x: number, y: number, h: number, color: string, { align = 0, gap = 1.9, w = 1.2 }: Opt = {}, wax = false) {
  const k = h / 10;
  let u = x - handWidth(s, h, gap) * align;
  for (const c of s) {
    if (c === ' ') { u += (2.4 + gap) * k; continue; }
    turned(u, y + vary(0.35) * k, vary(2.6) + 1, () => {
      const rows = shape(HAND, 'h', c).map((p) => p.map(([a, b]): Pt => [(a + b * 0.09) * k, -b * k]));
      if (!wax) fill(color, ...rods(rows, w * k));
      else for (const p of rows) { fill(color, ...rods([p], w * k * 0.62)); brush(p.length > 1 ? p : [p[0], [p[0][0] + 1, p[0][1]]], w * k * 1.35, color, 'round', 0.86, 0.75, 0, 0.12); }
    }, 0.97 + rnd() * 0.06);
    u += (HAND[c][0] + gap) * k;
  }
}
