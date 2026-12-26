// The whole set on one page, with a belt of slots to show it small.
import { icons, size } from './icons.ts';
import { page, round } from '../../costermonger/sheet.ts';
import { blend, draw, INK, line, pull, rnd, type Fill, type P } from './pen.ts';

const W = 1400, H = 1290, paper = '#dacdb0', night = '#241c26', red = '#9c2a2c', soft = '#5a4640';
const say: Record<string, [string, string, string?]> = {
  'sextons-sword': ['Sexton’s sword', 'The blade broke in the war.', 'The spade never has.'],
  'rooted-axe': ['Rooted axe', 'Left in the ground one winter.', 'It remembered being a tree.'],
  'bell-flail': ['Bell flail', 'Cracked at a funeral. The ringer', 'kept the rope and the grudge.'],
  'antler-bow': ['Antler bow', 'The string is braided hair.', 'It is going gray.'],
  'door-shield': ['Door shield', 'Cut from his own front door.', 'Somebody has already knocked.'],
  'candle-helm': ['Candle helm', 'He read by his own light', 'and never wiped off the wax.'],
  'drowned-boot': ['Drowned boot', 'It came up in a net', 'with the lodger still inside.'],
  'viper-cordial': ['Viper cordial', 'A grandmother’s cure.', 'The viper has not agreed to it.'],
  'bottled-tide': ['Bottled tide', 'Comes in twice a day,', 'even on the kitchen shelf.'],
  'nailed-verdict': ['Nailed verdict', 'The judge would not sign,', 'so they nailed it shut.'],
  'bitten-grimoire': ['Bitten grimoire', 'Bitten by another book.'],
  'tooth-hourglass': ['Tooth hourglass', 'Every tooth fell out', 'on a different birthday.'],
  'blinded-coin': ['Blinded coin', 'The king lost the eye', 'to a man he had taxed.'],
  'moth-lantern': ['Moth lantern', 'Burns no oil. Asks only', 'not to be let out in summer.'],
  'nest-crown': ['Nest crown', 'Found by a jackdaw who needed', 'somewhere to sit.'],
  'prison-loaf': ['Prison loaf', 'Baked by a sister,', 'delivered to a cell.'],
  'two-headed-herring': ['Two-headed herring', 'Sold as one fish.', 'Nobody looked twice.'],
  'gagged-mandrake': ['Gagged mandrake', 'It screamed once.', 'The cook was ready.'],
  'raven-skull': ['Raven skull', 'Nothing else grows', 'where the raven fell.'],
  'borrowed-fire': ['Borrowed fire', 'One flame to a finger.', 'Return before morning.'],
  'frozen-swallow': ['Frozen swallow', 'Autumn left without her.'],
  poisoned: ['Poisoned', 'Something has moved in', 'and is comfortable.'],
  cursed: ['Cursed', 'Looked at once,', 'by someone who meant it.'],
  bleeding: ['Bleeding', 'Patched with a curtain', 'by somebody in a hurry.'],
};
const s = page(), add = (l: Fill[]) => { for (const q of l) s.ink(q.d, q.color); };
const place = (name: string, x: number, y: number, w: number) => { const k = w / size; for (const q of icons[name]) s.ink(q.d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${(x + a * k).toFixed(2)} ${(y + b * k).toFixed(2)}`), q.color); };
const rule = (a: P, b: P, w: number, c = INK) => add(draw(() => pull(line([a, b]), w, c, { a: 0.02, b: 0.05, belly: 0.1 })));

s.rect(0, 0, W, H, paper);
add(draw(() => { for (let i = 0; i < 420; i++) { const x = rnd(i, 1) * W, y = rnd(i, 2) * H, l = 8 + 30 * rnd(i, 3); pull([[x, y], [x + l, y + 4 * (rnd(i, 4) - 0.5)]], 1.6, blend(paper, rnd(i, 5) > 0.5 ? '#a88f68' : '#fff6dc', 0.28)); } }));
s.text('In lieu of coin', 48, 98, 84, INK);
s.small(['Twenty-four things taken at one toll bridge', 'from travelers who had no money.'], W - 48, 68, 19, soft, { align: 'r' });
rule([48, 124], [W - 48, 122], 5); rule([48, 131], [W - 48, 130], 1.8);

const names = Object.keys(icons), CW = (W - 72) / 6, RH = 252;
names.forEach((n, i) => {
  const cx = 36 + CW * ((i % 6) + 0.5), y = 146 + RH * Math.floor(i / 6), [title, ...note] = say[n];
  place(n, cx - 89, y, 178); s.text(title, cx, y + 203, 20, i > 18 ? red : INK, { align: 'c' }); s.small(note.filter(Boolean) as string[], cx, y + 219, 12, soft, { align: 'c', track: 2, lead: 1.2 });
});

// the belt
const top = H - 128; s.rect(0, top, W, 128, night); rule([-10, top], [W + 10, top], 7);
const belt = ['door-shield', 'sextons-sword', 'candle-helm', 'viper-cordial', 'bottled-tide', 'prison-loaf', 'moth-lantern', 'gagged-mandrake', 'nailed-verdict', 'nest-crown', 'borrowed-fire', 'frozen-swallow', 'poisoned', 'cursed', 'bleeding'], held = 6, B = 76, gap = (W - 96 - belt.length * B) / (belt.length - 1);
belt.forEach((n, i) => {
  const x = 48 + i * (B + gap), y = top + 26, on = i === held; s.ink(round(x - 3, y - 3, B + 6, B + 6, 9), on ? '#e0ac48' : '#0f0b10'); s.ink(round(x, y, B, B, 7), on ? '#6a4a3c' : '#4a3d47'); s.ink(round(x + 3, y + 3, B - 3, B - 3, 6), on ? '#543930' : '#3a2f39');
  place(n, x + 7, y + 7, B - 14); const many: Record<string, string> = { 'viper-cordial': '3', 'prison-loaf': '2', 'gagged-mandrake': '7' }; if (many[n]) { s.text(many[n], x + B - 5, y + B - 6, 21, '#140e12', { align: 'r' }); s.text(many[n], x + B - 7, y + B - 8, 21, '#f6e6bd', { align: 'r' }); }
});

export const study = { title: 'In lieu of coin', width: W, height: H, paper, strokes: s.strokes };
