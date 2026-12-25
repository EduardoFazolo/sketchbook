import { betweenCurves, type Nib, type Cubic } from './satsuei.ts';
import type { Random } from './model.ts';

// Bundle of strokes between two independent guides. The guides may cross.
export function fibers(
  p: Nib,
  r: Random,
  a: Cubic,
  b: Cubic,
  count: number,
  colors: string[],
  width: number,
) {
  for (let i = 0; i < count; i++) {
    const u = (i + r()) / count;
    const c = betweenCurves(a, b, u);
    c[1][0] += (r() - 0.5) * 16;
    c[2][0] += (r() - 0.5) * 14;
    const w = width * (0.22 + r() * 0.95);
    p.stroke(colors[Math.floor(r() * colors.length)], c, 0, w * 0.5, w, w * 0.68, 0);
  }
}
// Upper-lid occlusion, limbal ring, pupil, caustic, catchlights.
// Caller clips to its own eyelid drawing and can mirror the coordinate system.
export function iris(
  p: Nib,
  r: Random,
  at: [number, number],
  radii: [number, number],
  palette: { edge: string; top: string; mid: string; low: string; flare: string; spark: string },
  shine: number,
  side: number,
) {
  const { g, oval, ramp, stroke, fill, haze } = p;
  const { edge, top, mid, low, flare, spark } = palette;
  g.save();
  g.translate(...at);
  g.scale(radii[0] / 40, radii[1] / 44);
  oval(edge, 0, 0, 40, 44);
  oval(ramp(0, -31, 0, 37, top, mid, low), 0, -0.5, 36.5, 41);
  g.save();
  g.beginPath();
  g.ellipse(0, 0, 36, 41, 0, 0, Math.PI * 2);
  g.clip();
  haze(flare + 'c0', 1, 36, 41, 26);
  for (let i = 0; i < 44; i++) {
    const a = r() * Math.PI * 2,
      u = Math.cos(a),
      v = Math.sin(a),
      t = 12 + 15 * r();
    stroke(
      i % 3 === 0 ? flare + '65' : edge + '6a',
      [
        [t * u, t * v],
        [25 * u, 28 * v],
        [31 * u, 33 * v],
        [37 * u, 40 * v],
      ],
      0,
      1 + r() * 4,
      0,
    );
  }
  oval(edge, 0, -4, 12, 22);
  fill(top + 'b0', 'M-44 -45H45V8Q15 -3 10 6L3 0Q-22 -6 -44 16Z');
  if (shine > 0) {
    g.save();
    g.globalAlpha = Math.min(1, shine);
    fill(flare, 'M-34 28Q-21 25 -18 18L-14 29L-9 26L-6 33L1 23L5 31L11 28L14 30L24 19L29 29L20 39H-27Z');
    stroke(
      spark,
      [
        [-26, 34],
        [-9, 43],
        [10, 39],
        [25, 32],
      ],
      0,
      3,
      1,
      0,
    );
    g.globalCompositeOperation = 'screen';
    haze(flare, 2, 38, 33 * shine, 12 * shine);
    g.restore();
  }
  g.restore();
  if (shine > 0) {
    g.scale(side, 1);
    g.globalAlpha = Math.min(1, shine);
    oval(spark, -18, -12, 4.9 * shine, 3.7 * shine, -0.48);
    oval(spark, -10, -17, 1.6 * shine);
    oval(spark, 24, 10, 1.7 * shine);
    oval(flare + 'cc', 17, -21, 5.5, 1.6, -0.42);
  }
  g.restore();
}
