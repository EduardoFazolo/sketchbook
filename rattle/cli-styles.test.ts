// Command line checks, second half. This uses the installed Rust compiler.
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { compile, evaluate } from './compile.ts';
import { asStudy } from './host.ts';
import { migrate } from './import-study.ts';
const example = (id: string) => compile(import.meta.dirname + '/examples/' + id + '.rt');
function workspace(t: import('node:test').TestContext, data: unknown) {
  const cwd = realpathSync(mkdtempSync(join(tmpdir(), 'sketchbook-cli-')));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const file = 'test.sketch.json';
  writeFileSync(join(cwd, file), JSON.stringify(data));
  const run = (...args: string[]) =>
    JSON.parse(
      execFileSync(process.execPath, [join(import.meta.dirname, '../bin/sketchbook.mjs'), ...args], {
        cwd,
        encoding: 'utf8',
        stdio: 'pipe',
        env: { ...process.env, OPENMOG_ASSETS: join(cwd, 'assets') },
      }),
    );
  return { run, file, read: (name: string) => readFileSync(join(cwd, name)) };
}

test('Colored Pencil is reusable on Art studies, textures and Motion exposures', (t) => {
  const art = workspace(t, example('print'));
  const args = ['art', art.file, '--width', '160', '--style', 'pencil on paper'];
  const result = art.run(...args, '--test', '--out', 'paper.png');
  assert.equal(result.style, 'colored-pencil');
  art.run('art', art.file, '--width', '160', '--out', 'plain.png');
  assert.notDeepEqual(art.read('paper.png'), art.read('plain.png'));
  const texture = ['art', art.file, '--style', 'colored-pencil', '--width', '128'];
  art.run(...texture, '--grain', '0', '--out', 'zero.png');
  art.run(...texture, '--texture', '--out', 'texture.png');
  assert.deepEqual(art.read('zero.png'), art.read('texture.png'));
  const { recipes } = art.run(...args, '--sheet', '--out', 'ideas.png');
  assert.equal(JSON.parse(readFileSync(recipes[0], 'utf8')).look.style, 'colored-pencil');
  const motion = workspace(t, example('reach'));
  const key = ['motion', motion.file, '--width', '192', '--frame', '9'];
  assert.equal(
    motion.run(...key, '--style', 'hand drawn', '--test', '--out', 'frame.png').level,
    'Colored Pencil',
  );
  motion.run(...key, '--level', 'colored-pencil', '--out', 'level.png');
  assert.deepEqual(motion.read('frame.png'), motion.read('level.png'));
  assert.throws(() => motion.run(...key, '--style', 'storybook'), /Motion supports/);
  assert.throws(() => motion.run(...key, '--level', 'oil', '--style', 'colored-pencil'), /separately/);
  assert.throws(
    () => motion.run('motion', 'export', motion.file, '--style', 'september-bend', '--out', 'x.html'),
    /Motion supports/,
  );
});

test('Old Kingdom uses the same terrain controls in native maps and saved studies', (t) => {
  const data = example('atlas');
  const { run, file, read } = workspace(t, data);
  const [style] = run('art', 'styles', 'dark fantasy map');
  assert.equal(style.id, 'old-kingdom');
  assert.ok(style.mapTips.includes('sea') && style.mapTips.includes('crosshatch'));
  const study = asStudy(data);
  const grove = study.strokes.find((s) => s.brush?.tip === 'forest')!;
  assert.equal(grove.brush?.density, 0.65);
  assert.equal(grove.brush?.perspective, 0.4);
  assert.equal(
    asStudy(evaluate(migrate(study))).strokes.find((s) => s.brush?.tip === 'forest')?.brush?.density,
    0.65,
  );
  const art = (...args: string[]) => run('art', file, '--width', '288', ...args);
  assert.equal(art('--list').style, 'old-kingdom');
  art('--style', 'cartography', '--test', '--out', 'first.png');
  art('--out', 'again.png');
  assert.deepEqual(read('first.png'), read('again.png'));
  const { recipes } = art(
    '--tip',
    'coast',
    '--density',
    '0.22',
    '--ink',
    '0.27',
    '--perspective',
    '0.9',
    '--sheet',
    '--out',
    'sheet.png',
  );
  const { look } = JSON.parse(readFileSync(recipes[0], 'utf8'));
  assert.equal(look.style, 'old-kingdom');
  assert.deepEqual(look.brush, { tip: 'coast', density: 0.22, ink: 0.27, perspective: 0.9 });
  assert.throws(() => art('--tip', 'river', '--ink', '2'), /Expected --ink/);
  assert.throws(() => art('--tip', 'leaf', '--density', '0.1'), /map tip/);
  assert.throws(() => run('motion', file, '--style', 'old-kingdom'), /Motion supports/);
});

test('Light tips from Rattle reach the Art CLI and replay', (t) => {
  const { run, file } = workspace(t, example('moonwater'));
  const info = run('art', file, '--list');
  assert.deepEqual(info.lightTips, ['glow', 'mist', 'glitter', 'ripple']);
  assert.equal(info.brushes.glow, 2);
  assert.equal(info.brushes.ripple, 2);
  run('art', file, '--width', '256', '--test', '--out', 'water.png');
});

test('Art crops one area at any zoom and runs authored code once', (t) => {
  const { run, file, read } = workspace(t, example('print'));
  const { width } = run('art', file, '--list');
  const size = (name: string) => [read(name).readUInt32BE(16), read(name).readUInt32BE(20)];
  const crop = ['--crop', [0, 0, width / 4, width / 8].join()];
  run('art', file, '--width', '400', ...crop, '--test', '--out', 'corner.png');
  assert.deepEqual(size('corner.png'), [100, 50]);
  run('art', file, '--width', '800', ...crop, '--out', 'close.png');
  assert.deepEqual(size('close.png'), [200, 100]);
  run('art', file, '--width', '160', '--out', 'full.png');
  run('art', file, '--width', '160', '--crop', [0, 0, width, width].join(), '--out', 'whole.png');
  assert.deepEqual(read('whole.png'), read('full.png'));
  for (const bad of ['1,2,3', '0,0,0,9', '-1,0,9,9', '0,0,9,' + (width + 1), 'a,b,c,d', '0,,9,9'])
    assert.throws(() => run('art', file, '--crop=' + bad, '--out', 'bad.png'), /Expected --crop/);
  assert.throws(() => run('art', file, ...crop, '--sheet', '--out', 'bad.png'), /one still/);
  assert.throws(() => run('motion', file, ...crop, '--out', 'bad.png'), /sketchbook art/);

  const source = join(realpathSync(mkdtempSync(join(tmpdir(), 'sketchbook-once-'))), 'once.ts');
  t.after(() => rmSync(join(source, '..'), { recursive: true, force: true }));
  writeFileSync(
    source,
    `import { appendFileSync } from 'node:fs';
appendFileSync(${JSON.stringify(source + '.log')}, 'x');
export const study = { title: 'Once', width: 100, height: 100, paper: '#ffffff', strokes: [{ d: 'M9 9H60V60Z', color: '#224466', width: 0 }] };`,
  );
  run('art', source, '--test', '--out', 'once.png');
  assert.equal(readFileSync(source + '.log', 'utf8'), 'x');
});
