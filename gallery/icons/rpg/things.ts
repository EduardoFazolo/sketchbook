// Small things that turn up in more than one drawing.
import { ball, barrel, between, form, frame, hoop, INK, line, mix, pull, rough, type F, type P, type Q } from './pen.ts';

export const IRON = '#66727f', DARK_IRON = '#4d5362', RUST = '#8f4a2c', BRASS = '#c0913a', WOOD = '#9a6b3f', BONE = '#d8c79e', BLOOD = '#a8232a', LEAF = '#55803f', PAPER = '#dcc692';
export const FIRE = ['#fff3b0', '#ffb52e', '#ee6a24', '#b3301f'];
// A leaf folded along its rib: one half takes the light.
export const leaf = (x: number, y: number, deg: number, l: number, w: number, c = LEAF, out = 6) => {
  const F = frame(x, y, deg), A = line(F([[0, 0], [l * 0.3, -w * 0.5], [l * 0.65, -w * 0.42], [l, 0]] as Q[])), B = line(F([[0, 0], [l * 0.25, w * 0.42], [l * 0.6, w * 0.5], [l, 0]] as Q[])), R = line(F([[0, 0], [l * 0.5, w * 0.07], [l, 0]] as Q[]));
  const n = F.one([0, -1] as P), up = (n[0] - x) * -0.66 + (n[1] - y) * -0.75 > 0;
  const half = (E: P[], lit: boolean) => form([...E.map((q, i): Q => (i === 0 || i === E.length - 1 ? [q[0], q[1], 1] : q)), ...[...R].reverse().slice(1, -1)], { c, v: rough(() => (lit ? 0.8 : 0.33), 0.2, 14), h: between(R, E, 4.4, 0.12), gap: 4.4, w: 2.4, out });
  half(A, up); half(B, !up); pull(R, 2.6, INK, { a: 0.05, b: 0.6 });
};
export const flame = (x: number, y: number, h: number, w: number, lean = 0, c = FIRE, out = 6) => {
  const F = frame(x, y), body: Q[] = F([[0, 4], [-w * 0.42, -h * 0.1], [-w * 0.46, -h * 0.34], [-w * 0.2 + lean * 0.3, -h * 0.62], [lean, -h, 1], [w * 0.16 + lean * 0.6, -h * 0.66], [w * 0.5, -h * 0.34], [w * 0.38, -h * 0.08]] as Q[]);
  form(body, { c, v: (a, b) => mix(0.98, 0.3, Math.min(1, Math.hypot((a - x + w * 0.05) / (w * 0.62), (b - y + h * 0.26) / (h * 0.62)))), h: between(line(body.slice(0, 5)), line([body[0], body[7], body[6], body[5], body[4]]), 5, 0.3), gap: 5, dark: 0, w: 2.6, out, lit: 0.72 });
};
export const link = (x: number, y: number, deg: number, l: number, w: number, r: number, c: string | string[] = IRON) => hoop(x, y, l, w, r, deg, { c, gap: 3.6, w: 2.4, out: 5 });
export const tooth = (x: number, y: number, deg: number, k: number, out = 0) => { const F = frame(x, y, deg, k); return form(F([[-11, -8], [-6, -13], [0, -9], [6, -13], [11, -8], [12, 0], [9, 7], [9, 20, 1], [4, 15], [0, 6], [-4, 15], [-9, 20, 1], [-9, 7], [-12, 0]] as Q[]), { c: ['#fff8df', '#eadcb4', '#a98f78', '#5c4252'], v: ball(x, y, 15 * k, 20 * k), gap: 3.6, w: 2.8, out, dark: 0.42 }); };
// A hand-forged nail from head to point.
export const nail = (a: P, b: P, w: number, c: string | string[] = DARK_IRON, out = 6) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), F = frame(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]) * 57.29578), v = barrel(a, b, w);
  form(F([[0, -w, 1], [l * 0.7, -w * 0.72], [l, 0, 1], [l * 0.7, w * 0.72], [0, w, 1]] as Q[]), { c, v: rough(v, 0.2, 10), h: between(F([[0, -w], [l, 0]] as P[]), F([[0, w], [l, 0]] as P[]), 4, 0.2), gap: 4, w: 2.4, out });
  form(F([[-w * 0.9, -w * 1.7, 1], [w * 0.2, -w * 2.1, 1], [w * 0.7, -w, 1], [w * 0.8, w, 1], [w * 0.2, w * 2.2, 1], [-w, w * 1.6, 1], [-w * 1.5, 0, 1]] as Q[]), { c, v: rough(ball(a[0], a[1], w * 2, w * 2), 0.2, 8), gap: 3.8, w: 2.6, out });
};
// A run of wax, blood or slime, ending in a bead.
export const drip = (x: number, y: number, l: number, w: number, c: string | string[], out = 5) => form([[x - w, y, 1], [x - w * 0.62, y + l * 0.45], [x - w * 0.8, y + l * 0.85], [x, y + l], [x + w * 0.8, y + l * 0.85], [x + w * 0.55, y + l * 0.45], [x + w, y, 1]] as Q[], { c, v: barrel([x, y], [x, y + l], w), gap: 3.8, w: 2.4, out });
