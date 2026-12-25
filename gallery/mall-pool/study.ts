// Mall pool. A shopping arcade whose atrium is a swimming pool, with the
// escalators still running down into the water.
//
// The building is described in meters (x right, y up from the water line, z away
// from the viewer). Every painted mark is a flat dab whose color comes from
// daylight bounced around that model, so walls pick up each other's pastels.
type V = [number, number, number]
type Brush = { tip: string, load?: number, dry?: number, mix?: number, variation?: number, clip?: string }
const W = 1600, H = 2000
const DRAFT = 1 // 1 paints every dab, 2 and up is a coarse preview
const strokes: { d: string, color: string, width: number, keep?: boolean, pass?: number, brush?: Brush }[] = []

let seed = 40961
const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
const vary = (a: number) => (2 * rnd() - 1) * a
const cl = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x
const mixn = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const fract = (x: number) => x - Math.floor(x)
const hash = (a: number, b = 0, c = 0) => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1103515245); h = Math.imul(h ^ (h >>> 16), 1597334677)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}
function noise(x: number, y: number, s = 0) {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j
  const u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b)
  return mixn(mixn(hash(i, j, s), hash(i + 1, j, s), u), mixn(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v)
}
const fbm = (x: number, y: number, s = 0) => .55 * noise(x, y, s) + .28 * noise(x * 2.1, y * 2.1, s + 1) + .17 * noise(x * 4.3, y * 4.3, s + 2)
const lin = (h: string): V => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2) as V
const mixv = (a: V, b: V, t: number): V => [mixn(a[0], b[0], t), mixn(a[1], b[1], t), mixn(a[2], b[2], t)]
const sc = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k]
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = (a: V) => Math.hypot(a[0], a[1], a[2])
const unit = (a: V): V => sc(a, 1 / (len(a) || 1))

// ---------------------------------------------------------------- palette
const C = {
  blush: lin('#f5bfca'), rose: lin('#ee9fb1'), peach: lin('#fbd0b6'), cream: lin('#fdf2e2'), butter: lin('#fbe6a6'),
  mint: lin('#b4e6d3'), aqua: lin('#92d9de'), sky: lin('#b5d6f4'), lilac: lin('#cfbff0'), iris: lin('#a996dd'),
  coral: lin('#f8858f'), white: lin('#fffaf4'), teal: lin('#5cbcc4'), leaf: lin('#83dba9'), trunk: lin('#dcb7a0'),
}

// ---------------------------------------------------------------- building
const EYE: V = [1.2, 1.9, 0], F = 1000, PX = 800, PY = 1000
const POOL = 4.6, WALL = 7.5, DECK = .25, FLOOR = -1.6, NEAR = 2.45, LAND = 15, END = 19, DEEP = 47
const SLAB = 4.2, UP = 4.6, RAIL = 5.6, SPRING = 8.6, R = 4.6, BACK = -7
const project = (p: V): [number, number] => [PX + (p[0] - EYE[0]) / (p[2] - EYE[2]) * F, PY - (p[1] - EYE[1]) / (p[2] - EYE[2]) * F]
const toSun = unit([-.52, .80, -.34])
const SUN: V = [2.5, 2.05, 1.62]

type Mat = (u: number, v: number, p: V) => void
// The last material looked up: albedo, light given off, and mirror amount.
let A: V = [0, 0, 0], E: V = [0, 0, 0]
type Prim = {
  kind: number, o: V, U: V, V: V, n: V, ur: V, vr: V, lu: number, lv: number, mat: Mat,
  nu: number, nv: number, map?: Float32Array, grid?: [number, number, number], grout?: V, skip?: boolean, dark?: number,
}
const prims: Prim[] = []
function rect(o: V, U: V, Vv: V, n: V, mat: Mat, more: Partial<Prim> = {}): Prim {
  const N = unit(cross(U, Vv)), vn = cross(Vv, N), un = cross(N, U)
  const p: Prim = {
    kind: 0, o, U, V: Vv, n, ur: sc(vn, 1 / dot(U, vn)), vr: sc(un, 1 / dot(Vv, un)), lu: len(U), lv: len(Vv), mat,
    nu: Math.max(3, Math.min(44, Math.ceil(len(U) / .75))), nv: Math.max(3, Math.min(44, Math.ceil(len(Vv) / .75))), ...more,
  }
  prims.push(p)
  return p
}
const flat = (c: V, e?: V): Mat => () => { A = c; E = e ?? [0, 0, 0] }
const zero: V = [0, 0, 0]
const plaster = (c: V, s = 1): Mat => (u, v, p) => {
  const k = .955 + .09 * fbm(p[0] * 1.3 + p[2] * 1.1 + s * 7, p[1] * 1.5 + p[2] * .7, s)
  A = [c[0] * k, c[1] * k, c[2] * k]; E = zero
}

