// The Night Hauler. A crowned rider on a pale horse drags the night across a burning evening by a fistful.
// frame(t) with t in [0,1) is one drawing of a seamless loop: STRIDES gallop strides, and every other motion closes with them.
import { type P, type Frame, sin, cos, abs, min, max, floor, hypot, round, PI, atan2, TAU, cap, mix, ease, mod, lerp, rnd, strokes, reset, put, trace, fill, curve, even, normals, ink, outline, shape, hatch, on, reach, track, limb, cut } from './ink.ts';
export const W = 1600, H = 900, STRIDES = 4, FRAMES = 72;
const INK = '#0c0a18', NIGHT = '#1d1b5e', BLUE = '#5b7cff', BONE = '#fff2d2', SHADE = '#a3a6e0', RED = '#ef3a1d', DEEP = '#8f0d22', GOLD = '#ffc42b', WINE = '#4a0a2a';
const G = 806, X0 = 850, S = 1010, DUTY = .24; // ground line, withers, stride length, share of the stride a hoof is down
const off = new Set<string>();
const wave = (p: number, at: number) => cos(TAU * (p - at));

// ---- the horse
type Horse = { F: Frame; R: Frame; p: number; neck: Frame; head: Frame; back: (u: number, y?: number) => P };
const pose = (p: number): Horse => {
  const yF = 17 * wave(p, .5), yR = 15 * wave(p, .17), gather = wave(p, .87), pitch = atan2(yF - yR, 238) * .9;
  const F: Frame = { o: [X0 + 4 * gather, G - 432 + yF], a: pitch }, R: Frame = { o: [X0 - 240 + 13 * gather, G - 338 + yR], a: pitch * .5 - .15 * gather };
  const nod = .1 * wave(p, .56) - .02, neck: Frame = { o: on(F, 30, 34), a: F.a * .4 + nod }, head: Frame = { o: on(neck, 158, -150), a: .78 + nod * .35 - .05 * wave(p, .68) };
  return { F, R, p, neck, head, back: (u, y = 0) => lerp(on(F, 0, y), on(R, 0, -92 + y), u) };
};
// fetlock tracks relative to the resting joint: phase since landing, x, height
const HIND = [[0, 122, 38], [.12, 1, 34], [.24, -120, 40], [.3, -158, 74], [.38, -160, 122], [.5, -88, 152], [.62, 22, 142], [.75, 116, 112], [.87, 168, 82], [.95, 152, 54]];
const FORE = [[0, 128, 38], [.12, 7, 33], [.24, -114, 40], [.31, -142, 86], [.42, -112, 158], [.55, -14, 176], [.68, 84, 162], [.8, 160, 130], [.9, 176, 82]];
const PAST = [[0, .62, .12], [.12, .95, 0], [.2, .35, -.1], [.25, -.5, -.9], [.33, -1.5, -1.9], [.5, -1.9, -2.2], [.65, -1.3, -1.6], [.8, -.1, -.4], [.93, .75, .35]]; // pastern lean and hoof pitch
const walk = (keys: number[][], q: number) => { const [x, y] = track(keys, q); return q < DUTY ? [mix(keys[0][1], keys[2][1], q / DUTY), y] : [x, y]; };
const hind = (h: Horse, start: number) => {
  const q = mod(h.p - start, 1), hip = on(h.R, 0, 0), [x, y] = walk(HIND, q), t: P = [X0 - 240 + x, G - y], L1 = 106, L2 = 128, L3 = 122, d = .3;
  const lx = L1 + L3 * cos(d), ly = L3 * sin(d), l = hypot(lx, ly), da = atan2(ly, lx), k = reach(hip, t, l, L2, 1), a = k.a1 - da;
  // femur and cannon swing together as one bone, the way the real tendons tie them
  const st: P = [hip[0] + cos(a) * L1, hip[1] + sin(a) * L1], b = atan2(k.e[1] - k.j[1], k.e[0] - k.j[0]), hk: P = [st[0] + cos(b) * L2, st[1] + sin(b) * L2], f: P = [hk[0] + cos(a + d) * L3, hk[1] + sin(a + d) * L3];
  return { J: [hip, st, hk, f], q };
};
const fore = (h: Horse, start: number) => {
  const q = mod(h.p - start, 1), [x, y] = walk(FORE, q), t: P = [X0 + 45 + x, G - y], rest = on(h.F, 44, 196), L1 = 126, L2 = 98;
  const e: P = [rest[0] + x * .3, rest[1] - .06 * abs(x)], dx = t[0] - e[0], down = q < DUTY ? 1 : q > .88 ? ease(.88, 1, q) : 1 - ease(DUTY, .34, q), want = t[1] - Math.sqrt(max(1, (.985 * (L1 + L2)) ** 2 - dx * dx));
  e[1] = mix(e[1], want, down * .9); const k = reach(e, t, L1, L2, 1); return { J: [e, k.j, k.e], q };
};
const HLEG = [[0, .12, 78, 66], [0, .5, 58, 74], [0, .92, 20, 66], [1, .28, 19, 38], [1, .55, 14, 21], [1, .84, 12, 16], [2, .0, 13, 21], [2, .2, 11, 13], [2, .55, 9, 10], [2, .84, 10, 12], [3, .02, 11, 15], [3, .5, 9, 10], [3, .96, 13, 12]];
const FLEG = [[0, .02, 34, 30], [0, .25, 27, 25], [0, .6, 17, 15], [0, .86, 14, 12], [1, .02, 15, 13], [1, .2, 11, 11], [1, .55, 9, 10], [1, .84, 10, 12], [2, .02, 11, 15], [2, .5, 9, 10], [2, .96, 13, 12]];
const inside = (p: P, c: P[]) => { let k = false; for (let i = 0, j = c.length - 1; i < c.length; j = i++) if (c[i][1] > p[1] !== c[j][1] > p[1] && p[0] < ((c[j][0] - c[i][0]) * (p[1] - c[i][1])) / (c[j][1] - c[i][1]) + c[i][0]) k = !k; return k; };
const leg = (J: P[], q: number, isHind: boolean, near: boolean, hide: P[] = []) => {
  const [lean, tip] = track(PAST, q), f = J[J.length - 1], a = PI / 2 - lean * .8, c: P = [f[0] + cos(a) * 34, f[1] + sin(a) * 34]; const sole = (y: number) => max(...[[-17, 20], [27, 20], [13, -7]].map((v) => v[0] * sin(-tip) + v[1] * cos(tip))) + y, floorY = G - (near ? 0 : 9), sink = sole(c[1]) - floorY; if (sink > 0) c[1] -= sink;
  const { front, back } = limb([...J, c], isHind ? HLEG : FLEG), hoof: Frame = { o: c, a: -tip }, flesh = near ? BONE : INK, line = near ? INK : RED;
  const FR = curve(front), BK = curve(back); let b0 = isHind ? 3 : 8; if (hide.length) { let k = 56; while (k > 12 && !inside(BK[k], hide)) k--; b0 = max(b0, k - 7); }
  const body = [...FR, ...BK.slice().reverse()]; fill(body, flesh);
  if (near) { // the side away from the light goes blue
    const k = FR.length, m = max(b0, floor(k * (isHind ? .2 : .1))), inner: P[] = []; for (let i = m; i < k; i++) inner.push(lerp(BK[i], FR[i], .46 * ease(m, m + 14, i) * (.8 + .2 * sin(i * .5)))); fill([...BK.slice(m), ...inner.reverse()], SHADE);
  }
  const hf = [on(hoof, -14, -5), on(hoof, 13, -7), on(hoof, 27, 20), on(hoof, -17, 20)]; fill(hf, INK); if (near) { ink([hf[1], lerp(hf[1], hf[2], .9)], 3.4, SHADE, { a: .2, b: .4, raw: true }); } else ink([hf[1], hf[2]], 3, RED, { raw: true });
  if (near) {
    ink(FR.slice(isHind ? 12 : 8), 6.2, line, { a: .22, b: .06, side: 1, belly: .1 }); ink(BK.slice(b0), 8, line, { a: .2, b: .06, side: -1, belly: .1 });
    // joints, tendons and feathering
    const s = isHind ? 40 : 40, along = (k: number, t: number) => lerp(BK[min(BK.length - 1, k)], FR[min(FR.length - 1, k)], t);
    ink([along(s + 16, .42), along(s + 26, .36), along(s + 38, .4)], 3.4, INK, { a: .3, b: .6 }); ink([along(s - 4, .75), along(s + 3, .5), along(s + 9, .62)], 3.6, INK, { a: .2, b: .7 });
    if (isHind) { ink([along(16, .86), along(24, .72), along(34, .6), along(44, .5)], 4.6, INK, { a: .35, b: .6 }); ink([along(max(b0 + 4, 34), .3), along(max(b0 + 10, 48), .3), along(max(b0 + 16, 60), .32)], 3.4, INK, { a: .3, b: .6 }); hatch(BK.slice(b0 + 10, b0 + 28), FR.slice(b0 + 10, b0 + 28), 6, 4, INK, { reach: .4, bow: .1, seed: 4 }); }
    else { ink([along(4, .7), along(14, .55), along(26, .52), along(36, .6)], 4, INK, { a: .4, b: .6 }); hatch(BK.slice(8, 32), FR.slice(8, 32), 8, 3.6, INK, { reach: .5, bow: .1, seed: 5 }); }
    const e = BK.length - 1; for (let i = 0; i < 4; i++) { const r = BK[e - 13 + i * 3], w = sin(TAU * (q * 1 + .1 * i)) * 5; ink([r, [r[0] - 11 - i, r[1] + 5 + w * .4], [r[0] - 21 - i * 2, r[1] + 13 + w]], 5, INK, { a: .05, b: .8 }); }
  } else { ink(FR.slice(isHind ? 26 : 14), 4, line, { a: .4, b: .3, side: 1 }); ink([on(hoof, 13, -7), on(hoof, 2, -4), on(hoof, -12, -5)], 3, RED); }
};
const under = (J: P[], isHind: boolean) => { const { front, back } = limb(J, (isHind ? HLEG : FLEG).filter((v) => v[0] < J.length - 1)); outline([...curve(front), ...curve(back).reverse()], 13, INK, .75, true); };
const hull = ({ F, R }: Horse) => curve([on(R, -64, -50), on(R, -30, -84), on(R, 22, -96), on(R, 70, -88), on(F, -100, 18), on(F, -40, 6), on(F, 6, 0), on(F, 60, 30), on(F, 106, 86), on(F, 117, 134), on(F, 96, 178), on(F, 40, 208), on(F, -20, 218), on(F, -90, 210), on(R, 96, 92), on(R, 54, 70), on(R, 10, 90), on(R, -56, 60), on(R, -76, 0)], true);
const torso = (h: Horse) => {
  const { F, R } = h, c = hull(h); fill(c, BONE);
  const belly = curve([on(F, 66, 196), on(F, 34, 209), on(F, -20, 218), on(F, -90, 210), on(R, 96, 92), on(R, 54, 72)]), lift = curve([on(F, 65, 194), on(F, 34, 182), on(F, -20, 172), on(F, -84, 170), on(R, 100, 54), on(R, 58, 40)]);
  fill([...belly, ...lift.slice().reverse()], SHADE); outline(c, 7.5, INK, .35, true);
  hatch(belly, lift, 26, 4.4, INK, { from: .12, to: .93, bow: .12, reach: .95, seed: 2 });
  for (let i = 0; i < 6; i++) { const x = -34 - i * 23, k = i / 5; ink([on(F, x + 14, 96 + k * 8), on(F, x - 2, 130), on(F, x - 4, 166 - k * 6), on(F, x + 8, 188 - k * 12)], 5.2 - k * 1.5, INK, { a: .35, b: .5 }); }
  ink([on(R, 78, 0), on(R, 70, 34), on(R, 62, 66)], 5, INK, { a: .5, b: .2 }); ink([on(R, 40, -70), on(R, 52, -46), on(R, 48, -22)], 4, INK, { a: .4, b: .7 });
};
const deltoid = (h: Horse, E: P) => { const { F } = h; return curve([on(F, -8, 26), on(F, 34, 48), on(F, 92, 104), lerp(on(F, 100, 142), E, .1), [E[0] + 36, E[1] - 34] as P, [E[0] + 31, E[1] + 20] as P, [E[0] - 26, E[1] + 20] as P, [E[0] - 44, E[1] - 26] as P, on(F, -30, 100)], true); };
const croup = (h: Horse, J: P[]) => { const { R } = h, st = J[1]; // hamstring grooves sweep from the pelvis into the gaskin
  ink([on(R, -38, -46), on(R, -55, -8), on(R, -48, 34), lerp(on(R, -26, 68), st, .12)], 5, INK, { a: .5, b: .55 });
  hatch(curve([on(R, -68, -42), on(R, -77, 0), on(R, -62, 50)]), curve([on(R, -36, -40), on(R, -50, 0), on(R, -40, 40)]), 14, 4.2, INK, { from: .1, to: .97, reach: .7, bow: -.14, seed: 6 }); hatch(curve([on(R, 76, 2), on(R, 68, 34), on(R, 58, 62)]), curve([on(R, 36, 2), on(R, 32, 28), on(R, 24, 50)]), 9, 4, INK, { reach: .8, bow: .12, seed: 7 }); };
