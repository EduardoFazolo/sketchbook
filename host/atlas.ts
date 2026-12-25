import type { Pen, Random } from './model.ts';
import type { Sample } from './marks.ts';
import type { Brush } from './bristles.ts';

export const mapTips = [
  'dip-pen',
  'engraving',
  'crosshatch',
  'stipple',
  'wash',
  'dry-brush',
  'calligraphy',
  'coast',
  'forest',
  'mountains',
  'river',
  'settlement',
  'relief',
  'sea',
] as const;
export const isMapTip = (tip: string) => mapTips.some((t) => t === tip);
export const mapControls = { density: 0.55, perspective: 0.6, ink: 0.5 };

// All symbols are drawn in local coordinates with the baseline at the origin.
// A rank of mountains or a grove is painted from back to front.
function symbol(g: Pen, tip: Brush['tip'], color: string, ink: number, r: Random, variation: number) {
  const dark = '#392e24',
    paper = '#e3d4ae';
  function line(d: string, width: number, fill?: string, stroke = dark) {
    const shape = new Path2D(d);
    if (fill) {
      g.fillStyle = fill;
      g.fill(shape);
    }
    if (width) {
      g.lineWidth = width * ink;
      g.strokeStyle = stroke;
      g.stroke(shape);
    }
  }
  if (tip === 'forest') {
    const x = (r() - 0.5) * variation * 10;
    if (r() < variation * 0.6) {
      line(
        'M-10 -8Q-16 -15 -10 -19Q-11 -26 -5 -25Q-1 -33 5 -26Q12 -26 10 -18Q15 -15 10 -9Q7 -4 0 -6Z',
        1.3,
        color,
      );
      line('M-8 -1h17 M0 1v-14l-4 -4 M0 -10l7 -9 M4 -8l7 -6 M3 -15l6 -8 M-7 -15l6 -7', 1.5);
      return;
    }
    line('M-8 0Q-1 3 10 0 M0 -7v10', 1.3);
    const top = 'M' + x + ' -31';
    line(top + ' L-6 -18 -3 -19 -9 -10 -5 -11 -11 -2 Q-3 1 11 -2 L6 -11 9 -10 3 -20 6 -18Z', 1.3, color);
    line(top + ' L1 -5 8 -3 4 -10 6 -9 2 -18 4 -17Z', 0, dark);
    line('M-1 -21l-3 6 M-1 -15l-5 6 M-2 -9l-5 5', 1.1, undefined, '#dfda8f');
  } else if (tip === 'mountains') {
    const x = (r() - 0.5) * variation * 26;
    const top = 'M' + x + ' -88';
    line('M-66 0L-48 -14 -43 -13 -29 -39 -23 -35 ' + x + ' -88 22 -47 26 -50 45 -19 52 -15 65 0', 2.5, paper);
    line(top + ' L22 -47 26 -50 45 -19 52 -15 63 0 19 -7 3 -19 14 -18 -3 -39 3 -41Z', 0, color);
    line(
      top +
        ' L3 -41 -3 -39 14 -18 4 -20 19 -6 M-48 -14l-6 12 M-23 -35l-9 20 11 -8 -16 21 M-5 -53l-8 24 M27 -41l12 19 M-2 -27l-8 15',
      1.7,
    );
    for (let k = 0; k < 17; k++) {
      const y = -63 + k * 3.5;
      const u = (y + 77) * 0.6 + 2 + (r() - 0.5) * 5 * variation;
      const len = 3 + Math.sin(k * 0.2) * 13;
      line('M' + u + ' ' + y + 'l' + -len + ' ' + len * 0.76, 1.05);
    }
    line('M-46 3l12 -2 M-25 1l13 -3 M21 3l12 1 M41 1l13 2 M-9 5l10 -2', 1.2);
  } else {
    function tower(x: number, y: number, h: number, w: number) {
      g.save();
      g.translate(x, y);
      line('M' + -w + ' 0v-' + h + 'h' + 2 * w + 'v' + h + 'Z', 2.5, paper);
      line('M1 -1v-' + (h - 2) + 'h' + (w - 2) + 'v' + (h - 2) + 'Z', 0, '#ba9165');
      line(
        'M' + (-w - 3) + ' ' + -h + 'l' + (w + 3) + ' ' + -1.65 * w + ' ' + (w + 3) + ' ' + 1.65 * w + 'Z',
        2.4,
        color,
      );
      line('M-2 ' + (6 - h) + 'v6', 3);
      g.restore();
    }
    if (r() < variation * 0.52) {
      tower(-4, -8, 50, 14);
      tower(18, -2, 23, 9);
      line('M-32 1v-24l14 -13 12 13v24Z', 2, paper);
      line('M-38 -22l20 -18 18 18Z', 2, color);
      line('M-21 0v-13h6v13Z M-39 3h80', 2, dark);
      return;
    }
    tower(-1, -6, 45, 13);
    line('M-1 -71v-18l22 5 -22 6', 1.8, color);
    tower(-29, -2, 22 + r() * 10 * variation, 9);
    tower(27, -2, 23 + r() * 12 * variation, 9);
    line('M-23 1v-19h6v5h7v-5h6v5h8v-5h7v5h7v-5h4V1Z', 2.1, paper);
    line('M-5 0v-6q5 -10 10 0v6Z', 1, dark);
    line('M-47 3 Q0 -1 47 3 M-27 7h25 M16 7h12', 2.3);
  }
}

