// Shape generators use an explicit local plate and artist-supplied pigments.
// Pass the result wherever a book accepts a Draw. No global style or project.
import type { Draw } from './paint.ts';
import { brush, type Point } from './brush.ts';

function plate(width: number, height: number, count: number) {
  if (
    ![width, height, count].every(Number.isFinite) ||
    width <= 0 ||
    height <= 0 ||
    height / width > 100 ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 256
  )
    throw Error('Invalid instrument dimensions or count');
}

export type Dyes = { dark: string; mid: string; light: string; accent: string };
export type Plate = { width: number; height: number; dyes: Dyes };
export function grove({ width: w, height: h, dyes: c }: Plate, count = 9): Draw {
  plate(w, h, count);
  return (g, r, detail) => {
    const { shape, drag } = brush(g, r);
    const trees = Array.from({ length: count }, () => [
      w * r(),
      h * (0.36 + 0.62 * r()),
      (r() - 0.5) * 0.23,
      0.07 + r() * 0.27,
    ]);
    trees.sort((a, b) => a[1] - b[1]);
    for (const [x, H, lean, t] of trees) {
      g.save();
      g.translate(x, h);
      g.rotate(lean);
      shape(c.dark, [
        [-H * 0.024, 0],
        [0, -H],
        [H * 0.031, 0],
      ]);
      for (let j = 0; j < 11; j++) {
        const y = H * (0.97 - j * 0.068),
          s = H * t * (0.06 + j * 0.053);
        shape(c.dark, [
          [0, -y - H * 0.1],
          [-s, -y + s * 0.7],
          [-s * 0.16, -y + s * 0.36],
          [s * 0.78, -y + s * 0.7],
          [s * 0.6, -y + s * 0.15],
        ]);
        drag(c.mid, -s, -y + s * 0.68, 0, -y - H * 0.036, s * 0.61);
        if (j % 3 === 0 && detail > 0.3) drag(c.light, -s * 0.86, -y + s * 0.53, -s * 0.2, -y, s * 0.23);
      }
      g.restore();
    }
  };
}

export function crags({ width: w, height: h, dyes: c }: Plate, spires = 6): Draw {
  plate(w, h, spires);
  return (g, r, d) => {
    const { broken, shape, drag } = brush(g, r);
    const peaks = Array.from({ length: spires }, (_, i) => [
      (i * w) / spires,
      h * (0.05 + 0.47 * r()),
      (w / spires) * (0.88 + 0.47 * r()),
    ]);
    for (const [x, y, s] of peaks) {
      const edge: Point[] = [
        [x - s * 0.29, h],
        [x + s * 0.1, y + h * 0.15],
        [x + s * 0.22, y],
        [x + s * 0.56, y + h * 0.02],
        [x + s * 0.82, y + h * 0.36],
        [x + s, h],
      ];
      const contour = edge.slice(1).flatMap((q, i) => broken(edge[i], q, 0.32, 4));
      shape(c.dark, [...contour, edge.at(-1)!]);
      shape(c.mid, [...contour.slice(0, 44), [x + s * 0.41, h], [x - s * 0.29, h]]);
      for (let i = 0; i < 14; i++) {
        const [u, v] = contour[Math.floor(r() * 45)];
        drag(i % 4 === 0 ? c.light : c.mid, u, v, u - s * 0.09, v + (h - v) * r(), s * 0.08 * (d + 0.5));
      }
    }
  };
}

export function cumulus({ width: w, height: h, dyes: c }: Plate, lobes = 12): Draw {
  plate(w, h, lobes);
  return (g, r, d) => {
    const { drag } = brush(g, r);
    const puffs = Array.from({ length: lobes }, (_, i) => {
      const t = (i + 0.5) / lobes;
      return [
        t * w,
        h * (0.7 - 0.35 * Math.sin(Math.PI * t) * r()),
        ((0.38 + r() * 0.6) * w) / Math.sqrt(lobes),
        h * (0.14 + 0.33 * Math.sin(Math.PI * t) * r()),
      ];
    });
    for (const [x, y, a, b] of puffs) {
      const tone = g.createLinearGradient(x, y - b, x, y + b);
      tone.addColorStop(0, c.light);
      tone.addColorStop(0.45, c.mid);
      tone.addColorStop(1, c.dark);
      g.fillStyle = tone;
      g.beginPath();
      g.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
      g.fill();
      for (let j = 0; j < 18; j++) {
        const t = r() * Math.PI,
          u = x + a * Math.cos(t),
          v = y - b * Math.sin(t);
        drag(c.light, u - a * 0.16, v, u + a * 0.25, v - b * 0.04, b * (0.01 + r() * 0.11) * d);
      }
    }
    for (let i = 0; i < 32; i++) {
      const x = r() * w,
        y = h * (0.68 + 0.26 * r());
      drag(i % 3 === 0 ? c.mid : c.dark, x, y, x + r() * w * 0.34, y - r() * h * 0.07, h * (0.01 + r() * 0.09));
    }
  };
}

