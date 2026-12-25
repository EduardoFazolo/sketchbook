// What the snow keeps: a winter cross-section, with everything asleep under it.
type Pt = [number, number]
type S = any
const strokes: S[] = []
let seed = 2412
const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const vary = (a: number) => (2 * rnd() - 1) * a
const range = (a: number, b: number) => a + (b - a) * rnd()
const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)]
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const mix = (a: string, b: string, t: number) => '#' + [1, 3, 5].map(i =>
  Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - clamp(t)) + parseInt(b.slice(i, i + 2), 16) * clamp(t)).toString(16).padStart(2, '0')).join('')
const n = (v: number) => v.toFixed(1)
const P = (p: Pt) => n(p[0]) + ' ' + n(p[1])

const fill = (d: string, color: string) => strokes.push({ d, color, width: 0 })
const line = (d: string, color: string, width: number, tip = 'round', load = 1, dry = 0, clip?: string) =>
  strokes.push({ d, color, width, brush: { tip, load, dry, mix: 0, variation: 0.08, ...(clip && (tip === 'mist' || tip === 'glow') ? { clip } : {}) } })
// Brush clips only work on light tips, so hard brushes are tested against the outline here.
const polys = new Map<string, Pt[]>()
function inside(d: string, x: number, y: number) {
  let poly = polys.get(d)
  if (!poly) {
    poly = []
    let at: Pt = [0, 0]
    for (const [, cmd, args] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
      const v = (args.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
      const size = cmd === 'C' ? 6 : cmd === 'Q' ? 4 : 2
      for (let i = 0; i + size <= v.length; i += size) {
        const c: Pt[] = [at]
        for (let j = 0; j < size; j += 2) c.push([v[i + j], v[i + j + 1]])
        for (let k = 1; k <= 10; k++) {
          let r = c
          while (r.length > 1) r = r.slice(1).map((b, j) => [r[j][0] + (b[0] - r[j][0]) * k / 10, r[j][1] + (b[1] - r[j][1]) * k / 10] as Pt)
          poly.push(r[0])
        }
        at = c[c.length - 1]
      }
    }
    polys.set(d, poly)
  }
  let odd = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[j]
    if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) odd = !odd
  }
  return odd
}
const mist = (x: number, y: number, size: number, color: string, load: number, clip?: string) =>
  line(`M${n(x)} ${n(y)}l1 0`, color, size, 'mist', load, 0, clip)
const glow = (x: number, y: number, size: number, color: string, load: number, clip?: string) =>
  line(`M${n(x)} ${n(y)}l1 0`, color, size, 'glow', load, 0.1, clip)
const ellipse = (x: number, y: number, rx: number, ry: number) =>
  `M${n(x - rx)} ${n(y)}C${n(x - rx)} ${n(y - ry * 1.333)} ${n(x + rx)} ${n(y - ry * 1.333)} ${n(x + rx)} ${n(y)}C${n(x + rx)} ${n(y + ry * 1.333)} ${n(x - rx)} ${n(y + ry * 1.333)} ${n(x - rx)} ${n(y)}Z`
// A closed wobbly outline through points on an ellipse.
function blob(x: number, y: number, rx: number, ry: number, rough: number, count = 14) {
  const pts: Pt[] = []
  for (let i = 0; i < count; i++) {
    const a = i / count * Math.PI * 2, r = 1 + vary(rough)
    pts.push([x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r])
  }
  return smooth(pts, true)
}
function smooth(pts: Pt[], closed = false) {
  const at = (i: number) => closed ? pts[(i + pts.length) % pts.length] : pts[Math.max(0, Math.min(pts.length - 1, i))]
  let d = 'M' + P(pts[0])
  for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2)
    d += 'C' + P([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6]) + ' ' + P([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6]) + ' ' + P(c)
  }
  return closed ? d + 'Z' : d
}

const W = 1600, H = 2000

// ---------- sky ----------
const skyStops = ['#121a38', '#1d2c52', '#2f4a6e', '#66708a', '#c98a78', '#f2b978']
const sky = (t: number) => {
  const p = clamp(t) * (skyStops.length - 1), i = Math.min(skyStops.length - 2, Math.floor(p))
  return mix(skyStops[i], skyStops[i + 1], p - i)
}
for (let y = 0; y < 620; y += 6) fill(`M0 ${y}H${W}V${y + 7}H0Z`, sky(y / 560))
for (let i = 0; i < 70; i++) {
  const y = range(30, 500), x = vary(800) + 800
  line(`M${n(x)} ${n(y)}q${n(range(60, 220))} ${n(vary(8))} ${n(range(200, 460))} ${n(vary(12))}`, mix(sky(y / 560), pick(['#ffffff', '#0d1430', '#e79a86']), 0.12), range(5, 18), 'bristle', 0.5, 0.6)
}
for (let i = 0; i < 260; i++) {
  const x = range(0, W), y = rnd() ** 1.7 * 300
  line(`M${n(x)} ${n(y)}l.1 0`, mix('#fff3d6', sky(y / 560), rnd() * 0.5), range(1.4, 4.2))
}
for (const [x, y, s] of [[470, 96, 13], [812, 205, 9], [1480, 76, 11], [132, 228, 8]]) {
  glow(x, y, s * 7, '#ffe9bd', 0.35)
  fill(`M${x} ${y - s}Q${x + 1} ${y - 1} ${x + s} ${y}Q${x + 1} ${y + 1} ${x} ${y + s}Q${x - 1} ${y + 1} ${x - s} ${y}Q${x - 1} ${y - 1} ${x} ${y - s}Z`, '#fff3d6')
}
// crescent moon
glow(268, 176, 300, '#f6d9a0', 0.22)
fill('M283 118C340 130 352 214 292 238C260 250 224 238 210 214C262 228 308 196 306 160C305 140 296 126 283 118Z', '#ffedc2')

// far hills and firs
function hill(base: number, amp: number, phase: number, color: string) {
  const pts: Pt[] = []
  for (let x = -40; x <= W + 40; x += 160) pts.push([x, base + Math.sin(x * 0.0041 + phase) * amp + vary(7)])
  fill(smooth(pts) + `L${W + 40} 700L-40 700Z`, color)
}
function fir(x: number, y: number, h: number, color: string) {
  let d = `M${n(x)} ${n(y - h)}`
  const tiers = 5
  for (let i = 1; i <= tiers; i++) d += `L${n(x + h * 0.23 * i / tiers + 2)} ${n(y - h + h * i / tiers)}L${n(x + h * 0.1 * i / tiers)} ${n(y - h + h * (i - 0.18) / tiers)}`
  d += `L${n(x)} ${n(y + 4)}`
  for (let i = tiers; i >= 1; i--) d += `L${n(x - h * 0.1 * i / tiers)} ${n(y - h + h * (i - 0.18) / tiers)}L${n(x - h * 0.23 * i / tiers - 2)} ${n(y - h + h * i / tiers)}`
  fill(d + 'Z', color)
}
hill(468, 26, 1.2, '#7b6f8e')
for (let i = 0; i < 90; i++) { const x = range(0, W); fir(x, 468 + Math.sin(x * 0.0041 + 1.2) * 26 + range(4, 24), range(24, 58), mix('#4d5075', '#6d6588', rnd())) }
hill(516, 20, 4.1, '#8f8caf')
for (const [x, h] of [[58, 130], [112, 92], [168, 64], [1520, 118], [1462, 76], [1572, 92], [622, 48], [654, 66], [690, 40]]) fir(x, 516 + Math.sin(x * 0.0041 + 4.1) * 20 + 14, h, '#2c3659')

