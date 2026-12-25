// Costermonger at work: seven invented brands, all lettering set in the typeface.
import { display } from './costermonger.ts';
import { fit, loop, oval, page, round } from './sheet.ts';

const W = 3600, H = 2900;
const leaf = '#c3d72f', ink = '#17230f', flesh = '#f3f7e6', skin = '#e0361b', blush = '#f7bccb', wine = '#7d1236', sea = '#1c46c4', night = '#151b45', corn = '#f8c630', fig = '#3d1840';
const { strokes, ink: fill, rect, text, small, glyph, tilt } = page();
const poly = (color: string, ...v: number[]) => fill('M' + Array.from({ length: v.length / 2 }, (_, i) => v[i * 2] + ' ' + v[i * 2 + 1]).join('L') + 'Z', color);

/* 1. A laundry poster */
rect(0, 0, 1200, 1600, '#cfe2ee');
fill(loop([[120, 250], [310, 110], [560, 168], [820, 84], [1070, 190], [1130, 430], [1076, 640], [1150, 860], [1090, 1080], [850, 1150], [730, 1268], [590, 1160], [350, 1210], [120, 1100], [56, 850], [110, 640], [48, 440]]), wine);
fill(oval(1020, 1240, 46, 42), wine); fill(oval(1112, 1200, 18, 17), wine); fill(oval(110, 1256, 26, 24), wine); fill(oval(74, 140, 30, 28), wine); fill(oval(1118, 96, 22, 21), wine);
text(['We’ve', 'seen', 'worse.'], 150, 480, 338, flesh, { track: -3, lead: 0.86 });
small(['Wine, curry, grass, grief.', 'Bring it in by nine, wear it out by six.'], 80, 1400, 50, ink);
text('Tubb & Daughter Laundry', 80, 1550, 50, wine, { track: 6 });

/* 2. A ferry billboard */
rect(1200, 0, 2400, 1040, sea);
text('The bridge has a queue.', 1310, 240, 192, blush);
text('We have a bar.', 1310, 545, fit('We have a bar.', 2180, -4), flesh, { track: -4 });
rect(1200, 900, 2400, 140, '#12308f');
{ // The boat, and the bar at the back of it.
  const x = 2700, y = 900;
  poly(flesh, x - 40, y - 96, x + 700, y - 96, x + 640, y + 22, x + 30, y + 22);
  poly(skin, x - 9, y - 42, x + 673, y - 42, x + 640, y + 22, x + 30, y + 22);
  rect(x + 90, y - 176, 440, 80, flesh); rect(x + 250, y - 236, 200, 60, flesh);
  poly(skin, x + 330, y - 236, x + 334, y - 300, x + 404, y - 300, x + 412, y - 236); rect(x + 333, y - 280, 73, 20, corn);
  for (let i = 0; i < 8; i++) fill(round(x + 112 + i * 51, y - 154, 34, 36, 8), i > 5 ? corn : night);
  for (let i = 0; i < 3; i++) fill(round(x + 270 + i * 58, y - 222, 40, 30, 7), night);
  rect(x + 610, y - 170, 6, 76, flesh); fill(`M${x + 540} ${y - 166}C${x + 560} ${y - 214} ${x + 666} ${y - 214} ${x + 686} ${y - 166}Z`, corn);
}
for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const x = 1240 + i * 280 + (r % 2) * 130, y = 940 + r * 38; if (x < 3500) fill(`M${x} ${y}C${x + 24} ${y - 12} ${x + 60} ${y - 12} ${x + 90} ${y}C${x + 60} ${y - 5} ${x + 24} ${y - 5} ${x} ${y}Z`, '#5f86ee'); }
small(['Little Sound Ferries', 'Every twenty minutes, thirsty or not.'], 1310, 760, 58, flesh);

/* 3. A jam jar */
rect(1200, 1040, 1040, 1020, blush);
{
  const x = 1390, y = 1130, w = 660;
  fill(oval(x + w / 2 + 10, y + 846, 390, 30), '#e79bb0');
  fill(round(x, y + 110, w, 740, 110, 80), fig);
  fill(round(x + 34, y + 176, 40, 610, 20), '#6b3a6c');
  fill(round(x + 34, y, w - 68, 124, 22, 14), corn); rect(x + 34, y + 84, w - 68, 12, '#d99f12'); 
  rect(x, y + 250, w, 456, flesh); rect(x, y + 266, w, 7, fig); rect(x, y + 683, w, 7, fig);
  text('Fig. 1', x + w / 2, y + 484, 254, fig, { align: 'c' });
  small('Fig jam. There is no Fig. 2.', x + w / 2, y + 598, 42, fig, { align: 'c' });
  small('Hob & Larder, 340 g', x + w / 2, y + 652, 34, skin, { align: 'c' });
}

