// The spot: a plaza stair on a bright day. Metres go in, pixels come out. x runs down the rail,
// y is up, z goes away from us. 0,0,0 is the ground under the skater's back axle.
import { blue, block, curve, dots, extrude, fill, ink, lerp, limb, line, map, oval, paper, red, rng, sky, solid, star, turn, wind, yellow, type P, type Shape } from './kit.ts';
import { loud, pen } from './lettering.ts';
import { skater } from './skater.ts';

export const contact: P = [1230, 712];
const YAW = 25 * Math.PI / 180, DIST = 7.5, F = 2250, EYE = 0.88, S = Math.sin(YAW), C = Math.cos(YAW);
export const cam = (x: number, y: number, z = 0): P => { const u = x * C + z * S, d = Math.max(0.6, DIST - x * S + z * C); return [contact[0] + (F * u) / d, contact[1] - (F * (y - EYE)) / d]; };
const face = (...p: number[][]): Shape => [wind(p.map(([x, y, z]) => cam(x, y, z)))];

const lit = '#fdeccb', shade = '#8fbbd6', deep = '#4f8dbd', far = '#bfe1ef';
const STEP = 0.36, RISE = 0.15, X0 = 0.92, N = 15, Z0 = -0.45, Z1 = 3.6, TOP = N * RISE;
const railY = (x: number) => 0.88 - (RISE / STEP) * x;

