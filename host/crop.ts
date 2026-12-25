// Decide which strokes a cropped still needs. Painting keeps the full page and its
// coordinates, so a crop matches the same area of the finished picture exactly.
export type Box = [left: number, top: number, right: number, bottom: number];
export const grow = ([l, t, r, b]: Box, by: number): Box => [l - by, t - by, r + by, b + by];

// Control points enclose the curve. Relative, smooth and arc commands need sampling instead.
export function hull(d: string): Box | undefined {
  if (!/^\s*M/.test(d) || /[^MLHVCQZe\d\s.,+-]/.test(d)) return;
  const box: Box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [, command, rest] of d.matchAll(/([MLHVCQZ])([^MLHVCQZ]*)/g)) {
    const v = rest.match(/[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/g) ?? [];
    const single = command === 'H' || command === 'V';
    const count = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, Z: 0 }[command]!;
    // Leave a malformed path to the sampler, which explains the mistake.
    if (count ? !v.length || v.length % count : v.length) return;
    v.forEach((n, i) => {
      const axis = single ? (command === 'H' ? 0 : 1) : i % 2;
      box[axis] = Math.min(box[axis], +n);
      box[axis + 2] = Math.max(box[axis + 2], +n);
    });
  }
  return box[0] <= box[2] && box[1] <= box[3] ? box : undefined;
}

export function around(path: readonly (readonly [number, number, number?])[]): Box {
  const box: Box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of path) {
    box[0] = Math.min(box[0], x);
    box[1] = Math.min(box[1], y);
    box[2] = Math.max(box[2], x);
    box[3] = Math.max(box[3], y);
  }
  return box;
}

// Areas whose pixels must be right, in coarse cells. Rounding outward only keeps extra strokes.
export function area(width: number, height: number) {
  const n = 64,
    cells = new Uint8Array(n * n);
  const span = ([l, t, r, b]: Box) => [
    Math.max(0, Math.floor((l / width) * n)),
    Math.max(0, Math.floor((t / height) * n)),
    Math.min(n - 1, Math.floor((r / width) * n)),
    Math.min(n - 1, Math.floor((b / height) * n)),
  ];
  return {
    add(box: Box) {
      const [l, t, r, b] = span(box);
      for (let y = t; y <= b; y++) for (let x = l; x <= r; x++) cells[y * n + x] = 1;
    },
    touches(box: Box) {
      if (!box.every(Number.isFinite)) return true;
      const [l, t, r, b] = span(box);
      for (let y = t; y <= b; y++) for (let x = l; x <= r; x++) if (cells[y * n + x]) return true;
      return false;
    },
  };
}
