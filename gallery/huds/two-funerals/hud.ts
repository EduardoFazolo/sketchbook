// Two funerals are under way. His is being walked across the top of the screen; yours is being dug in the corner.
// Every piece is cut out with a bone edge, so it holds on pale sky and on black ground alike.
import { type P, sin, cos, abs, max, min, PI, mix, ease, lerp, rnd, noise, fill, line, curve, even, Mask, feather, rough, put, path } from './pen.ts';
import { INK, BONE, RED, MID, FAR } from './ink.ts';
import { Tone, form } from './tone.ts';
import { write, measure } from './hand.ts';

// ---- the state of the fight
export const STATE = {
  boss: { name: 'HALDRIC THE UNBURIED', health: 0.5, gates: [2 / 3, 1 / 3] },
  life: { now: 312, full: 560, before: 372 }, breath: 0.6, toll: { rung: 7, of: 9 },
  status: { name: 'BLEEDING', seconds: 8 },
  kit: [{ id: 'salt', n: 3 }, { id: 'flask', n: 2 }, { id: 'candle', n: 5 }, { id: 'nails', n: 12, name: 'COFFIN NAILS', held: true }],
  prompt: { key: 'E', text: 'CLIMB THE BLADE' },
};

const ring = (p: P[], r: number, color: string) => { // paint outward from a cut edge
  const q = even([...p, p[0]], max(0.7, min(3, r * 0.5))); let d = '';
  for (let i = 0; i < q.length; i++) { const c = q[i], k = r * (0.8 + 0.4 * noise((c[0] + c[1]) * 0.05, p[0][0], 2)); d += path(Array.from({ length: 8 }, (_, j): P => [c[0] + cos(j * PI / 4) * k, c[1] + sin(j * PI / 4) * k])); }
  put(d, color);
};
const cutout = (shapes: P[][], r: number, body = INK, edge = BONE) => { for (const s of shapes) { ring(s, r, edge); fill(s, edge); } for (const s of shapes) fill(s, body); };

// ---- his funeral
const walker = (x: number, y: number, h: number, o: { bow?: number; step?: number; wide?: number; seed?: number } = {}) => {
  const { bow = 0.16, step = 1, wide = 1, seed = 1 } = o, f = (u: number, v: number): P => [x + (u * wide - v * v * bow * 0.9) * h, y - v * h];
  const robe = curve([f(-0.2 * step, 0), f(-0.12, 0.05), f(-0.15, 0.4), f(-0.14, 0.62), f(-0.12, 0.76), f(-0.13, 0.86), f(-0.05, 0.98), f(0.07, 0.97), f(0.13, 0.84), f(0.19, 0.7), f(0.2, 0.4), f(0.24, 0.12), f(0.3, 0), f(0.3, 0), f(0.1, 0.03), f(-0.2 * step, 0)], true, 5);
  const cut = () => { // light on the hood and down the front fold
    line([f(-0.075, 0.9), f(-0.07, 0.8), f(-0.035, 0.76)], h * 0.034, BONE, { a: 0.2, b: 0.4, seed });
    line([f(-0.05, 0.64), f(-0.065, 0.36), f(-0.05, 0.1)], h * 0.03, BONE, { a: 0.4, b: 0.5, seed: seed + 1 });
    line([f(0.07, 0.6), f(0.09, 0.34), f(0.15, 0.06)], h * 0.026, BONE, { a: 0.5, b: 0.4, seed: seed + 2 });
    line([f(0.01, 0.4), f(0.02, 0.2), f(0.05, 0.05)], h * 0.018, BONE, { a: 0.5, b: 0.5, seed: seed + 3 });
    const m = new Mask(robe);
    feather([f(-0.13, 0.72), f(-0.15, 0.42), f(-0.13, 0.1)], h * 0.1, BONE, { side: -1, gap: 2.6, w: 1.1, slant: -0.5, seed, m }); feather([f(-0.12, 0.92), f(-0.1, 0.8)], h * 0.07, BONE, { side: -1, gap: 2.2, w: 1, slant: -0.3, seed, m, prof: () => 1 });
    feather([f(0.09, 0.5), f(0.12, 0.3), f(0.17, 0.08)], h * 0.07, BONE, { side: -1, gap: 3, w: 1, slant: -0.6, seed: seed + 4, m });
  };
  return { robe, cut, f };
};
const bar = (a: P, b: P, w: number): P[] => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: P = [(b[1] - a[1]) / l * w / 2, -(b[0] - a[0]) / l * w / 2]; return [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]]; };

