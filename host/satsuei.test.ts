import { test } from 'node:test';
import assert from 'node:assert/strict';
import { betweenCurves, point, ribbon, weights, type Cubic } from './satsuei.ts';
const a: Cubic = [
    [0, 0],
    [10, 0],
    [20, 0],
    [30, 0],
  ],
  b: Cubic = [
    [0, 0],
    [20, 10],
    [20, 15],
    [30, 0],
  ];
test('strand guides interpolate controls and keep shared ends', () => {
  const c = betweenCurves(a, b, 0.5);
  assert.deepEqual(point(c, 0), [0, 0]);
  assert.deepEqual(point(c, 1), [30, 0]);
  assert.deepEqual(c[1], [15, 5]);
  assert.deepEqual(point(a, 0.5), [15, 0]);
});
test('ink taper, width and a zero length stroke', () => {
  const p = ribbon(a, [0, 6, 0], 8);
  assert.deepEqual(p[0], p.at(-1));
  assert.deepEqual(p[4], [15, 3]);
  assert.deepEqual(p[13], [15, -3]);
  assert.ok(
    ribbon(
      [
        [0, 0],
        [0, 0],
        [0, 0],
        [0, 0],
      ],
      [1, 1],
    )
      .flat()
      .every(Number.isFinite),
  );
  assert.throws(() => ribbon(a, []));
});
test('bloom has a soft knee and protects dark paint', () => {
  assert.equal(weights(0.2, 0.5), 0);
  assert.equal(weights(0.75, 0.5), 0.5);
  assert.equal(weights(1, 0.5), 1);
});