const shoulder = (h: Horse, E: P) => { // the near shoulder rides over the ribs
  const { F } = h; fill(deltoid(h, E), BONE);
  const b = curve([on(F, -26, 60), on(F, -34, 104), [E[0] - 46, E[1] - 30], [E[0] - 32, E[1] + 8]]); ink(b, 6.6, INK, { a: .4, b: .15, side: -1 });
  ink([on(F, 84, 90), on(F, 68, 126), lerp(on(F, 50, 150), E, .3), [E[0] + 16, E[1] - 18]], 5, INK, { a: .3, b: .6 }); ink([on(F, 22, 58), on(F, 26, 92), on(F, 44, 122)], 4, INK, { a: .4, b: .7 });
  hatch(b.slice(2), curve([on(F, 20, 60), on(F, 14, 104), [E[0] - 4, E[1] - 30], [E[0] + 6, E[1] + 6]]).slice(2), 11, 4, INK, { reach: .62, bow: .1, seed: 8 });
};
const neckHead = (h: Horse) => {
  const { F, neck: N, head: K } = h, crest = curve([on(F, -34, 10), on(N, 20, -58), on(N, 74, -112), on(N, 126, -146), on(N, 160, -152)]), under = curve([on(K, 22, 72), on(N, 128, -44), on(N, 104, 0), on(F, 112, 72), on(F, 117, 124)]);
  fill([...crest, ...under], BONE); const dark = under.map((p, i) => lerp(p, crest[floor((1 - i / under.length) * (crest.length - 1))], .3 * sin(PI * min(1, i / under.length + .12)))); fill([...under, ...dark.slice().reverse()], SHADE);
  ink(crest, 5, INK, { a: .3, b: .1, side: 1 }); ink(under, 9, INK, { a: .08, b: .22, belly: .3 }); hatch(under, dark, 13, 4.2, INK, { from: .08, to: .8, bow: -.1, seed: 9 });
  ink([on(N, 128, -84), on(N, 92, -44), on(N, 66, 10), on(F, 74, 78)], 5, INK, { a: .4, b: .6 }); ink([on(N, 112, -104), on(N, 74, -66), on(N, 44, -10)], 3.6, INK, { a: .5, b: .7 });
  // head
  const ear = (dx: number, c: string) => { const e = [on(K, 6 + dx, 0), on(K, -8 + dx, -14), on(K, -34 + dx, -26), on(K, -46 + dx, -22), on(K, -30 + dx, -4), on(K, -8 + dx, 12)]; shape(e, c, 4.5, INK); }; ear(12, SHADE);
  const jaw = [on(K, -4, 4), on(K, 30, -8), on(K, 62, -5), on(K, 100, 2), on(K, 134, 3), on(K, 156, 12), on(K, 164, 26), on(K, 157, 38), on(K, 134, 41), on(K, 142, 52), on(K, 136, 62), on(K, 112, 58), on(K, 84, 60), on(K, 58, 76), on(K, 30, 80), on(K, 8, 58)];
  const c = curve(jaw, true); fill(c, BONE); const low = curve([on(K, 136, 60), on(K, 112, 57), on(K, 84, 59), on(K, 58, 75), on(K, 30, 79), on(K, 10, 60)]), hi = curve([on(K, 132, 52), on(K, 104, 44), on(K, 80, 44), on(K, 58, 54), on(K, 36, 56), on(K, 16, 44)]); fill([...low, ...hi.slice().reverse()], SHADE); outline(c, 6.4, INK, .5, true);
  ink([on(K, 157, 37), on(K, 134, 41), on(K, 112, 36)], 6.5, INK, { a: .1, b: .5 }); hatch(low.slice(18), hi.slice(18), 8, 3.4, INK, { bow: .1, seed: 11 }); ink([on(K, 60, 30), on(K, 92, 28), on(K, 118, 34)], 3.6, INK, { a: .4, b: .7 });
  fill(curve([on(K, 138, 14), on(K, 148, 12), on(K, 154, 22), on(K, 144, 26)], true), INK); ink([on(K, 130, 24), on(K, 134, 12), on(K, 146, 7)], 3.2, INK);
  // black face plate with a horned brow
  const plate = curve([on(K, 2, 10), on(K, 8, -8), on(K, 32, -15), on(K, 64, -12), on(K, 98, -5), on(K, 128, -2), on(K, 118, 10), on(K, 88, 12), on(K, 66, 26), on(K, 40, 32), on(K, 20, 26)], true); fill(plate, INK);
  for (const [x, l] of [[34, 62], [56, 40], [76, 26]]) { const s = [on(K, x - 8, -11), on(K, x - 10 - l * .32, -14 - l * .55), on(K, x - 12 - l * .9, -12 - l), on(K, x - l * .1, -14 - l * .42), on(K, x + 9, -9)]; fill(curve(s), INK); ink([s[4], s[3], s[2]], 4, GOLD, { a: .15, b: .5 }); }
  ink([on(K, 14, -6), on(K, 34, -10), on(K, 66, -7), on(K, 112, 1)], 3.6, BLUE, { a: .3, b: .5 }); ink([on(K, 70, 20), on(K, 92, 8), on(K, 116, 7)], 3, GOLD, { a: .3, b: .5 });
  fill(curve([on(K, 38, 12), on(K, 48, 5), on(K, 60, 9), on(K, 50, 18)], true), GOLD); fill(curve([on(K, 48, 6), on(K, 53, 11), on(K, 49, 17), on(K, 46, 11)], true), INK);
  ear(0, BONE); ink([on(K, -4, -2), on(K, -20, -12), on(K, -38, -20)], 5, INK, { a: .2, b: .7 });
  const ring = on(K, 118, 42); ink([on(K, 14, 22), on(K, 60, 44), ring], 5, INK, { a: .05, b: .05 }); ink([on(K, 100, 4), on(K, 106, 28), on(K, 100, 58)], 5.5, INK, { a: .05, b: .05 }); outline(Array.from({ length: 12 }, (_, i) => [ring[0] + cos(i / 12 * TAU) * 7, ring[1] + sin(i / 12 * TAU) * 7] as P), 4, GOLD, .8); return ring;
};
// A lock of hair: root, resting direction, length, and a wave that runs from root to tip once per stride.
const lock = (r: P, a: number, len: number, w: number, ph: number, amp: number, fillc: string, line: string, slow = 0) => {
  const spine: P[] = []; for (let i = 0; i <= 12; i++) { const s = i / 12, d = a + .22 * s, k = amp * s ** 1.1 * (sin(TAU * (ph - s * .72)) + .3 * sin(TAU * (slow - s * 1.3))); spine.push([r[0] + cos(d) * len * s - sin(d) * k * len, r[1] + sin(d) * len * s + cos(d) * k * len]); }
  const c = curve(spine, false, 5), N = normals(c), n = c.length - 1, side = (g: number) => c.map((p, i) => { const s = i / n, h = w * g * (sin(PI * min(1, s * .9 + .1) ** .7) * .5) * (1 - s ** 3); return [p[0] + N[i][0] * h, p[1] + N[i][1] * h] as P; });
  const A = side(1), B = side(-1); fill([...A, ...B.slice().reverse()], fillc); ink(A, 4, line, { a: .15, b: .4, side: 1 }); ink(B, 6, line, { a: .15, b: .4, side: -1 }); ink(side(.25).slice(4), 3, line, { a: .3, b: .7 });
};
const mane = (h: Horse, t: number) => {
  const { neck: N, head: K, F } = h, n = 11; for (let i = 0; i < n; i++) { const u = i / (n - 1), r = curve([on(F, -24, 12), on(N, 26, -56), on(N, 78, -108), on(N, 128, -140), on(N, 160, -146)])[round(u * 40)]; lock(r, PI + .42 - u * .12 + .1 * rnd(i, 3) , 92 + 46 * rnd(i, 1) + 24 * u, 26 + 12 * rnd(i, 2), h.p - .2 - .03 * i, .2, BONE, INK, t * 2 + i * .17); }
  lock(on(K, 6, -4), .78 - PI + .5, 62, 20, h.p - .1, .16, BONE, INK, t * 2);
};
const tail = (h: Horse, t: number) => {
  const r = on(h.R, -62, -44); for (let i = 0; i < 8; i++) { const k = [0, 7, 1, 6, 2, 5, 3, 4][i]; lock([r[0] + 6, r[1] + k * 2.4], PI - .3 - .1 * wave(h.p, .3) - (k - 3) * .085, 250 + 46 * rnd(k, 7) - abs(k - 3.5) * 12, 46, h.p - .36 - .028 * k, .16, k % 3 === 1 ? SHADE : BONE, INK, t * 3 + k * .13); }
};

