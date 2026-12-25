// Command line checks, first half. This uses the installed Rust compiler.
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { compile, evaluate } from './compile.ts';
import { asBook } from './host.ts';
import { decode, pack, keyInput } from './wire.ts';
import { pose } from '../host/mannequin/pose.ts';
import { track } from '../host/mannequin/tween.ts';
import { original } from '../host/accidents.ts';
import { forms } from '../host/mannequin/volume.ts';
const example = (id: string) => compile(import.meta.dirname + '/examples/' + id + '.rt');
function close(a: number[], b: number[]) {
  assert.equal(a.length, b.length);
  for (let i = 0; i < a.length; i++)
    assert.ok(Math.abs(a[i] - b[i]) < 1e-9, `offset ${i} · ${a[i]} vs ${b[i]}`);
}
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

test('Art reuses brush recipes and exports a single grain-free native texture', (t) => {
  const { run, file, read } = workspace(t, example('print'));
  const info = run('art', file, '--list');
  assert.equal(info.width, info.height);
  assert.ok(info.media.includes('Gouache'));
  const { recipes } = run('art', file, '--sheet', '--width', '128', '--out', 'sheet.png');
  const options = ['--recipe', recipes[0], '--width', '128'];
  run('art', file, ...options, '--out', 'still.png');
  run(file, '--study', ...options, '--out', 'legacy.png');
  assert.deepEqual(read('legacy.png'), read('still.png'));
  const { material } = run('art', file, ...options, '--texture', '--test', '--out', 'assets/art/print.png');
  assert.deepEqual(material, {
    id: 'print',
    kind: 'photo_pbr',
    photo: 'art/print.png',
    resolution: 128,
    hex_untile: false,
    mipmaps: true,
  });
  const png = read('assets/art/print.png');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [128, 128]);
  assert.notDeepEqual(png, read('still.png'));
  assert.throws(() => run('art', file, '--texture', '--sheet', '--out', 'bad.png'), /single artwork/);
  assert.throws(() => run('art', file, '--texture', '--width', '300', '--out', 'bad.png'), /texture width/);
});

test('native pose, hold, interpolated bones and full ink volumes', (t) => {
  const clip = example('reach');
  const { run, file, read } = workspace(t, clip);
  const { timing } = run('motion', file, '--list');
  assert.deepEqual(timing, { fps: 24, frames: 25, seconds: 25 / 24, review: [0, 9, 24] });
  run('motion', file, '--width', '160', '--out', 'review.png');
  run(file, '--sheet', '--width', '160', '--out', 'legacy.png');
  assert.deepEqual(read('review.png'), read('legacy.png'));
  assert.equal(run('motion', file, '--frame', '9', '--out', 'single.png').panels.length, 1);
  const { frames } = decode(clip);
  const rest = pose({}),
    reach = pose({
      up: [0.22, 1, 0],
      ra: [
        [1, 0.2, 0.1],
        [1, 0, 0],
      ],
    });
  const sample = track([
    [0, rest],
    [9, reach],
    [12, reach],
    [24, rest],
  ]);
  assert.equal(frames.length, 25);
  frames.forEach(({ bodies: [b] }, i) => close(pack(b), pack(sample(i)[0])));
  const rings = (b: typeof rest) =>
    forms(b).flatMap((f) => f.rings.flatMap((r) => r.flatMap((v) => v.toArray())));
  close(rings(frames[9].bodies[0]), rings(reach));
  assert.equal(asBook(clip, 9).shots[0].id, 'frame-9');
  assert.throws(() => asBook(clip, 25));
  assert.throws(() => keyInput([0, 0], sample));
  clip.frames[0].actors[0].pop();
  assert.throws(() => decode(clip));
});
test('Rattle brush passes, custom tufts, recipe overrides and paper-free textures', (t) => {
  const source = evaluate(`fn main() {
    let a = book::path("M0 0H128V128H0Z","#c99d71",0.,"");
    let b = book::brush("M8 30Q55 122 111 22","#196d8c",26.,"filbert",0.9,0.2,0.15,0.45,2);
    let c = book::tufts(book::path("M10 92L110 65","#efffff",21.,""),"flat",0.9,0.5,0.,0.4,3,&[1.,0.,0.6,1.]);
    println!("{}",book::study("Test",128,128,"#eeeedd",&[a,b,c],None));
  }`);
  const { run, file, read } = workspace(t, source);
  const info = run('art', file, '--list');
  assert.deepEqual(info.passes, [1, 1, 1]);
  assert.equal(info.brushes.filbert, 1);
  assert.deepEqual(source.strokes[2].brush.profile, [1, 0, 0.6, 1]);
  const art = (...args: string[]) => run('art', file, ...args);
  art('--pass', '1', '--grain', '0', '--out', 'base.png');
  art('--pass', '2', '--grain', '0', '--out', 'body.png');
  art('--grain', '0', '--test', '--out', 'all.png');
  art('--width', '128', '--texture', '--out', 'material.png');
  assert.notDeepEqual(read('base.png'), read('body.png'));
  assert.notDeepEqual(read('body.png'), read('all.png'));
  assert.deepEqual(read('material.png'), read('all.png'));
  const { recipes } = art(
    '--sheet',
    '--tip',
    'fan',
    '--dry',
    '0.7',
    '--scumble',
    '18',
    '--out',
    'choices.png',
  );
  assert.equal(JSON.parse(readFileSync(recipes[0], 'utf8')).look.brush.dry, 0.7);
  assert.throws(() => art('--tip', 'round', '--mix', '2'), /Expected --mix/);
  assert.throws(() => art('--pass', '4'), /Expected --pass/);
});

