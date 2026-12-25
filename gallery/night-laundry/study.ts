// Bringing in the night. Someone has to haul the evening over the city by hand.
// One camera places the city, terrace and tiles. The sheet is a surface (s along
// the rope, v down the cloth), so its folds bend the moon and stars printed on it.
type P = [number, number]
type V = [number, number, number]
const W = 1600, H = 2000
const strokes: any[] = []
let z = 90211
const rand = () => ((z = (Math.imul(z, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
const j = (n = 1) => (rand() * 2 - 1) * n
const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)]
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const mix = (a: string, b: string, t: number) => {
  const p = rgb(a), q = rgb(b), k = clamp(t)
  return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join('')
}
const ramp = (stops: [number, string][], t: number) => {
  for (let i = 1; i < stops.length; i++)
    if (t <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]))
  return stops[stops.length - 1][1]
}
const f1 = (n: number) => n.toFixed(1)
const pts = (a: P[]) => 'M' + a.map((p) => f1(p[0]) + ' ' + f1(p[1])).join('L')
const poly = (c: string, a: P[]) => strokes.push({ color: c, width: 0, d: pts(a) + 'Z', keep: true })
function smooth(a: P[], closed = false) {
  const n = a.length, at = (i: number) => (closed ? a[(i + n) % n] : a[clamp(i, 0, n - 1)])
  let d = 'M' + f1(a[0][0]) + ' ' + f1(a[0][1])
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    d += 'C' + [q[0] + (r[0] - p[0]) / 6, q[1] + (r[1] - p[1]) / 6, r[0] - (s[0] - q[0]) / 6, r[1] - (s[1] - q[1]) / 6, r[0], r[1]].map(f1).join(' ')
  }
  return d + (closed ? 'Z' : '')
}
const form = (c: string, a: P[]) => strokes.push({ color: c, width: 0, d: smooth(a, true), keep: true })
function brush(c: string, w: number, tip: string, a: P[], o: any = {}) {
  if (w < 0.6) return
  strokes.push({
    color: c, width: +w.toFixed(1), d: a.length > 2 ? smooth(a) : pts(a), keep: true,
    brush: { tip, load: 0.94, dry: tip === 'bristle' ? 0.34 : 0.16, mix: 0.05, variation: 0.3, ...o },
    pass: w > 34 ? 1 : w > 9 ? 2 : 3,
  })
}
const dab = (c: string, w: number, tip: string, x: number, y: number, len: number, a: number, o: any = {}) => {
  const dx = (Math.cos(a) * len) / 2, dy = (Math.sin(a) * len) / 2, b = j(0.09)
  brush(c, w, tip, [[x - dx, y - dy], [x - dy * b, y + dx * b], [x + dx, y + dy]], o)
}
const inside = (x: number, y: number, a: P[]) => {
  let r = false
  for (let i = 0, k = a.length - 1; i < a.length; k = i++)
    if (a[i][1] > y !== a[k][1] > y && x < ((a[k][0] - a[i][0]) * (y - a[i][1])) / (a[k][1] - a[i][1]) + a[i][0]) r = !r
  return r
}

// ---------------------------------------------------------------- day sky
const HY = 1060
const daySky: [number, string][] = [[0, '#3fa3b5'], [0.28, '#86c9bd'], [0.5, '#f3e3a4'], [0.72, '#ffc765'], [0.9, '#ff9a4c'], [1, '#ff7648']]
for (let i = 0; i < 40; i++) poly(ramp(daySky, i / 39), [[0, (i * HY) / 40 - 2], [W, (i * HY) / 40 - 2], [W, HY + 40], [0, HY + 40]])
const SUN: P = [212, 968]
for (const [w, n] of [[58, 210], [30, 420], [15, 480]] as P[])
  for (let i = 0; i < n; i++) {
    const x = rand() * (rand() < 0.62 ? 1000 : 1700) - 40, y = rand() * (HY - 10)
    const d = Math.hypot(x - SUN[0], (y - SUN[1]) * 1.25)
    // Long pulls high up, arcs around the sun lower down.
    const near = ease(640, 120, d)
    const a = lerp(-0.42, Math.atan2(y - SUN[1], x - SUN[0]) + Math.PI / 2, near * 0.55)
    const c = mix(ramp(daySky, y / HY + j(0.055)), '#fff2b0', ease(330, 40, d) * 0.7)
    dab(c, w * (0.6 + rand() * 0.8), w > 40 ? 'filbert' : pick(['filbert', 'bristle']), x, y, w * (3 + rand() * 4), Math.abs(a) > 1.2 ? a : a + j(0.07), { variation: 0.22 })
  }
// A few last clouds, lit from below.
for (const [cx, cy, r] of [[330, 330, 150], [140, 470, 95], [505, 640, 66], [840, 130, 95], [90, 170, 70]] as V[]) {
  for (let i = 0; i < 44; i++) {
    const t = j(), u = j() * Math.sqrt(1 - t * t)
    const under = ease(-0.5, 0.75, u)
    dab(mix(pick(['#f2f0cf', '#d8e8cf']), pick(['#ff9d74', '#ffb583', '#f7828a']), under), r * (0.1 + rand() * 0.14), pick(['filbert', 'fan', 'filbert']),
      cx + t * r * 1.25, cy + u * r * 0.2 - t * r * 0.36, r * (0.3 + rand() * 0.5), -0.36 + j(0.15))
  }
}
{
  const ring = (r: number): P[] => Array.from({ length: 40 }, (_, i) => [SUN[0] + r * Math.cos((i * Math.PI) / 20), SUN[1] + r * Math.sin((i * Math.PI) / 20)])
  poly('#ffe490', ring(76)); poly('#fff6cf', ring(62))
  for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i / 46) * 58; dab(mix('#fffbe6', '#ffe9a0', r / 62), 15, 'round', SUN[0] + r * Math.cos(a), SUN[1] + r * Math.sin(a), 20, a + 1.57, { variation: 0.06, dry: 0.05 }) }
}

