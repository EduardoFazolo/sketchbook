// Compile and run a trusted Rust-dialect generator with the installed rustc.
import { spawnSync } from 'node:child_process';
import { closeSync, openSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const MAX = 64 * 1024 * 1024;
// Comments, raw strings, strings and character literals pass through untouched.
const quoted = /\/\/[^\n]*|b?r(#*)"[\s\S]*?"\1|"(?:\\[\s\S]|[^"\\])*"|'(?:\\(?:u\{[^}]*\}|[\s\S])|[^'\\\n])'/y;

function blockComment(source: string, start: number) {
  let depth = 0;
  for (let i = start; i < source.length; i++) {
    const pair = source.slice(i, i + 2);
    if (pair === '/*') (depth++, i++);
    else if (pair === '*/' && (i++, !--depth)) return i + 1;
  }
  return source.length;
}
/** Rattle reads x<-1 as a comparison. rustc needs the space. */
export function rustSource(source: string) {
  if (/^\s*#!\[dialect\((?!Rust\))/.test(source)) throw Error('A .rt file needs the Rust dialect');
  source = source.replace(/^\s*#!\[dialect\(Rust\)\]/, '');
  let out = '';
  for (let i = 0; i < source.length; ) {
    const c = source[i];
    let end = i + 1;
    if (c === '/' && source[i + 1] === '*') end = blockComment(source, i);
    else if (c === '/' || c === '"' || c === "'" || (/[br]/.test(c) && !/\w/.test(source[i - 1] ?? ''))) {
      quoted.lastIndex = i;
      if (quoted.exec(source)) end = quoted.lastIndex;
    }
    out += source.slice(i, end);
    if (c === '<' && source[end] === '-') out += ' ';
    i = end;
  }
  return out;
}

function run(stage: string, bin: string, args: string[], dir: string, seconds: number, input?: string, env = process.env) {
  // Files instead of pipes, so large JSON never blocks the generator.
  const files = [input ? openSync(input, 'r') : ('ignore' as const), openSync(join(dir, 'stdout'), 'w'), openSync(join(dir, 'stderr'), 'w')];
  const result = spawnSync(bin, args, { cwd: dir, env, timeout: seconds * 1000, killSignal: 'SIGKILL', stdio: files });
  for (const f of files) if (typeof f === 'number') closeSync(f);
  const code = (result.error as NodeJS.ErrnoException | undefined)?.code;
  if (code === 'ENOENT' && stage === 'rustc')
    throw Error('rustc is not on PATH. Install Rust from https://rustup.rs, or author in TypeScript or JSON.');
  if (code === 'ETIMEDOUT') throw Error(stage + ' ran longer than ' + seconds + ' s');
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw Error(stage + ' failed\n' + readFileSync(join(dir, 'stderr'), 'utf8').slice(0, 8192));
}

/** Returns the JSON text printed by the generator. `dir` is a scratch folder owned by the caller. */
export function runNative(source: string, dir: string, input?: string) {
  writeFileSync(join(dir, 'generator.rs'), rustSource(source));
  run('rustc', 'rustc', ['--edition=2021', '-Aunused', 'generator.rs'], dir, 60);
  const exe = join(dir, process.platform === 'win32' ? 'generator.exe' : 'generator');
  writeFileSync(join(dir, 'input.json'), (input ? JSON.stringify(JSON.parse(readFileSync(input, 'utf8'))) : 'null') + '\n');
  // Limits accidental writes and network use. It is not a boundary for hostile code.
  const guard = '(version 1)(allow default)(deny network* file-write* process-fork)';
  const [bin, args] = process.platform === 'darwin' ? ['/usr/bin/sandbox-exec', ['-p', guard, exe]] : [exe, []];
  const env = process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {};
  run('generator', bin, args, dir, 10, join(dir, 'input.json'), env as NodeJS.ProcessEnv);
  if (statSync(join(dir, 'stdout')).size > MAX) throw Error('Generator output exceeds 64 MiB');
  return readFileSync(join(dir, 'stdout'), 'utf8');
}
