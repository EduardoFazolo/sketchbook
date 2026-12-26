// The four things a Saggar workshop can do to clay: cast a slab, throw a round, pull a bar, cut with wire.
// Every shape is one filled outline, so holes are real holes and nothing depends on paint order.
//
// The rule behind every corner: a mould is pulled apart toward the upper right, so the corners that lie
// across the pull (upper left, lower right) come out round and the two along it stay sharp.
import { Path2D as Outline } from '@napi-rs/canvas';
const Path2D = Outline as any; // the path tools of Sketchbook's own painter
const DIFF = 0, AND = 1, UNION = 2, K = 0.5523; // path operations, then the circle constant
export type Pt = [number, number];
const turn = (a: number) => ((a - 90) * Math.PI) / 180; // degrees clockwise from twelve o'clock
const f = (n: number) => String(+n.toFixed(3));

export class Clay {
  p: any;
  // Path operations change a path in place, so each one starts from a copy.
  private get copy() { return new Path2D(this.p); }
  constructor(d: string | object = '') { this.p = typeof d === 'string' ? new Path2D(d) : d; }
  private fold(all: Clay[], op: number) { return new Clay(all.reduce((a, b) => a.op(b.p, op), this.copy)); }
  add(...c: Clay[]) { return this.fold(c, UNION); }
  cut(...c: Clay[]) { return this.fold(c, DIFF); }
  and(...c: Clay[]) { return this.fold(c, AND); }
  private edge(n: number, join: number) { return new Clay(this.copy.stroke({ width: n * 2, join, cap: 0, miterLimit: 3 }).simplify()); }
  grow(n: number, join = 0) { return this.add(this.edge(n, join)); }
  shrink(n: number) { return this.cut(this.edge(n, 0)); }
  private put(a: number, b: number, c: number, d: number, e: number, g: number) { return new Clay(this.copy.transform({ a, b, c, d, e, f: g })); }
  move(x: number, y: number) { return this.put(1, 0, 0, 1, x, y); }
  scale(k: number, y = k) { return this.put(k, 0, 0, y, 0, 0); }
  spin(deg: number, cx = 60, cy = 60) {
    const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180);
    return this.put(c, s, -s, c, cx - cx * c + cy * s, cy - cx * s - cy * c);
  }
  box() { return this.p.computeTightBounds() as [number, number, number, number]; }
  // One path in short numbers. Outer edges wind one way and holes the other, so it fills right under nonzero.
  // Pieces smaller than `crumb` square units are what the wire left behind, and are swept away.
  d(crumb = 0.01): string { return wind(this.copy.simplify().toSVGString(), crumb); }
}

type Seg = { c: string; v: number[] };
const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]], dot = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1], one = (a: Pt): Pt => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l]; };
const at3 = (p: Pt[], t: number): Pt => { const m = 1 - t; return [0, 1].map((k) => m * m * m * p[0][k] + 3 * m * m * t * p[1][k] + 3 * m * t * t * p[2][k] + t * t * t * p[3][k]) as Pt; };

