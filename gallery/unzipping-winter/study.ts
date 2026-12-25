// "Unzipping Winter": the snow is a coat on the land, and summer is underneath.
type Pt = [number, number]
const strokes: any[] = []
let seed = 90210
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
const j = (v = 1) => (rnd() - .5) * 2 * v
const R = (a: number, b: number) => a + rnd() * (b - a)
const pick = <T>(a: T[]) => a[(rnd() * a.length) | 0]
const n1 = (x: number) => x.toFixed(1)
const P = (p: Pt) => n1(p[0]) + ' ' + n1(p[1])

const fill = (color: string, pts: Pt[] | string) =>
  strokes.push({ color, width: 0, keep: true, fixed: true, d: typeof pts === 'string' ? pts : 'M' + pts.map(P).join('L') + 'Z' })
const st = (color: string, width: number, pts: Pt[], tip = 'filbert', o: any = {}) => {
  let d = 'M' + P(pts[0])
  if (pts.length === 3) d += 'Q' + P(pts[1]) + ' ' + P(pts[2])
  else if (pts.length === 4) d += 'C' + pts.slice(1).map(P).join(' ')
  else d += pts.slice(1).map(p => 'L' + P(p)).join('')
  strokes.push({ d, color, width: Math.max(.6, +width.toFixed(1)), keep: true, fixed: true, brush: { tip, load: .95, dry: .12, mix: 0, variation: .25, ...o } })
}
const dab = (c: string, w: number, x: number, y: number, a: number, l: number, tip = 'filbert', o: any = {}) =>
  st(c, w, [[x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2], [x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2]], tip, o)
const disc = (c: string, x: number, y: number, rx: number, ry = rx) =>
  fill(c, `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`)

// ---------- camera on a flat ground plane (metres) ----------
const HOR = 500, F = 1100, CAM = 3
const G = (X: number, Z: number, h = 0): Pt => [600 + F * X / Z, HOR + F * (CAM - h) / Z]
const px = (m: number, Z: number) => F * m / Z

// ---------- the zipper ----------
const ZS = 8.2 // slider
const cx = (Z: number) => Z < ZS ? .12 * Math.sin((Z - ZS) * .75) : .9 * Math.sin((Z - ZS) * .22) + .02 * (Z - ZS)
const hw = (Z: number) => Z >= ZS ? 0 : .05 + .37 * Math.pow(ZS - Z, .74) + Math.min(1, ZS - Z) * (.065 * Math.sin(Z * 3.1) + .028 * Math.sin(Z * 7.7 + 1))
// width of the turned-back coat flap; it vanishes at the slider
const fw = (Z: number, s: number) => Z >= ZS ? 0 : Math.min(1, (ZS - Z) / 1.6) * (.5 + .17 * Math.sin(Z * 2.3 + s * 1.3) + .05 * Math.sin(Z * 5.3 + s))
const lift = (Z: number) => .05 + .11 * Math.min(1.6, hw(Z))
const zs: number[] = []
for (let Z = 2.7; Z < ZS; Z += .12) zs.push(Z)
zs.push(ZS)
const edge = (s: number, out = 0, h = 0) => zs.map(Z => G(cx(Z) + s * (hw(Z) + out), Z, h < 0 ? lift(Z) : h))

// =============== SKY ===============
const sky = ['#38407a', '#4a5391', '#6670a8', '#8b8cbc', '#b9a5c6', '#e2b9c3', '#f6d2bd', '#fbe4c4']
for (let i = 0; i < 8; i++) fill(sky[i], [[-20, -20 + i * 68], [1220, -20 + i * 68], [1220, HOR + 30], [-20, HOR + 30]])
for (let i = 0; i < 900; i++) {
  const y = R(-10, HOR), t = y / HOR * 7 + j(.8), c = sky[Math.max(0, Math.min(7, Math.round(t)))]
  const x = R(-60, 1260), a = -.1 + .16 * Math.sin(x * .006 + y * .011)
  const l = R(50, 130)
  st(c, R(12, 30), [[x, y], [x + l / 2, y + Math.sin(a) * l / 2 + j(7)], [x + l, y + Math.sin(a) * l]], pick(['filbert', 'flat', 'bristle']), { dry: .25, variation: .2 })
}
// long lit clouds
for (const [x, y, w, c, hi] of [[250, 235, 420, '#d7a9c2', '#ffe0c2'], [880, 150, 500, '#8f86b8', '#e8b9c6'], [1010, 330, 380, '#e8aeb4', '#fff0cc'], [90, 390, 300, '#efb9ae', '#fff1cf']] as const) {
  for (let i = 0; i < 46; i++) {
    const u = j(1), X = x + u * w / 2, Y = y + j(22) * (1 - u * u) - u * 18
    dab(i > 30 ? hi : c, i > 30 ? R(5, 11) : R(10, 24), X, Y + (i > 30 ? 13 : 0), -.09 + j(.05), R(45, 120) * (1.15 - Math.abs(u)), 'filbert', { dry: .3, load: .9 })
  }
}
// pale low sun, upper left
for (const [r, c, a] of [[74, '#f3c9bd', .5], [55, '#ffdfbd', .8]] as const)
  for (let i = 0; i < 46; i++) { const t = i / 46 * 6.283; dab(c, 17, 205 + Math.cos(t) * r, 325 + Math.sin(t) * r, t + 1.57 + j(.15), 36, 'bristle', { load: a, dry: .3 }) }
