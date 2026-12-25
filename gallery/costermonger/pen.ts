// Outline tools for drawing letters. Units are 1000 to the em, y runs up from the baseline.
// Directions are degrees: 0 right, 90 up, 180 left, -90 down.
export type Pt = [number, number];
type Seg = { x: number; y: number; h?: [number, number, number, number] };
const R = Math.PI / 180;
const unit = (d: number): Pt => [Math.cos(d * R), Math.sin(d * R)];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class Contour {
  segs: Seg[] = [];
  x: number; y: number;
  constructor(x: number, y: number) { this.x = x; this.y = y; }
  get end(): Pt { const s = this.segs.at(-1); return s ? [s.x, s.y] : [this.x, this.y]; }
  l(...v: number[]) { for (let i = 0; i < v.length; i += 2) this.segs.push({ x: v[i], y: v[i + 1] }); return this; }
  // One curve leaving in direction a and arriving in direction b. Fullness above 1 squares the shoulder.
  c(x: number, y: number, a: number, b: number, full = 1, full2 = full) {
    const [px, py] = this.end, u = unit(a), v = unit(b), dx = x - px, dy = y - py, det = u[0] * v[1] - u[1] * v[0];
    const s = det ? (dx * v[1] - dy * v[0]) / det : -1, t = det ? (dx * u[1] - dy * u[0]) / -det : -1;
    let p: number, q: number;
    const turn = Math.abs(wrap((b - a) * R));
    if (s > 0 && t > 0 && turn > 0.02 && turn < 2.8) {
      // The tangents meet ahead of the curve: an arc, shaped like part of an ellipse.
      const k = ((4 / 3) * Math.tan(turn / 4)) / Math.tan(turn / 2);
      p = s * k * full; q = t * k * full2;
    } else {
      // The curve changes sides: Hobby's velocity rule.
      const chord = Math.atan2(dy, dx), th = wrap(a * R - chord), ph = wrap(chord - b * R) * 1, d = Math.hypot(dx, dy);
      const vel = (m: number, n: number) => {
        const r2 = Math.SQRT2, r5 = Math.sqrt(5);
        return (2 + r2 * (Math.sin(m) - Math.sin(n) / 16) * (Math.sin(n) - Math.sin(m) / 16) * (Math.cos(m) - Math.cos(n))) /
          (3 * (1 + 0.5 * (r5 - 1) * Math.cos(m) + 0.5 * (3 - r5) * Math.cos(n)));
      };
      p = Math.min(d, vel(th, -ph) * d) * full; q = Math.min(d, vel(-ph, th) * d) * full2;
    }
    this.segs.push({ x, y, h: [px + u[0] * p, py + u[1] * p, x - v[0] * q, y - v[1] * q] });
    return this;
  }
  flat(n = 14): Pt[] {
    const o: Pt[] = [[this.x, this.y]];
    for (const s of this.segs) {
      const [a, b] = o.at(-1)!;
      if (!s.h) { o.push([s.x, s.y]); continue; }
      const [c, d, e, f] = s.h;
      for (let i = 1; i <= n; i++) {
        const t = i / n, m = 1 - t;
        o.push([m * m * m * a + 3 * m * m * t * c + 3 * m * t * t * e + t * t * t * s.x, m * m * m * b + 3 * m * m * t * d + 3 * m * t * t * f + t * t * t * s.y]);
      }
    }
    return o;
  }
  area() { const p = this.flat(); let a = 0; for (let i = 0, k = p.length - 1; i < p.length; k = i++) a += p[k][0] * p[i][1] - p[i][0] * p[k][1]; return a / 2; }
  reverse() {
    const pts: Pt[] = [[this.x, this.y], ...this.segs.map((s): Pt => [s.x, s.y])], r = new Contour(...pts.at(-1)!);
    for (let i = this.segs.length - 1; i >= 0; i--) { const h = this.segs[i].h; r.segs.push({ x: pts[i][0], y: pts[i][1], h: h && [h[2], h[3], h[0], h[1]] }); }
    return r;
  }
  map(f: (x: number, y: number) => Pt) {
    const r = new Contour(...f(this.x, this.y));
    r.segs = this.segs.map((s) => { const [x, y] = f(s.x, s.y); return { x, y, h: s.h && [...f(s.h[0], s.h[1]), ...f(s.h[2], s.h[3])] as Seg['h'] }; });
    return r;
  }
  d(ox: number, oy: number, k: number) {
    const X = (x: number) => (ox + x * k).toFixed(2), Y = (y: number) => (oy - y * k).toFixed(2);
    return `M${X(this.x)} ${Y(this.y)}` + this.segs.map((s) => s.h ? `C${X(s.h[0])} ${Y(s.h[1])} ${X(s.h[2])} ${Y(s.h[3])} ${X(s.x)} ${Y(s.y)}` : `L${X(s.x)} ${Y(s.y)}`).join('') + 'Z';
  }
}
export const M = (x: number, y: number) => new Contour(x, y);

// Ink winds one way and counters the other, so overlapping parts of a letter merge.
export class Glyph {
  parts: Contour[] = [];
  add(...c: Contour[]) { for (const p of c) this.parts.push(p.area() > 0 ? p : p.reverse()); return this; }
  cut(...c: Contour[]) { for (const p of c) this.parts.push(p.area() < 0 ? p : p.reverse()); return this; }
  box() {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    for (const p of this.parts) for (const [x, y] of p.flat()) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
    return [a, b, c, d];
  }
  map(f: (x: number, y: number) => Pt) { const g = new Glyph(); g.parts = this.parts.map((p) => p.map(f)); return g; }
  half() { return this.map((x, y) => [-x, -y]); }
}

export function meet(a: Pt, b: Pt, c: Pt, d: Pt): Pt {
  const u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - c[0], d[1] - c[1]], t = ((c[0] - a[0]) * v[1] - (c[1] - a[1]) * v[0]) / (u[0] * v[1] - u[1] * v[0]);
  return [a[0] + u[0] * t, a[1] + u[1] * t];
}

// A pen of changing width drawn along nodes [x, y, direction, width].
export function ribbon(...n: [number, number, number, number][]) {
  const side = (k: number) => n.map(([x, y, a, w]): [number, number, number] => { const [u, v] = unit(a); return [x - v * k * w / 2, y + u * k * w / 2, a]; });
  const L = side(1), Q = side(-1).reverse(), p = M(L[0][0], L[0][1]);
  for (let i = 1; i < L.length; i++) p.c(L[i][0], L[i][1], L[i - 1][2], L[i][2]);
  p.l(Q[0][0], Q[0][1]);
  for (let i = 1; i < Q.length; i++) p.c(Q[i][0], Q[i][1], Q[i - 1][2] + 180, Q[i][2] + 180);
  return p;
}