// ---------- snow ground ----------
const top: Pt[] = [[-40, 556], [160, 540], [330, 566], [480, 588], [640, 552], [840, 534], [1040, 556], [1200, 540], [1380, 562], [1640, 538]]
const soil: Pt[] = [[-40, 672], [200, 650], [380, 668], [520, 690], [700, 660], [920, 646], [1120, 668], [1300, 650], [1480, 676], [1640, 658]]
const snowD = smooth(top) + 'L1640 760L-40 760Z'
fill(snowD, '#c9d3ea')
for (let i = 0; i < 46; i++) {
  const x = range(0, W), y = range(562, 660)
  mist(x, y, range(50, 170), pick(['#eef0f8', '#f7efe8', '#93a4cf', '#dfe5f4']), range(0.3, 0.6), snowD)
}
line(smooth(top.map(p => [p[0], p[1] + 5] as Pt)), '#fdf3e6', 6, 'filbert', 1, 0, snowD)
for (let i = 0; i < 150; i++) {
  const x = range(0, W), y = range(575, 660)
  line(`M${n(x)} ${n(y)}q${n(range(15, 35))} ${n(vary(9))} ${n(range(40, 90))} ${n(vary(6))}`, pick(['#9dacd4', '#eef1fa', '#b4c0e0']), range(2, 6), 'filbert', 0.8, 0.3)
}

// ---------- earth ----------
const earthD = smooth(soil) + `L1640 2040L-40 2040Z`
fill(earthD, '#3a2230')
const bands: [number, string][] = [[700, '#5b3330'], [830, '#4d2b32'], [1040, '#3f2533'], [1330, '#342033'], [1600, '#291b31'], [1850, '#1f162b']]
for (const [y, c] of bands) {
  const pts: Pt[] = []
  for (let x = -40; x <= 1640; x += 210) pts.push([x, y + vary(34)])
  fill(y < 720 ? earthD : smooth(pts) + 'L1640 2040L-40 2040Z', c)
}
for (let i = 0; i < 2600; i++) {
  const x = range(0, W), y = range(690, H)
  const base = y < 830 ? '#5b3330' : y < 1040 ? '#4d2b32' : y < 1330 ? '#3f2533' : y < 1600 ? '#342033' : '#261a30'
  line(`M${n(x)} ${n(y)}q${n(range(8, 22))} ${n(vary(7))} ${n(range(18, 48))} ${n(vary(8))}`, mix(base, pick(['#a0603f', '#120b1c', '#6c4a6a', '#000000']), range(0.12, 0.36)), range(4, 13), 'filbert', 0.9, 0.35)
}
// dark turf under the snow
line(smooth(soil), '#2a1a28', 20, 'round')
for (let i = 0; i < 520; i++) {
  const x = range(0, W), k = soil.findIndex(p => p[0] >= x), a = soil[k - 1], b = soil[k]
  const y = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])
  if (rnd() < 0.55) line(`M${n(x)} ${n(y)}q${n(vary(8))} ${n(range(10, 24))} ${n(vary(16))} ${n(range(18, 52))}`, pick(['#8a5a43', '#2a1a28', '#a8764c']), range(1.2, 3), 'leaf')
  else line(`M${n(x)} ${n(y - 6)}q${n(vary(6))} ${n(-range(12, 24))} ${n(vary(20))} ${n(-range(20, 46))}`, pick(['#c99a5b', '#8d6a52', '#e2bd7e']), range(2, 4.5), 'leaf')
}
// stones
function stone(x: number, y: number, r: number) {
  const d = blob(x, y, r, r * 0.68, 0.16, 9)
  fill(blob(x + 4, y + 7, r * 1.04, r * 0.7, 0.08, 9), '#190f20')
  const c = pick(['#6a5466', '#7a5c58', '#54485f', '#86705f'])
  fill(d, c)
  mist(x - r * 0.3, y - r * 0.45, r * 1.5, '#d9b6a0', 0.45, d)
  mist(x + r * 0.35, y + r * 0.5, r * 1.6, '#201428', 0.6, d)
}
for (const [x, y, r] of [[96, 990, 56], [178, 1036, 26], [1530, 830, 44], [1496, 1256, 62], [1446, 1310, 24], [92, 1340, 34], [560, 1620, 30], [1080, 1700, 66], [1158, 1742, 26], [1500, 1860, 80], [96, 1915, 48], [1050, 790, 24], [520, 1930, 42], [1010, 1920, 22], [900, 700, 16], [640, 820, 20]]) stone(x, y, r)
for (let i = 0; i < 230; i++) {
  const x = range(0, W), y = range(710, 1990), r = range(2, 8)
  fill(ellipse(x, y, r, r * 0.7), pick(['#7d5a5c', '#a07a62', '#1b1124', '#5d4a63']))
}

