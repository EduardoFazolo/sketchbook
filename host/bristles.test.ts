import test from 'node:test';
import assert from 'node:assert/strict';
import { createCanvas, Path2D } from '@napi-rs/canvas';
import { sweep, scumble, tips, checkBrush, type Brush } from './bristles.ts';
import { stream, type Pen } from './model.ts';

Object.assign(globalThis, { Path2D, document: { createElement: () => createCanvas(1, 1) } });
function mark(brush: Brush, seed = 'test') {
  const g = createCanvas(130, 80).getContext('2d') as unknown as Pen;
  g.fillStyle = '#245692';
  g.fillRect(0, 0, 34, 80);
  sweep(
    g,
    [
      [18, 40],
      [65, 34],
      [112, 40],
    ],
    26,
    '#c55123',
    brush,
    stream(seed),
  );
  assert.equal(g.globalAlpha, 1);
  return g.getImageData(0, 0, 130, 80).data;
}

test('Tips replay deterministically and differ in shape, deposit and color', () => {
  const silhouettes = new Set<string>();
  for (const tip of tips) {
    const image = mark({ tip });
    assert.deepEqual(image, mark({ tip }));
    assert.notDeepEqual(image, mark({ tip }, 'different'));
    silhouettes.add(Buffer.from(image.filter((_, i) => i % 4 === 3)).toString('base64'));
  }
  assert.equal(silhouettes.size, tips.length);
  const coverage = (b: Brush) => mark(b).reduce((n, v, i) => n + (i % 4 === 3 ? v : 0), 0);
  const flat: Brush = { tip: 'flat', load: 1, dry: 0 };
  assert.ok(coverage(flat) > coverage({ ...flat, dry: 1 }));
  assert.ok(coverage(flat) > coverage({ ...flat, load: 0.4 }));
  assert.ok(coverage(flat) > coverage({ ...flat, profile: [1, 0, 0, 1] }));
  assert.equal(coverage({ ...flat, load: 0 }), 34 * 80 * 255);
  const blue = (40 * 130 + 90) * 4 + 2;
  assert.ok(mark({ ...flat, mix: 1 })[blue] > mark(flat)[blue] + 50);
  assert.notDeepEqual(mark(flat), mark({ ...flat, variation: 1 }));
});

test('Broken color stays inside the painted shape', () => {
  const pen = createCanvas(128, 128).getContext('2d') as unknown as Pen;
  const path = new Path2D('M10 10H100V100H10Z');
  scumble(
    pen,
    createCanvas(128, 128) as unknown as HTMLCanvasElement,
    path as unknown as globalThis.Path2D,
    [
      [10, 10],
      [100, 10],
      [100, 100],
      [10, 100],
      [10, 10],
    ],
    14,
    '#456789',
    undefined,
    stream('mask'),
  );
  assert.ok(pen.getImageData(20, 20, 50, 50).data.some((v) => v));
  assert.ok(!pen.getImageData(101, 0, 27, 128).data.some((v) => v));
});

test('Reject invalid brush controls and custom tufts', () => {
  for (const patch of [
    { tip: 'missing' },
    { dry: 2 },
    { load: -0.5 },
    { mix: NaN },
    { variation: Infinity },
    { profile: [] },
    { profile: [0, 0] },
    { profile: [0, 1.2] },
    { profile: Array(65).fill(1) },
  ])
    assert.throws(() => checkBrush({ tip: 'flat', ...patch } as Brush));
});

