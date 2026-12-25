// JSON to the existing Sketchbook editor and depth-tested ink renderer.
// No script or drawing function is accepted from the generated recipe.
import { check, stream, type Book, type Layer, type Draw, type Shot } from '../host/model.ts';
import { stroke, validateMarks, type Mark, type Sample } from '../host/marks.ts';
import { artStyle } from '../host/art-style.ts';
import { checkBrush } from '../host/bristles.ts';
import type { BrushStudy } from '../host/accidents.ts';
import { validateRig } from '../host/rig.ts';
import { draw, type Mode } from '../host/mannequin/draw.ts';
import { withProfiles, type Profiles } from '../host/mannequin/volume.ts';
import * as tools from '../host/instruments.ts';
import { checkProfiles, decode, unpack, type Clip } from './wire.ts';
type Instrument = tools.Plate & { name: string; count: number; symmetry: boolean; roughness: number };
type PlateLayer = {
  id: string;
  screenSpace?: string;
  points?: number[][];
  color?: string;
  width?: number;
  fill?: boolean;
  actors?: number[][];
  mode?: Mode;
  marks?: (Mark & { guided: Sample[] })[];
  instrument?: Instrument;
  designs?: { name: string; instrument: Instrument }[];
};
type Plates = Omit<Book, 'shots'> & {
  format: 'sketchbook/plates/1';
  profiles: Profiles;
  shots: (Omit<Shot, 'layers'> & { layers: PlateLayer[] })[];
};
export type Paths = BrushStudy & { format: 'sketchbook/paths/1'; labels?: [string, string, number[]][] };
const hex = (x: string) => /^#[0-9a-f]{6}$/i.test(x);
function instrument(p: Instrument): Draw {
  if (
    ![p.width, p.height, p.roughness].every(Number.isFinite) ||
    p.width <= 0 ||
    p.height <= 0 ||
    p.height / p.width > 100 ||
    !Number.isInteger(p.count) ||
    p.count < 1 ||
    p.count > 256 ||
    ![p.dyes.dark, p.dyes.mid, p.dyes.light, p.dyes.accent].every(hex)
  )
    throw Error('Invalid instrument');
  switch (p.name) {
    case 'grove':
    case 'crags':
    case 'skyline':
    case 'cumulus':
      return tools[p.name](p, p.count);
    case 'silhouette':
      return tools.silhouette(p, p.symmetry, p.roughness);
    case 'blot':
      return tools.blot(p);
    default:
      throw Error('Unknown instrument');
  }
}
function layer(l: PlateLayer, profiles: Profiles): Layer {
  const { id, actors, points, marks, mode = 'mannequin', screenSpace } = l;
  if ([actors, points, marks, l.instrument].filter(Boolean).length !== 1)
    throw Error('Expected one drawing per layer');
  if (actors) {
    if (
      screenSpace ||
      !actors.length ||
      actors.length > 16 ||
      !['gesture', 'mannequin', 'outline'].includes(mode)
    )
      throw Error('Invalid figure layer');
    const bodies = actors.map((a) => withProfiles(unpack(a), profiles));
    return {
      id,
      draw(g, _r, _d, v) {
        draw(g, v!, { name: id, bodies }, mode);
      },
    };
  }
  if (points) {
    if (
      screenSpace ||
      !l.color ||
      !hex(l.color) ||
      !Number.isFinite(l.width) ||
      l.width! <= 0 ||
      points.length < (l.fill ? 3 : 2) ||
      points.some((p) => p.length !== 3 || !p.every(Number.isFinite))
    )
      throw Error('Invalid world line');
    return {
      id,
      draw(g, _r, _d, v) {
        g.beginPath();
        g.strokeStyle = g.fillStyle = l.color!;
        g.lineWidth = l.width!;
        if (l.fill) {
          for (const [x, y] of v!.clip(points.map(([x, y, z]) => [x, z, y]))) g.lineTo(x, y);
          g.fill();
        } else {
          for (let i = 1; i < points.length; i++) {
            const [a, b] = v!.clip(
              points.slice(i - 1, i + 1).map(([x, y, z]) => [x, z, y]),
              false,
            );
            if (a && b) {
              g.moveTo(...a);
              g.lineTo(...b);
            }
          }
          g.stroke();
        }
      },
    };
  }
  if (!screenSpace?.trim()) throw Error('Page overlays require a reason');
  if (marks) {
    validateMarks(marks);
    validateMarks(marks.map((m) => ({ ...m, path: m.guided, times: undefined })));
    return {
      id,
      screenSpace,
      draw(g) {
        for (const m of marks) stroke(g, m, stream('mark/' + m.seed), m.guided);
      },
    };
  }
  const p = l.instrument!;
  return {
    id,
    screenSpace,
    draw: instrument(p),
    blot: tools.blot(p),
    designs: l.designs?.map((d) => ({ name: d.name, draw: instrument(d.instrument) })),
  };
}
function dimensions(b: Book | BrushStudy) {
  if (!b.title || ![b.width, b.height].every((n) => Number.isInteger(n) && n > 0 && n <= 16384))
    throw Error('Invalid drawing dimensions');
}
export function asStudy(data: Paths): BrushStudy {
  if (
    data.format !== 'sketchbook/paths/1' ||
    !hex(data.paper) ||
    !data.strokes?.length ||
    data.strokes.some((s) => !s.d || !hex(s.color) || !Number.isFinite(s.width) || s.width < 0)
  )
    throw Error('Invalid Rattle brush study');
  dimensions(data);
  artStyle(data.artStyle);
  for (const s of data.strokes) {
    if (s.brush !== undefined) {
      if (!s.width) throw Error('A brush needs a positive width');
      checkBrush(s.brush);
    }
    if (s.pass !== undefined && ![1, 2, 3].includes(s.pass)) throw Error('Invalid painting pass');
  }
  if (data.rig) {
    validateRig(data.rig);
    for (const [id, label, forms] of data.labels ?? []) {
      const part = [...data.rig.legs, ...data.rig.tails].find((p) => p.id === id);
      if (
        !part ||
        typeof label !== 'string' ||
        !Array.isArray(forms) ||
        forms.some((i) => !Number.isInteger(i) || !data.forms?.[i])
      )
        throw Error('Invalid rig label');
      part.label = label;
      if (forms.length && 'points' in part) part.forms = forms;
    }
  }
  return data;
}
export function asBook(data: Plates | Clip, frame?: number): Book {
  let book: Book;
  if (data.format === 'sketchbook/clip/1') {
    const { title, frames, review } = decode(data);
    const selected = frame === undefined ? (review.length ? review : [0]) : [frame];
    book = {
      title,
      width: 1280,
      height: 720,
      seed: 1,
      shots: selected.map((f) => {
        if (!Number.isInteger(f) || !frames[f]) throw Error('Unknown clip frame');
        const { camera, bodies, rigid } = frames[f];
        const name = 'Frame ' + f;
        return {
          id: 'frame-' + f,
          title: name,
          perspective: { camera, limits: { x: [camera.x - 0.4, camera.x + 0.4] } },
          layers: [
            {
              id: 'figures',
              draw(g, _r, _d, v) {
                draw(g, v!, { name, bodies, rigid });
              },
            },
          ],
        };
      }),
    };
  } else {
    if (data.format !== 'sketchbook/plates/1' || frame !== undefined)
      throw Error('Expected a Sketchbook book or clip');
    checkProfiles(data.profiles);
    const { title, seed, width, height, palettes } = data;
    book = {
      title,
      seed,
      width,
      height,
      palettes,
      shots: data.shots.map(({ id, title, perspective, layers }) => {
        if (!perspective) throw Error('Rattle shots need measured cameras');
        return { id, title, perspective, layers: layers.map((l) => layer(l, data.profiles)) };
      }),
    };
  }
  dimensions(book);
  if (!book.shots.length || !Number.isSafeInteger(book.seed)) throw Error('Invalid book');
  for (const shot of book.shots) check(book, { shot: shot.id, level: 2, changes: {} });
  return book;
}