// ---------- burrows ----------
function chamber(x: number, y: number, rx: number, ry: number) {
  const d = blob(x, y, rx, ry, 0.05, 16)
  fill(blob(x, y + 2, rx + 30, ry + 28, 0.05, 18), '#7a4636')
  fill(blob(x, y, rx + 14, ry + 13, 0.045, 18), '#24121f')
  fill(d, '#4a2430')
  mist(x, y + ry * 0.25, rx * 2.1, '#a9573a', 0.8, d)
  mist(x, y + ry * 0.45, rx * 1.35, '#e08a45', 0.65, d)
  mist(x, y - ry * 1.05, rx * 1.9, '#1d0d1c', 0.8, d)
  for (let i = 0; i < rx * ry / 260; i++) {
    const a = range(0, 6.283), r = range(0.82, 1)
    const px = x + Math.cos(a) * rx * r, py = y + Math.sin(a) * ry * r
    line(`M${n(px)} ${n(py)}l${n(-Math.sin(a) * 22)} ${n(Math.cos(a) * 18)}`, pick(['#2b1422', '#b4673f', '#5e2d31']), range(3, 9), 'filbert', 0.7, 0.4, d)
  }
  return d
}
// tunnel from the snow down into the den
const tunnel = 'M404 668C384 730 300 770 318 880C332 980 420 1000 500 1050'
line(tunnel, '#7a4636', 134)
line(tunnel, '#24121f', 108)
line(tunnel, '#4a2430', 84)
line('M392 670C360 740 312 790 332 884C346 960 420 990 490 1030', '#8a4636', 30, 'bristle', 0.8, 0.5)
// a mound of thrown snow with the doorway in it
const mound = 'M262 648C304 636 318 556 402 548C488 550 500 628 552 642C510 652 488 650 478 660L334 664C314 650 292 652 262 648Z'
fill(mound, '#dde3f4')
mist(370, 570, 150, '#fff6ea', 0.8, mound)
mist(500, 640, 150, '#8f9dcb', 0.6, mound)
// the dark doorway opens straight into the passage
fill('M346 650C346 570 468 566 470 650C470 690 462 706 452 722L350 722C344 700 346 676 346 650Z', '#24121f')
line('M404 660C398 690 392 708 386 724', '#4a2430', 94)
mist(404, 618, 130, '#170a16', 0.9)
line('M346 636C350 564 464 562 470 636', '#f7f6fc', 9, 'filbert')
const DX = 790, DY = 1178
chamber(DX, DY, 455, 345)

// roots
function root(x: number, y: number, a: number, len: number, w: number) {
  if (w < 1.3 || len < 16) return
  const bend = vary(0.5)
  const m: Pt = [x + Math.cos(a + bend) * len * 0.55, y + Math.sin(a + bend) * len * 0.55]
  const e: Pt = [x + Math.cos(a) * len, y + Math.sin(a) * len]
  line(`M${n(x)} ${n(y)}Q${P(m)} ${P(e)}`, '#1d1020', w + 4)
  line(`M${n(x)} ${n(y)}Q${P(m)} ${P(e)}`, mix('#c2906a', '#7a5058', (y - 650) / 500), w)
  root(e[0], e[1], a + vary(0.5), len * range(0.66, 0.84), w * 0.68)
  if (rnd() < 0.85) root(m[0], m[1], a + (rnd() < 0.5 ? -1 : 1) * range(0.6, 1.1), len * range(0.45, 0.65), w * 0.45)
}
const TX = 1195
root(TX - 30, 650, 2.55, 150, 30)
root(TX, 660, 1.62, 110, 24)
root(TX + 34, 650, 0.55, 140, 28)
root(TX + 40, 645, 0.12, 120, 14)
root(TX - 40, 645, 3.02, 130, 15)

// ---------- the fox ----------
const S0 = 1.24, FX = DX + 14, FY = DY + 16
// Map a path written around the fox's own centre onto the page.
const F = (d: string) => {
  let i = 0
  return d.replace(/-?\d+(\.\d+)?/g, v => n((i++ % 2 ? FY : FX) + +v * S0))
}
const q = (x: number, y: number): Pt => [FX + x * S0, FY + y * S0]
// nest bedding
function straw(x: number, y: number, rx: number, ry: number, count: number, len: number) {
  for (let i = 0; i < count; i++) {
    const a = range(0, 6.283), r = Math.sqrt(rnd())
    const px = x + Math.cos(a) * rx * r, py = y + Math.sin(a) * ry * r, t = vary(0.55), l = range(len * 0.5, len)
    line(`M${n(px - l / 2)} ${n(py - t * l / 2)}q${n(l / 2)} ${n(vary(14) + t * l / 2)} ${n(l)} ${n(t * l)}`, pick(['#d9a65a', '#a86d3c', '#f0c77a', '#7c4a35', '#c1844a']), range(2.5, 6), 'leaf')
  }
}
straw(DX + 10, DY + 258, 390, 76, 520, 90)
mist(FX, FY + 190, 620, '#3a1520', 0.6)

// Fur: short tapered dabs following a flow, clipped to a shape.
function fur(clip: string, box: number[], flow: (x: number, y: number) => number, color: (x: number, y: number) => string, step: number, len: number, width: number) {
  for (let y = box[1]; y < box[3]; y += step) for (let x = box[0]; x < box[2]; x += step) {
    const px = x + vary(step * 0.6), py = y + vary(step * 0.6), a = flow(px, py) + vary(0.16), l = len * range(0.6, 1.3)
    const s = q(px - Math.cos(a) * l / 2, py - Math.sin(a) * l / 2), e = q(px + Math.cos(a) * l / 2, py + Math.sin(a) * l / 2)
    const c = q(px, py)
    if (!inside(clip, c[0], c[1]) || !inside(clip, (s[0] + c[0]) / 2, (s[1] + c[1]) / 2) || !inside(clip, (e[0] + c[0]) / 2, (e[1] + c[1]) / 2)) continue
    line(`M${P(s)}Q${P([(s[0] + e[0]) / 2 + vary(4), (s[1] + e[1]) / 2 + vary(4)])} ${P(e)}`, color(px, py), width * range(0.7, 1.3), 'leaf')
  }
}
const tone = (t: number) => {
  const c = ['#ffc46a', '#f6913a', '#e2662a', '#b9421f', '#7e2a24', '#4a1a25']
  const p = clamp(t) * (c.length - 1), i = Math.min(c.length - 2, Math.floor(p))
  return mix(c[i], c[i + 1], p - i)
}
// Ragged tufts along an edge, so the silhouette reads as fur.
function fringe(pts: Pt[], lean: number, color: string, len: number, width: number) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], d = Math.hypot(bx - ax, by - ay), t = Math.atan2(by - ay, bx - ax)
    for (let u = 0; u < d; u += 7) {
      const x = ax + (bx - ax) * u / d, y = ay + (by - ay) * u / d, a = t - lean + vary(0.2), l = len * range(0.6, 1.3)
      line(`M${P(q(x - Math.cos(t) * 8, y - Math.sin(t) * 8 + 3))}L${P(q(x + Math.cos(a) * l, y + Math.sin(a) * l))}`, color, width * range(0.6, 1.2), 'leaf')
    }
  }
}