const S: Record<string, Prim> = {}
const HALL = END - BACK
// Decks, near apron and pool shell
const checker: Mat = (u, v, p) => {
  const i = Math.floor(p[0] / .36 + 100), j = Math.floor(p[2] / .36 + 100)
  const h = hash(i, j, 5), k = .93 + .13 * h
  const c = (i + j) & 1 ? C.blush : C.cream
  A = [c[0] * k, c[1] * (k + .02 * h), c[2] * k]; E = zero
}
S.deckL = rect([-WALL, DECK, NEAR - .36], [WALL - POOL, 0, 0], [0, 0, END - NEAR + .36], [0, 1, 0], checker)
S.deckR = rect([POOL, DECK, NEAR - .36], [WALL - POOL, 0, 0], [0, 0, END - NEAR + .36], [0, 1, 0], checker)
S.apron = rect([-WALL, DECK, BACK], [2 * WALL, 0, 0], [0, 0, NEAR - BACK], [0, 1, 0], checker)
const poolTile = (s: number): Mat => (u, v, p) => {
  const a = s === 0 ? p[0] : s === 1 ? p[2] : p[0], b = s === 0 ? p[2] : p[1]
  const i = Math.floor(a / .3 + 200), j = Math.floor(b / .3 + 200), h = hash(i, j, 11 + s), g = hash(i, j, 41 + s)
  const fu = Math.abs(fract(a / .3) - .5), fv = Math.abs(fract(b / .3) - .5)
  let c = mixv(C.aqua, C.sky, h * .75)
  if (g > .93) c = mixv(c, C.lilac, .7)
  if (s && b > -.3) c = (i & 1) ? C.rose : C.cream
  // Two swimming lanes in rose mosaic
  if (!s && (Math.abs(Math.abs(p[0] - .15) - 3.15) < .15)) c = C.rose
  A = fu > .462 || fv > .462 ? sc(C.white, .9) : c; E = zero
}
S.floor = rect([-POOL, FLOOR, NEAR], [2 * POOL, 0, 0], [0, 0, DEEP - NEAR], [0, 1, 0], poolTile(0))
S.sideL = rect([-POOL, FLOOR, NEAR], [0, 0, DEEP - NEAR], [0, -FLOOR, 0], [1, 0, 0], poolTile(1))
S.sideR = rect([POOL, FLOOR, NEAR], [0, 0, DEEP - NEAR], [0, -FLOOR, 0], [-1, 0, 0], poolTile(1))
S.nearW = rect([-POOL, FLOOR, NEAR], [2 * POOL, 0, 0], [0, -FLOOR + DECK, 0], [0, 0, 1], poolTile(2))
const lip: Mat = (u, v, p) => { const i = Math.floor(p[2] / .125 + 400); A = p[1] > .19 ? C.cream : i & 1 ? C.rose : C.cream; E = zero }
S.lipL = rect([-POOL, 0, NEAR], [0, 0, END - NEAR], [0, DECK, 0], [1, 0, 0], lip)
S.lipR = rect([POOL, 0, NEAR], [0, 0, END - NEAR], [0, DECK, 0], [-1, 0, 0], lip)
// Shop walls, upper walls, slabs, parapets
const PLASTER = lin('#fcdcd6')
// Office ceiling tiles, the least dreamlike thing in the building
const ceiling: Mat = (u, v, p) => { const h = hash(Math.floor(p[0] / .725 + 60), Math.floor(p[2] / .725 + 60), 91); A = sc(lin('#efeafc'), .95 + .06 * h); E = zero }
S.wallL = rect([-WALL, DECK, BACK], [0, 0, HALL], [0, SLAB - DECK, 0], [1, 0, 0], plaster(PLASTER, 3))
S.wallR = rect([WALL, DECK, BACK], [0, 0, HALL], [0, SLAB - DECK, 0], [-1, 0, 0], plaster(PLASTER, 4))
S.upL = rect([-WALL, UP, BACK], [0, 0, HALL], [0, SPRING - UP, 0], [1, 0, 0], plaster(C.lilac, 5))
S.upR = rect([WALL, UP, BACK], [0, 0, HALL], [0, SPRING - UP, 0], [-1, 0, 0], plaster(C.lilac, 6))
S.ceilL = rect([-WALL, SPRING, BACK], [0, 0, HALL], [WALL - R, 0, 0], [0, -1, 0], ceiling)
S.ceilR = rect([R, SPRING, BACK], [0, 0, HALL], [WALL - R, 0, 0], [0, -1, 0], ceiling)
const EDGE = 4.9
S.soffL = rect([-WALL, SLAB, BACK], [0, 0, HALL], [WALL - EDGE, 0, 0], [0, -1, 0], plaster(C.mint, 9))
S.soffR = rect([EDGE, SLAB, BACK], [0, 0, HALL], [WALL - EDGE, 0, 0], [0, -1, 0], plaster(C.mint, 10))
S.gfL = rect([-WALL, UP, BACK], [0, 0, HALL], [WALL - EDGE, 0, 0], [0, 1, 0], flat(C.cream))
S.gfR = rect([EDGE, UP, BACK], [0, 0, HALL], [WALL - EDGE, 0, 0], [0, 1, 0], flat(C.cream))
const parapet: Mat = (u, v, p) => {
  const y = p[1], s = p[2] + p[0]
  const c = y < SLAB + .13 ? C.cream : y < UP - .06 ? C.rose : y < UP + .02 ? C.cream : y > RAIL - .13 ? C.mint : C.blush
  const k = .96 + .08 * fbm(s * 1.4, y * 2, 21)
  A = sc(c, k); E = zero
}
S.parL = rect([-EDGE, SLAB, BACK], [0, 0, END - BACK], [0, RAIL - SLAB, 0], [1, 0, 0], parapet)
S.parR = rect([EDGE, SLAB, BACK], [0, 0, END - BACK], [0, RAIL - SLAB, 0], [-1, 0, 0], parapet)
// Landing
S.landU = rect([-EDGE, SLAB, LAND], [2 * EDGE, 0, 0], [0, 0, END - LAND], [0, -1, 0], plaster(C.mint, 12))
S.landF = rect([-EDGE, UP, LAND], [2 * EDGE, 0, 0], [0, 0, END - LAND], [0, 1, 0], flat(C.cream))
const ESC = 1.75
S.landA = rect([-EDGE, SLAB, LAND], [EDGE - ESC, 0, 0], [0, RAIL - SLAB, 0], [0, 0, -1], parapet)
S.landB = rect([ESC, SLAB, LAND], [EDGE - ESC, 0, 0], [0, RAIL - SLAB, 0], [0, 0, -1], parapet)
S.landC = rect([-ESC, SLAB, LAND], [2 * ESC, 0, 0], [0, UP - SLAB, 0], [0, 0, -1], flat(C.cream))
// End wall, arch and fan window
const ARCH = 1.6, AY = 6.95
const sky = (dx: number, dy: number, dz: number): V => {
  const t = cl(dy * 1.15 - .02)
  let c = t < .5 ? mixv(lin('#ffc2c4'), lin('#cdb7f0'), t * 2) : mixv(lin('#cdb7f0'), lin('#7fb9f2'), t * 2 - 1)
  const h = Math.atan2(dx, Math.abs(dz) + .02), q = Math.asin(cl(dy, -1, 1))
  const m = fbm(h * 3.1 + 7.3, q * 6.2 + 2.2, 61) + .13 * (fbm(h * 13, q * 19, 64) - .5) + .16 * (.6 - q), cloud = smooth(.47, .54, m)
  c = mixv(c, mixv(lin('#e9aed0'), sc(lin('#fff1ea'), 1.7), smooth(.48, .62, m + .25 * (fbm(h * 3.1 + 7.2, q * 6.2 + 2.6, 61) - .5))), cloud * .92)
  return sc(c, 1.34)
}
const glowIn = (x: number, y: number): V => {
  // A run of smaller arches, each room a little brighter
  let c = sc(lin('#f6a9b8'), 1.15)
  const tones: V[] = [sc(lin('#fbbfae'), 1.5), sc(lin('#fdd9a9'), 2), sc(lin('#fff0cf'), 3)]
  for (let i = 0; i < 3; i++) {
    const s = [.72, .5, .33][i], yb = UP + [.12, .3, .45][i], w = ARCH * s, h = (AY - UP) * s
    if (Math.abs(x) < w && y > yb && (y < yb + h || Math.hypot(x, y - yb - h) < w)) c = tones[i]
  }
  return c
}
const endMat: Mat = (u, v, p) => {
  const x = p[0], y = p[1]
  E = zero
  if (y < SPRING) {
    const r = y < AY ? Math.abs(x) : Math.hypot(x, y - AY)
    if (r < ARCH) { A = zero; E = glowIn(x, y); return }
    A = r < ARCH + .22 ? C.cream : y > SPRING - .22 ? C.cream : sc(C.blush, .96 + .08 * fbm(x, y, 31))
    return
  }
  const r = Math.hypot(x, y - SPRING), a = Math.atan2(y - SPRING, x) / Math.PI * 9
  if (r < 4.05 && r > 1.02 && Math.abs(r - 2.6) > .05 && Math.abs(a - Math.round(a)) * Math.PI / 9 * r > .05 && y > SPRING + .12) {
    A = zero; E = sc(mixv(lin('#ffe9c4'), lin('#ffc7c9'), cl((r - 1) / 3)), 2.6)
  } else A = r < 4.3 ? C.cream : C.blush
}
S.end = rect([-WALL, UP, END], [2 * WALL, 0, 0], [0, SPRING + R - UP + .3, 0], [0, 0, -1], endMat)
S.back = rect([-WALL, DECK, BACK], [2 * WALL, 0, 0], [0, 13, 0], [0, 0, 1], flat(C.lilac))
// The flooded corridor below the landing
S.corL = rect([-POOL, 0, END], [0, 0, DEEP - END], [0, SLAB, 0], [1, 0, 0], plaster(C.lilac, 13))
S.corR = rect([POOL, 0, END], [0, 0, DEEP - END], [0, SLAB, 0], [-1, 0, 0], plaster(C.lilac, 14))
S.corC = rect([-POOL, SLAB, END], [2 * POOL, 0, 0], [0, 0, DEEP - END], [0, -1, 0], plaster(C.sky, 15))
S.corE = rect([-POOL, 0, DEEP], [2 * POOL, 0, 0], [0, SLAB, 0], [0, 0, -1], (u, v, p) => {
  A = C.blush; E = Math.abs(p[0]) < 3.2 && p[1] < 3.3 ? sc(lin('#fff1d6'), 3.2) : zero
})
S.sideWL = rect([-WALL, DECK, END], [WALL - POOL, 0, 0], [0, SLAB - DECK, 0], [0, 0, -1], plaster(C.blush, 16))
S.sideWR = rect([POOL, DECK, END], [WALL - POOL, 0, 0], [0, SLAB - DECK, 0], [0, 0, -1], plaster(C.blush, 17))
const lamps: Prim[] = [], doors: Prim[] = []
for (let z = 21; z < DEEP - 2; z += 4.2) {
  lamps.push(rect([-2.9, SLAB - .03, z], [1.9, 0, 0], [0, 0, 1.3], [0, -1, 0], flat(zero, [4.4, 4.0, 3.7])))
  lamps.push(rect([1, SLAB - .03, z], [1.9, 0, 0], [0, 0, 1.3], [0, -1, 0], flat(zero, [4.4, 4.0, 3.7])))
  for (const s of [-1, 1]) doors.push(rect([s * (POOL - .02), 0, z], [0, 0, 2.5], [0, 3, 0], [-s, 0, 0], flat([C.mint, C.butter, C.blush, C.sky][Math.round(z + s + 1) & 3])))
}
for (const s of [-1, 1]) lamps.push(rect([s * 3.2 - .8, SLAB - .03, 16.4], [1.6, 0, 0], [0, 0, 1], [0, -1, 0], flat(zero, [4.2, 3.9, 3.6])))
const panels: Prim[] = []
for (const s of [-1, 1]) for (const k of [5, 9, 13, 17, 21, 25]) panels.push(rect([s * 6.1 - .36, SPRING - .02, k * .725], [.72, 0, 0], [0, 0, .725], [0, -1, 0], flat(zero, [3.6, 3.3, 3.1])))
// Shopfronts: shutters, blank lit signs, awnings
const shop: { z: number, s: number, i: number, shutter: Prim, sign: Prim, awn?: Prim, val?: Prim }[] = []
const tints = [C.mint, lin('#fff0cf'), C.lilac, C.sky, C.blush, C.aqua]
const signs: V[] = [lin('#ffe7b8'), lin('#ffc9d4'), lin('#c9f3e6'), lin('#ffd9bf'), lin('#d9d2ff')]
for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
  const z = -4.8 + i * 4, x = s * (WALL - .06), id = i * 2 + (s > 0 ? 1 : 0)
  const c = tints[(id * 5 + 2) % 6]
  const shutter = rect([x, DECK, z], [0, 0, 3.2], [0, 2.55, 0], [-s, 0, 0], (u, v, p) => {
    if (id === 7 && p[1] < 1.5) { // left half open, lights off
      A = p[1] > 1.42 ? sc(C.white, .8) : sc(C.iris, .1); E = p[1] > 1.42 ? zero : sc([.30, .17, .36], .25 + .75 * smooth(1.4, .2, p[1])); return
    }
    const f = fract((p[1] - DECK) / .17)
    A = sc(c, f < .16 ? .55 : f > .8 ? 1.06 : .84 + .16 * f); E = zero
  })
  const g = signs[(id * 3 + 1) % 5]
  const sign = rect([s * (WALL - .16), 3.12, z + .1], [0, 0, 3], [0, .72, 0], [-s, 0, 0], flat(sc(C.white, .4), sc(g, id === 9 ? .25 : 1.0)))
  const it: any = { z, s, i, shutter, sign }
  if (id % 3 !== 1) {
    const a = id % 2 ? C.rose : C.teal
    const stripe: Mat = (u, v, p) => { A = Math.floor((p[2] - z) / .32 + 50) & 1 ? a : C.white; E = zero }
    it.awn = rect([s * (WALL - .06), 3.05, z], [0, 0, 3.2], [-s * 1.05, -.5, 0], unit([-s * .5, 1.05, 0]), stripe)
    it.val = rect([s * (WALL - 1.11), 2.36, z], [0, 0, 3.2], [0, .19, 0], [-s, 0, 0], stripe)
  }
  shop.push(it)
}

// Escalators. Steps climb with z; the lowest eight are under water.
const RUN = .35, RISE = .2, STEPS = 31, Z0 = LAND - STEPS * RUN, Y0 = UP - STEPS * RISE
const nose = (z: number) => Y0 + (z - Z0) / RUN * RISE
const slope: V = [0, STEPS * RISE, STEPS * RUN]
const lane: Mat = flat(C.lilac)
const lanes = [[-1.5, -.13], [.13, 1.5]]
const stepsP = lanes.map(([a, b]) => rect([a, Y0, Z0], [b - a, 0, 0], slope, unit([0, RUN, -RISE]), lane, { kind: 1 }))
const panel: Mat = (u, v, p) => {
  const h = p[1] - nose(p[2])
  A = h > .78 ? C.cream : h < .1 ? sc(C.iris, .9) : Math.abs(fract((p[2] - Z0) / 1.4) - .5) > .488 ? C.cream : C.mint
  E = zero
}
const bal = [[-1.66, -1.5], [-.13, .13], [1.5, 1.66]].map(([a, b]) => ({
  a, b,
  l: rect([a, Y0 - .3, Z0], slope, [0, 1.2, 0], [-1, 0, 0], panel),
  r: rect([b, Y0 - .3, Z0], slope, [0, 1.2, 0], [1, 0, 0], panel),
  t: rect([a, Y0 + .9, Z0], [b - a, 0, 0], slope, unit([0, RUN, -RISE]), (u) => { A = u > .2 && u < .8 ? C.coral : C.cream; E = zero }),
  e: rect([a, FLOOR, Z0], [b - a, 0, 0], [0, 1.1, 0], [0, 0, -1], flat(C.cream)),
}))
rect([-1.66, Y0 - .55, Z0 + .3], [3.32, 0, 0], slope, unit([0, -RUN, RISE]), flat(C.iris))

// Round things: columns, planters, lamps, float
type Cyl = { x: number, z: number, r: number, a: number, b: number, mat: Mat, map?: Float32Array }
const cyls: Cyl[] = []
const colMat: Mat = (u, v, p) => {
  const y = p[1]
  A = y < .5 ? C.rose : Math.abs(y - 3.75) < .1 || Math.abs(y - 3.45) < .05 ? C.rose : C.cream; E = zero
}
const COLS = [.5, 4.5, 8.5, 12.5, 16.5]
for (const z of COLS) for (const s of [-1, 1]) cyls.push({ x: s * 5.02, z, r: .25, a: DECK, b: SPRING, mat: colMat })
const potMat: Mat = (u, v, p) => {
  const j = Math.floor(p[1] / .16 + 30), i = Math.floor(u * 28)
  const c = p[1] > .47 ? C.cream : (i + j) & 1 ? C.rose : C.cream
  A = sc(c, .92 + .12 * hash(i, j, 3)); E = zero
}
const PALMS = [{ x: -3.25, z: 10.6, top: 6.1, lean: .35, n: 15, len: 2.15, s: 1 }, { x: 3.45, z: 11.6, top: 4.55, lean: -.3, n: 13, len: 1.85, s: 2 }]
const pots = PALMS.map(p => { const c: Cyl = { x: p.x, z: p.z, r: .62, a: FLOOR, b: .6, mat: potMat }; cyls.push(c); return c })
for (const [i, p] of PALMS.entries()) rect([p.x - .5, .56, p.z - .5], [1, 0, 0], [0, 0, 1], [0, 1, 0], flat(sc(C.trunk, .6)))
type Ball = { c: V, r: number, e: V }
const balls: Ball[] = []
for (const z of [6.5, 10.5, 14.5, 2.5, -1.5]) for (const s of [-1, 1]) balls.push({ c: [s * 6.1, 3.35, z], r: .21, e: [3.3, 2.75, 2.2] })
const RING = { c: [3.02, .09, 5.35] as V, R: .56, r: .205 }
const ringMat: Mat = (u, v, p) => {
  const a = Math.atan2(p[2] - RING.c[2], p[0] - RING.c[0]) + .35
  A = fract(a / (Math.PI * 2) * 5) < .5 ? sc(C.coral, 1.05) : C.white; E = zero
}

