import test from 'node:test';
import assert from 'node:assert/strict';
import { checkScene } from './scene-check.ts';
import { compose, fresh, type Book, type Recipe, type Layer, type Pen } from './paint.ts';

const recipe: Recipe = { shot: 'room', changes: {}, level: 2 };
const posts: Layer = {
  id: 'posts',
  draw(g, _r, _detail, view) {
    for (const z of [-2, -6]) g.fillRect(...view!.at(0, z), 2, 2);
  },
};
const staticLayer: Layer = {
  id: 'sign',
  draw(g, _r, _detail, view) {
    view!.at(0, -2);
    view!.at(0, -6);
    g.fillRect(20, 10, 2, 2);
  },
};
const room = (...layers: Layer[]): Book => ({
  title: 'test',
  width: 160,
  height: 90,
  seed: 2,
  shots: [
    {
      id: 'room',
      title: 'Room',
      layers,
      perspective: {
        camera: { x: 0, z: 0, eye: 1.5, yaw: 0, pitch: 0, vfov: 60 },
        limits: { x: [-0.25, 0] },
      },
    },
  ],
});

// A one-pixel stamp for each fillRect. Exercise the real selected design, camera and distance observer.
function stamps(book: Book) {
  return (r: Recipe, l: Layer, observe?: (distance: number) => void) => {
    const pixels = new Uint8ClampedArray(book.width * book.height * 4);
    const g = new Proxy(
      {
        canvas: book,
        fillRect(x: number, y: number) {
          pixels[4 * (Math.round(y) * book.width + Math.round(x)) + 3] = 255;
        },
      },
      { get: (o, k) => Reflect.get(o, k) ?? (() => {}) },
    ) as unknown as Pen;
    compose(g, book, r, [l], observe);
    return pixels;
  };
}

test('ordinary flat shots and ruler overrides cannot pass as measured scenes', () => {
  const book = room(posts);
  const camera = book.shots[0].perspective!.camera;
  delete book.shots[0].perspective;
  assert.throws(() => checkScene(book, { ...recipe, camera }, stamps), /shot.perspective/);
});
test('one fixed layer fails even with helper calls and another moving layer', () => {
  assert.throws(() => checkScene(room(posts, staticLayer), recipe, stamps), /no projected motion on sign/);
  const changed = { ...posts, designs: [{ name: 'Flat', draw: staticLayer.draw }] };
  assert.throws(
    () =>
      checkScene(room(changed), { ...recipe, changes: { posts: { ...fresh(), design: 'Flat' } } }, stamps),
    /on posts/,
  );
});
test('unseeded changes cannot stand in for camera movement', () => {
  let x = 12;
  const flicker: Layer = {
    id: 'noise',
    draw(g, r, d, p) {
      posts.draw(g, r, d, p);
      g.fillRect(x++, 20, 2, 2);
    },
  };
  assert.throws(() => checkScene(room(flicker), recipe, stamps), /fixed viewpoint/);
});
test('a single depth and overlays alone do not establish scene depth', () => {
  const card: Layer = {
    id: 'card',
    draw(g, _r, _detail, p) {
      g.fillRect(...p!.at(0, -4), 2, 2);
    },
  };
  assert.throws(() => checkScene(room(card), recipe, stamps), /near and far/);
  assert.throws(
    () => checkScene(room({ ...staticLayer, screenSpace: 'caption' }), recipe, stamps),
    /near and far/,
  );
  assert.throws(() => checkScene(room({ ...staticLayer, screenSpace: ' ' }), recipe, stamps), /reason/);
});
test('only the chosen visible layers count and the second view respects camera travel', () => {
  const book = room(posts, { ...staticLayer, screenSpace: 'caption' }, { ...staticLayer, id: 'hidden' });
  const r = { ...recipe, changes: { hidden: { ...fresh(), hide: true } } };
  const before = structuredClone(r);
  const result = checkScene(book, r, stamps);
  assert.deepEqual(result.layers, ['posts']);
  assert.deepEqual(result.overlays, { sign: 'caption' });
  assert.equal(result.near, 2);
  assert.equal(result.far, 6);
  assert.equal(result.probe.x, -0.24);
  assert.deepEqual(r, before);
});
