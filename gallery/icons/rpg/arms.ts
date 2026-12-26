// Weapons and armor.
import { ball, barrel, between, cast, crack, crease, draw, flat, form, frame, hoop, INK, lerp, limb, line, loop, mix, oval, patch, pull, rivet, rnd, rough, ruled, slope, snake, solid, sqrt, STRAW, tube, type F, type P, type Q } from './pen.ts';
import { BLOOD, BONE, BRASS, drip, flame, IRON, LEAF, leaf, link, nail, WOOD } from './things.ts';
// A blade that snapped, mended with the head of a grave spade.
export const sextonsSword = () => draw(() => {
  const F = frame(250, 260, -46), tip = F.p(312, 0);
  const top: Q[] = F([[-188, -24, 1], [40, -22], [150, -21, 1], [150, 0, 1], [-188, 0, 1]] as Q[]), low: Q[] = F([[-188, 0, 1], [150, 0, 1], [150, 21, 1], [84, 22, 1], [76, 14, 1], [62, 23, 1], [-50, 24, 1], [-60, 17, 1], [-72, 25, 1], [-188, 25, 1]] as Q[]);
  const e1 = F([[-188, -24], [150, -24]] as P[]), e2 = F([[-188, 24], [150, 24]] as P[]), mid = F([[-188, 0], [150, 0]] as P[]);
  const spade: Q[] = F([[118, -14, 1], [140, -18], [142, -58, 1], [158, -66], [214, -62], [268, -38], [312, 0, 1], [268, 38], [214, 62], [158, 66], [142, 58, 1], [140, 18], [118, 14, 1]] as Q[]), sp = loop(spade), guard = F([[-206, -80], [-174, -80], [-174, 80], [-206, 80]] as P[]);
  form(top, { c: '#b3bfc4', v: rough(cast(cast(() => 0.84, guard, 14), sp, 6), 0.34, 46, 3, 14), h: between(e1, mid, 5), gap: 5 });
  form(low, { c: '#74838f', v: rough(cast(cast(() => 0.4, guard, 14), sp, 14), 0.34, 40, 5, 16), h: between(mid, e2, 4.6), gap: 4.6 });
  pull(F([[-172, -9], [40, -8]] as P[]), 2.6, INK, { a: 0.05, b: 0.6 }); pull(F([[-160, 9], [20, 8]] as P[]), 2.2, INK, { a: 0.05, b: 0.6 }); pull(F([[-150, -20], [100, -17]] as P[]), 3, '#f7f3e2', { a: 0.4, b: 0.5 });
  const eT = line(F([[140, -18], [142, -62], [214, -62], [268, -38], [312, 0]] as Q[])), eL = line(F([[140, 18], [142, 62], [214, 62], [268, 38], [312, 0]] as Q[]));
  form(spade, { c: '#86604a', v: rough(slope(F.p(200, -54), F.p(214, 58), 0.95, 0.14), 0.26, 20, 2), h: between(eT, eL, 4.8, -0.1), gap: 4.8 });
  form(F([[234, -55, 1], [268, -38], [312, 0, 1], [268, 38], [228, 57, 1], [250, 28], [266, 0], [250, -30]] as Q[]), { c: '#b4bdbd', v: rough(slope(F.p(250, -40), F.p(262, 40), 1, 0.28), 0.15, 12), h: between(eT.slice(-14), eL.slice(-14), 4.4), gap: 4.4, out: 0, w: 2 });
  pull(F([[196, -4], [222, -3], [244, 0]] as P[]), 4, INK, { a: 0.1, b: 0.9 });
  form(F([[98, -17, 1], [160, -15], [206, 0, 1], [160, 15], [98, 17, 1]] as Q[]), { c: '#59606c', v: barrel(F.p(90, 0), F.p(200, 0), 18), h: between(F([[98, -16], [160, -15], [206, 0]] as P[]), F([[98, 16], [160, 15], [206, 0]] as P[]), 4, 0.25), gap: 4, out: 0 });
  for (const x of [112, 137, 162]) rivet(...F.p(x, 0), 5.5, BRASS);
  form(F([[196, 65, 1], [194, 48], [208, 42], [220, 49], [230, 38], [240, 44], [250, 46, 1], [240, 60], [226, 74], [208, 76]] as Q[]), { c: '#5a412e', v: rough(slope(F.p(220, 20), F.p(250, 72), 0.8, 0.08), 0.5, 9), gap: 4, w: 2.4 });
  pull(F([[214, 70], [204, 90], [214, 106], [204, 126]] as P[]), 6, INK, { a: 0, b: 0.9 }); pull(F([[214, 66], [205, 89], [213, 105]] as P[]), 2.4, '#d6b27a', { a: 0, b: 0.9 });
  const gv = barrel(F.p(-290, 0), F.p(-190, 0), 15);
  for (let i = 0; i < 9; i++) { const x = -290 + i * 11; form(F([[x, -13], [x + 7, -15], [x + 17, 11], [x + 13, 15], [x + 5, 14], [x - 1, -8]] as Q[]), { c: '#d0a868', v: gv, h: 16, gap: 3.8, w: 2.4 }); }
  limb(tube(F([[-172, -96], [-190, -72], [-198, -34], [-198, 34], [-190, 72], [-172, 96]] as Q[]), [6, 9, 10, 11, 10, 9, 6]), { c: BRASS, gap: 3.8 });
  for (const s of [-1, 1]) { const [x, y] = F.p(-168, s * 98); form(oval(x, y, 12), { c: BRASS, v: ball(x, y, 12), gap: 3.5, w: 2.6 }); }
  form(F([[-214, -24, 1], [-184, -28, 1], [-174, 0, 1], [-184, 28, 1], [-214, 24, 1], [-207, 0]] as Q[]), { c: BRASS, v: slope(F.p(-198, -28), F.p(-190, 28), 1, 0.22), gap: 4, w: 2.8 }); rivet(...F.p(-195, 0), 7, BLOOD);
  const [px, py] = F.p(-300, 0); form(patch(px, py, 21, 21, 4, 0.06), { c: BRASS, v: ball(px, py, 21), gap: 4, h: 45 });
});

