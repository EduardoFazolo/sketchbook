// Writes every icon of a set as a transparent PNG, plus an SVG when the icon is made only of fills.
// SET=gallery/icons/<set>/icons.ts [SIZE=512] [ONLY=name,name] [OUT=dir] bun host/raster.ts gallery/icons/export.ts
//
// A set exports `size` (canvas units per side) and `icons`, a record of name to strokes.
// Each icon is painted twice, on black and on white. What differs between the two is the transparency,
// so soft bristle edges and light tips keep their real alpha.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { original, type BrushStudy } from '../../host/accidents.ts';
import { prepare } from '../../host/study-paint.ts';

type Set = { size: number; icons: Record<string, BrushStudy['strokes']> };

function paint(title: string, size: number, strokes: BrushStudy['strokes'], paper: string, px: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = px;
  prepare({ title, width: size, height: size, paper, strokes }).paint(canvas, { ...original, grain: 0 }, [], false, false);
  return canvas;
}

export function cutout(title: string, size: number, strokes: BrushStudy['strokes'], px: number) {
  const canvas = paint(title, size, strokes, '#000000', px);
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  const image = pen.getImageData(0, 0, px, px), black = image.data;
  const white = paint(title, size, strokes, '#ffffff', px).getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, px, px).data;
  for (let i = 0; i < black.length; i += 4) {
    const gap = Math.min(white[i] - black[i], white[i + 1] - black[i + 1], white[i + 2] - black[i + 2]);
    const alpha = Math.max(0, Math.min(255, 255 - gap));
    for (let c = 0; c < 3; c++) black[i + c] = alpha ? Math.min(255, Math.round((black[i + c] * 255) / alpha)) : 0;
    black[i + 3] = alpha;
  }
  pen.putImageData(image, 0, 0);
  return canvas;
}

export const svg = (size: number, strokes: BrushStudy['strokes']) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">` +
  strokes.map((s) => `<path fill="${s.color}" d="${s.d}"/>`).join('') + '</svg>\n';

export default async () => {
  const { SET, SIZE = '512', ONLY, OUT } = process.env;
  if (!SET) throw Error('Set SET to an icons.ts file');
  const { size, icons } = (await import(resolve(SET))) as Set, out = OUT ?? dirname(resolve(SET)), only = ONLY?.split(',');
  let png = 0, vector = 0;
  mkdirSync(join(out, 'png'), { recursive: true });
  for (const [name, strokes] of Object.entries(icons)) {
    if (only && !only.includes(name)) continue;
    writeFileSync(join(out, 'png', name + '.png'), (cutout(name, size, strokes, +SIZE) as any).toBuffer('image/png'));
    png++;
    if (strokes.some((s) => s.width || s.brush)) continue;
    mkdirSync(join(out, 'svg'), { recursive: true });
    writeFileSync(join(out, 'svg', name + '.svg'), svg(size, strokes));
    vector++;
  }
  return { png, svg: vector, out };
};