// ---------------------------------------------------------------- the sheet
const ropeAt = (s: number): P => {
  // Near end at the upper right, far end on the distant tower.
  const x = lerp(1690, 612, s), y = lerp(28, 560, s) + 58 * Math.sin(Math.PI * s)
  return [x, y]
}
const hemPts: P[] = [[1700, 1275], [1500, 1130], [1310, 1012], [1090, 965], [905, 1000], [758, 1120], [640, 1270], [556, 1384]]
const hemAt = (s: number): P => {
  const u = s * (hemPts.length - 1), i = Math.min(hemPts.length - 2, Math.floor(u)), t = u - i
  const g = (k: number) => hemPts[clamp(k, 0, hemPts.length - 1)]
  return [0, 1].map((k) => {
    const [a, b, c, d] = [g(i - 1)[k], g(i)[k], g(i + 1)[k], g(i + 2)[k]]
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
  }) as P
}
const scale = (s: number) => lerp(1.75, 0.62, s) // apparent size along the rope
const world = (s: number) => s / (1.65 - 0.65 * s)
const PEGS = 7
const phase = (s: number, v: number) => 2 * Math.PI * (PEGS * world(s) * 1.5 + 0.17 * Math.sin(v * 3.1 + s * 5) + v * 0.22 * (1 - s))
function flat(s: number, v: number): P {
  const a = ropeAt(s), b = hemAt(s)
  // The leading edge is under tension, the middle fills with wind.
  const belly = Math.sin(Math.PI * v) * (70 * Math.sin(Math.PI * clamp(s * 1.06)) - 30 * ease(0.8, 1, s))
  const droop = 24 * scale(s) * Math.abs(Math.sin(Math.PI * PEGS * world(s))) * (1 - v) ** 3
  return [lerp(a[0], b[0], v) - belly, lerp(a[1], b[1], v) + droop]
}
function cloth(s: number, v: number, amp = 1): P {
  const [x, y] = flat(s, v), k = scale(s) * (0.25 + 0.85 * v) * lerp(1, 0.5, ease(0.75, 1, s)) * amp
  const f = Math.sin(phase(s, v))
  const hem = v > 0.8 ? (v - 0.8) * 5 : 0
  return [x + f * 13 * k, y + f * 6 * k * hem + Math.cos(phase(s, v)) * 7 * k * hem]
}
const dye: [number, string][] = [[0, '#0d1440'], [0.25, '#141f63'], [0.5, '#24319a'], [0.7, '#4a3aa8'], [0.85, '#8a3f9f'], [0.95, '#d1507f'], [1, '#f2766d']]
function clothColor(s: number, v: number, lift = 0) {
  let c = ramp(dye, clamp(s + (v - 0.5) * 0.1 + j(0.025)))
  const f = Math.cos(phase(s, v)) // slope toward the sun
  const facing = 0.5 - 0.5 * f + lift
  c = mix(mix(c, '#080b2c', 0.62), c, ease(-0.05, 0.6, facing))
  c = mix(c, s > 0.78 ? '#ff9f84' : s > 0.5 ? '#7f86ec' : '#4f73d6', ease(0.66, 1.08, facing) * 0.62)
  return c
}
const hemLine = Array.from({ length: 121 }, (_, i) => cloth(i / 120, 1))
const outline: P[] = [
  ...Array.from({ length: 81 }, (_, i) => cloth(i / 80, 0)),
  ...Array.from({ length: 30 }, (_, i) => cloth(1, (i + 1) / 30)),
  ...hemLine.slice().reverse(),
]

