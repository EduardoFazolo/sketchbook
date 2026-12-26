// SAGGAR: interface marks for a fleet built out of fired clay.
//
// Grid 120, so one pixel at 24 px is 5 units. Wall 15, rib 10, wire cut 5. Most marks sit in 8 to 112, none passes 4 to 117.
// Two glazes, both copper: green where the kiln let air in, red where it was starved.
// Every mark has exactly one red piece. It is the part that moves, burns or answers to a hand.
import { bar, bend, box, Clay, coil, join, lip, lipRing, oval, poly, ring, slab } from './clay.ts';

export const size = 120;
export const GREEN = '#5d9c86', RED = '#f4532c';

type Mark = { green: Clay; red: Clay };
// The red piece always sits one wire cut away from the green.
const mark = (green: Clay, red: Clay, gap = 5): Mark => ({ green: green.cut(red.grow(gap)), red });
const P = (d: string) => new Clay(d);
const drop = (m: Mark, y: number): Mark => ({ green: m.green.move(0, y), red: m.red.move(0, y) });
const all = [0, 90, 180, 270];

const heart = P('M60 108C30 88 8 68 8 42C8 24 21 13 35 13C46 13 55 19 60 28C65 19 74 13 85 13C99 13 112 24 112 42C112 68 90 88 60 108Z');
const guard = P('M46 8H108V56C108 84 87 103 60 113C33 103 12 84 12 56V42C12 23 27 8 46 8Z');
const link = slab(25, 37, 70, 46, 23).cut(slab(40, 52, 40, 16, 8));