// Palm fronds. The full leaflets are painted; reflections use striped planes.
type Frond = { at: (t: number) => V, side: V, up: V, len: number, palm: number }
const fronds: Frond[] = []
const trunkAt = (p: typeof PALMS[0], t: number): V => [p.x + p.lean * t * t, mixn(.5, p.top, t), p.z - .12 * Math.sin(t * 2.4)]
type Leaf = { o: V, U: V, V: V, n: V, ur: V, vr: V }
const canopy = PALMS.map(p => ({ c: trunkAt(p, 1), r: p.len * 1.12, leaves: [] as Leaf[] }))
PALMS.forEach((p, k) => {
  const top = trunkAt(p, 1)
  for (let i = 0; i < p.n; i++) {
    const a = i * 2.39996 + p.s, e = mixn(1.25, -.1, i / p.n) + vary(.1), L = p.len * (.86 + rnd() * .2)
    const h: V = [Math.cos(a), 0, Math.sin(a)], droop = .62 + .25 * rnd()
    const at = (t: number): V => [top[0] + h[0] * L * (t * Math.cos(e) + .14 * t * t), top[1] + L * (t * Math.sin(e) - droop * t * t * (.45 + .55 * t)), top[2] + h[2] * L * (t * Math.cos(e) + .14 * t * t)]
    fronds.push({ at, side: [-h[2], 0, h[0]], up: h, len: L, palm: k })
    for (let j = 0; j < 7; j++) for (const s of [-1, 1]) {
      const t = .1 + j * .128, o = at(t), q = at(t + .128), w = .52 * p.len / 2 * Math.sin(Math.PI * (.14 + .8 * t)) ** .7
      const U = sub(q, o), Vv: V = [s * -h[2] * w * .85 + h[0] * w * .5, -w * .42, s * h[0] * w * .85 + h[2] * w * .5]
      const N = unit(cross(U, Vv)), vn = cross(Vv, N), un = cross(N, U)
      canopy[k].leaves.push({ o, U, V: Vv, n: N[1] < 0 ? sc(N, -1) : N, ur: sc(vn, 1 / dot(U, vn)), vr: sc(un, 1 / dot(Vv, un)) })
    }
  }
})

// ---------------------------------------------------------------- tracing
let T = 0, HU = 0, HV = 0, HN: V = [0, 0, 0], HK = 0, HI = 0 // kind and index of the last hit
let STEPN = 0, LIST = 0
// Pack prims into flat arrays; the light needs millions of tests.
let PD = new Float64Array(0), PC = 0
let all: number[] = [], shade: number[] = [], wet: number[] = [], dry: number[] = []
function pack() {
  all = prims.map((_, i) => i)
  // Only these can stand between the sun and a dry surface
  const mask = [S.wallL, S.upL, S.ceilL, S.ceilR, S.soffL, S.soffR, S.parL, S.parR, S.landU, S.landA, S.landB, S.landC, S.back, ...stepsP, ...bal.flatMap(b => [b.l, b.r, b.t]), ...shop.flatMap(b => b.awn ? [b.awn] : [])]
  shade = mask.map(p => prims.indexOf(p))
  const lo = (p: Prim) => p.o[1] + Math.min(0, p.U[1]) + Math.min(0, p.V[1]), hi = (p: Prim) => p.o[1] + Math.max(0, p.U[1]) + Math.max(0, p.V[1])
  const far = (p: Prim) => p.o[2] + Math.max(0, p.U[2]) + Math.max(0, p.V[2])
  wet = all.filter(i => lo(prims[i]) < -.01); dry = all.filter(i => hi(prims[i]) > .01 && far(prims[i]) > 0)

  PC = prims.length; PD = new Float64Array(PC * 12)
  prims.forEach((p, i) => { const N = unit(cross(p.U, p.V)); PD.set([...N, dot(N, p.o), ...p.ur, dot(p.ur, p.o), ...p.vr, dot(p.vr, p.o)], i * 12) })
}
const sdRing = (x: number, y: number, z: number) => Math.hypot(Math.hypot(x - RING.c[0], z - RING.c[2]) - RING.R, y - RING.c[1]) - RING.r
function trace(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, any = false): boolean {
  let best = 1e9, bi = -1, kind = 0, bu = 0, bv = 0
  const list = any ? shade : LIST === 1 ? wet : LIST === 2 ? dry : all
  for (let q = 0; q < list.length; q++) {
    const i = list[q], k = i * 12
    const den = PD[k] * dx + PD[k + 1] * dy + PD[k + 2] * dz
    if (den < 1e-9 && den > -1e-9) continue
    const t = (PD[k + 3] - PD[k] * ox - PD[k + 1] * oy - PD[k + 2] * oz) / den
    if (t < 1e-3 || t >= best) continue
    const x = ox + t * dx, y = oy + t * dy, z = oz + t * dz
    const u = PD[k + 4] * x + PD[k + 5] * y + PD[k + 6] * z - PD[k + 7]
    if (u < 0 || u > 1) continue
    const v = PD[k + 8] * x + PD[k + 9] * y + PD[k + 10] * z - PD[k + 11]
    if (v < 0 || v > 1) continue
    best = t; bi = i; bu = u; bv = v
    if (any) return true
  }
  for (let i = 0; i < cyls.length; i++) {
    const c = cyls[i], px = ox - c.x, pz = oz - c.z, a = dx * dx + dz * dz, b = px * dx + pz * dz, q = b * b - a * (px * px + pz * pz - c.r * c.r)
    if (q < 0 || a < 1e-9) continue
    const t = (-b - Math.sqrt(q)) / a
    if (t < 1e-3 || t >= best) continue
    const y = oy + t * dy
    if (y < c.a || y > c.b) continue
    if (any) return true
    best = t; bi = i; kind = 2
  }
  for (let i = 0; i < balls.length; i++) {
    const c = balls[i], px = ox - c.c[0], py = oy - c.c[1], pz = oz - c.c[2], b = px * dx + py * dy + pz * dz, q = b * b - (px * px + py * py + pz * pz - c.r * c.r)
    if (q < 0) continue
    const t = -b - Math.sqrt(q)
    if (t < 1e-3 || t >= best) continue
    if (any) return true
    best = t; bi = i; kind = 3
  }
  for (let k = 0; k < canopy.length; k++) {
    const g = canopy[k], px = ox - g.c[0], py = oy - g.c[1], pz = oz - g.c[2], b = px * dx + py * dy + pz * dz, q = b * b - (px * px + py * py + pz * pz - g.r * g.r)
    if (q > 0 && -b + Math.sqrt(q) > 0) for (let i = 0; i < g.leaves.length; i++) {
      const l = g.leaves[i], den = l.n[0] * dx + l.n[1] * dy + l.n[2] * dz
      const t = (l.n[0] * (l.o[0] - ox) + l.n[1] * (l.o[1] - oy) + l.n[2] * (l.o[2] - oz)) / den
      if (!(t > .02) || t >= best) continue
      const x = ox + t * dx - l.o[0], y = oy + t * dy - l.o[1], z = oz + t * dz - l.o[2]
      const u = l.ur[0] * x + l.ur[1] * y + l.ur[2] * z, v = l.vr[0] * x + l.vr[1] * y + l.vr[2] * z
      if (u < 0 || u > 1 || v < 0 || v > 1 || Math.abs(fract(u * 3) - .5) > .16 + .34 * (1 - v)) continue
      if (any) return true
      best = t; bi = k; kind = 4; bu = i
    }
    // Trunk as a leaning post
    const p = PALMS[k], rx = ox - p.x - p.lean * .35, rz = oz - p.z, a = dx * dx + dz * dz, bb = rx * dx + rz * dz, qq = bb * bb - a * (rx * rx + rz * rz - .02)
    if (qq > 0) {
      const t = (-bb - Math.sqrt(qq)) / a, y = oy + t * dy
      if (t > .02 && t < best && y > .5 && y < p.top) { if (any) return true; best = t; bi = k; kind = 6 }
    }
  }
  {
    const c = RING.c, px = ox - c[0], py = oy - c[1], pz = oz - c[2], b = px * dx + py * dy + pz * dz, q = b * b - (px * px + py * py + pz * pz - .62)
    if (q > 0 && -b + Math.sqrt(q) > 0) {
      let t = Math.max(.004, -b - Math.sqrt(q))
      const far = -b + Math.sqrt(q)
      for (let i = 0; i < 40 && t < far && t < best; i++) {
        const d = sdRing(ox + t * dx, oy + t * dy, oz + t * dz)
        if (d < .002) { if (any) return true; best = t; bi = 0; kind = 5; break }
        t += d
      }
    }
  }
  if (bi < 0) return false
  T = best; HK = kind; HI = bi; HU = bu; HV = bv
  if (kind === 0) {
    const p = prims[bi]
    if (p.kind === 1) {
      // Drop through the line of nosings onto the tread or riser behind it
      const y = oy + T * dy, z = oz + T * dz, k = Math.floor((z - Z0) / RUN + 1e-6)
      const ta = dy < 0 ? (Y0 + k * RISE - y) / dy : 1e9, tb = dz > 0 ? (Z0 + (k + 1) * RUN - z) / dz : 1e9
      if (ta < tb) { T += Math.max(0, ta); STEPN = 0; HN = [0, 1, 0] } else { T += tb < 1e8 ? tb : 0; STEPN = 1; HN = [0, 0, -1] }
    } else HN = p.n
  } else if (kind === 2) { const c = cyls[bi]; HN = [(ox + T * dx - c.x) / c.r, 0, (oz + T * dz - c.z) / c.r] }
  else if (kind === 3) { const c = balls[bi]; HN = unit([ox + T * dx - c.c[0], oy + T * dy - c.c[1], oz + T * dz - c.c[2]]) }
  else if (kind === 4) HN = canopy[bi].leaves[bu].n
  else if (kind === 5) HN = ringN([ox + T * dx, oy + T * dy, oz + T * dz])
  else HN = [-dx, 0, -dz]
  return true
}
function ringN(p: V): V {
  const x = p[0] - RING.c[0], z = p[2] - RING.c[2], h = Math.hypot(x, z) || 1
  return unit([x - x / h * RING.R, p[1] - RING.c[1], z - z / h * RING.R])
}
// Vault bars: ribs across, mullions along. Returns true on a bar.
const RIB = 2, BARS = 10
function onBar(x: number, y: number, z: number) {
  const a = Math.atan2(y - SPRING, x) / Math.PI * BARS
  return Math.abs(fract(z / RIB) - .5) > .5 - .075 / RIB * 1.3 || Math.abs(a - Math.round(a)) * Math.PI / BARS * R < .055 || y < SPRING + .12
}
function vaultHit(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number): V {
  const py = oy - SPRING, a = dx * dx + dy * dy, b = ox * dx + py * dy, q = b * b - a * (ox * ox + py * py - R * R)
  const t = q > 0 && a > 1e-9 ? (-b + Math.sqrt(q)) / a : 0
  return [ox + t * dx, oy + t * dy, oz + t * dz]
}
// Fraction of the sun seen from a point above water
const DISC = Array.from({ length: 16 }, (_, i) => { const a = i < 4 ? i * Math.PI / 2 + .5 : i * 2.39996, r = .0045 * (i < 4 ? .95 : Math.sqrt((i - 3) / 12)); return [r * Math.cos(a), r * Math.sin(a)] })
function sunAt(x: number, y: number, z: number, soft = true) {
  if (z > LAND + 2.5 && y < SLAB) return 0
  if (!soft) return sunRay(x, y, z, 0, 0)
  let n = 0
  for (let i = 0; i < 4; i++) n += sunRay(x, y, z, DISC[i][0], DISC[i][1])
  if (n === 0 || n === 4) return n / 4
  for (let i = 4; i < 16; i++) n += sunRay(x, y, z, DISC[i][0], DISC[i][1])
  return n / 16
}
function sunRay(x: number, y: number, z: number, a: number, b: number) {
  const dx = toSun[0] + a, dy = toSun[1] + b * .5, dz = toSun[2] + b
  if (trace(x, y, z, dx, dy, dz, true)) return 0
  const p = vaultHit(x, y, z, dx, dy, dz)
  return p[1] < SPRING || p[2] > END ? 0 : onBar(p[0], p[1], p[2]) ? 0 : 1
}
// Net of bright lines focused by ripples
function caustic(x: number, z: number) {
  let sum = 0
  for (let l = 0; l < 2; l++) {
    const s = l ? 2.9 : 1.75, px = x * s + .55 * Math.sin(z * 1.9 + l * 2) + l * 13.7, pz = z * s + .55 * Math.sin(x * 2.3 + l) + l * 5.1
    const i = Math.floor(px), j = Math.floor(pz)
    let f1 = 9, f2 = 9
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
      const d = Math.hypot(i + a + .15 + .7 * hash(i + a, j + b, 71 + l) - px, j + b + .15 + .7 * hash(i + a, j + b, 81 + l) - pz)
      if (d < f1) { f2 = f1; f1 = d } else if (d < f2) f2 = d
    }
    sum += (l ? .8 : 1.5) * Math.exp(-(f2 - f1) * (l ? 8 : 7))
  }
  return .42 + sum
}
const inPool = (x: number, z: number) => x > -POOL && x < POOL && z > NEAR && z < DEEP
// Direct light on a surface, in air or under water
function direct(p: V, n: V, fine: boolean): number {
  const nl = dot(n, toSun)
  if (p[1] < -.001) {
    const k = 1 / 1.33, wx = toSun[0] * k, wz = toSun[2] * k, wy = Math.sqrt(1 - wx * wx - wz * wz), nw = n[0] * wx + n[1] * wy + n[2] * wz
    if (nw <= 0) return 0
    const t = -p[1] / wy, x = p[0] + wx * t, z = p[2] + wz * t
    if (!inPool(x, z)) return 0
    const v = sunAt(x, .002, z, fine)
    return v ? nw * v * .95 * (fine ? mixn(1, caustic(p[0], p[2] + p[1] * .6), cl(-p[1] / .5)) : 1) : 0
  }
  return nl > 0 ? nl * sunAt(p[0] + n[0] * .004, p[1] + n[1] * .004, p[2] + n[2] * .004, fine) : 0
}
// Sun bounced off the water onto the underside of things
function shimmer(p: V, n: V): number {
  if (p[1] < .02) return 0
  const nl = -(n[0] * -toSun[0] + n[1] * toSun[1] + n[2] * -toSun[2])
  if (nl <= .02) return 0
  const t = p[1] / toSun[1], x = p[0] + toSun[0] * t, z = p[2] + toSun[2] * t
  if (!inPool(x, z) || z > LAND + 1) return 0
  const on = sunAt(x, .002, z, false)
  if (!on) return 0
  return nl * .3 * Math.max(0, caustic(p[0] * .8 + p[1] * .3, p[2] * .8) - .35) / (1 + p[1] * .06)
}