const body = F('M-168 -62C-130 -170 0 -226 118 -208C248 -190 332 -92 326 32C322 130 262 196 160 206C60 214 -60 190 -110 130C-160 80 -188 0 -168 -62Z')
fringe([[-165, -70], [-105, -156], [-10, -207], [100, -213], [200, -180], [275, -113], [318, -30], [325, 50]], 0.42, '#d4572a', 24, 9)
fill(body, '#d85c28')
const bodyTone = (x: number, y: number) => tone(0.34 + (y + 80) / 520 + (x - 60) / 1100 - 0.34 * Math.exp(-((x - 40) ** 2 + (y + 160) ** 2) / 14000) + vary(0.1))
fur(body, [-190, -230, 340, 220], (x, y) => Math.atan2(y - 40, x - 40) + Math.PI / 2, bodyTone, 9, 32, 7)
// haunch and shoulder
mist(...q(95, 100), 250, '#4a1424', 0.55, body)
const haunch = F('M70 135C60 20 130 -55 210 -35C295 -12 312 90 262 148C215 195 90 200 70 135Z')
fur(haunch, [60, -50, 310, 190], (x, y) => Math.atan2(y - 90, x - 180) + Math.PI / 2, (x, y) => tone(0.2 + (y + 30) / 330 + vary(0.09)), 8, 28, 6)
line(F('M72 128C62 20 132 -55 212 -36C262 -24 292 8 303 46'), '#8a2c22', 6, 'leaf')
line(F('M-100 -120C-40 -90 -5 -50 12 10'), '#a63a20', 7, 'leaf')

// tail, wrapped round the front
const tail = F('M304 0C372 118 298 250 140 272C20 290 -140 284 -240 238C-322 200 -356 118 -330 40C-322 14 -300 4 -288 18C-272 82 -220 116 -140 130C-40 148 90 146 170 116C236 90 262 40 248 -20C262 -44 288 -30 304 0Z')
mist(...q(0, 130), 420, '#3b1020', 0.55, body)
fringe([[308, 12], [336, 90], [306, 188], [232, 248], [140, 272], [20, 286], [-110, 279], [-205, 255]], 0.45, '#c44a24', 30, 11)
fringe([[-205, 255], [-285, 212], [-332, 140], [-338, 70], [-326, 30]], 0.45, '#f6e3cf', 30, 11)
fill(tail, '#cf5025')
const tailFlow = (x: number, y: number) => Math.atan2((y - 40) / 2.6, (x + 10) / 10) + Math.PI / 2
fill(F('M-328 36C-322 14 -300 4 -288 18C-276 66 -250 100 -214 118L-232 128L-196 154L-224 164L-188 198L-216 204L-190 252C-210 250 -226 244 -240 238C-322 200 -356 118 -328 36Z'), '#f7e6d8')
const whiteTip = (x: number, y: number) => x + (y - 150) * 0.35 < -205 + 16 * Math.sin(y * 0.16) + vary(16)
fur(tail, [-360, -40, 370, 290], tailFlow, (x, y) => whiteTip(x, y) ? mix('#fff6e4', '#c59aa2', clamp((y - 130) / 130) + vary(0.18)) : tone(0.3 + (y - 130) / 270 + vary(0.13)), 9, 40, 8)
line(F('M290 70C270 160 160 182 40 186C-60 192 -140 180 -200 156'), '#ffb057', 4, 'leaf', 0.6, 0, tail)

// shade under the head, laid before the ears so it sits behind them
mist(...q(10, -20), 190, '#7a2420', 0.6, body)
line(F('M-120 -84C-70 -112 -6 -98 34 -52C68 -10 78 40 54 80'), '#94321f', 14, 'leaf', 0.85)
// ears
const earL = F('M-142 -38C-176 -84 -188 -142 -184 -192C-140 -172 -96 -124 -74 -70Z')
const earR = F('M-50 -74C-34 -128 0 -168 46 -188C54 -132 46 -72 18 -28Z')
for (const [ear, inner, tip] of [
  [earL, 'M-142 -68C-160 -98 -170 -128 -171 -162C-142 -142 -116 -112 -102 -80Z', 'M-184 -192C-160 -182 -138 -166 -124 -150L-150 -148L-160 -132L-181 -140Z'],
  [earR, 'M-24 -72C-14 -108 8 -142 33 -162C36 -122 30 -86 10 -52Z', 'M46 -188C24 -178 4 -164 -10 -147L16 -146L28 -130L49 -138Z']]) {
  fill(ear, '#d65a27')
  fill(F(inner), '#5a2030')
  fill(F(tip), '#32131f')
}
for (let i = 0; i < 14; i++) {
  line(`M${P(q(-112 + vary(10), -76 + vary(6)))}Q${P(q(-135 + vary(8), -100))} ${P(q(-150 + vary(14), -122 + vary(14)))}`, '#f7d9b4', 3.5, 'leaf')
  line(`M${P(q(2 + vary(10), -66 + vary(6)))}Q${P(q(10 + vary(8), -96))} ${P(q(24 + vary(12), -122 + vary(14)))}`, '#f7d9b4', 3.5, 'leaf')
}

// head resting on the tail
mist(...q(-80, 85), 300, '#35101e', 0.75, tail)
const head = F('M-158 -48C-115 -96 -24 -94 20 -44C54 -6 62 38 34 58L58 70L22 80L34 102C-10 112 -62 112 -112 126C-160 138 -212 160 -252 162C-274 162 -278 140 -262 130C-236 102 -214 72 -208 42C-202 6 -186 -26 -158 -48Z')
fill(head, '#e8702c')
const headFlow = (x: number, y: number) => Math.atan2(y - 145, x + 265)
fur(head, [-280, -100, 65, 165], headFlow, (x, y) => tone(0.2 + (y + 40) / 520 + Math.max(0, x + 40) / 300 + vary(0.09)), 6.5, 20, 5)
const cheek = F('M-264 148C-232 130 -205 108 -170 98C-138 92 -120 100 -92 90C-58 76 -36 56 -12 52C6 52 18 58 28 70L6 74L16 94C-10 112 -62 112 -112 126C-160 138 -212 162 -252 162C-262 162 -268 156 -264 148Z')
fill(cheek, '#fbe8d0')
fur(cheek, [-270, 36, 56, 166], headFlow, (x, y) => mix('#fff8e8', '#dfab92', clamp((y - 90) / 70) + vary(0.2)), 7, 23, 5)
line(F('M-236 116C-214 98 -190 80 -164 62'), '#a83c22', 9, 'leaf')
line(F('M-150 -34C-110 -68 -56 -70 -18 -46'), '#ffc276', 4, 'leaf', 0.7)
// closed eyes
line(F('M-164 30C-146 54 -116 56 -94 34'), '#2a0e1a', 8, 'leaf')
line(F('M-166 32C-148 46 -130 50 -116 49'), '#2a0e1a', 5, 'round')
line(F('M-94 34C-82 26 -72 20 -60 18'), '#5a1d20', 5, 'leaf')
for (const [a, b, c, d] of [[-148, 47, -156, 62], [-132, 52, -134, 68], [-114, 50, -110, 64]]) line(`M${P(q(a, b))}L${P(q(c, d))}`, '#3a1420', 3.2, 'leaf')
line(F('M-158 14C-140 30 -118 32 -100 18'), '#ffd08a', 4, 'leaf')
line(F('M-196 26C-192 36 -186 42 -178 46'), '#451722', 4.5, 'leaf')
// nose and mouth
fill(F('M-270 136C-266 124 -248 124 -238 133C-236 146 -246 156 -258 156C-268 154 -273 146 -270 136Z'), '#27101c')
line(F('M-260 133Q-254 129 -247 133'), '#b98a92', 4)
line(F('M-250 156C-228 158 -208 148 -192 138'), '#7a3438', 3.6, 'leaf')
for (let i = 0; i < 9; i++) {
  const x = -228 + vary(14), y = 132 + vary(9)
  line(`M${P(q(x, y))}l.1 0`, '#9a5a4a', 3)
  if (i < 6) line(`M${P(q(x, y))}Q${P(q(x - 30, y + 2 + i * 6))} ${P(q(x - 66 + vary(10), y - 8 + i * 13))}`, '#fff0da', 2, 'leaf', 0.8)
}
// forepaws under the chin
for (const [x, y, k] of [[-44, 140, 0.86], [-108, 150, 1]] as [number, number, number][]) {
  const P2 = (d: string) => { let i = 0; return F(d.replace(/-?\d+(\.\d+)?/g, v => n((i++ % 2 ? y : x) + +v * k))) }
  fill(P2('M-44 4C-46 -16 -20 -18 0 -16C30 -18 58 -12 62 4C60 22 20 24 -6 22C-28 26 -44 20 -44 4Z'), '#2c111c')
  line(P2('M-6 -11Q26 -16 54 -2'), '#8c3a2a', 7 * k, 'leaf')
  for (const t of [-30, -15, 0]) line(P2(`M${t} 3Q${t - 7} 10 ${t - 2} 20`), '#a85a48', 3.2, 'leaf')
}
glow(FX + 40, FY - 80, 640, '#ff9a48', 0.13)

