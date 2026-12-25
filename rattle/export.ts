// The generator runs once. Every preview and batch uses that same take.
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync, renameSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { BUN, plainErrors } from '../host/platform.ts';
import { compile } from './compile.ts';
import { motionStyle } from '../host/art-style.ts';
import { decode } from './wire.ts';
plainErrors();
const {
  positionals: [source],
  values: { input, out, finish, style, audio, clean, width: widthArg },
} = parseArgs({
  allowPositionals: true,
  options: {
    input: { type: 'string' },
    out: { type: 'string' },
    width: { type: 'string' },
    finish: { type: 'string' },
    style: { type: 'string' },
    audio: { type: 'string' },
    clean: { type: 'boolean' },
  },
});
if (style !== undefined) motionStyle(style);
const html = out?.endsWith('.html');
if (!source || !out || (!html && !out.endsWith('.mp4')) || (html && (audio || clean || widthArg)))
  throw Error(
    'sketchbook motion export <clip.rt|clip.sketch.json> [--input keys.json] [--finish ink.ts] [--style colored-pencil] --out player.html | --out movie.mp4 [--audio file.wav] [--width 1280] [--clean]',
  );
const here = import.meta.dirname;
const width = Number(widthArg ?? 1280);
if (!Number.isInteger(width) || width % 32 !== 0 || width < 160 || width > 3840)
  throw Error('Use a width of 160–3840 divisible by 32');
const data = source.endsWith('.rt')
  ? compile(resolve(source), input)
  : JSON.parse(readFileSync(source, 'utf8'));
const { frames, fps } = decode(data);
mkdirSync(dirname(out), { recursive: true });
const dir = mkdtempSync(join(tmpdir(), 'sketchbook-export-'));
try {
  const entry = join(dir, 'entry.ts'),
    bundle = join(dir, 'bundle.mjs');
  const path = (name: string) => JSON.stringify(join(here, name));
  writeFileSync(join(dir, 'clip.json'), JSON.stringify(data));
  const prelude = `import data from './clip.json';
import {decode} from ${path('wire.ts')};
import {mount,plain} from ${path('play.ts')};
${finish ? 'import {finish} from ' + JSON.stringify(resolve(finish)) + ';' : ''}
${style ? 'import {finishPencil} from ' + path('../host/colored-pencil.ts') + ';' : ''}
const take=decode(data),drawFrame=${finish ? 'finish(take,data)' : 'plain(take)'};
const render=${style ? '(g,f,fx)=>{drawFrame(g,f,fx);finishPencil(g)}' : 'drawFrame'};`;
  writeFileSync(
    entry,
    prelude +
      (html
        ? `mount(take,render,${!!finish});`
        : `export default ()=>{
 const canvas=document.createElement('canvas');canvas.width=${width};canvas.height=${(width * 9) / 16};
 const g=canvas.getContext('2d',{willReadFrequently:true});
 const images=[];
 for(let f=start;f<end;f++){
 render(g,f,${!clean});
 images.push(canvas.toDataURL('image/jpeg',.978).split(',')[1])
 }
 return images
 }`),
  );
  execFileSync(BUN, ['build', entry, '--target=browser', '--minify', '--outfile', bundle], {
    timeout: 15000,
  });
  const script = readFileSync(bundle, 'utf8');
  if (html) {
    const page = readFileSync(join(here, 'play.html'), 'utf8');
    writeFileSync(
      out,
      page.replace('/* BUILD */', () => script.replace(/<\/script/gi, '<\\/script')),
    );
  } else {
    const step = Math.max(1, Math.min(40, Math.floor(40000000 / (width * width))));
    const batch = join(dir, 'batch.mjs');
    for (let start = 0; start < frames.length; start += step) {
      const end = Math.min(frames.length, start + step);
      writeFileSync(batch, `const start=${start},end=${end};\n` + script);
      const { result } = JSON.parse(
        execFileSync(process.execPath, [join(here, '../host/raster.ts'), batch], {
          timeout: 28000,
          encoding: 'utf8',
          maxBuffer: 96 * 1024 * 1024,
        }),
      );
      if (result.length !== end - start) throw Error('Incomplete batch');
      result.forEach((image: string, i: number) =>
        writeFileSync(join(dir, start + i + '.jpg'), Buffer.from(image, 'base64')),
      );
      console.log(end + '/' + frames.length);
    }
    const work = mkdtempSync(join(dirname(out), '.encode-'));
    try {
      const temp = join(work, 'pencil.mp4');
      execFileSync(
        'ffmpeg',
        [
          '-v',
          'error',
          '-framerate',
          String(fps),
          '-i',
          join(dir, '%d.jpg'),
          ...(audio ? ['-i', audio, '-c:a', 'aac', '-b:a', '224k'] : []),
          '-t',
          String(frames.length / fps),
          '-c:v',
          'libx264',
          '-threads',
          '6',
          '-pix_fmt',
          'yuv420p',
          '-crf',
          '15',
          '-preset',
          'veryfast',
          '-movflags',
          '+faststart',
          temp,
        ],
        { stdio: 'inherit' },
      );
      renameSync(temp, out);
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  }
  console.log(resolve(out));
} finally {
  rmSync(dir, { recursive: true, force: true });
}