disc('#fff2cc', 205, 325, 42)
for (let i = 0; i < 18; i++) dab(pick(['#fff8dd', '#ffedbc']), 11, 205 + j(22), 325 + j(24), -.1, R(20, 34))

// =============== MOUNTAINS ===============
function range(peaks: Pt[], base: string, shade: string, snow: string) {
  const poly: Pt[] = [[-40, HOR + 30], ...peaks, [1240, HOR + 30]]
  fill(base, poly)
  for (let i = 1; i < peaks.length - 1; i++) {
    const [x, y] = peaks[i]
    if (y > peaks[i - 1][1] || y > peaks[i + 1][1]) continue
    const l = peaks[i - 1], r = peaks[i + 1]
    fill(shade, [[x, y], r, [r[0] - 30, HOR + 20], [x + 18, HOR + 20], [x + 6, y + (HOR - y) * .45]])
    // snow planes on the sun side
    for (let k = 0; k < 42; k++) {
      const t = rnd() * .7, u = rnd()
      const sx = x + (l[0] - x) * t * u + j(3), sy = y + (l[1] - y) * t * u + (HOR - y) * t * (1 - u) * .7
      dab(snow, R(4, 10), sx, sy + 5, 2.15 + j(.2), R(16, 46) * (1 - t * .5), 'bristle', { dry: .3 })
    }
    for (let k = 0; k < 16; k++) {
      const t = rnd() * .65
      dab(pick([base, '#a7a0c8']), R(3, 7), x + (r[0] - x) * t * .6 + j(8), y + (HOR - y) * t + 12, .85 + j(.2), R(16, 40), 'bristle', { load: .8 })
    }
  }
}
range([[-40, 455], [70, 408], [150, 440], [300, 372], [410, 452], [520, 430], [640, 470], [760, 395], [850, 432], [985, 305], [1100, 420], [1160, 388], [1240, 440]], '#8c8ab9', '#69699f', '#f6dccf')
range([[-40, 478], [120, 462], [240, 500], [390, 470], [530, 505], [700, 488], [830, 508], [960, 462], [1080, 490], [1240, 455]], '#69719f', '#535c8c', '#d8cde0')

// =============== SNOWFIELD ===============
fill('#b9c3e6', [[-30, HOR], [1230, HOR], [1230, 1530], [-30, 1530]])
for (let i = 0; i < 2100; i++) {
  const y = HOR + Math.pow(rnd(), 1.35) * (1500 - HOR), d = y - HOR, x = R(-50, 1250)
  const drift = Math.sin(x * .007 + y * .019) + Math.sin(x * .013 - y * .008)
  const c = d < 40 ? pick(['#cdc6e2', '#e3cfdc', '#f1dcd8']) : drift > .7 ? pick(['#fff3e4', '#f5efef', '#fffaf0']) : drift > -.2 ? pick(['#d9def4', '#cbd4f0', '#e8e8f8']) : pick(['#a7b1dd', '#96a3d4', '#b2bbe4'])
  const w = 3 + d * .026, l = 16 + d * .15
  const a = .07 * Math.sin(x * .005 + y * .013) * 2
  st(c, w * R(.7, 1.3), [[x - l, y], [x, y - l * .12 + j(3)], [x + l, y + a * l]], pick(['filbert', 'filbert', 'bristle']), { dry: .24, variation: .15 })
}

