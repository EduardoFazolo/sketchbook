// The interface. One idea runs it: nothing you have not banked is safe, so it is stacked on a plank.
// Every trick is a sticker on one long deck. The deck rolls on a wheel with your balance and carries the
// multiplier and the unbanked points. If either end touches the floor, the deck snaps and they are gone.
import { blue, block, box, curve, cut, dots, extrude, fill, grow, ink, line, map, move, oval, paper, red, rng, sky, solid, star, turn, wear, wedge, wind, yellow, type P, type Shape } from './kit.ts';
import { clear, loud, pen, width, word } from './lettering.ts';

/* ---------- Game state. Everything drawn below is worked out from this. ---------- */
type Trick = { name: string[]; pts: number };
export const state = {
  banked: 214350,
  nana: 290000,
  tricks: [
    { name: ['KICK', 'FLIP'], pts: 500 }, { name: ['MANUAL'], pts: 800 }, { name: ['SHOVE', 'IT'], pts: 600 }, { name: ['50-50'], pts: 1000 },
    { name: ['HEEL', 'FLIP'], pts: 700 }, { name: ['NOSE', 'MANUAL'], pts: 1200 }, { name: ['TRE', 'FLIP'], pts: 2000 }, { name: ['5-0', 'GRIND'], pts: 3250 },
  ] as Trick[],
  lean: 7, seconds: 19, round: 120, special: 0.8, pigeons: 3, flock: 5,
};
const base = state.tricks.reduce((a, t) => a + t.pts, 0), times = state.tricks.length, combo = base * times;
const num = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

const orange = '#f59412', night = '#0e2f57';
const O: P = [560, 850], HALF = 500, THICK = 60, FLOOR = 1022, lean = turn(-state.lean, ...O);
const SNAP = Math.asin((FLOOR - O[1] - THICK - 12) / HALF) * 180 / Math.PI;
const cutout = (s: Shape, face: string, edge = paper, r = 6) => { fill(grow(move(s, 5, 7), r), ink); fill(grow(s, r), edge); fill(s, face); };

// Letters with their holes filled in, for borders and block shadows.
const shell = (s: Shape) => s.filter((c) => wind(c, -1)[0] === c[0]);

export function hud() { score(); clock(); goal(); can(); plank(); }

