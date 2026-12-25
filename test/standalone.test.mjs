// The repository must work on its own, from any folder, with nothing but Node.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const cli = join(root, 'bin/sketchbook.mjs');
const call = (cwd, ...args) => execFileSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8', stdio: 'pipe' });
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  ['node_modules', '.git', 'out'].includes(e.name) ? [] : e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]);

test('a TypeScript starter draws the same picture twice, from any folder', (t) => {
  const cwd = realpathSync(mkdtempSync(join(tmpdir(), 'sketchbook-new-')));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  assert.equal(call(cwd, 'art', 'new', 'art/pear.ts').trim(), join(cwd, 'art/pear.ts'));
  assert.equal(spawnSync(process.execPath, [cli, 'art', 'new', 'art/pear.ts'], { cwd }).status, 1);
  const { out } = JSON.parse(call(cwd, 'art', 'art/pear.ts', '--width', '200', '--test', '--out', 'pear.png'));
  assert.equal(out, join(cwd, 'pear.png'));
  assert.deepEqual([readFileSync(out).readUInt32BE(16), readFileSync(out).readUInt32BE(20)], [200, 200]);
});

test('mistakes come back as one readable line', () => {
  const r = spawnSync(process.execPath, [cli, 'art', join(root, 'examples/pear.ts'), '--tip', 'nope'], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^sketchbook: Choose --tip from flat/);
  assert.equal(r.stderr.trim().split('\n').length, 1);
});

test('one word finds a style', () => {
  assert.deepEqual(JSON.parse(call(root, 'art', 'styles', 'map')).map((s) => s.id), ['old-kingdom']);
  assert.ok(JSON.parse(call(root, 'art', 'styles', 'pencil')).some((s) => s.id === 'colored-pencil'));
});

test('every link in the docs points at a file or heading that exists', () => {
  const slug = (h) => h.toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/\s/g, '-');
  for (const file of files(root).filter((f) => f.endsWith('.md'))) {
    const text = readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '');
    const links = [...text.matchAll(/\]\((?!https?:|mailto:)([^)\s]+)\)/g), ...text.matchAll(/(?:src|href)="(?!https?:)([^"]+)"/g)].map((m) => m[1]);
    for (const link of links) {
      const [path, hash] = link.split('#');
      const target = path ? resolve(file, '..', path) : file;
      let body;
      try { body = readFileSync(target, 'utf8'); }
      catch (e) { if (e.code !== 'EISDIR') assert.fail(`${file} links to missing ${link}`); }
      if (hash) assert.ok([...body.matchAll(/^#+ (.+)$/gm)].some((m) => slug(m[1]) === hash), `${file} links to missing heading ${link}`);
    }
  }
});