export const procession = () => {
  const { boss } = STATE, Y = 160, X0 = 498, X1 = 1490, at = (h: number) => mix(X0, X1, h), here = at(boss.health), H = 62;
  // walked already: only a scratched line and footprints remain of it
  const walked: P[] = []; for (let x = here - 20; x <= X1; x += 14) walked.push([x, Y + 2 + 1.6 * (noise(x * 0.05, 3) - 0.5)]);
  line(walked, 8, BONE, { raw: true, a: 0, b: 0, belly: 0 }); line(walked, 2.4, INK, { raw: true, a: 0, b: 0.02, belly: 0 });
  for (let i = 0; i < 26; i++) { const x = here + 138 + i * 14.4; if (x < X1 - 16) line([[x, Y + 9 + (i % 2) * 5], [x + 6, Y + 8.4 + (i % 2) * 5]], 3, INK, { a: 0.2, b: 0.3 }); }
  // still to walk: solid ground, and this is what is left of him
  const top: P[] = [], low: P[] = [];
  for (let x = X0; x <= here - 8; x += 5) { top.push([x, Y + 1.4 * (noise(x * 0.06, 5) - 0.5)]); low.push([x, Y + 17 + 7 * noise(x * 0.05, 6) + (rnd(x, 3) > 0.9 ? 5 : 0)]); }
  const ground = [...top, [here + 8, Y + 3] as P, ...low.reverse()];
  // the grave it leads to
  const pit: P[] = [[X0 - 62, Y], [X0 - 58, Y + 42], [X0 - 30, Y + 45], [X0 - 1, Y + 42], [X0 + 2, Y]], lip: P[] = [[X0 - 120, Y + 3], [X0 - 104, Y - 9], [X0 - 88, Y - 16], [X0 - 74, Y - 10], [X0 - 60, Y - 1], [X0 - 57, Y + 45], [X0 - 30, Y + 50], [X0 + 4, Y + 46], [X0 + 6, Y + 20], [X0 - 1, Y + 12], [X0 - 5, Y + 40], [X0 - 30, Y + 42], [X0 - 52, Y + 38], [X0 - 54, Y + 8], [X0 - 90, Y + 7]];
  ring(pit, 4, BONE); fill(pit, BONE);
  const cross = [bar([X0 - 97, Y + 2], [X0 - 91, Y - 50], 5.4), bar([X0 - 106, Y - 37], [X0 - 78, Y - 34], 5)];
  cutout([ground, rough(lip, 0.8, 4, 4, true), ...cross], 3);
  feather([[X0 - 4, Y + 6], [X0 - 7, Y + 38]], 26, INK, { side: 1, gap: 3, w: 1.4, slant: 0.4, prof: () => 1 });
  for (let i = 0; i < 40; i++) { const x = X0 + 10 + rnd(i, 1) * (here - X0 + 20), l = 3 + 6 * rnd(i, 2); line([[x, Y + 5 + 9 * rnd(i, 3)], [x + l, Y + 5.6 + 9 * rnd(i, 3)]], 1.2, BONE, { a: 0.2, b: 0.4 }); }
  for (let i = 0; i < 60; i++) { const x = X0 + 8 + rnd(i, 5) * (here - X0 - 60), l = 3 + 7 * rnd(i, 6); line([[x, Y + 2], [x + 2, Y - l]], 1.8, INK, { a: 0, b: 0.9 }); }
  // lychgates mark where he changes. One is behind him, one is still to come.
  for (const g of boss.gates) {
    const x = at(g), passed = g > boss.health, k = 1.06;
    const roof: P[] = [[x - 31 * k, Y - 60], [x - 34 * k, Y - 66], [x - 4, Y - 95], [x + 4, Y - 95], [x + 34 * k, Y - 66], [x + 31 * k, Y - 60], [x, Y - 81]];
    cutout([rough(roof, 0.7, x, 3, true), bar([x - 21, Y + 2], [x - 20, Y - 72], 5), bar([x + 21, Y + 2], [x + 20, Y - 72], 5), bar([x - 23, Y - 62], [x + 23, Y - 62], 4)], 2.8, passed ? MID : INK);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) line([[x + s * (8 + i * 6), Y - 86 + i * 5.6], [x + s * (11 + i * 6), Y - 76 + i * 4.6]], 1.3, BONE);
  }
  // mourners, straggling
  const crowd = [[196, 0.9, 0.2], [226, 1.0, 0.12], [251, 0.62, 0.1], [286, 0.96, 0.26], [330, 0.84, 0.3]].map(([dx, k, bow], i) => ({ ...walker(here - 74 + dx, Y + 2, H * k, { bow, step: i % 2 ? 1 : 0.4, seed: i, wide: i === 3 ? 1.12 : 1 }), h: H * k, i }));
  cutout(crowd.map((c) => c.robe), 3); for (const c of crowd) c.cut();
  for (const i of [1, 4]) { const c = crowd[i], a = c.f(-0.12, 0.55), b = c.f(-0.36, 0.6); line([a, b], 5, INK, { a: 0, b: 0 }); cutout([bar(b, [b[0], b[1] - 11], 3.6)], 1.6); line([[b[0], b[1] - 12], [b[0] - 1.6, b[1] - 17], [b[0] + 0.6, b[1] - 23]], 5, INK, { a: 0.2, b: 0.8 }); line([[b[0], b[1] - 13], [b[0], b[1] - 18]], 1.8, BONE); }
  { // and his dog
    const x = here + 298, y = Y + 2, d: P[] = [[x - 20, y - 15], [x - 13, y - 21], [x - 6, y - 19], [x + 8, y - 20], [x + 17, y - 16], [x + 27, y - 9], [x + 17, y - 12], [x + 18, y], [x + 14, y], [x + 11, y - 9], [x - 2, y - 9], [x - 4, y], [x - 8, y], [x - 9, y - 10], [x - 14, y - 11], [x - 22, y - 10]];
    cutout([rough(d, 0.4, 3, 2, true)], 2.6);
  }
  // six men and the box. Three are on this side.
  const C = here, top0 = Y - 58, tilt = -0.02, bx = (u: number, v: number): P => [C + u, top0 + v + u * tilt];
  const far = [-52, 2, 56].map((u, i) => walker(C + u + 13, Y, H * 0.97, { bow: 0.05, step: 0.2, seed: i })), men = [-46, 8, 62].map((u, i) => walker(C + u, Y + 2, H * 1.0, { bow: 0.07, step: i === 1 ? 0.3 : 1.2, seed: 20 + i }));
  const box: P[] = [bx(-84, -8), bx(-80, -24), bx(-40, -29), bx(82, -22), bx(86, -6), bx(40, -4), bx(-44, 0)];
  const pall: P[] = [bx(-34, -31), bx(46, -26.5), bx(49, -2), bx(44, 7), bx(39, 0), bx(30, 9), bx(22, 1), bx(12, 10), bx(3, 2), bx(-8, 11), bx(-17, 2), bx(-26, 9), bx(-34, 1)];
  const crown: P[] = [bx(-12, -29), bx(-15, -44), bx(-9, -36), bx(-5, -50), bx(0, -37), bx(5, -47), bx(9, -36), bx(15, -42), bx(12, -27)];
  const priest = walker(here - 106, Y + 2, H * 1.02, { bow: 0.12, step: 1, seed: 40 }), hand = priest.f(-0.24, 0.56), rood = [bar([hand[0] + 1, Y + 2], [hand[0] - 5, Y - 88], 3.8), bar([hand[0] - 16, Y - 73], [hand[0] + 7, Y - 74.5], 4)];
  cutout([...far.map((m) => m.robe), ...men.map((m) => m.robe), rough(box, 0.6, 2, 3, true), rough(pall, 0.6, 3, 3, true), crown, priest.robe, ...rood], 3.2);
  for (const m of men) { ring(m.robe, 1.3, BONE); fill(m.robe, INK); m.cut(); }
  ring(box, 1.4, BONE); fill(rough(box, 0.6, 2, 3, true), INK); line([bx(-82, -14), bx(-42, -13), bx(-36, -13)], 1.8, BONE, { a: 0.1, b: 0.1 }); line([bx(51, -13), bx(66, -12), bx(84, -10)], 1.8, BONE, { a: 0.1, b: 0.1 });
  for (let i = 0; i < 22; i++) { const u = i < 11 ? -80 + i * 4 : 54 + (i - 11) * 2.6, v = -21 + 17 * rnd(i, 3); line([bx(u, v), bx(u + 5 + 5 * rnd(i, 4), v + 0.5)], 1, BONE, { a: 0.1, b: 0.6 }); }
  for (const u of [-70, -56, 62, 74]) line([bx(u, -20 + abs(u) * 0.02), bx(u + 1, -17)], 1.6, BONE, { a: 0, b: 0 });
  const pq = rough(pall, 0.6, 3, 3, true); ring(pall, 1.2, BONE); fill(pq, RED);
  feather([bx(48, -26), bx(46, -10), bx(44, 6)], 40, INK, { side: 1, gap: 3.2, w: 1.7, slant: 0, prof: () => 1, m: new Mask(pq) }); for (const u of [-22, -4, 16, 32]) line([bx(u, -26), bx(u + 1, -12), bx(u - 1, 4)], 2, INK, { a: 0.6, b: 0.1 });
  ring(crown, 1.4, BONE); fill(crown, INK); line([bx(-10, -31), bx(10, -30)], 1.5, BONE);
  line([priest.f(-0.02, 0.6), hand], 6, INK, { a: 0, b: 0 }); priest.cut();
  // his name, cut under the road
  write(boss.name, X0 - 120, 264, 37, INK, { rim: BONE, seed: 3, weight: 23 });
};

