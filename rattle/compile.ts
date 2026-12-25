// Trusted .rt sources compile and run locally. Baked books need no compiler.
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import {
  realpathSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  rmSync,
  existsSync,
} from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { runNative } from './native.ts';
const here = import.meta.dirname;
const modules = {
  cel: 'cel',
  profile: 'modeling/profile',
  mannequin: 'modeling/mannequin',
  motion: 'gameplay/motion',
  mechanics: 'gameplay/mechanics',
  paint: 'art/paint',
  camera: 'camera',
  timeline: 'timeline',
  book: 'book',
};
export function program(author: string) {
  const libraries = Object.entries(modules)
    .map(([name, path]) => 'mod ' + name + ' {\n' + readFileSync(join(here, path + '.rt'), 'utf8') + '\n}')
    .join('\n');
  return (
    String.raw`#![dialect(Rust)]
fn quote(s:&str)->String{
 let mut q=String::from("\"");
 for c in s.chars(){match c{
 '"' => q.push_str("\\\""), '\\'=>q.push_str("\\\\"),
 c if (c as u32)<32 =>q.push_str(&format!("\\u{:04x}",c as u32)),
 _=>q.push(c)
 }}
 q.push('"');q
}
` +
    libraries +
    '\n' +
    author
  );
}
export function compile(source: string, input?: string) {
  const arg = input ? resolve(input) : source.slice(0, -3) + '.keys.json';
  // Share a take across edits without copying its timing or camera track.
  // Only explicit, local, single-level Rattle fragments enter the worker.
  const base = realpathSync(dirname(source));
  const author = readFileSync(source, 'utf8').replace(/^\s*\/\/ @include (\S+)\s*$/gm, (_, name: string) => {
    if (!/^(?:[\w-]+\/)*[\w-]+\.rt$/.test(name)) throw Error('Expected a local Rattle fragment');
    const path = realpathSync(join(base, name));
    if (!path.startsWith(base + sep) || !path.endsWith('.rt')) throw Error('Invalid Rattle fragment path');
    const fragment = readFileSync(path, 'utf8');
    if (/^\s*\/\/ @include /m.test(fragment)) throw Error('Nested Rattle fragments are unsupported');
    return fragment;
  });
  return evaluate(author, input || existsSync(arg) ? arg : undefined);
}
export function evaluate(author: string, input?: string) {
  const dir = mkdtempSync(join(tmpdir(), 'sketchbook-job-'));
  try {
    // A host application can supply its own Rattle runner, called as <bin> rattle <file> [--input <file>].
    const host = process.env.OPENMOG_BIN;
    if (!host) return JSON.parse(runNative(program(author), dir, input));
    const file = join(dir, 'generator.rt');
    writeFileSync(file, program(author));
    const result = execFileSync(host, ['rattle', file, ...(input ? ['--input', input] : [])], {
      cwd: process.env.OPENMOG_ROOT || dir,
      encoding: 'utf8',
      timeout: 32000,
      maxBuffer: 64 * 1024 * 1024 + 1,
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    return JSON.parse(result);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
