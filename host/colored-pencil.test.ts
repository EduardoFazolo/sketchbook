import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCanvas } from '@napi-rs/canvas';
import { finishPencil, pencilStroke } from './colored-pencil.ts';
import { findArtStyles, motionStyle, resolveArtStyle } from './art-style.ts';
import type { Pen } from './model.ts';

test('pencil keywords work through the shared style registry', () => {
  for (const term of [
    'Colored Pencil',
    'pencil on paper',
    'coloured pencils',
    'hand-drawn',
    'traditional illustration',
  ])
    assert.equal(resolveArtStyle(term), 'colored-pencil');
  assert.deepEqual(
    findArtStyles('hand drawn storybook').map((s) => s.id),
    ['september-bend', 'colored-pencil'],
  );
  assert.throws(() => resolveArtStyle('hand drawn storybook'), /Unknown/);
  assert.throws(() => motionStyle('storybook'), /Motion supports/);
});

test('pencil layers accumulate and pressure widens a stroke', () => {
  const g = createCanvas(100, 50).getContext('2d') as unknown as Pen;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 100, 50);
  const draw = () =>
    pencilStroke(
      g,
      [
        [5, 25, 0.1],
        [95, 25, 1],
      ],
      30,
      '#dc3533',
    );
  const green = (x: number, y: number) => g.getImageData(x, y, 1, 1).data[1];
  draw();
  const once = green(50, 25);
  assert.ok(once < 245);
  assert.ok(green(80, 33) < green(10, 33));
  draw();
  assert.ok(green(50, 25) < once);
  assert.equal(g.globalAlpha, 1);
});

test('paper stays registered while the subject moves and grain zero leaves blank paper uniform', () => {
  const g = createCanvas(156, 72).getContext('2d') as unknown as Pen;
  function render(x: number, grain: number) {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 156, 72);
    g.fillStyle = '#ed3424';
    g.fillRect(x, 25, 42, 30);
    finishPencil(g, grain);
    const [r, green, b] = g.getImageData(x + 15, 40, 1, 1).data;
    assert.ok(r > green + 60 && r > b + 60);
    return g.getImageData(0, 0, 156, 20).data;
  }
  const paper = render(15, 0.8);
  assert.deepEqual(paper, render(91, 0.8));
  assert.ok(new Set(paper.filter((_, i) => i % 4 === 2)).size > 8);
  assert.equal(new Set(render(61, 0).filter((_, i) => i % 4 === 2)).size, 1);
});
