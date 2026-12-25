// Compile a trusted project book locally.
import { mkdtempSync, readFileSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { branch, original, validateDrawing, type Drawing, type BrushStudy } from './accidents.ts';
import { artStyle, findArtStyles, resolveArtStyle, motionStyle, styleBrush } from './art-style.ts';
import { isMapTip, mapControls, mapTips } from './atlas.ts';
import { tips, type Brush } from './bristles.ts';
import type { Box } from './crop.ts';
import { lightTips } from './light.ts';
import { media } from './marks.ts';
import { motionPose } from './motion.ts';
import { channels, validateRig } from './rig.ts';
import { BUN, plainErrors, slash } from './platform.ts';
import { carry, modes, validateBook, type Mode, type SavedBook } from './studies.ts';
import { alternatives, check, levels, type Book, type Recipe } from './paint.ts';
plainErrors();
const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const workflow = ['art', 'motion'].includes(args[0]) ? args.shift() : undefined;
const {
  positionals: [file, ...extra],
  values: v,
} = parseArgs({
  args,
  options: {
    list: { type: 'boolean' },
    style: { type: 'string' },
    'list-styles': { type: 'boolean' },
    input: { type: 'string' },
    bake: { type: 'boolean' },
    frame: { type: 'string' },
    carry: { type: 'string' },
    mode: { type: 'string' },
    handoff: { type: 'boolean' },
    'check-scene': { type: 'boolean' },
    'layout-only': { type: 'boolean' },
    focus: { type: 'string' },
    out: { type: 'string' },
    shot: { type: 'string' },
    level: { type: 'string' },
    width: { type: 'string' },
    recipe: { type: 'string' },
    reference: { type: 'string' },
    vary: { type: 'string' },
    round: { type: 'string' },
    html: { type: 'boolean' },
    paint: { type: 'boolean' },
    pad: { type: 'boolean' },
    study: { type: 'boolean' },
    medium: { type: 'string' },
    density: { type: 'string' },
    perspective: { type: 'string' },
    ink: { type: 'string' },
    tip: { type: 'string' },
    load: { type: 'string' },
    dry: { type: 'string' },
    mix: { type: 'string' },
    variation: { type: 'string' },
    pass: { type: 'string' },
    grain: { type: 'string' },
    scumble: { type: 'string' },
    texture: { type: 'boolean' },
    crop: { type: 'string' },
    pose: { type: 'string' },
    clip: { type: 'string' },
    phase: { type: 'string' },
    spread: { type: 'string' },
    batches: { type: 'string' },
    sheet: { type: 'boolean' },
    test: { type: 'boolean' },
  },
  allowPositionals: true,
});
// A phrase finds its preset. A loose word such as "map" finds any preset that mentions it.
function searchStyles(query: string) {
  const exact = findArtStyles(query);
  const words = query.toLowerCase().split(/\W+/).filter(Boolean);
  if (exact.length || !words.length) return exact;
  return findArtStyles().filter((s) => {
    const text = [s.id, s.name, s.description, ...s.keywords].join(' ').toLowerCase();
    return words.every((w) => text.includes(w));
  });
}
if (v['list-styles'] || (workflow === 'art' && file === 'styles')) {
  if (workflow !== 'art' || (v['list-styles'] ? args.length !== 1 : Object.keys(v).length))
    throw Error('Use sketchbook art styles [description]');
  console.log(
    JSON.stringify(
      searchStyles(extra.join(' ')).map((s) =>
        s.id === 'old-kingdom' ? { ...s, mapTips, mapControls } : s,
      ),
      null,
      2,
    ),
  );
  process.exit(0);
}
if (v.style !== undefined) {
  if (workflow === 'motion') {
    if (v.level !== undefined || v.bake || v.study)
      throw Error('Use --style on a Motion render, separately from --level, --bake or --study.');
    v.level = motionStyle(v.style).name;
    delete v.style;
  } else {
    if (workflow !== 'art' || !file) throw Error('Use sketchbook art <file> --style september-bend');
    v.style = resolveArtStyle(v.style);
  }
}
if (!file) {
  console.log(
    'sketchbook <book.rt|book.sketch.json> [--input keys.json] [--bake --out book.sketch.json | --frame N | usual book options]',
  );
  console.log('sketchbook <book.ts> --check-scene [--shot id] [--recipe file.json]');
  console.log(
    'sketchbook <study.ts> --study [--list | --pose name | --clip name --phase 0..1] [--html | --sheet] [--recipe path] [--out path]',
  );
  console.log(
    'sketchbook <book.ts> [--list | --html [--reference frame.png] | --sheet | --shot id | --recipe file.json] [--vary layer --mode design|silhouette|placement|palette|camera|viewpoint|seed|mix --round 0] [--carry layer,layer] [--handoff --focus layer] [--width 1200] [--level graphite|values|gouache|fine|oil|colored-pencil] [--out path]',
  );
  process.exit(0);
}
if (workflow && extra.length) throw Error('Expected one Sketchbook source');
const art = workflow === 'art';
if (workflow && v.bake && Object.keys(v).some((k) => !['bake', 'input', 'out', 'style'].includes(k)))
  throw Error('Bake the source first, then use drawing options with the baked file.');
if (art) v.study = true;
const controls = ['density', 'perspective', 'ink', 'load', 'dry', 'mix', 'variation'] as const;
const brushOptions = ['tip', 'pass', 'grain', 'scumble', ...controls] as const;
if (!art && (v.texture || v.crop !== undefined || v.medium !== undefined || brushOptions.some((k) => v[k] !== undefined)))
  throw Error('Use sketchbook art <file> for painting options');
if (controls.some((k) => v[k] !== undefined) && !v.tip)
  throw Error('Choose --tip before adjusting brush controls');
if (v.tip !== undefined && v.medium !== undefined) throw Error('Choose either --medium or --tip');
if (art && (v.frame !== undefined || v.clip !== undefined || v.phase !== undefined || v.pose !== undefined))
  throw Error('For animation use sketchbook motion or sketchbook <file> --study for rig controls');
if (v.texture && (!v.out?.endsWith('.png') || v.html || v.sheet || v.list || v.bake))
  throw Error('Use --texture --out path.png for a single artwork');
if (v.crop !== undefined && (v.html || v.sheet || v.list || v.texture || v.bake))
  throw Error('Use --crop x,y,width,height for one still');
if (v.reference && (!v.html || v.study || !/\.(png|jpe?g)$/i.test(v.reference)))
  throw Error('Use --reference <frame.png|jpg> with a book and --html');
if ((v.paint || v.pad) && !v.html) throw Error('Use --paint or --pad with --html');
let source = resolve(file);
const dir = resolve('out/.sketchbook', workflow ?? '');
let timing;
if (source.endsWith('.rt') || source.endsWith('.sketch.json')) {
  const { prepare } = await import('../rattle/load.ts');
  const prepared = prepare(source, tmpdir(), v, workflow);
  source = prepared.source;
  timing = prepared.timing;
  // A clip opens on its review poses unless the caller selects a frame or another operation.
  if (
    workflow === 'motion' &&
    timing &&
    Object.keys(v).every((k) => ['out', 'width', 'level', 'test', 'input'].includes(k))
  )
    v.sheet = true;
  delete v.input;
  delete v.frame;
} else if (v.bake || v.input !== undefined || v.frame !== undefined) {
  throw Error('Use --bake, --input or --frame with a Rattle book');
}

function bundleEntry(code: string, html?: { page: string; out: string }, data?: unknown) {
  const tmp = mkdtempSync(join(tmpdir(), 'sketchbook-build-'));
  try {
    const entry = join(tmp, 'entry.ts'),
      bundle = join(tmp, 'bundle.mjs');
    writeFileSync(entry, code);
    execFileSync(BUN, ['build', entry, '--target=browser', '--outfile', bundle], { timeout: 10000, stdio: 'pipe' });
    const input = join(tmp, 'data.json');
    if (data) writeFileSync(input, JSON.stringify(data));
    if (!html)
      return JSON.parse(
        execFileSync(process.execPath, [join(here, 'raster.ts'), bundle, ...(data ? [input] : [])], {
          encoding: 'utf8',
          timeout: art ? 300000 : 27000,
          stdio: ['ignore', 'pipe', 'pipe'],
          maxBuffer: 96 * 1024 * 1024,
        }),
      );
    const js = readFileSync(bundle, 'utf8').replace(/<\/script/gi, '<\\/script');
    let page = readFileSync(join(here, html.page), 'utf8');
    if (v.reference) {
      const format = /\.png$/i.test(v.reference) ? 'png' : 'jpeg';
      const url = 'data:image/' + format + ';base64,' + readFileSync(v.reference).toString('base64');
      // A sibling of the canvas for review only. Never pass photo pixels to a drawing or export.
      page = page.replace(
        '<!-- REFERENCE -->',
        () => '<img id="reference" hidden alt="Fixed reference frame" src="' + url + '">',
      );
    }
    writeFileSync(
      html.out,
      page.replace('/* BUILD */', () => js),
    );
    console.log(html.out);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

if (v.study) {
  if (
    Object.keys(v).some(
      (k) =>
        ![
          'study',
          'style',
          'medium',
          ...brushOptions,
          'texture',
          'crop',
          'list',
          'pose',
          'clip',
          'phase',
          'html',
          'out',
          'round',
          'width',
          'spread',
          'batches',
          'sheet',
          'test',
          'recipe',
        ].includes(k),
    ) ||
    (v.html && (v.sheet || v.width || v.test)) ||
    (!v.sheet && v.batches) ||
    (!v.html && !v.sheet && (v.spread || v.round))
  )
    throw Error(
      art
        ? 'Use sketchbook art <file> [--recipe saved.json] [--html | --sheet | --texture] [--out file]'
        : 'Use <study.ts> --study [--recipe saved.json] [--html | --sheet --batches 1] [--out file]',
    );
  const study: BrushStudy = (await import(source)).study;
  if (!study) throw Error('Expected an exported brush study. Use sketchbook <file> for layered books.');
  const drawing: Drawing = v.recipe
    ? validateDrawing(study, JSON.parse(readFileSync(v.recipe, 'utf8')))
    : {
        format: 'sketchbook/study/1',
        study: study.title,
        look: { ...original, style: study.artStyle },
        marks: [],
      };
  if (v.style !== undefined) drawing.look.style = artStyle(v.style)!.id;
  const style = artStyle(drawing.look.style);
  const medium = media.find((m) => m.toLowerCase() === v.medium?.toLowerCase());
  if (v.medium !== undefined && !medium) throw Error('Choose --medium from ' + media.join(', '));
  let brush: Brush | undefined;
  if (v.tip !== undefined) {
    const tip = tips.find((t) => t === v.tip);
    if (!tip) throw Error('Choose --tip from ' + tips.join(', '));
    if (!isMapTip(tip) && (v.density !== undefined || v.perspective !== undefined || v.ink !== undefined))
      throw Error('Choose a map tip for density, perspective or ink');
    brush = style?.id === 'september-bend' ? styleBrush(tip) : { tip };
    for (const k of controls)
      if (v[k] !== undefined) {
        const value = Number(v[k]);
        if (!v[k]?.trim() || !(value >= 0 && value <= 1)) throw Error('Expected --' + k + ' in 0..1');
        brush[k] = value;
      }
  }
  if (v.scumble !== undefined && !(+v.scumble >= 1 && +v.scumble <= 512))
    throw Error('Expected --scumble width in 1..512');
  if (v.grain !== undefined && (!v.grain.trim() || !(+v.grain >= 0 && +v.grain <= 1)))
    throw Error('Expected --grain in 0..1');
  if (v.pass !== undefined && !['1', '2', '3'].includes(v.pass)) throw Error('Expected --pass 1, 2 or 3');
  if (v.list) {
    if (study.rig) validateRig(study.rig);
    console.log(
      JSON.stringify({
        title: study.title,
        ...(art && {
          style: style?.id,
          width: study.width,
          height: study.height,
          paper: study.paper,
          paths: study.strokes.length,
          tips,
          lightTips,
          mapTips,
          mapControls,
          fills: study.strokes.filter((s) => !s.width).length,
          brushes: Object.fromEntries(
            tips.map((t) => [t, study.strokes.filter((s) => s.brush?.tip === t).length]),
          ),
          passes: [1, 2, 3].map((p) => study.strokes.filter((s) => (s.pass ?? 1) === p).length),
          colors: [...new Set(study.strokes.map((s) => s.color))],
          media,
        }),
        forms: study.forms,
        controls: study.rig && channels(study.rig),
        poses: study.rig?.poses.map((p) => p.name),
        clips: study.rig?.clips.map(({ name, seconds }) => ({ name, seconds })),
      }),
    );
    process.exit(0);
  }
  if (medium)
    drawing.look = {
      ...drawing.look,
      medium,
      brush: style || study.strokes.some((s) => s.brush) ? null : undefined,
    };
  if (brush) drawing.look = { ...drawing.look, brush };
  if (v.scumble) drawing.look = { ...drawing.look, scumble: +v.scumble };
  if (v.grain !== undefined) drawing.look = { ...drawing.look, grain: +v.grain };
  if (v.pass) drawing.look = { ...drawing.look, pass: Number(v.pass) };
  const native = file.endsWith('.rt') ? await import('../rattle/import-study.ts') : undefined;
  if (v.pose !== undefined || v.clip !== undefined || v.phase !== undefined) {
    if (
      !study.rig ||
      (v.pose !== undefined && v.clip !== undefined) ||
      (v.phase !== undefined && v.clip === undefined)
    )
      throw Error('Use --pose name or --clip name [--phase 0..1] with a rigged study');
    const phase = Number(v.phase ?? 0);
    if (!Number.isFinite(phase) || phase < 0 || phase > 1) throw Error('Expected --phase from 0 to 1');
    const clip = study.rig.clips.find((c) => c.name === v.clip);
    const pose = clip
      ? native
        ? native.sampleMotion(study.rig, clip.name, phase)
        : motionPose(study.rig, clip, phase)
      : study.rig.poses.find((p) => p.name === v.pose)?.pose;
    if (!pose) throw Error('Unknown pose or motion. Use --study --list');
    drawing.pose = pose;
    if (clip) drawing.cue = { clip: clip.name, phase, accents: true };
    else delete drawing.cue;
    validateDrawing(study, drawing);
  }
  const round = Number(v.round ?? 0),
    spread = Number(v.spread ?? 85),
    batches = Number(v.batches ?? 1);
  if (
    !Number.isInteger(batches) ||
    batches < 1 ||
    batches > 8 ||
    !Number.isSafeInteger(round) ||
    round < 0 ||
    !Number.isInteger(spread) ||
    spread < 1 ||
    spread > 100
  )
    throw Error('Expected 1–8 batches, nonnegative round and spread 1–100');
  const ext = v.html ? '.html' : '.png';
  const out = resolve(v.out ?? join(dir, 'study' + ext));
  if (!out.endsWith(ext)) throw Error('Expected ' + ext + ' output');
  mkdirSync(dirname(out), { recursive: true });
  const imports = `import {study} from ${JSON.stringify(source)};`;
  if (v.html) {
    bundleEntry(
      `${imports}
import {mountStudy} from ${JSON.stringify(join(here, 'study.ts'))};
mountStudy(study,${JSON.stringify(drawing)},${round},${spread});`,
      { page: 'study.html', out },
    );
  } else {
    const width = Number(v.width ?? (v.texture ? 1024 : v.sheet ? 360 : study.width));
    if (!Number.isInteger(width) || width < 100 || width > 4096) throw Error('Expected width 100–4096');
    if (v.texture && study.width !== study.height)
      throw Error(
        'photo_pbr samples a square. Use a square art canvas or omit --texture for an aspect-preserving still.',
      );
    if (v.texture && ![128, 256, 512, 1024].includes(width))
      throw Error('Choose a texture width of 128, 256, 512 or 1024');
    let crop: Box | undefined;
    if (v.crop !== undefined) {
      const [x, y, w, h] = v.crop.split(',').map((n) => (n.trim() ? Number(n) : NaN));
      if (
        v.crop.split(',').length !== 4 ||
        !(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= study.width && y + h <= study.height)
      )
        throw Error(
          'Expected --crop x,y,width,height inside the ' + study.width + ' by ' + study.height + ' canvas',
        );
      crop = [x, y, x + w, y + h];
    }
    const variants = v.sheet
      ? (native
          ? native.looks(drawing.look, round, spread, study.forms?.length ?? 1, batches)
          : Array.from({ length: batches }, (_, i) =>
              branch(drawing.look, round + i, spread, study.forms?.length),
            ).flat()
        ).map((look) => validateDrawing(study, { ...drawing, look: { ...drawing.look, ...look } }))
      : [drawing];
    const {
      result: { png, ms },
    } = bundleEntry(
      `import {studySheet} from ${JSON.stringify(join(here, 'study-sheet.ts'))};
export default ()=>studySheet(globalThis.sketchbookData,${JSON.stringify(variants)},${width},${!!v.test},${!v.texture},${JSON.stringify(crop)});`,
      undefined,
      study,
    );
    writeFileSync(out, Buffer.from(png.split(',')[1], 'base64'));
    const recipes = v.sheet
      ? variants.map((variant, i) => {
          const path = out.slice(0, -4) + '-' + String(i + 1).padStart(2, '0') + '.json';
          writeFileSync(path, JSON.stringify(variant, null, 2) + '\n');
          return path;
        })
      : [];
    const material = v.texture
      ? {
          id: basename(out, '.png'),
          kind: 'photo_pbr',
          photo: slash(relative(process.env.OPENMOG_ASSETS ?? process.cwd(), out)),
          resolution: width,
          hex_untile: false,
          mipmaps: true,
        }
      : undefined;
    console.log(JSON.stringify({ out, ms, recipes, material, style: style?.id }));
  }
  process.exit(0);
}
if (v.pose !== undefined || v.clip !== undefined || v.phase !== undefined)
  throw Error('Rig options require --study');
if (v.spread || v.batches) throw Error('Use --study for --spread or --batches');
const book: Book = (await import(source)).default;
if (v['check-scene'] && Object.keys(v).some((k) => !['check-scene', 'shot', 'recipe', 'level'].includes(k)))
  throw Error('Use --check-scene separately with an optional --shot, --recipe or --level');
if (v['layout-only'] && (v.handoff || v.list)) throw Error('Use --layout-only separately for a flat shot');
if (v.list) {
  console.log(
    JSON.stringify({
      title: book.title,
      ...(workflow === 'motion' && { timing }),
      levels,
      modes,
      palettes: book.palettes?.map((p) => p.name),
      shots: book.shots.map((s) => ({
        id: s.id,
        layers: s.layers.map((l) => l.id),
        perspective: s.perspective,
      })),
      designs: Object.fromEntries(
        book.shots.flatMap((s) =>
          s.layers
            .filter((l) => l.designs || l.blot)
            .map((l) => [l.id, [...(l.designs ?? []).map((d) => d.name), ...(l.blot ? ['Ink blot'] : [])]]),
        ),
      ),
    }),
  );
  process.exit(0);
}
const input = v.recipe ? JSON.parse(readFileSync(v.recipe, 'utf8')) : undefined;
let saved: SavedBook | undefined =
  input?.format === 'sketchbook/book/1' ? validateBook(book, input) : undefined;
const recipe: Recipe = saved
  ? structuredClone(saved.shots.find((r) => r.shot === (v.shot ?? saved?.selected))!)
  : input
    ? input.format === 'sketchbook/1'
      ? input.recipe
      : input
    : { shot: book.shots[0].id, level: 2, changes: {} };
if (!recipe) throw Error('Unknown shot');
if (v.shot) recipe.shot = v.shot;
if (v.level)
  recipe.level = levels.map((l) => l.toLowerCase()).indexOf(v.level.toLowerCase().replaceAll('-', ' '));
const width = Number(v.width ?? (v.sheet || v.vary ? 600 : 1200));
const shot = check(book, recipe);
if (v.carry !== undefined) {
  if (!v.sheet || !input) throw Error('Use --carry with --sheet and --recipe');
  let shots =
    saved?.shots ??
    book.shots.map((s) => (s.id === recipe.shot ? recipe : { shot: s.id, level: recipe.level, changes: {} }));
  for (const id of v.carry.split(',')) {
    if (!shot.layers.some((l) => l.id === id)) throw Error('Unknown layer ' + id);
    shots = carry(book, shots, recipe, id);
  }
  saved = { format: 'sketchbook/book/1', book: book.title, selected: recipe.shot, shots };
}
if (saved && v.level) saved = { ...saved, shots: saved.shots.map((r) => ({ ...r, level: recipe.level })) };
if (v['check-scene']) {
  const targets =
    v.shot || (input && !saved)
      ? [recipe]
      : (saved?.shots ?? book.shots.map((s) => ({ shot: s.id, changes: {}, level: recipe.level })));
  const { result } = bundleEntry(`import book from ${JSON.stringify(source)};
import {checkScene} from ${JSON.stringify(join(here, 'scene-check.ts'))};
export default () => ${JSON.stringify(targets)}.map(r => {
  try {return checkScene(book, r)}
  catch(e) {return {shot:r.shot, error:e.message}}
});`);
  console.log(JSON.stringify(result));
  process.exit(result.some((r: { error?: string }) => r.error) ? 1 : 0);
}
if (v.handoff && !shot.perspective)
  throw Error(
    '3D brief requires shot.perspective. Use --check-scene for guidance or --layout-only for an existing flat drawing.',
  );
if (v['layout-only'] && shot.perspective) throw Error('Use --handoff for a measured shot');
const flat = (v.sheet || v.html ? book.shots : [shot]).filter((s) => !s.perspective);
if (flat.length && !v['layout-only'])
  console.warn(
    'Flat drawing (' +
      flat.map((s) => s.id).join(', ') +
      '). For a new scene, set shot.perspective and run --check-scene.',
  );
if ((v.sheet && (v.shot || (v.recipe && !saved) || v.html || v.vary)) || (v.html && v.vary))
  throw Error('Choose one output mode');
if (!Number.isInteger(width) || width < 64 || width > 4096) throw Error('Expected width 64–4096');
if (v.round && (!v.vary || !Number.isSafeInteger(+v.round)))
  throw Error('Provide --vary with an integer round');
const mode = (v.mode ?? 'mix') as Mode;
if (!modes.includes(mode) || (v.mode && !v.vary)) throw Error('Choose a valid --mode with --vary');
if ((v.handoff || v['layout-only']) && (v.sheet || v.html || v.vary))
  throw Error('Handoff requires a single shot');
const focus =
  v.focus ?? input?.focus ?? [...shot.layers].reverse().find((l) => l.pivot)?.id ?? shot.layers.at(-1)!.id;
if (!shot.layers.some((l) => l.id === focus)) throw Error('Unknown focus layer ' + focus);
const variants = v.vary ? alternatives(book, recipe, v.vary, Number(v.round ?? 0), mode) : [];
const out = resolve(
  v.out ??
    join(dir, v.html ? 'index.html' : v.sheet ? 'sheet.png' : shot.id + (v.vary ? '-options' : '') + '.png'),
);
if (!out.endsWith(v.html ? '.html' : '.png'))
  throw Error('Choose .html for the viewer or .png for a still or sheet');
mkdirSync(dirname(out), { recursive: true });
const handler = v.html ? 'viewer' : 'still';
const report = bundleEntry(
  `import book from ${JSON.stringify(source)};
import {main} from ${JSON.stringify(join(here, handler + '.ts'))};
const go=()=>main(book,${JSON.stringify(recipe)},${width},${!!v.sheet},${!!v.test},${JSON.stringify(variants)},${JSON.stringify({ layer: v.vary, paint: v.paint, pad: v.pad, mode, focus, handoff: v.handoff || v['layout-only'], saved, overrideLevel: !!v.level })});
${v.html ? 'go();' : 'export default go;'}`,
  v.html ? { page: 'page.html', out } : undefined,
);
if (!v.html) {
  const { png, plan, ...summary } = report.result;
  writeFileSync(out, Buffer.from(png.split(',')[1], 'base64'));
  const handoff = plan ? out.slice(0, -4) + (v['layout-only'] ? '.layout.json' : '.handoff.json') : undefined;
  if (handoff) writeFileSync(handoff, JSON.stringify(plan, null, 2) + '\n');
  const bookFile = v.carry ? out.slice(0, -4) + '.book.json' : undefined;
  if (bookFile) writeFileSync(bookFile, JSON.stringify(saved, null, 2) + '\n');
  const files = variants.map((r, i) => {
    const file = out.slice(0, -4) + '-' + String.fromCharCode(65 + i) + '.json';
    writeFileSync(file, JSON.stringify(r, null, 2) + '\n');
    return file;
  });
  console.log(
    JSON.stringify({
      out,
      bookFile,
      handoff,
      note: recipe.note,
      ...summary,
      serviceSeconds: report.secs,
      recipes: files,
    }),
  );
}
