import type { Pen, Random } from './model.ts';
import type { Sample } from './marks.ts';
import type { Brush } from './bristles.ts';

// Tips that put down light or vapor. Edges fade out, so a few wide strokes make
// a gradient that would take thousands of bristle marks.
export const lightTips = ['glow', 'mist', 'glitter', 'ripple'] as const;
export const isLightTip = (tip: string) => lightTips.some((t) => t === tip);
type Color = number[];
const rgba = (c: Color, a: number) => 'rgba(' + c.map((v) => Math.round(v)).join(',') + ',' + a.toFixed(4) + ')';
const toward = (c: Color, to: Color, t: number) => c.map((v, i) => v + (to[i] - v) * t);

function measure(path: Sample[]) {
  const at = [0];
  for (let i = 1; i < path.length; i++)
    at.push(at[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const length = at[at.length - 1];
  const point = (d: number) => {
    let i = 1;
    while (i < at.length - 1 && at[i] < d) i++;
    const a = path[i - 1], b = path[i] ?? a;
    const f = Math.min(1, Math.max(0, (d - at[i - 1]) / (at[i] - at[i - 1] || 1)));
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0])];
  };
  return { length, point };
}

export function lightStroke(g: Pen, path: Sample[], width: number, base: Color, brush: Brush, random: Random) {
  const { tip, load = 0.94, dry = 0.18, variation = 0.32 } = brush;
  const { length, point } = measure(path);
  const signed = () => random() * 2 - 1;
  const [first, last] = [path[0], path[path.length - 1]];
  const closed = length > width && Math.hypot(first[0] - last[0], first[1] - last[1]) < 0.5;
  const alpha = g.globalAlpha;
  g.save();
  if (tip === 'glow' || tip === 'glitter') g.globalCompositeOperation = 'screen';

  if (tip === 'glow' || tip === 'mist') {
    const radius = (width / 2) * (1 + signed() * 0.06 * variation);
    const step = Math.max(0.5, radius * 0.22);
    const n = Math.max(1, Math.ceil(length / step));
    // Neighboring stamps overlap. Share the opacity so a line and a dab reach the same density.
    const overlap = length < step ? 1 : Math.min(n, 4.2);
    const peak = 1 - (1 - Math.min(0.995, load)) ** (1 / overlap);
    for (let i = length < step ? n : 0; i <= n; i++) {
      const [x, y] = point((length * i) / n);
      const a = alpha * peak * (1 - 0.5 * variation * random());
      const shade = g.createRadialGradient(x, y, 0, x, y, radius);
      // Dryness gathers the density into the core. Glow keeps a hot center.
      const power = tip === 'glow' ? 2 + dry * 5 : 1.3 + dry * 2.4;
      for (let k = 0; k <= 10; k++) {
        const t = k / 10;
        const c = tip === 'glow' ? toward(base, [255, 255, 255], 0.5 * (1 - t) ** (3 + dry * 5)) : base;
        shade.addColorStop(t, rgba(c, a * (1 - t * t * (3 - 2 * t)) ** power));
      }
      g.fillStyle = shade;
      g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    g.restore();
    return;
  }

  // Glitter and ripples scatter through a closed area or across an open band.
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const [x, y] of path) {
    left = Math.min(left, x); right = Math.max(right, x);
    top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  const inside = (x: number, y: number) => {
    let hit = false;
    for (let i = 0, k = path.length - 1; i < path.length; k = i++) {
      const [ax, ay] = path[i], [bx, by] = path[k];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
    }
    return hit;
  };
  const place = () => {
    if (closed) {
      const x = left + random() * (right - left), y = top + random() * (bottom - top);
      return inside(x, y) ? [x, y] : undefined;
    }
    const [x, y, angle] = point(random() * length);
    // Crowd the middle of the stroke and thin toward its edges.
    const off = ((random() + random() + random()) / 1.5 - 1) * width * 0.5;
    return [x - Math.sin(angle) * off, y + Math.cos(angle) * off];
  };

  if (tip === 'glitter') {
    // For an area, width sets the spacing. For a band it also sets the spread.
    const area = closed ? (right - left) * (bottom - top) : (length + width) * width;
    const spacing = closed ? width * 0.42 : Math.max(1.8, width * 0.06);
    const count = Math.min(6000, Math.ceil((load * area) / spacing ** 2));
    const size = closed ? width * 0.045 : Math.max(0.5, width * 0.009);
    const tints: Color[] = [[255, 190, 226], [186, 220, 255], [255, 240, 196], [206, 190, 255], [190, 255, 236]];
    for (let i = 0; i < count; i++) {
      const at = place(), scale = random(), hue = random(), shine = random(), turn = signed();
      if (!at) continue;
      const [x, y] = at;
      const tint = toward(base, tints[Math.floor(hue * tints.length)], Math.min(1, variation * 1.4));
      const r = size * (0.45 + 1.5 * scale ** 6 * (0.5 + variation));
      g.globalAlpha = alpha * (0.3 + 0.7 * shine);
      g.fillStyle = rgba(tint, 1);
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
      // Dry glitter stays as dust. Wet glitter catches more four-point glints.
      if (scale > 0.965 + 0.034 * dry) {
        const l = r * (3 + shine * 5), w = r * 0.3;
        g.fillStyle = rgba(toward(tint, [255, 255, 255], 0.65), 1);
        g.beginPath();
        for (let k = 0; k < 8; k++) {
          const q = (k * Math.PI) / 4 + turn * 0.12 * variation, d = k % 2 ? w * 1.25 : k % 4 ? l * 0.7 : l;
          g.lineTo(x + Math.sin(q) * d, y - Math.cos(q) * d);
        }
        g.closePath();
        g.fill();
      }
    }
  } else {
    // Level lens-shaped marks. In an area they widen from the far edge to the near one.
    const area = closed ? (right - left) * (bottom - top) : (length + width) * width;
    const mark = closed ? width : width * 0.42;
    const count = Math.min(6000, Math.ceil((load * area) / (mark * mark * (closed ? 0.3 : 0.45))));
    for (let i = 0; i < count; i++) {
      const at = place(), scale = random(), tone = signed(), bow = signed(), fade = random();
      if (!at) continue;
      const [x, y] = at;
      const near = closed ? 0.14 + 0.86 * ((y - top) / (bottom - top || 1)) : 1;
      const half = mark * near * (0.35 + 0.9 * scale), h = Math.max(0.35, half * (0.045 + 0.05 * (1 - dry)));
      const c = base.map((v) => Math.max(0, Math.min(255, v + tone * 46 * variation)));
      g.globalAlpha = alpha * (0.25 + 0.75 * fade) * (1 - dry * 0.45);
      g.fillStyle = rgba(c, 1);
      g.beginPath();
      g.moveTo(x - half, y);
      g.quadraticCurveTo(x, y - h * (1 + bow), x + half, y);
      g.quadraticCurveTo(x, y + h * (1 - bow * 0.5), x - half, y);
      g.fill();
    }
  }
  g.restore();
}
