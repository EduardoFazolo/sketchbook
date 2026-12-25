import { existsSync, readFileSync, writeFileSync, mkdtempSync, rmSync, mkdirSync, renameSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { compile } from './compile.ts';
import { asBook, asStudy } from './host.ts';
import { impactTrack, type ImpactKeys } from '../host/impact.ts';
type Options = {
  style?: string;
  study?: boolean;
  frame?: string;
  input?: string;
  bake?: boolean;
  out?: string;
};
// Reuse the existing entry, sheet, viewer and handoff commands, including
// their validation. The temporary module contains literal data only.
export function prepare(source: string, dir: string, v: Options, workflow?: string) {
  const frame = v.frame === undefined ? undefined : Number(v.frame);
  if (frame !== undefined && (!Number.isInteger(frame) || frame < 0 || v.study || v.bake))
    throw Error('Use --frame N with a clip');
  const baked = source.endsWith('.sketch.json');
  if (baked && (v.input || v.bake)) throw Error('Already baked');
  const data = baked ? JSON.parse(readFileSync(source, 'utf8')) : compile(source, v.input);
  const study = data.format === 'sketchbook/paths/1';
  if (workflow === 'art' && !study)
    throw Error('Art expects a brush study. Use sketchbook <file> for layered books or motion for clips.');
  if (study && v.bake && v.style !== undefined) data.artStyle = v.style;
  if (study) asStudy(data);
  else if (data.format === 'sketchbook/impact/1') {
    if (!v.bake) throw Error('Use --bake --out track.json for impact delivery');
    const expected = impactTrack(
      data.keys as ImpactKeys,
      data,
      { power: data.frames[0].power, fx: data.frames[0].fx },
      data.fps,
    );
    if (data.contactFrame !== expected.contactFrame || data.frames.length !== expected.frames.length)
      throw Error('Invalid impact track');
  } else asBook(data, frame);
  if (v.bake) {
    if (!v.out?.endsWith('.json')) throw Error('Use --bake --out name.sketch.json');
    const file = resolve(v.out);
    if (
      file === resolve(v.input ?? source.slice(0, -3) + '.keys.json') ||
      (existsSync(file) && !file.endsWith('.sketch.json'))
    )
      throw Error('Protecting input or existing JSON. Use a separate .sketch.json output.');
    mkdirSync(dirname(file), { recursive: true });
    const work = mkdtempSync(join(dirname(file), '.bake-'));
    try {
      writeFileSync(join(work, 'recipe'), JSON.stringify(data) + '\n');
      renameSync(join(work, 'recipe'), file);
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
    console.log(file);
    process.exit(0);
  }
  if (study !== !!v.study)
    throw Error(study ? 'Add --study to open a brush study' : 'Remove --study to open a book');
  const tmp = mkdtempSync(join(dir, 'rattle-'));
  process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
  const out = join(tmp, 'index.ts');
  writeFileSync(join(tmp, 'data.json'), JSON.stringify(data));
  const fn = study ? 'asStudy' : 'asBook';
  const path = JSON.stringify(resolve(import.meta.dirname, 'host.ts'));
  writeFileSync(
    out,
    'import data from "./data.json" with {type:"json"};import {' +
      fn +
      '} from ' +
      path +
      ';export ' +
      (study ? 'const study=' : 'default ') +
      fn +
      '(data' +
      (frame === undefined ? '' : ',' + frame) +
      ');',
  );
  const timing =
    data.format === 'sketchbook/clip/1'
      ? {
          fps: data.fps,
          frames: data.frames.length,
          seconds: data.frames.length / data.fps,
          review: data.review,
        }
      : undefined;
  return { source: out, timing };
}