// ---------------------------------------------------------------- city
const F = 1800, VX = 800
const proj = ([x, y, d]: V): P => [VX + (F * x) / d, HY - (F * y) / d]
// Night falls on whatever the sheet already covers.
const nightAt = (x: number, y: number) => ease(-10, 24, x - (612 + Math.max(0, 1400 - y) * 0.3) + 5 * Math.sin(y * 0.06))
// Night air under the hem.
for (let i = 0; i < 24; i++) poly(ramp([[0, '#141d5c'], [0.6, '#2b3a93'], [1, '#6a5bb8']], i / 23), [[700 - i, 930 + i * 6], [W, 930 + i * 6], [W, 1110], [660, 1110]])
for (let i = 0; i < 190; i++) { const y = 940 + rand() * 135; dab(ramp([[0, '#141d5c'], [0.6, '#2f3f9c'], [1, '#7a66c4']], (y - 940) / 135 + j(0.12)), 9 + rand() * 13, 'filbert', 720 + rand() * 920, y, 60 + rand() * 80, j(0.05)) }
// Hills
for (const [base, amp, day, night, seed] of [[1032, 34, '#f39a63', '#3a3f93', 1], [1050, 24, '#d9775f', '#28307a', 4]] as any[]) {
  const top = (x: number) => base - amp * (0.5 + 0.5 * Math.sin(x * 0.0061 + seed)) - amp * 0.4 * Math.sin(x * 0.017 + seed * 2)
  for (let x = -20; x < W; x += 20) poly(nightAt(x, 1040) > 0.5 ? night : day, [[x, top(x)], [x + 21, top(x + 21)], [x + 21, 1190], [x, 1190]])
  for (let i = 0; i < 230; i++) {
    const x = rand() * W, y = top(x) + 4 + rand() * 50
    dab(mix(mix(day, pick(['#ffc27a', '#c4627a', '#ffab68']), rand() * 0.45), mix(night, pick(['#5a55ad', '#1c2566']), rand() * 0.5), nightAt(x, y)), 6 + rand() * 7, 'filbert', x, y, 26 + rand() * 40, (top(x + 9) - top(x - 9)) / 18)
  }
}
const ROT = 0.5, cr = Math.cos(ROT), sr = Math.sin(ROT)
const turn = (a: number, b: number): P => [a * cr + b * sr, -a * sr + b * cr]
type Face = 'lit' | 'front' | 'roofL' | 'roofR'
const dayTone: Record<Face, string[]> = {
  lit: ['#ffdf98', '#ffd083', '#fff0bb'], front: ['#c56a6a', '#b45a70', '#d47d68', '#a9577a'],
  roofL: ['#ff8a43', '#ff9c50', '#f97538'], roofR: ['#b8433f', '#a63a48', '#c9503d'],
}
const nightTone: Record<Face, string[]> = {
  lit: ['#3d55b8', '#4862c8', '#354aa8'], front: ['#1b2568', '#222e78', '#171f5a'],
  roofL: ['#4257bd', '#4c64cc', '#384bab'], roofR: ['#141b56', '#1a2264', '#10164a'],
}
function face(kind: Face, q: V[], d: number) {
  const a = q.map(proj)
  const cx = a.reduce((t, p) => t + p[0], 0) / a.length, cy = a.reduce((t, p) => t + p[1], 0) / a.length
  if (cx < -160 || cx > W + 160) return
  const far = ease(45, 330, d)
  const c = (x: number, y: number) => {
    const n = nightAt(x, y)
    return mix(mix(pick(dayTone[kind]), '#ffb469', far * 0.72), mix(pick(nightTone[kind]), '#4a4ca6', far * 0.7), n > 0.72 ? 1 : n < 0.28 ? 0 : n)
  }
  poly(c(cx, cy), a)
  if (a.length !== 4) return
  // Drag the brush across the plane so the marks follow the same perspective.
  const h = Math.hypot(a[3][0] - a[0][0], a[3][1] - a[0][1]), wide = Math.hypot(a[1][0] - a[0][0], a[1][1] - a[0][1])
  const rows = clamp(Math.round(h / 13), 1, 12), cols = clamp(Math.round(wide / 42), 1, 7)
  const at = (u: number, v: number): P => [0, 1].map((k) => lerp(lerp(a[0][k], a[1][k], u), lerp(a[3][k], a[2][k], u), v)) as P
  if (h > 5) for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    if (rand() < 0.2) continue
    const v = (r + 0.5) / rows, u0 = clamp((k + 0.1 + rand() * 0.15) / cols), u1 = clamp((k + 0.75 + rand() * 0.2) / cols)
    const p = at(u0, v), q2 = at(u1, v)
    brush(c(p[0], p[1]), (h / rows) * 0.92, pick(['flat', 'bristle', 'flat']), [p, q2], { variation: 0.24 })
  }
}
function windows(q: V[], cols: number, rows: number, lit: number) {
  const a = q.map(proj)
  const at = (u: number, v: number): P => [0, 1].map((k) => lerp(lerp(a[0][k], a[1][k], u), lerp(a[3][k], a[2][k], u), v)) as P
  const w = Math.hypot(a[1][0] - a[0][0], a[1][1] - a[0][1]) / cols
  if (w < 6) return
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    const u = (k + 0.32) / cols, u2 = (k + 0.7) / cols, v = (r + 0.3) / rows, v2 = (r + 0.76) / rows
    const m = at(u, v), n = nightAt(m[0], m[1])
    const on = n > 0.5 && rand() < lit
    poly(on ? pick(['#ffd35a', '#ffbf45', '#ffe58a', '#ff9f3f']) : n > 0.5 ? '#0b1038' : pick(['#7a3a5e', '#8b4662', '#6b3157']), [at(u, v), at(u2, v), at(u2, v2), at(u, v2)])
    if (on && w > 13) { const c = at((u + u2) / 2, (v + v2) / 2); dab('#fff2b4', w * 0.16, 'flat', c[0], c[1], w * 0.2, 1.57) }
  }
}
type House = { a: number; b: number; w: number; l: number; top: number; rise: number }
const houses: (House & { d: number })[] = []
const GROUND = -30
for (let a = -150; a < 300; a += 11.5) for (let b = 20; b < 420; b += 15) {
  if (rand() < 0.07) continue
  const aa = a + j(1.4), bb = b + j(1.8), [x, d] = turn(aa, bb)
  if (d < 33 || d > 330 || Math.abs((F * x) / d) > 1050) continue
  houses.push({ a: aa, b: bb, w: 7.8 + rand() * 1.6, l: 9.5 + rand() * 2.6, top: -13.5 + rand() * 6.5 - (d < 52 ? 3 : 0), rise: 2.3 + rand() * 1.8, d })
}
houses.sort((p, q) => q.d - p.d)
for (const h of houses) {
  const c = (a: number, y: number, b: number): V => { const [x, d] = turn(h.a + a, h.b + b); return [x, y, Math.max(8, d)] }
  const { w, l, top, rise } = h
  const o = 0.5
  // Left flank catches the sun. The gable end faces us.
  face('lit', [c(0, top, l), c(0, top, 0), c(0, GROUND, 0), c(0, GROUND, l)], h.d)
  face('front', [c(0, top, 0), c(w, top, 0), c(w, GROUND, 0), c(0, GROUND, 0)], h.d)
  if (h.d < 190) {
    windows([c(0, top - 0.5, 0), c(w, top - 0.5, 0), c(w, top - 9.5, 0), c(0, top - 9.5, 0)], 4, 4, 0.8)
    windows([c(0, top - 0.5, l), c(0, top - 0.5, 0), c(0, top - 9.5, 0), c(0, top - 9.5, l)], 4, 4, 0.7)
  }
  const g = [c(0, top, 0), c(w, top, 0), c(w / 2, top + rise, 0)].map(proj)
  const n = nightAt(g[2][0], g[2][1]), far = ease(45, 330, h.d)
  face('roofR', [c(w / 2, top + rise, -o), c(w / 2, top + rise, l + o), c(w + o, top - 0.4, l + o), c(w + o, top - 0.4, -o)], h.d)
  poly(mix(mix('#d9806c', '#ffb469', far * 0.72), mix('#222c74', '#4a4ca6', far * 0.7), n), g)
  face('roofL', [c(w / 2, top + rise, l + o), c(w / 2, top + rise, -o), c(-o, top - 0.4, -o), c(-o, top - 0.4, l + o)], h.d)
  // Attic windows wake up on the dark side.
  if (n > 0.5 && h.d < 170) {
    const sky = (b: number): V[] => [c(w * 0.3, top + rise * 0.66 + 0.05, b), c(w * 0.3, top + rise * 0.66 + 0.05, b + 2.2), c(w * 0.1, top + rise * 0.26 + 0.05, b + 2.2), c(w * 0.1, top + rise * 0.26 + 0.05, b)]
    for (const b of [l * 0.2, l * 0.6]) if (rand() < 0.6) { const q = sky(b).map(proj); poly(pick(['#ffd35a', '#ffbf45', '#ffe58a']), q); brush('#fff2b4', 26 / h.d * 6, 'flat', [q[0], q[1]]) }
    poly(rand() < 0.75 ? '#ffc94f' : '#0b1038', [c(w * 0.46, top + rise * 0.36, 0), c(w * 0.5, top + rise * 0.43, 0), c(w * 0.54, top + rise * 0.36, 0), c(w * 0.54, top + rise * 0.06, 0), c(w * 0.46, top + rise * 0.06, 0)].map(proj))
  }
  if (h.d < 150) {
    // Ridge light and a chimney.
    const r0 = proj(c(w / 2, top + rise, -o)), r1 = proj(c(w / 2, top + rise, l + o))
    brush(n > 0.5 ? '#6a7be0' : '#ffe39a', 150 / h.d * 2.1, 'flat', [r0, r1])
    const pot = proj(c(w * 0.68, top + rise, l / 2))
    if (rand() < 0.65 && !(pot[0] > 470 && pot[0] < 640 && pot[1] > 1210)) {
      const b0 = l * (0.3 + rand() * 0.4), e = 0.65, y0 = top + rise * 0.3, y1 = top + rise + 1.1, a0 = w * 0.68
      face('lit', [c(a0, y1, b0 + e), c(a0, y1, b0), c(a0, y0, b0), c(a0, y0, b0 + e)], h.d)
      face('front', [c(a0, y1, b0), c(a0 + e, y1, b0), c(a0 + e, y0, b0), c(a0, y0, b0)], h.d)
    }
  }
}
// The far tower that holds the other end of the line.
{
  const x = 118, y = 1118, k = 1
  poly('#e8935f', [[x - 26 * k, 812], [x + 4, 806], [x + 4, y], [x - 26 * k, y]])
  poly('#a85a6c', [[x + 4, 806], [x + 28, 812], [x + 28, y], [x + 4, y]])
  poly('#ffb25a', [[x - 32, 816], [x + 3, 716], [x + 4, 810]])
  poly('#a03c4b', [[x + 34, 816], [x + 3, 716], [x + 4, 810]])
  for (let i = 0; i < 80; i++) { const v = 822 + rand() * 290; dab(pick(['#ffd083', '#f0a066', '#ffdf98']), 7, 'flat', x - 13, v, 18, 0.1); dab(pick(['#a85a6c', '#97506f', '#b9666a']), 7, 'flat', x + 16, v, 16, -0.1) }
  for (const v of [842, 900]) { poly('#6b3157', [[x - 17, v], [x - 7, v - 2], [x - 7, v + 26], [x - 17, v + 27]]); poly('#4e2650', [[x + 11, v - 2], [x + 20, v], [x + 20, v + 27], [x + 11, v + 26]]) }
}

