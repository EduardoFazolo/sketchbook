#!/usr/bin/env node
// One entry for every command. Drawing happens in host/, Rust-dialect sources in rattle/.
import { constants, copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(realpathSync(fileURLToPath(import.meta.url))), '..');
const args = process.argv.slice(2);
const wantsHelp = args.includes('--help') || args.includes('-h');
const fail = (message) => { console.error(message); process.exit(1); };

const help = {
  main: `Sketchbook draws stills and animation from code. Every mark stays editable.

  sketchbook art new pear.ts                       copy a commented starter (.ts or .rt)
  sketchbook art pear.ts --out pear.png            draw it
  sketchbook art pear.ts --list                    tips, stroke counts, colors
  sketchbook film new kite.ts                      copy a painted animation starter
  sketchbook film kite.ts --out kite.mp4           render it, also as .gif or a .png sheet
  sketchbook motion new reach.rt                   copy a posed figure to animate
  sketchbook motion export reach.rt --out a.mp4    play it as .mp4 or .html

  sketchbook art --help       every option for stills
  sketchbook film --help      every option for painted animation
  sketchbook motion --help    every option for posed figures, staging and hits
  sketchbook doctor           check Node, Bun, Rust and FFmpeg
  sketchbook skill            print the agent skill (skill path prints its folder)
  sketchbook root             print where Sketchbook is installed

Guide: ${join(root, 'docs/GUIDE.md')}`,
  art: `sketchbook art <file.ts|file.rt|file.sketch.json> [options] --out picture.png

Start
  art new <file.ts|file.rt>     copy a starter, never overwrites
  art styles ["words"]          list presets, or search them ("visible brush strokes")
  --list                        canvas, colors, tips, strokes per tip and per pass

Look
  --style september-bend | colored-pencil | old-kingdom
  --tip <name>                  replace every brush. Add --load --dry --mix --variation (0 to 1)
                                map tips also take --density --perspective --ink (0 to 1)
  --medium <name>               simple media such as Gouache or Charcoal
  --grain 0..1                  paper texture
  --scumble 1..512              brush inside flat fills, width in canvas units

Check
  --width N                     100 to 4096. Draw small first
  --crop x,y,w,h                one area, in canvas units. Raise --width to zoom
  --pass 1|2|3                  block-in, forms, finish
  --test                        draw twice and compare every pixel

Explore and deliver
  --sheet [--spread 1..100] [--round N]   six variations plus a JSON recipe for each
  --recipe saved.json           draw a saved variation
  --html                        an offline editor for a person to change it by hand
  --texture                     square 128, 256, 512 or 1024 px, no paper grain
  --bake --out x.sketch.json    freeze a .rt source so it draws without Rust`,
  film: `sketchbook film <file.ts> --out film.mp4 | film.gif | sheet.png

  film new <file.ts>     copy a starter, never overwrites
  --out sheet.png        twelve moments on one page. Check this before a full render
  --width N              even number, 100 to 3840 (default 960)
  --from s --to s        render a part, in seconds
  --audio file.wav       add sound to an .mp4

The file exports film = { fps, seconds, draw(time, phase) }. draw returns a full study, the same
shape as a still. Use seeded numbers for texture, or it flickers. .mp4, .gif and sheets need FFmpeg.`,
  motion: `sketchbook motion <clip.rt|clip.sketch.json|book.ts> [options]

  motion new <file.rt>                         copy a starter, never overwrites
  motion clip.rt --bake --out c.sketch.json    solve once, reuse everywhere
  motion c.sketch.json --list                  frames, fps, length, review poses
  motion c.sketch.json --check-scene           camera and depth
  motion c.sketch.json --out poses.png         review sheet
  motion c.sketch.json --frame 9 --out k.png   one drawing, counted from 0
  motion export c.sketch.json --out play.html  scrubber
  motion export c.sketch.json --out c.mp4      video. --width N --audio file.wav --clean
  motion timing snap|shear|wave|blast          tested spacing for a hit, as JSON

Add --style colored-pencil to a drawing or an export. --test compares every pixel.
For painted frames use sketchbook film. See ${join(root, 'docs/GUIDE.md')}`,
};