// An axe left in the ground so long that the haft remembered being a tree.
export const rootedAxe = () => draw(() => {
  const F = frame(272, 244, 12, 0.9), haft = tube(F([[2, -232], [-3, -120], [6, 0], [-4, 110], [4, 190]] as Q[]), [13, 14, 13, 14, 20]);
  const roots: [Q[], number[]][] = [[[[-6, 168], [-26, 206], [-66, 222], [-92, 210], [-104, 226]], [11, 9, 6, 4, 1.5]], [[[-2, 176], [-14, 220], [-38, 244], [-34, 262]], [10, 8, 5, 1.5]], [[[8, 176], [26, 214], [64, 220], [88, 240], [112, 230]], [11, 9, 6, 4, 1.5]], [[[4, 180], [12, 226], [34, 250], [28, 268]], [11, 8, 4, 1.5]]];
  for (const [p, r] of roots) limb(tube(F(p), r), { c: '#8a6248', gap: 4, w: 2.8 });
  const twig = (p: Q[]) => limb(tube(F(p), [5.5, 4, 2.5]), { c: '#7d5a3c', gap: 3.6, w: 2.4, out: 5 });
  twig([[8, 40], [40, 10], [72, -30]]); twig([[0, 100], [-34, 72], [-58, 40]]); twig([[8, 116], [38, 100], [66, 92]]);
  const head: Q[] = F([[34, -190, 1], [34, -98, 1], [-14, -96], [-54, -78], [-94, -34], [-140, -8, 1], [-172, -66], [-178, -136], [-160, -214, 1], [-108, -196], [-56, -188], [-10, -192]] as Q[]);
  const headP = loop(head), hv = cast(snake(haft), headP, 16, 0.2);
  limb(haft, { c: '#a87446', v: rough(hv, 0.25, 6, 2, 40), h: between(haft.left, haft.right, 4.6, 0.2) });
  for (const [x, y] of [[2, 62], [-3, 128], [3, -30]]) { const [a, b] = F.p(x, y); form(oval(a, b, 6, 9, 12, 14), { ...flat('#3a2320') }); pull(oval(a, b, 9, 13, 12, 20).slice(4, 17), 2.2); }
  const inT = line(F([[34, -190], [-10, -192], [-56, -188], [-108, -196], [-160, -214]] as Q[])), inB = line(F([[34, -98], [-14, -96], [-54, -78], [-94, -34], [-140, -8]] as Q[]));
  form(head, { c: '#5d6a7a', v: rough(slope(F.p(-80, -215), F.p(-40, -40), 0.86, 0.12), 0.3, 26, 1), h: between(inT, inB, 4.8, 0.06), gap: 4.8 });
  form(F([[-140, -8, 1], [-172, -66], [-178, -136], [-160, -214, 1], [-140, -206, 1], [-148, -168], [-146, -140, 1], [-136, -132, 1], [-147, -120, 1], [-143, -72], [-118, -23, 1]] as Q[]), { c: '#c3ccca', v: rough(slope(F.p(-170, -200), F.p(-130, -14), 1, 0.36), 0.22, 14), h: ruled(8, 4.4), gap: 4.4, out: 0, w: 2.2 });
  form(F([[-26, -204, 1], [26, -204, 1], [40, -196, 1], [46, -146, 1], [40, -92, 1], [26, -86, 1], [-24, -86, 1], [-18, -146]] as Q[]), { c: '#6e7986', v: barrel(F.p(8, -200), F.p(8, -90), 38), h: between(F([[-22, -204], [-22, -86]] as P[]), F([[46, -204], [46, -86]] as P[]), 4.6, 0.12), out: 0 });
  crack(F.p(-150, -118), F.p(-70, -132), 4.5, 6); for (const y of [-176, -114]) rivet(...F.p(10, y), 6, '#7a818a');
  // the smith's mark: a tree
  const M = (p: Q[]) => pull(F(p), 3.4); M([[-76, -112], [-78, -152]]); M([[-77, -132], [-92, -146]]); M([[-77, -136], [-64, -150]]);
  leaf(...F.p(72, -30), -72, 62, 34); leaf(...F.p(58, -14), -10, 62, 34, '#6d9446'); leaf(...F.p(40, 10), -108, 48, 26, '#466f45');
  leaf(...F.p(-56, 42), -100, 56, 32, '#6d9446'); leaf(...F.p(-44, 60), -168, 58, 32); leaf(...F.p(64, 92), 8, 58, 30); leaf(...F.p(50, 97), 72, 46, 26, '#466f45');
  leaf(...F.p(2, -224), -120, 44, 24, '#7fa04a'); leaf(...F.p(2, -222), -50, 48, 26, LEAF);
});