export function scene() {
  // Sky with two printed clouds and a sun that lights everything from the upper right.
  fill([block(0, 0, 1920, 1080)], sky, 1);
  fill(dots([block(0, 0, 1920, 760)], 15, (_, y) => 0.42 * (y / 760) ** 1.6), '#a5dcf3', 1);
  const cloud = (x: number, y: number, s: number, p: number[][]) => { const c = solid(curve(p.map(([a, b, q]) => [x + a * s, y + b * s, q ?? 0]))); fill(c, paper, 1); fill(dots(c, 10, (_, v) => (v - y + 40 * s) / (150 * s)), '#a9d8ec', 1); };
  cloud(930, 330, 1.15, [[-250, 40, 1], [-215, -10], [-150, -14], [-110, -66], [-30, -80], [20, -40], [80, -58], [130, -14], [200, -10], [240, 40, 1]]);
  cloud(1560, 300, 0.9, [[-200, 40, 1], [-170, 0], [-110, -8], [-70, -56], [10, -52], [50, -14], [120, -20], [170, 10], [200, 40, 1]]);

  // City
  const tower = (x: number, w: number, y: number, a: string, b: string, cols: number, rows: number, win: string) => {
    fill([block(x, y, w, 760 - y)], a, 1); fill([block(x, y, w * 0.24, 760 - y)], b, 1);
    const g: Shape = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) g.push(block(x + w * 0.31 + (c * w * 0.64) / cols, y + 22 + r * 40, (w * 0.42) / cols, 22)); fill(g, win, 1);
  };
  tower(560, 190, 330, far, '#93c8e2', 4, 10, '#93c8e2'); tower(745, 130, 420, '#d6ecf2', '#a4d1e6', 3, 8, '#a4d1e6');
  tower(1385, 150, 470, far, '#93c8e2', 3, 6, '#93c8e2'); tower(1530, 220, 400, '#d6ecf2', '#a4d1e6', 5, 8, '#a4d1e6'); tower(1745, 200, 500, far, '#93c8e2', 4, 5, '#93c8e2');
  // Trees
  const r = rng(8);
  const tree = (x: number, y: number, s: number) => {
    fill(limb([[x, 740, 16 * s], [x + 4, y + 40 * s, 11 * s]]), deep, 1);
    const p = Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * 6.283, q = s * (78 + r() * 26); return [x + q * Math.cos(a), y + q * 0.86 * Math.sin(a)]; });
    const c = solid(curve(p)); fill(c, deep, 1); fill(dots(c, 11, (u, v) => ((u - x) - (v - y)) / (190 * s) + 0.35), '#8ccbe0', 1);
  };
  tree(1108, 560, 0.95); tree(1450, 585, 0.8); tree(1880, 560, 1); tree(1690, 610, 0.62);

  // Ground
  fill(face([-14, 0, 26], [16, 0, 26], [6, 0, -2.6], [-14, 0, -2.6]), lit, 1);
  fill([block(0, contact[1] + 30, 1920, 400)], lit, 1);
  fill([block(0, 738, 1920, 7)], deep, 1);
  const joints: Shape = [];
  for (let x = 1.4; x < 13; x += 1.2) joints.push(...line([cam(x, 0, -2), cam(x, 0, 24)], 2.2));
  for (let z = -1.8; z < 24; z += 1.2) joints.push(...line([cam(0.9, 0, z), cam(z < 0 ? 4.5 : 12, 0, z)], z < 2 ? 2.4 : 1.6));
  fill(joints, '#dcc79f', 1);

  // A low ledge across the plaza. Two pigeons have not noticed yet.
  const L0 = 0.1, L1 = 2.9, LZ = 4.6, LH = 0.42;
  fill(face([L0, 0, LZ], [L1, 0, LZ], [L1 - 0.35, 0, LZ - 0.4], [L0, 0, LZ - 0.4]), shade, 1);
  fill(face([L0, 0, LZ], [L1, 0, LZ], [L1, LH, LZ], [L0, LH, LZ]), shade, 1);
  fill(face([L0, 0, LZ], [L0, 0, LZ + 0.7], [L0, LH, LZ + 0.7], [L0, LH, LZ]), deep, 1);
  fill(face([L0, LH, LZ], [L1, LH, LZ], [L1, LH + 0.05, LZ], [L0, LH + 0.05, LZ]), red, 1);

  // Stair: back wall, risers, treads, then the flat side facing us.
  fill(face([-14, 0, Z1], [X0 - N * STEP, 0, Z1], [X0 - N * STEP, TOP + 1.0, Z1], [-14, TOP + 1.0, Z1]), far, 1);
  for (let i = N; i >= 1; i--) {
    const x = X0 - (i - 1) * STEP, y = i * RISE;
    fill(face([x, y - RISE, Z0], [x, y - RISE, Z1], [x, y, Z1], [x, y, Z0]), i % 2 ? shade : '#9cc4dc', 1);
    if (y < EYE) fill(face([x, y, Z0], [x, y, Z1], [x - (i === N ? 8 : STEP), y, Z1], [x - (i === N ? 8 : STEP), y, Z0]), lit, 1);
  }
  // Her shadow falls back up the steps.