function plank() {
  const L = (s: Shape) => map(s, lean), [cx, cy] = O, x0 = cx - HALF, x1 = cx + HALF, top = cy - THICK, low = cy + THICK;
  // Floor, with the strip where the deck breaks.
  fill([block(x0, FLOOR, 940, 9, 4)], ink);
  const tape = [block(x0, FLOOR - 1, 236, 22)]; fill(grow(tape, 4), ink); fill(tape, yellow);
  fill(Array.from({ length: 8 }, (_, i): P[] => [[x0 + 6 + i * 30, FLOOR - 1], [x0 + 21 + i * 30, FLOOR - 1], [x0 + 6 + i * 30, FLOOR + 21], [x0 - 9 + i * 30 + (i ? 0 : 9), FLOOR + 21]]).map((c) => wind(c)), ink);

  // Balance gauge. The nose of the deck is the needle.
  const arc = (a: number, b: number, c: string) => fill(solid(wedge(cx, cy, HALF + 32, HALF + 60, a, b)), c);
  fill(grow(solid(wedge(cx, cy, HALF + 32, HALF + 60, -SNAP, SNAP)), 6), ink);
  arc(-SNAP, SNAP, red); arc(-SNAP * 0.76, SNAP * 0.76, yellow); arc(-SNAP * 0.36, SNAP * 0.36, '#22b866');
  fill([-0.76, -0.36, 0.36, 0.76].flatMap((k) => solid(wedge(cx, cy, HALF + 32, HALF + 60, k * SNAP - 0.18, k * SNAP + 0.18))), ink);

  // Wheel
  const wy = (low + 12 + FLOOR) / 2, wr = (FLOOR - low - 12) / 2 + 1;
  fill(solid(oval(cx, wy, wr)), ink); fill(solid(oval(cx, wy, wr - 6)), paper); fill(solid(oval(cx, wy, wr * 0.52)), red); fill(solid(oval(cx, wy, wr * 0.2)), ink);

  // Deck, seen from below: ply edge, black face, bolts.
  const deck = (d: number): P[] => cut([[x0 + d, top + d, 58], [x1 - d, top + d, 58], [x1 - d, low - d, 58], [x0 + d, low - d, 58]], 20);
  fill(L(extrude([deck(0)], 0, 17)), ink); fill(L(extrude([deck(4)], 0, 15)), '#e9a75a'); fill(L(extrude([deck(4)], 0, 9)), paper); fill(L([deck(0)]), ink); fill(L([deck(5)]), '#2b2620');
  fill(L(wear([deck(12)], 260, 2.6, 3)), '#4a4238');
  // Needle
  const n = L([cut([[x1 - 6, cy - 34], [x1 + 58, cy, 5], [x1 - 6, cy + 34]])]); fill(grow(n, 5), ink); fill(n, paper);

  // Trick stickers. Older ones overlap; the live one is being slapped on.
  const looks = [[yellow, ink], [paper, red], [red, paper], [sky, ink], [paper, ink], [yellow, ink], [red, paper]];
  const r = rng(21), slot = 107;
  state.tricks.slice(0, -1).forEach((t, i) => {
    const x = x0 + 64 + i * slot, a = (r() - 0.5) * 11, y = cy - 2 + (r() - 0.5) * 8, [bg, fg] = looks[i], T = (s: Shape) => L(map(s, turn(a, x, y)));
    const W = 100, H = 98, shape = i % 3 === 0 ? [cut([[x - W / 2, y - H / 2, 14], [x + W / 2, y - H / 2, 14], [x + W / 2, y + H / 2, 14], [x - W / 2, y + H / 2, 14]])] : i % 3 === 1 ? [cut([[x - W / 2 - 2, y - H / 2 + 8, 8], [x + W / 2 - 4, y - H / 2, 8], [x + W / 2 + 2, y + H / 2 - 8, 8], [x - W / 2 + 4, y + H / 2, 8]])] : [cut([[x - W / 2, y - H / 2, 40], [x + W / 2, y - H / 2, 10], [x + W / 2, y + H / 2, 40], [x - W / 2, y + H / 2, 10]])];
    fill(T(grow(shape, 4)), '#fff'); fill(T(shape), bg);
    const cap = Math.min(27, 27 * 79 / Math.max(...t.name.map((s) => width(s, 27)))), two = t.name.length > 1;
    t.name.forEach((s, k) => fill(T(word(s, x, y + (two ? -12 + k * (cap + 5) : 4), cap, clear, 'c')), fg));
    fill(T(word(num(t.pts), x, y + 40, 17, clear, 'c')), fg);
  });

  // Cargo: multiplier and unbanked points standing on the deck, each figure rocking on its own.
  const stand = (t: string, x: number, y: number, cap: number, lift: (i: number) => [number, number]) => {
    const k = cap / 700, p = pen(loud, t); return p.o.flatMap((g, i) => { const [a, up] = lift(i), gx = x + g.x * k; return map(map(g.s, ([u, v]) => [gx + u * k, y - v * k - up] as P), turn(a, gx + (g.w * k) / 2, y)); });
  };
  const loudly = (s: Shape, face: string, dx: number, dy: number, rim: number) => { const back = extrude(shell(s), dx, dy); fill(grow(back, rim), paper); fill(grow(back, rim - 6), ink); fill(s, face); };
  const eight = L([...stand('x', x0 + 40, top - 34, 200, () => [-7, 0]), ...stand(String(times), x0 + 176, top - 12, 316, () => [2, 0])]);
  loudly(eight, yellow, 16, 14, 11);
  const [, ey, , eb] = box(eight);
  fill(dots(eight, 13, (_, y) => 1.25 * ((y - ey) / (eb - ey)) - 0.42), orange); fill(wear(eight, 320, 3.2, 9), '#fff0b8');
  const jig: [number, number][] = [[-2, 0], [2, 0], [4, 24], [-2, 0], [2, 3], [6, 9]];
  const total = L(stand(num(combo), x0 + 428, top - 10, 126, (i) => jig[i % 6]));
  loudly(total, '#fffdf6', 11, 10, 10);
  fill(wear(total, 300, 2.4, 12), '#cdd9de');
  // What the number is, and how it adds up.
  const tag = (t: string, x: number, y: number, cap: number, bg: string, fg: string, a: number, align: 'l' | 'c' = 'l') => { const w = width(t, cap), px = align === 'c' ? x - w / 2 : x, T = (s: Shape) => L(map(s, turn(a, px + w / 2, y))), s = [cut([[px - 16, y - cap - 13, 4], [px + w + 20, y - cap - 13, 4], [px + w + 14, y + 13, 4], [px - 20, y + 13, 4]])]; fill(T(grow(move(s, 5, 6), 2)), ink); fill(T(s), bg); fill(T(word(t, px, y, cap)), fg); };
  tag(num(base), x0 + 58, top - 226, 36, paper, ink, -3);
  tag('LAND IT FOR', x0 + 446, top - 168, 32, red, paper, 1);

  // The live trick.
  const lx = x1 - 122, ly = cy + 5, T = (s: Shape) => L(map(s, turn(-5, lx, ly)));
  const burst = [star(lx, ly, 92, 112, 15, 0.1, 0.1, 6).map(([x, y]): P => [lx + (x - lx) * 0.98, ly + (y - ly) * 0.78])];
  fill(T(grow(move(burst, 7, 10), 5)), ink); fill(T(grow(burst, 6)), '#fff'); fill(T(burst), yellow);
  fill(T(word('5-0', lx, ly - 14, 48, loud, 'c')), ink); fill(T(word('GRIND', lx, ly + 20, 27, clear, 'c')), ink);
  const live = [block(lx - 64, ly + 29, 128, 34, 5)]; fill(T(live), red); fill(T(word('+' + num(state.tricks.at(-1)!.pts), lx, ly + 57, 22, clear, 'c')), paper);

  const small = (t: string, x: number, y: number, cap: number, c: string, rim: string, a: number) => { const q = map(word(t, x, y, cap, clear, 'c'), turn(a, x, y)); fill(grow(q, 5), rim); fill(q, c); };
  small('BALANCE', cx + HALF + 28, FLOOR - 10, 20, paper, ink, 0); fill(word('SNAP ZONE', x0 + 254, FLOOR - 13, 21), ink);
  // Coaching, in the gap the lean opens up.
  const mx = cx + 232, my = 994, cap = 28, W = width('LEAN FORWARD', cap), arrow = [cut([[mx - W / 2 - 22, my - cap - 14, 4], [mx + W / 2 + 14, my - cap - 14, 4], [mx + W / 2 + 46, my - cap / 2, 4], [mx + W / 2 + 14, my + 14, 4], [mx - W / 2 - 22, my + 14, 4]])];
  fill(grow(arrow, 5), ink); fill(arrow, paper); fill(word('LEAN FORWARD', mx, my, cap, clear, 'c'), ink);
}

