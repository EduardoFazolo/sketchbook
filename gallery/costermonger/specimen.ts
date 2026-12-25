// Costermonger, the specimen sheet. All type on the page, captions included, is the typeface itself.
import { caption, display } from './costermonger.ts';
import { Glyph } from './pen.ts';
import { fit, page } from './sheet.ts';

const W = 3000, H = 4000, E = 120, IN = W - E * 2;
const leaf = '#c3d72f', ink = '#17230f', flesh = '#f3f7e6', skin = '#e0361b', blush = '#f7bccb';
const { strokes, rect, text, small, glyph } = page();

/* Name */
rect(0, 0, W, 1090, leaf);
small('A display roman for headlines, labels, posters and price cards', E, 150, 50, ink);
small('One weight, two cuts', W - E, 150, 50, ink, { align: 'r' });
const big = fit('Costermonger', IN, -4);
text('Costermonger', E, 640, big, ink, { track: -4 });
small(['Costermongers sold costard apples in the street, by shouting.', 'The line had to carry over the traffic and land before', 'you had walked past. A headline has the same job.'], E, 850, 62, ink);
small(['Plump outside, cut with a knife.', 'Every dot is an apple pip.'], W - E, 850 + 62 * 1.28, 62, ink, { align: 'r' });

/* The set, each row spread to the full measure */
const row = (chars: string, y: number, size: number, color = ink, wide = IN, x0 = E) => {
  const g = [...chars], k = size / 1000, w = g.map((c) => display.glyphs[c].box()[2] * k), gap = (wide - w.reduce((a, b) => a + b, 0)) / (g.length - 1);
  if (gap < 8) throw Error('Row too tight: ' + chars + ' ' + gap);
  let x = x0; g.forEach((c, i) => { glyph(display.glyphs[c], x, y, size, color); x += w[i] + gap; });
};
row('ABCDEFGHIJKLM', 1372, 268); row('NOPQRSTUVWXYZ', 1648, 268);
row('abcdefghijklmn', 1945, 300); row('opqrstuvwxyzﬁ', 2225, 300);
row('0123456789£$€%', 2520, 262, skin);
row('.,:;!?…‘’“”\'"*·™', 2778, 250);
row('&@#+-–—=×/()', 3012, 226);

/* Three ideas and a favour */
const top = 3130, tall = H - top, col = W / 4;
const tile = (i: number, back: string, front: string, name: string, line: string[]) => {
  rect(i * col, top, col + 1, tall, back);
  small(name, i * col + 60, top + tall - 190, 58, front);
  small(line, i * col + 60, top + tall - 122, 41, front);
};
const place = (ch: string, i: number, size: number, y: number, color: string) => {
  const g = display.glyphs[ch], [, , w] = g.box(), x = i * col + (col - w * size / 1000) / 2; glyph(g, x, y, size, color); return x;
};
const only = (g: Glyph, n: number, flip = false) => { const o = new Glyph(); o.parts = [flip ? g.parts[n].reverse() : g.parts[n]]; return o; };
tile(0, skin, flesh, 'The core', ['Round letters stand up straight.', 'The space inside them leans.']);
{ // The colored counter sits under the letter, a hair larger, so no edge shows between them.
  const [, , w] = display.glyphs.O.box(), core = only(display.glyphs.O, 1, true).map((x, y) => [w / 2 + (x - w / 2) * 1.02, 350 + (y - 350) * 1.015]);
  glyph(core, (col - w * 0.67) / 2, top + 560, 670, leaf); place('O', 0, 670, top + 560, flesh); }
tile(1, ink, flesh, 'The pip', ['It dots the i, ends the sentence', 'and hangs off the c, f, r and y.']);
{ const s = 660, y = top + 556, x = col + 180, i = display.glyphs.i, e = display.glyphs['!'];
  glyph(only(i, 0), x, y, s, flesh); glyph(only(i, 1), x, y, s, leaf); glyph(only(e, 1), x + 260, y, s, flesh); glyph(only(e, 0), x + 260, y, s, leaf); }
tile(2, blush, ink, 'The slice', ['Serifs come to an edge. Heads of', 'tall letters are cut on one slant.']);
place('k', 2, 660, top + 556, ink);
tile(3, leaf, ink, 'The favour', ['When f meets i, it lends its own', 'pip and saves you a collision.']);
place('ﬁ', 3, 660, top + 556, ink);

export const study = { title: 'Costermonger, specimen', width: W, height: H, paper: flesh, strokes };
