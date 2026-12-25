import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alternatives, check, fresh, stream, type Book, type Recipe } from './paint.ts';

const book: Book = {
  title: 'Test',
  seed: 7,
  width: 160,
  height: 90,
  shots: [
    {
      id: 'wide',
      title: 'Wide',
      layers: [
        { id: 'sky', draw: () => {} },
        { id: 'object', x: 20, y: 12, pivot: [18, 22], draw: () => {} },
      ],
    },
  ],
  palettes: [{ name: 'Warm', colors: ['#102030', '#ffddee'] }],
};
const recipe: Recipe = { shot: 'wide', level: 2, changes: { sky: { ...fresh(), seed: 34 } } };

test('each named stream restarts without depending on prior siblings', () => {
  const roll = (key: string) => Array.from({ length: 20 }, stream(key));
  const original = roll('layer');
  assert.notDeepEqual(original, roll('other'));
  assert.deepEqual(roll('layer'), original);
});
test('a branch preserves unrelated edits, is reproducible and survives JSON transport', () => {
  const before = JSON.stringify(recipe);
  const results = alternatives(book, recipe, 'object', 0);
  assert.equal(new Set(results.map((r) => r.changes.object.scale)).size, 5);
  assert.deepEqual(results, alternatives(book, recipe, 'object', 0));
  assert.notDeepEqual(results, alternatives(book, recipe, 'object', 1));
  for (const r of results) {
    assert.deepEqual(r.changes.sky, recipe.changes.sky);
    assert.equal(check(book, JSON.parse(JSON.stringify(r))).id, 'wide');
  }
  assert.equal(JSON.stringify(recipe), before);
});
test('invalid edits and ambiguous names are rejected', () => {
  assert.throws(() => check(book, { ...recipe, level: 8 }));
  assert.throws(() => check(book, { ...recipe, shot: 'absent' }));
  assert.throws(() => check(book, { ...recipe, palette: 'absent' }));
  assert.throws(() => check(book, { ...recipe, changes: { sky: { ...fresh(), scale: 0 } } }));
  assert.throws(() => check(book, { ...recipe, note: { x: 1, y: 2, text: 'raise', layer: 'unknown' } }));
  assert.throws(() => check({ ...book, shots: [...book.shots, ...book.shots] }, recipe));
  assert.throws(() => alternatives(book, recipe, 'wrong', 0));
});

import { carry, validateBook, type SavedBook } from './studies.ts';
import { visibleRegion } from './handoff.ts';
import { validateMarks, media } from './marks.ts';
import { skyline } from './instruments.ts';
const draw = () => {};
const layers = [
  book.shots[0].layers[0],
  {
    id: 'object',
    draw,
    pivot: [22, 15] as [number, number],
    blot: draw,
    designs: ['w', 'x', 'y', 'z', 'v'].map((name) => ({ name, draw })),
  },
];
const two: Book = { ...book, shots: ['wide', 'close'].map((id) => ({ id, title: id, layers })) };

test('design and placement are independent, camera and color keep every layer', () => {
  const r: Recipe = {
    ...recipe,
    changes: { object: { ...fresh(), x: 32, y: 10, scale: 1.2, angle: 13, seed: 12, design: 'z' } },
  };
  const options = alternatives(two, r, 'object', 0, 'design');
  assert.equal(new Set(options.map((r) => r.changes.object.design)).size, 5);
  for (const o of options) {
    assert.equal(o.changes.object.x, 32);
    assert.equal(o.changes.object.angle, 13);
    assert.equal(o.changes.object.scale, 1.2);
    check(two, o);
  }
  for (const o of alternatives(two, r, 'object', 2, 'placement')) {
    assert.equal(o.changes.object.design, 'z');
    assert.equal(o.changes.object.seed, 12);
  }
  for (const mode of ['camera', 'palette'] as const)
    for (const o of alternatives(two, r, 'object', 1, mode)) {
      assert.deepEqual(o.changes, r.changes);
      check(two, o);
    }
  for (const o of alternatives(two, r, 'object', 1, 'silhouette')) {
    assert.equal(o.changes.object.design, 'Ink blot');
    check(two, o);
  }
  assert.throws(() => alternatives(two, r, 'sky', 0, 'silhouette'));
  assert.throws(() => alternatives(two, r, 'object', -1, 'seed'));
});
test('carry keeps staging and document can be saved and reloaded', () => {
  const src = alternatives(two, recipe, 'object', 0, 'design')[0];
  const other = { ...recipe, shot: 'close', changes: { object: { ...fresh(), scale: 2, x: 15, hide: true } } };
  const shots = carry(two, [src, other], src, 'object');
  assert.deepEqual(shots[1].changes.object, { ...src.changes.object, scale: 2, x: 15, hide: true });
  assert.equal(other.changes.object.design, undefined);
  const save: SavedBook = { book: two.title, format: 'sketchbook/book/1', selected: src.shot, shots };
  assert.deepEqual(validateBook(two, JSON.parse(JSON.stringify(save))), save);
  assert.throws(() => validateBook(two, { ...save, shots: [src, src] }));
  assert.throws(() => check(two, { ...src, frame: { x: 0.5, y: 0, zoom: 1 } }));
});
test('visible bounds account for occlusion and empty layers', () => {
  const cover = new Float32Array(4);
  const rgba = (...a: number[]) => new Uint8ClampedArray(a.flatMap((x) => [0, 0, 0, x]));
  const front = visibleRegion(rgba(255, 0, 0, 0), cover, 2, 2);
  assert.deepEqual(front.centroid, [25, 25]);
  assert.deepEqual(front.edges, ['left', 'top']);
  const rear = visibleRegion(rgba(255, 255, 0, 0), cover, 2, 2);
  assert.equal(rear.obscuredPct, 50);
  assert.deepEqual(rear.bounds, [50, 0, 100, 50]);
  assert.equal(visibleRegion(rgba(255, 255, 0, 0), cover, 2, 2).bounds, null);
});
test('all media accept pressure and reject invalid edits', () => {
  for (const medium of media) {
    const m = { medium, color: '#ac2425', size: 12, seed: 5 };
    validateMarks([
      {
        ...m,
        path: [
          [0, 2],
          [3, 4, 0.2],
        ],
      },
    ]);
    assert.throws(() => validateMarks([{ ...m, path: [[0, 2, 2]] }]));
    assert.throws(() => validateMarks([{ ...m, path: [] }]));
  }
  assert.throws(() => skyline({ width: 0, height: 10, dyes: { dark: '', light: '', mid: '', accent: '' } }));
});
