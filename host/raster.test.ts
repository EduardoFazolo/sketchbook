import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('the local drawing worker measures strokes and returns PNG and JPEG frames', t => {
  const dir = mkdtempSync(join(tmpdir(), 'sketchbook-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const module = join(dir, 'draw.mjs');
  writeFileSync(module, `export default function draw() {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M0 0L30 40');
    const canvas = document.createElement('canvas');
    const g = canvas.getContext('2d');
    g.fill(new Path2D('M0 0L20 0L20 20Z'));
    return [path.getTotalLength(), path.getPointAtLength(25), g.getImageData(10, 2, 1, 1).data[3],
      canvas.toDataURL('image/png'), canvas.toDataURL('image/jpeg', .978)];
  }`);
  const output = execFileSync(process.execPath, [join(import.meta.dirname, 'raster.ts'), module],
    { cwd: dir, encoding: 'utf8' });
  const { result } = JSON.parse(output);
  assert.deepEqual(result.slice(0, 3), [50, { x: 15, y: 20 }, 255]);
  assert.ok(result[3].startsWith('data:image/png;base64,iVBOR'));
  assert.ok(result[4].startsWith('data:image/jpeg;base64,/9j/'));
});
