// The set on a bridge wall. Panels are glazed clay a few millimetres thick with a lamp behind them:
// light comes through the marks and leaks out of the joints.
// sketchbook art gallery/icons/future/sheet.ts --width 2800 --grain 0 --out sheet.png
import { bend, box, Clay, coil, lip, lipRing, oval, poly, slab } from './clay.ts';
import { GREEN, icons, marks, RED, size } from './icons.ts';
import { latin, wide, word } from './letters.ts';

type Tip = 'glow' | 'mist' | 'glitter';
type Stroke = { d: string; color: string; width: number; pass?: number; brush?: { tip: Tip; load: number; dry: number; mix: number; variation: number; clip?: string } };
const W = 1400, H = 1064, strokes: Stroke[] = [];
const BONE = '#e4dccb', INK = '#1d1512', TENMOKU = '#241915', RUST = '#6b3a22', DIM = '#33493f', EMBER = '#4a2015';

let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const blend = (a: string, b: string, t: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const fill = (d: string | Clay, color: string, crumb?: number) => { const s = typeof d === 'string' ? d : d.d(crumb); if (s) strokes.push({ d: s, color, width: 0, pass: 2 }); };
const light = (tip: Tip, d: string, color: string, width: number, load: number, dry = 0.2, clip?: string) =>
  strokes.push({ d, color, width, pass: 3, brush: { tip, load, dry, mix: 0, variation: 0, ...(clip ? { clip } : {}) } });

// Crazing: glaze shrinks more than clay, so it splits into fields, and each field splits again.
function craze(x: number, y: number, w: number, h: number, cell: number) {
  const cracks: Clay[] = [], split = (p: [number, number][]) => {
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), dx = Math.max(...xs) - Math.min(...xs), dy = Math.max(...ys) - Math.min(...ys);
    if (Math.max(dx, dy) < cell * (0.7 + rnd() * 0.9)) return;
    const a = (dx > dy ? 90 : 0) + (rnd() - 0.5) * 70, nx = -Math.sin((a * Math.PI) / 180), ny = Math.cos((a * Math.PI) / 180);
    const cx = xs.reduce((s, v) => s + v, 0) / p.length + (rnd() - 0.5) * dx * 0.3, cy = ys.reduce((s, v) => s + v, 0) / p.length + (rnd() - 0.5) * dy * 0.3;
    const L: [number, number][] = [], R: [number, number][] = [], ends: [number, number][] = [];
    p.forEach((q, i) => {
      const r = p[(i + 1) % p.length], s = (q[0] - cx) * nx + (q[1] - cy) * ny, t = (r[0] - cx) * nx + (r[1] - cy) * ny;
      (s >= 0 ? L : R).push(q);
      if (s >= 0 !== t >= 0) { const k = s / (s - t), m: [number, number] = [q[0] + (r[0] - q[0]) * k, q[1] + (r[1] - q[1]) * k]; L.push(m); R.push(m); ends.push(m); }
    });
    if (ends.length !== 2) return;
    const [m, n] = ends, bow = (rnd() - 0.5) * 5;
    cracks.push(coil(`M${m[0]} ${m[1]}Q${(m[0] + n[0]) / 2 + nx * bow} ${(m[1] + n[1]) / 2 + ny * bow} ${n[0]} ${n[1]}`, 0.55 + rnd() * 0.35));
    split(L); split(R);
  };
  split([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
  return cracks;
}

// A glazed panel. Glaze thins on the rim, pools at the foot and holds one soft reflection.
function panel(x: number, y: number, w: number, h: number, color: string, r = 26) {
  const body = slab(x, y, w, h, r), pale = color === BONE, clip = body.d();
  fill(clip, pale ? '#f4eee1' : RUST);
  fill(slab(x + 1.2, y + 1.6, w - 2.4, h - 2.8, r - 1.2), color);
  const m = Math.min(h, 200);
  light('mist', `M${x} ${y + h}H${x + w}`, pale ? '#b9ab92' : '#0f0a08', m * 0.9, pale ? 0.4 : 0.55, 0.05, clip);
  light('mist', `M${x + w * 0.35} ${y - 4}H${x + w}`, pale ? '#ffffff' : '#7a5a48', m * 0.55, pale ? 0.5 : 0.22, 0.05, clip);
  if (pale) for (const c of craze(x, y, w, h, 44)) fill(c.and(body), '#cdc2ad');
}

const spot = (c: Clay) => { const b = c.box(); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, Math.max(b[2] - b[0], b[3] - b[1])]; };
// A mark at a given size. On dark glaze the red piece throws a little light on the clay behind it.
function icon(name: string, x: number, y: number, px: number, lit = 0.3, green = GREEN, red = RED) {
  const k = px / size, m = marks[name], put = (c: Clay) => c.scale(k).move(x, y);
  if (lit) { const [cx, cy, d] = spot(put(m.red)); light('glow', `M${cx} ${cy}l.5 0`, '#ff5a28', d * 2.9, lit * 1.3, 0.1); }
  fill(put(m.green), green, 12 * k * k); fill(put(m.red), red, 12 * k * k);
}
const say = (t: string, x: number, y: number, s: number, color: string, align: 'l' | 'c' | 'r' = 'l', track = 16) => {
  const w = wide(t, s, track);
  fill(latin(t, align === 'l' ? x : align === 'c' ? x - w / 2 : x - w, y, s, track), color);
};

const L = 36, G = 8, RX = 812, RW = W - L - RX;
strokes.push({ d: `M0 0H${W}V${H}H0Z`, color: '#0c0807', width: 0, pass: 1 });
// Lamps behind the wall. Only the joints let them through.
for (const [x, y, w, load] of [[1090, 380, 900, 0.9], [420, 560, 900, 0.5], [950, 760, 460, 0.9], [420, 150, 620, 0.55], [1240, 980, 420, 0.6], [180, 930, 420, 0.5]]) light('glow', `M${x} ${y}l1 0`, '#ff5a22', w, load, 0.05);

// Name plate
panel(L, 36, 768, 132, BONE, 40);
say('SAGGAR', L + 34, 64, 62, INK, 'l', 15);
say('THIRTY MARKS FOR A FLEET BUILT OF FIRED CLAY', L + 35, 139.5, 9.5, '#6d5d4d', 'l', 22);
['GREEN IS COPPER GLAZE FIRED WITH AIR.', 'RED IS THE SAME GLAZE STARVED OF IT.', 'EACH MARK HAS ONE RED PIECE:', 'THE PART THAT MOVES, BURNS', 'OR ANSWERS TO A HAND.'].forEach((t, i) => say(t, L + 452, 66 + i * 17, 9.5, i < 2 ? '#6d5d4d' : INK, 'l', 20));

// The same words in the fleet's script, lit
panel(RX, 36, RW, 132, TENMOKU, 40);
fill(word(5, 7, RX + 36, 65, 52, 0.31), RED);
light('glow', `M${RX + 60} 92H${RX + 480}`, '#ff4a1c', 150, 0.3, 0.05, slab(RX, 36, RW, 132, 40).d());
fill(word(23, 22, RX + 37, 136, 12, 0.72), '#8a6a56');

// Thirty marks
const TW = 121.33, TH = 142, names = Object.keys(icons), pale = new Set([4, 7, 12, 17, 21, 26]);
names.forEach((n, i) => {
  const x = L + (i % 6) * (TW + G), y = 176 + Math.floor(i / 6) * (TH + G), b = pale.has(i);
  panel(x, y, TW, TH, b ? BONE : TENMOKU, 22);
  icon(n, x + (TW - 78) / 2, y + 17, 78, b ? 0 : 0.26);
  say(n.toUpperCase(), x + TW / 2, y + 117, 8.6, b ? '#4b3c31' : '#a98f7c', 'c', 20);
});

// Approach dial
{
  const y = 176, h = 442, cx = RX + 218, cy = y + 221;
  panel(RX, y, RW, h, TENMOKU, 48);
  light('glow', `M${cx} ${cy}l1 0`, '#ff5a28', 420, 0.13, 0.05);
  const band = lipRing(cx, cy, 192, 22), lipBox = box(cx + 2, cy - 193, 192, 192);
  // The band is laid like brick, one course per ten degrees. Lit bricks are the bearing.
  const wedge = (a0: number, a1: number, r = 300) => poly([cx, cy], ...Array.from({ length: 9 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / 8 - 90) * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as [number, number]; }));
  for (let i = 0; i < 36; i++) {
    const lit = i >= 3 && i < 6, brick = band.and(wedge(i * 10 + 0.65, i * 10 + 9.35));
    fill(brick, lit ? RED : i % 9 === 0 ? GREEN : DIM);
  }
  light('glow', `M${cx + 168} ${cy - 168}l1 0`, '#ff5a28', 190, 0.42, 0.1);
  fill(wedge(28, 62, 300).and(lip(cx, cy, 163)).cut(oval(cx, cy, 60)), EMBER);
  for (const r of [134, 97]) fill(lipRing(cx, cy, r, 2.5), blend(DIM, TENMOKU, 0.2));
  // World
  const globe = oval(cx, cy, 54);
  fill(globe.cut(...[-28, -6, 21].map((dy, i) => coil(`M${cx - 70} ${cy + dy + 10}Q${cx} ${cy + dy - 14} ${cx + 70} ${cy + dy + 6}`, [4, 9, 4][i]))), GREEN);
  light('mist', `M${cx - 30} ${cy + 52}Q${cx + 34} ${cy + 46} ${cx + 52} ${cy - 10}`, '#120c0a', 62, 0.62, 0.05, globe.d());
  // Flown path, path to come
  fill(bend(cx, cy, 138, 9, 196, 300), RED);
  for (let a = 330; a < 392; a += 8) fill(slab(-4.5, -4.5, 9, 9, 4.5).move(cx + 133.5 * Math.cos(((a - 90) * Math.PI) / 180), cy + 133.5 * Math.sin(((a - 90) * Math.PI) / 180)), '#a0452c');
  icon('ship', cx - 133.5 * Math.sin((45 * Math.PI) / 180) - 23, cy - 133.5 * Math.cos((45 * Math.PI) / 180) - 23, 46, 0.35, BONE);
  icon('target', cx + 72, cy - 118, 48, 0.4, BONE);
  icon('drone', cx + 52, cy + 48, 36, 0.3);
  icon('cargo', cx - 80, cy + 54, 36, 0.3);
  // Readouts
  const col = RX + 436;
  ([['navigate', '041', 'BEARING'], ['signal', '88', 'CARRIER'], ['thrust', '12', 'BURN'], ['vision', '3.6', 'RANGE']] as const).forEach(([n, v, t], i) => {
    const yy = y + 32 + i * 100;
    if (i) fill(box(col, yy - 15, 88, 1.6), '#4a3126');
    icon(n, col, yy, 32, 0.3); say(v, col + 90, yy + 5, 21, BONE, 'r', 14);
    say(t, col, yy + 48, 8, '#a98f7c', 'l', 20); fill(word(i * 5 + 2, 5, col, yy + 63, 8, 0.6), '#6f4f3f');
  });
}

