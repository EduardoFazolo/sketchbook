// Penny: thirty icons for shops, payments and everyday product apps.
//
// One copper penny is in every icon, always the same size, always doing a job: a wheel, a clapper, a clasp, a seal.
// The rules, in units of a 24 grid with 2 units of margin:
//   penny   radius 3, centre on a whole unit
//   gap     1, around the penny and between parts. Openings such as doors, windows and handles are wider.
//   corner  square, or an arc of a circle. Where the penny sits in a corner, the corner turns around it.
//   color   one green body, one copper penny. Nothing else.
// Each icon is two filled paths, so recoloring means changing two fills. The gaps keep it readable in a single color.
export const size = 24;
export const GREEN = '#0c8560', COPPER = '#ee6512';

const P = 3, H = 4; // penny, and the hole it sits in
const n = (v: number) => +v.toFixed(3);
// Bodies run clockwise and holes run counterclockwise, so a hole cuts under the nonzero rule.
const disc = (x: number, y: number, r = P) => `M${n(x - r)} ${y}A${r} ${r} 0 0 1 ${n(x + r)} ${y}A${r} ${r} 0 0 1 ${n(x - r)} ${y}Z`;
const hole = (x: number, y: number, r = H) => `M${n(x - r)} ${y}A${r} ${r} 0 0 0 ${n(x + r)} ${y}A${r} ${r} 0 0 0 ${n(x - r)} ${y}Z`;
const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}H${n(x + w)}V${n(y + h)}H${x}Z`;
const slot = (x: number, y: number, w: number, h = 1) => `M${x} ${y}V${n(y + h)}H${n(x + w)}V${y}Z`;
const half = (d: number, r = H) => n(Math.sqrt(r * r - d * d)); // half a chord, d away from the centre
const turn = (r: number, deg: number, x = 12, y = 12) => `${n(x + r * Math.cos((deg * Math.PI) / 180))} ${n(y + r * Math.sin((deg * Math.PI) / 180))}`;

const icon = (x: number, y: number, ...body: string[]) => [
  { d: body.join(''), color: GREEN, width: 0 },
  { d: disc(x, y), color: COPPER, width: 0 },
];

const gear = (teeth: number, tip: number, root: number, wide: number) => {
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const a = (360 / teeth) * i - 90, b = (Math.asin(wide / 2 / root) * 180) / Math.PI, c = (Math.asin(wide / 2 / tip) * 180) / Math.PI;
    d += `${i ? `A${root} ${root} 0 0 1 ` : 'M'}${turn(root, a - b)}L${turn(tip, a - c)}L${turn(tip, a + c)}L${turn(root, a + b)}`;
  }
  return d + `A${root} ${root} 0 0 1 ${turn(root, -90 - (Math.asin(wide / 2 / root) * 180) / Math.PI)}Z`;
};
const star = (x: number, y: number, tip: number, root: number) =>
  'M' + Array.from({ length: 10 }, (_, i) => turn(i % 2 ? root : tip, i * 36 - 90, x, y)).join('L') + 'Z';
const wave = (x: number, y: number, r: number, deg: number) =>
  `M${turn(r, -deg, x, y)}L${turn(r + P, -deg, x, y)}A${r + P} ${r + P} 0 0 1 ${turn(r + P, deg, x, y)}L${turn(r, deg, x, y)}A${r} ${r} 0 0 0 ${turn(r, -deg, x, y)}Z`;
const slider = (x: number, y: number) => {
  const e = half(2), a = y - 2, b = y + 2;
  return `M2 ${a}H${n(x - e)}A4 4 0 0 0 ${n(x - e)} ${b}H2Z` + `M${n(x + e)} ${a}H22V${b}H${n(x + e)}A4 4 0 0 0 ${n(x + e)} ${a}Z`;
};

// The envelope: a flap and a pocket, parted by a cut that runs from each top corner to the seal.
const envelope = () => {
  const k = Math.hypot(10, 8), ux = 10 / k, uy = 8 / k, e = half(0.5), at = (s: number, side: number) => `${n(12 + side * (-ux * e + (s * uy) / 2))} ${n(12 - uy * e - (s * ux) / 2)}`;
  const top = k / 16, left = 4 + k / 20;
  return `M${n(2 + top)} 4H${n(22 - top)}L${at(1, -1)}A4 4 0 0 0 ${at(1, 1)}Z` + `M2 ${n(left)}L${at(-1, 1)}A4 4 0 1 0 ${at(-1, -1)}L22 ${n(left)}V20H2Z`;
};

// A portrait in a round frame: background (radius 10) with the head cut out, parted from the shoulders by one gap.
const portrait = () => {
  const y = 12 + 115 / 16, x = half(115 / 16, 10), v = 10 + 67 / 20, u = half(67 / 20);
  return `M${n(12 - x)} ${n(y)}A10 10 0 1 1 ${n(12 + x)} ${n(y)}A7 7 0 0 0 ${n(12 + u)} ${n(v)}A4 4 0 1 0 ${n(12 - u)} ${n(v)}A7 7 0 0 0 ${n(12 - x)} ${n(y)}Z` + 'M6 20A6 6 0 0 1 18 20A10 10 0 0 1 6 20Z';
};

export const icons = {
  // Shop
  home: icon(12, 16, `M12 2L22 10.5V22H16V16A4 4 0 0 0 8 16V22H2V10.5Z`),
  search: icon(10, 10, disc(10, 10, 8), 'M16 13L22 19L19 22L13 16Z', hole(10, 10)),
  store: icon(12, 8, 'M2 2H22V8A3 3 0 0 1 16 8V4H8V8A3 3 0 0 1 2 8Z', 'M3 13H21V22H19V16H14V22H3Z', slot(6, 16, 5, 3)),
  tag: icon(8, 8, 'M2 8A6 6 0 0 1 8 2H12L22 12L12 22L2 12Z', hole(8, 8)),
  heart: icon(16, 9, `M12 ${n(9 - half(4, 6))}A6 6 0 0 1 ${turn(6, 45, 16, 9)}L12 ${n(9 + 6 * Math.SQRT2 + 4)}L${turn(6, 135, 8, 9)}A6 6 0 0 1 12 ${n(9 - half(4, 6))}Z`, hole(16, 9)),
  star: icon(12, 13, star(12, 13, 10.5, 6.2), hole(12, 13)),
  cart: icon(17, 19, 'M2 2H7L7.75 5H22L20 15H7L4.6 5H2Z', disc(9, 19), slot(10, 8, 1, 4), slot(13, 8, 1, 4), slot(16, 8, 1, 4)),
  bag: icon(12, 13, 'M6 8A6 6 0 0 1 18 8H21L22 22H2L3 8Z', 'M8 8V13A4 4 0 0 0 16 13V8A4 4 0 0 0 8 8Z'),
  gift: icon(12, 5, `M3 2L${n(12 - half(1.5))} 3.5A4 4 0 0 0 ${n(12 - half(1.5))} 6.5L3 8Z`, `M21 2V8L${n(12 + half(1.5))} 6.5A4 4 0 0 0 ${n(12 + half(1.5))} 3.5Z`, box(2, 9, 20, 4), box(3, 14, 8, 8), box(13, 14, 8, 8)),
  coupon: icon(15, 12, 'M2 5H6A1.5 1.5 0 0 0 9 5H22V19H9A1.5 1.5 0 0 0 6 19H2Z', hole(15, 12), slot(7, 8, 1, 3), slot(7, 13, 1, 3)),

  // Pay
  card: icon(16, 14, box(2, 4, 20, 3), 'M2 8H22V14A6 6 0 0 1 16 20H2Z', hole(16, 14), slot(4, 17, 4)),
  wallet: icon(18, 14, 'M2 4H19V7H5V8H22V10H18A4 4 0 0 0 18 18H22V20H2Z'),
  contactless: icon(6, 12, wave(6, 12, 4, 42), wave(6, 12, 8, 42), wave(6, 12, 12, 42)),
  receipt: icon(14, 14, 'M4 2H20V22L18 20L16 22L14 20L12 22L10 20L8 22L6 20L4 22Z', slot(7, 5, 10), slot(7, 8, 4), hole(14, 14)),
  bank: icon(12, 14, 'M12 2L22 7V9H2V7Z', box(3, 10, 2, 8), box(6, 10, 2, 8), box(16, 10, 2, 8), box(19, 10, 2, 8), box(2, 19, 20, 3)),
  savings: icon(9, 5, `M${n(9 - half(8 / 3))} ${n(5 + 8 / 3)}A4 4 0 0 0 ${n(9 + half(2))} 7H14L18 4V9L20 12H22V17H20L18 20V22H14V21H9V22H5V${n(14 + half(4, 7))}A7 7 0 0 1 ${n(9 - half(8 / 3))} ${n(5 + 8 / 3)}Z`, slot(17, 12, 1)),
  lock: icon(12, 15, 'M4 10H6V8A6 6 0 0 1 18 8V10H20V22H4Z', 'M9 10H15V8A3 3 0 0 0 9 8Z', `M11 21H13V${n(15 + half(1))}A4 4 0 1 0 11 ${n(15 + half(1))}Z`),

  // Deliver
  package: icon(12, 10, `M2 4H22V9H${n(12 + half(1))}A4 4 0 0 0 ${n(12 - half(1))} 9H2Z`, 'M3 10H8A4 4 0 0 0 16 10H21V20H3Z', slot(5, 17, 4)),
  delivery: icon(17, 17, 'M2 4H13V17H11A4 4 0 0 0 3 17H2Z', `M14 8H18.5L22 12V17H21A4 4 0 0 0 14 ${n(17 - half(3))}Z`, disc(7, 17)),
  location: icon(12, 10, `M12 22L${turn(8, 90 + (Math.acos(8 / 12) * 180) / Math.PI, 12, 10)}A8 8 0 1 1 ${turn(8, 90 - (Math.acos(8 / 12) * 180) / Math.PI, 12, 10)}Z`, hole(12, 10)),
  returns: icon(14, 14, 'M2 8.5L9 2V7H14A7 7 0 0 1 14 21H5V18H14A4 4 0 0 0 14 10H9V15Z'),

  // Run the business
  calendar: icon(15, 15, 'M3 4H6V2H9V4H15V2H18V4H21V8H3Z', 'M3 9H21V15A6 6 0 0 1 15 21H3Z', hole(15, 15), slot(6, 12, 2, 2), slot(6, 16, 2, 2)),
  chart: icon(19, 5, box(2, 16, 6, 6), box(9, 11, 6, 11), box(16, 9, 6, 13)),
  settings: icon(12, 12, gear(8, 10, 7.5, 4), hole(12, 12)),
  filter: icon(16, 12, slider(8, 5), disc(8, 5), slider(16, 12), slider(10, 19), disc(10, 19)),

  // Talk to people
  user: icon(12, 10, portrait()),
  chat: icon(18, 6, `M2 5H${n(18 - half(1))}A4 4 0 0 0 20 ${n(6 + half(2))}V18H11L6 22V18H2Z`, slot(5, 9, 7), slot(5, 13, 11)),
  bell: icon(12, 19, `M5 9A7 7 0 0 1 19 9V14H21V17H${n(12 + half(2))}A4 4 0 0 0 ${n(12 - half(2))} 17H3V14H5Z`),
  mail: icon(12, 12, envelope()),
  support: icon(12, 19, `M2 12A10 10 0 0 1 22 12V20H${n(12 + half(1))}A4 4 0 0 0 ${n(12 + half(1))} 18H20V15H17V10H${n(12 + half(2, 7))}A7 7 0 0 0 ${n(12 - half(2, 7))} 10H7V15H2Z`),
};