// =============== TREES + CABIN ===============
function pine(X: number, Z: number, H: number) {
  const [x, y] = G(X, Z), h = px(H, Z), haze = Z > 38 ? 2 : Z > 20 ? 1 : 0
  const dark = ['#1f3757', '#39517a', '#5d6b98'][haze], mid = ['#2e5570', '#4d698d', '#6f7da8'][haze]
  const snowC = ['#f4f1fb', '#dfe1f4', '#cbcde8'][haze]
  // shadow runs away from the sun
  for (let i = 0; i < 9; i++) dab('#7f8cc4', h * .035, x + h * .06 * i, y + h * .008 * i + j(2), .12, h * .2, 'filbert', { load: .55 })
  st('#3d2c45', h * .05, [[x, y], [x, y - h * .5]], 'flat')
  const tiers = 7
  for (let t = 0; t < tiers; t++) {
    const f = t / tiers, ty = y - h * (.12 + .8 * f), w = h * .27 * (1 - f * .82), th = h * .2 * (1 - f * .4)
    fill(dark, [[x, ty - th], [x + w, ty + j(3)], [x + w * .4, ty - th * .08], [x, ty + th * .1], [x - w * .45, ty - th * .06], [x - w, ty + j(3)]])
    for (let k = 0; k < 7; k++) { const u = j(1); st(pick([dark, mid]), h * .026, [[x + u * w * .2, ty - th * .55], [x + u * w * .7, ty - th * .2], [x + u * w * 1.05, ty + j(h * .025)]], 'leaf') }
    st(snowC, h * .042, [[x + w * .08, ty - th * .92], [x - w * .35, ty - th * .5], [x - w * .92, ty - th * .06]], 'leaf', { variation: .1 })
    st(mid, h * .018, [[x + w * .1, ty - th * .82], [x + w * .4, ty - th * .45], [x + w * .75, ty - th * .18]], 'leaf')
  }
  st(snowC, h * .022, [[x, y - h * 1.04], [x - h * .02, y - h * .92]], 'leaf')
}
// far forest along the horizon
for (let i = 0; i < 120; i++) {
  const Z = R(48, 90), X = j(Z * .58)
  if (Math.abs(X - cx(Z)) < 2) continue
  pine(X, Z, R(1.6, 3.2))
}
const trees: [number, number, number][] = [[-13, 34, 4.5], [-11, 31, 5.5], [-9, 36, 4], [11, 33, 5], [13, 30, 6], [8.6, 40, 4], [-16, 27, 5], [15, 41, 6], [-6.8, 44, 3.6], [6, 50, 3.4], [-7.4, 17, 4.2], [-8.8, 16, 3], [7.2, 18, 4.6], [8.6, 15.5, 3.3], [6.1, 24, 3], [-5.2, 11.5, 3.7], [5.3, 10.4, 4.3], [6.6, 11.8, 2.8]]
trees.sort((a, b) => b[1] - a[1])
function cabin() {
  const X = -5.4, Z = 22, s = px(1, Z), [x, y] = G(X, Z)
  for (let i = 0; i < 10; i++) dab('#7f8cc4', 8, x + 60 + i * 9, y + 3 + i, .1, 36, 'filbert', { load: .6 })
  fill('#7a3f4b', [[x - 1.3 * s, y], [x - 1.3 * s, y - 1.2 * s], [x - .4 * s, y - 2 * s], [x + .5 * s, y - 1.2 * s], [x + .5 * s, y]])
  fill('#4c2b42', [[x + .5 * s, y], [x + .5 * s, y - 1.2 * s], [x + 1.9 * s, y - 1.25 * s], [x + 1.9 * s, y - 2]])
  fill('#e9e6f8', [[x - .4 * s, y - 2.15 * s], [x + 1.2 * s, y - 2.15 * s], [x + 2.15 * s, y - 1.15 * s], [x + .65 * s, y - 1.1 * s]])
  st('#fffaf0', 7, [[x - 1.5 * s, y - 1.1 * s], [x - .4 * s, y - 2.12 * s]], 'round'); st('#fffaf0', 7, [[x - .4 * s, y - 2.12 * s], [x + .65 * s, y - 1.08 * s]], 'round')
  for (const [a, b] of [[-.95, .75], [-.25, .75], [1.0, .75]]) { fill('#ffd45c', [[x + a * s, y - b * s], [x + (a + .34) * s, y - b * s], [x + (a + .34) * s, y - (b - .42) * s], [x + a * s, y - (b - .42) * s]]); st('#8a3d38', 1.6, [[x + (a + .17) * s, y - b * s], [x + (a + .17) * s, y - (b - .42) * s]], 'round') }
  fill('#4c2b42', [[x + 1.2 * s, y - 2 * s], [x + 1.2 * s, y - 2.5 * s], [x + 1.45 * s, y - 2.5 * s], [x + 1.45 * s, y - 1.8 * s]])
  for (let i = 0; i < 16; i++) disc(pick(['#e6d4e2', '#d5c5dc']), x + 1.33 * s + i * i * .28 + j(3), y - 2.62 * s - i * 6, 3 + i * .6, 2.5 + i * .4)
}
for (const t of trees) { if (t[1] < 23 && t[1] > 17.5) continue; if (t[1] > 17.5) pine(...t) }
cabin()
for (const t of trees) if (t[1] <= 17.5) pine(...t)

// =============== CLOSED SEAM beyond the slider ===============
for (let Z = ZS; Z < 60; Z *= 1.022) {
  const x = cx(Z), k = px(1, Z)
  const a = G(x, Z), b = G(cx(Z * 1.022), Z * 1.022)
  st('#5a5590', k * .3, [a, b], 'round', { load: .8, variation: .05 })
  st('#3b2f5c', k * .15, [a, b], 'round', { variation: .05 })
}
for (let Z = ZS, i = 0; Z < 34; Z += .15 + (Z - ZS) * .012, i++) {
  const s = i % 2 ? 1 : -1, a = G(cx(Z) - s * .03, Z, .03), b = G(cx(Z) + s * .11, Z, .03)
  st('#9a5a22', px(.075, Z), [a, b], 'round', { variation: .05 })
  st('#ffd76a', px(.04, Z), [[a[0], a[1] - px(.015, Z)], [b[0], b[1] - px(.015, Z)]], 'round', { variation: .1 })
}

