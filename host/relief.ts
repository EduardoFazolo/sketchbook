import type { Pen, Random } from './model.ts';
import type { Sample } from './marks.ts';
import type { Brush } from './bristles.ts';

// Generate relief in page space. A closed path is a region. An open stroke
// confines the same field to a soft strip centered on the ridge or channel.
export function relief(g: Pen, path: Sample[], width: number, hex: string, b: Brush, r: Random) {
  const mat = g.getTransform(),
    sea = b.tip === 'sea';
  const [x0, y0] = path[0],
    last = path[path.length - 1];
  const closed = path.length > 2 && Math.hypot(x0 - last[0], y0 - last[1]) < 0.5;
  const { density = 0.55, ink = 0.5, perspective = 0.6, variation = 0.32, load = 0.94, dry = 0.18 } = b;
  const color = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  let xMin = Infinity,
    yMin = Infinity,
    xMax = -Infinity,
    yMax = -Infinity;
  const mask = new Path2D();
  for (const [x, y] of path) {
    mask.lineTo(x, y);
    const u = mat.a * x + mat.c * y + mat.e,
      v = mat.b * x + mat.d * y + mat.f;
    xMin = Math.min(xMin, u);
    xMax = Math.max(xMax, u);
    yMin = Math.min(yMin, v);
    yMax = Math.max(yMax, v);
  }
  const scale = Math.hypot(mat.a, mat.b) || 1,
    pad = closed ? 2 : width * scale * 0.51 + 2;
  const left = Math.max(0, Math.floor(xMin - pad)),
    top = Math.max(0, Math.floor(yMin - pad));
  const w = Math.min(g.canvas.width, Math.ceil(xMax + pad)) - left,
    h = Math.min(g.canvas.height, Math.ceil(yMax + pad)) - top;
  if (w < 1 || h < 1) return;
  const layer = document.createElement('canvas');
  layer.width = w;
  layer.height = h;
  const pen = layer.getContext('2d', { willReadFrequently: true })!;
  pen.setTransform(mat.a, mat.b, mat.c, mat.d, mat.e - left, mat.f - top);
  if (closed) pen.fill(mask);
  else if (xMax === xMin && yMax === yMin) {
    pen.beginPath();
    pen.arc(x0, y0, width / 2, 0, Math.PI * 2);
    pen.fill();
  } else {
    pen.lineCap = pen.lineJoin = 'round';
    pen.globalAlpha = sea ? 0.12 : 0.18;
    for (let pass = 0; pass < 9; pass++) {
      pen.lineWidth = width * (1 - pass * 0.095);
      pen.stroke(mask);
    }
  }
  const image = pen.getImageData(0, 0, w, h),
    pixels = image.data;
  const lattice = Float32Array.from({ length: 65536 }, () => r() * 2 - 1);
  function noise(x: number, y: number) {
    const a = Math.floor(x),
      c = Math.floor(y),
      i = a & 255,
      j = (a + 1) & 255,
      k = (c & 255) << 8,
      m = ((c + 1) & 255) << 8;
    let u = x - a,
      v = y - c;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    return (
      (lattice[k + i] * (1 - u) + lattice[k + j] * u) * (1 - v) +
      (lattice[m + i] * (1 - u) + lattice[m + j] * u) * v
    );
  }
  const height = new Float32Array(w * h);
  const span = Math.max(4, width * scale),
    frequency = (0.54 + density) / span;
  for (let y = 0, k = 0; y < h; y++)
    for (let x = 0; x < w; x++, k++) {
      const u = (x + left) * frequency,
        v = (y + top) * frequency;
      const a = noise(u * 1.4, v * 1.4),
        c = noise(u * 2.2 + 7, v * 2.2 + 8),
        warp = 0.043 + 0.29 * variation;
      let X = u + warp * c,
        Y = v + warp * a;
      if (sea) {
        height[k] = a * 0.56 + c * 0.22 + 0.12 * noise(X * 5, Y * 5) + 0.064 * noise(X * 13, Y * 13);
        continue;
      }
      let z = 0,
        amp = 1;
      for (let octave = 0; octave < 7; octave++) {
        const fold = 1 - Math.abs(noise(X, Y));
        z += amp * (fold * fold - 0.48);
        amp *= 0.61;
        const next = 1.64 * X + 1.24 * Y;
        Y = 1.64 * Y - 1.24 * X + 8.9;
        X = next + 15.7;
      }
      height[k] = z * (0.64 + 0.28 * a) + a * 0.33;
    }
  const light = (0.38 + perspective) * span * 0.06;
  for (let y = 0, k = 0; y < h; y++)
    for (let x = 0; x < w; x++, k++) {
      const i = k * 4;
      if (!pixels[i + 3]) continue;
      const z = height[k],
        grain = r() - 0.5;
      const dx = (height[x ? k - 1 : k] - height[x < w - 1 ? k + 1 : k]) * light;
      const dy = (height[y ? k - w : k] - height[y < h - 1 ? k + w : k]) * light;
      let value;
      if (sea) {
        const swell = (y + top) / scale + z * 30 + 2.2 * noise((x / scale) * 0.043, (y / scale) * 0.064);
        const wave = Math.sin(swell * 1.33 + grain * 0.42);
        const currents = Math.cos(z * 16 + Math.sin((x / scale) * 0.01));
        value = 31 * z + grain * 14 - (wave > 0.79 ? 38 : 0) * ink + (currents > 0.954 ? 17 : 0) + 12 * dy;
      } else {
        const slope = Math.hypot(dx, dy);
        const sun = (dx * 0.77 + dy * 0.63) / Math.sqrt(0.4 + slope * slope);
        const hatch = Math.sin((x * 0.9 + y * 0.57) / scale + z * 14 + grain * 0.84);
        const contour = Math.abs(z * 9 - Math.round(z * 9)) < 0.047;
        value =
          59 * z -
          2 +
          sun * 72 +
          grain * (20 + dry * 30) -
          ink * ((hatch > 0.42 ? 47 : 0) * Math.min(1, slope) + (contour ? 28 : 0) + 13 * slope);
      }
      pixels[i] = color[0] + value;
      pixels[i + 1] = color[1] + value;
      pixels[i + 2] = color[2] + value * (sea ? 1 : 0.93);
    }
  pen.putImageData(image, 0, 0);
  g.save();
  g.resetTransform();
  g.globalAlpha *= load;
  g.drawImage(layer, left, top);
  g.restore();
}
