// The Long Way to Morning. An empty tiled arcade stands in still water at night.
// Every arch closes into a ring with its own reflection. The last door is daytime.
type P = [number, number]
type V = [number, number, number]
const W = 1600, H = 2000, HY = 1150, VX = 800, F = 1500, EYE = 1.5
const strokes: any[] = []
let z = 41177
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
const ramp = (s: [number, string][], t: number) => {
  for (let i = 1; i < s.length; i++) if (t <= s[i][0]) return mix(s[i - 1][1], s[i][1], (t - s[i - 1][0]) / (s[i][0] - s[i - 1][0]))
  return s[s.length - 1][1]
}
const f1 = (n: number) => n.toFixed(1)
const line = (a: P[]) => 'M' + a.map((p) => f1(p[0]) + ' ' + f1(p[1])).join('L')
const shape = (a: P[]) => line(a) + 'Z'
const fill = (c: string, a: P[]) => strokes.push({ color: c, width: 0, d: shape(a), keep: true })
const brush = (c: string, w: number, tip: string, d: string, o: any = {}, pass = 2) =>
  strokes.push({ color: c, width: +w.toFixed(1), d, keep: true, pass, brush: { tip, load: 0.5, dry: 0.2, mix: 0, variation: 0, ...o } })
const dot = (x: number, y: number) => `M${f1(x)} ${f1(y)}l.6 0`

