// The Penny set on one page. Drawn at 1400 units wide, so at --width 1400 the small icons are true 48, 24 and 16 px.
// sketchbook art gallery/icons/commerce/sheet.ts --width 1400 --grain 0 --out sheet.png
import { page, type TextOpts } from '../../costermonger/sheet.ts';
import { COPPER, GREEN, icons, size } from './icons.ts';

const W = 1400, H = 1120, SIDE = 400;
const pale = '#f1f4ee', ink = '#15191c', soft = '#5a665f', dim = '#93a19a', white = '#ffffff';
const { strokes, ink: fill, rect, text, small } = page();
type Name = keyof typeof icons;
const names = Object.keys(icons) as Name[];

// Moves an icon's path into place. The set only uses absolute M L H V A Z.
const move = (d: string, x: number, y: number, k: number) => d.replace(/([MLHVAZ])([^MLHVAZ]*)/g, (_, c: string, rest: string) => {
  const v = (rest.match(/-?[\d.]+/g) ?? []).map(Number), f = (a: number) => +a.toFixed(3);
  if (c === 'H') return `H${f(x + v[0] * k)}`;
  if (c === 'V') return `V${f(y + v[0] * k)}`;
  if (c === 'A') return `A${f(v[0] * k)} ${f(v[1] * k)} 0 ${v[3]} ${v[4]} ${f(x + v[5] * k)} ${f(y + v[6] * k)}`;
  return c + (v.length ? `${f(x + v[0] * k)} ${f(y + v[1] * k)}` : '');
});
const put = (name: Name, x: number, y: number, px: number, body = GREEN, penny = COPPER) =>
  icons[name].forEach((s, i) => fill(move(s.d, x, y, px / size), i ? penny : body));
const note = (t: string | string[], x: number, y: number, color: string, px = 17, o: TextOpts = {}) => small(t, x, y, px, color, { track: 8, ...o });

/* The cover */
rect(0, 0, SIDE, H, GREEN);
text('Penny', 38, 140, 128, pale, { track: -4 });
note(['Thirty icons for shops, payments', 'and everyday product apps.'], 44, 212, pale, 21);
put('savings', 24, 282, 352, pale);
note(['One copper penny is in every icon,', 'always the same size, always with', 'a job: a wheel, a clapper, a clasp,', 'a seal, a face.'], 44, 730, pale, 20);

/* How it is built: penny, gap and wall */
const u = 11, ax = 44, ay = 880;
put('search', ax - 2 * u, ay - 2 * u, 24 * u, pale);
[['3', 'penny'], ['1', 'gap'], ['4', 'wall']].forEach(([a, b], i) => { note(a, 262, ay + 24 + i * 30, pale, 20); note(b, 282, ay + 24 + i * 30, pale, 20); });

/* The set */
rect(SIDE, 0, W - SIDE, 736, pale);
const cw = 154, ch = 137, x0 = SIDE + (W - SIDE - cw * 6) / 2;
names.forEach((name, i) => {
  const x = x0 + (i % 6) * cw, y = 34 + Math.floor(i / 6) * ch;
  put(name, x + (cw - 96) / 2, y, 96);
  note(name, x + cw / 2, y + 114, soft, 17, { align: 'c' });
});

/* The same files small, on white and on near black */
const proof = (x: number, back: string, label: string, mono: string) => {
  rect(x, 736, 500, H - 736, back);
  const l = x + 32, line = (t: string, y: number) => note(t, l, y, label, 15);
  const run = (px: number, y: number, step: number, cols: number, list = names, a?: string) =>
    list.forEach((name, i) => put(name, l + (i % cols) * step, y + Math.floor(i / cols) * (px + 8), px, a, a));
  line('48 px', 768); run(48, 778, 55, 8, ['home', 'cart', 'wallet', 'receipt', 'delivery', 'calendar', 'user', 'bell']);
  line('24 px', 858); run(24, 868, 29, 15);
  line('24 px, one color', 958); run(24, 968, 29, 15, names, mono);
  line('16 px', 1058); run(16, 1068, 29, 15);
};
proof(SIDE, white, soft, ink);
proof(SIDE + 500, ink, dim, white);

export const study = { title: 'Penny, a commerce icon set', width: W, height: H, paper: pale, strokes };