// Keep the part of a stripe on one side of an upright line.
const slice = (c: P[], x: number, side: number): P[] => c.flatMap((q, i) => { const n = c[(i + 1) % c.length], a = (q[0] - x) * side >= 0, b = (n[0] - x) * side >= 0, t = (x - q[0]) / (n[0] - q[0]); return [...(a ? [q] : []), ...(a !== b ? [[x, q[1] + (n[1] - q[1]) * t] as P] : [])]; });

function score() {
  const T = (s: Shape) => map(s, turn(-3, 320, 150));
  const slab = [cut([[60, 84, 6], [574, 74, 6], [560, 208, 6], [66, 214, 6]])];
  fill(T(move(slab, 9, 9)), red); fill(T(slab), ink);
  const n = T(word(num(state.banked), 90, 190, 96, loud)); fill(n, paper); fill(wear(n, 200, 2, 4), '#6b645a');
  const tab = [cut([[60, 46, 4], [196, 46, 4], [190, 86, 4], [66, 86, 4]])]; fill(T(tab), yellow); fill(T(word('SCORE', 126, 78, 24, clear, 'c')), ink);
  // Race to the record. Solid is banked, stripes are still on the plank.
  const x = 68, y = 230, w = 470, h = 36, a = x + (w * state.banked) / state.nana, b = x + (w * (state.banked + combo)) / state.nana;
  const bar = [block(x, y, w, h)], tip = [cut([[a, y], [b - 2, y], [b + 22, y + h / 2, 3], [b - 2, y + h], [a, y + h]])];
  fill(T(grow([...bar, ...tip], 7)), ink); fill(T(bar), '#5b544a'); fill(T([block(x, y, a - x, h)]), yellow); fill(T(tip), paper);
  const hatch: Shape = []; for (let i = a - h; i < b; i += 18) hatch.push(slice(slice([[i, y + h], [i + 9, y + h], [i + 9 + h, y], [i + h, y]], a, 1), b - 2, -1)); fill(T(hatch.filter((c) => c.length > 2).map((c) => wind(c))), red);
  fill(T([block(x + w - 2, y - 9, 6, h + 18)]), ink);
  const label = [cut([[62, 282, 4], [500, 282, 4], [494, 324, 4], [68, 324, 4]])]; fill(T(label), paper);
  fill(T(word('BEAT NANA', 82, 316, 26)), ink); fill(T(word(num(state.nana), 480, 316, 26, clear, 'r')), red);
  nana(654, 236, 1);
}