// =============== SUMMER, seen through the opening ===============
const hole: Pt[] = [...edge(-1), ...edge(1).reverse()]
fill('#4f8a2e', hole)
const inside = (X: number, Z: number, m = 0) => Z < ZS && Math.abs(X - cx(Z)) < hw(Z) - m
const stream = (Z: number) => cx(Z) + .26 * Math.sin(Z * 1.7 + .6) * Math.min(1, hw(Z))
const sw = (Z: number) => .23 * Math.min(1.2, hw(Z))
function sample(m = 0): [number, number] {
  for (;;) {
    const Z = 2.7 * Math.pow(ZS / 2.7, rnd()), X = cx(Z) + j(1) * Math.max(0, hw(Z) - m)
    if (inside(X, Z, m)) return [X, Z]
  }
}
// meadow ground: long warm strokes, yellow where the sun hits
for (let i = 0; i < 1500; i++) {
  const [X, Z] = sample(.08), [x, y] = G(X, Z)
  const t = Math.sin(X * 3.1 + Z * 1.6) + Math.sin(Z * 2.9 - X)
  const c = t > .7 ? pick(['#d9c93a', '#f0c63c', '#b8c532']) : t > -.3 ? pick(['#79ad2f', '#5e9a2c', '#93b936']) : pick(['#2f6e3a', '#3f7f30', '#1f5a45'])
  dab(c, px(.09, Z), x, y, -.25 + j(.5) + (X > 0 ? .4 : -.1), px(R(.12, .25), Z), 'filbert', { dry: .25 })
}
// the stream reflects a July sky
{
  const L: Pt[] = [], Rr: Pt[] = []
  for (const Z of zs) { L.push(G(stream(Z) - sw(Z), Z)); Rr.push(G(stream(Z) + sw(Z), Z)) }
  fill('#1576a8', [...L, ...Rr.reverse()])
  for (let i = 0; i < 420; i++) {
    const Z = 2.8 * Math.pow(ZS / 2.8, rnd()), u = j(.85), [x, y] = G(stream(Z) + u * sw(Z), Z)
    dab(pick(['#1e93c4', '#35b4d6', '#0f6aa0', '#7fd6dc', '#1a80b0']), px(.035, Z), x, y, j(.08), px(R(.08, .2), Z) * (1 - Math.abs(u) * .5), 'flat', { dry: .2 })
  }
  for (let i = 0; i < 90; i++) {
    const Z = 2.8 * Math.pow(ZS / 2.8, rnd()), [x, y] = G(stream(Z) + j(.6) * sw(Z), Z)
    dab(pick(['#fff6c9', '#d8fbf0']), px(.012, Z), x, y, 0, px(R(.03, .1), Z), 'round')
  }
  for (const s of [-1, 1]) for (let Z = 2.8; Z < ZS - .4; Z += .085) {
    if (rnd() < .35) continue
    const [x, y] = G(stream(Z) + s * sw(Z) * 1.05 + j(.03), Z)
    dab(pick(['#d8b24a', '#8da836', '#8b6a42', '#3f7f30', '#b9a58a']), px(R(.025, .065), Z), x + px(j(.04), Z), y, j(1.2), px(R(.05, .14), Z))
  }
}
// grass tufts and flowers, far to near
const plants: { X: number, Z: number, k: number }[] = []
for (let i = 0; i < 560; i++) {
  const [X, Z] = sample(.14)
  if (Math.abs(X - stream(Z)) < sw(Z) + .05) continue
  plants.push({ X, Z, k: rnd() })
}
plants.sort((a, b) => b.Z - a.Z)
function flower(x: number, y: number, r: number, petal: string, lite: string, heart: string) {
  for (let i = 0; i < 5; i++) { const a = i * 1.2566 + j(.3); dab(i < 2 ? petal : lite, r * .95, x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .34, a, r * .8, 'filbert', { variation: .12 }) }
  disc(heart, x, y, r * .28, r * .22)
}
for (const { X, Z, k } of plants) {
  const [x, y] = G(X, Z), m = px(1, Z)
  for (let b = 0; b < 4; b++) {
    const lean = j(.12), h = R(.1, .27)
    st(pick(['#2e6b2c', '#8fbf35', '#c9d448', '#1d5540']), m * .022, [[x + j(.05) * m, y], [x + lean * m * .3, y - h * m * .7], [x + lean * m, y - h * m]], 'leaf')
  }
  const hh = R(.14, .3) * m
  if (k < .3) { st('#2d6b2a', m * .012, [[x, y], [x, y - hh]], 'round'); flower(x, y - hh, m * R(.055, .085), '#c81f2c', '#ff4a26', '#2b1630') }
  else if (k < .46) { st('#3d7b2a', m * .01, [[x, y], [x, y - hh]], 'round'); flower(x, y - hh, m * R(.04, .06), '#e8e4f4', '#fffdf0', '#ffb51f') }
  else if (k < .55) { for (let s = 0; s < 7; s++) dab(pick(['#7a4fd0', '#a46ae0', '#4c3cae']), m * .035, x + j(.02) * m, y - hh * .6 - s * m * .025, j(.4), m * .035, 'round') }
  else if (k < .68) flower(x, y - hh * .5, m * R(.035, .055), '#f08a12', '#ffc21c', '#a3480f')
}
// shadow cast by the raised left rim (sun is to the left)
for (let i = 1; i < zs.length; i++) {
  const Z = zs[i], Z0 = zs[i - 1], w = Math.min(.34, hw(Z) * .5)
  st('#143b47', px(w, Z) * .55, [G(cx(Z0) - hw(Z0) + w * .35, Z0), G(cx(Z) - hw(Z) + w * .35, Z)], 'round', { load: .7, dry: 0, variation: .02 })
}
// sunflowers stand up out of the hole
function sunflower(X: number, Z: number, H: number) {
  const m = px(1, Z), [x, y] = G(X, Z), top: Pt = [x + j(.06) * m, y - H * m]
  st('#2c6428', m * .045, [[x, y], [x + .08 * m, y - H * m * .5], top], 'round')
  for (const [f, s] of [[.25, -1], [.45, 1], [.66, -1]]) st(pick(['#3f8a2c', '#69a62f']), m * .11, [[x + .04 * m, y - H * m * f], [x + s * .16 * m, y - H * m * f - .12 * m], [x + s * .3 * m, y - H * m * f - .02 * m]], 'leaf')
  const r = .17 * m
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 15; i++) {
    const a = i / 15 * 6.283 + ring * .21
    st(ring ? pick(['#ffd21f', '#ffe44a', '#ffc414']) : '#e07f0c', r * .42, [[top[0] + Math.cos(a) * r * .35, top[1] + Math.sin(a) * r * .32], [top[0] + Math.cos(a) * r * (1.3 - ring * .15), top[1] + Math.sin(a) * r * (1.12 - ring * .12)]], 'leaf', { variation: .1 })
  }
  disc('#54241c', ...top, r * .52, r * .46)
  for (let i = 0; i < 24; i++) disc(pick(['#8a3f1c', '#2f1420', '#b0601f']), top[0] + j(r * .36), top[1] + j(r * .3), r * .07)
}
// =============== THE OPEN ZIPPER ===============
// sunflowers stand inside the opening, so they are painted over the flaps
const flapAt = (Z: number, s: number, v: number, extra = 0): Pt => G(cx(Z) + s * (hw(Z) + fw(Z, s) * v), Z, lift(Z) * (1 + .9 * Math.sin(v * 3.1416)) * (1 - v * .7) + extra)
for (const s of [-1, 1]) {
  const fold = edge(s, 0, -1), foot = edge(s)
  const tip = zs.map(Z => flapAt(Z, s, 1))
  // shadow the flap throws on the snow (sun is upper left)
  for (let i = 1; i < zs.length; i++) {
    const Z0 = zs[i - 1], Z = zs[i], o = (z: number) => G(cx(z) + s * (hw(z) + fw(z, s) + (s > 0 ? .2 : .07) * Math.min(1, ZS - z)), z - .04)
    fill(s > 0 ? '#717bbd' : '#949fd4', [tip[i - 1], tip[i], o(Z), o(Z0)])
  }
  // thickness of the snow coat where it bends
  for (let i = 1; i < zs.length; i++) fill(s < 0 ? '#aab2e2' : '#e4e3f7', [fold[i - 1], fold[i], foot[i], foot[i - 1]])
  for (let i = 1; i < zs.length; i++) st('#24304f', px(.04, zs[i]), [foot[i - 1], foot[i]], 'round', { variation: .05 })
  // quilted lining
  const bands = ['#8a1f62', '#b42b72', '#d6457c', '#c4356f', '#8f2666']
  for (let b = 0; b < 5; b++) for (let i = 1; i < zs.length; i++)
    fill(bands[b], [flapAt(zs[i - 1], s, b / 5), flapAt(zs[i], s, b / 5), flapAt(zs[i], s, (b + 1) / 5), flapAt(zs[i - 1], s, (b + 1) / 5)])
  for (let i = 0; i < 330; i++) {
    const Z = 2.7 * Math.pow((ZS - .3) / 2.7, rnd()), v = R(.08, .88)
    const c = v < .25 ? pick(['#7c1c5c', '#9a2568']) : v < .65 ? pick(['#d2427a', '#e65c82', '#b83072']) : pick(['#a82c6c', '#8a2464'])
    st(c, px(.035, Z), [flapAt(Z - .09, s, v - .05), flapAt(Z, s, v), flapAt(Z + .1, s, v + .06)], 'filbert', { load: .8, dry: .25 })
  }
  // creases where the heavy cloth buckles
  for (let Z = 2.9; Z < ZS - .7; Z += R(.45, .75)) {
    const at = (v: number, d: number) => flapAt(Z + d + v * .22, s, v, .006)
    fill('#6a1650', [at(.05, 0), at(.55, .03), at(.98, .05), at(.6, .17)])
    st('#f26f92', px(.022, Z), [at(.1, -.03), at(.5, -.02), at(.93, .01)], 'leaf', { variation: .08 })
  }
  // diamond stitching
  for (let Z = 2.5; Z < ZS - .5; Z += .3) for (const d of [1, -1]) {
    const pts: Pt[] = []
    for (let k = 0; k <= 8; k++) { const v = .08 + .8 * k / 8, z = Z + d * (k / 8 - .5) * .55; pts.push(flapAt(Math.min(ZS - .2, Math.max(2.5, z)), s, v, .004)) }
    st('#64154c', px(.014, Z), pts, 'round', { variation: .05 })
    st('#f58a9c', px(.006, Z), pts.map(p => [p[0], p[1] - px(.012, Z)] as Pt), 'round', { load: .8 })
  }
  // soft snow rolled over the fold
  for (let i = 1; i < zs.length; i++) st(s < 0 ? '#f1eefc' : '#fffaf0', px(.05 + .025 * Math.sin(zs[i] * 7 + s), zs[i]) * Math.min(1, (ZS - zs[i]) + .3), [fold[i - 1], fold[i]], 'round', { variation: .08 })
  for (let i = 0; i < 150; i++) {
    const Z = 2.7 * Math.pow((ZS - .3) / 2.7, rnd()), o = R(-.03, .09)
    const c = pick(s < 0 ? ['#eeeafc', '#cdd2f3', '#aab2e2'] : ['#fffaf0', '#f3efff', '#d5d8f6'])
    st(c, px(R(.03, .065), Z), [G(cx(Z - .06) + s * (hw(Z - .06) + o), Z - .06, lift(Z)), G(cx(Z + .08) + s * (hw(Z + .08) + o + j(.035)), Z + .08, lift(Z))], 'filbert', { dry: .3 })
  }
  // tape on the free edge
  for (let i = 1; i < zs.length; i++) {
    st('#2e2358', px(.1, zs[i]) * Math.min(1, ZS - zs[i] + .35), [flapAt(zs[i - 1], s, .96), flapAt(zs[i], s, .96)], 'round', { variation: .04 })
  }
}
// brass teeth along both free edges
const teeth: [number, number][] = []
for (let Z = 2.6; Z < ZS - .2; Z += .165) teeth.push([Z, -1], [Z + .05, 1])
teeth.sort((a, b) => b[0] - a[0])
for (const [Z, s] of teeth) {
  const small = .55 + .45 * Math.min(1, (ZS - Z) / 2)
  const T = (z: number, o: number, dh = 0) => G(cx(z) + s * (hw(z) + fw(z, s) + o * small), z, lift(z) * .3 + dh)
  const top: Pt[] = [T(Z, -.03), T(Z + .012, .07), T(Z - .002, .11), T(Z + .03, .145), T(Z + .085, .14), T(Z + .105, .095), T(Z + .09, .07), T(Z + .1, -.03)]
  const drop = (p: Pt[], d: number): Pt[] => p.map(q => [q[0], q[1] + px(d, Z)])
  fill('#4a3470', drop(top, .06))
  fill('#a55f18', drop(top, .028))
  fill('#f5b52b', top)
  st('#fff0a0', px(.02, Z), [T(Z + .07, .005, .01), T(Z + .075, .105, .01)], 'round', { variation: .08 })
}
const suns: [number, number, number][] = [[-1, 6.4, .75], [-1, 5.95, .45], [1, 6.1, .5], [1, 3.9, .62], [-1, 3.45, .34]]
suns.sort((a, b) => b[1] - a[1])
for (const [s, Z, H] of suns) sunflower(cx(Z) + s * (hw(Z) - .17), Z, H)