// ---- the rider
const sub = (a: P[], u: number, v: number) => a.slice(floor(u * (a.length - 1)), floor(v * (a.length - 1)) + 1);
const STEEL = '#323ab4';
const plate = (J: P[], st: number[][], over = false) => { // one armoured limb piece
  const { front, back } = limb(J, st), A = curve(front), B = curve(back), c = [...A, ...B.slice().reverse()]; fill(c, STEEL); fill([...B, ...B.map((p, i) => lerp(p, A[i], .5 + .1 * sin(i * .4))).reverse()], INK);
  outline(c, 6, INK, .5, true); ink(sub(A.map((p, i) => lerp(p, B[i], .2)), .15, .8), 4, BONE, { a: .3, b: .6 }); return { A, B };
};
type Rider = { hip: P; lean: number; N: P; body: Frame; fist: P; sh: P; elbow: P };
const riderPose = (h: Horse, t: number): Rider => {
  const p = h.p, seat = h.back(.27, -8), hip: P = [seat[0] + 3 * wave(p, .3), seat[1] - 22 - 8 * wave(p, .62)], tug = .5 + .5 * wave(p, .66), lean = .4 + .09 * wave(p, .52) - .07 * tug, N: P = [hip[0] + sin(lean) * 142, hip[1] - cos(lean) * 142], body: Frame = { o: hip, a: lean };
  const sh = on(body, -10, -122), fist: P = [sh[0] - 132 - 9 * tug + 5 * wave(p, .1), sh[1] - 48 + 12 * wave(p, .78)]; return { hip, lean, N, body, fist, sh, elbow: reach(sh, fist, 80, 78, 1).j };
};
const legOf = (h: Horse, r: Rider, near: boolean) => {
  const foot = h.back(.2, 0); foot[1] += 196 + 5 * wave(h.p, .7); foot[0] += 2; const k = reach(r.hip, foot, 124, 118, 1), toe: Frame = { o: k.e, a: .22 + .12 * wave(h.p, .6) }; if (!near) return;
  const knee = k.j, shoe = [on(toe, -16, -8), on(toe, 10, -10), on(toe, 34, 6), on(toe, 64, 16), on(toe, 30, 20), on(toe, 4, 18), on(toe, -16, 20)]; shape(shoe, STEEL, 6, INK, .6); fill(curve([on(toe, -14, 8), on(toe, 12, 8), on(toe, 40, 14), on(toe, 30, 19), on(toe, 4, 17), on(toe, -14, 18)], true), INK); ink([on(toe, 6, -5), on(toe, 28, 6), on(toe, 50, 14)], 3, BONE);
  ink([on(toe, -22, 2), on(toe, -40, 6), on(toe, -52, 2)], 7, INK, { a: .05, b: .5 }); // spur
  outline(curve([on(toe, -8, 20), on(toe, 26, 22), on(toe, 18, -26), on(toe, 6, -40), on(toe, -6, -24)], true), 5, GOLD, .7, true);
  plate([knee, k.e], [[0, 0, 20, 18], [0, .2, 20, 24], [0, .45, 16, 25], [0, .75, 12, 14], [0, 1, 13, 13]]); plate([r.hip, knee], [[0, 0, 34, 30], [0, .3, 33, 30], [0, .7, 25, 22], [0, 1, 20, 18]]);
  const kn: Frame = { o: knee, a: -.25 }, cop = [on(kn, -20, -18), on(kn, 6, -25), on(kn, 30, -12), on(kn, 54, -2), on(kn, 28, 10), on(kn, 8, 24), on(kn, -16, 18)]; shape(cop, INK, 0, INK); ink([on(kn, -10, -14), on(kn, 8, -19), on(kn, 28, -8), on(kn, 48, -2)], 4.5, GOLD, { a: .3, b: .4 }); ink([on(kn, -8, -2), on(kn, 8, -6), on(kn, 22, 0)], 3.4, BLUE);
};
const skirt = (h: Horse, r: Rider, t: number) => { // torn surcoat over the croup
  const n = 6; for (let i = 0; i < n; i++) { const k = i / (n - 1), root = on(r.body, 26 - 52 * k, 4 + 6 * k), a = mix(1.95, 2.95, k) + .12 * wave(h.p, .35 + .05 * i), len = mix(112, 176, k), sp: P[] = [];
    for (let j = 0; j <= 9; j++) { const s = j / 9, q = .15 * s * sin(TAU * (h.p - .15 - s * .6 - .07 * i)) * len; sp.push([root[0] + cos(a) * len * s - sin(a) * q, root[1] + sin(a) * len * s + cos(a) * q]); }
    const c = curve(sp, false, 5), N = normals(c), m = c.length - 1, e = (g: number) => c.map((p, j) => { const s = j / m, w = (15 + 26 * s) * (1 - .5 * s ** 5) * g; return [p[0] + N[j][0] * w, p[1] + N[j][1] * w] as P; }), A = e(1), B = e(-1), ax = c[m], back = c[m - 6], far = (p: P, k: number): P => [p[0] + (ax[0] - back[0]) * k, p[1] + (ax[1] - back[1]) * k], tips = [far(A[m], 1.1 + .5 * rnd(i, 4)), lerp(A[m], ax, .55), far(ax, 1.5 + .8 * rnd(i, 5)), lerp(B[m], ax, .45), far(B[m], .7 + .8 * rnd(i, 6))];
    fill([...A, ...tips, ...B.slice().reverse()], DEEP); fill([...A, tips[0], tips[1], ...e(.55).reverse()], INK); ink([...A, tips[0]], 5, INK, { a: .1, b: .06, raw: true }); ink([...B, tips[4]], 6, INK, { a: .1, b: .06, raw: true }); ink(tips.slice(0, 3), 4.5, INK, { a: .1, b: .1, raw: true }); ink(tips.slice(2), 4.5, INK, { a: .1, b: .1, raw: true }); ink(e(-.35), 3.6, RED, { a: .3, b: .5 }); ink(e(0), 3.4, INK, { a: .5, b: .3 }); }
};
const saddle = (h: Horse) => {
  const c = [h.back(-.1, -4), h.back(.08, 2), h.back(.3, 0), h.back(.52, -18), h.back(.58, 4), h.back(.52, 78), h.back(.28, 96), h.back(.04, 88), h.back(-.1, 44)]; shape(c, DEEP, 7, INK, .5); const hem = curve([h.back(.5, 66), h.back(.28, 83), h.back(.06, 76), h.back(-.05, 42)]); ink(hem, 5, GOLD, { a: .05, b: .05, belly: 0 });
};
const helm = (r: Rider, h: Horse) => {
  const K: Frame = { o: r.N, a: .16 + .1 * wave(h.p, .6) }, dome = [on(K, -22, 12), on(K, -31, -20), on(K, -24, -52), on(K, 0, -68), on(K, 26, -58), on(K, 38, -40), on(K, 66, -12), on(K, 42, -2), on(K, 30, 16), on(K, 4, 22)];
  const spires = [[-26, -44, -74, -92, 8], [-15, -56, -56, -134, 9], [1, -62, -30, -164, 10], [16, -60, 0, -138, 9], [30, -52, 26, -104, 8]]; // crown of raked thorns
  for (const [x, y, u, v, w] of spires) { const a = on(K, x, y), b = on(K, u, v), l = hypot(b[0] - a[0], b[1] - a[1]), n: P = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], at = (s: number, g: number): P => { const q = lerp(a, b, s), bow = -6 * sin(PI * s); return [q[0] + n[0] * (g + bow), q[1] + n[1] * (g + bow)]; }; const A = [at(-.1, w), at(.3, w * .7), at(.7, w * .35), at(1, 0)], B = [at(-.1, -w), at(.3, -w * .7), at(.7, -w * .35), at(1, 0)]; const c = [...curve(A), ...curve(B).reverse()]; fill(c, GOLD); fill([...curve(B), ...curve([at(-.1, 0), at(.3, 0), at(.7, 0), at(1, 0)]).reverse()], INK); ink(A, 5, INK, { a: .02, b: .2 }); ink(B, 5, INK, { a: .02, b: .2 }); }
  shape(dome, STEEL, 7, INK, .6); const D = curve(dome, true); fill(curve([on(K, -22, 12), on(K, -30, -20), on(K, -23, -50), on(K, -8, -44), on(K, -8, -18), on(K, 12, -4), on(K, 34, 2), on(K, 28, 16), on(K, 4, 21)], true), INK);
  ink([on(K, -27, -40), on(K, -4, -50), on(K, 24, -46), on(K, 38, -38)], 8, GOLD, { a: .05, b: .1, belly: 0 }); fill(curve([on(K, 8, -30), on(K, 34, -28), on(K, 52, -18), on(K, 30, -19)], true), INK); fill([on(K, 16, -26), on(K, 36, -25), on(K, 44, -20), on(K, 28, -21)], GOLD);
  ink([on(K, 42, -34), on(K, 54, -22), on(K, 62, -13)], 4, BONE, { a: .2, b: .4 }); for (let i = 0; i < 3; i++) ink([on(K, 26 + i * 8, -10), on(K, 24 + i * 7, 0)], 3.4, INK, { raw: true }); ink([on(K, -6, -60), on(K, 10, -62), on(K, 24, -55)], 3.6, BONE);
};
const riderBody = (h: Horse, r: Rider) => {
  const B = r.body, c = [on(B, -24, 6), on(B, -30, -30), on(B, -40, -86), on(B, -36, -126), on(B, -10, -146), on(B, 18, -138), on(B, 38, -108), on(B, 38, -66), on(B, 24, -28), on(B, 28, 8)]; shape(c, STEEL, 7, INK, .5);
  fill(curve([on(B, -23, 4), on(B, -29, -30), on(B, -39, -86), on(B, -35, -124), on(B, -12, -120), on(B, -6, -84), on(B, 2, -50), on(B, 2, 4)], true), INK); ink([on(B, 26, -122), on(B, 34, -100), on(B, 34, -72), on(B, 24, -42)], 4.4, BONE, { a: .3, b: .6 });
  for (let i = 0; i < 3; i++) ink([on(B, 27 - i, -36 + i * 13), on(B, 8, -28 + i * 13), on(B, -14, -30 + i * 13)], 4.5, i % 2 ? BLUE : INK, { a: .1, b: .6 }); ink([on(B, -26, 6), on(B, 0, 13), on(B, 29, 6)], 11, GOLD, { a: .05, b: .05, belly: 0 }); ink([on(B, -26, 12), on(B, 0, 19), on(B, 29, 12)], 4.5, INK, { a: .05, b: .05 });
};
const haulArm = (r: Rider) => {
  plate([r.elbow, r.fist], [[0, 0, 15, 15], [0, .3, 18, 17], [0, .7, 13, 13], [0, 1, 11, 11]], true); plate([r.sh, r.elbow], [[0, 0, 20, 20], [0, .4, 19, 18], [0, 1, 14, 14]], true);
  const e = r.elbow; shape([[e[0] - 16, e[1] - 8], [e[0] + 6, e[1] - 16], [e[0] + 18, e[1] + 2], [e[0] + 2, e[1] + 18], [e[0] - 12, e[1] + 34], [e[0] - 14, e[1] + 14]], GOLD, 6, INK, .6);
  const s: Frame = { o: r.sh, a: r.lean - .3 }; for (let i = 2; i >= 0; i--) { const d = i * 13; shape([on(s, -34 - d * .3, -8 + d), on(s, -14, -30 + d), on(s, 14, -28 + d), on(s, 28, -4 + d), on(s, 12, 6 + d), on(s, -16, 10 + d)], i === 0 ? STEEL : INK, 5.5, INK, .7); ink([on(s, -24, -10 + d), on(s, -8, -22 + d), on(s, 14, -20 + d)], 4, i ? BLUE : BONE, { a: .3, b: .4 }); }
};
const fist = (r: Rider) => { const a = atan2(r.fist[1] - r.elbow[1], r.fist[0] - r.elbow[0]), K: Frame = { o: r.fist, a };
  shape([on(K, -20, -17), on(K, -2, -19), on(K, -2, 19), on(K, -20, 17)], GOLD, 5.5, INK, .7); shape([on(K, 0, -17), on(K, 16, -22), on(K, 31, -13), on(K, 32, 6), on(K, 22, 18), on(K, 2, 16)], STEEL, 6, INK, .7);
  for (let i = 0; i < 4; i++) { const y = -15 + i * 9; shape([on(K, 14, y - 5), on(K, 29, y - 5), on(K, 35, y), on(K, 28, y + 5), on(K, 14, y + 5)], i % 2 ? STEEL : SHADE, 3.8, INK, .7); } ink([on(K, 4, 12), on(K, 16, 14), on(K, 27, 8)], 8, INK, { a: .1, b: .2 }); };