let PASS = 0
const amb: V = [.62, .58, .62]
function lookup(p: Prim, u: number, v: number): V {
  const m = p.map
  if (!m || !PASS) return amb
  const x = cl(u * p.nu - .5, 0, p.nu - 1), y = cl(v * p.nv - .5, 0, p.nv - 1), i = Math.min(p.nu - 2, Math.floor(x)), j = Math.min(p.nv - 2, Math.floor(y)), a = x - i, b = y - j
  const k = (j * p.nu + i) * 3, l = k + p.nu * 3
  const g = (c: number) => (m[k + c] * (1 - a) + m[k + 3 + c] * a) * (1 - b) + (m[l + c] * (1 - a) + m[l + 3 + c] * a) * b
  return [g(0), g(1), g(2)]
}
// Radiance arriving along a ray. `view` keeps the sky at painted strength.
function radiance(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, view: boolean): V {
  if (!trace(ox, oy, oz, dx, dy, dz)) {
    const q = vaultHit(ox, oy, oz, dx, dy, dz)
    if (view && onBar(q[0], q[1], q[2])) return sc(C.white, .8)
    return sc(sky(dx, dy, dz), view ? 1 : 2.1)
  }
  const t = T, k = HK, i = HI, u = HU, n = HN, v = HV, st = STEPN
  const p: V = [ox + t * dx, oy + t * dy, oz + t * dz]
  let e: V, a: V, em: V
  if (k === 0) {
    const q = prims[i]; e = lookup(q, u, v); q.mat(u, v, p); a = A; em = E
    if (q.kind === 1) {
      const f = st ? (p[1] - Y0) / RISE : (p[2] - Z0) / RUN, w = fract(f)
      a = st ? sc(C.iris, .72 + .2 * w) : w < .16 ? C.white : sc(C.lilac, .95 - .3 * w)
    }
  } else if (k === 2) { cyls[i].mat(Math.atan2(n[2], n[0]) / (2 * Math.PI) + .5, 0, p); a = A; em = zero; e = amb }
  else if (k === 3) { a = zero; em = sc(balls[i].e, view ? .8 : 1); e = zero }
  else if (k === 4) { a = C.leaf; em = zero; e = sc(amb, .8) }
  else if (k === 5) { ringMat(0, 0, p); a = A; em = zero; e = amb }
  else { a = C.trunk; em = zero; e = sc(amb, .8) }
  const s = direct(p, n, view), sh = view ? shimmer(p, n) : 0
  if (p[1] < 0 && !view) e = [e[0] * .85, e[1] * .97, e[2]]
  return [em[0] + a[0] * (e[0] + SUN[0] * (s + sh)), em[1] + a[1] * (e[1] + SUN[1] * (s + sh)), em[2] + a[2] * (e[2] + SUN[2] * (s + sh))]
}
// Cosine-weighted directions shared by every point, so soft light stays smooth
const dirs = (n: number) => Array.from({ length: n }, (_, i): V => {
  let f = .5, h = 0, j = i + 1
  while (j) { h += f * (j & 1); j >>= 1; f /= 2 }
  const a = h * Math.PI * 2, r = Math.sqrt((i + .5) / n)
  return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]
})
const D240 = dirs(240), D64 = dirs(64)
function gather(p: V, n: V, set: V[]): V {
  const t = unit(Math.abs(n[1]) < .9 ? cross([0, 1, 0], n) : cross([1, 0, 0], n)), b = cross(n, t)
  let x = 0, y = 0, z = 0
  for (const d of set) {
    const c = radiance(p[0] + n[0] * .02, p[1] + n[1] * .02, p[2] + n[2] * .02, t[0] * d[0] + b[0] * d[1] + n[0] * d[2], t[1] * d[0] + b[1] * d[1] + n[1] * d[2], t[2] * d[0] + b[2] * d[1] + n[2] * d[2], false)
    x += Math.min(6, c[0]); y += Math.min(6, c[1]); z += Math.min(6, c[2])
  }
  return [x / set.length, y / set.length, z / set.length]
}
pack()
for (let pass = 0; pass < 2; pass++) {
  const fresh = prims.map(p => {
    const m = new Float32Array(p.nu * p.nv * 3)
    if (p === S.back || p === S.gfL || p === S.gfR) return m.fill(.6)
    for (let j = 0; j < p.nv; j++) for (let i = 0; i < p.nu; i++) {
      const u = (i + .5) / p.nu, v = (j + .5) / p.nv
      m.set(gather([p.o[0] + p.U[0] * u + p.V[0] * v, p.o[1] + p.U[1] * u + p.V[1] * v, p.o[2] + p.U[2] * u + p.V[2] * v], p.n, pass ? D240 : D64), (j * p.nu + i) * 3)
    }
    // One light blur hides the sampling
    const s = m.slice()
    for (let j = 0; j < p.nv; j++) for (let i = 0; i < p.nu; i++) for (let c = 0; c < 3; c++) {
      let a = 0, w = 0
      for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) {
        if (i + x < 0 || j + y < 0 || i + x >= p.nu || j + y >= p.nv) continue
        const q = x || y ? (x && y ? 1 : 2) : 4
        a += q * m[((j + y) * p.nu + i + x) * 3 + c]; w += q
      }
      s[(j * p.nu + i) * 3 + c] = a / w
    }
    return s
  })
  prims.forEach((p, i) => p.map = fresh[i])
  PASS = pass + 1
}

// ---------------------------------------------------------------- pigment
let CR = 0, CG = 0, CB = 0
const EXPO = 1.02
function film(c: V, z = 0) {
  // Soft shoulder, lavender in the darks, thin pink air with distance
  const h = 1 - Math.exp(-Math.max(0, z - 6) * .0125)
  const t = (x: number, a: number, lift: number) => {
    const y = (1 - Math.exp(-mixn(x, a, h) * EXPO * 1.25)) ** (1 / 2.05)
    return lift + (1 - lift) * y
  }
  CR = 255 * t(c[0], 1.25, .05); CG = 255 * t(c[1], 1.0, .02); CB = 255 * t(c[2], 1.14, .12)
  // Keep the candy in it
  const l = .3 * CR + .59 * CG + .11 * CB, q = 1.2
  CR = l + (CR - l) * q; CG = l + (CG - l) * q; CB = l + (CB - l) * q
}
const hx = (r: number, g: number, b: number) => '#' + ((1 << 24) + (Math.round(cl(r, 0, 255)) << 16) + (Math.round(cl(g, 0, 255)) << 8) + Math.round(cl(b, 0, 255))).toString(16).slice(1)
const fx = (n: number) => (Math.round(n * 100) / 100).toString()
const fill = (pts: [number, number][], color: string, pass = 1) => strokes.push({ d: 'M' + pts.map(p => fx(p[0]) + ' ' + fx(p[1])).join('L') + 'Z', color, width: 0, keep: true, pass })