function run(entry, argv) {
  const result = spawnSync(process.execPath, [join(root, entry), ...argv], { stdio: 'inherit' });
  if (result.error) throw result.error;
  process.exit(result.status ?? 1);
}

function doctor() {
  const probe = (bin, flag = '--version') => {
    const r = spawnSync(bin, [flag], { encoding: 'utf8' });
    return r.status === 0 ? r.stdout.split('\n')[0].trim() : undefined;
  };
  const [major, minor] = process.versions.node.split('.').map(Number);
  const local = join(root, 'node_modules/bun/bin/bun.exe');
  const rows = [
    ['Node', major > 23 || (major === 23 && minor >= 6) || (major === 22 && minor >= 18) ? process.version : undefined, 'needed: 22.18 or newer', true],
    ['Canvas', existsSync(join(root, 'node_modules/@napi-rs/canvas')) ? 'installed' : undefined, `needed: run npm install in ${root}`, true],
    ['Bun', probe(process.env.SKETCHBOOK_BUN || (existsSync(local) ? local : 'bun')), 'needed: npm install, or https://bun.sh', true],
    ['Rust', probe('rustc'), 'only for .rt sources: https://rustup.rs', false],
    ['FFmpeg', probe('ffmpeg', '-version'), 'only for .mp4 and .gif', false],
  ];
  for (const [name, found, hint] of rows) console.log(`${found ? 'ok  ' : 'miss'}  ${name.padEnd(7)} ${found ?? hint}`);
  process.exit(rows.some(([, found, , needed]) => needed && !found) ? 1 : 0);
}

const [cmd, sub] = args;
if (cmd === 'root') console.log(root);
else if (cmd === 'doctor') doctor();
else if (cmd === 'skill') console.log(sub === 'path' ? join(root, 'skills/sketchbook') : readFileSync(join(root, 'skills/sketchbook/SKILL.md'), 'utf8'));
else if (!args.length || cmd === 'help' || (wantsHelp && !['art', 'motion', 'film'].includes(cmd))) console.log(help[cmd === 'help' ? sub : 'main'] ?? help.main);
else if (['art', 'motion', 'film'].includes(cmd)) {
  if (args.length === 1 || wantsHelp) console.log(help[cmd]);
  else if (sub === 'new') {
    const file = args[2];
    const kinds = { art: ['.ts', '.rt'], film: ['.ts'], motion: ['.rt'] }[cmd];
    const kind = kinds.find((k) => file?.endsWith(k));
    if (args.length !== 3 || !kind) fail(`Use sketchbook ${cmd} new <file${kinds.join('|')}>`);
    const example = cmd === 'film' ? 'examples/kite.ts' : cmd === 'motion' ? 'rattle/examples/reach.rt' : kind === '.ts' ? 'examples/pear.ts' : 'rattle/examples/print.rt';
    const target = resolve(file);
    mkdirSync(dirname(target), { recursive: true });
    try { copyFileSync(join(root, example), target, constants.COPYFILE_EXCL); }
    catch (e) { fail(e.code === 'EEXIST' ? target + ' already exists' : e.message); }
    console.log(target);
  } else if (cmd === 'motion' && sub === 'timing') {
    const { timing } = await import('../host/timing.ts');
    try { console.log(JSON.stringify(timing(args.slice(2)), null, 2)); }
    catch (e) { fail(e.message); }
  } else if (cmd === 'motion' && sub === 'export') run('rattle/export.ts', args.slice(2));
  else if (cmd === 'film') run('host/film.ts', args.slice(1));
  else run('host/run.ts', args);
} else if (cmd === 'export') run('rattle/export.ts', args.slice(1));
else run('host/run.ts', args);