// The bell cracked at a funeral. The ringer kept the rope, and the grudge.
export const bellFlail = () => draw(() => {
  const H = frame(138, 288, 24, 0.95), stick = tube(H([[0, -196], [0, 210]] as Q[]), [12, 13, 13, 14]);
  limb(stick, { c: '#7a4b34', gap: 4.6 });
  // the wool grip of a bell rope
  for (let i = 0; i < 7; i++) { const y = -20 + i * 26, w = 18 + 6 * Math.sin((i / 6) * Math.PI), q: Q[] = H([[-w, y + 6], [-w * 0.6, y - 2], [0, y + 2], [w * 0.6, y - 2], [w, y + 6], [w + 2, y + 24], [w * 0.4, y + 32], [-w * 0.4, y + 31], [-w - 2, y + 24]] as Q[]); form(q, { c: i % 2 ? '#e4d3a6' : i % 4 ? '#2f5d7c' : BLOOD, v: rough(barrel(H.p(0, -20), H.p(0, 160), 25), 0.3, 5, i, 14), h: ruled(116, 4.2), gap: 4.2, w: 2.8 }); }
  form(H([[-19, -206, 1], [19, -206, 1], [17, -168, 1], [-17, -168, 1]] as Q[]), { c: IRON, v: barrel(H.p(0, -206), H.p(0, -170), 19), h: ruled(24, 4), gap: 4 }); form(H([[-19, 202, 1], [19, 202, 1], [14, 226], [-14, 226]] as Q[]), { c: IRON, v: barrel(H.p(0, 200), H.p(0, 230), 19), gap: 4 });
  link(222, 92, 30, 21, 13, 5.5); link(256, 78, -8, 22, 7, 5.5); link(290, 78, 14, 21, 13, 5.5); link(320, 98, 58, 22, 7, 5.5);
  const B = frame(350, 268, -12), nails: [P, P][] = [[B.p(-120, 4), B.p(-60, 10)], [B.p(116, -8), B.p(60, 4)], [B.p(-102, -66), B.p(-50, -40)], [B.p(98, -76), B.p(44, -44)]];
  for (const [a, b] of nails) nail(b, a, 7);
  hoop(...B.p(0, -128), 20, 22, 8, -12, { c: BRASS, gap: 3.6, w: 2.8 });
  const side: Q[] = [[-38, -108], [-62, -86], [-70, -40], [-78, 30], [-100, 78], [-118, 98]], bell: Q[] = B([...side.map(([x, y]): Q => [x, y]), [-122, 112, 1], [-60, 132], [0, 138], [60, 132], [122, 112, 1], ...[...side].reverse().map(([x, y]): Q => [-x, y]), [0, -116]] as Q[]);
  const lw = line(B(side)), rw = line(B(side.map(([x, y]): Q => [-x, y]))), bv: F = barrel(B.p(0, -110), B.p(0, 130), 104);
  form(bell, { c: '#a8823e', v: rough(bv, 0.2, 18, 4), h: between(lw, rw, 5, -0.1), gap: 5, out: 8.5 });
  for (const [y, w, d] of [[-62, 66, 9], [-50, 69, 9], [66, 92, 17], [82, 104, 18]]) pull(B([[-w, y], [0, y + d], [w, y]] as P[]), 4.6, INK, { a: 0.05, b: 0.05 });
  for (const [x, y, w, h, s] of [[-44, 40, 15, 30, 3], [-70, 88, 22, 10, 8], [-26, -76, 20, 10, 5], [14, 96, 24, 12, 6]]) form(patch(...B.p(x, y), w, h, s, 0.4, -12), { c: '#4e9a84', v: rough(bv, 0.2, 10), gap: 4.4, out: 0, w: 1.6 });
  // mouth and clapper
  form(B([[-122, 112, 1], [-60, 98], [0, 94], [60, 98], [122, 112, 1], [60, 134], [0, 140], [-60, 134]] as Q[]), { c: ['#5a4030', '#3b2a2a', '#241a22', INK], v: slope(B.p(-100, 100), B.p(100, 140), 0.05, 0.42), h: ruled(-8, 4.6), out: 0, w: 4 });
  const [cx, cy] = B.p(16, 142); form(oval(cx, cy, 25, 27), { c: IRON, v: ball(cx, cy, 25, 27), gap: 4, h: 45, w: 3.4 });
  // the crack, with a shard gone
  solid(B([[40, 134, 1], [34, 96, 1], [46, 74, 1], [30, 44, 1], [42, 14, 1], [48, 44, 1], [62, 72, 1], [56, 98, 1], [76, 130, 1]] as Q[])); crack(B.p(41, 18), B.p(20, -52), 6, 4); pull(B([[62, 72], [55, 97], [74, 128]] as P[]), 3, '#f0cd7a', { a: 0.1, b: 0.3 });
  pull(B([[-56, -76], [-60, -30], [-66, 26]] as P[]), 7, STRAW, { a: 0.4, b: 0.6 });
});