const reins = (h: Horse, r: Rider, ring: P, t: number) => {
  const hand = on(h.F, 58, -74); hand[1] += 6 * wave(h.p, .6); const s2 = on(r.body, 22, -116), k = reach(s2, hand, 82, 74, -1); plate([s2, k.j], [[0, 0, 17, 17], [0, .5, 16, 16], [0, 1, 13, 13]]); plate([k.j, hand], [[0, 0, 14, 14], [0, .4, 15, 14], [0, 1, 10, 10]]);
  for (const g of [0, 1]) { const sag = 26 + 9 * wave(h.p, .7) + g * 16, m = lerp(hand, ring, .5); ink([hand, [m[0] - 24, m[1] + sag], ring], 6 - g, INK, { a: .03, b: .03, belly: 0 }); }
  shape([[hand[0] - 10, hand[1] - 13], [hand[0] + 10, hand[1] - 14], [hand[0] + 18, hand[1] - 2], [hand[0] + 12, hand[1] + 12], [hand[0] - 8, hand[1] + 12]], STEEL, 6, INK, .7); for (let i = 0; i < 3; i++) ink([[hand[0] + 17 - i, hand[1] - 5 + i * 6], [hand[0] + 6, hand[1] - 5 + i * 6], [hand[0] - 1, hand[1] - 2 + i * 5]], 3.4, INK, { a: .05, b: .6 }); ink([[hand[0] - 6, hand[1] - 9], [hand[0] + 4, hand[1] - 10], [hand[0] + 13, hand[1] - 6]], 3.6, BONE);
};
const tack = (h: Horse) => { const { F, R } = h, a = curve([h.back(-.08, 40), on(F, 50, 84), on(F, 88, 110), on(F, 110, 122)]); ink(a, 11, INK, { a: .02, b: .1, belly: 0 }); ink(a, 3, GOLD, { a: .1, b: .1 }); for (let i = 0; i < 4; i++) { const p = a[6 + i * 7], q: P = [p[0] - 4, p[1] + 24 + 3 * wave(h.p, .8 + .04 * i)]; shape([[p[0] - 6, p[1] + 3], [p[0] + 6, p[1] + 3], [q[0] + 8, q[1] - 6], q, [q[0] - 8, q[1] - 6]], GOLD, 4, INK, .7); }
  const b = curve([h.back(.56, 16), on(R, 20, -58), on(R, -30, -52), on(R, -66, -40)]); ink(b, 9, INK, { a: .02, b: .05, belly: 0 }); ink(b, 2.6, GOLD, { a: .1, b: .1 }); };

