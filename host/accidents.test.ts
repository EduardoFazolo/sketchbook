import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  branch,
  flow,
  original,
  pigment,
  validateDrawing,
  type BrushStudy,
  type Drawing,
} from './accidents.ts';
import { media, stroke, type Mark } from './marks.ts';
import { pigments } from './pigments.ts';
import { stream } from './model.ts';

const study: BrushStudy = {
  title: 'Study',
  width: 600,
  height: 400,
  paper: '#f6edda',
  forms: ['one', 'two', 'three'],
  strokes: [{ d: 'M10 20L200 100', color: '#123456', width: 12 }],
};
const source: Drawing = { format: 'sketchbook/study/1', study: study.title, look: original, marks: [] };

test('A generation is deterministic and descends from its selected parent', () => {
  const base = structuredClone(original);
  const siblings = branch(base, 0, 85, 3);
  assert.deepEqual(siblings, branch(base, 0, 85, 3));
  assert.deepEqual(base, original);
  assert.equal(new Set(siblings.map((s) => s.medium)).size, 6);
  assert.equal(new Set(siblings.map((s) => s.form)).size, 3);
  assert.notDeepEqual(siblings, branch(base, 1, 85, 3));
  assert.notDeepEqual(branch(siblings[0], 1, 85, 3), branch(siblings[1], 1, 85, 3));
  for (const parent of siblings) {
    for (const spread of [1, 22, 52, 85, 100]) {
      const batch = branch(parent, 2, spread, 3);
      for (const look of batch) {
        const obj = { ...source, look };
        assert.deepEqual(validateDrawing(study, JSON.parse(JSON.stringify(obj))), obj);
        for (const hex of ['#000000', '#ffffff', '#8e8e8e', '#ec4520'])
          assert.match(pigment(hex, look), /^#[0-9a-f]{6}$/);
      }
    }
  }
  assert.throws(() => branch(original, 0, 101));
  assert.throws(() => branch(original, -1, 30));
});

test('Original colors and geometry are exact and deformation anchors the edges', () => {
  assert.equal(pigment('#563845', original), '#563845');
  assert.deepEqual(flow(study, original)(64, 275), [64, 275]);
  const warp = flow(study, { ...original, chaos: 90, twist: 65, bend: -90 });
  assert.equal(warp(0, 28)[0], 0);
  assert.equal(warp(440, 0)[1], 0);
  assert.notDeepEqual(warp(64, 275), [64, 275]);
});

test('Wrong study, bad brush, malformed marks and settings are rejected before loading', () => {
  for (const patch of [
    { form: 3 },
    { seed: -1 },
    { medium: 'unknown' },
    { night: 1 },
    { hue: 360 },
    { size: NaN },
    { bleed: -1 },
    { color: 'navy' },
  ])
    assert.throws(() => validateDrawing(study, { ...source, look: { ...original, ...patch } } as Drawing));
  assert.throws(() => validateDrawing(study, { ...source, study: 'Different' }));
  assert.throws(() => validateDrawing(study, { ...source, marks: [{} as Mark] }));
});

test('Each new medium replays a distinct deterministic sequence of brush operations', () => {
  function record(medium: Mark['medium'], pressure = 90) {
    const operations: unknown[] = [];
    const fake = new Proxy({} as CanvasRenderingContext2D, {
      get(_o, k) {
        if (k === 'globalAlpha') return 1;
        if (k === 'canvas') return { width: 600, height: 400 };
        if (k === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
        return (...args: unknown[]) => {
          for (const v of args) if (typeof v === 'number') assert.ok(Number.isFinite(v));
          operations.push([k, ...args]);
          if (k === 'createRadialGradient') return { addColorStop() {} };
        };
      },
      set(_o, k, v) {
        operations.push([k, v]);
        return true;
      },
    });
    stroke(
      fake,
      {
        medium,
        color: '#1b3456',
        size: 18,
        seed: 1,
        smoothing: 60,
        dynamics: pressure,
        path: [
          [1, 2, 0.1],
          [31, 52, 0.9],
          [62, 23, 0.45],
          [92, 60, 0.8],
        ],
      },
      stream('demo'),
    );
    return JSON.stringify(operations);
  }
  assert.equal(media.length, 12);
  assert.equal(new Set(pigments.map((m) => record(m))).size, 7);
  for (const m of pigments) {
    assert.equal(record(m), record(m));
    assert.notEqual(record(m), record(m, 0));
  }
});