// ---------------------------------------------------------------- sky, and the same sky upside down
const night: [number, string][] = [[0, '#141238'], [0.3, '#231d5c'], [0.55, '#453285'], [0.75, '#7d4ea6'], [0.9, '#c878b4'], [1, '#f7a9bf']]
function puff(x: number, y: number, q: number, tint: string, lit: number, flip: boolean, high: number) {
  const n = 30, ring: P[] = Array.from({ length: n }, (_, i) => [x + q * Math.cos((i * 2 * Math.PI) / n), y + q * 0.92 * Math.sin((i * 2 * Math.PI) / n)])
  const clip = shape(ring), up = flip ? 1 : -1, dim = (c: string) => mix(c, '#33277a', flip ? 0.42 : 0)
  const belly = mix(mix(tint, '#7a53b4', 0.5), '#f0a5c8', 0.45 * (1 - high))
  fill(dim(belly), ring)
  brush(dim(mix(tint, '#ffd6e6', 0.25)), q * 2.5, 'mist', dot(x + lit * q * 0.4, y + up * q * 0.5), { load: 0.85, dry: 0.05, clip }, 1)
  brush(dim('#fff1ee'), q * 1.6, 'mist', dot(x + lit * q * 0.5, y + up * q * 0.62), { load: 0.62, dry: 0.05, clip }, 1)
  brush(dim(mix(belly, '#f5a9cb', 0.4)), q * 1.5, 'mist', dot(x - lit * q * 0.2, y - up * q * 1.0), { load: 0.7, dry: 0.05, clip }, 1)
}
function sky(flip: boolean) {
  const Y = (y: number) => (flip ? 2 * HY - y : y), dim = flip ? 0.72 : 1
  for (let i = 0; i < 92; i++) {
    const y = (i * HY) / 92, c = mix('#1a1750', ramp(night, i / 91), flip ? 0.86 : 1)
    fill(c, [[0, Y(y)], [W, Y(y)], [W, Y(HY)], [0, Y(HY)]])
  }
  // Slow bands of colored vapor, falling from upper right to lower left.
  for (const [x0, y0, x1, y1, w, c, a] of [
    [-100, 640, 1700, 120, 420, '#7a4fc0', 0.34], [-100, 560, 1700, 40, 210, '#e58cc8', 0.24], [200, 420, 1700, 40, 120, '#8fd6ec', 0.2],
    [-100, 760, 900, 480, 190, '#6b8fe0', 0.24], [900, 820, 1700, 610, 240, '#b06fd0', 0.26],
  ] as any[]) {
    let d = `M${x0} ${Y(y0)}`
    for (let k = 1; k <= 6; k++) d += `L${f1(lerp(x0, x1, k / 6))} ${f1(Y(lerp(y0, y1, k / 6) + 46 * Math.sin(k * 2.1 + w)))}`
    brush(c, w, 'mist', d, { load: a * dim, dry: 0.05 }, 1)
  }
  const milky = (o: number) => [0, 1, 2, 3, 4, 5].map((k) => `${k ? 'L' : 'M'}${-60 + k * 345} ${f1(Y(610 - k * 103 + o + 34 * Math.sin(k * 1.9)))}`).join('')
  brush('#ffffff', 330, 'glitter', milky(0), { load: 0.42 * dim, dry: 0.75, variation: 0.7 })
  brush('#ffeef8', 130, 'glitter', milky(-10), { load: 0.6 * dim, dry: 0.85, variation: 0.5 })
  brush('#e6e4ff', 42, 'glitter', shape([[0, Y(0)], [W, Y(0)], [W, Y(860)], [0, Y(860)]]), { load: 0.3 * dim, dry: 0.95, variation: 0.6 })
  // Cumulus at the edge of the world, pink from the light behind it.
  let s = 7
  const r = () => (s = (s * 48271) % 2147483647) / 2147483647
  for (const [cx, base, w, h, tint] of [[120, 1130, 300, 440, '#f7b6d6'], [1490, 1130, 320, 330, '#d9b4f2'], [470, 1146, 190, 150, '#ffc6cf'], [1180, 1146, 200, 170, '#f5b9e0']] as any[]) {
    const lit = cx < 800 ? 1 : -1, puffs: V[] = []
    for (let row = 0; row < 7; row++) for (let i = 0; i < 15 - row; i++) {
      const t = ((i + 0.5) / (15 - row)) * 2 - 1 + (r() - 0.5) * 0.16, up = (6 - row) / 6.6
      if (Math.abs(t) > 1.04 - up * 0.45) continue
      puffs.push([cx + t * w * 0.92, base - up * h * (1 - t * t * 0.55) * (0.8 + r() * 0.3), w * (0.09 + r() ** 2 * 0.2) * (1.12 - 0.03 * row)])
    }
    for (const [x, y, q] of puffs) puff(x, Y(y), q, tint, lit, flip, clamp((base - y) / h))
  }
  brush('#ffc2d2', 170, 'mist', `M-100 ${Y(HY)}H1700`, { load: 0.55 * dim, dry: 0.2 }, 1)
}
sky(false); sky(true)

// ---------------------------------------------------------------- one camera for everything built
const px = ([x, y, d]: V, flip = false): P => [VX + (F * x) / d, HY + (F * (EYE - (flip ? -y : y))) / d]
const haze = (d: number) => ease(12, 78, d)
const air = '#e9a2c6'

