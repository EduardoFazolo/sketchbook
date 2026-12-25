// sketchbook film <file.ts>. Every frame is a full Sketchbook drawing.
import { execFile, execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { parseArgs, promisify } from 'node:util';
import type { Film } from './film-frames.ts';
import { BUN, plainErrors } from './platform.ts';

plainErrors();
const usage = 'Use sketchbook film <file.ts> --out film.mp4|film.gif|sheet.png [--width 960] [--from s] [--to s] [--audio file.wav]';
const {
  positionals: [file, ...extra],
  values: v,
} = parseArgs({
  allowPositionals: true,
  options: { out: { type: 'string' }, width: { type: 'string' }, from: { type: 'string' }, to: { type: 'string' }, audio: { type: 'string' } },
});
if (!file || extra.length || !v.out) throw Error(usage);
const out = resolve(v.out), kind = extname(out);
if (!['.mp4', '.gif', '.png'].includes(kind) || (v.audio && kind !== '.mp4')) throw Error(usage);
const source = resolve(file);
const film: Film | undefined = (await import(source)).film;
if (!film || typeof film.draw !== 'function' || !(film.fps >= 1 && film.fps <= 60) || !(film.seconds > 0 && film.seconds <= 600))
  throw Error('Export film = { fps, seconds, draw(time, phase) } with 1 to 60 fps and up to 600 seconds');
const width = Number(v.width ?? (kind === '.png' ? 400 : 960));
if (!Number.isInteger(width) || width < 100 || width > 3840 || width % 2) throw Error('Expected an even --width from 100 to 3840');
const count = Math.round(film.fps * film.seconds);
const first = Math.round(Number(v.from ?? 0) * film.fps), last = Math.min(count, Math.round(Number(v.to ?? film.seconds) * film.fps));
if (!(first >= 0 && last > first)) throw Error('Expected --from before --to, in seconds');
// A sheet shows twelve moments spread over the film. Look at it before rendering everything.
const cells = Math.min(12, last - first);
const frames = kind === '.png'
  ? Array.from({ length: cells }, (_, i) => first + Math.floor((i * (last - first)) / cells))
  : Array.from({ length: last - first }, (_, i) => first + i);
const type = kind === '.mp4' ? 'jpeg' : 'png';

const dir = mkdtempSync(join(tmpdir(), 'sketchbook-film-'));
try {
  const entry = join(dir, 'entry.ts'), bundle = join(dir, 'bundle.mjs');
  writeFileSync(entry, `import { film } from ${JSON.stringify(source)};
import { paintFrames } from ${JSON.stringify(join(import.meta.dirname, 'film-frames.ts'))};
export default () => { const d = globalThis.sketchbookData; return paintFrames(film, d.list, d.width, d.type); };`);
  execFileSync(BUN, ['build', entry, '--target=browser', '--outfile', bundle], { timeout: 15000, stdio: 'pipe' });
  const size = Math.max(1, Math.min(12, Math.floor(1.2e7 / (width * width * 0.6))));
  const jobs: { list: number[]; at: number }[] = [];
  for (let i = 0; i < frames.length; i += size) jobs.push({ list: frames.slice(i, i + size), at: i });
  let done = 0;
  const work = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const data = join(dir, 'job-' + job.at + '.json');
      writeFileSync(data, JSON.stringify({ list: job.list, width, type }));
      const { stdout } = await promisify(execFile)(process.execPath, [join(import.meta.dirname, 'raster.ts'), bundle, data], { encoding: 'utf8', maxBuffer: 512 * 1024 * 1024, timeout: 600000 });
      JSON.parse(stdout).result.forEach((image: string, i: number) =>
        writeFileSync(join(dir, String(job.at + i).padStart(5, '0') + '.' + type), Buffer.from(image, 'base64')));
      done += job.list.length;
      if (process.stderr.isTTY) process.stderr.write(`\r${done}/${frames.length}`);
    }
  };
  // Leave the machine usable. Four workers are enough for painting on the CPU.
  await Promise.all(Array.from({ length: Math.min(4, Math.max(1, availableParallelism() - 2), jobs.length) }, work));
  if (process.stderr.isTTY) process.stderr.write('\n');
  mkdirSync(dirname(out), { recursive: true });
  const pictures = ['-framerate', String(film.fps), '-i', join(dir, '%05d.' + type)];
  const temp = join(dir, 'film' + kind);
  const encode =
    kind === '.mp4'
      ? [...pictures, ...(v.audio ? ['-i', resolve(v.audio), '-c:a', 'aac', '-b:a', '224k'] : []), '-t', String(frames.length / film.fps), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-movflags', '+faststart', temp]
      : kind === '.gif'
        ? [...pictures, '-filter_complex', 'split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle', temp]
        : [...pictures, '-vf', `tile=${Math.min(4, cells)}x${Math.ceil(cells / 4)}:padding=8:color=white`, '-frames:v', '1', temp];
  execFileSync('ffmpeg', ['-v', 'error', ...encode], { stdio: 'pipe' });
  try { renameSync(temp, out); }
  catch { writeFileSync(out, (await import('node:fs')).readFileSync(temp)); }
  console.log(JSON.stringify({ out, frames: frames.length, fps: film.fps, width }));
} finally {
  rmSync(dir, { recursive: true, force: true });
}