// The fewest cubics that pass through a smooth run of points (p) with known directions (u). Schneider's method.
function fit(p: Pt[], u: Pt[], out: Seg[]) {
  const n = p.length - 1, a = p[0], z = p[n], s = u[0], e: Pt = [-u[n][0], -u[n][1]], far = [0];
  for (let i = 1; i <= n; i++) far.push(far[i - 1] + Math.hypot(...sub(p[i], p[i - 1])));
  let t = far.map((v) => v / far[n]), best = { err: Infinity, i: n >> 1, q: [] as Pt[] };
  for (let pass = 0; pass < 12; pass++) {
    let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0;
    t.forEach((v, i) => {
      const m = 1 - v, b1 = 3 * m * m * v, b2 = 3 * m * v * v, h = m * m * m + b1, k = b2 + v * v * v, r: Pt = [p[i][0] - a[0] * h - z[0] * k, p[i][1] - a[1] * h - z[1] * k];
      c00 += b1 * b1; c01 += b1 * b2 * dot(s, e); c11 += b2 * b2; x0 += b1 * dot(s, r); x1 += b2 * dot(e, r);
    });
    const det = c00 * c11 - c01 * c01, l = det ? (x0 * c11 - x1 * c01) / det : 0, r = det ? (c00 * x1 - c01 * x0) / det : 0, d = far[n] / 3;
    const A = l > 0.01 ? l : d, B = r > 0.01 ? r : d, q: Pt[] = [a, [a[0] + s[0] * A, a[1] + s[1] * A], [z[0] + e[0] * B, z[1] + e[1] * B], z];
    let err = 0, worst = n >> 1;
    t = t.map((v, i) => {
      const w = at3(q, v), o = sub(w, p[i]), gap = Math.hypot(...o), m = 1 - v;
      if (gap > err) { err = gap; worst = i; }
      const d1 = [0, 1].map((k) => 3 * (m * m * (q[1][k] - q[0][k]) + 2 * m * v * (q[2][k] - q[1][k]) + v * v * (q[3][k] - q[2][k]))) as Pt;
      return i === 0 || i === n ? v : Math.min(1, Math.max(0, v - dot(o, d1) / (dot(d1, d1) || 1)));
    });
    if (err < best.err) best = { err, i: worst, q };
  }
  if (best.err < 0.03 || n < 4) { out.push({ c: 'C', v: best.q.slice(1).flat() }); return; }
  const cut = Math.min(n - 2, Math.max(2, best.i));
  fit(p.slice(0, cut + 1), u.slice(0, cut + 1), out); fit(p.slice(cut), u.slice(cut), out);
}
// Path operations chop curves into crumbs. This joins them again and drops points that do nothing.
function tidy(segs: Seg[]): Seg[] {
  const out: Seg[] = [segs[0]];
  let at = segs[0].v as Pt, p: Pt[] = [], u: Pt[] = [];
  const flush = () => { if (p.length) fit(p, u, out); p = []; u = []; };
  for (const { c, v } of segs.slice(1)) {
    const to = v.slice(-2) as Pt;
    if (Math.hypot(...sub(to, at)) < 0.02) continue;
    if (c === 'L') {
      flush();
      const last = out.at(-1)!, before = out.at(-2)?.v.slice(-2) as Pt | undefined;
      if (last.c === 'L' && before && dot(one(sub(at, before)), one(sub(to, at))) > 0.99999) last.v = [...to]; else out.push({ c, v: [...to] });
    } else {
      const q: Pt[] = c === 'C' ? [at, [v[0], v[1]], [v[2], v[3]], to] : [at, [at[0] + (v[0] - at[0]) * 2 / 3, at[1] + (v[1] - at[1]) * 2 / 3], [to[0] + (v[0] - to[0]) * 2 / 3, to[1] + (v[1] - to[1]) * 2 / 3], to];
      const dir = (t: number): Pt => { const m = 1 - t, d = [0, 1].map((k) => m * m * (q[1][k] - q[0][k]) + 2 * m * t * (q[2][k] - q[1][k]) + t * t * (q[3][k] - q[2][k])) as Pt; return Math.hypot(...d) > 1e-3 ? one(d) : one(sub(to, at)); };
      if (p.length && dot(u.at(-1)!, dir(0)) < 0.996) flush();
      if (!p.length) { p = [at]; u = [dir(0)]; }
      for (let i = 1; i <= 8; i++) { p.push(at3(q, i / 8)); u.push(dir(i / 8)); }
    }
    at = to;
  }
  flush();
  return out;
}
const short = (g: Seg) => ({ c: g.c, v: g.v.map((n) => +n.toFixed(2)) });
function wind(d: string, crumb: number) {
  const loops = d.split(/(?=M)/).filter(Boolean).map((part) => {
    const segs: Seg[] = [...part.matchAll(/([MLQCZ])([^MLQCZ]*)/g)].map((m) => ({ c: m[1], v: (m[2].match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number) })).filter((g) => g.c !== 'Z');
    const line: Pt[] = [];
    let at: Pt = [0, 0];
    for (const { c, v } of segs) {
      const to = v.slice(-2) as Pt, n = c === 'C' || c === 'Q' ? 12 : 1;
      for (let i = 1; i <= n; i++) {
        const t = i / n, m = 1 - t;
        line.push(c === 'C' ? [0, 1].map((k) => m * m * m * at[k] + 3 * m * m * t * v[k] + 3 * m * t * t * v[k + 2] + t * t * t * to[k]) as Pt
          : c === 'Q' ? [0, 1].map((k) => m * m * at[k] + 2 * m * t * v[k] + t * t * to[k]) as Pt : to);
      }
      at = to;
    }
    const area = line.reduce((a, [x, y], i) => { const [u, v] = line[(i + 1) % line.length]; return a + x * v - u * y; }, 0) / 2;
    return { segs, line, area };
  }).filter((l) => Math.abs(l.area) > crumb);
  const inside = ([x, y]: Pt, l: Pt[]) => l.reduce((a, [px, py], i) => { const [qx, qy] = l[(i + 1) % l.length]; return (py > y) !== (qy > y) && x < ((qx - px) * (y - py)) / (qy - py) + px ? !a : a; }, false);
  return loops.map((l) => {
    const [a, b] = l.line, spot: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const hole = loops.filter((o) => o !== l && Math.abs(o.area) > Math.abs(l.area) && inside(spot, o.line)).length % 2 === 1;
    l.segs = tidy(l.segs).map(short);
    if (l.area > 0 !== hole) return l.segs.map((g) => g.c + g.v.join(' ')).join('') + 'Z';
    const ends = l.segs.map((g) => g.v.slice(-2));
    let out = 'M' + ends.at(-1)!.join(' ');
    for (let i = l.segs.length - 1; i > 0; i--) {
      const { c, v } = l.segs[i], q = v.slice(0, -2), mid = c === 'C' ? [q[2], q[3], q[0], q[1]] : q;
      out += c + [...mid, ...ends[i - 1]].join(' ');
    }
    return out + 'Z';
  }).join('');
}