// Sugar dunes. Smooth, too round, and a little too clean.
function dune(d: number, cx: number, half: number, top: number, color: string) {
  for (const flip of [true, false]) {
    const edge: P[] = [], n = 40
    for (let i = 0; i <= n; i++) { const t = (i / n) * 2 - 1; edge.push(px([cx + t * half, top * Math.cos((t * Math.PI) / 2) ** 1.35 , d], flip)) }
    const clip = shape(edge), c = mix(color, air, haze(d) * 0.55), dim = (h: string) => mix(h, '#2b2468', flip ? 0.34 : 0)
    const s = F / d, [mx, my] = px([cx, top, d], flip), [, by] = px([cx, 0, d], flip), side = cx < 0 ? 1 : -1, dir = flip ? 1 : -1
    fill(dim(mix(c, '#5a3f9e', 0.62)), edge)
    // Lit from the doorway side, shaded away from it.
    brush(dim(c), half * s * 1.5, 'mist', dot(mx + side * half * s * 0.42, by + dir * top * s * 0.35), { load: 0.95, dry: 0.05, clip })
    brush(dim(mix(c, '#fff6f2', 0.6)), half * s * 0.8, 'mist', dot(mx + side * half * s * 0.5, by + dir * top * s * 0.5), { load: 0.7, dry: 0.1, clip })
    brush(dim('#7a5bd0'), half * s * 0.9, 'mist', dot(mx - side * half * s * 0.75, by), { load: 0.5, dry: 0.05, clip })
    brush('#ffffff', Math.max(7, s * 0.24), 'glitter', clip, { load: flip ? 0.25 : 0.75, dry: 0.55, variation: 0.6, clip })
    if (!flip) {
      brush(mix(c, '#ffffff', 0.7), Math.max(1.6, s * 0.05), 'glow', line(edge.slice(side > 0 ? 18 : 3, side > 0 ? 38 : 23)), { load: 0.8, dry: 0.5 }, 3)
      brush('#ffd9ec', Math.max(5, s * 0.5), 'glow', `M${f1(edge[0][0])} ${f1(by)}H${f1(edge[n][0])}`, { load: 0.3, dry: 0.2 }, 3)
    }
  }
}

// ---------------------------------------------------------------- the arcade
const INNER = 2.5, OUTER = 3.25, SPRING = 3.1, THICK = 1.15
// A leg, a half circle, a leg. t runs from the left waterline to the right one.
function arc(r: number, t: number): P {
  const leg = SPRING, bend = Math.PI * r, all = 2 * leg + bend, s = t * all
  if (s < leg) return [-r, s]
  if (s > leg + bend) return [r, all - s]
  const a = Math.PI - (s - leg) / r
  return [r * Math.cos(a), SPRING + r * Math.sin(a)]
}
function arch(d: number, color: string, shadow: string) {
  const s = F / d, N = 96, rows = s > 60 ? 46 : s > 34 ? 32 : 0
  for (const flip of [true, false]) {
    const path = (r: number, dd: number): P[] => Array.from({ length: N + 1 }, (_, i) => { const [x, y] = arc(r, i / N); return px([x, y, dd], flip) })
    const front = path(OUTER, d), hole = path(INNER, d), back = path(INNER, d + THICK)
    const inside = shape([...hole, ...back.slice().reverse()]), face = shape([...front, ...hole.slice().reverse()])
    const base = mix(color, air, haze(d) * 0.5), dim = (c: string) => mix(c, '#2a2468', flip ? 0.36 : 0)
    // The soffit looks toward the door and catches its light.
    strokes.push({ color: dim(mix(base, '#fff2e6', 0.42)), width: 0, d: inside, keep: true })
    strokes.push({ color: dim(mix(base, shadow, 0.72)), width: 0, d: face, keep: true })
    const quad = (r0: number, r1: number, t0: number, t1: number, d0: number, d1: number): P[] => {
      const p = (r: number, t: number, dd: number) => { const [x, y] = arc(r, t); return px([x, y, dd], flip) }
      const m = (t0 + t1) / 2
      return [p(r0, t0, d0), p(r0, m, d0), p(r0, t1, d0), p(r1, t1, d1), p(r1, m, d1), p(r1, t0, d1)]
    }
    for (let i = 0; i < rows; i++) {
      const t0 = i / rows, t1 = (i + 0.9) / rows, [, y] = arc(INNER, (i + 0.5) / rows), low = ease(4.5, 0, y)
      for (let k = 0; k < 2; k++) {
        const w = OUTER - INNER, r0 = INNER + 0.05 + (k * w) / 2, r1 = INNER + 0.02 + ((k + 0.92) * w) / 2
        const c = mix(mix(base, shadow, 0.58 - 0.26 * low + 0.12 * k), pick(['#ffffff', color, '#a79bf5', shadow]), rand() ** 2 * 0.4)
        fill(dim(mix(c, '#ffc3d6', low * 0.22)), quad(r0, r1, t0, t1, d, d))
      }
      for (let k = 0; k < 3; k++) {
        const d0 = d + ((k + 0.06) * THICK) / 3, d1 = d + ((k + 0.94) * THICK) / 3
        const c = mix(mix(base, '#fff4e8', 0.36 + 0.16 * k), pick(['#ffffff', '#ffe2ef', color]), rand() * 0.3)
        fill(dim(c), quad(INNER, INNER, t0, t1, d0, d1))
      }
    }
    // Soft falloff over the tiles: dark crown, warm feet.
    const [, crown] = px([0, SPRING + OUTER, d], flip), [, foot] = px([0, 0, d], flip)
    brush(dim('#3b2d86'), s * 4.6, 'mist', `M${f1(VX - s * 3)} ${f1(crown)}H${f1(VX + s * 3)}`, { load: 0.5, dry: 0.05, clip: face })
    brush(dim('#ffc1d8'), s * 2.4, 'mist', `M${f1(VX - s * 4)} ${f1(foot)}H${f1(VX + s * 4)}`, { load: 0.4, dry: 0.05, clip: face })
    brush('#ffffff', Math.max(6, s * 0.17), 'glitter', face, { load: flip ? 0.12 : 0.36, dry: 0.5, variation: 0.6, clip: face })
    // A lit tube runs round the opening.
    const tube = line(hole), k = flip ? 0.5 : 1
    brush(mix(color, '#ffffff', 0.15), s * 1.5, 'glow', tube, { load: 0.3 * k, dry: 0.12 }, 3)
    brush(mix(color, '#ffffff', 0.35), s * 0.42, 'glow', tube, { load: 0.62 * k, dry: 0.2 }, 3)
    brush(mix(color, '#ffffff', 0.86), Math.max(1.4, s * 0.055), 'round', tube, { load: 1, dry: 0 }, 3)
    if (!flip) brush(mix(color, '#ffffff', 0.5), s * 0.7, 'glow', `M${f1(VX - s * 3.5)} ${f1(foot)}H${f1(VX - s * 2.3)}M${f1(VX + s * 2.3)} ${f1(foot)}H${f1(VX + s * 3.5)}`.split(/(?=M)/)[0], { load: 0.35 }, 3)
    if (!flip) brush(mix(color, '#ffffff', 0.5), s * 0.7, 'glow', `M${f1(VX + s * 2.3)} ${f1(foot)}H${f1(VX + s * 3.5)}`, { load: 0.35 }, 3)
  }
}