// ---------- dormouse ----------
const mx = 1345, my = 965
chamber(mx, my, 150, 122)
straw(mx, my + 48, 122, 52, 260, 62)
const mb = blob(mx + 4, my + 8, 80, 68, 0.02, 14)
fill(mb, '#d98d48')
function tufts(clip: string, x: number, y: number, rx: number, ry: number, cols: string[], count: number, len: number, width: number, swirl = Math.PI / 2) {
  for (let i = 0; i < count; i++) {
    const px = x + vary(rx), py = y + vary(ry), a = Math.atan2(py - y, px - x) + swirl + vary(0.2)
    const t = clamp((py - y + ry) / (2 * ry) + vary(0.25))
    if (!inside(clip, px, py) || !inside(clip, px + Math.cos(a) * len * 0.7, py + Math.sin(a) * len * 0.7)) continue
    line(`M${n(px)} ${n(py)}l${n(Math.cos(a) * len)} ${n(Math.sin(a) * len)}`, cols[Math.min(cols.length - 1, Math.floor(t * cols.length))], width, 'leaf', 1, 0, clip)
  }
}
tufts(mb, mx + 4, my + 8, 82, 70, ['#ffcb7c', '#eda255', '#cf7b3c', '#9d5032'], 420, 17, 4.5)
const mh = blob(mx - 26, my + 14, 46, 40, 0.02, 12)
fill(ellipse(mx - 58, my - 20, 17, 19), '#b4633c')
fill(ellipse(mx - 57, my - 18, 9, 11), '#f2b29a')
fill(ellipse(mx - 6, my - 26, 16, 18), '#b4633c')
fill(ellipse(mx - 7, my - 24, 8, 10), '#f2b29a')
fill(mh, '#eca358')
tufts(mh, mx - 26, my + 14, 48, 42, ['#ffd690', '#f2ab5c', '#d8854a'], 170, 11, 3.5)
line(`M${mx - 56} ${my + 12}q9 10 20 1`, '#3a1622', 4.5, 'round')
line(`M${mx - 22} ${my + 13}q9 9 19 -1`, '#3a1622', 4.5, 'round')
fill(ellipse(mx - 31, my + 30, 6, 4.5), '#8e3b40')
for (const [dx, dy] of [[-46, -8], [-48, 6], [-42, 18], [46, -6], [48, 8]]) line(`M${mx - 31 + Math.sign(dx) * 9} ${my + 32}q${dx * 0.6} ${dy * 0.3} ${dx} ${dy}`, '#ffeacb', 1.6, 'leaf')
// the tail drawn up over like a blanket
const mt = `M${mx + 80} ${my + 6}C${mx + 92} ${my + 66} ${mx + 26} ${my + 90} ${mx - 34} ${my + 70}C${mx - 60} ${my + 62} ${mx - 70} ${my + 44} ${mx - 66} ${my + 36}`
line(mt, '#8f4830', 33)
line(mt, '#d8894a', 25)
for (let i = 0; i < 190; i++) {
  const t = rnd(), u = 1 - t
  const x = u ** 3 * (mx + 80) + 3 * u * u * t * (mx + 92) + 3 * u * t * t * (mx + 26) + t ** 3 * (mx - 34), y = u ** 3 * (my + 6) + 3 * u * u * t * (my + 66) + 3 * u * t * t * (my + 90) + t ** 3 * (my + 70)
  line(`M${n(x + vary(11))} ${n(y + vary(11))}l${n(-range(8, 18))} ${n(vary(10) - 6 * t)}`, pick(['#ffd08a', '#e9a060', '#b86438']), 3.5, 'leaf')
}

// ---------- hedgehog ----------
const hx = 1335, hy = 1672
chamber(hx, hy, 188, 142)
function leafShape(x: number, y: number, a: number, l: number, color: string, vein = '#f3b56b') {
  const c = Math.cos(a), s = Math.sin(a)
  const p = (u: number, v: number) => P([x + c * u * l - s * v * l, y + s * u * l + c * v * l])
  fill(`M${p(-0.5, 0)}C${p(-0.25, -0.34)} ${p(0.2, -0.3)} ${p(0.5, 0)}C${p(0.2, 0.3)} ${p(-0.25, 0.34)} ${p(-0.5, 0)}Z`, color)
  line(`M${p(-0.66, 0.03)}Q${p(0, -0.06)} ${p(0.36, 0)}`, mix(color, vein, 0.5), 2.5, 'leaf')
  for (const u of [-0.2, 0.05, 0.25]) for (const v of [-1, 1]) line(`M${p(u - 0.08, 0)}L${p(u + 0.08, v * 0.14)}`, mix(color, vein, 0.45), 1.6, 'leaf')
}
const autumn = ['#c8562c', '#e08a35', '#9b3a2c', '#d9a840', '#7b4a2e']
for (let i = 0; i < 24; i++) leafShape(hx + vary(160), hy + range(55, 108), vary(0.7), range(52, 82), pick(autumn))
const hb = `M${hx - 108} ${hy + 72}C${hx - 120} ${hy - 30} ${hx - 40} ${hy - 82} ${hx + 24} ${hy - 76}C${hx + 100} ${hy - 68} ${hx + 134} ${hy + 4} ${hx + 118} ${hy + 72}Z`
fill(hb, '#4b2a2c')
const spine = (x: number, y: number) => {
  const a = Math.atan2(y - (hy + 70), x - (hx - 45)) + 0.35 + vary(0.3), l = range(22, 40)
  line(`M${n(x)} ${n(y)}l${n(Math.cos(a) * l)} ${n(Math.sin(a) * l)}`, pick(['#2a1620', '#6e4033', '#a86f48', '#e9c08a', '#4b2a2c', '#f8e3bb']), range(3, 5), 'leaf')
}
for (let y = hy - 76; y < hy + 66; y += 9) for (let x = hx - 90; x < hx + 120; x += 9)
  if (((x - hx - 6) / 116) ** 2 + ((y - hy - 40) / 116) ** 2 < 1) spine(x + vary(5), y + vary(5))