// ---- the night, held at one point and streaming off the left of the page
type Cloth = (s: number, v: number) => P;
const cloth = (Q: P, t: number): Cloth => (s, v) => {
  const n = STRIDES * t, grow = s ** .85, top = Q[1] - 470 * s ** .62 - 40 * s, bot = Q[1] + 30 * s ** .5 + 960 * s ** 1.8, x = Q[0] - 1010 * s;
  const w = 64 * grow * sin(TAU * (n - 1.55 * s - .3 * v)) + 20 * grow * sin(TAU * (n * .5 + .2 - 2.3 * s + .55 * v)) + 9 * grow * sin(TAU * (2 * n - 4.2 * s + v));
  return [x + 24 * grow * cos(TAU * (n - 1.55 * s - .3 * v)), mix(top, bot, v) + w * (.55 + .45 * v)];
};
const night = (C: Cloth, Q: P, t: number) => {
  const n = 60, line = (v: number, a = 0, b = 1, m = n) => Array.from({ length: m + 1 }, (_, i) => C(mix(a, b, i / m), v)), topE = line(0), nS = STRIDES * t;
  // torn hem
  const hem: P[] = [], HM = 160, base = line(1, 0, 1, HM), N = normals(base); for (let i = 0; i <= HM; i++) { const s = i / HM, p = base[i]; hem.push(p); if (i > 16 && i < HM - 6 && rnd(i, 55) < .2) { const wide = 2 + floor(rnd(i, 56) * 4), l = (26 + 120 * rnd(i, 5) ** 1.7) * min(1, .2 + s * 1.6), f = sin(TAU * (nS - 1.55 * s - .55)), O = N[i], q = (a: number, b: number): P => [p[0] - O[1] * a * l + O[0] * b * l, p[1] + O[0] * a * l + O[1] * b * l], tip = q(1.15, .16 + .2 * f); hem.push(...curve([p, q(.4, .1 + .05 * f), tip], false, 6), ...curve([tip, q(.62, -.02 + .05 * f), base[i + wide]], false, 6)); i += wide; } }
  fill([...topE, ...hem.slice().reverse()], INK); ink(hem, 5, BLUE, { a: .1, b: .02, raw: true, belly: 0, seed: 3 }); ink(topE, 5, BLUE, { a: .1, b: .05, belly: 0 });
  // lit planes ride the wave down each fold
  const folds = 15; for (let i = 0; i < folds; i++) {
    const v = cap((i + .55 + .3 * (rnd(i, 1) - .5)) / folds), a = .03 + .22 * rnd(i, 2) ** 2, b = .62 + .38 * rnd(i, 3), L: P[] = [], M: P[] = [], m = 54;
    for (let j = 0; j <= m; j++) { const s = mix(a, b, j / m), lit = .5 + .5 * sin(TAU * (nS - 1.55 * s - .3 * v + .3 + .09 * i)), k = sin(PI * (j / m)) ** .6, wd = (.012 + .04 * lit ** 1.5) * k * (i % 3 === 1 ? .55 : 1); L.push(C(s, v)); M.push(C(s, v + wd)); }
    fill([...L, ...M.slice().reverse()], NIGHT); ink(L, 6.6, BLUE, { a: .35, b: .5, seed: i, raw: true }); if (i % 2) ink(M.slice(8, 44), 3, BLUE, { a: .4, b: .6, raw: true });
    if (i % 2 === 0) ink(line(v + .032, a + .02, a + .3, 24), 3, BLUE, { a: .1, b: .8, raw: true });
  }
  // stars and the moon are stitched on, so they bend with the folds
  const star = (s: number, v: number, r: number, c: string) => { const o = C(s, v), pts: P[] = []; for (let i = 0; i < 8; i++) { const a = i * PI / 4 - PI / 2, q = i % 2 ? r * .24 : i % 4 ? r * .62 : r; pts.push([o[0] + cos(a) * q, o[1] + sin(a) * q]); } fill(pts, c); };
  for (let i = 0; i < 74; i++) { const s = .1 + .88 * rnd(i, 21) ** .8, v = .03 + .94 * rnd(i, 22); if (hypot((s - .405) * 1010, (v - .6) * 560) < 128) continue; const big = rnd(i, 23); star(s, v, (big > .86 ? 21 : big > .55 ? 10 : 5.5) * (.55 + .6 * s), big > .8 ? GOLD : BONE); }
  const mo = (x: number, y: number) => C(.405 - x / 1010, .6 + y / 560), arc = (r: number, ox: number, oy: number, a0: number, a1: number, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n); return [ox + cos(a) * r, oy + sin(a) * r] as P; });
  // a sleeping crescent, its inner edge cut as a face
  const rim = arc(104, 0, 0, .8, TAU - .82, 48), face = curve([[71, -76], [34, -76], [2, -62], [-18, -42], [-14, -26], [-20, -16], [4, 6], [2, 12], [-14, 15], [-8, 24], [-13, 29], [-7, 36], [-14, 45], [-2, 60], [30, 72], [70, 76]] as P[]), M = [...rim, ...face].map((p) => mo(...p)), at = (p: P[]) => p.map((q) => mo(...q)); fill(M, BONE);
  const belly = arc(103, 0, 0, 1.0, TAU - 1.15, 44), inner = arc(80, 7, 2, 1.1, TAU - 1.2, 44); hatch(at(belly), at(inner), 34, 5, INK, { bow: .1, seed: 31 }); outline(M, 7, INK, .6, true);
  ink(at([[-46, -22], [-36, -14], [-25, -18]]), 5.5, INK, { a: .2, b: .3 }); ink(at([[-50, -33], [-38, -40], [-24, -36]]), 4, INK, { a: .3, b: .3 }); ink(at([[-13, 30], [-24, 30], [-32, 25]]), 4, INK, { a: .1, b: .6 }); ink(at([[-4, 10], [-12, 4], [-20, 12]]), 3.4, INK, { b: .6 }); ink(at([[-52, 2], [-44, 20], [-46, 38]]), 3.6, INK, { a: .4, b: .6 });
};
const cuff = (r: Rider, t: number) => { // the cloth that spills out of the fist
  const p = STRIDES * t, tip = (a: number, k: number): P => [r.fist[0] + cos(a) * k, r.fist[1] + sin(a) * k], q: P[] = [tip(2.4, 16)], n = 24; for (let i = 0; i <= n; i++) { const u = i / n, a = mix(-2.2, .15, u) + .1 * sin(TAU * (p - .1)); q.push(tip(a, 34 + 13 * abs(sin(u * PI * 3.5 + .3)) + 5 * sin(TAU * (p - .3 - u * .5)))); } q.push(tip(1, 14)); shape(q, INK, 4, BLUE, .5);
  for (let i = 0; i < 4; i++) { const a = mix(-1.95, -.15, i / 3) + .1 * sin(TAU * (p - .1)); ink([tip(a, 12), tip(a + .1, 26), tip(a, 39)], 5, BLUE, { a: .4, b: .5 }); }
};