/* 4. A coffee bag, seen from above */
rect(2240, 1040, 1360, 930, skin);
tilt(-6, 2660, 1500, () => {
  fill(round(2390, 1132, 590, 790, 14), '#a92410');
  fill(round(2360, 1106, 590, 790, 14), ink); rect(2360, 1184, 590, 5, '#33452a'); rect(2360, 1198, 590, 5, '#33452a');
  text('Up.', 2655, 1516, 320, leaf, { align: 'c' });
  small(['Whole beans for people', 'who aren’t, yet.'], 2655, 1664, 48, flesh, { align: 'c' });
  small('Slow Kettle Coffee, 250 g', 2655, 1838, 38, leaf, { align: 'c' });
});
fill(oval(3300, 1540, 218), '#a92410'); fill(oval(3286, 1518, 218), flesh); fill(oval(3286, 1518, 196), '#dfe6cb'); fill(oval(3286, 1518, 142), flesh); fill(oval(3286, 1518, 122), '#3a1a0c'); fill(oval(3276, 1510, 104), '#4d2512');
fill(round(3385, 1412, 96, 34, 17), flesh);

/* 5. A sale window */
rect(0, 1600, 1200, 1300, corn);
{
  const a = fit('50%', 1010, -10), b = fit('off both shoes.', 1030, -2);
  text('50%', 90, 2190, a, ink, { track: -10 }); text('off both shoes.', 90, 2420, b, ink, { track: -2 });
  small(['Winter sale.', 'Ends when your size does.'], 90, 2610, 62, ink); text('Pell & Last', 90, 2810, 62, skin, { track: 4 });
}

/* 6. A mattress ad */
rect(1200, 2060, 1040, 840, night);
text(['Nobody', 'ever regretted', 'a nap.'], 1290, 2290, fit('ever regretted', 860, -2), blush, { track: -2, lead: 0.98 });
small(['Doss mattresses.', 'Order by noon, asleep by nine.'], 1290, 2760, 44, flesh);

/* 7. A seed packet */
rect(2240, 1970, 1360, 930, leaf);
text(['Sow in', 'March.', 'Brag in', 'August.'], 2330, 2190, 162, ink, { lead: 1 });
small('Muckle Seeds', 2330, 2830, 48, ink);
tilt(5, 3220, 2430, () => {
  fill(round(2966, 2054, 540, 790, 8), '#93a51a'); fill(round(2944, 2034, 540, 790, 8), flesh); rect(2944, 2086, 540, 5, '#cfd8b4');
  fill(loop([[3214, 2176], [3330, 2160], [3420, 2240], [3428, 2350], [3350, 2450], [3214, 2478], [3078, 2450], [3000, 2350], [3008, 2240], [3098, 2160]]), skin);
  fill(loop([[3044, 2300], [3052, 2240], [3088, 2204], [3078, 2250]]), '#f58a6e');
  for (const a of [-80, -38, 2, 40, 82]) { const r = (k: number, l: number) => { const t = (a + 90 + k) * Math.PI / 180; return `${(3214 + Math.cos(t) * l).toFixed(1)} ${(2186 + Math.sin(t) * l * 0.8).toFixed(1)}`; }; fill(`M3214 2170C${r(24, 50)} ${r(12, 90)} ${r(0, 140)}C${r(-12, 90)} ${r(-24, 50)} 3214 2170Z`, '#2c6b1f'); }
  fill('M3206 2184C3202 2150 3210 2126 3236 2110L3250 2122C3230 2136 3224 2156 3226 2184Z', '#2c6b1f');
  text(['Tomatoes,', 'eventually.'], 3214, 2610, 100, ink, { align: 'c' });
  small('About 30 seeds and some patience', 3214, 2778, 28, ink, { align: 'c' });
});

export const study = { title: 'Costermonger, at work', width: W, height: H, paper: flesh, strokes };