export const marks: Record<string, Mark> = {
  // Power
  power: mark(P('M72 16H107V63A47 47 0 1 1 32.4 25L41.2 37.1A32 32 0 1 0 92 63V31H72Z'), bar(60, 8, 60, 64)),
  cell: mark(slab(24, 24, 72, 88, 30).add(slab(42, 8, 36, 11, 11)), poly([72, 32], [40, 72], [56, 72], [48, 104], [81, 63], [64, 63])),
  core: (() => {
    const eye = P('M60 2C82 24 82 96 60 118C38 96 38 24 60 2Z'), a = eye.cut(P('M60 17C73 36 73 84 60 103C47 84 47 36 60 17Z')).spin(45);
    const b = oval(60, 60, 28, 55).cut(oval(60, 60, 18, 45)).spin(-45);
    const ns = poly([60, 60], [0, 0], [120, 0]).add(poly([60, 60], [0, 120], [120, 120])), we = ns.spin(90);
    return mark(a.cut(b.grow(5).and(ns)).add(b.cut(a.grow(5).and(we))), oval(60, 60, 13));
  })(),
  thrust: mark(slab(37, 6, 46, 15).add(P('M48 26H72C72 40 98 42 102 68H18C22 42 48 40 48 26Z')), P('M28 73H92C95 86 91 97 83 104C82 98 79 93 74 90C74 101 68 106 60 112C52 106 46 101 46 90C41 93 38 98 37 104C29 97 25 86 28 73Z')),

  // Sense
  scan: mark(lipRing(60, 60, 50, 15).add(lip(60, 60, 25)), poly([60, 60], [76, 10], [110, 10], [110, 44])),
  target: mark(lipRing(60, 60, 39, 15).add(...all.map((a) => box(52.5, 6, 15, 20).spin(a))), lip(60, 60, 13)),
  signal: mark(bend(12, 108, 60, 15, 0, 90).add(bend(12, 108, 95, 15, 0, 90)), slab(12, 83, 25, 25, 12.5)),
  uplink: mark(P('M23 11L91 79A48 48 0 0 1 23 11Z').add(slab(22, 97, 66, 15)), coil('M62 50L84 28', 10).add(lip(93, 27, 16))),
  vision: mark(slab(6, 21, 108, 78, 66).cut(slab(21, 36, 78, 48, 42)), oval(60, 60, 15)),

  // Travel
  map: mark(join(poly([8, 34], [38, 46], [38, 112], [8, 100]), poly([43, 46], [77, 34], [77, 100], [43, 112]), poly([82, 34], [112, 46], [112, 112], [82, 100])),
    lip(60, 32, 25, 135).cut(oval(60, 32, 9))),
  navigate: mark(lipRing(60, 60, 50, 15).add(poly([34, 86], [47.5, 49], [71, 72.5])).cut(coil('M20 20L100 100', 5)), poly([86, 34], [51.3, 47.7], [72.3, 68.7])),
  orbit: (() => {
    const o = oval(60, 60, 58, 20).cut(oval(60, 60, 48, 10)).spin(-35), front = box(-20, 60, 160, 80).spin(-35), globe = oval(60, 60, 32);
    return drop(mark(globe.cut(o.and(front).grow(5)).add(o.and(front), o.cut(front).cut(globe.grow(5), box(72, 0, 48, 60))), lip(97, 27, 14)), 5);
  })(),
  ship: mark(join(P('M60 6C76 24 81 48 81 80V96H39V80C39 48 44 24 60 6Z'), poly([34, 50], [34, 96], [8, 108], [8, 84]), poly([86, 50], [112, 84], [112, 108], [86, 96]), slab(44, 101, 32, 11, 11)),
    P('M60 33C69 43 70 56 70 71H50C50 56 51 43 60 33Z')),
  airlock: mark(slab(12, 8, 96, 104, 38).cut(slab(27, 23, 66, 74, 23)).add(slab(32, 28, 56, 64, 18).cut(coil('M20 100L100 20', 5))), oval(60, 60, 15)),

  // Guard
  shield: mark(guard.cut(guard.shrink(15)), guard.shrink(20)),
  lock: mark(slab(14, 52, 92, 60, 30).cut(oval(60, 76, 9), poly([56, 78], [64, 78], [67, 98], [53, 98])), coil('M36 47V38A24 24 0 0 1 84 38V47', 15)),
  warning: mark(slab(8, 97, 104, 15), P('M60 4L105 81C109 88 106 92 99 92H9Z').cut(box(52.5, 34, 15, 27), box(52.5, 68, 15, 13))),
  alarm: mark(join(slab(12, 91, 96, 21), box(55, 8, 10, 23), box(55, -4, 10, 23).spin(-46, 60, 68), box(55, -4, 10, 23).spin(46, 60, 68)), P('M33 86V68A27 27 0 0 1 87 68V86Z')),
  override: mark(join(slab(10, 93, 100, 19), P('M30 88A30 30 0 0 1 90 88Z'), bend(60, 88, 53, 10, -80, -16)), bar(61, 81, 80, 40, 15).add(lip(88, 28, 19))),

  // Body
  crew: mark(lip(60, 41, 34).add(slab(12, 80, 96, 32, 32, 10)), slab(44, 29, 42, 26, 13)),
  vitals: mark(heart, coil('M4 58H36L48 36L68 84L79 58H116', 10)),
  biometrics: (() => {
    const arch = (r: number, w: number, a: number, b: number) => coil(`M${60 - r + w / 2} ${a}V54A${r - w / 2} ${r - w / 2} 0 0 1 ${60 + r - w / 2} 54V${b}`, w);
    return mark(join(arch(47, 10, 94, 80), arch(32, 10, 108, 100)).cut(box(0, 68, 24, 5), box(80, 76, 14, 5)), arch(17, 10, 84, 112));
  })(),

  // Climate
  air: mark(join(coil('M12 40H47A12.5 12.5 0 1 0 34.5 27.5', 15), coil('M12 80H74A12.5 12.5 0 1 1 61.5 92.5', 15)), coil('M12 60H92A17 17 0 1 0 75 43', 15)),
  heat: mark(P('M24 55V30A22 22 0 0 1 68 30V55A33 33 0 1 1 24 55Z').cut(P('M34 60V30A12 12 0 0 1 58 30V60A23 23 0 1 1 34 60Z')).add(box(80, 18, 28, 10), box(80, 38, 18, 10), box(80, 58, 28, 10)),
    oval(46, 79.6, 18).add(box(39, 36, 14, 36))),

  // Talk
  comms: mark(slab(8, 10, 94, 68, 30).add(poly([8, 70], [34, 70], [8, 102])).cut(box(28, 28, 54, 5), box(28, 43, 34, 5)), slab(58, 56, 54, 40, 20, 0).add(poly([92, 90], [112, 90], [112, 112]))),
  link: (() => {
    const a = link.move(-17.5, 0), b = link.move(17.5, 0), top = box(0, 0, 120, 60);
    return { green: a.cut(b.grow(5).and(top)).spin(-45), red: b.cut(a.grow(5).cut(top)).spin(-45) };
  })(),

  // Work
  processor: mark(join(slab(25, 25, 70, 70, 20).cut(slab(40, 40, 40, 40, 10)), ...all.flatMap((a) => [40, 60, 80].map((x) => box(x - 5, 8, 10, 20).spin(a)))), slab(45, 45, 30, 30, 15)),
  drone: mark(join(...[[27, 27], [93, 27], [27, 93], [93, 93]].map(([x, y]) => ring(x, y, 19, 10)), coil('M35 35L85 85', 10), coil('M85 35L35 85', 10)), oval(60, 60, 15)),
  cargo: mark(join(slab(8, 62, 50, 50, 15).cut(box(28, 62, 10, 14)), slab(63, 62, 50, 50, 15).cut(box(83, 62, 10, 14))), slab(35, 7, 50, 50, 15).cut(box(55, 7, 10, 14))),
  repair: mark(oval(60, 24, 26).cut(box(47, -10, 26, 38)).add(box(50, 40, 20, 50), oval(60, 102, 18)).cut(oval(60, 102, 7)).spin(45), slab(52, -2, 16, 25, 8).spin(45)),
};

export const icons = Object.fromEntries(Object.entries(marks).map(([name, m]) => [name, [
  { d: m.green.d(12), color: GREEN, width: 0 }, { d: m.red.d(12), color: RED, width: 0 },
]]));
