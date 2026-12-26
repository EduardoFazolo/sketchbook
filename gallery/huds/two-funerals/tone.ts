// Tone is painted first as a list of soft darks and lights, then turned into pen lines.
import { type P, sin, cos, max, min, PI, atan2, hypot, sqrt, cap, mix, ease, Mask, fill, flow, contour, curve, even, type Field } from './pen.ts';
import { INK, BONE } from './ink.ts';

type Op = (x: number, y: number, t: number) => number;
export class Tone {
  ops: Op[] = [];
  base: number;
  constructor(base = 0) { this.base = base; }
  at: Field = (x, y) => { let t = this.base; for (const o of this.ops) t = o(x, y, t); return cap(t, 0, 1.2); };
  private seg(pts: P[], r: number, side: number) {
    const p = even(curve(pts), 5); let l = 1e9, t = 1e9, R = -1e9, b = -1e9;
    for (const q of p) { l = min(l, q[0]); R = max(R, q[0]); t = min(t, q[1]); b = max(b, q[1]); }
    return (x: number, y: number) => {
      if (x < l - r || x > R + r || y < t - r || y > b + r) return 0;
      let bd = 1e9, s = 1, u = 0;
      for (let i = 0; i < p.length - 1; i++) {
        const ax = p[i][0], ay = p[i][1], dx = p[i + 1][0] - ax, dy = p[i + 1][1] - ay, k = cap(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
        const ex = x - ax - dx * k, ey = y - ay - dy * k, d = ex * ex + ey * ey;
        if (d < bd) { bd = d; s = dx * ey - dy * ex >= 0 ? 1 : -1; u = (i + k) / (p.length - 1); }
      }
      const d = sqrt(bd), w = side && s !== side ? r * 0.12 : r, end = min(1, u * 7 + 0.15, (1 - u) * 5 + 0.1);
      return max(0, 1 - d / w) ** 1.25 * end;
    };
  }
  // side 1 shades to the right of the direction of travel on screen, -1 to the left, 0 both. The other edge stays crisp.
  dark(pts: P[], r: number, v = 1, side = 0) { const f = this.seg(pts, r, side); this.ops.push((x, y, t) => { const k = f(x, y) * v; return t + k * (1 - t * 0.35); }); return this; }
  light(pts: P[], r: number, v = 1, side = 0) { const f = this.seg(pts, r, side); this.ops.push((x, y, t) => t * (1 - cap(f(x, y) * v * 1.5))); return this; }
  grad(a: P, b: P, v0: number, v1: number) { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; this.ops.push((x, y, t) => max(t, mix(v0, v1, cap(((x - a[0]) * dx + (y - a[1]) * dy) / l)))); return this; }
  blob(c: P, rx: number, ry: number, v: number, rot = 0, soft = 0.7) { this.ops.push((x, y, t) => { const dx = x - c[0], dy = y - c[1], u = (dx * cos(rot) + dy * sin(rot)) / rx, w = (-dx * sin(rot) + dy * cos(rot)) / ry, d = hypot(u, w); return v > 0 ? max(t, v * ease(1, 1 - soft, d)) : t * (1 + v * ease(1, 1 - soft, d)); }); return this; }
  op(f: Op) { this.ops.push(f); return this; }
}
// How worn plate takes light: a hot edge, a slow middle, a black core and a cold bounce behind it.
export const plate = (l: number) => l > 0.8 ? 0.02 : l > 0.35 ? mix(0.5, 0.02, (l - 0.35) / 0.45) : l > 0.02 ? mix(1.12, 0.5, (l - 0.02) / 0.33) : l > -0.32 ? 1.12 : mix(1.12, 0.52, cap((-0.32 - l) / 0.4));
// Light on a swelling form given how far a point sits from its middle, -1 to 1 each way.
export const swell = (u: number, v: number) => { const r = min(1, u * u + v * v); return -u * 0.56 - v * 0.62 + sqrt(1 - r) * 0.54; };

export type Shade = { gap?: number; len?: number; seed?: number; cross?: number; turn?: number; dark?: boolean; line?: number; raw?: boolean; lift?: number; wander?: number; keep?: P[][]; lo?: number };
// Fill, engrave, cross-hatch and contour one form.
export const form = (poly: P[], T: Tone, ang: Field, o: Shade = {}) => {
  const { gap = 3.5, len = 90, seed = 1, cross = 0.5, turn = 0.75, dark = false, line = 2.6, lift = 0.15, wander = 0.08, lo = 0.09 } = o, m = new Mask(poly);
  if (o.keep) m.cut(...o.keep);
  if (dark) {
    fill(poly, INK);
    flow(m, ang, (x, y) => 1 - T.at(x, y), BONE, { gap, len, seed, full: 0.72, wander, lo });
  } else {
    fill(poly, BONE);
    flow(m, ang, (x, y) => T.at(x, y), INK, { gap, len, seed, full: 1.12, wander, lo });
    if (cross) flow(m, (x, y) => ang(x, y) + turn, (x, y) => (T.at(x, y) - cross) / (1 - cross) * 0.8, INK, { gap: gap * 1.15, len: len * 0.6, seed: seed + 50, full: 0.9, wander, lo });
  }
  if (line) contour(poly, line, INK, { raw: true, seed, lift });
};
// A straight-sided limb piece between two joints. Profile rows are [along, half width left, half width right].
export const tube = (a: P, b: P, prof: number[][]) => {
  const l = hypot(b[0] - a[0], b[1] - a[1]), d: P = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n: P = [d[1], -d[0]];
  const pt = (u: number, v: number): P => [a[0] + d[0] * u * l + n[0] * v, a[1] + d[1] * u * l + n[1] * v];
  const poly = [...prof.map((r) => pt(r[0], r[1])), ...prof.slice().reverse().map((r) => pt(r[0], -r[2]))];
  const half = (u: number) => { for (let i = 1; i < prof.length; i++) if (u <= prof[i][0]) { const k = cap((u - prof[i - 1][0]) / (prof[i][0] - prof[i - 1][0])); return (mix(prof[i - 1][1], prof[i][1], k) + mix(prof[i - 1][2], prof[i][2], k)) / 2; } return (prof.at(-1)![1] + prof.at(-1)![2]) / 2; };
  const uv = (x: number, y: number) => { const u = ((x - a[0]) * d[0] + (y - a[1]) * d[1]) / l, v = ((x - a[0]) * n[0] + (y - a[1]) * n[1]) / half(u); return [u, v]; };
  const lit = (x: number, y: number) => { const v = cap(uv(x, y)[1], -1, 1); return (n[0] * -0.62 + n[1] * -0.68) * v + sqrt(1 - v * v) * 0.5; };
  const axis = atan2(d[1], d[0]), ang = (bow = 0.5): Field => (x, y) => axis + PI / 2 + uv(x, y)[1] * bow;
  return { pt, poly, uv, lit, ang, axis };
};