export function atlasStroke(g: Pen, path: Sample[], width: number, color: string, b: Brush, rand: Random) {
  if (!path.length || width <= 0 || b.load === 0) return;
  const { tip, load = 0.94, dry = 0.18, variation = 0.32, density = 0.55, perspective = 0.6, ink = 0.5 } = b;
  const weight = 0.42 + ink * 1.16,
    spacing = 0.45 + density,
    wobble = () => variation * (rand() * 2 - 1);
  const alpha = g.globalAlpha * load;
  const end = path.length - 1;
  const closed = end >= 3 && Math.hypot(path[0][0] - path[end][0], path[0][1] - path[end][1]) < 0.5;
  let length = 0,
    area = 0;
  const dist = path.map(([x, y], i) => {
    const [a, c] = path[Math.max(0, i - 1)];
    area += a * y - x * c;
    return (length += Math.hypot(x - a, y - c));
  });
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = g.fillStyle = color;
  g.globalAlpha = alpha;
  // Sample by distance so a longer list of pointer events does not darken the line.
  function walk(
    step: number,
    draw: (x: number, y: number, nx: number, ny: number, t: number, p: number) => void,
  ) {
    let i = 0;
    const count = length ? Math.max(1, Math.min(8192, Math.ceil(length / Math.max(0.35, step)))) : 0;
    for (let k = 0; k <= count; k++) {
      const t = count ? k / count : 0.5,
        at = length * t;
      while (i < end - 1 && dist[i + 1] < at) i++;
      const [x, y, p = 0.62] = path[i],
        [a, c, q = 0.62] = path[i + 1] ?? path[i];
      const l = dist[i + 1] - dist[i] || 1,
        s = (at - dist[i]) / l;
      draw(x + (a - x) * s, y + (c - y) * s, (y - c) / l, (a - x) / l, t, p + (q - p) * s);
    }
  }
  function ribbon(radius: (t: number, p: number, x: number, y: number) => number, offset = 0) {
    const right: number[] = [];
    g.beginPath();
    walk(2, (x, y, nx, ny, t, p) => {
      const d = radius(t, p, nx, ny);
      g.lineTo(x + nx * (offset - d), y + ny * (offset - d));
      right.push(x + nx * (offset + d), y + ny * (offset + d));
    });
    for (let i = right.length - 2; i >= 0; i -= 2) g.lineTo(right[i], right[i + 1]);
    g.closePath();
    g.fill();
  }
  function marks() {
    if (tip === 'forest' || tip === 'mountains' || tip === 'settlement') {
      const tree = tip === 'forest',
        base = tree ? 31 : 88;
      const step = Math.max(2, (width * (tree ? 0.49 : 1.16)) / spacing);
      const points: number[][] = [];
      if (closed && tree) {
        // Even-odd scan lines keep the tree roots inside concave boundaries.
        let min = Infinity,
          max = -Infinity;
        for (const [, y] of path) {
          min = Math.min(min, y);
          max = Math.max(max, y);
        }
        const dy = Math.max(2, step * 0.83, (max - min) / 1024);
        for (let y = min + dy * 0.5; y < max && points.length < 4096; y += dy) {
          const hits: number[] = [];
          for (let i = 1; i <= end; i++) {
            const [x1, y1] = path[i - 1],
              [x2, y2] = path[i];
            if (y1 > y !== y2 > y) hits.push(x1 + ((x2 - x1) * (y - y1)) / (y2 - y1));
          }
          hits.sort((a, b) => a - b);
          for (let i = 1; i < hits.length; i += 2)
            for (
              let x = hits[i - 1] + step * (0.5 + wobble() * 0.44);
              x < hits[i] && points.length < 4096;
              x += step * (1 + wobble() * 0.36)
            )
              points.push([x, y]);
        }
      } else if (length < step * 0.65) points.push([path[0][0], path[0][1]]);
      else walk(step, (x, y) => points.push([x, y + width * wobble() * 0.18]));
      points.sort((a, b) => a[1] - b[1]);
      for (const [x, y] of points) {
        const s = (width / base) * (1 + wobble() * 0.45);
        g.save();
        g.translate(x, y);
        g.scale(s, s * (0.55 + 0.75 * perspective));
        g.rotate(0.07 * wobble());
        symbol(g, tip, color, weight, rand, variation);
        g.restore();
      }
      return;
    }
    if (!length) {
      g.beginPath();
      g.arc(path[0][0], path[0][1], width * 0.35, 0, 2 * Math.PI);
      g.fill();
      return;
    }
    if (tip === 'coast') {
      const side = closed && area < 0 ? 1 : -1;
      const count = Math.round(1 + 5 * density);
      for (let pass = count; pass >= 0; pass--) {
        g.lineWidth = weight * (pass ? 0.94 : 2.45);
        g.globalAlpha = alpha * (pass ? 0.68 * (1 - pass / (count + 1)) + 0.09 : 1);
        g.beginPath();
        // Average normals across neighboring points at larger offsets.
        const span = pass * 2;
        for (let i = 0; i <= end; i++) {
          const index = (k: number) => (closed ? ((k % end) + end) % end : Math.max(0, Math.min(k, end)));
          const a = path[index(i - span - 1)],
            z = path[index(i + span + 1)];
          const dx = z[0] - a[0],
            dy = z[1] - a[1],
            s = (side * pass * width) / count / (Math.hypot(dx, dy) || 1);
          const pt = path[i],
            u = pt[0] - dy * s + wobble() * 0.55,
            v = pt[1] + dx * s + wobble() * 0.55;
          if (!i || (pass && rand() < dry * 0.13)) g.moveTo(u, v);
          else g.lineTo(u, v);
        }
        g.stroke();
      }
    } else if (tip === 'river') {
      // The last sample is the mouth. Attach small tributaries on alternate banks.
      ribbon((t) => width * (0.06 + 0.44 * t ** 1.4) * (1 + wobble() * 0.07) * weight);
      const branches = Math.min(Math.floor(5 * density), Math.floor(length / Math.max(24, width * 7)));
      let branch = 0;
      walk(3, (x, y, nx, ny, t) => {
        if (branch >= branches || t < (branch + 1) / (branches + 1)) return;
        const side = branch++ % 2 ? 1 : -1;
        const h = Math.min(length * 0.24, width * 7) * (1 + wobble() * 0.5);
        g.lineWidth = width * (0.06 + 0.12 * t) * weight;
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(
          x - ny * h * 0.7,
          y + nx * h * 0.7,
          x + nx * side * h,
          y + ny * side * h,
          x + (nx * side - ny) * h,
          y + (ny * side + nx) * h,
        );
        g.stroke();
      });
    } else if (tip === 'stipple' || tip === 'engraving' || tip === 'crosshatch') {
      const dots = tip === 'stipple';
      for (let k = 0; k < (tip === 'crosshatch' ? 2 : 1); k++) {
        g.beginPath();
        walk(dots ? 1 / spacing : Math.max(2.6, width * 0.11) / spacing, (x, y, nx, ny) => {
          if (dots) {
            const a = rand() * Math.PI * 2,
              d = width * Math.sqrt(rand()) * 0.5;
            const u = x + Math.cos(a) * d,
              v = y + Math.sin(a) * d,
              R = (0.48 + rand() * 1.08) * weight;
            g.moveTo(u + R, v);
            g.arc(u, v, R, 0, Math.PI * 2);
          } else {
            const d = width * 0.5 * (1 + wobble() * 0.29),
              slant = k ? -0.64 : 0.64;
            const a = d * (nx + ny * slant),
              c = d * (ny - nx * slant);
            g.moveTo(x - a, y - c);
            g.quadraticCurveTo(x + nx * d * 0.3, y + ny * d * 0.3, x + a, y + c);
          }
        });
        g.lineWidth = weight * (1 + wobble() * 0.1);
        if (dots) g.fill();
        else g.stroke();
      }
    } else if (tip === 'wash' || tip === 'dry-brush') {
      const wet = tip === 'wash';
      const layers = wet ? 7 : Math.round(spacing * 19);
      for (let j = 0; j < layers; j++) {
        g.globalAlpha = alpha * (wet ? 0.095 : 0.48) * (1 - dry * 0.65) * (1 + wobble() * 0.3);
        const offset = wet ? 0 : width * (rand() - 0.5);
        let drift = 0;
        ribbon((t) => {
          drift = 0.88 * drift + 0.09 * wobble();
          return (
            width *
            Math.min(1, 0.12 + Math.min(t, 1 - t) * 9) *
            (wet ? 0.27 + j * 0.043 + drift : (0.008 + rand() * 0.034) * (1 - dry * 0.84))
          );
        }, offset);
      }
    } else {
      ribbon(
        (t, p, nx, ny) =>
          width *
          weight *
          (1 + wobble() * 0.095) *
          (tip === 'calligraphy'
            ? 0.07 + 0.48 * Math.abs(0.81 * nx - 0.59 * ny)
            : (0.24 + p * 0.42) * Math.min(1, 0.28 + Math.min(t, 1 - t) * 11)),
      );
    }
  }
  marks();
  g.restore();
}