type Pos = (u: number, v: number) => V
type Paint = (u: number, v: number) => boolean // fills CR, CG, CB; false where nothing is painted
type Opt = { max?: number, min?: number, tol?: number, grow?: number }
const off = [[.5, .5], [.12, .16], [.88, .12], [.84, .88], [.16, .84]]
function adapt(pos: (u: number, v: number) => [number, number] | null, paint: Paint, u0: number, u1: number, v0: number, v1: number, o: Opt, depth = 0) {
  const { max = 22, grow = .4 } = o, min = (o.min ?? 1.7) * DRAFT, tol = (o.tol ?? 7) * (DRAFT > 1 ? 1.5 : 1)
  const a = pos(u0, v0), b = pos(u1, v0), c = pos(u1, v1), d = pos(u0, v1)
  let su = 99, sv = 99, vis = true
  if (a && b && c && d) {
    const x0 = Math.min(a[0], b[0], c[0], d[0]), x1 = Math.max(a[0], b[0], c[0], d[0]), y0 = Math.min(a[1], b[1], c[1], d[1]), y1 = Math.max(a[1], b[1], c[1], d[1])
    if (x1 < -2 || x0 > W + 2 || y1 < -2 || y0 > H + 2) return
    su = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - d[0], c[1] - d[1]))
    sv = Math.max(Math.hypot(d[0] - a[0], d[1] - a[1]), Math.hypot(c[0] - b[0], c[1] - b[1]))
  } else if (!a && !b && !c && !d) return
  else vis = false
  if (depth > 22) return
  const halve = () => {
    if (su >= sv) { const m = (u0 + u1) / 2; adapt(pos, paint, u0, m, v0, v1, o, depth + 1); adapt(pos, paint, m, u1, v0, v1, o, depth + 1) }
    else { const m = (v0 + v1) / 2; adapt(pos, paint, u0, u1, v0, m, o, depth + 1); adapt(pos, paint, u0, u1, m, v1, o, depth + 1) }
  }
  if (!vis || Math.max(su, sv) > max) return halve()
  let r = 0, g = 0, l = 0, n = 0, lo = [999, 999, 999], hi = [-1, -1, -1]
  for (const [x, y] of off) if (paint(mixn(u0, u1, x), mixn(v0, v1, y))) {
    n++; r += CR; g += CG; l += CB
    lo = [Math.min(lo[0], CR), Math.min(lo[1], CG), Math.min(lo[2], CB)]; hi = [Math.max(hi[0], CR), Math.max(hi[1], CG), Math.max(hi[2], CB)]
  }
  if (!n && Math.max(su, sv) < 9) return
  const split = n < 5 || Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) > tol
  if (split && Math.max(su, sv) > min) return halve()
  if (n < 3) return
  const q = [a!, b!, c!, d!], mx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, my = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4
  fill(q.map(p => { const x = p[0] - mx, y = p[1] - my, h = Math.hypot(x, y) || 1; return [p[0] + x / h * grow, p[1] + y / h * grow] }) as [number, number][], hx(r / n, g / n, l / n))
}
const screen = (p: V): [number, number] | null => p[2] < .35 ? null : project(p)

function lit(p: V, n: V, e: V, a: V, em: V) {
  const s = direct(p, n, true) + shimmer(p, n)
  film([em[0] + a[0] * (e[0] + SUN[0] * s), em[1] + a[1] * (e[1] + SUN[1] * s), em[2] + a[2] * (e[2] + SUN[2] * s)], p[2])
}
// Paint a wall. An optional range limits it to part of the plane; bands split it on true edges.
function wall(p: Prim, o: Opt & { u?: number[], v?: number[], tile?: [number, number, number], when?: (p: V) => boolean } = {}) {
  const at: Pos = (u, v) => [p.o[0] + p.U[0] * u + p.V[0] * v, p.o[1] + p.U[1] * u + p.V[1] * v, p.o[2] + p.U[2] * u + p.V[2] * v]
  const paint: Paint = (u, v) => {
    const q = at(u, v)
    if (q[1] < -.001 || (o.when && !o.when(q))) return false
    const e = lookup(p, u, v)
    p.mat(u, v, q)
    lit(q, p.n, e, A, E)
    return true
  }
  const us = o.u ?? [0, 1], vs = o.v ?? [0, 1]
  for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++)
    adapt((u, v) => screen(at(u, v)), paint, us[i], us[i + 1], vs[j], vs[j + 1], o)
}
// Paint a curved skin
function skin(at: Pos, normal: (u: number, v: number, p: V) => V, a: Mat, nu: number, nv: number, o: Opt & { u?: [number, number], v?: [number, number], gloss?: number, chrome?: V, env?: V, set?: V[] } = {}) {
  const [u0, u1] = o.u ?? [0, 1], [v0, v1] = o.v ?? [0, 1]
  const cells: [number, number, number][] = []
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const p = at(mixn(u0, u1, (i + .5) / nu), mixn(v0, v1, (j + .5) / nv))
    cells.push([len(sub(p, EYE)), i, j])
  }
  cells.sort((x, y) => y[0] - x[0])
  const memo: V[] = []
  const env = (i: number, j: number): V => {
    if (o.chrome) return zero
    return memo[i * (nv + 1) + j] ??= (() => { const u = mixn(u0, u1, i / nu), v = mixn(v0, v1, j / nv), p = at(u, v); return gather(p[1] < .02 ? [p[0], .02, p[2]] : p, normal(u, v, p), o.set ?? D64) })()
  }
  for (const [, i, j] of cells) {
    const a0 = mixn(u0, u1, i / nu), a1 = mixn(u0, u1, (i + 1) / nu), b0 = mixn(v0, v1, j / nv), b1 = mixn(v0, v1, (j + 1) / nv)
    const c0 = at((a0 + a1) / 2, (b0 + b1) / 2), n0 = normal((a0 + a1) / 2, (b0 + b1) / 2, c0)
    const s = screen(c0)
    if (!s || s[0] < -200 || s[0] > W + 200 || s[1] < -200 || s[1] > H + 200) continue
    if (dot(n0, sub(EYE, c0)) < -.35 * len(sub(EYE, c0))) continue
    const g00 = env(i, j), g10 = env(i + 1, j), g01 = env(i, j + 1), g11 = env(i + 1, j + 1)
    adapt((u, v) => screen(at(u, v)), (u, v) => {
      const p = at(u, v), n = normal(u, v, p), d = unit(sub(p, EYE)), k = dot(n, d)
      if (p[1] < -.001 || k > .02) return false
      const m: V = [d[0] - 2 * k * n[0], d[1] - 2 * k * n[1], d[2] - 2 * k * n[2]]
      if (o.chrome) {
        const c = radiance(p[0] + n[0] * .01, p[1] + n[1] * .01, p[2] + n[2] * .01, m[0], m[1], m[2], true)
        film([c[0] * o.chrome[0], c[1] * o.chrome[1], c[2] * o.chrome[2]], p[2]); return true
      }
      const fu = (u - a0) / (a1 - a0), fv = (v - b0) / (b1 - b0), e = mixv(mixv(g00, g10, fu), mixv(g01, g11, fu), fv)
      a(u, v, p)
      const al = A, s = direct(p, n, true) + shimmer(p, n)
      let g = 0
      if (o.gloss) g = o.gloss * (Math.max(0, dot(m, toSun)) ** 60 * 5 * (s > 0 ? 1 : 0) + .5 * (.04 + .96 * (1 + k) ** 5))
      film([al[0] * (e[0] + SUN[0] * s) + g + E[0], al[1] * (e[1] + SUN[1] * s) + g + E[1], al[2] * (e[2] + SUN[2] * s) + g + E[2]], p[2])
      return true
    }, a0, a1, b0, b1, o)
  }
}
const pipe = (path: (t: number) => V, r: number | ((t: number) => number)) => {
  const rr = typeof r === 'number' ? () => r : r
  const frame = (t: number) => {
    const d = unit(sub(path(t + .002), path(t - .002))), s = unit(cross(d, Math.abs(d[0]) > .9 ? [0, 0, 1] : [1, 0, 0]))
    return [s, cross(d, s)]
  }
  const normal = (u: number, v: number): V => { const [s, q] = frame(u), a = v * Math.PI * 2; return add(sc(s, Math.cos(a)), sc(q, Math.sin(a))) }
  return { at: ((u, v) => add(path(u), sc(normal(u, v), rr(u)))) as Pos, normal }
}

// ---------------------------------------------------------------- water
// Someone, or something, has just gone under.
const DROP = [.35, 4.55]
function ripple(x: number, z: number): [number, number] {
  const f = 1 / (1 + z * .06)
  let a = 0, b = 0
  for (const [k, q, s, p] of [[1.7, .5, .011, 0], [2.6, -.9, .009, 2], [4.3, 1.7, .008, 4], [6.9, 2.4, .0065, 1], [9.7, -.4, .005, 5], [3.4, 3.0, .008, 3]]) {
    const w = s * Math.cos((x * Math.cos(q) + z * Math.sin(q)) * k + p + 1.2 * Math.sin(x * .7 + z * .5 + p))
    a += w * Math.cos(q); b += w * Math.sin(q)
  }
  const dx = x - DROP[0], dz = z - DROP[1], r = Math.hypot(dx, dz) || 1
  const c = .055 * Math.exp(-(((r - .72) / .62) ** 2)) * Math.sin(r * 21) * smooth(0, .2, r)
  // The float rocks and sends out its own small rings
  const ex = x - RING.c[0], ez = z - RING.c[2], s = Math.hypot(ex, ez) || 1, g = .03 * Math.exp(-Math.max(0, s - .75) * 3.2) * Math.sin(s * 26)
  return [a * f * 1.5 + c * dx / r + g * ex / s, b * f * 1.5 + c * dz / r + g * ez / s]
}
const deepTint: V = [.36, .085, .07], murk = sc(lin('#8fdde0'), .8)
function water(sx: number, sy: number): boolean {
  if (sy <= PY + 30) return false
  const dx0 = (sx - PX) / F, dy0 = -(sy - PY) / F, t = EYE[1] / -dy0
  const x = EYE[0] + dx0 * t, z = t
  if (x < -POOL - .1 || x > POOL + .1 || z < NEAR - .1 || z > DEEP) return false
  const d = unit([dx0, dy0, 1]), [a, b] = ripple(x, z), n = unit([-a, 1, -b])
  const k = dot(d, n)
  let r: V = [d[0] - 2 * k * n[0], d[1] - 2 * k * n[1], d[2] - 2 * k * n[2]]
  if (r[1] < .004) r = unit([r[0], .004, r[2]])
  LIST = 2
  const up = radiance(x, .003, z, r[0], r[1], r[2], true)
  const fres = .05 + .95 * (1 + k) ** 5
  const eta = 1 / 1.33, q = eta * -k - Math.sqrt(1 - eta * eta * (1 - k * k))
  const w: V = [eta * d[0] + q * n[0], eta * d[1] + q * n[1], eta * d[2] + q * n[2]]
  const X = cl(x, -POOL + .002, POOL - .002), Z = Math.max(z, NEAR + .002)
  LIST = 1; T = 3
  const dn = radiance(X, -.003, Z, w[0], w[1], w[2], true), path = T < 60 ? T : 3
  LIST = 0
  const m = (i: number) => { const tr = Math.exp(-deepTint[i] * path); return dn[i] * tr * .97 + murk[i] * (1 - Math.exp(-.13 * path)) * .9 }
  const h = 1 + .9 * smooth(9, 30, z) * 0
  film([m(0) * (1 - fres) + up[0] * fres * h, m(1) * (1 - fres) + up[1] * fres * h, m(2) * (1 - fres) + up[2] * fres * h], z)
  return true
}