test('Map tips accept bounded terrain controls and preserve a clipped edge', () => {
  for (const key of ['density', 'perspective', 'ink']) {
    assert.throws(() => checkBrush({ tip: 'forest', [key]: 1.1 }));
    assert.throws(() => checkBrush({ tip: 'flat', [key]: 0.4 }));
    const draw = (value: number) => mark({ tip: 'forest', [key]: value });
    assert.notDeepEqual(draw(0), draw(1));
  }
  for (const tip of ['forest', 'sea', 'relief'] as const) {
    const data = mark({ tip, clip: 'M0 0H66V80H0Z' });
    assert.ok(data.some((v, i) => v && i % 4 === 3 && (i >> 2) % 130 >= 34));
    assert.ok(!data.some((v, i) => v && i % 4 === 3 && (i >> 2) % 130 >= 66));
  }
});
test('A closed grove spans the interior, and a river widens downstream', () => {
  const g = createCanvas(144, 80).getContext('2d') as unknown as Pen;
  sweep(
    g,
    [
      [4, 3],
      [140, 3],
      [140, 78],
      [4, 78],
      [4, 3],
    ],
    20,
    '#567834',
    { tip: 'forest' },
    stream('grove'),
  );
  assert.ok(g.getImageData(54, 36, 8, 8).data.some((v) => v));
  g.clearRect(0, 0, 144, 80);
  sweep(
    g,
    [
      [5, 40],
      [140, 40],
    ],
    23,
    '#356887',
    { tip: 'river', density: 0 },
    stream('river'),
  );
  const wet = (x: number) => g.getImageData(x, 0, 1, 80).data.filter((v, i) => i % 4 === 3 && v > 0).length;
  assert.ok(wet(125) > wet(15) * 2);
});

test('Light tips brighten, fade at the edge and fill a closed area', () => {
  const canvas = (fill?: string) => {
    const g = createCanvas(120, 120).getContext('2d') as unknown as Pen;
    if (fill) {
      g.fillStyle = fill;
      g.fillRect(0, 0, 120, 120);
    }
    return g;
  };
  const dab = [
    [60, 60],
    [60.4, 60],
  ] as [number, number][];
  const at = (g: Pen, x: number, y: number) => [...g.getImageData(x, y, 1, 1).data];
  const night = canvas('#203060');
  sweep(night, dab, 80, '#ff80c0', { tip: 'glow', load: 0.6 }, stream('halo'));
  assert.equal(night.globalCompositeOperation, 'source-over');
  const [center, side, far] = [at(night, 60, 60), at(night, 80, 60), at(night, 110, 60)];
  assert.ok(center[0] > side[0] && side[0] > 0x20);
  // Screen blending never darkens a channel.
  assert.ok(center.every((v, i) => v >= [0x20, 0x30, 0x60, 255][i]));
  assert.deepEqual(far, [0x20, 0x30, 0x60, 255]);
  const fog = canvas('#ffffff');
  sweep(fog, dab, 80, '#203060', { tip: 'mist', load: 1 }, stream('fog'));
  assert.ok(at(fog, 60, 60)[0] < 80 && at(fog, 60, 60)[0] < at(fog, 84, 60)[0]);

  const box = [
    [20, 20],
    [100, 20],
    [100, 100],
    [20, 100],
    [20, 20],
  ] as [number, number][];
  for (const tip of ['glitter', 'ripple'] as const) {
    const painted = (load: number) => {
      const g = canvas();
      sweep(g, box, 9, '#ffffff', { tip, load, dry: 1 }, stream('area'));
      const { data } = g.getImageData(0, 0, 120, 120);
      const hit = (x: number, y: number) => data[(y * 120 + x) * 4 + 3] > 0;
      let total = 0,
        core = 0;
      for (let y = 0; y < 120; y++)
        for (let x = 0; x < 120; x++)
          if (hit(x, y)) {
            total++;
            if (x > 40 && x < 80 && y > 40 && y < 80) core++;
          }
      return { total, core };
    };
    assert.ok(painted(1).core > 20);
    assert.ok(painted(1).total > painted(0.2).total);
  }
  const clipped = mark({ tip: 'mist', clip: 'M0 0H66V80H0Z' });
  assert.ok(!clipped.some((v, i) => v && i % 4 === 3 && (i >> 2) % 130 >= 66));
  assert.throws(() => checkBrush({ tip: 'glow', density: 0.4 }));
  assert.throws(() => checkBrush({ tip: 'flat', clip: 'M0 0H9V9Z' }));
});