fill(face([0.2, 0.451, -0.1], [0.2, 0.451, 0.3], [-0.16, 0.451, 0.8], [-0.16, 0.451, 0.2]), shade, 1); fill(face([0.56, 0.301, -0.02], [0.56, 0.301, 0.06], [0.2, 0.301, 0.4], [0.2, 0.301, 0.28]), shade, 1);
  const side: number[][] = [[-14, -0.6, Z0], [-14, TOP, Z0]];
  for (let i = N; i >= 1; i--) { side.push([X0 - (i === N ? N : i) * STEP, i * RISE, Z0], [X0 - (i - 1) * STEP, i * RISE, Z0], [X0 - (i - 1) * STEP, (i - 1) * RISE, Z0]); }
  side.push([X0, -0.6, Z0]);
  // Ground shadow of the stair, then the stair side itself.
  const wall = face(...side.map(([x, y, z]) => [x, Math.max(0, y), z]));
  fill(wall, deep, 1);
  fill(dots(wall, 13, (x, y) => 0.5 - (x - 300) / 1500), blue, 1);
  const edge: Shape = [];
  for (let i = N; i >= 1; i--) { const x = X0 - (i - 1) * STEP; edge.push(...face([x - STEP, i * RISE, Z0], [x + 0.015, i * RISE, Z0], [x + 0.015, i * RISE - 0.035, Z0], [x - STEP, i * RISE - 0.035, Z0]), ...face([x - 0.02, i * RISE, Z0], [x + 0.015, i * RISE, Z0], [x + 0.015, (i - 1) * RISE, Z0], [x - 0.02, (i - 1) * RISE, Z0])); }
  fill(edge, lit, 1);
  fill(face([X0 - 0.5, 0, Z0], [X0 + 0.02, 0, Z0], [X0 - 0.55, 0, Z0 - 0.6], [-14, 0, Z0 - 0.6], [-14, 0, Z0]), blue, 1);

  // Rail
  const post = (x: number, y0: number) => { fill(line([cam(x, y0), cam(x, railY(x) - 0.02)], 12), ink, 2); fill(line([cam(x, y0), cam(x, railY(x) - 0.02)], 5), '#e8743a', 2); fill(solid(oval(...cam(x, y0), 15, 4.5)), ink, 2); };
  for (const i of [2, 6, 10, 14]) post(X0 - (i - 0.5) * STEP, i * RISE);
  const A = cam(-4.7, railY(-4.7)), B = cam(1.02, railY(1.02)), E2 = cam(1.2, railY(1.12)), G2 = cam(1.24, 0.03);
  const rail = (d: number, w0: number, w1: number): Shape => { const n = (p: P, q: number): P => [p[0], p[1] + q]; return [wind([n(A, d - w0), n(B, d - w1), n(B, d + w1), n(A, d + w0)])]; };
  fill([...rail(0, 7, 11), ...line([B, E2, G2], 21)], ink, 2); fill([...rail(0, 4.4, 7.5), ...line([B, E2, G2], 14)], red, 2); fill([...rail(-3.4, 1.2, 2.2)], paper, 2);
  fill(solid(oval(G2[0], G2[1] + 9, 24, 7)), ink, 2);

  // Landing: chalk marks past the end of the rail.
  const chalk = (x: number, w: number): Shape => face([x, 0, -0.5], [x + 0.22, 0, 0.25], [x - 0.2, 0, 1.1], [x + w - 0.2, 0, 1.1], [x + 0.22 + w, 0, 0.25], [x + w, 0, -0.5]);
  fill([...chalk(1.36, 0.1), ...chalk(1.54, 0.1), ...chalk(1.72, 0.1)], red, 2);

  // Pigeons: three away, two to go.
  const perch = (x: number, s: number, d: number) => sitting(...cam(x, LH + 0.05, LZ + 0.1), s, d); perch(0.75, 0.86, 1); perch(1.3, 0.82, -1);
  flying(1500, 520, 0.86, -14, 0); flying(1610, 350, 1.06, -26, 1); flying(1622, 588, 0.74, 2, 0);

  // The noise she makes, riding the rail and getting louder.
  const roar = pen(loud, 'SKRRRRT').o, end = cam(-0.33, 0)[0], from = end - 400, all: Shape = [];
  let gx = from; for (const g of roar) { const k = lerp(34, 104, (gx - from) / 400) / 700, slope = (B[1] - A[1]) / (B[0] - A[0]); all.push(...g.s.map((c) => c.map(([u, v]): P => { const px = gx + u * k; return [px + v * k * 0.12, A[1] + (px - A[0]) * slope - 20 - v * k]; }))); gx += (g.w + 34) * k; }
  fill(extrude(all, -9, 3), blue, 2); fill(all, paper, 2);

  // Sparks off the back axle, blown up the rail.
  const [kx, ky] = contact, q = rng(5), hot: Shape = [], big: Shape = [];
  for (let i = 0; i < 30; i++) { const a = (168 + q() * 62) * Math.PI / 180, l = 34 + q() ** 1.7 * 170, s = 18 + q() * 26, w = 3 + q() * 7, c: P = [kx - 12 + s * Math.cos(a), ky + 4 - s * Math.sin(a) * 0.8]; const e: P = [c[0] + l * Math.cos(a), c[1] - l * Math.sin(a) + l * l * 0.0016]; const nx = -Math.sin(a) * w / 2, ny = -Math.cos(a) * w / 2; (i % 3 ? hot : big).push(wind([[c[0] + nx, c[1] + ny], e, [c[0] - nx, c[1] - ny]])); }
  fill(solid(star(kx - 14, ky + 2, 26, 62, 11, 0.2, 0.5, 4)), yellow, 3); fill(big, paper, 3); fill(hot, yellow, 3);
  skater(kx, ky, 0.83);
}