// ---------------------------------------------------------------- the only daylight
function door(d: number) {
  const s = F / d
  for (const flip of [true, false]) {
    const w = 2.1, h = 5.4
    const q = (x: number, y: number) => px([x, y, d], flip)
    const open: P[] = [q(-w, 0), q(-w, h), q(w, h), q(w, 0)], clip = shape(open)
    if (!flip) { brush('#fff0c9', s * 34, 'glow', dot(VX, q(0, 2.6)[1]), { load: 0.5, dry: 0.1 }); brush('#ffd9e6', s * 15, 'glow', dot(VX, q(0, 2.6)[1]), { load: 0.6, dry: 0.1 }) }
    fill('#fff8ec', [q(-w - 0.45, 0), q(-w - 0.45, h + 0.45), q(w + 0.45, h + 0.45), q(w + 0.45, 0)])
    fill('#7fcdf2', open)
    brush('#4fb2ea', s * 4, 'mist', `M${VX - 60} ${f1(q(0, h)[1])}H${VX + 60}`, { load: 0.8, clip })
    brush('#fff6dc', s * 3.4, 'mist', `M${VX - 60} ${f1(q(0, 0.2)[1])}H${VX + 60}`, { load: 0.95, clip })
    for (const [x, y, r] of [[-1.7, 2.5, 0.5], [-1.1, 2.8, 0.62], [-0.4, 2.65, 0.5], [0.1, 2.4, 0.36], [1.5, 4.2, 0.42], [2.0, 4.35, 0.5]] as V[]) {
      const c = q(x, y), e: P[] = Array.from({ length: 24 }, (_, i) => [c[0] + s * r * Math.cos((i * Math.PI) / 12), c[1] + s * r * 0.8 * Math.sin((i * Math.PI) / 12)])
      const cut = e.map(([u, v]): P => [clamp(u, open[0][0], open[2][0]), v])
      fill('#ffffff', cut)
    }
  }
}

