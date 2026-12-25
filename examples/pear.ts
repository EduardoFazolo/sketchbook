// One pear, painted the way a painter would: big shapes, then forms, then accents.
// Run: sketchbook art pear.ts --out pear.png
type Pt = [number, number];
type Brush = { tip: string; load?: number; dry?: number; mix?: number; variation?: number };
type Stroke = { d: string; color: string; width: number; pass: 1 | 2 | 3; brush?: Brush };

const W = 900, H = 900;
const strokes: Stroke[] = [];

// Seeded, so the same file always gives the same picture.
let seed = 7;
const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const j = (n: number) => (rnd() - 0.5) * 2 * n;
const pick = (a: string[]) => a[Math.floor(rnd() * a.length)];

// Width 0 fills the path. A positive width paints along it.
const fill = (d: string, color: string) => strokes.push({ d, color, width: 0, pass: 1 });
const paint = (pts: Pt[], color: string, width: number, pass: 1 | 2 | 3, brush: Brush) =>
  strokes.push({ d: curve(pts), color, width, pass, brush });

// A smooth line through points.
function curve(p: Pt[]) {
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], e = p[i + 2] ?? c;
    d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map((n) => n.toFixed(1)).join(' ')}`;
  }
  return d;
}

// 1. Block-in. Wall, table and the shadow the pear throws.
fill(`M0 0H${W}V${H}H0Z`, '#28454c');
fill(`M0 610H${W}V${H}H0Z`, '#c98d5c');
for (let i = 0; i < 230; i++) {
  const x = rnd() * W, y = rnd() * 600;
  paint([[x - 90, y + j(24)], [x, y + j(16)], [x + 90, y + j(24)]], pick(['#2d5058', '#315a5f', '#21393f', '#3b6765']), 34, 1, { tip: 'flat', load: 0.8, dry: 0.45, variation: 0.4 });
}
for (let i = 0; i < 120; i++) {
  const x = rnd() * W, y = 625 + rnd() * 275;
  paint([[x - 120, y], [x, y + j(5)], [x + 120, y + j(5)]], pick(['#d89c66', '#bf7f52', '#e2ab74', '#b87750']), 26, 1, { tip: 'flat', load: 0.8, dry: 0.45, variation: 0.35 });
}
for (let i = 0; i < 26; i++)
  paint([[470 + j(40), 742 + j(24)], [620, 752 + j(26)], [790 + j(40), 726 + j(18)]], pick(['#7a4438', '#6a3a38', '#8b503c']), 26, 1, { tip: 'filbert', load: 0.8, dry: 0.4 });

// The outline is a function, so every later stroke can follow the form.
const half = (t: number) => 58 + 150 * Math.pow(Math.sin(Math.PI * Math.pow(t, 1.55) * 0.93 + 0.12), 1.25) + 26 * t;
const at = (u: number, t: number): Pt => [450 + u * half(t) + 18 * Math.sin(t * 2.2), 235 + t * 520 - (t > 0.86 ? u * u * 60 * ((t - 0.86) / 0.14) : 0)];
const edge: Pt[] = [];
for (let i = 0; i <= 24; i++) edge.push(at(-1, i / 24));
for (let i = 1; i < 10; i++) edge.push(at(-1 + (i * 2) / 10, 1));
for (let i = 24; i >= 0; i--) edge.push(at(1, i / 24));
for (let i = 1; i < 6; i++) edge.push([at(1, 0)[0] - (i / 6) * half(0) * 2, 235 - 30 * Math.sin((i / 6) * Math.PI)]);
const body = curve(edge) + 'Z';
fill(body, '#b9a02f');

// 2. Forms. Light comes from the upper left, so color depends on where a stroke sits.
const ramp = ['#f6e27a', '#e8c944', '#cfae34', '#a8942f', '#7b7a2d', '#51602f', '#35483a'];
for (let i = 0; i < 900; i++) {
  const t = Math.pow(rnd(), 0.8), u = j(0.9);
  const shade = Math.hypot(u + 0.45, (t - 0.62) * 1.15) * 3.6 + j(0.7);
  let color = ramp[Math.max(0, Math.min(6, Math.round(shade)))];
  if (u > -0.2 && u < 0.6 && t > 0.4 && rnd() < 0.5) color = pick(['#d9983a', '#cf8436', '#c0743a', '#c9a23a']);
  const s = 0.05 + rnd() * 0.06;
  paint([at(u, Math.max(0.02, t - s)), at(u * 1.03, t), at(u, Math.min(0.97, t + s))], color, 12 + rnd() * 16, 2, { tip: 'filbert', load: 0.85, dry: 0.3, mix: 0.12, variation: 0.3 });
}
// Light bouncing back from the table onto the shadow side.
for (let i = 0; i < 40; i++) {
  const t = 0.74 + rnd() * 0.2;
  paint([at(0.88 + j(0.05), t - 0.05), at(0.87, t + 0.05)], pick(['#b9713f', '#a8653d']), 9, 2, { tip: 'round', load: 0.6, dry: 0.4 });
}

// 3. Accents. Few, small, and where you want people to look.
paint([[462, 226], [470, 178], [504, 126]], '#4b2f26', 17, 3, { tip: 'round', load: 1 });
paint([[460, 214], [466, 176], [498, 130]], '#a06a43', 5, 3, { tip: 'round', load: 0.9 });
const leaf = 'M486 168C560 96 668 92 728 140C666 206 566 216 486 168Z';
strokes.push({ d: leaf, color: '#4f7a3f', width: 0, pass: 3 });
for (let i = 0; i < 44; i++) {
  const x = 525 + rnd() * 150;
  paint([[x, 158], [x + 14, 157 + j(16)], [x + 28, 154 + j(34)]], pick(['#6f9c4b', '#3b6338', '#8fb75a']), 7, 3, { tip: 'leaf', load: 0.8, dry: 0.3 });
}
paint([[488, 168], [600, 152], [722, 141]], '#cfe08d', 3, 3, { tip: 'round', load: 0.9 });
for (let i = 0; i < 60; i++) {
  const [x, y] = at(j(0.8), 0.12 + rnd() * 0.8);
  paint([[x, y], [x + 1.5, y + 1]], pick(['#8a5a2c', '#6d5b2a']), 3 + rnd() * 2, 3, { tip: 'round', load: 0.7 });
}
paint([[352, 548], [344, 590], [356, 636]], '#fffbe0', 24, 3, { tip: 'filbert', load: 0.9, dry: 0.35 });
paint([[400, 318], [396, 350]], '#fff4b8', 13, 3, { tip: 'filbert', load: 0.8, dry: 0.4 });

export const study = { title: 'One pear', width: W, height: H, paper: '#efe4cc', strokes };