// ---- the evening
const SUN: P = [1398, 646], dusk = (t: number) => 432 + 16 * sin(TAU * (STRIDES * t + .2)), LEAN: P = [-.96, .28]; // where the shadow of the night falls on the land
const sky = (t: number) => {
  fill([[0, 0], [W, 0], [W, H], [0, H]], RED); const n = 120, m = 5, c = (r: number, a: number): P => [SUN[0] + cos(a) * r, SUN[1] + sin(a) * r];
  for (let i = 0; i < n; i++) { const a = PI * .97 + ((i + t * m) / n) * TAU; if (sin(a) > .12) continue; const k = i % m, r0 = [430, 760, 560, 880, 660][k], w = (TAU / n) * [.38, .3, .36, .28, .33][k]; fill([c(r0, a), c(r0 + 260, a + w * .5), c(r0 + 700, a + w), c(1900, a + w * 1.25), c(1900, a - w * 1.25), c(r0 + 700, a - w), c(r0 + 260, a - w * .5)], DEEP); }
  for (let i = 0; i < 40; i++) { const a = ((i + t * 2) / 40) * TAU; if (sin(a) > .2) continue; const long = i % 2 === 0, r0 = 194, r1 = long ? 330 : 256, w = .03; fill([c(r0, a - w), c(r0, a + w), c(mix(r0, r1, .5), a + w * .45), c(r1, a), c(mix(r0, r1, .5), a - w * .45)], GOLD); }
  // a weary sun that has seen what is coming
  const disc = Array.from({ length: 72 }, (_, i) => c(174, (i / 72) * TAU)); fill(disc, GOLD); const X = (x: number, y: number): P => [SUN[0] + x, SUN[1] + y], arc = (r: number, a: number, b: number) => Array.from({ length: 24 }, (_, i) => c(r, mix(a, b, i / 23)));
  hatch(arc(172, -.75, .5), arc(120, -.7, .45), 20, 6, INK, { bow: .08, seed: 41 }); hatch(arc(172, -2.7, -.8), arc(154, -2.7, -.8), 26, 4, INK, { seed: 42 }); outline(disc, 9, INK, .7, true);
  for (const [x, f] of [[-88, 1], [20, .94]]) { const E = (u: number, v: number) => X(x + u * f, -44 + v); fill(curve([E(-37, 5), E(-20, -5), E(6, -7), E(35, 5), E(14, 14), E(-14, 15)], true), BONE); fill(curve([E(-30, 3), E(-22, -8), E(-8, -8), E(-6, 7), E(-16, 13), E(-27, 10)], true), INK); fill([E(-23, -1), E(-18, -2), E(-19, 3)], BONE);
    ink([E(-46, 9), E(-22, -8), E(8, -10), E(44, 7)], 13, INK, { a: .25, b: .3 }); ink([E(-32, 12), E(-8, 18), E(18, 14), E(36, 5)], 4, INK, { a: .3, b: .4 }); ink([E(-36, 22), E(-8, 32), E(26, 22)], 4.6, INK, { a: .4, b: .5 }); ink([E(-26, 34), E(-4, 41), E(20, 35)], 3.4, INK, { a: .4, b: .5 }); ink([E(-40, -8), E(-14, -23), E(14, -22), E(38, -8)], 4.4, INK, { a: .4, b: .5 }); }
  ink([X(-140, -70), X(-114, -92), X(-74, -98), X(-46, -90)], 15, INK, { a: .6, b: .25 }); ink([X(-4, -90), X(20, -100), X(60, -94), X(92, -70)], 15, INK, { a: .25, b: .6 }); ink([X(-32, -94), X(-28, -74), X(-31, -56)], 4.6, INK, { a: .4, b: .5 }); ink([X(-14, -92), X(-18, -76), X(-16, -60)], 4, INK, { a: .4, b: .5 });
  ink([X(-34, -52), X(-36, -22), X(-58, 18), X(-50, 32), X(-30, 28)], 8, INK, { a: .4, b: .3 }); ink([X(-10, 32), X(0, 22), X(-4, 10)], 5, INK, { a: .2, b: .5 }); hatch([X(-34, -40), X(-35, -14), X(-50, 12)], [X(-10, -40), X(-8, -14), X(-18, 14)], 9, 4, INK, { reach: .8, bow: -.12, seed: 44 });
  ink([X(-84, 14), X(-92, 42), X(-84, 74)], 5.4, INK, { a: .4, b: .5 }); ink([X(28, 12), X(42, 38), X(38, 70)], 5.4, INK, { a: .4, b: .5 }); hatch([X(-92, 26), X(-93, 48), X(-86, 72)], [X(-128, 14), X(-126, 38), X(-114, 60)], 8, 4.4, INK, { bow: .1, seed: 45 }); hatch([X(36, 26), X(43, 46), X(40, 68)], [X(78, 12), X(82, 36), X(76, 58)], 8, 4.4, INK, { bow: -.1, seed: 46 });
  ink([X(-74, 64), X(-46, 57), X(-32, 60), X(-14, 56), X(18, 66)], 8, INK, { a: .3, b: .4 }); ink([X(-52, 76), X(-30, 80), X(-8, 76)], 4.6, INK, { a: .4, b: .5 });
};
type Part = { p: P[]; roof?: boolean; hole?: boolean; line?: boolean };
const house = (k: number): Part[] => { // parts in local units, base at 0, y up
  const r = (n: number) => rnd(k, n, 77), kind = [0, 1, 0, 2, 0, 3, 0, 1, 4, 0, 2, 0][k % 12], o: Part[] = [], box = (x: number, y: number, w: number, h: number, extra = {}) => o.push({ p: [[x, y], [x, y + h], [x + w, y + h], [x + w, y]], ...extra }), win = (x: number, y: number, w: number, h: number) => o.push({ p: [[x, y], [x, y + h * .6], [x + w / 2, y + h], [x + w, y + h * .6], [x + w, y]], hole: true });
  const roof = (x: number, y: number, w: number, h: number, bend = .12) => { o.push({ p: [[x - 7, y - 4], [x + w * (.25 + bend), y + h * .42], [x + w / 2, y + h], [x + w * (.75 - bend), y + h * .42], [x + w + 7, y - 4]], roof: true }); };
  if (kind === 0) { const w = 58 + 34 * r(1), h = 34 + 34 * r(2); box(-w / 2, -30, w, h + 30); roof(-w / 2, h, w, 44 + 34 * r(3), .02); box(w * .2, h + 16, 10, 40 + 12 * r(4)); win(-w * .32, h * .3, 11, 20); win(w * .1, h * .3, 11, 20); if (r(5) > .4) win(-6, h + 7, 11, 17); }
  if (kind === 1) { const h = 104 + 40 * r(1); box(-17, -30, 34, h + 30); roof(-17, h, 34, 96 + 30 * r(2), .07); win(-6, h - 34, 12, 26); win(-6, h - 84, 12, 24); box(17, -30, 62, 74); roof(17, 44, 62, 40, .02); win(30, 12, 11, 22); win(52, 12, 11, 22); }
  if (kind === 2) { const h = 84 + 30 * r(1), w = 52; box(-w / 2, -30, w, h + 30); for (let i = 0; i < 3; i++) box(-w / 2 - 5 + i * 24, h, 14, 15); box(-w / 2 - 5, h - 8, w + 10, 9); win(-14, h - 44, 11, 23); win(6, h - 78, 11, 23); }
  if (kind === 3) { for (const s of [-1, 1]) { box(s * 46 - 17, -30, 34, 170); roof(s * 46 - 17, 140, 34, 108, .07); win(s * 46 - 6, 94, 12, 32); win(s * 46 - 6, 40, 12, 28); } box(-30, -30, 60, 132); roof(-30, 102, 60, 46, .02); o.push({ p: Array.from({ length: 12 }, (_, i) => [cos(i / 12 * TAU) * 17, 74 + sin(i / 12 * TAU) * 17] as P), hole: true }); win(-9, -10, 18, 44); box(63, -30, 110, 92); roof(63, 62, 110, 44, .02); for (let i = 0; i < 4; i++) win(76 + i * 25, 14, 11, 32); }
  if (kind === 4) { box(-4, -30, 7, 150); o.push({ p: [[-4, 112], [-4, 120], [58, 120], [58, 112]] }); o.push({ p: [[3, 88], [3, 96], [28, 114], [34, 112]] }); o.push({ p: [[52, 112], [52, 80], [54, 80], [54, 112]] }); box(46, 52, 14, 28); } // the gallows on the hill, its cage empty
  return o;
};
const land = (t: number) => {
  const PER = 1800, N = 24, X = dusk(t), clip = (p: P[], c: string, d: string) => { const lo = min(...p.map((q) => q[0])), hi = max(...p.map((q) => q[0])); if (hi < -20 || lo > W + 20) return; const o: P = [X, 740]; if (lo > X + 80) fill(p, d); else { fill(cut(p, o, [-LEAN[0], -LEAN[1]]), d); fill(cut(p, o, LEAN), c); } };
  const dark = (p: P) => (p[0] - X) * LEAN[0] + (p[1] - 740) * LEAN[1] > 0;
  // far hills
  for (const [y, amp, sp, k] of [[748, 26, 900, 1]]) { const top: P[] = []; for (let i = 0; i <= 80; i++) { const x = i * 20.25, u = (x + sp * t) / 900; top.push([x, y - amp * (sin(TAU * u * 1 + k) + .5 * sin(TAU * u * 3 + 1) + .25 * sin(TAU * u * 5))]); } clip([...top, [W + 20, H], [0, H]], NIGHT, DEEP); ink(top.filter((p) => p[0] > X + 20), 4, INK, { a: .02, b: .02, raw: true }); }
  for (let i = 0; i < N; i++) {
    const bx = i * 75 + 30 * (rnd(i, 71) - .5), x = mod(bx - PER * t, PER) - 150, f = rnd(i, 72) < .5 ? -1 : 1, sc = .7 + .26 * rnd(i, 73), by = 792 - 10 * rnd(i, 74), at = (q: P): P => [x + q[0] * f * sc, by - q[1] * sc]; if (x < -260 || x > W + 220) continue;
    for (const part of house(i)) { const p = part.p.map(at), mid = p[2]; if (part.hole) { const lit = dark([p[0][0], 740]) && p[0][0] < X - 26 - 90 * rnd(i, part.p[0][0]); fill(p, lit ? GOLD : INK); if (lit) outline(f > 0 ? p : p.slice().reverse(), 3, INK, .8, true); continue; }
      clip(p, INK, WINE); const dk = dark(p[0]), L = p.length; const rt = f > 0 ? [p[L - 2], p[L - 1]] : [p[1], p[0]], lf = f > 0 ? [p[0], p[1]] : [p[L - 1], p[L - 2]];
      if (part.roof) { const R2 = f > 0 ? [p[2], p[3], p[4]] : [p[2], p[1], p[0]], L2 = f > 0 ? [p[2], p[1], p[0]] : [p[2], p[3], p[4]]; ink(R2, 4.6, dark(p[2]) ? BLUE : RED, { a: .5, b: .12 }); if (dark(p[2])) ink(L2, 3, BLUE, { a: .1, b: .5 }); hatch(R2, L2, 7, 3.4, dark(p[2]) ? BLUE : INK, { from: .36, reach: dark(p[2]) ? .4 : .62, seed: i }); }
      else ink(rt, 4, dark(rt[0]) ? BLUE : RED, { a: .05, b: .3 }); void lf; void mid; void dk; }
  }
  const lip = Array.from({ length: 41 }, (_, i) => [i * 40.5, 786 + 3 * sin(TAU * (i * 40.5 + PER * t) / 300)] as P); clip([...lip, [W + 20, H], [0, H]], INK, WINE);
  for (let i = 0; i < 13; i++) { const y = 793 + i * 8.4, x = X + (y - 740) * .29; ink([[x - 60, y], [x + 60, y - 1], [x + 90 + 190 * rnd(i, 51) + 24 * sin(TAU * (STRIDES * t + rnd(i, 52))), y]], 9 + 4 * rnd(i, 53), INK, { a: 0, b: .75, raw: true, belly: 0 }); }
  ink(lip.filter((p) => p[0] > X + 6), 6, INK, { a: .02, b: .02, raw: true }); ink(lip.filter((p) => p[0] < X), 4, BLUE, { a: .02, b: .1, raw: true });
};
// Ground streaks and grass pass at hoof speed.
const turf = (t: number, h: Horse, feet: { J: P[]; q: number }[]) => {
  const PER = S * STRIDES, X = dusk(t);
  const sh = 30 * wave(h.p, .5), cx = X0 - 70, sp: P[] = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; sp.push([cx + cos(a) * (300 + sh) * (1 + .03 * sin(a * 7)), 826 + sin(a) * (15 + sh * .1)]); } fill(sp, INK); for (let i = 0; i < 9; i++) { const y = 814 + i * 3.4, x = cx + (300 + sh) * Math.sqrt(max(0, 1 - ((y - 826) / 16) ** 2)); ink([[x - 40, y], [x + 40 + 50 * rnd(i, 81), y]], 5, INK, { a: 0, b: .9, raw: true }); ink([[2 * cx - x + 40, y], [2 * cx - x - 40 - 60 * rnd(i, 82), y]], 5, INK, { a: 0, b: .9, raw: true }); }
  for (let i = 0; i < 90; i++) { const d = rnd(i, 91), y = 800 + 96 * d ** 1.2, sc = .6 + d * .9, x = mod(rnd(i, 92) * PER - PER * t, PER) - 420, l = (110 + 240 * rnd(i, 93)) * sc; if (x > W || x < -400) continue; ink([[x, y], [x + l, y + 1]], (4 + 4 * rnd(i, 94)) * sc, x + l * .5 < X - (y - 740) * -.29 ? NIGHT : rnd(i, 95) < .3 ? DEEP : INK, { a: .3, b: .7, raw: true }); }
};
// Each landing throws clods and a curl of dust that the run leaves behind.
const kick = (h: Horse, t: number) => {
  const beat = floor(t * STRIDES + 1e-9); for (const [start, rest, reachX, near] of [[0, X0 - 240, 120, 0], [.12, X0 - 240, 120, 1], [.32, X0 + 45, 118, 0], [.47, X0 + 45, 118, 1]]) {
    const age = mod(h.p - start - DUTY * .72, 1), id = mod(beat - (h.p < start + DUTY * .72 ? 1 : 0), STRIDES) * 10 + start * 100, L = .62; if (age > L) continue; const u = age / L, x0 = rest - reachX * .55 - S * .8 * age, y0 = G - (near ? 0 : 9);
    for (let i = 0; i < 6; i++) { const a = age, x = x0 - (420 * rnd(id, i, 1) - 60) * a, y = y0 - (330 + 420 * rnd(id, i, 2)) * a + 1500 * a * a, r = (5 + 8 * rnd(id, i, 3)) * (1 - .4 * u), g = a * 14 * (rnd(id, i, 4) - .5); if (y > y0 + 2) continue; fill(Array.from({ length: 5 }, (_, k) => { const b = g + k / 5 * TAU, q = r * (.7 + .5 * rnd(id, i, k, 5)); return [x + cos(b) * q, y + sin(b) * q] as P; }), INK); }
    // one cloud from several rolling lobes: ink under all, tone over all, then light on the upper side
    const lobes = Array.from({ length: 6 }, (_, i) => { const d = i / 6, g = ease(-.25, .5, u - d * .12), r = (14 + 11 * rnd(id, i, 8)) * (.35 + .95 * g) * (1 - ease(.3, .95, u)); return [x0 + 26 - (34 + 34 * u) * d * 2 - 10 * u, y0 - r * .55 - (10 + 16 * u) * rnd(id, i, 9) * g, r]; }).filter((v) => v[2] > 8), ball = (x: number, y: number, r: number) => Array.from({ length: 28 }, (_, k) => [x + cos(k / 28 * TAU) * r * 1.16, y + sin(k / 28 * TAU) * r * .86] as P);
    for (const [x, y, r] of lobes) fill(ball(x - 1.2, y + 1.2, r + 5), INK); for (const [x, y, r] of lobes) fill(ball(x, y, r), DEEP); for (const [x, y, r] of lobes) if (r > 8) { const a = ball(x, y, r - 1.5), b = ball(x - r * .16, y + r * .22, r * .98); fill([...a.slice(17, 28), a[0], ...b.slice(18, 28).reverse()], RED); }
    for (const [x, y, r] of lobes) if (r > 9) ink(Array.from({ length: 9 }, (_, k) => { const b = .5 + k / 8 * 2.2; return [x + cos(b) * r * .8, y + sin(b) * r * .6] as P; }), 4, INK, { a: .5, b: .5, raw: true });
  }
};

