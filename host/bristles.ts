import { relief } from './relief.ts';
import { atlasStroke, isMapTip, mapTips } from './atlas.ts';
import { isLightTip, lightStroke, lightTips } from './light.ts';
import type { Pen, Random } from './model.ts';
import type { Sample } from './marks.ts';

export const tips = ['flat', 'round', 'filbert', 'fan', 'bristle', 'leaf', ...lightTips, ...mapTips] as const;
export type Brush = {
  tip: (typeof tips)[number];
  clip?: string;
  density?: number;
  perspective?: number;
  ink?: number;
  load?: number;
  dry?: number;
  mix?: number;
  variation?: number;
  // Relative pigment density of successive tufts, across the brush.
  profile?: number[];
};
const unit = (x: number) => Number.isFinite(x) && x >= 0 && x <= 1;
export function checkBrush(b: Brush) {
  if (
    !b ||
    !tips.includes(b.tip) ||
    (b.clip !== undefined && (typeof b.clip !== 'string' || !b.clip.trim() || !(isMapTip(b.tip) || isLightTip(b.tip)))) ||
    (!isMapTip(b.tip) && [b.density, b.ink, b.perspective].some((v) => v !== undefined)) ||
    [b.density, b.ink, b.perspective, b.load, b.dry, b.mix, b.variation].some(
      (v) => v !== undefined && !unit(v),
    ) ||
    (b.profile !== undefined &&
      (!Array.isArray(b.profile) ||
        b.profile.length < 2 ||
        b.profile.length > 64 ||
        !b.profile.every(unit) ||
        !b.profile.some(Boolean)))
  )
    throw Error(
      'Expected a brush tip with controls in 0..1, map controls only on map tips, a clip only on map or light tips and optional 2–64 tuft densities in 0..1',
    );
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const byte = (v: number) => Math.round(255 * clamp(v / 255));

// Each tuft follows the local normal of the gesture. Sweep contiguous ribbons
// instead of stamping at the event rate. The dry tips run out at different times.
export function sweep(g: Pen, path: Sample[], width: number, hex: string, brush: Brush, random: Random) {
  const { tip, load = 0.94, dry = 0.18, mix = 0, variation = 0.32, profile } = brush;
  if (!load || !path.length) return;
  const signed = () => random() * 2 - 1;
  const base = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [x, y] = path[0];
  if (mix) {
    const m = g.getTransform();
    const px = Math.floor(m.a * x + m.c * y + m.e),
      py = Math.floor(m.b * x + m.d * y + m.f);
    if (px >= 0 && py >= 0 && px < g.canvas.width && py < g.canvas.height) {
      const under = g.getImageData(px, py, 1, 1).data;
      for (let k = 0; k < 3; k++) base[k] += ((mix * under[3]) / 255) * (under[k] - base[k]);
    }
  }
  if (isLightTip(tip)) {
    if (brush.clip) {
      g.save();
      g.clip(new Path2D(brush.clip));
    }
    lightStroke(g, path, width, base, brush, random);
    if (brush.clip) g.restore();
    return;
  }
  if (isMapTip(tip)) {
    const tint = mix ? '#' + base.map((v) => byte(v).toString(16).padStart(2, '0')).join('') : hex;
    if (brush.clip) {
      g.save();
      g.clip(new Path2D(brush.clip));
    }
    if (tip === 'relief' || tip === 'sea') relief(g, path, width, tint, brush, random);
    else atlasStroke(g, path, width, tint, brush, random);
    if (brush.clip) g.restore();
    return;
  }
  const light = signed() * 32 * variation,
    warmth = signed() * 23 * variation;
  const tone = (d: number) =>
    `rgb(${byte(base[0] + light + warmth + d)},${byte(base[1] + light + d)},${byte(base[2] + light - warmth + d)})`;
  const alpha = g.globalAlpha;
  let length = 0;
  const spine = path.map(([u, v, pressure = 0.62], i) => {
    const a = path[Math.max(0, i - 1)],
      b = path[Math.min(i + 1, path.length - 1)];
    length += Math.hypot(u - a[0], v - a[1]);
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return {
      u,
      v,
      dx: Math.cos(angle),
      dy: Math.sin(angle),
      radius: width * (0.19 + 0.5 * pressure),
      length,
    };
  });
  const leaf = tip === 'leaf',
    fan = tip === 'fan',
    rough = tip === 'bristle';
  const round = tip === 'round' ? 1 : tip === 'filbert' ? 0.64 : 0;
  const slant = signed() * (round ? 0.03 : 0.19);
  const swell = signed() * 0.22;
  // Interpolate sparse gestures, including a single stationary dab.
  const n = Math.max(6, Math.min(160, Math.ceil(length / Math.max(2, width * 0.19))));
  let j = 0;
  const stations = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      at = t * length;
    while (j < spine.length - 2 && spine[j + 1].length < at) j++;
    const a = spine[j],
      b = spine[j + 1] ?? a;
    const f = (at - a.length) / (b.length - a.length || 1);
    const dx = a.dx + (b.dx - a.dx) * f,
      dy = a.dy + (b.dy - a.dy) * f;
    const norm = Math.hypot(dx, dy) || 1;
    const shape = leaf ? Math.min(1, t * 3.5, (1 - t) * 2.1) : fan ? 0.26 + 0.94 * t : 1 + swell * (t - 0.5);
    const radius = (a.radius + (b.radius - a.radius) * f) * shape * (1 + signed() * (0.055 + dry * 0.11));
    return { x: a.u + (b.u - a.u) * f, y: a.v + (b.v - a.v) * f, dx: dx / norm, dy: dy / norm, radius };
  });
  const depletion = clamp((1 - load) * (0.7 + (length / width) * 0.07) + dry * 0.33);
  function tuft(lo: number, hi: number, opacity: number, tint: number, end: number) {
    if (opacity <= 0) return;
    const offset = (lo + hi) / 2;
    const crown = Math.sqrt(Math.max(0, 1 - offset * offset));
    const reach =
      width *
      (round * crown * 0.48 +
        (fan ? crown * 0.24 : 0) +
        (length < 0.01 ? 0.23 : 0) +
        signed() * (0.042 + dry * 0.17));
    const edge = (i: number, side: number) => {
      const s = stations[i];
      const cross = s.radius * (side + signed() * (0.012 + 0.04 * dry));
      const along = (i === 0 ? -reach : i === end ? reach : 0) + width * offset * slant;
      g.lineTo(s.x - s.dy * cross + s.dx * along, s.y + s.dx * cross + s.dy * along);
    };
    g.fillStyle = tone(tint);
    g.globalAlpha = alpha * clamp(opacity);
    g.beginPath();
    for (let i = 0; i <= end; i++) edge(i, lo);
    for (let i = end; i >= 0; i--) edge(i, hi);
    g.closePath();
    g.fill();
  }
  if (!profile && !fan && !rough && !round)
    tuft(-0.96, 0.96, load * (1 - dry ** 2), 0, Math.max(1, Math.round(n * (1 - depletion * 0.6))));
  const count = profile?.length ?? Math.max(5, Math.min(32, Math.ceil(width * (rough ? 1.3 : 0.68))));
  for (let k = 0; k < count; k++) {
    const c = (2 * k + 1) / count - 1;
    const half = ((1.48 - dry * 0.94 + signed() * 0.31) * (fan ? 0.62 : rough ? 0.78 : 1)) / count;
    const strength = (profile?.[k] ?? 1) * (0.62 + random() * 0.54) * Math.sqrt(load);
    const end = Math.max(1, Math.round(n * (1 - depletion * random())));
    tuft(c - half, c + half, strength, signed() * (7 + variation * 29), end);
  }
  g.globalAlpha = alpha;
}

