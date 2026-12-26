// The sexton, seen from behind: black sallet, a cloak that has been through the winter, and a grave spade ground to an edge.
import { type P, abs, sin, cos, PI, atan2, hypot, ease, rnd, noise, fill, line, rough, spatter } from './pen.ts';
import { INK, BONE, RED } from './ink.ts';
import { Tone, form, tube, plate, swell } from './tone.ts';

export const sexton = () => {
  const G = 946, X = 650, at = (x: number, y: number): P => [X + x, y];
  fill(rough([at(-128, G + 4), at(-60, G - 5), at(60, G - 7), at(210, G - 2), at(130, G + 13), at(-40, G + 13)], 3, 3), INK);
  const steel = (a: P, b: P, prof: number[][], seed: number) => { const t = tube(a, b, prof); form(rough(t.poly, 0.6, seed, 4, true), new Tone(0.05).op((x, y) => plate(t.lit(x, y) - 0.2)), t.ang(0.4), { gap: 2.9, len: 24, line: 2.8, seed }); };
  const leg = (h: P, k: P, f: P, toe: number, s: number) => {
    fill(tube(h, k, [[0, 27, 25], [0.6, 20, 20], [1, 14, 15]]).poly, INK);
    steel([k[0], k[1] + 4], f, [[0, 11, 12], [0.28, 14, 11], [0.7, 9, 8], [1, 7, 8]], s);
    const d = atan2(f[1] - k[1], f[0] - k[0]) - PI / 2, g = (x: number, y: number): P => [k[0] + x * cos(d) - y * sin(d), k[1] + x * sin(d) + y * cos(d)];
    form(rough([g(-13, -12), g(0, -18), g(14, -11), g(17, 2), g(8, 12), g(0, 20), g(-9, 11), g(-15, 1)], 0.5, s, 3), new Tone(0).op((x, y) => plate(swell((x - k[0]) / 18, (y - k[1]) / 20) - 0.15)), () => 0.8, { gap: 2.8, len: 16, line: 2.8, seed: s });
    fill(rough([[f[0] - 11, f[1] - 9], [f[0] + 9, f[1] - 10], [f[0] + toe * 0.6, f[1] - 1], [f[0] + toe, f[1] + 7], [f[0] + toe - 2, f[1] + 11], [f[0] - 13, f[1] + 11]], 0.6, s, 3), INK); line([[f[0] - 8, f[1] - 3], [f[0] + 8, f[1] - 3], [f[0] + toe * 0.7, f[1] + 5]], 1.6, BONE);
  };
  leg(at(16, 800), at(66, 856), at(70, 934), 32, 3);
  leg(at(-8, 804), at(-58, 868), at(-106, 936), 26, 6);

  // cloak: one torn sail, thrown forward by the same wind that takes the king's
  const c: P[] = [at(-34, 706), at(4, 690), at(48, 698), at(66, 730), at(72, 780), at(100, 824), at(158, 858), at(118, 856), at(150, 884), at(98, 872), at(112, 900), at(66, 876), at(58, 902), at(36, 868), at(14, 890), at(4, 862), at(-24, 886), at(-30, 856), at(-66, 878), at(-60, 840), at(-86, 852), at(-66, 800), at(-50, 750)];
  const T = new Tone(1.05), folds: P[][] = [[at(-40, 716), at(-56, 780), at(-76, 848)], [at(-18, 726), at(-30, 790), at(-46, 868)], [at(6, 730), at(0, 800), at(-14, 876)], [at(26, 730), at(30, 800), at(46, 884)], [at(44, 730), at(54, 790), at(92, 880)], [at(58, 740), at(76, 800), at(136, 866)]];
  for (const [i, p] of folds.entries()) T.light(p, i ? 11 + 3 * rnd(i) : 18, i ? 0.55 : 0.75, i ? 1 : -1);
  form(rough(c, 0.8, 5, 3), T, (x, y) => PI / 2 + 0.35 - ease(X - 60, X + 80, x) * 1.05 * ease(740, 870, y), { dark: true, gap: 3, len: 60, line: 0, seed: 7 });
  for (const [i, p] of folds.entries()) line(p, 1.6, BONE, { a: 0.5, b: 0.5, seed: i });

  // the spade, carried low across his back, blade behind him
  const S0 = at(112, 726), S1 = at(-104, 806), d = hypot(S1[0] - S0[0], S1[1] - S0[1]), a = atan2(S1[1] - S0[1], S1[0] - S0[0]), sp = (u: number, v: number): P => [S0[0] + cos(a) * u - sin(a) * v, S0[1] + sin(a) * u + cos(a) * v];
  line([sp(-16, 0), sp(d * 0.5, 1), sp(d + 6, 0)], 11, BONE, { a: 0, b: 0, belly: 0 }); line([sp(-14, 0), sp(d * 0.5, 1), sp(d + 6, 0)], 8, INK, { a: 0, b: 0, belly: 0 });
  line([sp(0, 1.8), sp(d * 0.5, 2.8), sp(d, 1.8)], 1.6, BONE, { a: 0.05, b: 0.05 });
  fill(rough([sp(-14, -5), sp(-24, -8), sp(-32, 0), sp(-24, 8), sp(-14, 5)], 0.5, 2, 3), INK);
  const blade = [[d - 4, -7], [d + 8, -9], [d + 12, -31], [d + 40, -30], [d + 78, -24], [d + 104, -13], [d + 122, 1], [d + 102, 14], [d + 76, 24], [d + 40, 30], [d + 12, 31], [d + 8, 9], [d - 4, 7]].map(([u, v]) => sp(u, v));
  const uv = (x: number, y: number) => [(x - S0[0]) * cos(a) + (y - S0[1]) * sin(a) - d, -(x - S0[0]) * sin(a) + (y - S0[1]) * cos(a)];
  form(rough(blade, 0.6, 4, 4, true), new Tone(0.1).op((x, y, t) => { const [u, v] = uv(x, y), rim = 33 - u * 0.12 - abs(v); return rim < 6 && u > 14 ? 0.05 : t + (v < 0 ? 1.05 - 0.4 * ease(-6, -26, v) : 0.05) + 0.6 * ease(26, 6, u) + 0.45 * ease(0.5, 0.75, noise(u * 0.06, v * 0.06, 2)); }), () => a + 1.1, { gap: 2.9, len: 26, line: 3, seed: 3 });
  line([sp(d - 6, 0), sp(d + 30, 0), sp(d + 74, 0)], 5, INK, { a: 0, b: 0.7 });
  for (const v of [-20, 20]) line([sp(d + 13, v - 6), sp(d + 14, v + 6)], 3, INK, { a: 0, b: 0 });
  const glove = (h: P, k: number) => { fill(rough([[h[0] - 10, h[1] - 7], [h[0] + 3, h[1] - 11], [h[0] + 12, h[1] - 2], [h[0] + 6, h[1] + 9], [h[0] - 7, h[1] + 9]], 0.5, k, 3), INK); for (let i = 0; i < 3; i++) line([[h[0] - 6 + i * 6, h[1] - 6 - i], [h[0] - 4 + i * 5.5, h[1] + 1]], 1.7, BONE, { a: 0, b: 0.3 }); };
  steel(at(52, 722), at(84, 764), [[0, 13, 14], [1, 10, 10]], 20); steel(at(86, 764), sp(24, 0), [[0, 11, 11], [0.4, 11, 10], [1, 7, 7]], 21); glove(sp(20, 0), 5);
  steel(at(-40, 722), at(-76, 764), [[0, 13, 14], [1, 10, 10]], 24); steel(at(-77, 762), sp(d - 30, 0), [[0, 11, 11], [0.4, 10, 10], [1, 7, 7]], 25); glove(sp(d - 28, 0), 6);

  // shoulders: a torn half-cape over one plate
  const mt: P[] = [at(-8, 688), at(24, 682), at(52, 694), at(68, 720), at(52, 726), at(46, 742), at(28, 730), at(12, 752), at(0, 732), at(-18, 744), at(-22, 724), at(-40, 728), at(-34, 702)];
  form(rough(mt, 0.7, 8, 3), new Tone(1.02).light([at(-10, 692), at(-26, 706), at(-34, 724)], 15, 0.7, -1).light([at(4, 696), at(0, 716), at(-2, 734)], 9, 0.6, 1).light([at(26, 692), at(28, 712), at(30, 730)], 8, 0.5, 1), (x) => PI / 2 - (x - X) * 0.012, { dark: true, gap: 2.9, len: 28, line: 0, seed: 8 });
  line([at(-40, 730), at(-20, 746), at(0, 735), at(12, 755), at(28, 733), at(46, 745), at(54, 728)], 1.4, BONE, { a: 0.1, b: 0.2 });
  const pl: P[] = [at(-56, 738), at(-62, 718), at(-50, 698), at(-30, 692), at(-16, 704), at(-18, 724), at(-34, 734)];
  form(rough(pl, 0.5, 4, 3), new Tone(0).op((x, y) => plate(swell((x - X + 38) / 26, (y - 716) / 26) - 0.05)), (x, y) => 1.0 + (x - X + 38) * 0.026 + (y - 716) * 0.012, { gap: 2.8, len: 24, line: 3, seed: 9 }); line([at(-58, 730), at(-42, 725), at(-22, 716)], 1.8, INK);

  // sallet, looking up and to the right at what he has to kill
  const hx = X + 28, hy = 664, h = (x: number, y: number): P => { const k = -0.16; return [hx + x * cos(k) - y * sin(k), hy + x * sin(k) + y * cos(k)]; };
  fill(rough([h(-13, 0), h(16, 0), h(20, 24), h(-20, 26)], 0.6, 2, 3, true), INK);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) line([h(-13 + k * 5.4 + (r % 2) * 2.6, 6 + r * 4.6), h(-10.6 + k * 5.4 + (r % 2) * 2.6, 8 + r * 4.6)], 1.1, k < 3 ? BONE : INK, { a: 0, b: 0.2 });
  const helm = rough([h(-37, 14), h(-25, 2), h(-20, -12), h(-9, -25), h(5, -29), h(18, -21), h(24, -7), h(27, 2), h(22, 5), h(4, 5), h(-10, 7), h(-24, 13)], 0.4, 4, 3);
  form(helm, new Tone(0.75).op((x, y, t) => t * 0.55 + 0.62 * plate(swell((x - hx + 2) / 27, (y - hy + 10) / 24) - 0.1)), (x, y) => 1.25 + (x - hx) * 0.024 - (y - hy) * 0.01, { gap: 2.6, len: 26, line: 2.8, seed: 3 });
  line([h(-24, 4), h(-10, -8), h(8, -13), h(25, -5)], 1.8, INK, { a: 0.3, b: 0.1 }); line([h(-16, -14), h(-2, -26), h(14, -23)], 2.4, BONE, { a: 0.3, b: 0.5 });
  line([h(21, 0), h(12, -2), h(4, -1)], 3, INK, { a: 0, b: 0.6 });

  // the edge of the king's stroke found him: this is why the corner of the screen is losing ground
  for (const [x, y, l, w] of [[-34, 770, 46, 4.4], [-28, 782, 62, 3], [-42, 792, 30, 2.6]]) line([at(x, y), at(x - 7, y + l * 0.5), at(x - 9, y + l)], w, RED, { a: 0.1, b: 0.7 });
  spatter(at(-34, G - 26), 42, 26, RED, 4.2, 5, 1.2, 0.3);
};
