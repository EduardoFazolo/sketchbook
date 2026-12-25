import { coloredPencil } from './art-style.ts';
import { stream, type Pen, type Palette } from './model.ts';
import type { Sample } from './marks.ts';

// A continuous pressure ribbon avoids piling pigment at every sampled vertex.
// Layering separate gestures still deepens the color at their intersections.
export function pencilStroke(g: Pen, path: Sample[], size: number, color: string) {
  if (!path.length) return;
  g.save();
  g.fillStyle = color;
  const alpha = g.globalAlpha;
  const last = path.length - 1;
  const spine = path.map(([x, y, p = 0.72], i) => {
    const a = path[Math.max(0, i - 1)],
      b = path[Math.min(last, i + 1)];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const r = size * (0.09 + 0.42 * p);
    return { x, y, dx: -Math.sin(angle) * r, dy: Math.cos(angle) * r, r };
  });
  if (!last) {
    const { x, y, r } = spine[0];
    g.globalAlpha = alpha * 0.8;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  } else {
    function edge(i: number, offset: number) {
      const { x, y, dx, dy } = spine[i];
      const d = offset + 0.065 * Math.sin(i * 0.71 + offset);
      g.lineTo(x + dx * d, y + dy * d);
    }
    function pass(lo: number, hi: number, pressure: number) {
      g.beginPath();
      for (let i = 0; i <= last; i++) edge(i, lo);
      for (let i = last; i >= 0; i--) edge(i, hi);
      g.globalAlpha = alpha * pressure;
      g.fill();
    }
    pass(-1, 1, 0.51);
    pass(-0.69, 0.56, 0.65);
    pass(0.7, 0.88, 0.42);
    pass(-1.22, -1.08, 0.29);
  }
  g.restore();
}

const rgb = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const paper = rgb(coloredPencil.palette.paper),
  lead = rgb(coloredPencil.palette.lead);

// Paper coordinates are independent of the frame number and drawing order.
// Cache a seamless tile of fibers, soft deflections and two crossing strokes.
function makeSheet() {
  const random = stream('colored-pencil/paper');
  const tile = new Float32Array(256 * 256 * 4);
  const k = (Math.PI * 2) / 256;
  for (let y = 0, i = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const u = x * k,
        v = y * k;
      const n = random() - 0.5,
        tooth = random() - 0.5;
      const bend = Math.sin(4 * u + 6 * v) + 0.45 * Math.cos(15 * u - 7 * v);
      const warp = Math.cos(5 * u - 3 * v) + 0.55 * Math.sin(8 * u + 11 * v);
      // Vary the spacing and pressure along the diagonal to avoid a regular screen.
      const sweep = Math.sin(2 * u - 3 * v) + 0.65 * Math.cos(5 * u + v);
      const hatch = Math.sin(49 * u + 34 * v + 1.4 * bend + tooth + 1.75 * sweep);
      const cross = Math.sin(28 * u - 54 * v + 2.8 * warp + n);
      tile[i++] = n * 16 + tooth * 9 + bend * 1.7;
      tile[i++] =
        (0.15 + 0.066 * warp) * hatch +
        0.046 * cross +
        0.29 * tooth +
        0.34 * n -
        (n > 0.37 ? 0.23 : 0) +
        0.05 * sweep;
      tile[i++] = 0.67 * bend + tooth * 0.89;
      tile[i++] = 0.65 * warp + n * 0.95;
    }
  return tile;
}
let sheet: Float32Array | undefined;
export function finishPencil(
  g: Pen,
  grain: number = coloredPencil.grain,
  palette?: Palette,
  background = '#ffffff',
) {
  const { width: w, height: h } = g.canvas;
  const image = g.getImageData(0, 0, w, h),
    out = image.data,
    src = out.slice();
  const tile = (sheet ??= makeSheet());
  const base = rgb(background);
  const colors = palette?.colors.map(rgb);
  const ramp =
    colors &&
    Array.from({ length: 256 }, (_, i) => {
      const z = (i * (colors.length - 1)) / 255,
        a = Math.floor(z);
      return colors[a].map((v, c) => v + (colors[Math.ceil(z)][c] - v) * (z - a));
    });
  const bins = [0, 0, 0, 0, 0];
  const scale = Math.max(0.75, Math.min(3, w / 1120));
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      const t = ((y & 255) * 256 + (x & 255)) * 4;
      const dx = Math.round(tile[t + 2] * scale),
        dy = Math.round(tile[t + 3] * scale);
      const j = 4 * (Math.max(0, Math.min(h - 1, y + dy)) * w + Math.max(0, Math.min(w - 1, x + dx)));
      const l = (src[i] * 54 + src[i + 1] * 183 + src[i + 2] * 19) >>> 8;
      bins[Math.min(4, (l * 5) >> 8)]++;
      const density = 1 - l / 255;
      const blank = !ramp && src[i] === base[0] && src[i + 1] === base[1] && src[i + 2] === base[2];
      const deposit = blank ? 0.8 : 0.94 + tile[t + 1] * (1 - 0.32 * density);
      const grainValue = tile[t] * grain;
      for (let c = 0; c < 3; c++) {
        const color = 0.53 * src[i + c] + 0.47 * src[j + c];
        const tint = ramp?.[l]?.[c];
        const pigment = tint === undefined ? color : color * 0.19 + tint * 0.81;
        const shade = pigment + (lead[c] - pigment) * density * density * 0.76;
        out[i + c] = paper[c] + grainValue - ((255 - shade) * deposit * paper[c]) / 255;
      }
    }
  g.putImageData(image, 0, 0);
  return bins.map((n) => Math.round((n * 100) / (w * h)));
}