// Scumble over a flat block-in. Estimate direction from the nearest contour
// sample, so marks wrap around a turn and run along a narrow shape.
export function scumble(
  g: Pen,
  layer: HTMLCanvasElement,
  mask: Path2D,
  edge: Sample[],
  size: number,
  hex: string,
  brush: Brush | undefined,
  random: Random,
) {
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  for (const [x, y] of edge) {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }
  const area = (right - left) * (bottom - top);
  if (area < size * size * 0.25) return;
  const stride = Math.max(1, Math.floor(edge.length / 100));
  const count = Math.min(3000, Math.ceil((1.2 * area) / (size * size)));
  const paint = brush ?? { tip: 'bristle', variation: 0.7, load: 0.8, dry: 0.42 };
  // Composite the complete layer through the mask once. Keep wet pickup
  // on the original canvas so each new tuft can sample what is underneath.
  g.save();
  g.clip(mask);
  const pen = paint.mix ? g : layer.getContext('2d')!;
  if (pen !== g) {
    if (layer.width !== g.canvas.width || layer.height !== g.canvas.height) {
      layer.width = g.canvas.width;
      layer.height = g.canvas.height;
    }
    pen.resetTransform();
    pen.clearRect(0, 0, layer.width, layer.height);
    pen.setTransform(g.getTransform());
  }
  pen.globalAlpha = (pen === g ? g.globalAlpha : 1) * 0.68;
  for (let i = 0; i < count; i++) {
    const x = left + random() * (right - left),
      y = top + random() * (bottom - top);
    let closest = 0,
      distance = Infinity;
    for (let k = 0; k < edge.length; k += stride) {
      const d = (x - edge[k][0]) ** 2 + (y - edge[k][1]) ** 2;
      if (d < distance) {
        distance = d;
        closest = k;
      }
    }
    const a = edge[Math.max(0, closest - stride)],
      b = edge[Math.min(edge.length - 1, closest + stride)];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]) + (random() - 0.5) * 0.55;
    const r = size * (0.65 + 1.3 * random());
    const dx = r * Math.cos(angle),
      dy = r * Math.sin(angle);
    sweep(
      pen,
      [
        [x - dx, y - dy],
        [x, y],
        [x + dx, y + dy],
      ],
      size * (0.5 + random()),
      hex,
      paint,
      random,
    );
  }
  if (pen !== g) {
    g.resetTransform();
    g.drawImage(layer, 0, 0);
  }
  g.restore();
}
