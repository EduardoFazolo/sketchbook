import { test } from 'node:test';
import assert from 'node:assert/strict';
import { between } from './cel.ts';
test('arced inbetweens preserve endpoints and correspondence', () => {
  const a = [3, 2, 0, 0],
    b = [3, 12, 10, 0];
  assert.deepEqual(between(a, b, 0, 0.4), [
    [3, 2],
    [0, 0],
  ]);
  assert.deepEqual(between(a, b, 1, 0.4), [
    [3, 12],
    [10, 0],
  ]);
  assert.deepEqual(between(a, b, 0.5, 0.4), [
    [-1, 7],
    [5, 4],
  ]);
  assert.throws(() => between(a, [1, 2], 0.1));
});