// Antler for the limbs. The string is braided from hair, and it is going gray.
export const antlerBow = () => draw(() => {
  const F = frame(268, 256, 38, 0.89), up = tube(F([[-122, 0], [-116, -60], [-76, -130], [6, -192], [74, -226], [96, -252]] as Q[]), [20, 18, 16, 12, 8, 5]), dn = tube(F([[-122, 0], [-116, 60], [-76, 130], [6, 192], [74, 226], [96, 252]] as Q[]), [20, 18, 16, 12, 8, 5]);
  const tine = (p: Q[], r: number[]) => limb(tube(F(p), r), { c: BONE, gap: 4.2, w: 3 });
  tine([[-104, -84], [-150, -118], [-160, -170], [-148, -196]], [13, 11, 7, 2]); tine([[-54, -148], [-84, -190], [-82, -230], [-66, -250]], [12, 9, 6, 2]);
  tine([[-104, 84], [-154, 104], [-186, 148], [-184, 176]], [13, 11, 7, 2]); tine([[-50, 150], [-88, 186], [-100, 228], [-92, 246]], [12, 9, 6, 2]);
  // braid
  const s: [P, P] = [F.p(88, -244), F.p(88, 244)], n = 34;
  limb(tube([s[0], s[1]], [5, 5]), { c: '#b9b2ac', gap: 4, w: 0, out: 5 });
  for (let i = 0; i < n; i++) { const y = -240 + (i / n) * 480, k = i % 2 ? 1 : -1; form(F([[88 - 6 * k, y, 1], [88 + 5 * k, y + 6], [88 + 5 * k, y + 13], [88 - 4 * k, y + 19, 1], [88 - 1 * k, y + 9]] as Q[]), { c: i % 5 === 1 ? '#8a5a34' : '#e3ddcf', v: () => (k > 0 ? 0.9 : 0.5), dark: 0, gap: 3, w: 1.8, out: 0 }); }
  for (const t of [up, dn]) { limb(t, { c: BONE, gap: 4.6, w: 3.4, v: rough(snake(t), 0.2, 14, 3) }); for (let i = 0; i < 9; i++) { const k = 6 + i * 6, a = lerp(t.m[k], t.left[k], rnd(i, 1) * 1.2 - 0.6), m = t.m[k + 5] ?? t.m[k]; pull([a, lerp(m, t.right[Math.min(k + 5, t.right.length - 1)], rnd(i, 2) * 0.8 - 0.4)], 2.4, '#6a4a3a'); } }
  for (const q of [-1, 1]) for (let i = 0; i < 4; i++) pull(F([[70 + i * 5, q * (222 + i * 5) - 9], [84 + i * 4, q * (222 + i * 5) + 8]] as P[]), 6, BLOOD, { a: 0.1, b: 0.1 });
  for (const [x, y] of [[104, 262], [92, 266], [112, 254]]) pull([F.p(88, 238), F.p((88 + x) / 2 + 6, 252), F.p(x, y + 8)], 3.4, '#cfc8bd', { a: 0, b: 0.8 });
  // grip
  const g = tube(F([[-117, -46], [-122, 0], [-117, 46]] as Q[]), [22, 23, 22]); for (let i = 0; i < 7; i++) { const a = Math.floor((i / 7) * (g.m.length - 1)), b = Math.min(g.m.length - 1, a + 4); form([[...g.left[a], 1], [...g.left[b], 1], [...g.right[Math.min(g.m.length - 1, b + 1)], 1], [...g.right[Math.max(0, a - 1)], 1]] as Q[], { c: '#8c3328', v: snake(g), h: ruled(38, 4), gap: 4, w: 3 }); }
  // arrow with a tooth for a point
  const A = tube([F.p(108, 0), F.p(-190, 0)], [5.5, 5.5]); limb(A, { c: '#c9995a', gap: 4, w: 2.6 });
  for (const q of [-1, 1]) form(F([[100, q * 4, 1], [120, q * 24], [100, q * 26, 1], [64, q * 23, 1], [44, q * 4, 1]] as Q[]), { c: '#3d6f86', v: () => (q < 0 ? 0.42 : 0.8), h: ruled(38 + q * 40, 4.4), w: 2.6 });
  form(F([[-184, -13], [-214, -15], [-262, 0, 1], [-216, 13], [-184, 13], [-178, 0]] as Q[]), { c: ['#fff6dc', '#e6d6aa', '#a48a74', '#5c4252'], v: rough(barrel(F.p(-180, 0), F.p(-260, 0), 15), 0.15, 8), gap: 4, w: 3 });
  for (let i = 0; i < 4; i++) pull(F([[-190 + i * 6, -12], [-186 + i * 6, 12]] as P[]), 4.6, BLOOD, { a: 0.1, b: 0.1 });
});

