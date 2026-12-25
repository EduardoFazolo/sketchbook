import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trace } from './trace.ts';
import { validateMarks, type Mark } from './marks.ts';
const mark: Mark = {
  medium: 'Ink',
  size: 14,
  color: '#101010',
  seed: 1,
  path: Array.from({ length: 101 }, (_, i) => [i * 2, Math.sin(i / 13) * 20 + (i % 2 ? 3 : -3), 0.5]),
};
test('legacy marks and zero settings use the original path', () => {
  assert.equal(trace(mark), mark.path);
  assert.equal(trace({ ...mark, smoothing: 0, dynamics: 0 }), mark.path);
  const dot: Mark = { ...mark, path: [[1, 1]], smoothing: 100, dynamics: 100 };
  assert.equal(trace(dot), dot.path);
});
test('smoothing reduces wobble progressively, anchors the ends and preserves the raw trace', () => {
  const input = structuredClone(mark);
  const length = (pts: Mark['path']) =>
    pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
  const result = trace({ ...mark, smoothing: 90 });
  assert.ok(length(result) < length(trace({ ...mark, smoothing: 25 })));
  assert.ok(length(trace({ ...mark, smoothing: 25 })) < length(mark.path));
  assert.deepEqual(result[0], mark.path[0]);
  assert.deepEqual(result.at(-1), mark.path.at(-1));
  assert.deepEqual(mark, input);
});
test('speed changes width, tips taper and pen pressure survives replay', () => {
  const m: Mark = {
    ...mark,
    dynamics: 100,
    path: [
      [0, 0, 0.9],
      [100, 0, 0.6],
      [200, 0, 0.2],
    ],
    times: [0, 400, 424],
  };
  const result = trace(m);
  assert.ok(result[25][2]! > result[75][2]! + 0.6);
  assert.equal(result[0][2], 0);
  assert.equal(result.at(-1)![2], 0);
  assert.deepEqual(result, trace(JSON.parse(JSON.stringify(m))));
  const pen = trace({ ...m, times: undefined });
  assert.ok(pen[25][2]! > pen[75][2]!);
  assert.ok(pen.some((p) => p[0] === 100 && p[1] === 0));
});
test('duplicate coordinates and timestamps remain finite and malformed settings fail', () => {
  const m: Mark = {
    ...mark,
    smoothing: 75,
    dynamics: 90,
    path: [
      [1, 2],
      [1, 2],
      [7, 9],
      [7, 9],
    ],
    times: [0, 0, 0, 0],
  };
  validateMarks([m]);
  assert.ok(trace(m).flat().every(Number.isFinite));
  for (const patch of [{ smoothing: -1 }, { dynamics: 101 }, { times: [1, 2] }, { times: [0, 1, 0, 1] }]) {
    assert.throws(() => validateMarks([{ ...m, ...patch }]));
  }
});