const hf = `M${hx - 62} ${hy - 6}C${hx - 110} ${hy - 4} ${hx - 128} ${hy + 40} ${hx - 164} ${hy + 58}C${hx - 176} ${hy + 68} ${hx - 162} ${hy + 82} ${hx - 144} ${hy + 80}C${hx - 108} ${hy + 90} ${hx - 60} ${hy + 92} ${hx - 34} ${hy + 68}C${hx - 18} ${hy + 40} ${hx - 30} ${hy - 4} ${hx - 62} ${hy - 6}Z`
fill(hf, '#e2ab78')
tufts(hf, hx - 90, hy + 40, 75, 50, ['#f6d3a0', '#e6b37e', '#bd7d5a'], 200, 12, 3.2, 0.1)
fill(ellipse(hx - 60, hy + 12, 14, 15), '#a96048')
fill(ellipse(hx - 60, hy + 14, 7, 8), '#eaa590')
line(`M${hx - 106} ${hy + 36}q10 11 24 2`, '#2c1220', 5, 'round')
fill(ellipse(hx - 165, hy + 66, 11, 10), '#27101c')
fill(ellipse(hx - 168, hy + 62, 3, 2.5), '#c99aa0')
line(`M${hx - 152} ${hy + 79}q17 5 32 -3`, '#8a4638', 3, 'leaf')
for (const x of [hx - 62, hx - 36]) fill(ellipse(x, hy + 87, 15, 9), '#b9725a')
leafShape(hx + 74, hy + 82, -0.25, 130, '#d46a2e')
leafShape(hx - 24, hy + 108, 0.15, 100, '#a4402c')

// ---------- winter store ----------
const nx = 252, ny = 1668
chamber(nx, ny, 188, 132)
function hazel(x: number, y: number, r: number) {
  const d = `M${n(x)} ${n(y - r * 1.12)}C${n(x + r * 0.5)} ${n(y - r * 0.9)} ${n(x + r)} ${n(y - r * 0.5)} ${n(x + r)} ${n(y + r * 0.1)}C${n(x + r)} ${n(y + r * 1.2)} ${n(x - r)} ${n(y + r * 1.2)} ${n(x - r)} ${n(y + r * 0.1)}C${n(x - r)} ${n(y - r * 0.5)} ${n(x - r * 0.5)} ${n(y - r * 0.9)} ${n(x)} ${n(y - r * 1.12)}Z`
  fill(ellipse(x + 3, y + 5, r * 1.05, r), '#2c1420')
  fill(d, pick(['#c67a38', '#ad5f30', '#d99248']))
  mist(x + r * 0.45, y + r * 0.5, r * 2, '#5a2224', 0.75, d)
  fill(`M${n(x - r * 0.78)} ${n(y + r * 0.6)}Q${n(x)} ${n(y + r * 0.25)} ${n(x + r * 0.78)} ${n(y + r * 0.6)}Q${n(x)} ${n(y + r * 1.25)} ${n(x - r * 0.78)} ${n(y + r * 0.6)}Z`, '#e7bd86')
  line(`M${n(x - r * 0.55)} ${n(y - r * 0.15)}Q${n(x - r * 0.5)} ${n(y - r * 0.6)} ${n(x - r * 0.12)} ${n(y - r * 0.78)}`, '#ffe0a8', r * 0.18, 'leaf')
}
function acorn(x: number, y: number, a: number, r: number) {
  const c = Math.cos(a), s = Math.sin(a)
  const p = (u: number, v: number) => P([x + c * u * r - s * v * r, y + s * u * r + c * v * r])
  const d = `M${p(-0.85, -0.1)}C${p(-0.95, 1)} ${p(-0.35, 1.45)} ${p(0, 1.6)}C${p(0.35, 1.45)} ${p(0.95, 1)} ${p(0.85, -0.1)}Z`
  fill(d, pick(['#d79a3e', '#b97a2e', '#a8862f']))
  line(`M${p(-0.45, 0.2)}Q${p(-0.5, 0.9)} ${p(-0.08, 1.25)}`, '#ffdf98', r * 0.2, 'leaf')
  const cap = `M${p(-1.02, 0.02)}C${p(-1, -0.95)} ${p(1, -0.95)} ${p(1.02, 0.02)}C${p(0.4, 0.26)} ${p(-0.4, 0.26)} ${p(-1.02, 0.02)}Z`
  fill(cap, '#74452f')
  for (let i = -3; i <= 3; i++) for (let j = 0; j < 3; j++) line(`M${p(i * 0.3 + (j % 2) * 0.15, -0.08 - j * 0.23)}l.1 0`, '#c08a58', r * 0.14, 'round', 1, 0, cap)
  line(`M${p(0, -0.68)}Q${p(0.05, -0.95)} ${p(0.3, -1.08)}`, '#5a3426', r * 0.2, 'round')
}
straw(nx, ny + 92, 168, 34, 120, 60)
for (const [y, count, off] of [[62, 8, 0], [30, 6, 6], [-2, 5, -4], [-32, 3, 4], [-58, 1, 0]]) for (let i = 0; i < count; i++) {
  const x = nx + off + (i - (count - 1) / 2) * 39 + vary(5)
  if (rnd() < 0.55) hazel(x, ny + y + vary(5), range(20, 24))
  else acorn(x, ny + y + vary(5) - 8, vary(1.1), range(17, 20))
}
acorn(nx - 160, ny + 92, -1.3, 18)
hazel(nx + 166, ny + 88, 20)