// Cut from his own front door, knocker and all. Someone has already knocked.
export const doorShield = () => draw(() => {
  const F = frame(250, 268, -7), X = [-146, -76, -4, 70, 142], TOP = (x: number) => -52 - 168 * sqrt(Math.max(0, 1 - (x / 147) ** 2)), BOT = [176, 196, 184, 158];
  const strap = (y: number, l: number): Q[] => F([[-158, y - 17, 1], [l - 40, y - 12], [l - 14, y - 26], [l + 6, y - 22], [l, y - 9, 1], [l + 26, y, 1], [l, y + 9, 1], [l + 6, y + 22], [l - 14, y + 26], [l - 40, y + 12], [-158, y + 17, 1]] as Q[]);
  const s1 = strap(-84, 52), s2 = strap(104, 30), ring = tube(F([[10, -18], [-28, -4], [-42, 32], [-22, 66], [12, 76], [46, 64], [62, 30], [48, -4], [12, -18]] as Q[]), [7, 8, 10, 11, 10, 8, 7]);
  const paint = '#2f7f78', wide = rough(barrel(F.p(-34, -240), F.p(-34, 240), 250), 0, 9), shade = cast(cast(cast(wide, loop(s1), 12, 0.2), loop(s2), 12, 0.2), [...ring.left, ...[...ring.right].reverse()], 16, 0.2);
  for (let i = 0; i < 4; i++) {
    const a = X[i], b = X[i + 1], pts: Q[] = [[a, BOT[i] - 6, 1], [a, TOP(a), 1]];
    for (let k = 1; k < 5; k++) { const x = mix(a, b, k / 5); pts.push([x, TOP(x)]); }
    pts.push([b, TOP(b), 1], [b, BOT[i] - 12, 1], [b - 14, BOT[i] + 5, 1], [b - 26, BOT[i] - 14, 1], [a + 30, BOT[i] + 10, 1], [a + 18, BOT[i] - 4, 1]);
    const v = rough(crease(shade, F([[b, -240], [b, 200]] as P[]), 13, 0.35), 0.24, 9, i, 70);
    form(F(pts), { c: ['#8fc2ab', paint, '#1f5558', '#152f3c'], v, h: ruled(83 + i * 0.6, 5.2, [60, 20, 460, 500], 3), seed: i });
    for (let k = 0; k < 5; k++) { const y = mix(-170, BOT[i] - 10, (k + rnd(i, k, 5)) / 5), low = k > 3 ? 1.7 : 1, w = 13 + 12 * rnd(i, k, 6) * low; if (y > TOP((a + b) / 2) + 26) form(patch(...F.p(mix(a + 22, b - 22, rnd(i, k, 2)), y), w, w * 1.9, i * 9 + k, 0.4, -7), { c: WOOD, v, h: ruled(83, 4.4), gap: 4.4, out: 0, w: 2, mottle: 0.14 }); }
  }
  for (const s of [s1, s2]) { form(s, { c: IRON, v: rough(slope([60, 0], [330, 520], 0.95, 0.3), 0.32, 16), gap: 4.6, h: 40, w: 3.6, out: 6 }); }
  for (const [x, y] of [[-134, -84], [-84, -84], [-30, -84], [-134, 104], [-84, 104], [-34, 104]]) rivet(...F.p(x, y), 7, IRON);
  // knocker
  limb(ring, { c: BRASS, gap: 4, out: 5, w: 3 }); const [kx, ky] = F.p(10, -22); form(patch(kx, ky, 21, 21, 3, 0.05), { c: BRASS, v: ball(kx, ky, 22), h: 125, gap: 4, out: 5 }); rivet(...F.p(10, -22), 8, BRASS); const [bx, by] = F.p(12, 78); form(patch(bx, by, 15, 13, 5, 0.06), { c: BRASS, v: ball(bx, by, 15), gap: 3.6, out: 4 });
  // keyhole
  form(F([[92, 4], [106, -6], [120, 4], [116, 30], [121, 56], [106, 66], [91, 56], [96, 30]] as Q[]), { c: BRASS, v: slope(F.p(92, 0), F.p(118, 60), 0.95, 0.25), gap: 4, out: 3, w: 2.4 }); solid(F([[106, 10], [114, 19], [109, 29, 1], [114, 50, 1], [98, 50, 1], [103, 29, 1], [98, 19]] as Q[]));
  // the arrow that came first
  const A: P = F.p(66, -96), B: P = [446, 60]; pull([[A[0] + 8, A[1] + 12], [A[0] + 60, A[1] + 26], [A[0] + 84, A[1] + 40]], 11, INK, { a: 0.1, b: 0.7 });
  limb(tube([A, B], [6.5, 6]), { c: '#d6b27a', gap: 4, w: 2.6, out: 6 });
  const G = frame(B[0], B[1], Math.atan2(B[1] - A[1], B[0] - A[0]) * 57.3);
  for (const s of [-1, 1]) form(G([[-74, s * 4, 1], [-58, s * 24], [-34, s * 27, 1], [-30, s * 18, 1], [-22, s * 27], [6, s * 25, 1], [-6, s * 4, 1]] as Q[]), { c: '#a3262a', v: () => (s < 0 ? 0.8 : 0.34), h: ruled(-38 + s * 42, 5, [340, 0, 512, 200]), gap: 5, w: 2.6, out: 6 });
  crack(F.p(66, -96), F.p(44, -30), 4, 3); crack(F.p(68, -92), F.p(92, -30), 3, 5);
});