// =============== THE PULLER ===============
{
  const Zf = 10.9, m = px(1.18, Zf), [fx, fy] = G(cx(Zf) + .05, Zf)
  const q = (x: number, y: number): Pt => [fx + (x + Math.max(0, y - .5) * .24) * m, fy - y * m]
  const shape = (c: string, pts: [number, number][]) => fill(c, pts.map(p => q(...p)))
  const br = (c: string, w: number, pts: [number, number][], tip = 'filbert', o: any = {}) => st(c, w * m, pts.map(p => q(...p)), tip, o)
  // shadow
  for (let i = 0; i < 12; i++) br('#6a6fb4', .11, [[-.3 + i * .1, -.02 - i * .012], [.15 + i * .11, -.04 - i * .016]], 'filbert', { load: .7 })
  // legs mid stride
  br('#27204a', .2, [[-.08, .62], [-.2, .36], [-.25, .1]], 'round')
  br('#342a5c', .2, [[.12, .62], [.27, .42], [.24, .24]], 'round')
  br('#4b2a2e', .17, [[-.33, .07], [-.17, .08]], 'round'); br('#4b2a2e', .15, [[.2, .22], [.34, .2]], 'round')
  // coat, leaning into the pull
  const coat: [number, number][] = [[-.37, .52], [-.27, .9], [-.17, 1.22], [.04, 1.4], [.3, 1.36], [.4, 1.15], [.34, .8], [.36, .54], [.1, .46], [-.1, .55]]
  shape('#c9212f', coat)
  br('#f0432f', .11, [[-.27, .62], [-.21, 1.0], [-.02, 1.3]]); br('#ff7444', .05, [[-.33, .57], [-.25, .93], [-.13, 1.22]])
  br('#8e1538', .15, [[.27, .6], [.26, .95], [.3, 1.22]]); br('#8e1538', .08, [[-.24, .56], [.02, .5], [.26, .57]])
  br('#a51a34', .03, [[.04, .56], [.04, .9], [.14, 1.18]])
  // head with hood
  disc('#c9212f', ...q(.22, 1.55), .22 * m, .21 * m)
  br('#ff6a40', .08, [[.06, 1.55], [.1, 1.7], [.25, 1.74]]); br('#8e1538', .09, [[.4, 1.55], [.35, 1.4], [.2, 1.36]])
  br('#fff1dc', .06, [[.37, 1.68], [.45, 1.56], [.41, 1.42]], 'bristle')
  disc('#fff6e6', ...q(.09, 1.77), .085 * m)
  // striped scarf streaming back toward the warm
  const sc: [number, number][][] = [[[.1, 1.34], [-.2, 1.5], [-.45, 1.22], [-.78, 1.36]], [[.12, 1.29], [-.14, 1.32], [-.36, .98], [-.66, 1.06]]]
  br('#17808c', .12, [[.02, 1.36], [.2, 1.31], [.37, 1.4]], 'round')
  for (const p of sc) { br('#17808c', .12, p, 'flat', { variation: .08, dry: .05 }); br('#8fe0c8', .025, p, 'round') }
  // taut strap from the slider up over the shoulder, both mittens on it
  const S = G(cx(ZS), ZS, .66), top = q(.24, 1.36)
  const along = (t: number): Pt => [S[0] + (top[0] - S[0]) * t, S[1] + (top[1] - S[1]) * t]
  br('#a81b33', .15, [[.27, 1.2], [.52, 1.02], [.3, 1.32]], 'round')
  st('#3a1b22', .095 * m, [S, top], 'round', { variation: .03, dry: 0 })
  st('#e58a2c', .05 * m, [S, top], 'round', { variation: .05, dry: 0 })
  for (let t = .06; t < .94; t += .085) st('#fff0b8', .012 * m, [along(t), along(t + .04)], 'round', { variation: .03 })
  const h1 = along(.74), back = (h1[0] - fx) / m - Math.max(0, (fy - h1[1]) / m - .5) * .24, up = (fy - h1[1]) / m
  br('#e2342f', .15, [[-.1, 1.18], [-.36, .9], [back, up]], 'round')
  disc('#231a48', ...h1, .085 * m); disc('#231a48', ...q(.26, 1.33), .08 * m)
}
// the slider itself
{
  const m = px(1.35, ZS), [x, y] = G(cx(ZS), ZS)
  const q = (a: number, b: number): Pt => [x + a * m, y - b * m]
  for (let i = 0; i < 8; i++) st('#3c2f66', .09 * m, [q(-.25 + i * .03, -.04 - i * .012), q(.3 + i * .03, -.07 - i * .012)], 'filbert', { load: .7 })
  const body = (d: number): Pt[] => [q(-.34, .08 + d), q(-.18, .34 + d), q(.18, .34 + d), q(.34, .08 + d), q(.25, -.05 + d), q(.08, .02 + d), q(-.08, .02 + d), q(-.25, -.05 + d)]
  fill('#7c3d18', body(-.02)); fill('#c87c1a', body(.05)); fill('#ffc936', body(.1))
  st('#fff4b0', .05 * m, [q(-.27, .2), q(-.16, .38), q(.05, .4)], 'round')
  fill('#8a4a16', [q(-.05, .1), q(.05, .1), q(.035, .38), q(-.035, .38)])
  st('#ffe584', .035 * m, [q(-.3, .09), q(-.17, .32)], 'round'); st('#a86416', .035 * m, [q(.3, .09), q(.17, .32)], 'round')
  st('#d98d1e', .06 * m, [q(.27, .19), q(.17, .4)], 'round')
  // eyelet the strap ties through
  st('#7c3d18', .07 * m, [q(-.1, .34), q(-.09, .5), q(.09, .5), q(.1, .34)], 'round')
  st('#ffdc62', .035 * m, [q(-.1, .35), q(-.085, .49), q(.085, .49), q(.1, .35)], 'round')
}

