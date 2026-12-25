import { corners, type Block, type Perspective, type Point } from './perspective.ts';

export type Axis = 'x' | 'z' | 'up';
// Orthogonally project a pointer sample onto the ruler through the first mark.
export function snap(p: Perspective, axis: Axis, origin: Point, point: Point): Point {
  const [x, y] = origin,
    v = p.vanishing[axis];
  const dx = v ? v[0] - x : axis === 'up' ? 0 : 1,
    dy = v ? v[1] - y : axis === 'up' ? 1 : 0;
  const len = dx * dx + dy * dy;
  if (len < 1e-10) return point;
  const t = ((point[0] - x) * dx + (point[1] - y) * dy) / len;
  return [x + t * dx, y + t * dy];
}
// Review overlay only. Keep all guides out of the rendered frame and its histogram.
export function guides(
  g: CanvasRenderingContext2D,
  p: Perspective,
  blocks: Block[] = [],
  grid = true,
  step = 0,
) {
  g.save();
  const { width: w, height: h } = p;
  g.scale(g.canvas.width / w, g.canvas.height / h);
  const unit = w / 1000;
  function line(a: Point, b: Point, color: string, weight = 1) {
    g.beginPath();
    g.moveTo(...a);
    g.lineTo(...b);
    g.lineWidth = (weight + 1.7) * unit;
    g.strokeStyle = '#00112454';
    g.stroke();
    g.lineWidth = weight * unit;
    g.strokeStyle = color;
    g.stroke();
  }
  if (grid) {
    const reach = 2 * Math.hypot(w, h);
    for (const [axis, color] of [
      ['x', '#ffbc7bab'],
      ['z', '#7ceaffb8'],
      ['up', '#ffffff6b'],
    ] as const) {
      const v = p.vanishing[axis];
      for (let i = 0; i <= 10; i++) {
        const x = axis === 'up' ? (w * i) / 10 : v && v[0] > w / 2 ? 0 : w,
          y = axis === 'up' ? h / 2 : (h * i) / 10;
        const dx = v ? v[0] - x : axis === 'up' ? 0 : 1,
          dy = v ? v[1] - y : axis === 'up' ? 1 : 0;
        const n = Math.hypot(dx, dy);
        if (n < 0.001) continue;
        line(
          [x - (reach * dx) / n, y - (reach * dy) / n],
          [x + (reach * dx) / n, y + (reach * dy) / n],
          color,
          0.86,
        );
      }
      if (v) {
        g.fillStyle = color;
        g.beginPath();
        g.arc(...v, 5 * unit, 0, Math.PI * 2);
        g.fill();
      }
    }
    line([0, p.horizon], [w, p.horizon], '#ffee84', 1.6);
  }
  if (step > 0) {
    // Equal squares on the floor. Each row gets narrower as it approaches the horizon.
    const x = step * Math.round(p.camera.x / step),
      z = step * Math.round(p.camera.z / step);
    const extent = step * 36;
    for (let i = -36; i <= 36; i++) {
      const u = x + i * step,
        v = z + i * step;
      const alongX = p.clip(
        [
          [x - extent, v, 0],
          [x + extent, v, 0],
        ],
        false,
      );
      const alongZ = p.clip(
        [
          [u, z - extent, 0],
          [u, z + extent, 0],
        ],
        false,
      );
      const weight = i % 4 === 0 ? 1.4 : 0.72;
      if (alongX.length === 2) line(alongX[0], alongX[1], '#ffbd7bcb', weight);
      if (alongZ.length === 2) line(alongZ[0], alongZ[1], '#7ceaffcb', weight);
    }
  }
  for (const block of blocks) {
    const pts = corners(block);
    for (let i = 0; i < 8; i++) {
      for (const j of [i % 4 === 3 ? i - 3 : i + 1, ...(i < 4 ? [i + 4] : [])]) {
        const seg = p.clip([pts[i], pts[j]], false);
        if (seg.length === 2)
          line(seg[0], seg[1], j === i + 4 ? '#fffffff0' : i % 2 ? '#85efff' : '#ffb872', 1.45);
      }
    }
  }
  g.restore();
}
