import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bind,
  checkPose,
  distance,
  moveBody,
  sampleClip,
  solve,
  validateRig,
  type Rig,
  type Point,
} from './rig.ts';
import { original, validateDrawing, type BrushStudy } from './accidents.ts';

const rig: Rig = {
  body: { pivot: [120, 120], travel: [80, 80], tilt: 30, archSpan: 90 },
  legs: [
    {
      id: 'foot',
      label: 'Foot',
      root: [120, 120],
      joint: [150, 160],
      tip: [120, 200],
      minReach: 22,
      blend: 20,
      maxSwing: 55,
    },
  ],
  tails: [
    {
      id: 'plume',
      label: 'Plume',
      limit: 60,
      points: [
        [120, 120],
        [160, 125],
        [190, 90],
        [235, 75],
      ],
    },
  ],
  poses: [],
  clips: [
    {
      name: 'test',
      seconds: 1,
      keys: [
        { t: 0, pose: {} },
        { t: 0.15, pose: { plume: 20 } },
        { t: 0.7, pose: { plume: 25 } },
        { t: 1, pose: {} },
      ],
    },
  ],
};
const close = (a: Point, b: Point) => assert.ok(distance(a, b) < 1e-6, JSON.stringify([a, b]));
test('Rest pose is neutral and each part follows its own bones', () => {
  validateRig(rig);
  const idle = solve(rig, {}),
    posed = solve(rig, { plume: 35, footX: -12, footY: -15 });
  for (const part of ['body', 'foot', 'plume']) {
    const v: Point = [160, 133];
    close(bind(rig, part, [v])(idle, 0), v);
  }
  const leg = rig.legs[0];
  close(bind(rig, 'foot', [leg.tip])(posed, 0), [108, 185]);
  close(bind(rig, 'foot', [leg.joint])(posed, 0), posed.legs.foot.joint);
  const p = rig.tails[0].points,
    t = posed.tails.plume.points;
  close(t[0], p[0]);
  close(bind(rig, 'plume', [p.at(-1)!])(posed, 0), t.at(-1)!);
  for (let i = 1; i < p.length; i++)
    assert.ok(Math.abs(distance(p[i - 1], p[i]) - distance(t[i - 1], t[i])) < 1e-6);
});
test('IK clamps extreme targets and preserves both segment lengths', () => {
  for (const [x, y] of [
    [0, -80],
    [0, -400],
    [400, 100],
    [-90, 67],
    [18, -9],
  ]) {
    const { root, joint, tip } = solve(rig, { footX: x, footY: y }).legs.foot;
    for (const d of [distance(root, joint), distance(joint, tip)]) assert.ok(Math.abs(d - 50) < 1e-6);
  }
});
test('Planting stops an unreachable torso. Free motion carries the limb.', () => {
  const pinned = moveBody(rig, {}, { y: -65 }, true);
  assert.ok(Math.abs(pinned.y + 20) < 0.01);
  assert.ok(distance(solve(rig, pinned).legs.foot.tip, [120, 200]) < 0.002);
  close(solve(rig, moveBody(rig, {}, { y: -65 }, false)).legs.foot.tip, [120, 135]);
});
test('Loop interpolation never exceeds neighboring control values', () => {
  const clip = rig.clips[0];
  for (let i = 0; i < 500; i++) {
    const t = i / 500,
      v = sampleClip(clip, t).plume;
    assert.ok(v >= 0 && v <= 25);
    assert.ok(Math.abs(v - sampleClip(clip, t + 1).plume) < 1e-8);
  }
  assert.throws(() =>
    validateRig({
      ...rig,
      clips: [
        {
          ...clip,
          keys: [
            { t: 0, pose: {} },
            { t: 1, pose: { x: 1 } },
          ],
        },
      ],
    }),
  );
});
test('Pose serialization is optional and rejects non-rig controls', () => {
  const study: BrushStudy = { title: 'test', width: 256, height: 256, paper: '#ffffff', strokes: [], rig };
  const d = { format: 'sketchbook/study/1' as const, study: study.title, look: original, marks: [] };
  assert.equal(validateDrawing(study, d), d);
  for (const pose of [{ nose: 1 }, { x: NaN }, { plume: 61 }, { constructor: 3 }] as Record<string, number>[])
    assert.throws(() => checkPose(rig, pose));
  assert.throws(() => validateDrawing({ ...study, rig: undefined }, { ...d, pose: { x: 1 } }));
  const posed = { ...d, pose: { footX: 12, plume: -24 } };
  assert.deepEqual(validateDrawing(study, JSON.parse(JSON.stringify(posed))), posed);
});