// He read by candles set on his own crown, and never wiped the wax away.
export const candleHelm = () => draw(() => {
  const F = frame(256, 316, 4, 1.05), V = barrel(F.p(-14, -100), F.p(-14, 160), 128);
  const wax = ['#fff6da', '#e9d6a4', '#b08d78', '#5d4254'];
  const candle = (x: number, y: number, h: number, w: number, fl: number, lean = 0) => { form(F([[x - w, y, 1], [x - w, y - h, 1], [x - w * 0.4, y - h - 5], [x + w * 0.5, y - h - 2], [x + w, y - h + 5, 1], [x + w, y, 1]] as Q[]), { c: wax, v: barrel(F.p(x, y), F.p(x, y - h), w), h: between(F([[x - w, y], [x - w, y - h]] as P[]), F([[x + w, y], [x + w, y - h]] as P[]), 4, -0.2), gap: 4, w: 2.8 }); const [a, b] = F.p(x, y - h - 2); pull([[a, b + 2], [a + 1, b - 11]], 4); if (fl) flame(a, b - 6, fl, fl * 0.46, lean); drip(...F.p(x - w * 0.5, y - h + 2), h * 0.5, 4.5, wax, 0); };
  candle(-58, -100, 46, 13, 56, 5); candle(56, -100, 40, 13, 50, 6); candle(-22, -96, 84, 14, 68, 7); candle(26, -94, 58, 13, 0);
  const smoke = F.p(26, -160); pull([smoke, [smoke[0] + 8, smoke[1] - 18], [smoke[0] - 2, smoke[1] - 34], [smoke[0] + 9, smoke[1] - 56]], 7, INK, { a: 0.2, b: 0.6 }); pull([smoke, [smoke[0] + 8, smoke[1] - 18], [smoke[0] - 2, smoke[1] - 34], [smoke[0] + 8, smoke[1] - 52]], 3, '#a9a3b4', { a: 0.2, b: 0.6 });
  const l = line(F([[-106, -120], [-112, 0], [-124, 112], [-124, 190]] as Q[])), r = line(F([[106, -120], [112, 0], [122, 112], [122, 190]] as Q[]));
  form(F([[-106, -96, 1], [-60, -112], [0, -116], [60, -112], [106, -96, 1], [112, 0], [122, 112, 1], [60, 150], [-14, 172, 1], [-74, 148], [-124, 116, 1], [-112, 0]] as Q[]), { c: '#6d7b89', v: rough(crease(V, F([[106, -96], [122, 112]] as P[]), 10, 0.7), 0.26, 24, 3), h: between(l, r, 5, -0.12), gap: 5, out: 8.5 });
  form(F([[-108, -98, 1], [-60, -84], [0, -78], [60, -84], [108, -98, 1], [110, -72, 1], [58, -56], [0, -50], [-62, -56], [-110, -72, 1]] as Q[]), { c: '#566170', v: rough(V, 0.2, 14), h: between(F([[-110, -90], [-110, -70]] as P[]), F([[110, -90], [110, -70]] as P[]), 4), gap: 4, out: 0 });
  // slit
  solid(F([[-104, -26, 1], [-58, -14], [-22, -10, 1], [-22, 10, 1], [-60, 6], [-105, -7, 1]] as Q[])); solid(F([[6, -10, 1], [54, -14], [106, -28, 1], [107, -10, 1], [56, 5], [6, 10, 1]] as Q[]));
  pull(F([[-103, -4], [-60, 9], [-24, 13]] as P[]), 3.4, '#cfd8d8', { a: 0.2, b: 0.3 });
  const bv = slope(F.p(-30, 0), F.p(14, 20), 1, 0.35); form(F([[-22, -52, 1], [6, -52, 1], [7, 60], [2, 158, 1], [-14, 171, 1], [-28, 158, 1], [-23, 60]] as Q[]), { c: BRASS, v: rough(bv, 0.2, 14), h: ruled(8, 4.2), gap: 4.2, out: 0 });
  form(F([[-22, -14, 1], [-60, -20], [-107, -34, 1], [-107, -27, 1], [-60, -13], [-22, -7, 1]] as Q[]), { c: BRASS, v: () => 0.8, w: 2.4, out: 0 }); for (const y of [-38, 30, 72, 114, 148]) rivet(...F.p(-8, y), 5.5, BRASS);
  for (let i = 0; i < 9; i++) { const [a, b] = F.p(34 + (i % 3) * 20, 52 + Math.floor(i / 3) * 24 - (i % 3) * 4); solid(oval(a, b, 4.6, 6.4, 0, 10)); } for (let i = 0; i < 6; i++) { const [a, b] = F.p(-88 + (i % 3) * 20, 60 + Math.floor(i / 3) * 24 + (i % 3) * 4); solid(oval(a, b, 4.6, 6.4, 0, 10)); }
  crack(F.p(98, 36), F.p(58, 26), 5, 4);
  // wax over the brow and through the slit
  form(F([[-92, -104], [-40, -116], [20, -114], [70, -110], [84, -98], [82, -62], [76, -40], [68, -44], [64, -72], [50, -80], [42, -58], [40, 22], [36, 44], [28, 42], [24, 18], [26, -52], [16, -76], [2, -72], [-6, -30], [-14, -26], [-20, -34], [-22, -70], [-38, -78], [-46, -54], [-48, 34], [-45, 74], [-54, 88], [-63, 74], [-60, 32], [-62, -44], [-70, -66], [-78, -56], [-80, -18], [-88, -12], [-94, -22], [-95, -74]] as Q[]), { c: wax, v: rough(slope(F.p(-90, -110), F.p(80, 60), 0.98, 0.34), 0.34, 11, 5, 30), h: ruled(94, 4.4), gap: 4.4, out: 0, w: 3.2 });
  for (const [x, y, k] of [[-56, 60, 18], [32, 28, 12], [-90, -30, 9], [77, -52, 9]]) pull(F([[x - 3, y - k], [x - 3, y + k * 0.6]] as P[]), 3.4, '#fffbe8', { a: 0.3, b: 0.4 });
});