// ---- your funeral
const digger = (x: number, y: number, h: number) => {
  const f = (u: number, v: number): P => [x + u * h, y - v * h];
  const legs = [curve([f(0.06, 0.42), f(0.2, 0.42), f(0.22, 0.22), f(0.24, 0.07), f(0.24, 0.07), f(0.25, 0), f(0.25, 0), f(0.06, 0), f(0.06, 0), f(0.07, 0.06), f(0.13, 0.09), f(0.13, 0.22)], true, 4), curve([f(-0.1, 0.4), f(0.06, 0.42), f(-0.04, 0.24), f(-0.1, 0.07), f(-0.1, 0.07), f(-0.09, 0), f(-0.09, 0), f(-0.29, 0), f(-0.29, 0), f(-0.27, 0.06), f(-0.2, 0.08), f(-0.15, 0.24)], true, 4)];
  const coat = rough([f(0.27, 0.24), f(0.29, 0.5), f(0.22, 0.72), f(0.1, 0.87), f(-0.06, 0.93), f(-0.19, 0.83), f(-0.17, 0.68), f(-0.09, 0.56), f(-0.08, 0.42), f(-0.14, 0.27), f(-0.05, 0.31), f(0.0, 0.22), f(0.07, 0.31), f(0.14, 0.2), f(0.19, 0.29)], 0.5, 6, 3);
  const hood = curve([f(0.03, 0.9), f(-0.08, 1.02), f(-0.21, 1.04), f(-0.34, 0.95), f(-0.38, 0.82), f(-0.34, 0.71), f(-0.24, 0.7), f(-0.14, 0.74), f(-0.04, 0.78)], true, 5);
  return { shapes: [...legs, coat, hood], f };
};
export const vigil = () => {
  const { life } = STATE, X0 = 214, X1 = 526, Y = 952, D = 29, at = (v: number) => mix(X0, X1, v / life.full), now = at(life.now), was = at(life.before);
  // the plot: solid ground is life you still have
  const strip = (a: number, b: number, s: number, cut: number): P[] => { const t: P[] = [], l: P[] = []; for (let x = a; x <= b; x += 5) { t.push([x, Y + 2.4 * (noise(x * 0.07, s) - 0.5)]); l.push([x, Y + D + 4 * (noise(x * 0.06, s + 1) - 0.5)]); } return [...t, [b + cut, Y + D * 0.3], [b - cut, Y + D * 0.6], ...l.reverse()]; };
  // the empty trench runs the full length first, so what is gone still has a size
  line([[now, Y + D + 1], [mix(now, X1, 0.5), Y + D + 2], [X1, Y + D], [X1 + 2, Y + D * 0.4], [X1 + 1, Y - 2]], 3, BONE, { a: 0, b: 0.05, belly: 0 });
  for (let i = 0; i < 14; i++) { const x = mix(was + 50, X1 - 4, i / 13); line([[x, Y + D - 3], [x + 3, Y + D - 8 - 5 * rnd(i, 2)]], 1.3, MID, { a: 0, b: 0.7 }); }
  const lost = strip(now - 2, was, 9, 4); fill(lost, RED); feather([[was, Y], [was - 4, Y + D * 0.6], [was, Y + D]], was - now, INK, { side: 1, gap: 3.4, w: 1.7, slant: 0.15, prof: () => 1, m: new Mask(lost) });
  const mine = strip(X0, now, 4, 3); form(mine, new Tone(0.06).op((x, y, t) => t + 0.6 * ease(Y + D * 0.5, Y + D + 3, y) * (0.5 + noise(x * 0.05, 3)) + 0.4 * ease(0.62, 0.8, noise(x * 0.05, y * 0.16, 6))), () => 0.06, { gap: 3.6, len: 34, cross: 0, line: 0, seed: 3 });
  for (let i = 0; i < 64; i++) { const x = mix(X0, now - 4, rnd(i, 1)), l = 4 + 11 * rnd(i, 2) ** 2; line([[x, Y + 3], [x + 2 + 4 * rnd(i, 4), Y - l]], 2.2, BONE, { a: 0, b: 0.9 }); }
  for (const [u, l] of [[0.16, 13], [0.42, 9], [0.7, 15]]) line([[mix(X0, now, u), Y + D - 1], [mix(X0, now, u) + 3, Y + D + l * 0.5], [mix(X0, now, u) - 2, Y + D + l]], 2.4, BONE, { a: 0, b: 0.8 });
  // the man with the spade, one step behind the last wound
  const H = 86, g = digger(was + 44, Y + D, H), a = g.f(0.2, 0.62), b = g.f(-0.62, 0.16), sh = [bar(a, b, 4.4), [[b[0] + 6, b[1] - 9], [b[0] + 1, b[1] + 6], [b[0] - 17, b[1] + 8], [b[0] - 12, b[1] - 6]] as P[]];
  cutout(sh, 1.4, BONE, INK); cutout(g.shapes, 2.3);
  const lit = (e: P[], l: number, i: number) => { feather(e, l, BONE, { side: -1, gap: 2.8, w: 1.5, slant: 0.4, seed: i, prof: () => 1, m: new Mask(g.shapes[i]) }); };
  lit([g.f(0.04, 0.9), g.f(0.2, 0.74), g.f(0.28, 0.5), g.f(0.26, 0.25)], 13, 2); lit([g.f(-0.34, 0.94), g.f(-0.21, 1.03), g.f(-0.08, 1.01), g.f(0.02, 0.91)], 11, 3);
  for (const [u, v, l] of [[0.02, 0.62, 0.32], [0.1, 0.66, 0.38], [0.18, 0.56, 0.28]]) line([g.f(u, v), g.f(u + 0.02, v - l * 0.5), g.f(u - 0.01, v - l)], 2, BONE, { a: 0.4, b: 0.3 });
  line([g.f(-0.33, 0.74), g.f(-0.25, 0.75), g.f(-0.21, 0.84), g.f(-0.26, 0.93)], 1.8, BONE, { a: 0.3, b: 0.3 });
  for (const [u, t] of [[0.1, 0.52], [-0.12, 0.3]]) { const arm: P[] = [g.f(-0.05, 0.78), g.f(-0.02 + u * 0.6, 0.52), lerp(a, b, t)]; line(arm, 10.5, BONE, { a: 0, b: 0, belly: 0 }); line(arm, 6.4, INK, { a: 0, b: 0, belly: 0 }); }
  // what he has thrown out
  const heap = rough([[X1 + 4, Y + 1], [X1 + 13, Y - 9], [X1 + 25, Y - 14], [X1 + 37, Y - 7], [X1 + 50, Y + 3], [X1 + 28, Y + 5]], 1.4, 3, 4); form(heap, new Tone(0.15).grad([X1 + 20, Y - 10], [X1 + 60, Y + 4], 0.1, 1), () => 0.9, { gap: 3.4, len: 14, line: 0 });
  for (let i = 0; i < 12; i++) { const u = rnd(i, 1), x = mix(was + 70, X1 + 18, u), y = Y - 12 - 34 * sin(PI * (0.15 + u * 0.8)) + 12 * rnd(i, 2), s = 1.4 + 2.6 * rnd(i, 3); fill(Array.from({ length: 6 }, (_, j): P => [x + cos(j) * s * (0.6 + 0.8 * rnd(i, j)), y + sin(j) * s * (0.6 + 0.8 * rnd(i, j, 1))]), i % 3 ? BONE : RED); }
  // breath: one loaded stroke of the brush, running dry where you are tired
  const bY = Y + D + 25, bx = mix(X0, X1, STATE.breath);
  line([[X0, bY + 5], [mix(X0, X1, 0.5), bY + 6], [X1, bY + 5]], 1.7, FAR, { a: 0, b: 0.05 });
  for (let i = 0; i < 11; i++) {
    const v = (i - 5) * 1.35, end = bx - 70 * rnd(i, 7) ** 2, p: P[] = Array.from({ length: 9 }, (_, j) => { const u = j / 8; return [mix(X0 + 2 + 5 * rnd(i, 8), end, u), bY + v * (1 + 0.12 * sin(u * 5)) - 1.5 * sin(u * 3)]; });
    line(p, 2.7, BONE, { a: 0.01, b: 0.25 + 0.5 * rnd(i, 9), belly: 0, seed: i });
    if (rnd(i, 5) > 0.4) line([[mix(X0, bx, 0.45 + 0.2 * rnd(i, 4)), bY + v + 0.8], [bx - 4, bY + v + 0.6]], 1.5, INK, { a: 0.6, b: 0.1, belly: 0, seed: i }); // where the ink skipped
  }
  write(String(life.now), X0, 934, 36, BONE, { weight: 19, seed: 5 });
  // what is wrong with you
  const s = STATE.status, sx = 101, sy = 862, drop = curve([[sx + 3, sy - 24], [sx + 3, sy - 24], [sx + 11, sy - 8], [sx + 8, sy + 2], [sx - 1, sy + 3], [sx - 5, sy - 5]], true, 6); fill(drop, RED); line([[sx, sy - 7], [sx + 1, sy - 2], [sx + 4, sy]], 1.6, BONE);
  write(s.name, sx + 24, sy + 1, 22, BONE, { seed: 7, weight: 18 }); write(s.seconds + ' SEC', sx + 24 + measure(s.name, 22) + 13, sy + 1, 22, BONE, { seed: 8, weight: 13 });
};
export const bell = () => {
  const { rung, of } = STATE.toll, O: P = [140, 896], a = 0.24, f = (u: number, v: number): P => [O[0] + u * cos(a) - v * sin(a), O[1] + u * sin(a) + v * cos(a)];
  line([[104, 884], [140, 881], [178, 885]], 8, BONE, { a: 0.05, b: 0.05, belly: 0 }); line([[108, 885], [140, 882.5], [174, 886]], 3, INK, { a: 0.1, b: 0.1 });
  const clap = f(-9, 82); line([f(0, 40), clap], 4, BONE, { a: 0, b: 0 }); fill(rough([[clap[0] - 8, clap[1] - 4], [clap[0], clap[1] - 9], [clap[0] + 8, clap[1] - 2], [clap[0] + 4, clap[1] + 8], [clap[0] - 6, clap[1] + 7]], 0.5, 3, 3), BONE);
  const shell = curve([f(-6, -10), f(6, -10), f(10, 2), f(22, 10), f(26, 34), f(30, 54), f(43, 70), f(43, 70), f(38, 77), f(0, 79), f(-38, 77), f(-43, 70), f(-43, 70), f(-30, 54), f(-26, 34), f(-22, 10), f(-10, 2)], true, 8);
  const T = new Tone(0.02).grad(f(-4, 40), f(34, 40), 0, 1.15).dark([f(-34, 59), f(0, 63), f(34, 59)], 9, 0.7, 1).dark([f(-23, 14), f(0, 18), f(23, 14)], 7, 0.6, 1).blob(f(-40, 72), 12, 12, 0.5);
  form(rough(shell, 0.5, 3, 3, true), T, (x) => 0.24 + PI / 2 + (x - O[0]) * -0.012, { gap: 3.2, len: 40, line: 0, seed: 4 });
  line([f(-33, 57), f(0, 61), f(33, 57)], 1.8, INK, { a: 0.1, b: 0.1 }); line([f(-24, 13), f(0, 16), f(24, 13)], 1.8, INK, { a: 0.1, b: 0.1 }); line([f(8, 78), f(3, 66), f(9, 56), f(5, 46)], 2.6, INK, { a: 0, b: 0.7 });
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) line([[140 + s * (50 + i * 9) - 14, 934 + i * 2 - (s > 0 ? 6 : 0)], [140 + s * (54 + i * 9) - 14, 948 - (s > 0 ? 6 : 0)], [140 + s * (50 + i * 9) - 14, 962 - (s > 0 ? 6 : 0)]], 2, BONE, { a: 0.4, b: 0.4 });
  // nine strokes ring a man out of the world. Seven have been rung.
  for (let i = 0; i < of; i++) { const x = 93 + i * 11.6, y = 998, on = i < rung, l = on ? 28 : 20; line([[x + 1.5 * (rnd(i, 1) - 0.5), y + (on ? 0 : 4)], [x + 1, y + l * 0.5], [x + 2 * (rnd(i, 2) - 0.5), y + l]], on ? 6.4 : 2.4, on ? BONE : FAR, { a: 0.08, b: on ? 0.3 : 0.1, belly: 0.1, seed: i }); }
};