// ---------- toad in the mud ----------
const tx = 790, ty = 1785
chamber(tx, ty, 150, 92)
const toad = `M${tx - 100} ${ty + 46}C${tx - 108} ${ty + 8} ${tx - 78} ${ty - 12} ${tx - 58} ${ty - 18}C${tx - 56} ${ty - 46} ${tx - 20} ${ty - 46} ${tx - 12} ${ty - 24}C${tx + 2} ${ty - 28} ${tx + 10} ${ty - 28} ${tx + 22} ${ty - 24}C${tx + 34} ${ty - 44} ${tx + 66} ${ty - 40} ${tx + 66} ${ty - 14}C${tx + 100} ${ty + 2} ${tx + 112} ${ty + 36} ${tx + 90} ${ty + 56}C${tx + 40} ${ty + 72} ${tx - 70} ${ty + 70} ${tx - 100} ${ty + 46}Z`
fill(toad, '#8a8a3e')
mist(tx, ty + 70, 230, '#e8c56a', 0.8, toad)
mist(tx - 20, ty - 40, 170, '#4f5c33', 0.8, toad)
for (let i = 0; i < 90; i++) {
  const x = tx + vary(95), y = ty + vary(45), r = range(2, 6)
  if (!inside(toad, x, y)) continue
  line(`M${n(x)} ${n(y)}l.1 0`, '#4a4a28', r * 2, 'round')
  line(`M${n(x - 1)} ${n(y - 1.5)}l.1 0`, '#c2b660', r, 'round')
}
for (const x of [tx - 35, tx + 43]) {
  fill(ellipse(x, ty - 23, 20, 15), '#a5a04a')
  line(`M${x - 15} ${ty - 22}q15 11 31 -1`, '#262414', 4.5, 'round')
}
line(`M${tx - 66} ${ty + 16}Q${tx + 2} ${ty + 36} ${tx + 72} ${ty + 14}`, '#34301c', 4.5, 'leaf')
for (const s of [-1, 1]) {
  // folded hind leg, then a little front foot
  line(`M${tx + s * 54} ${ty + 14}Q${tx + s * 100} ${ty + 24} ${tx + s * 88} ${ty + 58}`, '#56602c', 4, 'leaf')
  const x = tx + s * 36
  line(`M${x + s * 8} ${ty + 30}Q${x + s * 12} ${ty + 52} ${x} ${ty + 64}`, '#a09c46', 16)
  for (const k of [-1, 0, 1]) line(`M${x} ${ty + 64}l${k * 14 - s * 5} ${10 - Math.abs(k) * 3}`, '#d9c566', 7, 'round')
}

// ---------- bulbs waiting ----------
function bulb(x: number, y: number, r: number, shoot: number) {
  const tipX = x + vary(14), tipY = y - r - shoot
  line(`M${n(x)} ${n(y - r)}Q${n(x - 10)} ${n(y - r - shoot * 0.5)} ${n(tipX)} ${n(tipY)}`, '#b9c56a', r * 0.34, 'leaf')
  line(`M${n(x + 3)} ${n(y - r)}Q${n(x + 14)} ${n(y - r - shoot * 0.35)} ${n(x + 12)} ${n(y - r - shoot * 0.66)}`, '#e6e39a', r * 0.26, 'leaf')
  for (let i = -2; i <= 2; i++) line(`M${n(x + i * 4)} ${n(y + r * 0.7)}q${n(i * 7)} ${n(r * 0.7)} ${n(i * 9 + vary(8))} ${n(r * 1.4)}`, '#d8b18c', 2, 'leaf')
  const d = `M${n(x)} ${n(y - r * 1.35)}C${n(x + r * 0.2)} ${n(y - r * 0.8)} ${n(x + r)} ${n(y - r * 0.6)} ${n(x + r)} ${n(y + r * 0.1)}C${n(x + r)} ${n(y + r)} ${n(x - r)} ${n(y + r)} ${n(x - r)} ${n(y + r * 0.1)}C${n(x - r)} ${n(y - r * 0.6)} ${n(x - r * 0.2)} ${n(y - r * 0.8)} ${n(x)} ${n(y - r * 1.35)}Z`
  fill(d, '#c99468')
  mist(x - r * 0.35, y - r * 0.2, r * 1.5, '#f8dcae', 0.8, d)
  mist(x + r * 0.6, y + r * 0.4, r * 1.8, '#6a2f38', 0.7, d)
  for (const k of [-0.55, 0, 0.55]) line(`M${n(x)} ${n(y - r * 1.2)}Q${n(x + k * r * 1.7)} ${n(y)} ${n(x + k * r * 0.4)} ${n(y + r * 0.72)}`, '#8c4d3c', 2, 'leaf', 0.9, 0, d)
}
bulb(96, 800, 25, 62); bulb(164, 832, 31, 76); bulb(232, 790, 21, 54)
bulb(545, 790, 20, 58); bulb(604, 812, 25, 74); bulb(668, 778, 17, 46)
bulb(1452, 1130, 22, 54)

// a few small sleepers and travellers
function beetle(x: number, y: number, a: number, s: number) {
  const c = Math.cos(a), q = Math.sin(a)
  const p = (u: number, v: number) => P([x + (c * u - q * v) * s, y + (q * u + c * v) * s])
  for (const u of [-12, 3, 17]) for (const v of [-1, 1]) line(`M${p(u, v * 10)}Q${p(u + 2, v * 28)} ${p(u + 12, v * 30)}`, '#c58a66', 3 * s, 'leaf')
  fill(`M${p(-28, 0)}C${p(-26, -24)} ${p(18, -24)} ${p(18, 0)}C${p(18, 24)} ${p(-26, 24)} ${p(-28, 0)}Z`, '#2f6f73')
  fill(`M${p(18, -11)}C${p(40, -12)} ${p(40, 12)} ${p(18, 11)}Z`, '#173a45')
  line(`M${p(-26, 0)}L${p(17, 0)}`, '#123038', 2.5 * s)
  line(`M${p(-18, -10)}Q${p(-4, -16)} ${p(10, -10)}`, '#a5dccb', 3.5 * s, 'leaf')
  for (const v of [-1, 1]) line(`M${p(34, v * 5)}Q${p(48, v * 8)} ${p(52, v * 20)}`, '#c58a66', 2 * s, 'leaf')
}
beetle(1090, 1845, -0.4, 1.1)
beetle(106, 1180, -1.35, 0.85)
function worm(d: string) {
  line(d, '#1b0f1e', 23)
  line(d, '#c97872', 16)
  strokes.push({ d, color: '#f3b0a0', width: 5 })
}
worm('M1010 1590C1050 1550 1070 1625 1105 1598C1130 1578 1128 1560 1150 1556')
worm('M520 1905C550 1870 600 1935 625 1893C640 1867 672 1875 682 1895')
// an ammonite deep down, asleep longer than anyone
{
  const x = 352, y = 1885
  fill(ellipse(x, y, 62, 56), '#8d6f72')
  const pts: Pt[] = []
  for (let a = 0; a < 15.5; a += 0.3) { const r = 58 * Math.exp(-a * 0.15); pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.92]) }
  line(smooth(pts), '#2b1a2e', 5)
  for (let a = 0.2; a < 11; a += 0.34) {
    const r = 58 * Math.exp(-a * 0.15), r2 = 58 * Math.exp(-(a + 6.283) * 0.15)
    line(`M${n(x + Math.cos(a) * r)} ${n(y + Math.sin(a) * r * 0.92)}Q${n(x + Math.cos(a + 0.3) * (r + r2) / 2)} ${n(y + Math.sin(a + 0.3) * (r + r2) / 2)} ${n(x + Math.cos(a + 0.12) * r2)} ${n(y + Math.sin(a + 0.12) * r2 * 0.92)}`, '#d8b7a0', 3, 'leaf')
  }
}