// Rope behind the cloth, from the tower to the peg.
{
  const a: P[] = [[121, 720], [250, 712], [430, 656], [612, 560]]
  const q = (t: number): P => { const u = 1 - t; return [u * u * 121 + 2 * u * t * 400 + t * t * 616, u * u * 718 + 2 * u * t * 705 + t * t * 562] }
  void a
  for (let i = 0; i < 24; i++) { const m = q(i / 24), n = q((i + 1.1) / 24), k = lerp(2.6, 6, i / 24); brush('#5b3046', k, 'round', [m, n], { dry: 0 }); brush('#ffe0a8', k * 0.4, 'flat', [[m[0], m[1] - k * 0.2], [n[0], n[1] - k * 0.2]], { dry: 0 }) }
}

// ---------------------------------------------------------------- paint the sheet
const behind = strokes.length
poly('#1a2270', outline)
const NC = 90
for (let i = 0; i < NC; i++) for (let r = 0; r < 14; r++) {
  const s0 = i / NC, s1 = (i + 1) / NC, v0 = r / 14, v1 = (r + 1) / 14 // block-in follows every fold
  poly(clothColor((s0 + s1) / 2, (v0 + v1) / 2), [cloth(s0, v0), cloth(Math.min(1, s1 + 0.003), v0), cloth(Math.min(1, s1 + 0.003), Math.min(1, v1 + 0.006)), cloth(s0, Math.min(1, v1 + 0.006))])
}
for (const [n, size, len] of [[900, 24, 0.24], [2400, 13, 0.17], [2600, 6.5, 0.12]] as V[])
  for (let i = 0; i < n; i++) {
    const s = clamp(rand(), 0.008, 0.99), v0 = rand() * (1 - len), l = len * (0.6 + rand() * 0.4)
    const k = scale(s) * lerp(1, 0.6, ease(0.8, 1, s))
    // Pull each mark down the cloth, along its fold.
    const a = [0, 0.33, 0.66, 1].map((t) => cloth(s, v0 + l * t))
    brush(clothColor(s, v0 + l / 2, j(0.09)), size * k * (0.6 + rand() * 0.7), pick(['filbert', 'bristle', 'filbert', 'flat']), a, { variation: 0.24, dry: 0.24 })
  }
// Star dust runs across the cloth in one loose band.
const band = (s: number) => 0.8 - 0.75 * s + 0.07 * Math.sin(s * 9)
for (let i = 0; i < 430; i++) {
  const s = 0.01 + rand() * 0.86, v = band(s) + (rand() + rand() + rand() - 1.5) * 0.17
  if (v < 0.03 || v > 0.97) continue
  const [x, y] = cloth(s, v), k = scale(s)
  dab(pick(['#cfe0ff', '#fff3c9', '#a9c2ff', '#ffffff']), (1.4 + rand() ** 3 * 4.5) * k, 'round', x, y, 1.5, 0)
}
function star(x: number, y: number, r: number, c = '#fff1b8', tilt = 0) {
  for (let i = 0; i < 4; i++) {
    const a = tilt + (i * Math.PI) / 2, l = i % 2 ? r : r * 0.72
    poly(c, [[x + Math.cos(a) * l, y + Math.sin(a) * l], [x + Math.cos(a + 0.785) * r * 0.17, y + Math.sin(a + 0.785) * r * 0.17], [x, y], [x + Math.cos(a - 0.785) * r * 0.17, y + Math.sin(a - 0.785) * r * 0.17]])
  }
  dab('#ffffff', r * 0.3, 'round', x, y, 1, 0)
}
const placed: P[] = []
for (let i = 0; i < 900 && placed.length < 62; i++) {
  const s = 0.02 + rand() * 0.84, v = 0.05 + rand() * 0.88, [x, y] = cloth(s, v)
  if (Math.hypot(x - 1090, y - 640) < 215 || placed.some((q) => Math.hypot(q[0] - x, q[1] - y) < 62 * scale(s) + 12)) continue
  placed.push([x, y])
  star(x, y, (7 + rand() ** 2 * 19) * scale(s), pick(['#fff1b8', '#ffe28a', '#dfe8ff', '#fff9e0']), j(0.25))
}
// The moon is printed on the cloth. Find its place before the folds, then fold it.
{
  const C: P = [1105, 640], R = 150
  const lift = (x: number, y: number): P => {
    let s = 0.5, v = 0.5
    for (let k = 0; k < 40; k++) {
      const p = flat(s, v), e = 0.002, a = flat(s + e, v), b = flat(s, v + e)
      const m = [(a[0] - p[0]) / e, (b[0] - p[0]) / e, (a[1] - p[1]) / e, (b[1] - p[1]) / e], det = m[0] * m[3] - m[1] * m[2]
      const dx = x - p[0], dy = y - p[1]
      s = clamp(s + (0.6 * (dx * m[3] - dy * m[1])) / det, 0.02, 0.97); v = clamp(v + (0.6 * (m[0] * dy - m[2] * dx)) / det, 0.02, 0.98)
    }
    return [s, v]
  }
  const uv: P[] = [], tilt = 0.42, half = 1.95
  // Outer arc, then the bite: a smaller circle pushed toward the open side.
  const bite = R * 0.83, off = R * 0.5
  const tip = Math.acos((R * R + off * off - bite * bite) / (2 * R * off))
  void half
  for (let i = 0; i <= 90; i++) { const a = tip + (i / 90) * (2 * Math.PI - 2 * tip); uv.push([R * Math.cos(a), R * Math.sin(a)]) }
  const ta = Math.atan2(-R * Math.sin(tip), R * Math.cos(tip) - off)
  for (let i = 1; i < 70; i++) { const a = ta - (i / 70) * (2 * Math.PI + 2 * ta); uv.push([off + bite * Math.cos(a), bite * Math.sin(a)]) }
  for (let i = 0; i < uv.length; i++) { const [x, y] = uv[i], t = tilt + Math.PI; uv[i] = lift(C[0] + x * Math.cos(t) - y * Math.sin(t), C[1] + x * Math.sin(t) + y * Math.cos(t)) }
  // Each fold also shifts the print a little up or down, as real cloth does.
  const wrap = ([s, v]: P): P => { const p = cloth(s, v, 1.15); return [p[0], p[1] + 9 * Math.sin(phase(s, v) + 0.7)] }
  for (let i = 0; i < 300; i++) {
    const a = rand() * 6.283, q = R * (0.7 + rand() * 0.72), [s, v] = lift(C[0] + q * Math.cos(a), C[1] + q * Math.sin(a))
    const l = [-0.03, 0, 0.03].map((t) => cloth(s, clamp(v + t)))
    brush(mix(clothColor(s, v), '#8ea2ff', 0.34 * ease(1.45, 0.8, q / R)), 9 + rand() * 8, 'bristle', l, { dry: 0.5, load: 0.7 })
  }
  const shape = uv.map(wrap)
  poly('#ffe9a6', shape)
  for (let i = 0; i < 5200; i++) {
    const x = C[0] + j(R * 1.1), y = C[1] + j(R * 1.1)
    if (!inside(x, y, shape)) continue
    const [s, v] = lift(x, y), f = 0.5 - 0.5 * Math.cos(phase(s, v))
    const a: P[] = [[x + 2, y - 11], [x, y], [x - 1, y + 11]]
    if (a.some(([u, w]) => !inside(u, w, shape))) continue
    brush(ramp([[0, '#c98f86'], [0.35, '#f2c37c'], [0.65, '#ffe79c'], [1, '#fffbe0']], f + j(0.12)), 5 + rand() * 7, pick(['filbert', 'bristle']), a, { variation: 0.2 })
  }
}
// A narrow hem, brighter where the low sun comes through the edge.
for (const [v, w, up] of [[0.978, 8, 0], [0.994, 3, 1]] as V[]) for (let i = 0; i < 150; i++) {
  const s = i / 150, a = [0, 0.5, 1].map((t) => cloth(Math.min(1, s + (t * 1.15) / 150), v))
  brush(mix(mix(clothColor(s, v), up ? '#8fa4f5' : '#0a0f38', up ? 0.55 : 0.35), '#ffb08a', ease(0.62, 0.97, s) * (up ? 1 : 0.6)), w * scale(s), 'flat', a, { variation: 0.3 })
}
for (let i = 0; i < 34; i++) brush(pick(['#ffc79a', '#ffb08a', '#ffe0b0']), 6, 'flat', [cloth(0.996, i / 34), cloth(0.996, (i + 0.9) / 34)])
// Rope and pegs in front.
{
  const a = Array.from({ length: 16 }, (_, i) => ropeAt(i / 15))
  for (let i = 0; i < 15; i++) {
    const k = scale(i / 15)
    brush('#4a2a40', 8 * k, 'round', [a[i], a[i + 1]]); brush('#f3c48b', 3.4 * k, 'flat', [[a[i][0], a[i][1] - 2.5 * k], [a[i + 1][0], a[i + 1][1] - 2.5 * k]])
  }
  for (let i = 0; i <= PEGS; i++) {
    const w = i / PEGS, s = clamp((1.65 * w) / (1 + 0.65 * w), 0.02, 0.992), [x, y] = ropeAt(s), k = scale(s)
    const box = (c: string, x0: number, x1: number, y0: number, y1: number, l = 0) => poly(c, [[x + x0 * k, y + y0 * k], [x + x1 * k, y + y0 * k], [x + (x1 + l) * k, y + y1 * k], [x + (x0 + l) * k, y + y1 * k]])
    box('#6b3a35', -11, 13, -30, 48, 1); box('#ffc779', -12, -1, -32, 46); box('#d98a4d', 1, 11, -31, 46, 1)
    box('#5c4a55', -14, 14, -4, 3)
    brush('#ffe6ae', 4 * k, 'bristle', [[x - 8 * k, y - 28 * k], [x - 8 * k, y + 40 * k]])
  }
}

