// "Up, Still Running": a mall escalator climbs out of a calm night sea and stops at the moon.
type Pt = [number, number]
type V = [number, number, number] // metres: right, up, away
const W = 2200, H = 2750, HY = 1650, CX = 1100, F = 2300, CAM = 2.6
const strokes: any[] = []
let seed = 2412
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
const R = (a: number, b: number) => a + rnd() * (b - a)
const n = (x: number) => x.toFixed(1)
const poly = (p: Pt[], close = true) => 'M' + p.map(q => n(q[0]) + ' ' + n(q[1])).join('L') + (close ? 'Z' : '')
const circle = (x: number, y: number, r: number) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0Z`
const rgb = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
const mix = (a: string, b: string, t: number) => {
  const x = rgb(a), y = rgb(b)
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, '0')).join('')
}
const fill = (color: string, d: string) => strokes.push({ color, width: 0, d, keep: true, fixed: true })
const line = (color: string, width: number, d: string, tip = 'round', o: any = {}) =>
  strokes.push({ color, width: +Math.max(.6, width).toFixed(1), d, keep: true, fixed: true, brush: { tip, load: 1, dry: 0, mix: 0, variation: 0, ...o } })
const light = (tip: string, color: string, width: number, d: string, load: number, o: any = {}) =>
  line(color, width, d, tip, { load, dry: .15, variation: .1, ...o })
const glow = (color: string, x: number, y: number, w: number, load: number, o: any = {}) => light('glow', color, w, `M${n(x)} ${n(y)}l1 0`, load, o)
const mist = (color: string, w: number, d: string, load: number, clip?: string, o: any = {}) =>
  light('mist', color, w, d, load, { variation: 0, ...(clip ? { clip } : {}), ...o })

const MOON = { x: 1345, y: 770, r: 355 }

// ================= SKY =================
const skyStops: [number, string][] = [[0, '#17154a'], [380, '#282168'], [760, '#493590'], [1100, '#7c55ac'], [1370, '#bd72b6'], [1540, '#ee94ad'], [HY, '#ffc7a8']]
const at = (stops: [number, string][], y: number) => {
  let i = 1
  while (i < stops.length - 1 && stops[i][0] < y) i++
  const [a, c] = stops[i - 1], [b, d] = stops[i]
  return mix(c, d, (y - a) / (b - a))
}
// thin flat bands: an even gradient with no visible steps
for (let y = 0; y < HY; y += 5) fill(at(skyStops, y + 2), poly([[-5, y], [W + 5, y], [W + 5, y + 6], [-5, y + 6]]))
// painterly drift of teal and orchid in the upper sky
mist('#2f6f9e', 520, 'M-200 620C250 380 500 260 900 -60', .22)
mist('#8a3f9c', 420, 'M-200 960C350 820 700 700 900 560', .2)
mist('#3a78b8', 380, 'M1750 -80C1900 280 2100 420 2400 520', .24)
// stardust river, kept away from the escalator
light('glitter', '#cfd4ff', 420, 'M-60 820C300 470 560 330 1150 -40', .28, { dry: .75, variation: .55 })
mist('#9a86e0', 250, 'M-60 820C300 470 560 330 1150 -40', .14)
light('glitter', '#ffd6f2', 170, 'M-20 760C330 450 600 320 1090 0', .35, { dry: .45, variation: .7 })
light('glitter', '#bfe8ff', 700, 'M1700 100L2180 900', .1, { dry: .6, variation: .6 })
for (let i = 0; i < 240; i++) {
  const x = R(0, W), y = R(0, 1300) * R(.4, 1)
  if (Math.hypot(x - MOON.x, y - MOON.y) < MOON.r + 90) continue
  fill(mix('#ffffff', at(skyStops, y), R(.1, .65)), circle(x, y, R(1, 3.4) * (rnd() > .96 ? 1.7 : 1)))
}
const sparkle = (x: number, y: number, s: number, c: string) => {
  glow(c, x, y, s * 5, .4)
  fill('#fff8ff', `M${n(x)} ${n(y - s * 1.5)}Q${n(x)} ${n(y)} ${n(x + s)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y + s * 1.5)}Q${n(x)} ${n(y)} ${n(x - s)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y - s * 1.5)}Z`)
}
for (const [x, y, s, c] of [[250, 280, 34, '#ffc6ea'], [690, 150, 18, '#bfe6ff'], [480, 700, 22, '#fff0c0'], [1960, 250, 28, '#bfe6ff'], [2050, 1020, 16, '#ffc6ea'], [150, 1120, 14, '#d8ccff'], [1000, 330, 13, '#ffffff']] as const) sparkle(x, y, s, c)

// ================= MOON =================
glow('#c78ae8', MOON.x, MOON.y, MOON.r * 5.2, .42)
glow('#ffc4e4', MOON.x, MOON.y, MOON.r * 3.1, .55)
const moonD = circle(MOON.x, MOON.y, MOON.r)
fill('#fff0e6', moonD)
mist('#f2b6da', 520, `M${MOON.x + 330} ${MOON.y - 260}Q${MOON.x + 420} ${MOON.y + 220} ${MOON.x - 40} ${MOON.y + 390}`, .8, moonD)
mist('#b9c2ff', 280, `M${MOON.x + 390} ${MOON.y - 80}Q${MOON.x + 330} ${MOON.y + 270} ${MOON.x + 40} ${MOON.y + 380}`, .55, moonD)
mist('#fffdf4', 430, `M${MOON.x - 130} ${MOON.y - 140}l30 10`, .9, moonD)
// moon seas: a few crisp, pale shapes, like a two-colour print
const sea_ = (x: number, y: number, rx: number, ry: number, c: string) => {
  const a = R(0, 6), b = R(0, 6)
  fill(c, poly(Array.from({ length: 90 }, (_, i) => {
    const q = i / 90 * Math.PI * 2, k = 1 + .13 * Math.sin(q * 3 + a) + .07 * Math.sin(q * 5 + b)
    return [MOON.x + x + Math.cos(q) * rx * k, MOON.y + y + Math.sin(q) * ry * k] as Pt
  })))
}
for (const [x, y, rx, ry] of [[-140, -130, 105, 78], [-205, -20, 58, 92], [-60, -70, 70, 46], [85, -215, 82, 46], [165, 85, 66, 88], [-90, 180, 40, 28]]) sea_(x, y, rx, ry, '#fae3e1')
for (const [x, y, rx, ry] of [[-165, -140, 48, 34], [-210, 0, 26, 48], [100, -215, 34, 20], [175, 100, 28, 42], [30, -120, 17, 15], [215, -60, 22, 20]]) sea_(x, y, rx, ry, '#f4d4de')
mist('#f2b6da', 520, `M${MOON.x + 330} ${MOON.y - 260}Q${MOON.x + 420} ${MOON.y + 220} ${MOON.x - 40} ${MOON.y + 390}`, .5, moonD)

// ================= CLOUDS =================
type Puff = [number, number, number]
const banks: { puffs: Puff[]; base: number; far?: boolean }[] = []
const bank = (x0: number, x1: number, base: number, h: number, far = false) => {
  const puffs: Puff[] = []
  const count = Math.ceil((x1 - x0) / (h * .34))
  for (let i = 0; i <= count; i++) {
    const u = i / count, x = x0 + (x1 - x0) * u + R(-.1, .1) * h
    const swell = Math.pow(Math.sin(Math.PI * (u * .9 + .05)), 1.2)
    const r = h * (.16 + .3 * swell) * R(.75, 1.2)
    puffs.push([x, base - r * .55 - (h * .5) * swell * R(.2, 1), r])
    puffs.push([x, base - r * .35, r * .95])
    const top = puffs[puffs.length - 2]
    for (let k = 0; k < 3; k++) {
      const q = R(-2.6, -.5), rr = top[2] * R(.28, .52)
      puffs.push([top[0] + Math.cos(q) * top[2] * .82, top[1] + Math.sin(q) * top[2] * .82, rr])
    }
  }
  banks.push({ puffs, base, far })
}
bank(-160, 760, HY - 8, 400)
bank(1500, 2360, HY - 8, 330)
bank(520, 1420, HY - 4, 120, true)
bank(1200, 1800, HY - 4, 100, true)
const cloud = (b: (typeof banks)[number], mirror: boolean) => {
  const flip = (y: number) => mirror ? 2 * HY - y : y
  const base = flip(b.base)
  const puff = (x: number, y: number, r: number) => poly(Array.from({ length: 72 }, (_, i) => {
    const q = i / 72 * Math.PI * 2, py = y + Math.sin(q) * r
    return [x + Math.cos(q) * r, mirror ? Math.max(HY + 1, py) : Math.min(HY, py)] as Pt
  }))
  const d = b.puffs.map(([x, y, r]) => puff(x, flip(y), r)).join('')
  const dim = (c: string) => mirror ? mix(c, '#33276c', .3) : c
  const body = dim(b.far ? '#c981b4' : '#a878c4')
  fill(body, d)
  for (const [x, y, r] of b.puffs.slice().sort((p, q) => p[1] - q[1])) {
    const toward = Math.sign(MOON.x - x)
    const one = puff(x, flip(y), r)
    mist(dim(b.far ? '#ffc3bd' : '#ffc4d8'), r * 2.1, `M${n(x + toward * r * .35 - r * .25)} ${n(flip(y - r * .7))}l${n(r * .5)} 0`, .66, one, { dry: .05 })
    mist(dim('#fff0dc'), r * .9, `M${n(x + toward * r * .45 - r * .15)} ${n(flip(y - r * .78))}l${n(r * .3)} 0`, .5, one)
  }
  const xs = b.puffs.map(p => p[0]), lo = Math.min(...xs) - 90, hi = Math.max(...xs) + 90
  mist(dim('#a577c2'), b.far ? 60 : 170, `M${n(lo)} ${n(base)}L${n(hi)} ${n(base)}`, .4, d)
  mist(dim('#ff9fb4'), b.far ? 40 : 80, `M${n(lo)} ${n(base)}L${n(hi)} ${n(base)}`, .65, d)
}
for (const b of banks) cloud(b, false)
mist('#d993bb', 190, `M-60 ${HY - 20}H${W + 60}`, .82)
for (let i = 0; i < 70; i++) {
  const x = R(-100, W), y = HY - R(6, 95)
  mist(mix('#c58ac2', '#f4aeb4', R(0, 1)), R(34, 80), `M${n(x)} ${n(y)}h${n(R(100, 320))}`, R(.2, .5))
}
mist('#ffd0b4', 110, `M-60 ${HY}H${W + 60}`, .7)

// ================= WATER =================
const seaStops: [number, string][] = [[HY, '#e99fb4'], [HY + 55, '#a773ad'], [HY + 190, '#5d4a99'], [HY + 480, '#2f2c77'], [H, '#141348']]
for (let y = HY; y < H; y += 5) fill(at(seaStops, y + 2), poly([[-5, y], [W + 5, y], [W + 5, y + 6], [-5, y + 6]]))
// mirrored sky: clouds, then the moon broken into level slices
for (const b of banks) cloud(b, true)
const moonY = 2 * HY - MOON.y
glow('#c68ae0', MOON.x, moonY - 120, 900, .3)
for (let y = moonY - MOON.r; y < H + 20; y += 17) {
  const t = (y - moonY) / MOON.r, half = Math.sqrt(Math.max(0, 1 - t * t)) * MOON.r
  if (half < 20) continue
  let x = MOON.x - half + R(-25, 25)
  while (x < MOON.x + half) {
    const l = R(60, 260), e = Math.min(x + l, MOON.x + half + R(-10, 35))
    const m = (x + e) / 2, th = R(3.5, 7)
    fill(mix(mix('#ffdbe4', '#b98bd0', Math.abs(m - MOON.x) / MOON.r + R(-.1, .2)), at(seaStops, y), .12 + (y - moonY + MOON.r) / 1900),
      `M${n(x)} ${n(y)}Q${n(m)} ${n(y - th)} ${n(e)} ${n(y)}Q${n(m)} ${n(y + th)} ${n(x)} ${n(y)}Z`)
    x = e + R(6, 46)
  }
}
light('ripple', '#8c6cb4', 58, poly([[-20, HY + 50], [W + 20, HY + 50], [W + 20, HY + 470], [-20, HY + 470]]), .42, { dry: .3, variation: .35 })
// the far sea glitters first; nearer ripples are longer and quieter
light('ripple', '#ffd0cc', 12, poly([[-20, HY + 4], [W + 20, HY + 4], [W + 20, HY + 70], [-20, HY + 70]]), .75, { variation: .4 })
light('ripple', '#8d86da', 46, poly([[-20, HY + 60], [W + 20, HY + 60], [W + 20, H + 20], [-20, H + 20]]), .5, { dry: .35, variation: .5 })

// ================= ESCALATOR =================
const B: Pt = [-2.15, 10], T: Pt = [1.75, 20.5], RISE = 9
const RUN = Math.hypot(T[0] - B[0], T[1] - B[1]), dx = (T[0] - B[0]) / RUN, dz = (T[1] - B[1]) / RUN
const HALF = 1.08 // half width
// u along the run, s across (+ is the side we see), y height
const at3 = (u: number, s: number, y: number): V => [B[0] + dx * u + dz * s, y, B[1] + dz * u - dx * s]
const rise = (u: number) => Math.max(0, Math.min(1, u / RUN)) * RISE
const sea = '#2b2670'
let mirrored = false
const proj = ([X, Y, Z]: V): Pt => {
  const x = CX + F * X / Z
  if (!mirrored) return [x, HY - F * (Y - CAM) / Z]
  const y = HY + F * (Y + CAM) / Z
  const depth = Math.min(1, (y - HY) / 900)
  return [x + (Math.sin(y * .097) * 1.3 + Math.sin(y * .033 + 2) * 1.7) * (.3 + depth), y]
}
// edges are cut into short pieces so the reflection can waver
const path = (pts: V[], close = true) => {
  const out: Pt[] = []
  const count = close ? pts.length : pts.length - 1
  for (let i = 0; i < count; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length]
    const steps = mirrored ? Math.max(1, Math.ceil(Math.hypot(...[0, 1, 2].map(k => b[k] - a[k]) as V) / .08)) : 1
    for (let k = 0; k < steps; k++) out.push(proj([0, 1, 2].map(m => a[m] + (b[m] - a[m]) * k / steps) as V))
  }
  if (!close) out.push(proj(pts[pts.length - 1]))
  return poly(out, close)
}
const tone = (c: string, glowing = false) => mirrored ? mix(c, sea, glowing ? .24 : .4) : c
const face = (c: string, pts: V[]) => fill(tone(c), path(pts))
const px = (m: number, v: V) => m * F / v[2]
// a lit tube: one clean ribbon that keeps its true width as it recedes
const tube = (c: string, m: number, pts: V[], lit = false) => {
  const dense: V[] = []
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / .08))
    for (let j = 0; j < k; j++) dense.push([0, 1, 2].map(q => a[q] + (b[q] - a[q]) * j / k) as V)
  }
  dense.push(pts[pts.length - 1])
  const q = dense.map(proj), half = dense.map(v => Math.max(.6, px(m, v) / 2))
  const col = tone(c, lit)
  const side = (dir: number) => q.map((p, i) => {
    const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [p[0] - (b[1] - a[1]) / l * half[i] * dir, p[1] + (b[0] - a[0]) / l * half[i] * dir] as Pt
  })
  fill(col, poly([...side(1), ...side(-1).reverse()]))
  for (const i of [0, q.length - 1]) fill(col, circle(q[i][0], q[i][1], half[i]))
}
const halo = (c: string, m: number, pts: V[], load: number) => {
  for (let i = 1; i < pts.length; i++) light('glow', c, px(m, pts[i]), path([pts[i - 1], pts[i]], false), mirrored ? load * .55 : load, { variation: 0 })
}
const span = (a: number, b: number, count: number) => Array.from({ length: count + 1 }, (_, i) => a + (b - a) * i / count)
const N = 30, TREAD = RUN / N, RISER = RISE / N, LAND = .9
const US = span(0, RUN, 14)

function handrail(s: number) {
  const hy = (u: number) => rise(u) + 1.3
  const pts: V[] = []
  // newel curl at the foot, straight climb, level landing, curl at the head
  for (const a of span(Math.PI * 1.5, Math.PI * .5, 28)) pts.push(at3(-.28 + Math.cos(a) * .5, s, .8 + Math.sin(a) * .5))
  for (const t of span(0, 1, 12)) pts.push(at3((1 - t) ** 2 * -.28 + t * t * .8, s, (1 - t) ** 2 * 1.3 + 2 * t * (1 - t) * 1.3 + t * t * hy(.8)))
  for (const u of US.slice(1, -1)) pts.push(at3(u, s, hy(u)))
  const p0 = [RUN - .9, hy(RUN - .9)], p1 = [RUN, RISE + 1.3], p2 = [RUN + .9, RISE + 1.3]
  for (const t of span(0, 1, 10)) pts.push(at3((1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * p1[0] + t * t * p2[0], s, (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * p1[1] + t * t * p2[1]))
  pts.push(at3(RUN + LAND, s, RISE + 1.3))
  for (const a of span(Math.PI * .5, -Math.PI * .5, 24)) pts.push(at3(RUN + LAND + Math.cos(a) * .5, s, RISE + .8 + Math.sin(a) * .5))
  return pts
}
function balustrade(s: number, front: boolean) {
  const top: V[] = [at3(-.4, s, 1.25), ...US.map(u => at3(u, s, rise(u) + 1.25)), at3(RUN + LAND, s, RISE + 1.25)]
  const bot: V[] = [at3(-.4, s, .32), ...US.map(u => at3(u, s, rise(u) + .36)), at3(RUN + LAND, s, RISE + .36)]
  const glass = path([...top, ...bot.slice().reverse()])
  if (!front) {
    fill(tone('#554b9c'), glass)
    mist(tone('#ff9ed6', true), 260, path(bot, false), .65, glass)
  } else {
    // clear glass: a faint tint and two slanted shines
    mist(tone('#b9d8ff', true), 200, path(top, false), mirrored ? .12 : .24, glass)
    mist(tone('#ffc2ec', true), 120, path(bot, false), .3, glass)
    for (const u of [2.3, 2.9]) line(tone('#cfe0ff', true), u === 2.9 ? 3 : 8, path([at3(u, s, rise(u) + .45), at3(u + .55, s, rise(u + .55) + 1.15)], false))
  }
  for (const u of span(1.4, RUN, 6)) line(tone('#a9a4e8'), px(.022, at3(u, s, rise(u))), path([at3(u, s, rise(u) + .36), at3(u, s, rise(u) + 1.25)], false))
  const rail = handrail(s)
  halo('#ff6fc4', .62, rail, .13)
  tube('#1b1446', .2, rail)
  tube('#ff8fd2', .085, rail, true)
  tube('#fff0fb', .026, rail, true)
}
function escalator() {
  // underside of the truss
  const under = (s: number): V[] => [at3(0, s, 0), at3(1.4, s, 0), ...span(2.2, RUN, 10).map(u => at3(u, s, rise(u) - 1.15)), at3(RUN + LAND, s, RISE - .85)]
  const l = under(-HALF), r = under(HALF)
  const belly = path([...l, ...r.slice().reverse()])
  fill(tone('#231c58'), belly)
  mist(tone('#c06ac0'), 260, path([at3(1.5, 0, 0), at3(RUN, 0, RISE - 1.1)], false), .4, belly)
  balustrade(-HALF, false)
  // inner skirt of the far side
  face('#6b63b4', [at3(0, -HALF, 0), ...US.map(u => at3(u, -HALF, rise(u) + .4)), at3(RUN + LAND, -HALF, RISE + .4), at3(RUN + LAND, -HALF, RISE), at3(RUN, -HALF, RISE)])
  // steps, far to near
  for (let i = N - 1; i >= 0; i--) {
    const u = i * TREAD, y0 = i * RISER, y1 = y0 + RISER, s = HALF - .03, t = i / N
    const riser = [at3(u, -s, y0), at3(u, s, y0), at3(u, s, y1), at3(u, -s, y1)]
    face(mix('#27205f', '#4a3c8c', t), riser)
    const rd = path(riser)
    mist(tone(mix('#8f6fd0', '#e596cc', t), true), px(.34, riser[0]), path([at3(u, -s, y1), at3(u, s, y1)], false), .8, rd)
    for (const g of span(-s + .12, s - .12, 12)) line(tone(mix('#1d184c', '#483a86', t)), px(.02, riser[0]), path([at3(u, g, y0 + .02), at3(u, g, y1 - .07)], false))
    const eye = mirrored ? -CAM : CAM
    if (y1 < eye) {
      const tread = [at3(u, -s, y1), at3(u, s, y1), at3(u + TREAD, s, y1), at3(u + TREAD, -s, y1)]
      face(mix('#a89ee4', '#8d80cc', y1 / CAM), tread)
      for (const g of span(-s + .12, s - .12, 12)) line(tone('#6e64b0'), px(.018, riser[0]), path([at3(u + .04, g, y1), at3(u + TREAD, g, y1)], false))
    }
    // the yellow safety edge, lit
    const nose: V[] = [at3(u, -s, y1), at3(u, s, y1)]
    halo('#ffc36b', .26, nose, .14)
    tube('#ffe08a', .042, nose, true)
    if (y1 < eye) for (const q of [-s + .04, s - .04]) tube('#ffd57e', .034, [at3(u, q, y1), at3(u + TREAD * .82, q, y1)], true)
  }
  // the near side: stainless casing
  const lip: V[] = [at3(0, HALF, .4), ...US.map(u => at3(u, HALF, rise(u) + .4)), at3(RUN + LAND, HALF, RISE + .4)]
  const casing = [...lip, ...r.slice().reverse()]
  const cd = path(casing)
  face('#605bb0', casing)
  mist(tone('#c8c4f8', true), px(1.25, at3(7, HALF, 0)), path([at3(0, HALF, .5), at3(RUN, HALF, RISE + .35), at3(RUN + LAND, HALF, RISE + .35)], false), .85, cd)
  mist(tone('#292262'), px(1.1, at3(7, HALF, 0)), path([at3(1.4, HALF, -.15), at3(RUN, HALF, RISE - 1.2), at3(RUN + LAND, HALF, RISE - .9)], false), .85, cd)
  mist(tone('#ff94c4', true), 300, path([at3(0, HALF, 0), at3(4, HALF, .5)], false), .5, cd)
  for (const u of span(2.6, RUN - .2, 5)) line(tone('#453e90'), px(.025, at3(u, HALF, 0)), path([at3(u, HALF, rise(u) + .38), at3(u, HALF, rise(u) - 1.12)], false))
  tube('#e8e4ff', .045, lip, true)
  const strip = [at3(.2, HALF + .01, .14), ...span(1.6, RUN - .15, 12).map(u => at3(u, HALF + .01, rise(u) - .22))]
  halo('#53d8ff', .6, strip, .16)
  tube('#8ff2ff', .08, strip, true)
  tube('#efffff', .028, strip, true)
  tube('#9690da', .05, r, true)
  balustrade(HALF, true)
}
mirrored = true
escalator()
mirrored = false
// water moving across the reflection
light('ripple', '#2d286f', 34, poly([[0, HY + 150], [1750, HY + 150], [1750, H + 20], [0, H + 20]]), .3, { dry: .2, variation: .15 })
light('ripple', '#c9a6ee', 30, poly([[60, HY + 260], [1500, HY + 260], [1500, H + 20], [60, H + 20]]), .09, { dry: .45, variation: .5 })
escalator()

// ================= where it meets the sea =================
const foot = proj(at3(0, 0, 0))
glow('#ffb4a8', foot[0], foot[1] - 30, 760, .24)
const wl = (u: number, s: number) => proj(at3(u, s, 0))
// foam line along the submerged edge, then rings spreading out
line('#ffe6f4', 8, poly([wl(-.02, -HALF - .1), wl(-.02, HALF + .05), wl(1.45, HALF + .05)], false), 'round')
light('glow', '#ff9fd8', 60, poly([wl(-.02, -HALF - .1), wl(-.02, HALF + .05), wl(1.45, HALF + .05)], false), .5)
for (const [r, a] of [[1.55, .55], [2.1, .3]]) {
  for (const [a0, a1] of [[2.7, 4.1], [4.3, 5.2], [5.45, 6.6]]) {
    const pts = span(a0, a1, 40).map(q => proj([B[0] + Math.cos(q) * r, 0, B[1] + Math.sin(q) * r]))
    line(mix('#4b419a', '#e9cbff', a), 3 + a * 3, poly(pts, false), 'round')
  }
}
// light from the steps lying on the water
light('ripple', '#ffc9a8', 26, circle(foot[0] + 40, foot[1] + 60, 250), .4, { variation: .6 })
// glitter: dust on the sea and a little falling from the empty landing
light('glitter', '#ffd9ee', 130, `M${MOON.x} ${HY + 40}Q${MOON.x + 60} 2200 ${MOON.x - 40} ${H}`, .1, { dry: .7, variation: .35 })
light('glitter', '#d9e4ff', 90, poly([[-20, HY + 20], [W + 20, HY + 20], [W + 20, H], [-20, H]]), .05, { dry: .8, variation: .6 })
const end = proj(at3(RUN, 0, RISE + 1.1))
light('glitter', '#ffe3f6', 70, `M${n(end[0])} ${n(end[1])}q40 -250 230 -360t420 -210`, .5, { dry: .25, variation: .7 })
sparkle(end[0] + 640, end[1] - 575, 24, '#ffc6ea')
for (const [x, y, s] of [[260, 2330, 16], [1850, 2120, 20], [1700, 2560, 13], [620, 1850, 9]]) sparkle(x, y, s, '#ffd2ee')
// settle the corners
mist('#0d0b36', 800, `M-100 ${H + 80}l5 0`, .6)
mist('#0d0b36', 800, `M${W + 100} ${H + 80}l5 0`, .6)

export const study = { title: 'Still Running', width: W, height: H, paper: '#17154a', strokes }