// ---------- the old apple tree ----------
function limb(x: number, y: number, a: number, len: number, w: number, depth: number) {
  const bend = vary(0.45)
  const m: Pt = [x + Math.cos(a + bend) * len * 0.52, y + Math.sin(a + bend) * len * 0.52]
  const e: Pt = [x + Math.cos(a) * len, y + Math.sin(a) * len]
  const d = `M${n(x)} ${n(y)}Q${P(m)} ${P(e)}`
  line(d, '#22192f', w)
  if (w > 9) line(`M${n(x - w * 0.2)} ${n(y)}Q${P([m[0] - w * 0.2, m[1]])} ${P([e[0] - w * 0.14, e[1]])}`, '#5d4356', w * 0.22, 'bristle', 0.9, 0.3)
  // snow lies on the flatter wood
  if (Math.abs(Math.cos(a)) > 0.45 && w > 2.5) line(`M${n(x)} ${n(y - w * 0.42)}Q${n(m[0])} ${n(m[1] - w * 0.5)} ${n(e[0])} ${n(e[1] - w * 0.36)}`, '#e9e9f7', Math.max(3, w * 0.34), 'leaf')
  if (depth <= 0) return
  limb(e[0], e[1], a + range(0.25, 0.65), len * range(0.68, 0.82), w * 0.64, depth - 1)
  limb(e[0], e[1], a - range(0.25, 0.65), len * range(0.66, 0.82), w * 0.62, depth - 1)
  if (depth > 2 && rnd() < 0.6) limb(m[0], m[1], a + (rnd() < 0.5 ? -1 : 1) * range(0.8, 1.2), len * 0.5, w * 0.34, depth - 2)
}
fill('M1122 668C1160 640 1166 600 1162 520C1158 440 1150 410 1140 376L1224 366C1220 420 1220 470 1228 540C1236 610 1252 644 1300 668C1250 660 1226 664 1204 672C1180 662 1158 660 1122 668Z', '#22192f')
for (let i = 0; i < 70; i++) {
  const x = range(1160, 1216), y = range(380, 630)
  line(`M${n(x)} ${n(y)}q${n(vary(8))} ${n(20)} ${n(vary(6))} ${n(range(30, 60))}`, pick(['#5d4356', '#120c1e', '#7d5a62']), range(3, 6), 'leaf')
}
limb(1180, 385, -2.45, 140, 40, 5)
limb(1184, 385, -1.55, 118, 46, 5)
limb(1200, 385, -0.62, 130, 38, 5)
limb(1170, 470, -2.95, 120, 20, 3)
limb(1215, 500, -0.2, 105, 17, 3)
fill(ellipse(1173, 505, 12, 20), '#140d1f')
// last apple
line('M1000 450Q996 462 998 476', '#22192f', 4)
glow(998, 498, 110, '#ff6a3c', 0.25)
fill('M998 478C1008 470 1026 478 1024 498C1022 516 1008 524 998 518C988 524 974 516 972 498C970 478 988 470 998 478Z', '#d8402e')
line('M980 492Q982 482 992 481', '#ffb08a', 5, 'leaf')
fill('M982 475Q998 464 1016 475Q998 470 982 475Z', '#f4f1fb')

// drift banked against the trunk
for (const [d, w] of [['M1070 664Q1120 660 1160 646', 20], ['M1208 648Q1262 646 1330 668', 22], ['M1130 668Q1186 652 1256 668', 16]] as [string, number][]) line(d, '#e4e8f5', w, 'leaf')

// fox tracks across the snow to the door
for (let i = 0; i < 13; i++) {
  const t = i / 12, x = 990 - 480 * t + (i % 2) * 8, y = 622 - 18 * t + (i % 2) * 14 + Math.sin(t * 5) * 7
  fill(ellipse(x, y, 10, 5.5), '#7d8cbb')
  line(`M${n(x - 9)} ${n(y + 6)}q9 4 19 0`, '#f8f4f4', 2.5, 'leaf')
  for (const [dx, dy] of [[-13, -4], [-9, -9]]) fill(ellipse(x + dx, y + dy, 3, 2.4), '#7d8cbb')
}
// robin keeping watch
{
  const x = 262, y = 556
  for (const k of [-7, 9]) line(`M${x + k} ${y + 16}l${-2} 22m0 0l-9 3m9 -3l8 4`, '#2a1a28', 3.5)
  fill(`M${x + 22} ${y - 4}L${x + 62} ${y - 22}L${x + 58} ${y - 6}L${x + 24} ${y + 10}Z`, '#4a3440')
  fill(`M${x - 30} ${y - 14}C${x - 26} ${y - 40} ${x + 4} ${y - 40} ${x + 14} ${y - 20}C${x + 36} ${y - 10} ${x + 32} ${y + 22} ${x + 2} ${y + 22}C${x - 26} ${y + 22} ${x - 38} ${y + 4} ${x - 30} ${y - 14}Z`, '#6d4c46')
  fill(`M${x - 31} ${y - 15}C${x - 16} ${y - 22} ${x - 2} ${y - 12} ${x - 2} ${y + 4}C${x - 2} ${y + 16} ${x - 10} ${y + 20} ${x - 14} ${y + 18}C${x - 32} ${y + 12} ${x - 36} ${y - 2} ${x - 31} ${y - 15}Z`, '#e5622d')
  line(`M${x} ${y - 8}q18 0 30 14`, '#3f2b32', 9, 'leaf')
  fill(ellipse(x - 19, y - 22, 4, 4), '#160c16')
  fill(`M${x - 30} ${y - 23}L${x - 46} ${y - 17}L${x - 30} ${y - 14}Z`, '#e8b04a')
}
// falling snow
for (let i = 0; i < 620; i++) {
  const x = range(0, W), y = rnd() * 640
  const r = rnd() ** 3 * 8 + 1.6
  line(`M${n(x)} ${n(y)}l.1 0`, mix('#ffffff', sky(y / 560), range(0.05, 0.45)), r)
}

export const study = { title: 'What the snow keeps', width: W, height: H, paper: '#1f162b', strokes }