// Ravens run ahead of the dark. Each wing folds on the way up and spreads on the way down.
const raven = (x: number, y: number, k: number, beat: number, tilt: number) => {
  const f = sin(TAU * beat), lag = sin(TAU * (beat - .14)), B: Frame = { o: [x, y - 9 * k * sin(TAU * (beat - .3))], a: tilt }, at = (u: number, v: number) => on(B, u * k, v * k);
  const wing = (near: boolean) => { const a1 = -.35 - .8 * f, a2 = a1 - .15 - .62 * lag, l = near ? 1 : .86, r: P = near ? [6, -4] : [12, -6], lean = near ? -.35 : .3, dir = (a: number, q: number): P => [q * l * (lean + .1 * sin(a)), q * l * sin(a) * 1.0], w: P = [r[0] + dir(a1, 46)[0] + 10, r[1] + dir(a1, 46)[1]], tip: P = [w[0] - 26 * l, w[1] + sin(a2) * 68 * l];
    const pts: P[] = [[r[0] + 12, r[1] + 3], [w[0] + 5, w[1]]]; const fingers = 5; for (let i = 0; i < fingers; i++) { const u = i / (fingers - 1), e: P = [mix(tip[0], w[0] - 52, u) - 6 - 5 * (i % 2), mix(tip[1], mix(w[1], r[1], .45) + 6, u) + (near ? 13 : -9) * (.4 + .6 * u)], n: P = lerp(e, lerp(w, r, u * .8), .3); pts.push(e, [n[0] - 4, n[1] + 2]); } pts.push([r[0] - 30, r[1] + 5]); fill(pts.map((p) => at(...p)), INK);
    if (near) for (let i = 1; i < 4; i++) { const u = i / 4, a = lerp(w, r, u * .7), e: P = [mix(tip[0], w[0] - 46, u), mix(tip[1], mix(w[1], r[1], .45) + 6, u)]; ink([at(...a), at(...lerp(a, e, .72))], 2.6 * k, DEEP, { a: .3, b: .5, raw: true }); } };
  wing(false); fill(curve([at(52, -3), at(38, -11), at(24, -10), at(0, -9), at(-26, -4), at(-34, -1), at(-26, 6), at(2, 10), at(26, 5), at(36, -1)], true), INK); fill([at(-22, -5), at(-64, -10), at(-58, -4), at(-72, -1), at(-60, 3), at(-64, 9), at(-22, 6)], INK); fill([at(36, -8), at(60, -1), at(38, 0)], INK); wing(true); const e = at(38, -6); fill(Array.from({ length: 8 }, (_, i) => [e[0] + cos(i / 8 * TAU) * 1.9 * k, e[1] + sin(i / 8 * TAU) * 1.9 * k] as P), GOLD);
};
const flock = (t: number) => { for (const [i, x, y, k, n] of [[0, 1330, 150, 1.05, 5], [1, 1180, 92, .68, 6], [2, 1496, 262, .8, 6], [3, 1452, 78, .5, 7]]) raven(x + 26 * sin(TAU * (t + i * .27)), y + 18 * sin(TAU * (t + i * .4)), k, t * n + i * .31, -.12 + .08 * sin(TAU * (t + i * .2))); };