// Cast slab. r is the radius of the two pulled corners.
export const slab = (x: number, y: number, w: number, h: number, r = Math.min(w, h), r2 = r) => {
  const a = r * (1 - K), b = r2 * (1 - K), X = x + w, Y = y + h;
  return new Clay(`M${f(x + r)} ${y}L${X} ${y}L${X} ${f(Y - r2)}C${X} ${f(Y - b)} ${f(X - b)} ${Y} ${f(X - r2)} ${Y}L${x} ${Y}L${x} ${f(y + r)}C${x} ${f(y + a)} ${f(x + a)} ${y} ${f(x + r)} ${y}Z`);
};
// Thrown round.
export const oval = (x: number, y: number, a: number, b = a) =>
  new Clay(`M${x - a} ${y}C${x - a} ${y - b * K} ${x - a * K} ${y - b} ${x} ${y - b}C${x + a * K} ${y - b} ${x + a} ${y - b * K} ${x + a} ${y}C${x + a} ${y + b * K} ${x + a * K} ${y + b} ${x} ${y + b}C${x - a * K} ${y + b} ${x - a} ${y + b * K} ${x - a} ${y}Z`);
// The same round with its pouring lip left on: a square corner at the upper right, where the slip went in.
export const lip = (x: number, y: number, r: number, deg = 0) => oval(x, y, r).add(poly([x, y - r], [x + r, y - r], [x + r, y], [x, y])).spin(deg, x, y);
export const lipRing = (x: number, y: number, r: number, w: number) => lip(x, y, r).cut(lip(x, y, r - w));
export const ring = (x: number, y: number, r: number, w: number) => oval(x, y, r).cut(oval(x, y, r - w));
export const box = (x: number, y: number, w: number, h: number) => poly([x, y], [x + w, y], [x + w, y + h], [x, y + h]);
export const poly = (...p: Pt[]) => new Clay('M' + p.map((q) => q.join(' ')).join('L') + 'Z');
// Pulled bar: a long slab laid in any direction.
export const bar = (x0: number, y0: number, x1: number, y1: number, w = 15) => {
  const l = Math.hypot(x1 - x0, y1 - y0);
  return slab(0, -w / 2, l, w, Math.min(w, l)).spin((Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI, 0, 0).move(x0, y0);
};
// The same bar bent round a wheel, clockwise from a0 to a1.
export const bend = (x: number, y: number, r: number, w: number, a0: number, a1: number) => {
  const q = r - w, s = turn(a0), e = turn(a1), da = w / r, db = w / Math.max(q, w), at = (R: number, a: number) => `${f(x + R * Math.cos(a))} ${f(y + R * Math.sin(a))}`;
  const big = (a: number) => (a > Math.PI ? 1 : 0);
  return new Clay(`M${at(q, s)}C${at(q + w * K, s)} ${at(r, s + da * (1 - K))} ${at(r, s + da)}A${r} ${r} 0 ${big(e - s - da)} 1 ${at(r, e)}` +
    `C${at(r - w * K, e)} ${at(q, e - db * (1 - K))} ${at(q, e - db)}A${q} ${q} 0 ${big(e - s - db)} 0 ${at(q, s)}Z`);
};
// Clay rolled along any path. Caps and joins: 0 square cut, 1 round.
export const coil = (d: string, w = 15, cap = 0, join = 0) => new Clay(new Path2D(d).stroke({ width: w, cap, join, miterLimit: 4 }).simplify());
export const join = (...c: Clay[]) => c.reduce((a, b) => a.add(b));
