import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pose } from './pose.ts';
import { track, between, recast, sole } from './tween.ts';

test('tracks clamp, keep the original keys, and hold without drifting', () => {
  const a = pose({}),
    b = pose({
      ra: [
        [1, 0, 0],
        [1, 0, 0],
      ],
    });
  const sample = track([
    [0, a, b],
    [4, b, a],
    [6, b, a],
  ]);
  assert.equal(sample(-1)[0], a);
  assert.equal(sample(4)[1], a);
  assert.equal(sample(5)[0], b);
  assert.equal(sample(10)[1], a);
  assert.throws(() => track([]));
  assert.throws(() =>
    track([
      [0, a],
      [0, b],
    ]),
  );
  assert.throws(() =>
    track([
      [0, a],
      [1, b, a],
    ]),
  );
  assert.throws(() => sample(NaN));
});
test('a reach keeps planted ankles and fixed limb lengths between keys', () => {
  const a = pose({}),
    b = pose({
      ra: [
        [1, 0.5, 0.1],
        [1, 0, 0],
      ],
      up: [0.42, 1, 0],
    });
  for (let i = 1; i < 20; i++) {
    const m = between(a, b, i / 20);
    assert.ok(m.p.rAnkle.distanceTo(a.p.rAnkle) < 1e-6);
    assert.ok(Math.abs(sole(m, 'l')) < 1e-6);
    assert.ok(Math.abs(m.p.rWrist.distanceTo(m.p.rElbow) - 0.269) < 1e-8);
    assert.ok(Math.abs(m.up.dot(m.front)) < 1e-8);
  }
});
test('recast turns a performer at a new scale without mutating the original', () => {
  const a = pose({ arms: 1.1 });
  const b = recast(a, [2, 3, 4], 180, 0, 0.8);
  assert.deepEqual(b.p.root.toArray(), [2, 3, 4]);
  assert.ok(b.front.dot(a.front) < -0.99999);
  assert.ok(Math.abs(b.p.lShoulder.distanceTo(b.p.lElbow) - 0.316 * 0.8 * 1.1) < 1e-8);
  assert.equal(a.scale, 1);
});