export function frame(t: number) {
  reset(); const h = pose(mod(t * STRIDES, 1)), r = riderPose(h, t), C = cloth(r.fist, t), show = (k: string) => !off.has(k);
  if (show('sky')) sky(t); else fill([[0, 0], [W, 0], [W, H], [0, H]], RED);
  if (show('night')) { flock(t); night(C, r.fist, t); }
  if (show('land')) land(t); else fill([[0, G], [W, G], [W, H], [0, H]], WINE);
  const FL = fore(h, .32), NL = fore(h, .47), FH = hind(h, 0), NH = hind(h, .12);
  turf(t, h, []); kick(h, t);
  leg(FH.J, FH.q, true, false); leg(FL.J, FL.q, false, false); tail(h, t); under(NH.J, true); under(NL.J, false); outline(deltoid(h, NL.J[0]), 13, INK, .75, true); torso(h); leg(NH.J, NH.q, true, true, hull(h)); leg(NL.J, NL.q, false, true); shoulder(h, NL.J[0]); croup(h, NH.J);
  const ring = neckHead(h); tack(h); mane(h, t);
  if (show('rider')) { saddle(h); reins(h, r, ring, t); skirt(h, r, t); legOf(h, r, true); riderBody(h, r); helm(r, h); cuff(r, t); haulArm(r); fist(r); }
  return { title: 'The Night Hauler', width: W, height: H, paper: RED, strokes: strokes.slice() };
}
export const study = frame(0);
export const film = { fps: 25, seconds: FRAMES / 25, draw: (_time: number, phase: number) => frame(phase) };