// Airlock
{
  const x = RX, y = 626, w = 268, h = 292;
  panel(x, y, w, h, BONE, 40);
  icon('airlock', x + 22, y + 26, 118, 0);
  say('LOCK', x + 158, y + 34, 13, INK); say('04', x + 157, y + 57, 44, INK, 'l', 13);
  fill(word(9, 4, x + 158, y + 118, 14, 0.5), '#8b7a66');
  // Pressure, eight courses
  for (let i = 0; i < 8; i++) fill(slab(x + 26 + i * 27.4, y + 164, 22.4, 14, 7), i < 6 ? GREEN : '#c9bda6');
  say('PRESSURE HOLDING', x + 26, y + 188, 8.6, '#4b3c31', 'l', 20);
  ['lock', 'override', 'alarm'].forEach((n, i) => {
    const kx = x + 24 + i * 75;
    fill(slab(kx - 1, y + 213, 72, 60, 17), '#a8997f');
    fill(slab(kx, y + 210, 70, 60, 16), INK); fill(slab(kx + 1.2, y + 211.4, 67.6, 56, 15), '#2b1d18');
    icon(n, kx + 14, y + 218, 42, 0.3);
  });
}

// Climate: three wells of glaze
{
  const x = RX + 276, y = 626, w = RW - 276, h = 292;
  panel(x, y, w, h, TENMOKU, 40);
  ([['air', 8, '21'], ['heat', 5, '19'], ['cell', 11, '92']] as const).forEach(([n, level, v], i) => {
    const wx = x + 37 + i * 72, ww = 58;
    say(v, wx + ww / 2, y + 26, 20, BONE, 'c', 14);
    for (let j = 0; j < 12; j++) {
      const yy = y + 210 - j * 13.2, top = j === level - 1;
      fill(slab(wx, yy, ww, 9.4, 9.4), top ? RED : j < level ? GREEN : '#38271f');
      if (top) light('glow', `M${wx + 8} ${yy + 5}H${wx + ww - 8}`, '#ff5a28', 54, 0.45, 0.1);
    }
    icon(n, wx + 9, y + 233, 40, 0.3);
  });
}