// A paper wash beneath the ink. Keep the strongest stains at the sheet edges.
export function parchment(g: Pen, grain: number, rand: Random) {
  const w = g.canvas.width,
    h = g.canvas.height;
  const image = g.getImageData(0, 0, w, h),
    pixels = image.data;
  function field(span: number) {
    const cols = Math.ceil(w / span) + 2;
    const f = Float32Array.from({ length: cols * (Math.ceil(h / span) + 2) }, () => rand() - 0.5);
    return (x: number, y: number) => {
      const u = x / span,
        v = y / span,
        i = Math.floor(u) + Math.floor(v) * cols,
        a = u % 1,
        b = v % 1;
      return (1 - b) * ((1 - a) * f[i] + a * f[i + 1]) + b * ((1 - a) * f[i + cols] + a * f[i + cols + 1]);
    };
  }
  const large = field(w / 11),
    cloud = field(w / 47),
    fibers = field(w / 390);
  const margin = Math.min(w, h) * 0.09;
  for (let y = 0, k = 0; y < h; y++)
    for (let x = 0; x < w; x++, k += 4) {
      const edge = Math.max(0, 1 - Math.min(x, y, w - 1 - x, h - 1 - y) / margin);
      const noise =
        grain *
        ((rand() - 0.5) * 21 + fibers(x, y) * 17 + cloud(x, y) * 15 + large(x, y) * 24 - edge ** 2 * 56);
      const r = pixels[k],
        b = pixels[k + 2],
        light = (r + pixels[k + 1] + b) / 765;
      pixels[k] = r * 0.95 + 10 + noise;
      pixels[k + 1] = pixels[k + 1] * 0.92 + 8 + noise;
      pixels[k + 2] = b * 0.84 + 9 + noise * (0.8 + 0.55 * light);
    }
  g.putImageData(image, 0, 0);
}