// =============== THE HARE, peeking in ===============
{
  const Z = 5.0, m = px(1, Z), X = cx(Z) - hw(Z) - fw(Z, -1) - .5, [x, y] = G(X, Z)
  const q = (a: number, b: number): Pt => [x + a * m, y - b * m]
  const br = (c: string, w: number, p: Pt[], tip = 'filbert', o: any = {}) => st(c, w * m, p, tip, o)
  for (let i = 0; i < 10; i++) br('#7b84c4', .08, [q(-.05 + i * .03, -.02 - i * .01), q(.3 + i * .025, -.03 - i * .012)], 'filbert', { load: .65 })
  // ears
  for (const [a, lean] of [[.09, -.1], [.19, .03]]) {
    br('#7a5a66', .085, [q(a, .55), q(a + lean * .4, .75), q(a + lean, .9)], 'leaf', { variation: .08 })
    br('#e8929a', .033, [q(a, .6), q(a + lean * .4, .74), q(a + lean * .85, .85)], 'leaf')
  }
  disc('#b08c84', ...q(-.02, .2), .2 * m, .2 * m)       // haunch
  br('#b08c84', .25, [q(-.02, .22), q(.09, .3), q(.15, .42)], 'round')
  disc('#b79489', ...q(.18, .52), .13 * m, .115 * m)     // head
  for (let i = 0; i < 120; i++) {
    const [ox, oy, rx, ry] = pick([[-.02, .2, .19, .19], [.08, .32, .11, .13], [.18, .52, .11, .1]])
    const u = j(1), v = j(1)
    if (u * u + v * v > 1) continue
    const c = u - v < -.5 ? pick(['#e6cfbc', '#f4e2cc']) : u - v > .6 ? pick(['#76596c', '#8a6874']) : pick(['#b08c84', '#c2a092', '#9c7a7a'])
    br(c, .028, [q(ox + u * rx, oy + v * ry), q(ox + u * rx - .04, oy + v * ry - .035)], 'bristle')
  }
  br('#fff0de', .085, [q(.23, .41), q(.2, .28), q(.17, .12)])
  br('#9c7a7a', .055, [q(.19, .25), q(.22, .02)], 'round'); br('#c2a092', .05, [q(.11, .23), q(.14, .01)], 'round')
  br('#8a6874', .07, [q(-.14, .03), q(.07, .03)], 'round')
  disc('#fffaf0', ...q(-.2, .15), .055 * m)
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; br(pick(['#fffaf0', '#f1e4e0']), .025, [q(-.2 + Math.cos(a) * .035, .15 + Math.sin(a) * .035), q(-.2 + Math.cos(a) * .09, .15 + Math.sin(a) * .09)], 'leaf') }
  disc('#231430', ...q(.225, .545), .024 * m); disc('#ffffff', ...q(.218, .556), .008 * m)
  disc('#c05a68', ...q(.305, .495), .018 * m, .014 * m)
  br('#5a3c50', .006, [q(.3, .485), q(.27, .465), q(.25, .475)], 'round')
  for (const d of [-.015, .025]) br('#fff6e8', .004, [q(.28, .48 + d), q(.42, .48 + d * 2.4)], 'round')
}