// It came up in a net with the lodger still in it.
export const drownedBoot = () => draw(() => {
  const F = frame(262, 262, -5), leather = '#7d4a34', V: F = rough((x, y) => (y < 330 ? barrel(F.p(-22, -120), F.p(-6, 80), 98)(x, y) : ball(230, 392, 215, 98)(x, y)), 0.24, 18, 2);
  // lodger
  const claw = (x: number, y: number, k: number, d: number) => { const C = frame(...F.p(x, y), d, 1, k); limb(tube(C([[0, 44], [-8, 20], [2, 0]] as Q[]), [8, 8, 9]), { c: '#d2572c', gap: 3.8, w: 2.6 }); form(C([[-13, 4], [-22, -18], [-12, -48], [4, -62, 1], [2, -40], [-1, -28, 1], [12, -44], [18, -40, 1], [20, -16], [12, 4]] as Q[]), { c: '#d2572c', v: ball(...C.p(-2, -22), 24, 38), gap: 4, w: 3 }); };
  claw(-66, -166, 1, -14); claw(34, -170, -1, 12);
  form(F([[-60, -130], [-52, -164], [-16, -178], [22, -166], [34, -130]] as Q[]), { c: '#d2572c', v: ball(...F.p(-14, -138), 52, 42), h: between(line(F([[-58, -132], [-50, -164], [-14, -178]] as Q[])), line(F([[-14, -120], [20, -130], [34, -132]] as Q[])), 4.4, 0.2), gap: 4.4 });
  for (const x of [-30, 6]) { const [a, b] = F.p(x, -178); pull([[a, b + 16], [a, b - 4]], 6); form(oval(a, b - 6, 8, 9), { c: ['#fff', '#2a2430', '#1a141c', INK], v: ball(a, b - 6, 8), w: 2, dark: 0 }); pull([[a - 4, b - 8], [a - 1, b - 12]], 3, STRAW); }
  // shaft, foot
  const back = F([[90, -142], [88, -60], [84, 20], [104, 92], [112, 160]] as Q[]), front = F([[-128, -132], [-112, -60], [-108, 20], [-150, 82], [-222, 120], [-228, 168]] as Q[]);
  form(F([[-128, -132, 1], [-112, -60], [-106, 14], [-134, 66], [-186, 92], [-222, 122], [-230, 160], [-222, 176, 1], [-60, 184], [30, 170], [112, 176, 1], [108, 110], [86, 40], [88, -50], [92, -142, 1], [-18, -124]] as Q[]), { c: leather, v: V, h: between(line([...front, ...F([[-226, 200]] as Q[])]), line([...back, ...F([[112, 200]] as Q[])]), 5, -0.14), gap: 5, out: 8.5 });
  form(F([[-228, 172, 1], [-60, 180], [26, 168], [40, 172, 1], [44, 196, 1], [26, 194], [-60, 206], [-214, 200], [-232, 188, 1]] as Q[]), { c: '#4a3a3a', v: rough(slope(F.p(-100, 172), F.p(-90, 206), 0.75, 0.2), 0.3, 10), h: 92, gap: 4.4, out: 7 }); form(F([[36, 170, 1], [114, 170, 1], [118, 214, 1], [42, 214, 1]] as Q[]), { c: '#4a3a3a', v: rough(slope(F.p(40, 170), F.p(112, 210), 0.7, 0.12), 0.3, 9), h: 5, gap: 4.4, out: 7 });
  // the toe has come open
  solid(F([[-226, 170, 1], [-190, 162], [-150, 172], [-120, 180, 1], [-160, 183], [-222, 180, 1]] as Q[])); for (let i = 0; i < 5; i++) pull(F([[-214 + i * 19, 164 + i * 1.6], [-212 + i * 19, 176 + i]] as P[]), 3.6, '#e9ddb8', { a: 0.1, b: 0.7 });
  // cuff
  form(F([[-150, -146, 1], [-22, -128], [112, -154, 1], [104, -110], [110, -74, 1], [40, -58], [-30, -52], [-90, -58], [-142, -76, 1], [-138, -112]] as Q[]), { c: '#a4633c', v: rough(barrel(F.p(-20, -150), F.p(-20, -60), 128), 0.22, 14, 5), h: between(F([[-146, -146], [-140, -76]] as P[]), F([[110, -154], [108, -74]] as P[]), 4.6, -0.12), out: 8 });
  for (let i = 0; i < 12; i++) pull(F([[-128 + i * 20, -72 + 14 * Math.sin((i / 11) * Math.PI)], [-118 + i * 20, -71 + 14 * Math.sin((i / 11) * Math.PI)]] as P[]), 3, '#e7c98a', { a: 0.1, b: 0.1 });
  // creases at the ankle
  for (const [a, b, c] of [[[-106, 14], [-60, 34], [-6, 30]], [[-116, 38], [-70, 58], [-14, 58]], [[84, 26], [50, 44], [14, 40]], [[-108, -10], [-74, 2], [-44, 0]]] as [P, P, P][]) pull(F([a, b, c]), 6.5, INK, { a: 0.08, b: 0.8 });
  // buckle strap
  form(F([[-140, 72, 1], [-60, 92], [20, 88], [96, 62, 1], [102, 84, 1], [24, 112], [-60, 116], [-160, 92, 1]] as Q[]), { c: '#4f3032', v: V, h: 92, gap: 4.4, out: 0 }); hoop(...F.p(-34, 103), 17, 19, 4.6, -5, { c: '#5fa08a', gap: 3.4, w: 2.6, out: 0 });
  // barnacles
  const shell = (x: number, y: number, k: number, sd: number) => { const [a, b] = F.p(x, y); form(patch(a, b, 17 * k, 15 * k, sd, 0.14), { c: '#cfd3bd', v: ball(a, b, 17 * k, 15 * k), gap: 3.6, w: 2.6, out: 0 }); for (let i = 0; i < 6; i++) { const t = i * 1.05 + sd; pull([[a + Math.cos(t) * 7 * k, b + Math.sin(t) * 6 * k], [a + Math.cos(t) * 15 * k, b + Math.sin(t) * 13 * k]], 2.2); } solid(patch(a - 1, b - 2, 6.5 * k, 5 * k, sd + 3, 0.2)); };
  shell(48, -14, 1.15, 1); shell(70, 12, 0.8, 2); shell(36, 16, 0.7, 3); shell(-186, 120, 1, 4); shell(-160, 106, 0.75, 5); shell(-164, 134, 0.62, 6); shell(84, 128, 0.95, 7); shell(62, 142, 0.7, 8);
  // weed
  const weed = tube(F([[-84, -140], [-92, -90], [-76, -30], [-92, 28], [-74, 78], [-84, 128]] as Q[]), [6, 9, 12, 10, 9, 2]); limb(weed, { c: '#4f7d52', v: rough(snake(weed), 0.2, 9), gap: 4.2, w: 3, out: 0 }); pull(weed.m, 2.6);
});