const bird = '#3f5f80', birdDark = '#22364e', birdLight = '#a9c0d2';
function flying(x: number, y: number, s: number, a: number, up: number) {
  const g = (q: Shape) => map(map(q, ([u, v]) => [x + u * s, y + v * s] as P), turn(a, x, y));
  const f = (p: number[][], c: string) => fill(g(solid(curve(p))), c, 2);
  if (up) f([[4, -8], [18, -40], [44, -78], [70, -96, 1], [62, -70], [58, -44], [40, -10]], birdDark); else f([[0, -4], [10, -40], [6, -82], [26, -100, 1], [38, -66], [42, -30], [34, -4]], birdDark);
  f([[-34, 6], [-60, 2], [-86, 10, 1], [-80, 18], [-88, 28, 1], [-56, 24], [-30, 22]], birdDark);
  f([[-40, 8], [-10, -10], [28, -14], [52, -24], [66, -20], [70, -8], [56, 6], [30, 20], [-10, 26], [-36, 20]], bird);
  f([[44, -20], [56, -26], [68, -20], [70, -9], [58, 2], [46, 2]], '#1f8f86'); f([[68, -14, 1], [82, -8, 1], [68, -6, 1]], yellow);
  fill(g(solid(oval(60, -14, 4))), paper, 2); fill(g(solid(oval(61, -14, 2))), ink, 2);
  if (up) f([[-14, -4], [-18, -44], [-6, -88], [14, -118, 1], [18, -92], [30, -84], [28, -60], [36, -46], [26, -4]], birdLight); else f([[-14, 2], [-44, -26], [-62, -62], [-66, -92, 1], [-46, -80], [-34, -86], [-22, -64], [-8, -60], [22, 0]], birdLight);
  if (up) f([[14, -118, 1], [18, -92], [30, -84], [20, -76], [4, -92]], birdDark); else f([[-66, -92, 1], [-46, -80], [-34, -86], [-34, -68], [-56, -70]], birdDark);
}
function sitting(x: number, y: number, s: number, d: number) {
  const g = (q: Shape) => map(q, ([u, v]) => [x + u * s * d, y + v * s] as P), f = (p: number[][], c: string) => fill(g(solid(curve(p))), c, 2);
  fill(g([...line([[-4, -10], [-6, 0]], 4), ...line([[10, -10], [10, 0]], 4)]), red, 2);
  f([[-58, -12, 1], [-30, -32], [0, -46], [20, -66], [34, -76], [46, -70], [47, -58], [40, -40], [36, -20], [16, -7], [-14, -8], [-34, -14]], bird);
  f([[22, -66], [34, -77], [46, -71], [47, -58], [38, -48], [24, -50]], '#1f8f86'); f([[46, -66, 1], [58, -61, 1], [46, -58, 1]], yellow);
  f([[-54, -13, 1], [-24, -34], [8, -40], [18, -28], [0, -16], [-26, -14]], birdLight); f([[-54, -13, 1], [-34, -26], [-22, -22], [-26, -14]], birdDark);
  fill(g(solid(oval(38, -66, 4.4))), paper, 2); fill(g(solid(oval(38.6, -66, 2.2))), ink, 2);
}
