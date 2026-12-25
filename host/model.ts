import { validateLayout, type Perspective, type Camera, type Layout } from './perspective.ts';
import { validateMarks, type Mark } from './marks.ts';
export type Frame = { zoom: number; x: number; y: number };
export const fullFrame: Frame = { zoom: 1, x: 0, y: 0 };

// A layer owns its random stream. Hiding or adding a sibling cannot reseed it.
export type Pen = CanvasRenderingContext2D;
export type Random = () => number;
export type Draw = (g: Pen, random: Random, detail: number, view?: Perspective) => void;
export type Design = { name: string; draw: Draw };
export type Layer = {
  /** Why this overlay stays fixed on the page when the camera moves. */
  screenSpace?: string;
  designs?: Design[];
  blot?: Draw;
  brief?: string;
  id: string;
  draw: Draw;
  pivot?: [number, number];
  x?: number;
  y?: number;
  scale?: number;
  angle?: number;
  seed?: number;
};
export type Shot = { id: string; title: string; layers: Layer[]; perspective?: Layout };
export type Palette = { name: string; colors: string[] };
export type Book = {
  palettes?: Palette[];
  title: string;
  seed: number;
  width: number;
  height: number;
  shots: Shot[];
};
export type Change = {
  design?: string;
  x: number;
  y: number;
  scale: number;
  angle: number;
  hide: boolean;
  seed: number;
};
export type Recipe = {
  frame?: Frame;
  camera?: Camera;
  marks?: Mark[];
  note?: { x: number; y: number; layer: string; text: string };
  palette?: string;
  shot: string;
  level: number;
  changes: Record<string, Change>;
};
export const levels = ['Graphite', 'Values', 'Gouache', 'Fine', 'Oil', 'Colored Pencil'];
export const fresh = (): Change => ({ x: 0, y: 0, scale: 1, angle: 0, hide: false, seed: 0 });

export function stream(key: string): Random {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let x = Math.imul(h ^ (h >>> 15), h | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function supports(layer: Layer | undefined, name: string) {
  return name === 'Ink blot' ? !!layer?.blot : !!layer?.designs?.some((d) => d.name === name);
}

export function check(book: Book, recipe: Recipe): Shot {
  const valid = (n: number) => Number.isFinite(n) && n > 0;
  const ids = (a: { id: string }[]) =>
    a.length &&
    new Set(a.map((l) => l.id)).size === a.length &&
    a.every((l) => /^[a-z][a-z0-9-]*$/.test(l.id));
  if (!valid(book.width) || !valid(book.height) || !ids(book.shots))
    throw Error('Check book dimensions and unique shot IDs');
  const s = book.shots.find((s) => s.id === recipe.shot);
  if (book.palettes?.some((p) => p.colors.length < 2 || p.colors.some((c) => !/^#[a-f0-9]{6}$/i.test(c))))
    throw Error('Expected two or more hex colors per palette');
  if (recipe.palette && !book.palettes?.some((p) => p.name === recipe.palette))
    throw Error('Unknown palette');
  if (!s || !ids(s.layers)) throw Error('Unknown shot or invalid layer IDs in ' + recipe.shot);
  if (!Number.isInteger(recipe.level) || !levels[recipe.level]) throw Error('Unknown finish');
  if (
    recipe.note &&
    (!Number.isFinite(recipe.note.x) ||
      !Number.isFinite(recipe.note.y) ||
      !s.layers.some((l) => l.id === recipe.note!.layer) ||
      typeof recipe.note.text !== 'string')
  )
    throw Error('Invalid review note');
  if (!recipe.changes || Array.isArray(recipe.changes) || typeof recipe.changes !== 'object')
    throw Error('Invalid layer edits');
  validateLayout(
    s.perspective,
    recipe.camera,
    s.layers.map((l) => l.id),
  );
  validateMarks(recipe.marks);
  const f = recipe.frame ?? fullFrame;
  if (
    ![f.x, f.y, f.zoom].every(Number.isFinite) ||
    f.zoom < 1 ||
    f.zoom > 8 ||
    f.x < 0 ||
    f.y < 0 ||
    f.x > f.zoom - 1 ||
    f.y > f.zoom - 1
  )
    throw Error('Frame outside plate');
  for (const layer of s.layers) {
    if (
      layer.screenSpace !== undefined &&
      (typeof layer.screenSpace !== 'string' ||
        !layer.screenSpace.trim() ||
        s.perspective?.blocks?.some((b) => b.layer === layer.id))
    )
      throw Error('A screen-space overlay needs a reason and cannot own measured blocks: ' + layer.id);
    const names = (layer.designs ?? []).map((d) => d.name);
    if (names.some((n) => !n.trim() || n === 'Ink blot') || new Set(names).size !== names.length)
      throw Error('Invalid design names on ' + layer.id);
  }
  for (const [id, c] of Object.entries(recipe.changes)) {
    if (
      c.design !== undefined &&
      !supports(
        s.layers.find((l) => l.id === id),
        c.design,
      )
    )
      throw Error('Unknown design ' + c.design);
    if (
      !s.layers.some((l) => l.id === id) ||
      !valid(c.scale) ||
      ![c.x, c.y, c.angle, c.seed].every(Number.isFinite) ||
      typeof c.hide !== 'boolean'
    )
      throw Error('Invalid layer edit ' + id);
  }
  return s;
}
