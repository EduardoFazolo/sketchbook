import test from 'node:test';
import assert from 'node:assert/strict';
import { createCanvas, Path2D } from '@napi-rs/canvas';
import { svgPathProperties } from 'svg-path-properties';
import { original, type BrushStudy, type Look } from './accidents.ts';
import { tips, type Brush } from './bristles.ts';
import { hull, type Box } from './crop.ts';
import { isMapTip } from './atlas.ts';
import { media } from './marks.ts';
import { stream } from './model.ts';
import { prepare } from './study-paint.ts';

Object.assign(globalThis, {
  Path2D,
  document: {
    createElement: () => createCanvas(1, 1),
    createElementNS() {
      let curve: InstanceType<typeof svgPathProperties>;
      return {
        setAttribute: (_: string, d: string) => (curve = new svgPathProperties(d)),
        getTotalLength: () => curve.getTotalLength(),
        getPointAtLength: (s: number) => curve.getPointAtLength(s),
      };
    },
  },
});

// Relief textures are slow to build. The reach test below covers them.
const quick = tips.filter((t) => t !== 'relief' && t !== 'sea');
// Tips and fills scattered in a random order over a small page.
function scatter(plain = false): BrushStudy {
  const r = stream('crop/scatter/' + plain),
    at = () => (r() * 1.2 - 0.1) * 160;
  const color = () => '#' + Math.floor(r() * 0xffffff).toString(16).padStart(6, '0');
  const strokes: BrushStudy['strokes'] = [];
  for (let i = 0; i < 64; i++) {
    const x = at(), y = at(), s = 6 + r() * 34;
    const pass = 1 + Math.floor(r() * 3), keep = r() < 0.5;
    if (r() < 0.4) {
      const d =
        r() < 0.5
          ? `M${x} ${y}H${x + s}V${y + s}Q${x} ${y + 2 * s} ${x - s} ${y}Z`
          : `M${x} ${y}c${s} ${-s} ${s} ${s} 0 ${s}a${s} ${s} 0 0 1 ${-s} ${-s}z`;
      strokes.push({ d, color: color(), width: 0, pass, keep });
    } else {
      const tip = quick[i % quick.length];
      const brush = plain ? undefined : { tip, mix: r() < 0.5 ? r() : 0, load: r(), dry: r(), variation: r() };
      const d = `M${x} ${y}Q${at()} ${at()} ${x + s} ${y - s}`;
      strokes.push({ d, color: color(), width: 1 + r() * (isMapTip(tip) ? 8 : 18), pass, keep, brush });
    }
  }
  return { title: 'Scatter', width: 160, height: 160, paper: '#f3ead6', strokes };
}

const looks: Partial<Look>[] = [
  {},
  { style: 'september-bend' },
  { style: 'colored-pencil' },
  { style: 'old-kingdom' },
  ...media.map((medium) => ({ medium, brush: null, size: 180 })),
  { scumble: 9, brush: { tip: 'filbert', mix: 0.6 } },
  { scumble: 14, pass: 2 },
  { brush: { tip: 'river', mix: 0.5 } },
  { detail: 40, bleed: 80, fills: 70 },
  { bend: 60, twist: -40 },
  { abstraction: 50, chaos: 60, night: true },
];

test('A crop matches the same pixels of the finished still', () => {
  const r = stream('crop/areas');
  for (const plain of [false, true]) {
    const { paint } = prepare(scatter(plain));
    looks.forEach((change, i) => {
        const width = i % 2 ? 100 : 200;
        const look = { ...original, ...change };
        const draw = (crop?: Box) => {
          const canvas = createCanvas(width, width) as unknown as HTMLCanvasElement;
          return { canvas, count: paint(canvas, look, [], false, true, undefined, undefined, crop) };
        };
        const full = draw();
        const k = width / 160, n = Math.floor(width / 10);
        for (let j = 0; j < 3; j++) {
          const x = Math.floor(r() * 0.9 * width), y = Math.floor(r() * 0.9 * width);
          const part = draw([x / k, y / k, (x + n) / k, (y + n) / k]);
          const pixels = (c: HTMLCanvasElement) => Buffer.from(c.getContext('2d')!.getImageData(x, y, n, n).data);
          assert.ok(
            pixels(full.canvas).equals(pixels(part.canvas)),
            'Crop changed ' + JSON.stringify({ plain, change, width, x, y }),
          );
        }
    });
  }
});

test('No tool paints outside the area a crop allows for it', () => {
  const size = 480, tile = 40;
  const tools: [string, Brush | undefined, Partial<Look>][] = [
    ...tips.map((tip): [string, Brush, Partial<Look>] => [tip, { tip, load: 1, density: isMapTip(tip) ? 1 : undefined, perspective: isMapTip(tip) ? 1 : undefined, variation: 1 }, {}]),
    ...media.map((medium): [string, undefined, Partial<Look>] => [medium, undefined, { medium }]),
    ['pencil', undefined, { style: 'colored-pencil' }],
  ];
  for (const [name, brush, change] of tools) {
    const { paint } = prepare({
      title: name, width: size, height: size, paper: '#ffffff',
      strokes: [{ d: 'M190 300Q240 250 300 290', color: '#204060', width: 34, brush }],
    });
    const look = { ...original, grain: 0, ...change };
    const draw = (hidden: boolean, crop?: Box) => {
      const canvas = createCanvas(size, size) as unknown as HTMLCanvasElement;
      const count = paint(canvas, look, [], hidden, false, undefined, undefined, crop);
      return { count, pixels: (x: number, y: number) => Buffer.from(canvas.getContext('2d')!.getImageData(x, y, tile, tile).data) };
    };
    const full = draw(false), blank = draw(true);
    let skipped = 0;
    for (let y = 0; y < size; y += tile)
      for (let x = 0; x < size; x += tile) {
        if (full.pixels(x, y).equals(blank.pixels(x, y))) continue;
        // This tile holds paint, so a crop of it must keep the stroke.
        if (!draw(false, [x, y, x + tile, y + tile]).count) skipped++;
      }
    assert.equal(skipped, 0, name + ' paints outside its allowance');
  }
});

test('A crop skips strokes that cannot reach it', () => {
  const { paint } = prepare({
    title: 'Two marks',
    width: 400,
    height: 400,
    paper: '#ffffff',
    strokes: [40, 360].map((x) => ({
      d: `M${x} ${x}l6 0`,
      color: '#224466',
      width: 12,
      brush: { tip: 'filbert' as const },
    })),
  });
  const canvas = createCanvas(400, 400) as unknown as HTMLCanvasElement;
  assert.equal(paint(canvas, original, []), 2);
  assert.equal(paint(canvas, original, [], false, true, undefined, undefined, [0, 0, 80, 80]), 1);
});

test('Path bounds enclose control points and leave other commands to sampling', () => {
  assert.deepEqual(hull('M1 2L-3.5e1 4H60V-7Q8 90 1 1Z'), [-35, -7, 60, 90]);
  for (const d of ['', 'garbage', 'M0 0L5', 'M0 0L', 'M0 0l5 5', 'M0 0A5 5 0 0 1 9 9']) assert.equal(hull(d), undefined);
});