// ---------------------------------------------------------------- terrace
const FLOOR = -2.62, TR = 0.3
const deck = (a: number, b: number, y = FLOOR): V => [a * Math.cos(TR) + b * Math.sin(TR), y, 7.6 - a * Math.sin(TR) + b * Math.cos(TR)]
const shade = (x: number, y: number) => ease(-14, 34, x - (706 + (y - 1560) * 0.6) + 5 * Math.sin(y * 0.09))
{
  const q = (a0: number, a1: number, b0: number, b1: number, y0 = FLOOR, y1 = FLOOR): P[] => [deck(a0, b0, y0), deck(a1, b0, y0), deck(a1, b1, y1), deck(a0, b1, y1)].map(proj)
  poly('#a94b45', q(-9, 9, -2.9, 1.2))
  const T = 0.46
  for (let b = 2; b > -8; b--) for (let a = -13; a < 14; a++) {
    const p = q(a * T, (a + 0.95) * T, b * T, (b + 0.94) * T)
    if (deck(a * T, b * T)[2] < 3.6) continue
    const cx = (p[0][0] + p[2][0]) / 2, cy = (p[0][1] + p[2][1]) / 2, n = shade(cx, cy)
    const warm = ['#e87a4c', '#f28d55', '#db6846', '#ef8148'], cool = ['#39337e', '#31306f', '#433a8a', '#2b2a66']
    if (b === 2 && a === -13) poly('#8b3d47', q(-9, 9, -4, 1.4))
    const split = p.some(([x, y]) => Math.abs(shade(x, y) - n) > 0.02) ? 6 : 1
    for (const [e, tile] of [[0.04, 0], [0, 1]]) for (let u = 0; u < split; u++) for (let v = 0; v < split; v++) {
      const wa = tile ? 0.95 : 1 + 2 * e, wb = tile ? 0.94 : 1 + 2 * e, lap = split > 1 ? 0.012 : 0
      const c = q((a - e + (wa * u) / split) * T, (a - e + (wa * (u + 1)) / split + lap) * T, (b - e + (wb * v) / split) * T, (b - e + (wb * (v + 1)) / split + lap) * T)
      const mx = (c[0][0] + c[2][0]) / 2, my = (c[0][1] + c[2][1]) / 2
      poly(tile ? mix('#e87a4c', '#35317a', shade(mx, my)) : mix('#a94b45', '#1c1a52', shade(mx, my)), c)
    }
    for (let r = 0; r < 5; r++) {
      const v = (r + 0.5) / 5
      const l: P = [lerp(p[0][0], p[3][0], v), lerp(p[0][1], p[3][1], v)], m: P = [lerp(p[1][0], p[2][0], v), lerp(p[1][1], p[2][1], v)]
      const day = pick(warm), dark = pick(cool)
      for (let g = 0; g < split; g++) {
        const at = (t: number): P => [lerp(l[0], m[0], 0.05 + 0.89 * t), lerp(l[1], m[1], 0.05 + 0.89 * t)], u = at((g + 0.5) / split)
        brush(mix(day, dark, shade(u[0], u[1])), Math.abs(p[2][1] - p[1][1]) * 0.2, split > 1 ? 'flat' : pick(['flat', 'bristle']), [at(g / split), at((g + 1) / split)], { variation: split > 1 ? 0.08 : 0.3 })
      }
    }
  }
  // Low wall at the edge of the roof, with a pale coping.
  const wall = (y0: number, y1: number, b0: number, b1: number, day: string[], dark: string[], rows: number) => {
    for (let a = -8; a < 8; a += 0.21) {
      const p = [deck(a, b0, y1), deck(a + 0.22, b0, y1), deck(a + 0.22, b1, y0), deck(a, b1, y0)].map(proj)
      const n = ease(655, 690, p[0][0])
      poly(mix(pick(day), pick(dark), n), p)
      for (let r = 0; r < rows; r++) { const v = (r + 0.5) / rows; brush(mix(pick(day), pick(dark), n), (Math.abs(p[3][1] - p[0][1]) / rows) * 0.95, 'flat', [[p[0][0] + j(4), lerp(p[0][1], p[3][1], v)], [p[1][0] + j(4), lerp(p[1][1], p[2][1], v)]]) }
    }
  }
  wall(FLOOR, FLOOR + 0.42, 1.36, 1.36, ['#a8506a', '#9a4668', '#b55b68'], ['#1b2260', '#20286b', '#171d55'], 4)
  wall(FLOOR + 0.42, FLOOR + 0.42, 1.8, 1.36, ['#ffd58a', '#ffe2a2', '#ffc777'], ['#4a5cc0', '#4153b2', '#5669cb'], 2)
  wall(FLOOR + 0.34, FLOOR + 0.42, 1.34, 1.34, ['#e39163', '#d98560'], ['#2f3d96', '#35449f'], 1)
}
// Cast shadows run toward us, away from the sun.
const shadowInk = (x: number, y: number) => mix('#86324f', '#1b1b52', shade(x, y))
function cast(a: P[]) {
  form(shadowInk(a[0][0], a[0][1]), a)
}
cast([[462, 1772], [590, 1754], [660, 1790], [742, 1806], [800, 1838], [770, 1862], [690, 1858], [590, 1832], [470, 1790]])
for (let i = 0; i < 60; i++) { const t = rand(), x = lerp(500, 745, t); dab(pick(['#8c3650', '#7a2d50', '#963c4e', '#7d3260']), 8, 'bristle', x, lerp(1778, 1836, t) + j(16), 44, 0.2) }