export function skyline({ width: w, height: h, dyes: c }: Plate, count = 9): Draw {
  plate(w, h, count);
  return (g, r, d) => {
    const { shape } = brush(g, r);
    const blocks = Array.from({ length: count }, (_, i) => [
      (i * w) / count,
      h * (0.14 + 0.57 * r()),
      (w / count) * (0.83 + 0.64 * r()),
      r(),
    ]);
    for (const [x, y, s, roof] of blocks) {
      g.fillStyle = c.dark;
      g.fillRect(x, y, s, h - y);
      g.fillStyle = c.mid;
      g.fillRect(x, y, s * 0.7, h - y);
      const top = y * (0.2 + 0.64 * roof);
      shape(c.accent, [
        [x - s * 0.1, y + 1],
        [x + s * 0.36, top],
        [x + s * 1.07, y + 1],
      ]);
      shape(c.dark, [
        [x + s * 0.36, top],
        [x + s * 0.7, y],
        [x + s * 1.07, y],
      ]);
      g.fillStyle = c.light;
      g.fillRect(x, y, s * 0.046, h - y);
      for (let row = y + s * 0.15; row < h - s * 0.28; row += Math.max(s * 0.47, h / 80))
        for (let i = 0; i < 2; i++) {
          g.fillStyle = r() < 0.15 * d ? c.light : c.dark;
          g.fillRect(x + s * (i * 0.28 + 0.13), row, s * 0.135, s * 0.22);
        }
    }
  };
}

// Generate a single connected contour from radial lobes, with optional symmetry.
export function silhouette({ width: w, height: h, dyes: c }: Plate, symmetry = false, roughness = 0.6): Draw {
  plate(w, h, 1);
  return (g, r) => {
    const { shape } = brush(g, r);
    const n = 32,
      a = Array.from({ length: n }, () => r());
    const points: Point[] = a.map((v, i) => {
      const t = (i * Math.PI * 2) / n;
      const j = symmetry ? Math.min(i, n - i) : i;
      const f = (1 - roughness * 0.85 * (a[j] * 0.77 + a[(j + 1) % n] * 0.23)) * 0.5;
      return [w * (0.5 + Math.cos(t) * f), h * (0.5 + Math.sin(t) * f)];
    });
    shape(c.dark, points);
  };
}

// Seeded ink masses for silhouette hunting. Lobes share a spine, so the
// initial shape stays connected. Cutouts are confined to a separate path.
export function blot({ width: w, height: h, dyes: c }: Plate): Draw {
  plate(w, h, 1);
  return (g, r, d) => {
    const body = new Path2D(),
      cuts = new Path2D();
    const mirror = r() < 0.45,
      turn = (r() - 0.5) * 0.6,
      count = 4 + Math.floor(8 * r());
    const anchor = 0.37 + r() * 0.26,
      spread = 0.22 + r() * 0.24;
    body.ellipse(anchor, 0.48, spread, 0.09 + 0.13 * r(), turn, 0, Math.PI * 2);
    for (let i = 0; i < count; i++) {
      const x = anchor + (r() - 0.5) * spread * 1.45,
        y = 0.48 + (x - anchor) * Math.tan(turn);
      const dx = (r() - 0.43) * 0.64,
        dy = (0.13 + r() * 0.37) * (mirror || r() < 0.5 ? -1 : 1);
      const t = 0.035 + r() * 0.12,
        bend = (r() - 0.5) * 0.43,
        notch = r() > 0.5;
      for (const side of mirror ? [1, -1] : [1]) {
        const u = Math.min(0.97, Math.max(0.03, x + dx)),
          v = Math.min(0.96, Math.max(0.04, y + dy * side));
        // Consistent winding keeps overlaps solid under the nonzero fill rule.
        const dir = v < y ? 1 : -1;
        body.moveTo(x - t * dir, y);
        body.quadraticCurveTo((x + u) * 0.5 + bend - t * dir, v, u, v);
        body.bezierCurveTo(u + t * dir, v + (y - v) * 0.22, x + bend + t * dir, y, x + t * dir, y);
        body.closePath();
        if (notch) {
          const oval = new Path2D();
          oval.ellipse((x + u) * 0.5 + bend * 0.45, (y + v) * 0.5, t * 0.18, t * 0.33, turn, 0, Math.PI * 2);
          cuts.addPath(oval);
        }
      }
    }
    g.save();
    g.scale(w, h);
    g.fillStyle = c.dark;
    g.fill(body);
    g.clip(body);
    g.fillStyle = c.mid;
    for (let i = 0; i < 16; i++) {
      const x = r(),
        y = r() * 0.61;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + r() * 0.5, y - 0.24);
      g.lineTo(x + 0.1, y - 0.13);
      g.fill();
    }
    g.fillStyle = c.light;
    g.fill(cuts);
    if (d > 0.3) {
      g.fillStyle = c.accent;
      for (let i = 0; i < 6; i++)
        g.fillRect(anchor - 0.12 + i * 0.057, 0.44 + r() * 0.04, 0.024, 0.007 + r() * 0.035);
    }
    g.restore();
  };
}