// ================================================================ painting
const count: Record<string, number> = {}
const tick = (name: string) => { count[name] = strokes.length }
fill([[0, 0], [W, 0], [W, H], [0, H]], '#efd9e6')

// Sky through the glass
{
  const at: Pos = (u, v) => { const a = u * Math.PI; return [R * Math.cos(a), SPRING + R * Math.sin(a), mixn(5, END, v)] }
  for (let i = 0; i < 24; i++) for (let j = 0; j < 14; j++)
    adapt((u, v) => screen(at(u, v)), (u, v) => { const d = unit(sub(at(u, v), EYE)); film(sky(d[0], d[1], d[2]), 0); return true }, i / 24, (i + 1) / 24, j / 14, (j + 1) / 14, { max: 14, min: 2.4, tol: 4 })
}
tick('sky')
// Fan window and end wall
{
  const N = 72, zz = END
  const arc = (r: number, a0: number, a1: number, cy: number, n = N): V[] => Array.from({ length: n + 1 }, (_, i) => { const a = mixn(a0, a1, i / n); return [r * Math.cos(a), cy + r * Math.sin(a), zz] })
  wall(S.end, { max: 14, min: 4, when: p => p[1] < SPRING ? true : Math.hypot(p[0], p[1] - SPRING) < R - .12 })
  // Crisp masonry over the soft base
  const shade = (p: V, a: V, k = 1) => { const u = (p[0] + WALL) / (2 * WALL), v = (p[1] - UP) / S.end.V[1]; lit(p, S.end.n, lookup(S.end, u, v), sc(a, k), zero); return hx(CR, CG, CB) }
  const band = (r0: number, r1: number, cy: number, a: V, k = 1, a0 = 0, a1 = Math.PI, n = 48) => {
    const p = arc(r0, a0, a1, cy, n), q = arc(r1, a0, a1, cy, n)
    for (let i = 0; i < n; i++) fill([p[i], p[i + 1], q[i + 1], q[i]].map((v, j) => project(j === 1 || j === 2 ? [v[0] - .012, v[1], v[2]] : v)), shade(p[i], a, k))
  }
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) {
    const a0 = (i + .5) * 0 + i * Math.PI / 9, a1 = (i + 1) * Math.PI / 9, r0 = j ? 2.65 : 1.05, r1 = j ? 4.05 : 2.55
    const g = arc(r0, a0, a1, SPRING + .02, 6).concat(arc(r1, a1, a0, SPRING + .02, 8))
    const c = lin(j ? ['#ffa9bd', '#ffc9a8', '#a5e8d4', '#aecbff', '#dcb0f7', '#aecbff', '#a5e8d4', '#ffc9a8', '#ffa9bd'][i] : ['#ffe9bd', '#ffc4bd', '#ffe9bd', '#ffc4bd', '#ffe9bd', '#ffc4bd', '#ffe9bd', '#ffc4bd', '#ffe9bd'][i])
    film(sc(c, 1.8), 0)
    fill(g.map(project), hx(CR, CG, CB))
  }
  band(.92, 1.05, SPRING, C.white); band(2.54, 2.66, SPRING, C.white); band(4.03, 4.32, SPRING, C.cream); band(4.3, 4.7, SPRING, C.rose, .9)
  for (let i = 0; i <= 9; i++) { const a = i * Math.PI / 9, s = Math.sin(a), c = Math.cos(a); fill([[1, -.05], [1, .05], [4.1, .06], [4.1, -.06]].map(([r, w]) => project([r * c - w * s, SPRING + .03 + r * s + w * c, END])), shade([2 * c, SPRING + 2 * s, END], C.white, .95)) }
  // Arch surround
  band(ARCH, ARCH + .24, AY, C.white); band(ARCH + .24, ARCH + .32, AY, C.rose, .8)
  for (const s of [-1, 1]) for (let j = 0; j < 8; j++) {
    const y0 = mixn(UP, AY, j / 8), y1 = mixn(UP, AY, (j + 1) / 8) + .02
    fill([[ARCH, y0], [ARCH + .24, y0], [ARCH + .24, y1], [ARCH, y1]].map(([x, y]) => project([s * x, y, END])), shade([s * 1.7, y0, END], C.white))
    fill([[ARCH + .24, y0], [ARCH + .32, y0], [ARCH + .32, y1], [ARCH + .24, y1]].map(([x, y]) => project([s * x, y, END])), shade([s * 1.7, y0, END], C.rose, .8))
  }
  // Rooms beyond, nested
  const room = (s: number, yb: number, c: V) => {
    const w = ARCH * s, h = (AY - UP) * s
    film(c, 0)
    fill([project([-w, yb, END]), ...arc(w, Math.PI, 0, yb + h, 40).map(project), project([w, yb, END])], hx(CR, CG, CB))
  }
  room(1, UP, sc(lin('#f6a9b8'), 1.1)); room(.86, UP + .06, sc(lin('#f8b3b6'), 1.3)); room(.72, UP + .12, sc(lin('#fbbfae'), 1.5)); room(.6, UP + .22, sc(lin('#fccba9'), 1.8))
  room(.5, UP + .3, sc(lin('#fdd9a9'), 2.1)); room(.41, UP + .38, sc(lin('#fee5b9'), 2.6)); room(.33, UP + .45, sc(lin('#fff0cf'), 3.4))
}
tick('end')
// Vault bars, far to near. Each rib has a face and a lit underside.
{
  const a = C.white
  const bar = (p: V, n: V, k: number) => { const s = Math.max(0, dot(n, toSun)) * .55; film([a[0] * (.74 * k + SUN[0] * s), a[1] * (.68 * k + SUN[1] * s), a[2] * (.86 * k + SUN[2] * s)], p[2]); return hx(CR, CG, CB) }
  const M = 60, ring = (r: number, z: number, i: number): V => { const t = i / M * Math.PI; return [r * Math.cos(t), SPRING + r * Math.sin(t), z] }
  for (let z = END - 1; z >= 5; z -= RIB) {
    for (let k = 0; k <= BARS; k++) {
      const t = k / BARS * Math.PI, w = .05
      const q = (s: number, zz: number, r = R - .05): V => [r * Math.cos(t) - s * w * Math.sin(t), SPRING + r * Math.sin(t) + s * w * Math.cos(t), zz]
      fill([q(-1, z), q(1, z), q(1, z + RIB), q(-1, z + RIB)].map(project), bar(q(0, z + 1), [-Math.cos(t), -Math.sin(t), 0], .95))
    }
    for (let i = 0; i < M; i++) {
      const n: V = [-Math.cos((i + .5) / M * Math.PI), -Math.sin((i + .5) / M * Math.PI), 0]
      fill([ring(R - .24, z, i), ring(R - .24, z, i + 1.06), ring(R - .24, z + .16, i + 1.06), ring(R - .24, z + .16, i)].map(project), bar(ring(R - .24, z + .08, i + .5), n, .82))
      fill([ring(R - .24, z, i), ring(R - .24, z, i + 1.06), ring(R + .02, z, i + 1.06), ring(R + .02, z, i)].map(project), bar(ring(R - .12, z, i + .5), [0, 0, -1], 1.12))
    }
  }
}
tick('vault')
// Water goes down first; everything dry is painted over its edges.
for (let y = PY + 30; y < 1800; y += 12) for (let x = 0; x < W; x += 24)
  adapt((u, v) => [u, v], water, x, x + 24, y, y + 12, { max: y > 1200 ? 7 : 12, min: 1.75, tol: 9, grow: .45 })
tick('water')

const thirds = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n)
wall(S.corE, { min: 1.5 }); wall(S.corC); wall(S.corL); wall(S.corR)
for (const l of lamps.slice().reverse()) wall(l)
for (const d of doors.slice().reverse()) wall(d)
wall(S.sideWL); wall(S.sideWR)
wall(S.landU)
for (const l of lamps.slice(-2)) wall(l)
tick('corridor')
wall(S.ceilL); wall(S.ceilR)
for (const s of [-1, 1]) { // T-bar grid
  const bar = (a: V, b: V, w: V) => { const p = lookup(s < 0 ? S.ceilL : S.ceilR, (a[2] - BACK) / HALL, .5); film(sc(p, .62), a[2]); fill([a, b, add(b, w), add(a, w)].map(project), hx(CR, CG, CB)) }
  for (let k = Math.ceil(5.5 / .725); k * .725 < END; k++) for (let i = 0; i < 4; i++) bar([s * (R + i * .725), SPRING - .01, k * .725], [s * (R + (i + 1) * .725), SPRING - .01, k * .725], [0, 0, .035])
  for (let i = 1; i < 4; i++) for (let k = 7; k < 26; k++) bar([s * (R + i * .725), SPRING - .01, k * .725], [s * (R + i * .725), SPRING - .01, Math.min(END, (k + 1) * .725)], [.03, 0, 0])
}
for (const l of panels) wall(l)
 wall(S.upL); wall(S.upR)