// =============== butterflies, petals and snow ===============
function butterfly(x: number, y: number, r: number, a: number, c: string, c2: string) {
  const q = (u: number, v: number): Pt => [x + (u * Math.cos(a) - v * Math.sin(a)) * r, y + (u * Math.sin(a) + v * Math.cos(a)) * r]
  for (const s of [-1, 1]) {
    fill('#33163c', [q(0, -.1), q(s * .55, -.95), q(s * 1.12, -.82), q(s * .95, -.1), q(s * .2, .08), q(s * .8, .25), q(s * .68, .75), q(s * .25, .66), q(0, .2)])
    fill(c, [q(s * .08, -.12), q(s * .56, -.8), q(s * .95, -.72), q(s * .8, -.17)])
    fill(c2, [q(s * .1, .13), q(s * .65, .28), q(s * .57, .6), q(s * .28, .55)])
  }
  st('#22102c', r * .16, [q(0, -.4), q(0, .55)], 'round')
  for (const s of [-1, 1]) st('#22102c', r * .045, [q(0, -.38), q(s * .2, -.75), q(s * .38, -.85)], 'round')
}
butterfly(350, 838, 34, -.35, '#ff8a1e', '#ffc83a')
butterfly(905, 790, 27, .4, '#ff5a3c', '#ffb02e')
butterfly(822, 672, 17, -.2, '#ffc52a', '#ffe66a')
butterfly(268, 700, 13, .3, '#38bfe0', '#9be8ee')
butterfly(1035, 935, 21, -.5, '#38bfe0', '#9be8ee')
// petals carried up and out on the warm air
for (let i = 0; i < 90; i++) {
  const t = rnd(), s = rnd() < .62 ? 1 : -1
  const x = 600 + s * (90 + t * 420) + j(70), y = 960 - t * 520 + j(80)
  dab(pick(['#ff3e2c', '#ff7a1a', '#ffc21c', '#f0526a']), R(5, 11) * (1 - t * .4), x, y, R(-3, 3), R(9, 20) * (1 - t * .4), 'leaf')
}
// falling snow, smaller far away, none over the warm hole
for (let i = 0; i < 420; i++) {
  const x = R(0, 1200), y = R(0, 1500), r = Math.pow(rnd(), 3) * 4.2 + 1
  if (y > 830 && Math.abs(x - 600) < (y - 830) * .85 + 40) continue
  if ((Math.abs(x - 675) < 90 && Math.abs(y - 690) < 110) || (Math.abs(x - 182) < 80 && Math.abs(y - 1050) < 100)) continue
  disc(y < 420 ? pick(['#f4eefc', '#d9d6f2']) : '#fffdf8', x, y, r, r * .92)
}

export const study = { title: 'Unzipping Winter', width: 1200, height: 1500, paper: '#b9c3e6', strokes }