// ---- what you carry, hung from nails in a coffin board
const things: Record<string, (x: number, y: number, k: number, lit: boolean) => void> = {
  salt: (x, y, k) => {
    const f = (u: number, v: number): P => [x + u * k, y + v * k], p = rough([f(-9, -3), f(-3, 0), f(2, -4), f(9, -1), f(5, 9), f(12, 17), f(18, 32), f(14, 44), f(3, 47), f(-10, 46), f(-18, 37), f(-15, 20), f(-5, 9)], 0.8, 3, 3);
    form(p, new Tone(0.03).grad(f(0, 22), f(18, 34), 0, 1.1), () => 1.9, { gap: 2.9, len: 26, line: 0 });
    line([f(-7, 8), f(0, 10.5), f(7, 8)], 4, INK, { a: 0, b: 0 }); for (const [u, w, l] of [[-3, -8, 16], [1, 1, 20], [4, 9, 14]]) line([f(u, 11), f((u + w) / 2 + 1, 11 + l * 0.6), f(w, 11 + l)], 2, INK, { a: 0, b: 0.8 });
    line([f(-13, 37), f(-3, 40), f(8, 38)], 1.6, INK, { a: 0.2, b: 0.4 }); for (let i = 0; i < 4; i++) line([f(-10 + i * 5, 36.5), f(-9 + i * 5, 42)], 1.5, INK, { a: 0, b: 0 });
  },
  flask: (x, y, k) => { const f = (u: number, v: number): P => [x + u * k, y + v * k]; const p = curve([f(-4, 0), f(4, 0), f(4, 0), f(4, 14), f(14, 24), f(15, 38), f(8, 46), f(-8, 46), f(-15, 38), f(-14, 24), f(-4, 14), f(-4, 0)], true, 6); form(rough(p, 0.4, 4, 3, true), new Tone(0.05).grad(f(0, 30), f(14, 34), 0, 1.1), () => 1.4, { gap: 3, len: 24, line: 0 }); fill(rough([f(-13, 30), f(-4, 28), f(5, 30), f(13, 28), f(13, 38), f(7, 44), f(-7, 44), f(-13, 38)], 0.4, 2, 3, true), INK); line([f(-9, 33), f(-9, 38), f(-5, 41)], 1.7, BONE); line([f(-6, 4), f(6, 4)], 2.6, INK, { a: 0, b: 0 }); },
  candle: (x, y, k) => { // sold in pairs, on one wick
    const f = (u: number, v: number): P => [x + u * k, y + v * k];
    for (const [u, l, s] of [[-7, 48, 1], [8, 42, 2]]) {
      line([f(0, -14), f(u * 0.7, -2), f(u, 9)], 2, BONE, { a: 0, b: 0 });
      const p = [f(u - 1.4, 5), f(u + 1.6, 5), f(u + 3.6, 14), f(u + 4, l * 0.55), f(u + 5, l), f(u + 1, l + 2.4), f(u - 4.6, l), f(u - 4.2, l * 0.6), f(u - 3.4, 13)]; form(rough(p, 0.5, s, 3, true), new Tone(0.03).grad(f(u - 1, 20), f(u + 7, 20), 0, 1), () => 1.5, { gap: 3, len: 26, line: 0, seed: s });
      line([f(u - 1, 14), f(u - 2, 22), f(u - 1, 28)], 1.6, INK, { a: 0.1, b: 0.6 });
    }
  },
  nails: (x, y, k) => {
    for (const [i, a] of [0.44, -0.4, 0.03].entries()) {
      const f = (u: number, v: number): P => [x + (u * cos(a) - (v - 22) * sin(a)) * k, y + (u * sin(a) + (v - 22) * cos(a) + 22) * k], l = 62 - i * 2;
      const L: P[] = [f(-4.4, -4), f(-3.6, l * 0.6), f(0, l), f(0.6, -4)], R: P[] = [f(0.6, -4), f(0, l), f(3, l * 0.6), f(4, -4)], hd = rough([f(-10.5, -5), f(-9, -8.6), f(0, -10.6), f(9, -8.4), f(11, -4.6), f(5, -2), f(-5, -2.4)], 0.5, i, 2, true);
      ring([...L, ...R], 3, INK); fill(L, BONE); fill(R, INK); line([f(4, -3), f(3, l * 0.6), f(0, l)], 1.5, BONE, { a: 0, b: 0.2, belly: 0 }); ring(hd, 3, INK); fill(hd, BONE);
      line([f(-9.4, -5), f(0, -5.6), f(10, -4.6)], 2, INK, { a: 0.1, b: 0.1 }); for (let j = 0; j < 4; j++) line([f(-4, 6 + j * 11), f(-0.6, 8 + j * 11)], 1.5, INK, { a: 0, b: 0.6 });
    }
    line([[x, y - 26 * k], [x - 4, y + 4 * k], [x - 7 * k, y + 20 * k]], 2, BONE, { a: 0, b: 0 }); for (const v of [19, 24]) { line([[x - 10 * k, y + (v - 1) * k], [x, y + (v + 2) * k], [x + 10 * k, y + (v - 2) * k]], 6, INK, { a: 0, b: 0 }); line([[x - 9 * k, y + (v - 1) * k], [x, y + (v + 2) * k], [x + 9 * k, y + (v - 2) * k]], 2.8, BONE, { a: 0, b: 0 }); }
  },
};
export const kit = () => {
  const Y = 876, L = 1452, R = 1824, plank: P[] = [[L, Y - 8], [L + 90, Y - 10], [R - 40, Y - 8], [R, Y - 9], [R - 3, Y + 6], [R - 120, Y + 7], [L + 40, Y + 6], [L + 4, Y + 7]], q = rough(plank, 0.9, 4, 4, true);
  form(q, new Tone(0.12).op((x, y, t) => t + 0.6 * ease(0.45, 0.7, noise(x * 0.012, y * 0.5, 3)) + 0.5 * ease(Y, Y + 8, y)), () => 0.02, { gap: 3, len: 90, cross: 0, line: 0, seed: 6 });
  const xs = [1490, 1556, 1624, 1774];
  STATE.kit.forEach((t, i) => {
    const x = xs[i], big = !!t.held, k = big ? 1.45 : 1.14, y = Y + (big ? 34 : 26);
    line([[x, Y + 3], [x - 1, y + 2]], 2, BONE, { a: 0, b: 0 }); fill(rough([[x - 5, Y - 1], [x, Y - 5], [x + 5, Y - 1], [x, Y + 4]], 0.5, i, 2), INK);
    things[t.id](x, y, k, big);
    if (big) { write(String(t.n), x - 40, y + 60, 38, BONE, { align: 1, weight: 19, seed: 9 }); }
    else write(String(t.n), x, y + 88, 25, BONE, { align: 0.5, weight: 18, seed: 10 + i });
    if (t.name) write(t.name, R, 1025, 22, BONE, { align: 1, weight: 18, seed: 14 });
  });
};

