// Page helpers shared by the specimen and the examples.
import { caption, display, inkWidth, set, type Face } from './costermonger.ts';
import type { Glyph } from './pen.ts';

export type Fill = { d: string; color: string; width: number; keep: boolean; pass: number };
export type TextOpts = { track?: number; face?: Face; align?: 'l' | 'c' | 'r'; lead?: number };
export const page = () => {
  const strokes: Fill[] = [];
  let turnBy: ((d: string) => string) | undefined;
  const ink = (d: string, color: string) => { strokes.push({ d: turnBy ? turnBy(d) : d, color, width: 0, keep: true, pass: 1 }); };
  const rect = (x: number, y: number, w: number, h: number, color: string) => ink(`M${x} ${y}L${x + w} ${y}L${x + w} ${y + h}L${x} ${y + h}Z`, color);
  // One or more lines. Numbers are x, first baseline and size.
  const text = (t: string | string[], x: number, y: number, size: number, color: string, o: TextOpts = {}) => {
    const all = Array.isArray(t) ? t : [t];
    all.forEach((s, i) => ink(set(s, x, y + i * size * (o.lead ?? 0.98), size, o), color));
    return y + (all.length - 1) * size * (o.lead ?? 0.98);
  };
  const small = (t: string | string[], x: number, y: number, size: number, color: string, o: TextOpts = {}) => text(t, x, y, size, color, { face: caption, track: 4, lead: 1.28, ...o });
  const glyph = (g: Glyph, x: number, y: number, size: number, color: string) => ink(g.parts.map((p) => p.d(x, y, size / 1000)).join(''), color);
  // Everything drawn inside is rotated about one point.
  const tilt = (deg: number, cx: number, cy: number, f: () => void) => {
    const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180);
    turnBy = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => { const x = +a - cx, y = +b - cy; return `${(cx + x * c - y * s).toFixed(2)} ${(cy + x * s + y * c).toFixed(2)}`; });
    f(); turnBy = undefined;
  };
  return { strokes, ink, rect, text, small, glyph, tilt };
};
export const fit = (t: string, width: number, track = 0, face = display) => (1000 * width) / inkWidth(t, 1000, track, face);
const K = 0.5523;
export const round = (x: number, y: number, w: number, h: number, r: number, r2 = r) => {
  const a = r * (1 - K), b = r2 * (1 - K), X = x + w, Y = y + h;
  return `M${x + r} ${y}L${X - r} ${y}C${X - a} ${y} ${X} ${y + a} ${X} ${y + r}L${X} ${Y - r2}C${X} ${Y - b} ${X - b} ${Y} ${X - r2} ${Y}L${x + r2} ${Y}C${x + b} ${Y} ${x} ${Y - b} ${x} ${Y - r2}L${x} ${y + r}C${x} ${y + a} ${x + a} ${y} ${x + r} ${y}Z`;
};
export const oval = (cx: number, cy: number, rx: number, ry = rx) => `M${cx - rx} ${cy}C${cx - rx} ${cy - ry * K} ${cx - rx * K} ${cy - ry} ${cx} ${cy - ry}C${cx + rx * K} ${cy - ry} ${cx + rx} ${cy - ry * K} ${cx + rx} ${cy}C${cx + rx} ${cy + ry * K} ${cx + rx * K} ${cy + ry} ${cx} ${cy + ry}C${cx - rx * K} ${cy + ry} ${cx - rx} ${cy + ry * K} ${cx - rx} ${cy}Z`;
// Smooth closed line through points.
export const loop = (p: [number, number][], pull = 0.17) => {
  const n = p.length, at = (i: number) => p[(i + n) % n];
  let d = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 0; i < n; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2); d += `C${b[0] + (c[0] - a[0]) * pull} ${b[1] + (c[1] - a[1]) * pull} ${c[0] - (e[0] - b[0]) * pull} ${c[1] - (e[1] - b[1]) * pull} ${c[0]} ${c[1]}`; }
  return d + 'Z';
};