// ---------------------------------------------------------------- basket of folded daylight, with the cat
{
  const bx = 232, by = 1836
  cast([[bx - 80, by + 62], [bx + 110, by + 20], [bx + 250, by + 66], [bx + 330, by + 112], [bx + 160, by + 118], [bx - 20, by + 92]])
  form('#7a3d35', [[bx - 112, by - 40], [bx + 116, by - 40], [bx + 110, by + 30], [bx + 94, by + 78], [bx, by + 98], [bx - 88, by + 76], [bx - 102, by + 30]])
  for (let r = 0; r < 8; r++) for (let k = 0; k < 15; k++) {
    const v = r / 7.4, w = lerp(125, 98, v * v), t = (k + 0.5 + (r % 2) * 0.5) / 15 * 2 - 1
    if (t > 0.98) continue
    const x = bx + w * Math.sin(t * 1.5), y = by - 34 + v * 118 + 15 * Math.sqrt(Math.max(0, 1 - t * t))
    dab(mix(pick(['#ffc676', '#ffd791', '#f7ab5c']), pick(['#7f3c3c', '#94493f', '#6d3244']), ease(-0.75, 0.55, t) + ((k + r) % 2) * 0.12), 13.5, 'flat', x, y, 22 * Math.cos(t * 1.35) + 5, t * -0.22, { variation: 0.25 })
  }
  // Today, folded. The blue still has its clouds on.
  const sky = ['#58b7e0', '#6cc5e6', '#48a5d6', '#83d2ea']
  for (let k = 0; k < 4; k++) {
    const y = by - 34 - k * 17, w = 122 - k * 5 + j(5), o = j(5), x0 = bx - w + o, x1 = bx + w + o
    form(k % 2 ? '#2f7fbb' : '#3b8fc8', [[x0, y], [x0 - 6, y - 12], [x0 + 10, y - 22], [bx, y - 14], [x1 - 10, y - 22], [x1 + 6, y - 12], [x1, y], [bx, y + 15]])
    for (let i = 0; i < 40; i++) { const t = j(0.94), v = rand(), x = bx + o + t * w, yy = y - 8 + v * 12 + 13 * (1 - t * t) - 6; dab(mix(mix('#c9f0f2', pick(sky), clamp(v * 2.4)), '#1f63a4', ease(0.6, 1, v) * 0.7 + ease(0.2, 1, t) * 0.25), 6, 'filbert', x, yy, 34, -t * 0.22, { variation: 0.2 }) }
  }
  form('#8bd6ec', [[bx - 104, by - 104], [bx - 40, by - 118], [bx + 50, by - 118], [bx + 106, by - 102], [bx + 40, by - 88], [bx - 50, by - 88]])
  for (let i = 0; i < 40; i++) { const t = j(0.8); dab(pick(['#a5e2ee', '#83d2ea', '#bdeef0', '#6cc5e6']), 8, 'filbert', bx + t * 100, by - 103 + j(9) * (1 - t * t), 34, j(0.08)) }
  // A corner spills over the rim to the tiles.
  form('#4aa3d2', [[bx + 20, by - 60], [bx + 122, by - 62], [bx + 142, by - 10], [bx + 136, by + 40], [bx + 164, by + 92], [bx + 116, by + 112], [bx + 70, by + 96], [bx + 38, by + 108], [bx + 32, by + 40], [bx + 16, by - 10]])
  const drape: P[] = [[bx + 18, by - 62], [bx + 124, by - 62], [bx + 143, by - 10], [bx + 137, by + 40], [bx + 163, by + 90], [bx + 118, by + 111], [bx + 70, by + 96], [bx + 38, by + 106], [bx + 32, by + 40], [bx + 16, by - 10]]
  for (let i = 0; i < 900; i++) {
    const t = rand(), v = rand(), x = lerp(bx + 20, lerp(bx + 122, bx + 160, v), t), y = by - 60 + v * 168, fold = 0.5 + 0.5 * Math.sin(t * 15 + v)
    const a: P[] = [[x - t * 3, y - 15], [x, y], [x + t * 5, y + 15]]
    if (!a.every((q) => inside(q[0], q[1], drape))) continue
    brush(mix(mix('#2f7fbb', pick(sky), fold), '#d2f4f2', fold > 0.82 ? 0.45 : 0), 5 + rand() * 5, 'filbert', a)
  }
  for (const [x, y, r] of [[bx - 74, by - 34, 24], [bx + 68, by - 2, 25], [bx + 106, by + 60, 20], [bx + 76, by - 98, 17]] as V[])
    for (let i = 0; i < 15; i++) { const u = j(), v = -Math.abs(j()) * Math.sqrt(1 - u * u); dab(v > -0.25 ? pick(['#dfeef2', '#ffd9c4']) : pick(['#ffffff', '#fffaf0']), r * 0.42, 'round', x + u * r, y + v * r * 0.6, r * 0.3, 0) }

  // Cat, seen from behind, watching the moon go up.
  const cx = bx - 26, cy = by - 104
  form('#1d1430', [[cx - 52, cy + 10], [cx - 58, cy - 32], [cx - 42, cy - 78], [cx - 26, cy - 104], [cx + 26, cy - 106], [cx + 42, cy - 76], [cx + 55, cy - 30], [cx + 52, cy + 10], [cx, cy + 22]])
  form('#1d1430', [[cx - 30, cy - 112], [cx - 27, cy - 140], [cx, cy - 154], [cx + 31, cy - 146], [cx + 41, cy - 118], [cx + 26, cy - 94], [cx - 12, cy - 90]])
  poly('#1d1430', [[cx - 27, cy - 132], [cx - 25, cy - 176], [cx + 3, cy - 150]])
  poly('#1d1430', [[cx + 10, cy - 151], [cx + 37, cy - 180], [cx + 38, cy - 136]])
  brush('#1d1430', 21, 'round', [[cx + 30, cy + 2], [cx + 66, cy + 10], [cx + 86, cy + 32], [cx + 84, cy + 66], [cx + 92, cy + 90], [cx + 106, cy + 98]], { dry: 0, load: 1, variation: 0.05 })
  dab('#1d1430', 20, 'round', cx + 107, cy + 98, 3, 0.4, { dry: 0, load: 1, variation: 0.03 })
  brush('#8d9bf2', 2.4, 'filbert', [[cx + 72, cy + 6], [cx + 95, cy + 30], [cx + 94, cy + 62]])
  for (let i = 0; i < 90; i++) { const t = rand(), u = j(0.8), y = cy - 96 + t * 100, w = lerp(26, 52, Math.sqrt(t)); dab(pick(['#2a1c42', '#1a1129', '#38264f', '#241839']), 6, 'bristle', cx + u * w, y, 22, 1.57 - u * 0.4) }
  // Rim light from the sun.
  brush('#ffb45e', 5, 'filbert', [[cx - 50, cy + 2], [cx - 55, cy - 32], [cx - 41, cy - 74], [cx - 27, cy - 98]])
  brush('#ffd48a', 4, 'filbert', [[cx - 27, cy - 108], [cx - 26, cy - 134], [cx - 24, cy - 170]])
  brush('#ffb45e', 3, 'filbert', [[cx + 12, cy - 153], [cx + 35, cy - 176]])
  brush('#8d9bf2', 3, 'filbert', [[cx + 40, cy - 134], [cx + 40, cy - 114], [cx + 28, cy - 97]])
}