test('September Bend travels between subjects, saved recipes and native textures', (t) => {
  const data = example('print');
  const { run, file, read } = workspace(t, data);
  const style = 'september-bend';
  const art = (...args: string[]) => run('art', file, '--width', '128', ...args);
  const [preset] = run('art', 'styles');
  assert.equal(preset.id, style);
  assert.ok(preset.keywords.includes('hand painted'));
  assert.equal(run('art', 'styles', 'a scene with visible brushstrokes')[0].id, style);
  assert.deepEqual(run('art', 'styles', 'neon pixel art'), []);
  assert.equal(art('--style', 'HAND-PAINTED', '--list').style, style);
  assert.equal(art('--style', 'September Bend', '--list').style, style);
  assert.throws(
    () => art('--style', 'a scene with visible brushstrokes', '--list'),
    /Unknown Sketchbook Art style/,
  );
  assert.throws(() => art('--style', 'missing', '--list'), /Unknown Sketchbook Art style/);
  art('--texture', '--out', 'original.png');
  art('--style', style, '--texture', '--test', '--out', 'styled.png');
  assert.notDeepEqual(read('original.png'), read('styled.png'));
  art('--style', style, '--grain', '0', '--out', 'paperless.png');
  assert.deepEqual(read('paperless.png'), read('styled.png'));
  const { recipes } = art('--style', 'storybook', '--sheet', '--out', 'ideas.png');
  assert.equal(JSON.parse(readFileSync(recipes[0], 'utf8')).look.style, style);
  assert.equal(art('--recipe', recipes[0], '--out', 'again.png').style, style);
  const other = evaluate(`fn main(){
    let fill=book::path("M5 5H122V122H5Z","#215978",0.,"");
    println!("{}",book::styled(book::study("Panel",128,128,"#eeeedd",&[fill],None),"september-bend"));
  }`);
  const panel = workspace(t, other);
  assert.equal(panel.run('art', file, '--list').style, style);
  panel.run('art', file, '--pass', '1', '--out', 'block.png');
  panel.run('art', file, '--out', 'finished.png');
  assert.notDeepEqual(panel.read('block.png'), panel.read('finished.png'));
});