// She holds the record. She is starting to worry.
function nana(x: number, y: number, k: number) {
  const g = (s: Shape) => map(map(s, ([u, v]) => [x + u * k, y + v * k] as P), turn(7, x, y)), f = (s: Shape, c: string) => fill(g(s), c), s = (p: number[][]) => solid(curve(p));
  const ring = solid(oval(0, 0, 66)); f(grow(move(ring, 4, 6), 7), ink); f(grow(ring, 6), '#fff'); f(ring, sky);
  f(dots(ring, 9, (_, v) => v / 90), '#a5dcf3');
  f(solid(wedge(0, 0, 0, 66, 36, 144)), red);
  f(solid(oval(-36, -22, 17), oval(-24, -42, 17), oval(-2, -50, 17), oval(21, -43, 17), oval(35, -24, 17), oval(39, -4, 13), oval(-39, -2, 13)), paper);
  f(line([[-42, -24], [-31, -20]], 2.4), '#a9b7bf'); f(line([[-28, -48], [-20, -38]], 2.4), '#a9b7bf'); f(line([[-3, -58], [-1, -46]], 2.4), '#a9b7bf'); f(line([[25, -50], [18, -40]], 2.4), '#a9b7bf'); f(line([[41, -30], [32, -22]], 2.4), '#a9b7bf');
  f(s([[-34, -12], [-26, -32], [0, -38], [26, -32], [34, -12], [31, 16], [18, 36], [0, 42], [-18, 36], [-31, 16]]), '#f2b98a');
  const lens = [cut([[-37, -18, 7], [-3, -18, 7], [-7, 6, 12], [-33, 6, 12]]), cut([[3, -18, 7], [37, -18, 7], [33, 6, 12], [7, 6, 12]])]; f([...lens, block(-6, -16, 12, 6)].map((c) => wind(c)), ink);
  f(line([[-30, -12], [-22, 0]], 3.4), sky); f(line([[10, -12], [18, 0]], 3.4), sky);
  f(s([[-4, 4], [4, 4], [7, 14], [0, 18], [-7, 14]]), '#dc935f');
  f(s([[-12, 27, 1], [-4, 23], [6, 26], [14, 23, 1], [10, 31], [-2, 30], [-9, 33]]), ink);
  f(grow(s([[47, -58, 1], [58, -38], [50, -26], [39, -37]]), 3), ink); f(s([[47, -58, 1], [58, -38], [50, -26], [39, -37]]), '#fff'); f(line([[48, -34], [53, -38]], 3), sky);
}

function clock() {
  const x = 1758, y = 160, R = 106, f = state.seconds / state.round, a = -90 + 360 * f;
  fill(solid(oval(x + 6, y + 9, R + 7)), ink); fill(solid(oval(x, y, R + 7)), '#fff'); fill(solid(oval(x, y, R)), ink);
  fill(solid(wedge(x, y, 80, R - 7, a, 270)), '#5b544a'); fill(solid(wedge(x, y, 80, R - 7, -90, a)), red);
  fill(solid(oval(x, y, 74)), yellow); fill(dots(solid(oval(x, y, 74)), 10, (_, v) => (v - y + 10) / 120), orange);
  const n = map(word(String(state.seconds), x - 2, y + 44, 104, loud, 'c'), turn(-6, x, y)); fill(grow(extrude(shell(n), 7, 7), 8), paper); fill(extrude(shell(n), 7, 7), red); fill(n, ink);
  const t = 'SECONDS', w = width(t, 24), T = (s: Shape) => map(s, turn(-4, x, y + 96)), b = [cut([[x - w / 2 - 14, y + 74, 4], [x + w / 2 + 18, y + 74, 4], [x + w / 2 + 12, y + 116, 4], [x - w / 2 - 18, y + 116, 4]])];
  fill(T(b), ink); fill(T(word(t, x, y + 107, 24, clear, 'c')), paper);
}