// ---- lock-on: four coffin nails, driven toward the place that can be hurt
export const lock = ([x, y]: P) => {
  for (const [i, a] of [-2.42, -0.74, 0.72, 2.38].entries()) {
    const f = (u: number, v: number): P => [x + cos(a) * u - sin(a) * v, y + sin(a) * u + cos(a) * v], r0 = 58 + 5 * rnd(i, 2), r1 = r0 + 44;
    const nail = [f(r0, 0), f(r0 + 14, -3), f(r1, -4.4), f(r1, -10), f(r1 + 7, -9), f(r1 + 8, 8), f(r1 + 1, 10), f(r1, 4.4), f(r0 + 14, 3)];
    cutout([rough(nail, 0.5, i, 3, true)], 3.4, RED); line([f(r1 - 1, 4), f(r0 + 20, 2.6)], 2, INK, { a: 0.1, b: 0.4 }); line([f(r1 + 5, -6), f(r1 + 6, 6)], 1.8, INK);
  }
};
export const prompt = () => {
  const { key, text } = STATE.prompt, Y = 1022, S = 27, w = measure(text, S), x = 960 - (w + 58) / 2;
  const cap: P[] = [[x, Y - 36], [x + 38, Y - 37], [x + 40, Y + 5], [x + 1, Y + 6]], q = rough(cap, 0.9, 4, 4, true); form(q, new Tone(0.02).dark([[x + 38, Y - 36], [x + 38, Y + 5], [x, Y + 4]], 7, 0.9, 1), () => 0.9, { gap: 3, len: 12, line: 0 });
  write(key, x + 20, Y - 3, 25, INK, { align: 0.5, weight: 19, seed: 2 }); write(text, x + 58, Y - 3, S, BONE, { weight: 18, seed: 12 });
};
export const hud = (target: P) => { lock(target); procession(); bell(); vigil(); kit(); prompt(); };
