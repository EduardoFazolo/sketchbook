// Two-dimensional cel photography. Every mask comes from the live drawing.
import type { Pen } from './model.ts';
export type Point = [number, number];
export type Cubic = [Point, Point, Point, Point];
export type Paint = string | CanvasGradient;
export type Stage = 'lines' | 'flats' | 'light' | 'finish';
export interface Exposure {
  stage: Stage;
  rim: number;
  direction: number; // radians, towards the light
  glow: number;
  diffusion: number;
}
export function mix(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
export function betweenCurves(a: Cubic, b: Cubic, t: number): Cubic {
  return a.map(([x, y], i) => [mix(x, b[i][0], t), mix(y, b[i][1], t)]) as Cubic;
}
export function point(c: Cubic, t: number): Point {
  const u = 1 - t;
  const axis = (i: number) =>
    u * u * u * c[0][i] + 3 * u * u * t * c[1][i] + 3 * u * t * t * c[2][i] + t * t * t * c[3][i];
  return [axis(0), axis(1)];
}
// Sample a pressure envelope in drawing units. Build a continuous ribbon so
// transparent ink never accumulates dark knots at the joins.
export function ribbon(c: Cubic, pressure: number[], steps = 32): Point[] {
  if (pressure.length < 2 || steps < 2 || !Number.isInteger(steps))
    throw Error('Ribbon requires two widths and at least two intervals');
  const sides: [Point[], Point[]] = [[], []];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      [x, y] = point(c, t),
      a = point(c, Math.max(0, t - 0.001)),
      b = point(c, Math.min(1, t + 0.001));
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      u = t * (pressure.length - 1),
      k = Math.min(Math.floor(u), pressure.length - 2);
    const r = (mix(pressure[k], pressure[k + 1], u - k) * 0.5) / (Math.hypot(dx, dy) || 1);
    sides[0].push([x - dy * r, y + dx * r]);
    sides[1].push([x + dy * r, y - dx * r]);
  }
  return sides[0].concat(sides[1].reverse());
}
export function nib(g: Pen) {
  function fill(c: Paint, d: string | Path2D) {
    g.fillStyle = c;
    g.fill(typeof d === 'string' ? new Path2D(d) : d);
  }
  function line(c: Paint, w: number, d: string) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.stroke(new Path2D(d));
  }
  function oval(c: Paint, x: number, y: number, rx: number, ry = rx, angle = 0) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    g.fill();
  }
  function clip(d: string, fn: () => void) {
    g.save();
    g.clip(new Path2D(d));
    fn();
    g.restore();
  }
  function stroke(c: Paint, curve: Cubic, ...pressure: number[]) {
    const path = new Path2D();
    for (const [x, y] of ribbon(curve, pressure)) path.lineTo(x, y);
    path.closePath();
    fill(c, path);
  }
  function ramp(x: number, y: number, u: number, v: number, ...colors: string[]) {
    const grad = g.createLinearGradient(x, y, u, v);
    colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c));
    return grad;
  }
  function haze(c: string, x: number, y: number, w: number, h: number) {
    g.save();
    g.translate(x, y);
    g.scale(w, h);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, c);
    gr.addColorStop(1, 'transparent');
    oval(gr, 0, 0, 1);
    g.restore();
  }
  return { g, fill, line, oval, clip, stroke, ramp, haze };
}
export type Nib = ReturnType<typeof nib>;
function surface(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d')!;
}
export function weights(value: number, threshold: number) {
  const u = Math.max(0, Math.min(1, (value - threshold) / (1 - threshold)));
  return u * u * (3 - 2 * u);
}
export function photography(target: Pen, width: number, height: number, ex: Exposure) {
  const { a, b, c, d, e, f } = target.getTransform();
  const scale = Math.hypot(a, b);
  const w = Math.ceil(width * scale),
    h = Math.ceil(height * scale);
  const buffer = surface(w, h),
    mask = surface(w, h);
  const lit = ex.stage === 'light' || ex.stage === 'finish',
    pencil = ex.stage === 'lines';
  const output = surface(w, h);
  function layer(
    name: string,
    draw: (pen: Nib) => void,
    rim?: { width: number; color: string; opacity?: number },
    solo?: string,
    cast?: { receiver: string; offset: Point; blur: number; color: string },
  ) {
    if (solo && solo !== name) return;
    buffer.resetTransform();
    buffer.clearRect(0, 0, w, h);
    buffer.save();
    buffer.scale(scale, scale);
    draw(nib(buffer));
    buffer.restore();
    if (cast && !solo && !pencil) {
      // A cast shadow has a receiver in drawing coordinates. Reuse the layer's
      // alpha so moving an individual lock also moves its shadow.
      mask.clearRect(0, 0, w, h);
      mask.save();
      mask.filter = 'blur(' + cast.blur * scale + 'px)';
      mask.drawImage(buffer.canvas, cast.offset[0] * scale, cast.offset[1] * scale);
      mask.restore();
      mask.save();
      mask.globalCompositeOperation = 'source-in';
      mask.fillStyle = cast.color;
      mask.fillRect(0, 0, w, h);
      mask.restore();
      output.save();
      output.scale(scale, scale);
      output.clip(new Path2D(cast.receiver));
      output.resetTransform();
      output.drawImage(mask.canvas, 0, 0);
      output.restore();
    }
    if (lit && rim && ex.rim > 0) {
      // Remove a shifted copy of the silhouette. A locally authored hair highlight
      // can still be wider, split or interrupted inside this boundary.
      mask.clearRect(0, 0, w, h);
      mask.drawImage(buffer.canvas, 0, 0);
      mask.save();
      mask.globalCompositeOperation = 'destination-out';
      const r = scale * rim.width * ex.rim;
      const dx = -r * Math.cos(ex.direction),
        dy = -r * Math.sin(ex.direction);
      // Extend the cut edges beyond the frame so the crop never casts a rim.
      mask.drawImage(buffer.canvas, dx, dy);
      if (dy !== 0)
        mask.drawImage(
          buffer.canvas,
          0,
          dy > 0 ? 0 : h - 1,
          w,
          1,
          dx,
          dy > 0 ? -1 : h + dy,
          w,
          Math.abs(dy) + 1,
        );
      if (dx !== 0)
        mask.drawImage(
          buffer.canvas,
          dx > 0 ? 0 : w - 1,
          0,
          1,
          h,
          dx > 0 ? -1 : w + dx,
          dy,
          Math.abs(dx) + 1,
          h,
        );
      if (dx && dy) mask.fillRect(dx > 0 ? 0 : w + dx, dy > 0 ? 0 : h + dy, Math.abs(dx), Math.abs(dy));
      mask.globalCompositeOperation = 'source-in';
      mask.fillStyle = rim.color;
      mask.fillRect(0, 0, w, h);
      mask.restore();
      buffer.save();
      buffer.globalCompositeOperation = 'source-atop';
      buffer.globalAlpha = Math.min(1, ex.rim * (rim.opacity ?? 1));
      buffer.drawImage(mask.canvas, 0, 0);
      buffer.restore();
    }
    output.drawImage(buffer.canvas, 0, 0);
  }
  function expose() {
    if (ex.stage === 'finish') {
      // Diffuse the ink slightly before extracting just the brightest highlights.
      // Keep this separate from broad airlight and from the painted shadow colors.
      if (ex.diffusion > 0) {
        buffer.clearRect(0, 0, w, h);
        buffer.drawImage(output.canvas, 0, 0);
        output.save();
        output.filter = 'blur(' + scale * ex.diffusion + 'px)';
        output.globalAlpha = 0.64;
        output.drawImage(buffer.canvas, 0, 0);
        output.restore();
      }
      if (ex.glow > 0) {
        const small = surface(Math.ceil(w / 3), Math.ceil(h / 3)),
          sw = small.canvas.width,
          sh = small.canvas.height;
        small.drawImage(output.canvas, 0, 0, sw, sh);
        const pixels = small.getImageData(0, 0, sw, sh),
          p = pixels.data;
        for (let i = 0; i < p.length; i += 4) {
          const intensity = (Math.max(p[i], p[i + 1], p[i + 2]) * 0.62 + p[i + 1] * 0.38) / 255;
          p[i + 3] = Math.round(p[i + 3] * weights(intensity, 0.48));
        }
        small.putImageData(pixels, 0, 0);
        output.save();
        output.globalCompositeOperation = 'screen';
        for (const [sigma, alpha] of [
          [5, 0.44],
          [25, 0.33],
          [70, 0.19],
        ]) {
          output.globalAlpha = Math.min(1, alpha * ex.glow);
          output.filter = 'blur(' + sigma * scale + 'px)';
          output.drawImage(small.canvas, 0, 0, w, h);
        }
        output.restore();
      }
    }
    target.save();
    target.setTransform(a / scale, b / scale, c / scale, d / scale, e, f);
    target.drawImage(output.canvas, 0, 0);
    target.restore();
  }
  return { layer, expose, lit, pencil };
}
