import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  perspective,
  sight,
  draftBrief,
  corners,
  type Camera,
  type Point,
  type Layout,
} from './perspective.ts';
import { snap } from './guides.ts';
import { check, compose, alternatives, type Book, type Recipe } from './paint.ts';
import { validateBook } from './studies.ts';
const front: Camera = { x: 0, z: 0, eye: 1.5, yaw: 0, pitch: 0, vfov: 90 };
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-7, a + ' differs from ' + b);
function same(a: Point, b: Point) {
  close(a[0], b[0]);
  close(a[1], b[1]);
}
function collinear([a, b]: Point, [c, d]: Point, [x, y]: Point) {
  close((x - a) * (d - b), (y - b) * (c - a));
}
test('level views have a true horizon and parallel axes use infinity', () => {
  const p = perspective(1000, 500, front);
  same(p.vanishing.z!, [500, 250]);
  assert.equal(p.vanishing.x, null);
  assert.equal(p.vanishing.up, null);
  same(p.at(0, -5, 1.5), [500, 250]);
  same(p.at(1, -5), [550, 325]);
  close(p.scale(0, -5), 2 * p.scale(0, -10));
  const angled = perspective(1000, 500, { ...front, yaw: -45 });
  same(angled.vanishing.x!, [250, 250]);
  same(angled.vanishing.z!, [750, 250]);
  assert.equal(angled.vanishing.up, null);
  same(snap(p, 'x', [0, 0], [50, 100]), [50, 0]);
  same(snap(p, 'up', [20, 50], [80, 20]), [20, 20]);
});
test('tilted drawings share three vanishing points, including wall and tabletop strokes', () => {
  const p = perspective(1600, 900, { ...front, pitch: -16, yaw: -40 });
  const start = p.at(-2, -4, 0.86);
  const plane = p.plane([-2, -4, 0.86], [1, 0, 0], [0, 1, 0]);
  collinear(start, plane(1, 0), p.vanishing.x!);
  collinear(start, plane(0, 2), p.vanishing.z!);
  collinear(start, p.at(-2, -4, 2), p.vanishing.up!);
  collinear(start, snap(p, 'z', start, [100, 74]), p.vanishing.z!);
  close(p.at(-2, -4, 1.5)[1], p.horizon);
});
test('unproject on measured surfaces, reject points behind the eye, clip crossing lines', () => {
  for (const pitch of [-23, 0, 30]) {
    const p = perspective(1200, 675, { ...front, pitch, yaw: -12 });
    for (const h of [0, 0.68, 2.1]) same(p.ground(...p.at(-1, -3, h), h)!, [-1, -3]);
    assert.equal(p.ground(400, p.horizon), null);
    assert.equal(p.ground(400, p.horizon - 1), null);
    assert.throws(() => p.at(0, 1, 1.5));
    assert.deepEqual(
      p.clip(
        [
          [0, 1, 1.5],
          [0, 2, 1.5],
        ],
        false,
      ),
      [],
    );
    const line = p.clip(
      [
        [0, 1, 1.5],
        [1, -2, 1.5],
      ],
      false,
    );
    assert.equal(line.length, 2);
    assert.ok(line.flat().every(Number.isFinite));
    const poly = p.clip([
      [0, 1, 1.5],
      [1, -2, 1.5],
      [-1, -2, 1.5],
    ]);
    assert.equal(poly.length, 4);
  }
});
const camera = sight([0.5, 1.3, 3], [-1, 1, -2], 57);
const layout: Layout = {
  camera,
  limits: { eye: [0.7, 2] },
  blocks: [{ layer: 'table', name: 'top', min: [-1, -1, 0.7], max: [1, 0.5, 0.75] }],
};
const book: Book = {
  width: 960,
  height: 540,
  seed: 1,
  title: 'test',
  shots: [{ id: 'a', title: 'test', perspective: layout, layers: [{ id: 'table', draw() {} }] }],
};
const recipe: Recipe = { shot: 'a', level: 2, changes: {} };
test('camera handoff survives an off-axis crop and keeps the sight line', () => {
  const view = perspective(960, 540, camera);
  const cropped = perspective(960, 540, camera, { zoom: 2, x: 0.4, y: 0.7 });
  same(view.at(-1, -2, 1), [480, 270]);
  const output = draftBrief(cropped, layout.blocks);
  assert.deepEqual(output.pos, [0.5, 1.3, 3]);
  same(output.principal, [576, 162]);
  close(output.focalPixels, 2 * view.optics.focalPixels);
  close(output.horizon, 2 * view.horizon - 378);
  corners(layout.blocks![0]).forEach((pt, i) => {
    const [x, y] = view.at(...pt);
    same(output.blocks[0].screen[i]!, [x * 2 - 384, y * 2 - 378]);
  });
});
test('measured recipes drive the actual brush, vary independently of crop, and round-trip', () => {
  const variants = alternatives(book, recipe, 'table', 2, 'viewpoint');
  assert.deepEqual(variants, alternatives(book, recipe, 'table', 2, 'viewpoint'));
  assert.equal(new Set(variants.map((r) => r.camera?.yaw)).size, 5);
  const view = variants[0];
  assert.equal(view.frame, undefined);
  const save = { format: 'sketchbook/book/1' as const, book: book.title, selected: 'a', shots: [view] };
  assert.deepEqual(validateBook(book, JSON.parse(JSON.stringify(save))), save);
  let seen: Camera | undefined;
  const ctx = new Proxy(
    { canvas: { width: 960, height: 540 } },
    { get: (o, k) => Reflect.get(o, k) ?? (() => {}) },
  ) as CanvasRenderingContext2D;
  compose(ctx, book, view, [
    {
      id: 'table',
      draw(g, r, d, p) {
        seen = p?.camera;
      },
    },
  ]);
  assert.deepEqual(seen, view.camera);
  assert.throws(() => check(book, { ...recipe, camera: { ...camera, eye: 10 } }));
  assert.throws(() => check(book, { ...recipe, camera: { ...camera, yaw: NaN } }));
  assert.throws(() => sight([1, 1, 1], [1, 2, 1], 50));
  for (const vfov of [0, 180, -1, Infinity]) assert.throws(() => perspective(10, 10, { ...front, vfov }));
  const flat = { ...book, shots: book.shots.map(({ perspective, ...s }) => s) };
  compose(ctx, flat, view, [
    {
      id: 'table',
      draw(g, r, d, p) {
        seen = p?.camera;
      },
    },
  ]);
  assert.equal(seen, undefined);
  assert.throws(() => alternatives(flat, recipe, 'table', 1, 'viewpoint'));
  assert.doesNotThrow(() => check(flat, recipe));
});
