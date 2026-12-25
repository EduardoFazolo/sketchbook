import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pose, pin, reach, grip } from './pose.ts';
import { orbit } from './draw.ts';
import { forms } from './volume.ts';
import { perspective } from '../perspective.ts';

test('neutral feet are grounded and anthropometry scales independently', () => {
  for (const scale of [0.6, 1, 1.75]) {
    const b = pose({ scale, legs: 0.92, arms: 1.13, build: 1.15 });
    assert.ok(Math.abs(b.p.rToe.y) < 1e-9);
    assert.ok(Math.abs(b.p.lShoulder.distanceTo(b.p.lElbow) - 0.316 * scale * 1.13) < 1e-9);
    assert.ok(Math.abs(b.p.rHip.distanceTo(b.p.rKnee) - 0.45 * scale * 0.92) < 1e-9);
    assert.equal(Math.min(...forms(b).flatMap((s) => s.rings.flat().map((v) => v.y))), 0);
  }
});
test('wrist reach clamps and reports missing distance, grip targets the palm', () => {
  const b = pose({ ra: { to: [1, 1.445, 0.196], pole: [0, -1, 0] } });
  assert.ok(Math.abs(b.errors.rWrist! - 0.415) < 1e-8);
  const c = reach(b, 'r', [0.45, 1.25, 0.2], [0, -1, 0]);
  assert.ok(Math.abs(c.p.rWrist.distanceTo(c.p.rElbow) - 0.269) < 1e-9);
  assert.ok(grip(c, 'r').distanceTo(c.p.rShoulder.clone().set(0.45, 1.25, 0.2)) < 1e-9);
  assert.equal(b.p.rWrist.x, 0.585);
});
test('pin translates a copy and orbit frames the full volume', () => {
  const b = pose(),
    a = pin(b, 'rFist', [0, 1, 0]);
  assert.ok(a.p.rFist.length() === 1 && b.p.rFist.z > 0);
  for (const angle of [0, 71, -29, 141, 218]) {
    const v = perspective(980, 700, orbit({ name: 'test', bodies: [a, b] }, angle, 35));
    for (const body of [a, b])
      for (const { x, y, z } of forms(body).flatMap((f) => f.rings.flat())) {
        const [u, w] = v.at(x, z, y);
        assert.ok(u > 0 && u < 980 && w > 0 && w < 700);
      }
  }
});
test('invalid proportions and undefined axes fail early', () => {
  assert.throws(() => pose({ legs: 0 }));
  assert.throws(() => pose({ up: [1, 0, 0] }));
  assert.throws(() =>
    pose({
      ra: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    }),
  );
});