wall(S.wallL); wall(S.wallR); wall(S.soffL); wall(S.soffR)
// Large squares on the decks, half-size mosaic underfoot
const tone = (p: V, s: number): V => {
  const i = Math.floor(p[0] / s + 200), j = Math.floor(p[2] / s + 200), h = hash(i, j, 5), c = (i + j) & 1 ? C.blush : C.cream
  return [c[0] * (.88 + .13 * h), c[1] * (.86 + .16 * h), c[2] * (.88 + .12 * h)]
}
// Deck tiles as separate pieces over grout
function tiles(p: Prim, x0: number, x1: number, z0: number, z1: number, s = .36) {
  for (let j = Math.ceil(z1 / s) - 1; j >= Math.floor(z0 / s); j--) for (let i = Math.floor(x0 / s); i < Math.ceil(x1 / s); i++) {
    const a = Math.max(x0, i * s), b = Math.min(x1, (i + 1) * s), c = Math.max(z0, j * s), d = Math.min(z1, (j + 1) * s)
    if (b - a < .01 || d - c < .01) continue
    const g = s < .3 ? .0035 : .006, mid: V = [(a + b) / 2, DECK, (c + d) / 2]
    const u = (x: number) => (x - p.o[0]) / p.U[0], v = (z: number) => (z - p.o[2]) / p.V[2]
    if (d < 1.2) continue
    adapt((U, Vv) => screen([U, DECK, Vv]), (U, Vv) => { const q: V = [U, DECK, Vv]; const al = tone(mid, s); lit(q, p.n, lookup(p, u(U), v(Vv)), al, zero); return true },
      a + g, b - g, c + g, d - g, { max: 30, grow: .25, tol: s < .3 ? 5 : 8 })
  }
}
const grout: Mat = flat(sc(C.lilac, .72))
for (const p of [S.deckL, S.deckR]) { const m = p.mat; p.mat = grout; wall(p, { max: 40, tol: 14, min: 3 }); p.mat = m }
tiles(S.deckL, -WALL, -POOL - .16, NEAR, END); tiles(S.deckR, POOL + .16, WALL, NEAR, END)
wall(S.lipL, { min: 1.5 }); wall(S.lipR, { min: 1.5 })
// White coping along both sides
for (const s of [-1, 1]) {
  const p = s < 0 ? S.deckL : S.deckR
  for (let z = END - .6; z > NEAR - .6; z -= .6) adapt((u, v) => screen([s * (POOL - .05 + u * .22), DECK + .012, v]), (u, v) => {
    const q: V = [s * (POOL - .05 + u * .22), DECK + .012, v]
    lit(q, [0, 1, 0], lookup(p, s < 0 ? 1 : 0, (v - p.o[2]) / p.V[2]), C.white, zero); return true
  }, 0, 1, z + .008, z + .592, { max: 24 })
}
tick('decks')
// Shops, far to near
for (const b of shop.filter(b => b.z > 1).sort((a, b) => b.z - a.z)) {
  const n = 15
  wall(b.shutter, { v: thirds(n), min: 1.4, tol: 4 })
  wall(b.sign)
  if (b.awn) { wall(b.awn, { u: thirds(10), min: 1.4 }); wall(b.val!, { u: thirds(10), min: 1.4 }) }
}
tick('shops')
const yb = (a: number[]) => [SLAB, ...a, RAIL].map(y => (y - SLAB) / (RAIL - SLAB))
const bands = yb([SLAB + .13, UP - .06, UP + .02, RAIL - .13])
wall(S.landA, { v: bands }); wall(S.landB, { v: bands }); wall(S.landC)
// Lamps under the gallery hang from thin rods
for (const b of balls.filter(b => b.c[2] > 5).sort((a, c) => c.c[2] - a.c[2])) {
  const [x, y] = project(b.c), r = b.r / b.c[2] * F, top = project([b.c[0], SLAB, b.c[2]])
  fill([[x - .9, top[1]], [x + .9, top[1]], [x + .9, y], [x - .9, y]], '#b9a3cf')
  strokes.push({ d: `M${fx(x)} ${fx(y)}l.5 0`, color: '#ffd9b0', width: r * 7, brush: { tip: 'glow', load: .34, dry: .15, variation: 0 }, keep: true })
  for (let i = 0; i < 9; i++) { const q = r * (1 - i * .1); fill(Array.from({ length: 40 }, (_, k) => [x - i * r * .025 + q * Math.cos(k * Math.PI / 20), y - i * r * .03 + q * Math.sin(k * Math.PI / 20)] as [number, number]), hx(mixn(250, 255, i / 8), mixn(208, 252, i / 8), mixn(188, 236, i / 8))) }
}
wall(S.parL, { v: bands }); wall(S.parR, { v: bands })
for (const s of [-1, 1]) { // cornice where the vault springs
  const lam = s < 0 ? S.upL : S.upR
  adapt((u, v) => screen([s * R, mixn(SPRING - .3, SPRING + .12, v), u]), (u, v) => {
    const p: V = [s * R, mixn(SPRING - .3, SPRING + .12, v), u]
    lit(p, [-s, 0, 0], sc(lookup(lam, (u - BACK) / HALL, .9), 1.12), v > .35 && v < .5 ? C.rose : C.white, zero); return true
  }, 4, END, 0, 1, { max: 20 })
}
// Feet that carry each rib down over the cornice
for (let z = END - 1; z >= 5; z -= RIB) for (const s of [-1, 1]) {
  const a = R - .24, b = R + .02, lo = SPRING - .4, hi = SPRING + .03
  const quad = (q: V[], k: number) => { film([C.white[0] * .74 * k, C.white[1] * .68 * k, C.white[2] * .86 * k], z); fill(q.map(project), hx(CR, CG, CB)) }
  quad([[s * a, lo, z], [s * a, hi, z], [s * a, hi, z + .16], [s * a, lo, z + .16]], s < 0 ? .9 : .82)
  quad([[s * a, lo, z], [s * b, lo, z], [s * b, lo, z + .16], [s * a, lo, z + .16]], .7)
  quad([[s * a, lo, z], [s * b, lo, z], [s * b, hi, z], [s * a, hi, z]], 1.12)
}
for (const c of cyls.filter(c => c.b === SPRING && c.z > 3).sort((a, b) => b.z - a.z)) {
  const at: Pos = (u, v) => [c.x + c.r * Math.cos(u * 2 * Math.PI), mixn(c.a, c.b, v), c.z + c.r * Math.sin(u * 2 * Math.PI)]
  skin(at, u => [Math.cos(u * 2 * Math.PI), 0, Math.sin(u * 2 * Math.PI)], c.mat, 12, 12, { max: 18, set: D240 })
}
tick('gallery')

// Planters stand behind the escalators, the palms lean over them
PALMS.forEach((p, k) => {
  const c = pots[k]
  const at: Pos = (u, v) => [c.x + c.r * Math.cos(u * 2 * Math.PI), mixn(0, c.b, v), c.z + c.r * Math.sin(u * 2 * Math.PI)]
  skin(at, u => [Math.cos(u * 2 * Math.PI), 0, Math.sin(u * 2 * Math.PI)], c.mat, 28, 4, { max: 16 })
  const rim = (r: number, col: V, y: number) => adapt((u, v) => { const a = u * 2 * Math.PI; return screen([c.x + r * v * Math.cos(a), y, c.z + r * v * Math.sin(a)]) }, (u, v) => {
    const a = u * 2 * Math.PI; lit([c.x + r * v * Math.cos(a), y, c.z + r * v * Math.sin(a)], [0, 1, 0], [.62, .6, .62], col, zero); return true
  }, 0, 1, 0, 1, { max: 14 })
  rim(.62, C.cream, .601); rim(.5, sc(C.trunk, .62), .602)
})
tick('pots')
// Escalators
function steps(i: number) {
  const [a, b] = lanes[i], p = stepsP[i]
  for (let k = STEPS - 1; k >= 0; k--) {
    const y = Y0 + k * RISE, z = Z0 + k * RUN
    if (y < -.001) continue
    const e = lookup(p, .5, (k + .5) / STEPS)
    adapt((u, v) => screen([u, y, v]), (u, v) => {
      const w = (v - z) / RUN, g = Math.abs(fract((u - a) / .052) - .5) > .3 ? .8 : 1
      lit([u, y, v], [0, 1, 0], sc(e, 1.15), w < .14 ? C.white : sc(C.lilac, (.95 - .3 * w) * g), zero); return true
    }, a, b, z, z + RUN, { max: 16, min: 1.6 })
    adapt((u, v) => screen([u, v, z]), (u, v) => {
      if (v < 0) return false
      const w = (v - y + RISE) / RISE
      lit([u, v, z - .003], [0, 0, -1], sc(e, .88), sc(w > .86 ? C.white : C.iris, (w > .86 ? .95 : .72 + .22 * w)), zero); return true
    }, a, b, y - RISE, y, { max: 16, min: 1.6 })
    // Comb ridges on each riser
    const d = z - EYE[2]
    if (d < 13) for (let x = a + .05; x < b; x += .085) {
      const p0 = project([x, Math.max(0, y - RISE + .015), z]), p1 = project([x, y - .035, z]), w = .011 / d * F
      if (p0[1] - p1[1] > 1.5) { lit([x, y - .1, z - .003], [0, 0, -1], e, sc(C.iris, .42), zero); fill([[p0[0] - w, p0[1]], [p0[0] + w, p0[1]], [p1[0] + w, p1[1]], [p1[0] - w, p1[1]]], hx(CR, CG, CB)) }
    }
  }
}
wall(bal[0].r, { max: 18 }); steps(0)
wall(bal[2].l, { max: 18 }); wall(bal[1].r, { max: 18 }); steps(1)
for (const b of bal) {
  wall(b.t, { max: 14 })
  // Coral handrail, rounding over at the landing
  const x = (b.a + b.b) / 2, path = (t: number): V => { const z = mixn(Z0 + .9, LAND + .55, t), k = smooth(LAND - .5, LAND + .5, z); return [x, Math.min(nose(z), UP + .02 - .02 * k) + .96, z] }
  const q = pipe(path, .062)
  skin(q.at, q.normal, flat(C.coral), 90, 10, { max: 14, gloss: .5 })
}
tick('escalator')

PALMS.forEach((p, k) => {
  const t = pipe(u => trunkAt(p, u), u => .15 - .055 * u + .012 * (fract(u * 26) < .35 ? 1 : 0))
  skin(t.at, t.normal, (u, v) => { const f = fract(u * 26); A = sc(C.trunk, f < .3 ? .62 : .85 + .2 * f); E = zero }, 52, 10, { max: 12 })
  const list = fronds.filter(f => f.palm === k).map(f => ({ f, d: f.at(.6)[2] })).sort((a, b) => b.d - a.d)
  for (const { f } of list) {
    const e = gather(f.at(.55), [0, 1, 0], D64), un = gather(f.at(.55), [0, -1, 0], D64), M = 34
    const spine: [number, number][] = []
    for (let j = 0; j <= M; j++) {
      const s0 = .06 + .94 * j / M, o = f.at(s0), fw = unit(sub(f.at(Math.min(1, s0 + .02)), f.at(s0 - .02)))
      spine.push(project(o))
      for (const s of [-1, 1]) {
        const L = .56 * f.len / 2 * Math.sin(Math.PI * (.13 + .8 * s0)) ** .7 * (.9 + .2 * rnd()), dn = .3 + .35 * rnd() + .15 * s0
        const dir = unit([s * f.side[0] * .85 + fw[0] * .62, fw[1] * .5 - dn, s * f.side[2] * .85 + fw[2] * .62])
        const tip = add(add(o, sc(dir, L)), [0, -.1 * L, 0]), mid = add(o, sc(dir, L * .5)), n0 = unit(cross(fw, dir)), n = n0[1] < 0 ? sc(n0, -1) : n0
        const P = project(o), Q = project(tip), Mi = project(add(mid, [0, .05 * L, 0]))
        const wx = -(Q[1] - P[1]), wy = Q[0] - P[0], h = Math.hypot(wx, wy) || 1, w = (.03 + .012 * rnd()) / o[2] * F
        const su = direct(mid, n, false) || .55 * direct(mid, sc(n, -1), false), low = dot(n, sub(EYE, mid)) < 0
        const amb2 = low ? mixv(un, e, .35) : e, hue = mixv(mixv(C.leaf, C.mint, rnd() * .45), C.butter, rnd() * .18 + .15 * s0)
        const al = sc(hue, .72 + .3 * rnd())
        film([al[0] * (amb2[0] + SUN[0] * su * .8), al[1] * (amb2[1] + SUN[1] * su * .8), al[2] * (amb2[2] + SUN[2] * su * .7)], o[2])
        strokes.push({ d: `M${fx(P[0])} ${fx(P[1])}Q${fx(Mi[0] + wx / h * w)} ${fx(Mi[1] + wy / h * w)} ${fx(Q[0])} ${fx(Q[1])}Q${fx(Mi[0] - wx / h * w)} ${fx(Mi[1] - wy / h * w)} ${fx(P[0])} ${fx(P[1])}Z`, color: hx(CR, CG, CB), width: 0, keep: true })
      }
    }
    for (let j = 0; j < M; j++) { const a = spine[j], b = spine[j + 1], w = mixn(1.7, .5, j / M); film(sc(C.butter, .75), 10); fill([[a[0], a[1] - w], [b[0], b[1] - w], [b[0], b[1] + w], [a[0], a[1] + w]], hx(CR, CG, CB)) }
  }
})
tick('palms')

