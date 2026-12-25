import type { Mark, Sample } from './marks.ts';

// Average by distance, not event count. Resize the window without changing
// the end points. A running sum keeps the work linear even for long strokes.
function soften(input: number[], radius: number): number[] {
  if (radius <= 0) return input;
  const prefix = [0];
  for (const v of input) prefix.push(prefix[prefix.length - 1] + v);
  return input.map((v, i) => {
    const r = Math.min(radius, i, input.length - 1 - i);
    return r ? (prefix[i + r + 1] - prefix[i - r]) / (2 * r + 1) : v;
  });
}

export function trace(mark: Mark): Sample[] {
  const { path, smoothing = 0, dynamics = 0, times } = mark;
  if ((!smoothing && !dynamics) || path.length < 2) return path;
  const distances = [0];
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i - 1];
    distances.push(distances[i - 1] + Math.hypot(path[i][0] - x, path[i][1] - y));
  }
  const length = distances.at(-1)!;
  if (length < 1) return path;
  // Include the original vertices so that even a sparse scripted zigzag
  // stays exact with smoothing off and dynamics on.
  const count = Math.min(2000, Math.max(2, Math.ceil(length / 2)));
  const step = length / count;
  const xs: number[] = [],
    ys: number[] = [],
    pressures: number[] = [],
    ticks: number[] = [];
  let j = 1;
  for (let i = 0; i <= count; i++) {
    const at = i === count ? length : i * step;
    while (j < path.length - 1 && distances[j] <= at) j++;
    const span = distances[j] - distances[j - 1];
    const t = span ? (at - distances[j - 1]) / span : 1;
    const a = path[j - 1],
      b = path[j];
    const mix = (x: number, y: number) => x + (y - x) * t;
    xs.push(mix(a[0], b[0]));
    ys.push(mix(a[1], b[1]));
    pressures.push(mix(a[2] ?? 0.72, b[2] ?? 0.72));
    if (times) ticks.push(mix(times[j - 1], times[j]));
  }
  const strength = smoothing / 100;
  const radius = Math.min(count * 0.23, ((2 + 28 * strength) * strength) / step);
  // Interpolate adjacent windows, so the slider has no integer steps.
  const curve = (values: number[]) => {
    if (!radius) return values;
    const low = Math.floor(radius);
    const pass = (n: number) => soften(soften(values, n), n);
    const fine = pass(low),
      coarse = pass(low + 1);
    return fine.map((v, i) => v + (coarse[i] - v) * (radius - low));
  };
  const x = curve(xs),
    y = curve(ys);
  const speedWindow = Math.max(1, Math.round(10 / step));
  const pressure = soften(pressures, speedWindow);
  const amount = dynamics / 100;
  const taper = Math.min(length * 0.33, Math.max(12, mark.size * 2.2));
  const guided = xs.map((_, i): Sample => {
    let p = pressures[i];
    if (amount) {
      const lo = Math.max(0, i - speedWindow),
        hi = Math.min(count, i + speedWindow);
      const speed = times ? (step * (hi - lo)) / Math.max(1, ticks[hi] - ticks[lo]) : 0;
      const weight = times ? 0.04 + 0.96 / (1 + 1.7 * speed * speed) : pressure[i];
      const edge = Math.min(1, (step * Math.min(i, count - i)) / taper);
      const profile = weight * edge * (2 - edge);
      p += (profile - p) * amount;
    }
    return [x[i], y[i], p];
  });
  // Restore each sharp vertex between samples, without double-stamping a point.
  if (!smoothing) {
    const result: Sample[] = [];
    let i = 1;
    for (let k = 0; k < count; k++) {
      result.push(guided[k]);
      while (i < path.length - 1 && distances[i] < (k + 1) * step) {
        const part = distances[i] / step - k;
        if (part > 1e-6 && distances[i] > distances[i - 1]) {
          const p = guided[k][2]!,
            q = guided[k + 1][2]!;
          result.push([path[i][0], path[i][1], p + (q - p) * part]);
        }
        i++;
      }
    }
    result.push(guided[count]);
    return result;
  }
  return guided;
}