// ---------------------------------------------------------------- a swing set on the near dune. One seat is still moving.
function swings(d: number) {
  const cx = 10.15, foot = 2.62, topY = foot + 3.05, s = F / d, th = 1.02
  // u runs along the bar, v is the way a seat travels.
  const at = (u: number, y: number, v: number): V => [cx + u * Math.cos(th) - v * Math.sin(th), y, d + u * Math.sin(th) + v * Math.cos(th)]
  for (const flip of [true, false]) {
    const q = (u: number, y: number, v = 0) => px(at(u, y, v), flip), dim = (c: string) => mix(c, '#33297a', flip ? 0.45 : 0)
    const bar = (a: P, b: P, w: number, c: string) => {
      const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = ((-(b[1] - a[1]) / n) * w) / 2, uy = (((b[0] - a[0]) / n) * w) / 2
      fill(dim(c), [[a[0] + ux, a[1] + uy], [b[0] + ux, b[1] + uy], [b[0] - ux, b[1] - uy], [a[0] - ux, a[1] - uy]])
    }
    const L = 1.75
    for (const v of [-0.95, 0.95]) bar(q(L, foot, v), q(L, topY), s * 0.085, '#a883dc')
    // One hangs still. The other is caught at the top of its arc, on the side nearest the door.
    for (const [u, lean, c] of [[0.75, 0, '#8fe3e8'], [-0.75, 0.82, '#ffe08f']] as [number, number, string][]) {
      const len = 2.1, v = Math.sin(lean) * len, y = topY - Math.cos(lean) * len
      for (const e of [-0.27, 0.27]) bar(q(u + e, topY), q(u + e, y, v), Math.max(1.4, s * 0.024), '#fbeaff')
      const n = 0.13, cs = Math.cos(lean) * n, sn = Math.sin(lean) * n
      fill(dim(c), [q(u - 0.33, y - sn, v - cs), q(u + 0.33, y - sn, v - cs), q(u + 0.33, y + sn, v + cs), q(u - 0.33, y + sn, v + cs)])
      bar(q(u - 0.33, y - sn, v - cs), q(u + 0.33, y - sn, v - cs), s * 0.05, mix(c, '#7a56c0', 0.35))
      if (!flip) brush(c, s * 1.1, 'glow', dot(...q(u, y, v)), { load: 0.4, dry: 0.2 }, 3)
    }
    for (const v of [-0.95, 0.95]) bar(q(-L, foot - 0.12, v), q(-L, topY), s * 0.095, '#ffd0e6')
    bar(q(-L - 0.12, topY), q(L + 0.12, topY), s * 0.1, '#fff0f6')
    if (!flip) brush('#ffd9f0', s * 0.5, 'glow', line([q(-L, topY), q(L, topY)]), { load: 0.45, dry: 0.3 }, 3)
  }
}