// Foot of the wall: sizes, construction, crew band
{
  const y = 926, h = 102;
  panel(L, y, 380, h, TENMOKU, 30);
  let x = L + 24;
  for (const px of [64, 48, 32, 24, 16]) { icon('scan', x, y + 77 - px, px, 0); say(String(px), x + px / 2, y + 85, 7.6, '#a98f7c', 'c', 20); x += px + 11; }
  for (const px of [32, 24, 16]) { icon('vitals', x + 8, y + 77 - px, px, 0); say(String(px), x + 8 + px / 2, y + 85, 7.6, '#a98f7c', 'c', 20); x += px + 11; }

  panel(L + 388, y, 380, h, BONE, 30);
  const gx = L + 412, gy = y + 11, k = 80 / 120;
  for (let i = 0; i <= 24; i += 2) { fill(box(gx + i * 5 * k, gy, 0.5, 80), '#a89a82'); fill(box(gx, gy + i * 5 * k, 80, 0.5), '#a89a82'); }
  icon('power', gx, gy, 80, 0);
  fill(coil(`M${gx - 4} ${gy + 84}L${gx + 84} ${gy - 4}`, 0.9), INK);
  // The four moves: cast, throw, pull, cut
  const tools: [string, Clay][] = [['CAST', slab(0, 0, 34, 34, 17)], ['THROW', lip(17, 17, 17)], ['PULL', slab(0, 11, 34, 12, 12)], ['CUT', slab(0, 0, 34, 34, 17).cut(coil('M-4 38L38 -4', 4))]];
  tools.forEach(([t, c], i) => { const tx = L + 520 + i * 60; fill(c.move(tx, y + 24), i === 3 ? RED : GREEN); say(t, tx + 17, y + 71, 7.6, INK, 'c', 20); });

  // Crew band: one heartbeat drawn from the mark's own pulse
  panel(RX, y, RW, h, TENMOKU, 30);
  const clip = slab(RX, y, RW, h, 30).d(), base = y + 55;
  icon('crew', RX + 24, y + 21, 58, 0.3);
  say('KILN WATCH', RX + 96, y + 23, 9.5, BONE, 'l', 20); fill(word(31, 6, RX + 96, y + 40, 12, 0.6), '#8a6a56'); say('72', RX + 96, y + 61, 18, BONE);
  const beat = (bx: number) => `H${bx}l7 -14l12 30l7 -16`, line = `M${RX + 226} ${base}` + [0, 1, 2].map((i) => beat(RX + 244 + i * 58)).join('') + `H${RX + 424}`;
  light('glow', line, '#ff5a28', 40, 0.35, 0.1, clip);
  fill(coil(line, 5), RED);
  icon('vitals', RX + 442, y + 23, 54, 0.35);
}

export const study = { title: 'Saggar', width: W, height: H, paper: '#0c0807', strokes };