// The float
{
  const at: Pos = (u, v) => { const a = u * 2 * Math.PI, b = v * 2 * Math.PI, h = RING.R + RING.r * Math.cos(b); return [RING.c[0] + h * Math.cos(a), RING.c[1] + RING.r * Math.sin(b), RING.c[2] + h * Math.sin(a)] }
  skin(at, (u, v, p) => ringN(p), ringMat, 60, 28, { max: 12, gloss: 1 })
}
{
  const h = Math.sqrt(RING.r ** 2 - RING.c[1] ** 2), loop = (r: number) => 'M' + Array.from({ length: 73 }, (_, i) => { const a = i / 72 * 2 * Math.PI, p = project([RING.c[0] + r * Math.cos(a), 0, RING.c[2] + r * Math.sin(a)]); return fx(p[0]) + ' ' + fx(p[1]) }).join('L')
  // Only the near half of the outer edge shows
  const near = 'M' + Array.from({ length: 40 }, (_, i) => { const a = -Math.PI * (.03 + .94 * i / 39), r = RING.R + h, p = project([RING.c[0] + r * Math.cos(a), 0, RING.c[2] + r * Math.sin(a)]); return fx(p[0]) + ' ' + fx(p[1] + 3) }).join('L')
  strokes.push({ d: near, color: '#3f8fb0', width: 26, keep: true, brush: { tip: 'mist', load: .5, dry: .3, variation: 0, clip: loop(RING.R + h + .07) + 'Z' } })
  strokes.push({ d: near, color: '#f4ffff', width: 3, keep: true, brush: { tip: 'mist', load: .8, dry: 0, variation: .6 } })
}
tick('float')

// The ladder straddles the coping: far legs first, near legs after it.
function ladder(part: [number, number]) { for (const x of [-.62, -.12]) {
  const pts: V[] = [[x, DECK, 2.02], [x, .72, 2.02], [x, 1.06, 2.1], [x, 1.17, 2.34], [x, 1.06, 2.58], [x, .7, 2.66], [x, -.4, 2.68]]
  const path = (t: number): V => {
    const s = cl(t, 0, .9999) * (pts.length - 1), i = Math.floor(s), f = s - i, g = (k: number) => pts[Math.max(0, Math.min(pts.length - 1, k))]
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]
    return [0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3)) as V
  }
  const q = pipe(path, .024)
  skin(q.at, q.normal, flat(C.white), 60, 12, { max: 9, min: 1.5, chrome: [.93, .93, .98], u: part })
} }
ladder([.48, .998])
// Near edge: apron, coping, ladder
{
  const p = S.apron, m = p.mat
  p.mat = grout; wall(p, { max: 60, tol: 14, min: 4, v: [(1.2 - BACK) / (NEAR - BACK), (NEAR - .2 - BACK) / (NEAR - BACK)] }); p.mat = m
  tiles(p, -WALL, WALL, 1.08, NEAR - .3, .18)
  adapt((u, v) => screen([u, v, NEAR - .3]), (u, v) => { lit([u, v, NEAR - .3], [0, 0, -1], sc(lookup(p, (u + WALL) / (2 * WALL), .99), .72), C.cream, zero); return true }, -1, 3.2, DECK, DECK + .031, { max: 24 })
  for (let x = -1.2; x < 3.4; x += .2) { // mortar bed
    lit([x, DECK, NEAR - .1], [0, 1, 0], lookup(p, (x + WALL) / (2 * WALL), .99), sc(C.lilac, .75), zero)
    fill([[x, DECK + .028, NEAR - .3], [x + .21, DECK + .028, NEAR - .3], [x + .21, DECK + .029, NEAR + .03], [x, DECK + .029, NEAR + .03]].map(v => project(v as V)), hx(CR, CG, CB))
  }
  // Rounded coping stones that overhang the water
  for (let i = -8; i < 12; i++) {
    const x0 = i * .6 + .006, x1 = i * .6 + .594, prof = (v: number): [V, V] => {
      if (v < .6) return [[0, DECK + .03, mixn(NEAR - .3, NEAR + .02, v / .6)], [0, 1, 0]]
      const a = (v - .6) / .4 * Math.PI * .5
      return [[0, DECK - .02 + .05 * Math.cos(a), NEAR + .02 + .05 * Math.sin(a)], [0, Math.cos(a), Math.sin(a)]]
    }
    const k = .95 + .07 * hash(i, 9)
    adapt((u, v) => { const [q] = prof(v); return screen([u, q[1], q[2]]) }, (u, v) => {
      const [q, n] = prof(v), P: V = [u, q[1], q[2]]
      lit(P, n, lookup(p, (u + WALL) / (2 * WALL), .99), sc(C.white, k * (.97 + .05 * fbm(u * 9, q[2] * 30, 77))), zero); return true
    }, x0, x1, 0, .74, { max: 22, min: 1.6 })
  }
}
tick('apron')
// Collars where the ladder meets the deck
for (const x of [-.12]) {
  const [px, py] = project([x, DECK + .004, 2.02])
  for (const [k, c] of [[31, '#b98fb4'], [27, '#efe6f3'], [19, '#a892bd']] as [number, string][]) strokes.push({ d: `M${px - k} ${py}a${k} ${k * .62} 0 1 0 ${2 * k} 0a${k} ${k * .62} 0 1 0 ${-2 * k} 0Z`, color: c, width: 0, keep: true })
}
ladder([.002, .5])
tick('ladder')

// Wet footprints. They come out of the pool, and stop.
{
  const print = (x: number, z: number, turn: number, left: number, wetness: number) => {
    const at = (a: number, b: number): [number, number] => { // a across, b heel to toe, toward the viewer
      const c = Math.cos(turn), s = Math.sin(turn), q = a * left * 1.35
      b *= 1.2
      return project([x + q * c + b * s, DECK + (z - b * c + q * s > NEAR - .3 ? .031 : .002), z - b * c + q * s])
    }
    const oval = (cx: number, cy: number, rx: number, ry: number, n = 18) => 'M' + Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI, p = at(cx + rx * Math.cos(t) * (1 + vary(.05)), cy + ry * Math.sin(t)); return fx(p[0]) + ' ' + fx(p[1]) }).join('L') + 'Z'
    const sole: [number, number][] = [[-.005, -.122], [.026, -.112], [.034, -.085], [.03, -.05], [.036, 0], [.043, .04], [.04, .07], [.015, .088], [-.02, .09], [-.044, .075], [-.046, .045], [-.03, .01], [-.012, -.03], [-.022, -.07], [-.032, -.095], [-.024, -.114]]
    const pts = sole.map(([a, b]) => at(a, b)), n = pts.length
    const mid = (a: [number, number], b: [number, number]) => fx((a[0] + b[0]) / 2) + ' ' + fx((a[1] + b[1]) / 2)
    const d = 'M' + mid(pts[n - 1], pts[0]) + pts.map((p, i) => 'Q' + fx(p[0]) + ' ' + fx(p[1]) + ' ' + mid(p, pts[(i + 1) % n])).join('') + 'Z'
      + [[-.031, .112, .0145, .017], [-.008, .117, .0098, .012], [.01, .112, .0088, .0105], [.025, .102, .008, .0095], [.038, .088, .007, .0085]].map(([a, b, c, e]) => oval(a, b, c, e)).join('')
    const [cx, cy] = at(0, 0)
    strokes.push({ d: `M${fx(cx)} ${fx(cy)}l.5 0`, color: '#a86f9f', width: 1400, keep: true, brush: { tip: 'mist', load: .40 * wetness, dry: 0, variation: 0, clip: d } })
    const [gx, gy] = at(.012, .055)
    strokes.push({ d: `M${fx(gx)} ${fx(gy)}l.5 0`, color: '#fff4fb', width: 70, keep: true, brush: { tip: 'mist', load: .3 * wetness, dry: .2, variation: 0, clip: d } })
  }
  print(.70, 2.33, .08, 1, 1); print(.93, 2.03, -.05, -1, .95); print(.74, 1.80, .04, 1, .85)
  for (let i = 0; i < 34; i++) { // drips
    const t = rnd(), z = mixn(2.36, 1.66, t), x = .83 + vary(.24), r = (.003 + .006 * rnd() ** 2) / z * F, [px, py] = project([x, DECK + (z > NEAR - .3 ? .031 : .002), z]), k = r * EYE[1] / z * .95
    const d = `M${fx(px - r)} ${fx(py)}a${fx(r)} ${fx(k)} 0 1 0 ${fx(2 * r)} 0a${fx(r)} ${fx(k)} 0 1 0 ${fx(-2 * r)} 0Z`
    strokes.push({ d: `M${fx(px)} ${fx(py)}l.5 0`, color: '#a86f9f', width: 300, keep: true, brush: { tip: 'mist', load: .42, dry: 0, variation: 0, clip: d } })
    if (r > 2.4) fill([[px - r * .5, py - k * .45], [px - r * .1, py - k * .6], [px - r * .1, py - k * .25], [px - r * .5, py - k * .1]], '#fffaff')
  }
}
// Air: the far room, the fan window and the sun coming down through the glass
{
  const light = (x: number, y: number, width: number, color: string, load: number, dry = .1, d = 'l.5 0') => strokes.push({ d: `M${fx(x)} ${fx(y)}${d}`, color, width, keep: true, brush: { tip: 'glow', load, dry, variation: 0 } })
  const [ax, ay] = project([0, 5.7, END])
  light(ax, ay, 620, '#ffcf9e', .26); light(ax, ay, 240, '#fff0c8', .34, .2)
  const [bx, by] = project([0, 10.4, END])
  light(bx, by, 900, '#ffc0d2', .15)
  for (const [x, z, w, k] of [[-1.7, 9, 150, .05], [.1, 10.6, 190, .06], [1.4, 8.4, 130, .05], [-.6, 13, 120, .05]]) {
    const a: V = [x, 12.4, z], b = add(a, sc(toSun, -12.4 / toSun[1])), p = project(a), q = project(b)
    light(p[0], p[1], w, '#ffe9d2', k, 0, `L${fx(q[0])} ${fx(q[1])}`)
  }
  strokes.push({ d: 'M930 1360L1580 1470 1600 1640 960 1640Z', color: '#ffffff', width: 34, keep: true, brush: { tip: 'glitter', load: .05, dry: .1, variation: .35 } })
}
tick('light')

if (typeof process !== 'undefined' && process.env?.MALL_COUNT) console.error(count)
export const study = { title: 'Mall pool', width: W, height: H, paper: '#fbeef0', strokes }