// ---------------------------------------------------------------- build back to front
const arches: [number, string, string][] = [[9.6, '#ff9fcb', '#8a4bb4'], [13.6, '#ffb08f', '#c2558f'], [18.8, '#ffdf86', '#dc7a86'], [25.5, '#93f0c8', '#3a8fb0'], [34.5, '#8fd2ff', '#4a68c8'], [46, '#c2a8ff', '#6a4cc4'], [60, '#ffb3e0', '#a052b4']]
const things: [number, () => void][] = [
  [80, () => door(80)],
  ...arches.map(([d, c, k]): [number, () => void] => [d, () => arch(d, c, k)]),
  ...([[74, -24, 14, 9.5, '#f9b3d9'], [70, 27, 17, 11.5, '#c9b2ff'], [50, -21, 11, 6.4, '#b9e6f2'], [44, 19, 9, 5.2, '#ffc4c4'], [30, -14.6, 7.6, 4.6, '#ffc0e2'], [24, 11.2, 6.4, 3.0, '#b9f0dc']] as any[])
    .map(([d, x, h, t, c]): [number, () => void] => [d, () => dune(d, x, h, t, c)]),
]
things.push([23.9, () => swings(23.9)])
things.sort((a, b) => b[0] - a[0])
brush('#ffd0dd', 60, 'mist', `M-100 ${HY + 8}H1700`, { load: 0.42, dry: 0.2 })
for (const [, draw] of things) draw()

// ---------------------------------------------------------------- the water's own surface
brush('#1b1650', 620, 'mist', `M-200 ${H + 40}H1800`, { load: 0.72, dry: 0.05 })
const water = shape([[0, HY + 24], [W, HY + 24], [W, H], [0, H]])
brush('#c9a9ee', 46, 'ripple', water, { load: 0.3, dry: 0.75, variation: 0.8 }, 3)
brush('#2a2270', 60, 'ripple', water, { load: 0.24, dry: 0.7, variation: 0.4 }, 3)
// Daylight spills down the middle and breaks up as it comes.
brush('#fff0d0', 190, 'glow', `M${VX} ${HY + 40}V${H - 60}`, { load: 0.34, dry: 0.1 })
brush('#fff3dc', 26, 'ripple', shape([[VX - 60, HY + 34], [VX + 60, HY + 34], [VX + 330, H], [VX - 330, H]]), { load: 0.62, dry: 0.5, variation: 0.4 }, 3)
brush('#ffffff', 30, 'glitter', shape([[VX - 70, HY + 40], [VX + 70, HY + 40], [VX + 420, H], [VX - 420, H]]), { load: 0.42, dry: 0.4, variation: 0.6 }, 3)

// ---------------------------------------------------------------- stepping tiles, hovering a hand above the water
for (let i = 30; i >= 0; i--) {
  const d = 6.3 + i * 1.62 + i * i * 0.028
  if (d > 76) continue
  const half = 0.5, len = 0.46, y = 0.17, t = 0.12, s = F / d
  const c = i % 2 ? '#ffb7d9' : '#fff3f6', p = (x: number, yy: number, dd: number, f = false) => px([x, yy, dd], f)
  const top: P[] = [p(-half, y, d - len), p(half, y, d - len), p(half, y, d + len), p(-half, y, d + len)], clip = shape(top)
  const low = (yy: number) => 2 * p(0, 0, d - len)[1] - yy
  // Its reflection, then the slab itself.
  fill(mix(c, '#4a3a98', 0.55), [[top[0][0], low(p(0, y, d - len)[1])], [top[1][0], low(p(0, y, d - len)[1])], [top[1][0], low(p(0, y - t, d - len)[1])], [top[0][0], low(p(0, y - t, d - len)[1])]])
  brush('#ffb3e6', s * 0.8, 'glow', `M${f1(top[0][0])} ${f1(p(0, 0, d - len)[1])}H${f1(top[1][0])}`, { load: 0.5, dry: 0.15 }, 3)
  fill(mix(c, '#7657b8', 0.45), [p(-half, y, d - len), p(half, y, d - len), p(half, y - t, d - len), p(-half, y - t, d - len)])
  fill(mix(c, '#8f74cf', 0.18), top)
  brush('#fffaf0', s * 0.95, 'mist', `M${f1(VX - s)} ${f1(top[2][1])}H${f1(VX + s)}`, { load: 0.7, dry: 0.05, clip })
  if (s > 60) brush('#ffffff', s * 0.09, 'glitter', clip, { load: 0.5, dry: 0.5, variation: 0.5, clip }, 3)
  brush('#ffffff', Math.max(1.2, s * 0.014), 'round', line([top[0], top[1]]), { load: 1, dry: 0 }, 3)
}