// ---------------------------------------------------------------- the woman
const bodyStart = strokes.length
{
  const red = ['#c9263e', '#d8324a', '#b91f3d'], dark = ['#6d1238', '#7f1839', '#580e33'], skin = '#b9694d', skinLit = '#ffb877', skinDark = '#7c3a3d'
  // Boots, braced against the pull.
  form('#33182f', [[466, 1700], [494, 1700], [492, 1752], [520, 1768], [520, 1780], [462, 1780], [460, 1750]])
  form('#3b1b32', [[528, 1690], [556, 1686], [560, 1738], [592, 1748], [596, 1762], [540, 1768], [530, 1740]])
  brush('#ffb45e', 4, 'flat', [[465, 1706], [463, 1774]]); brush('#ffb45e', 3.5, 'flat', [[531, 1712], [536, 1762]])
  // Skirt, blown back by the same wind that fills the sheet.
  form('#8f1a3a', [[404, 1536], [456, 1544], [492, 1600], [540, 1660], [570, 1706], [520, 1722], [470, 1712], [420, 1730], [372, 1712], [318, 1716], [336, 1664], [372, 1600]])
  for (let i = 0; i < 130; i++) {
    const t = rand(), top: P = [lerp(408, 454, t), lerp(1540, 1548, t)], end: P = [lerp(326, 562, t), lerp(1708, 1700, t) + 8 * Math.sin(t * 14)]
    const f = 0.5 + 0.5 * Math.sin(t * 21), u0 = rand() * 0.5, u1 = u0 + 0.3 + rand() * 0.2
    const at = (u: number): P => [lerp(top[0], end[0], u) - 12 * Math.sin(Math.PI * u) * (1 - t * 1.6), lerp(top[1], end[1], u)]
    brush(t < 0.13 ? pick(['#ff6f4e', '#ff8a55']) : f > 0.55 ? pick(red) : pick(dark), 5 + rand() * 9, 'filbert', [at(u0), at((u0 + u1) / 2), at(u1)])
  }
  for (let i = 0; i < 90; i++) {
    const t = rand(), x = lerp(332, 556, t), y = lerp(1700, 1694, t) + 6 * Math.sin(t * 14), f = 0.5 + 0.5 * Math.sin(t * 21)
    const l = lerp(-0.35, 0.5, t)
    brush(t < 0.13 ? pick(['#ff6f4e', '#ff8a55']) : f > 0.55 ? pick(red) : pick(dark), 5 + rand() * 7, 'filbert', ((h: number): P[] => [[x - l * h, y - h], [x - l * h * 0.45, y - h * 0.45], [x, y + 6 + rand() * 4]])(26 + rand() * 60))
  }
  // Far arm
  const limb = (c: string, a: P[], w: number[]) => {
    const l: P[] = [], r: P[] = []
    a.forEach((p, i) => { const q = a[Math.max(0, i - 1)], n = a[Math.min(a.length - 1, i + 1)], t = Math.atan2(n[1] - q[1], n[0] - q[0]); l.push([p[0] - Math.sin(t) * w[i], p[1] + Math.cos(t) * w[i]]); r.push([p[0] + Math.sin(t) * w[i], p[1] - Math.cos(t) * w[i]]) })
    form(c, [...l, ...r.reverse()])
  }
  limb('#7f1839', [[424, 1436], [462, 1418], [500, 1402]], [15, 15, 12]); limb(skinDark, [[494, 1404], [540, 1384], [592, 1358]], [10, 9, 7])
  // Torso
  form('#a81d3c', [[392, 1412], [424, 1410], [446, 1432], [452, 1480], [460, 1548], [430, 1558], [400, 1546], [376, 1500], [368, 1448]])
  for (let i = 0; i < 60; i++) { const t = rand(), v = rand() * 0.7, y0 = 1420 + v * 126; brush(t < 0.2 ? pick(['#ff7a50', '#f0503f']) : t > 0.66 ? pick(dark) : pick(red), 6 + rand() * 6, 'filbert', [[lerp(376, 440, t) + v * 16, y0], [lerp(380, 446, t) + v * 20, y0 + 18], [lerp(388, 448, t) + v * 22, y0 + 34]]) }
  // Apron strings and band
  brush('#ffe3b5', 11, 'flat', [[398, 1544], [428, 1552], [460, 1547]]); brush('#ffe3b5', 6, 'leaf', [[402, 1546], [372, 1562], [346, 1558]]); brush('#ffd08e', 6, 'leaf', [[402, 1548], [380, 1582], [356, 1600]])
  // Neck and head, tipped back to look at what she is hauling.
  limb(skin, [[408, 1420], [402, 1396]], [12, 11])
  form(skin, [[388, 1344], [410, 1338], [428, 1346], [434, 1358], [441, 1366], [434, 1371], [434, 1381], [424, 1393], [404, 1394], [388, 1378]])
  brush(skinLit, 5, 'filbert', [[414, 1344], [428, 1350], [433, 1360]])
  dab('#3a1a2c', 3, 'round', 423, 1361, 6, -0.3); brush('#3a1a2c', 2.6, 'round', [[416, 1353], [424, 1350], [429, 1352]]); brush('#7c2f3a', 2.4, 'round', [[427, 1380], [433, 1378]])
  form('#fff0cf', [[420, 1340], [404, 1330], [380, 1332], [362, 1350], [360, 1376], [372, 1396], [390, 1400], [400, 1386], [402, 1364], [412, 1350]])
  brush('#e9b99a', 8, 'filbert', [[396, 1352], [390, 1374], [386, 1394]]); brush('#c48d8c', 4, 'filbert', [[402, 1350], [396, 1372], [392, 1394]]); brush('#ffffff', 9, 'filbert', [[398, 1337], [376, 1346], [368, 1368]])
  brush('#fff0cf', 14, 'leaf', [[372, 1388], [340, 1384], [306, 1398], [280, 1388]]); brush('#ffd7a0', 11, 'leaf', [[372, 1392], [344, 1404], [322, 1426], [298, 1428]])
  // Near arm, sleeve rolled above the elbow.
  limb('#c9263e', [[404, 1436], [452, 1446], [496, 1436]], [19, 17, 14]); brush('#ff7a50', 6, 'filbert', [[404, 1422], [450, 1432], [490, 1424]]); brush('#ffe3b5', 9, 'flat', [[492, 1420], [500, 1450]])
  limb(skin, [[500, 1435], [546, 1416], [598, 1386]], [12, 11, 8]); brush(skinLit, 5, 'filbert', [[504, 1427], [546, 1408], [590, 1382]])
}
// The gathered corner in her fists and the tail that falls from it.
{
  form('#c24a80', [[586, 1352], [612, 1340], [640, 1330], [636, 1372], [622, 1398], [636, 1450], [664, 1500], [634, 1522], [604, 1506], [590, 1450], [590, 1400]])
  for (let i = 0; i < 46; i++) { const t = rand(); brush(pick(t < 0.35 ? ['#ff9f84', '#ffc09a', '#f2766d'] : ['#8a3f9f', '#d1507f', '#6b3597', '#b0478f']), 4 + rand() * 6, 'filbert', [[lerp(594, 616, t), 1398], [lerp(594, 628, t), 1446], [lerp(606, 654, t), 1500 + j(8)]]) }
  for (let i = 0; i < 60; i++) { const t = rand(); brush(pick(t < 0.4 ? ['#ff9f84', '#f2766d', '#ffc09a'] : ['#b0478f', '#8a3f9f', '#d1507f']), 3 + rand() * 4, 'filbert', [[lerp(612, 638, t), 1338], [lerp(600, 630, t), 1366], [lerp(594, 620, t), 1396]]) }
  for (const [x, y] of [[597, 1357], [602, 1386]] as P[]) { form('#a9583f', [[x - 12, y - 10], [x + 4, y - 13], [x + 13, y - 4], [x + 11, y + 9], [x - 4, y + 12], [x - 13, y + 5]]); brush('#ffb877', 4, 'filbert', [[x - 8, y - 8], [x + 2, y - 10], [x + 10, y - 3]]); for (let k = 0; k < 3; k++) brush('#6d2f38', 1.7, 'round', [[x + 2, y - 5 + k * 5], [x + 11, y - 4 + k * 5]]) }
}
for (const k of strokes.slice(bodyStart)) {
  // All body paths use absolute coordinates, so a shear is a lean into the pull.
  const n = k.d.match(/-?\d+\.?\d*|[A-Za-z]/g); let d = '', x: string | null = null
  for (const t of n) { if (/[A-Za-z]/.test(t)) { d += t; continue } if (x === null) { x = t; continue } const y = +t; d += f1(+x - Math.max(0, 1762 - y) * 0.125) + ' ' + f1(y) + ' '; x = null }
  k.d = d.trim()
}
// Stars that shook loose.
for (const [x, y, r, a] of [[902, 1762, 27, 0.3], [1118, 1846, 34, -0.25], [1330, 1742, 22, 0.5], [1010, 1690, 15, 0.1], [1450, 1900, 26, 0.15]] as any[]) {
  for (let i = 0; i < 26; i++) dab(pick(['#6a58b8', '#8a68b4', '#564aa6']), 8, 'filbert', x + j(r * 1.9), y + r * 0.35 + j(r * 0.6), 30, j(0.1), { load: 0.6, dry: 0.5 })
  star(x, y, r, '#ffe07a', a)
}

// Leave out paint nobody can see: off the page, or fully behind the sheet or terrace.
const roofLine = (x: number) => 1430 + x * 0.075 + 45
const seen = strokes.filter((k, i) => {
  const n = (k.d.match(/-?\d+\.?\d*/g) ?? []).map(Number), a: P[] = []
  for (let q = 0; q < n.length; q += 2) a.push([n[q], n[q + 1]])
  const r = k.width
  if (a.every(([x]) => x < -r) || a.every(([x]) => x > W + r) || a.every(([, y]) => y < -r) || a.every(([, y]) => y > H + r)) return false
  if (i >= behind) return true
  if (a.every(([x, y]) => y > roofLine(x) + r)) return false
  // The hem arches, so a wide shape can have hidden corners and a visible middle.
  const xs = a.map((q) => q[0])
  if (Math.max(...xs) - Math.min(...xs) > 90) return true
  const m = r * 0.6 + 6
  return !a.every(([x, y]) => [[m, m], [-m, m], [m, -m], [-m, -m]].every(([u, v]) => inside(Math.min(1600, x + u), y + v, outline)))
})
export const study = { title: 'Bringing in the night', width: W, height: H, paper: '#f6c98a', strokes: seen }
