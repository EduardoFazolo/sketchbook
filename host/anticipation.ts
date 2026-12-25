// Sparse contact-relative drawing charts. Give the pelvis, chest and extremities
// their own keys so that one can reverse while the next is still loading.
export function landmarks(...keys: number[][]) {
  const size = keys[0]?.length;
  if (
    !size ||
    size < 2 ||
    keys.length < 2 ||
    keys.some(
      (row, i) => row.length !== size || !row.every(Number.isFinite) || (i > 0 && row[0] <= keys[i - 1][0]),
    )
  )
    throw Error('Landmarks need matching channels at increasing times');
  const slope = (i: number, j: number) => (keys[i + 1][j] - keys[i][j]) / (keys[i + 1][0] - keys[i][0]);
  const tangent = keys.map((row, i) =>
    row.map((_, j) => {
      if (!i || i === keys.length - 1) return 0;
      const l = slope(i - 1, j),
        r = slope(i, j);
      return l * r > 0 ? (2 * l * r) / (l + r) : 0;
    }),
  );
  return (t: number) => {
    if (!Number.isFinite(t)) throw Error('Invalid exposure');
    const b = keys.findIndex((row) => row[0] >= t);
    if (b < 1) return keys[b === 0 ? 0 : keys.length - 1].slice(1);
    const a = b - 1,
      span = keys[b][0] - keys[a][0],
      u = (t - keys[a][0]) / span,
      v = 1 - u;
    return keys[a].slice(1).map((x, c) => {
      const j = c + 1;
      return (
        x * v * v * (1 + 2 * u) +
        keys[b][j] * u * u * (1 + 2 * v) +
        span * u * v * (tangent[a][j] * v - tangent[b][j] * u)
      );
    });
  };
}
export type XY = [number, number];
export function bend(root: XY, tip: XY, upper: number, lower: number, side: 1 | -1): XY {
  const x = tip[0] - root[0],
    y = tip[1] - root[1],
    d = Math.hypot(x, y);
  if (!d || ![d, upper, lower].every(Number.isFinite) || !(upper > 0 && lower > 0))
    throw Error('Degenerate limb');
  // Preserve the contact anchor when the drawn span exceeds reach.
  if (d >= upper + lower)
    return [root[0] + (x * upper) / (upper + lower), root[1] + (y * upper) / (upper + lower)];
  if (d < Math.abs(upper - lower)) throw Error('Limb cannot fold that far');
  const a = (d * d + upper * upper - lower * lower) / (2 * d);
  const b = side * Math.sqrt(Math.max(0, upper * upper - a * a));
  return [root[0] + (a * x - b * y) / d, root[1] + (a * y + b * x) / d];
}