// ---------------------------------------------------------------- someone was here: a pool ring, still drifting
{
  const c0: V = [-1.0, 0.05, 3.5], R = 0.34, r = 0.135
  const quads: { d: number; q: P[]; c: string }[] = []
  const at = (a: number, b: number): V => [c0[0] + (R + r * Math.cos(b)) * Math.cos(a), c0[1] + r * Math.sin(b), c0[2] + (R + r * Math.cos(b)) * Math.sin(a)]
  const [cx, cy] = px([c0[0], 0, c0[2]])
  for (const [k, a] of [[1.55, 0.3], [2.0, 0.2], [2.6, 0.12]] as P[]) {
    const e: P[] = Array.from({ length: 61 }, (_, i) => px([c0[0] + 0.48 * k * Math.cos((i * Math.PI) / 30), 0, c0[2] + 0.48 * k * Math.sin((i * Math.PI) / 30)]))
    brush('#ffd7f0', 9, 'glow', line(e), { load: a * 1.7, dry: 0.4 }, 3); brush('#fff', 1.6, 'round', line(e), { load: a * 1.6, dry: 0.1 }, 3)
    strokes[strokes.length - 1].color = '#ffffff'
  }
  brush('#1d1753', 300, 'mist', `M${f1(cx - 70)} ${f1(cy + 34)}H${f1(cx + 70)}`, { load: 0.5, dry: 0.3 })
  const NA = 132, NB = 64
  for (const flip of [true, false]) {
    quads.length = 0
    for (let i = 0; i < NA; i++) for (let k = 0; k < NB; k++) {
      const a = (i * 2 * Math.PI) / NA, b = (k * 2 * Math.PI) / NB, a1 = a + (3.4 * Math.PI) / NA, b1 = b + (3.4 * Math.PI) / NB
      const n: V = [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)], p = at(a, b)
      if (!flip && p[1] < -0.05) continue
      const view: V = [-p[0], EYE - p[1], -p[2]]
      if (n[0] * view[0] + (flip ? -n[1] : n[1]) * view[1] * (flip ? -1 : 1) + n[2] * view[2] < -0.05) continue
      // Light arrives from the door, ahead and above, with violet fill from the sky.
      const light = clamp(0.32 + 0.4 * n[1] + 0.42 * n[2] + 0.2 * n[0])
      const base = Math.floor((i / NA) * 12) % 2 ? '#ff8fc4' : '#fff4f4'
      let c = ramp([[0, mix(base, '#4a2f94', 0.72)], [0.5, mix(base, '#b27ad0', 0.25)], [1, mix(base, '#ffffff', 0.5)]], light)
      if (flip) c = mix(c, '#2a2168', 0.62)
      quads.push({ d: p[2], c, q: [at(a, b), at(a1, b), at(a1, b1), at(a, b1)].map((v) => px(v, flip)) })
    }
    quads.sort((m, n) => n.d - m.d)
    for (const q of quads) fill(q.c, q.q)
  }
  const shine: P[] = Array.from({ length: 12 }, (_, i) => px(at(1.0 + i * 0.11, 1.25)))
  brush('#ffffff', 8, 'glow', line(shine), { load: 0.9, dry: 0.4 }, 3)
}

// A last breath of dust in the air, thickest near the light.
brush('#fff3fb', 420, 'glitter', `M${VX - 520} 1010Q${VX} 900 ${VX + 520} 1010`, { load: 0.12, dry: 0.5, variation: 0.6 }, 3)

export const study = { title: 'The long way to morning', width: W, height: H, paper: '#1a1750', strokes }
