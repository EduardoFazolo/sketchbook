import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bend, landmarks } from './anticipation.ts';
test('Unevenly spaced landmarks preserve keys and stay within each channel', () => {
  const keys = [
    [-9, 1, -2],
    [-5, 12, 3],
    [-4, 13, 0],
    [0, -3, 0],
  ];
  const sample = landmarks(...keys);
  for (const [i, [t, ...points]] of keys.entries()) {
    assert.deepEqual(sample(t), points);
    if (!i) continue;
    const [s, ...last] = keys[i - 1];
    for (let f = s; f < t; f += 0.125)
      sample(f).forEach((x, c) =>
        assert.ok(x >= Math.min(last[c], points[c]) && x <= Math.max(last[c], points[c])),
      );
  }
  assert.deepEqual(sample(-99), [1, -2]);
  assert.deepEqual(sample(4), [-3, 0]);
  assert.throws(() => sample(NaN));
  for (const bad of [
    [[0, 1]],
    [
      [1, 2],
      [1, 3],
    ],
    [
      [0, 1],
      [2, 2, 3],
    ],
    [
      [0, 1],
      [2, Infinity],
    ],
  ])
    assert.throws(() => landmarks(...bad));
});
test('Two-link folds keep both lengths and mirror about the line of action', () => {
  for (const side of [1, -1] as const) {
    const [x, y] = bend([0, 0], [2, 0], 3, 4, side);
    assert.ok(Math.abs(Math.hypot(x, y) - 3) < 1e-8);
    assert.ok(Math.abs(Math.hypot(x - 2, y) - 4) < 1e-8);
    assert.equal(Math.sign(y), side);
  }
  assert.deepEqual(bend([0, 0], [10, 0], 3, 2, 1), [6, 0]);
  assert.throws(() => bend([0, 0], [0, 0], 1, 1, 1));
  assert.throws(() => bend([0, 0], [1, 0], 3, 1, 1));
});