function goal() {
  const x = 1330, y = 64, w = 290, h = 128, T = (s: Shape) => map(s, turn(2, x + w / 2, y + h / 2)), card = [cut([[x, y + 6, 6], [x + w, y, 6], [x + w - 6, y + h, 6], [x + 5, y + h - 4, 6]])];
  fill(T(move(card, 8, 9)), blue); fill(T(card), paper);
  fill(T(word('SPOOK PIGEONS', x + 20, y + 42, 25)), ink);
  for (let i = 0; i < state.flock; i++) {
    const done = i < state.pigeons, bx = x + 38 + i * 32, by = y + 88, k = 0.55;
    const sits = [[-24, 8, 1], [-8, -6], [0, -26], [11, -34], [21, -28], [30, -24, 1], [21, -20], [19, -4], [8, 12], [-8, 14]];
    const flies = [[-30, 8, 1], [-12, 4], [-16, -16], [-8, -42, 1], [6, -22], [12, -40, 1], [18, -16], [30, -10, 1], [16, 2], [2, 14], [-14, 14]];
    fill(T(map(solid(curve(done ? flies : sits)), ([u, v]) => [bx + u * k, by + 8 + v * k * (done ? 1.1 : 1)] as P)), done ? red : '#c9bfa8');
  }
  fill(T(word(state.pigeons + '/' + state.flock, x + w - 18, y + 106, 42, loud, 'r')), ink);
}

// Special builds like a shaken can. Full means it blows.
function can() {
  const x = 1782, y = 490, w = 124, h = 236, T = (s: Shape) => map(s, turn(8, x, y)), l = x - w / 2, r = x + w / 2, t = y - h / 2, b = y + h / 2;
  const body = [cut([[l + 14, t, 8], [r - 14, t, 8], [r, t + 24, 16], [r, b - 20, 14], [r - 13, b, 8], [l + 13, b, 8], [l, b - 20, 14], [l, t + 24, 16]])];
  fill(T(grow(move(body, 7, 9), 8)), ink); fill(T(grow(body, 7)), '#fff'); fill(T(body), ink);
  const y0 = b - 8 - (h - 34) * state.special, wave: number[][] = []; for (let i = 0; i <= 6; i++) wave.push([l + 7 + (i * (w - 14)) / 6, y0 + (i % 2 ? -5 : 5)]);
  const soda = [wind([...curve(wave, false), [r - 7, b - 22], [r - 16, b - 7], [l + 16, b - 7], [l + 7, b - 22]])]; fill(T(soda), red);
  fill(T(dots(soda, 12, (_, v) => 0.75 - (v - y0) / 170)), orange);
  const q = rng(3); fill(T(Array.from({ length: 13 }, () => oval(l + 18 + q() * (w - 36), y0 + 14 + q() * 60, 2.5 + q() * 5.5))), paper);
  fill(T([block(l + 18, t + 5, w - 36, 7, 3)]), '#c4ccd0');
  const s = map(word('SPECIAL', x, y + 16, 38, clear, 'c'), turn(-90, x, y)); fill(T(grow(move(s, 0, 8), 7)), ink); fill(T(move(s, 0, 8)), paper);
  for (const [dx, dy, d] of [[-34, -26, 9], [4, -44, 12], [36, -24, 8], [-10, -72, 6], [30, -58, 5]]) { fill(T(solid(oval(x + dx, t + dy, d + 4))), ink); fill(T(solid(oval(x + dx, t + dy, d))), yellow); }
  const c = Math.round(state.special * 100) + '%', cw = width(c, 38), p = [cut([[x - cw / 2 - 18, b - 4, 4], [x + cw / 2 + 20, b - 4, 4], [x + cw / 2 + 14, b + 54, 4], [x - cw / 2 - 22, b + 54, 4]])], U = (s: Shape) => map(s, turn(-4, x, b + 20));
  fill(U(move(p, 6, 7)), ink); fill(U(p), yellow); fill(U(word(c, x, b + 44, 38, clear, 'c')), ink);
}
