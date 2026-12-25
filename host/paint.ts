import { finishPencil } from './colored-pencil.ts';
import { levels } from './model.ts';
import { perspective } from './perspective.ts';
export { perspective, sight, type Perspective, type Camera, type Layout } from './perspective.ts';
import { stroke } from './marks.ts';
import { studies, type Mode } from './studies.ts';
import { oil } from './oil.ts';
export * from './model.ts';
import {
  check,
  stream,
  fullFrame,
  fresh,
  type Book,
  type Layer,
  type Pen,
  type Recipe,
  type Random,
  type Palette,
} from './model.ts';

// Dry paint. Pull short strands of wet pigment along local edges. The source
// is the fully composed layer stack, so a stroke can cross a silhouette.
function finish(g: Pen, level: number, rand: Random, palette?: Palette) {
  if (levels[level] === 'Colored Pencil') return finishPencil(g, undefined, palette);
  const { width: w, height: h } = g.canvas;
  const image = g.getImageData(0, 0, w, h),
    out = image.data;
  const source = out.slice(),
    light = new Uint8Array(w * h);
  for (let i = 0; i < light.length; i++)
    light[i] = (source[i * 4] * 54 + source[i * 4 + 1] * 183 + source[i * 4 + 2] * 19) >>> 8;
  const scale = Math.max(0.55, w / 1000);
  const size = Math.max(1, Math.round(scale));
  const clamp = (n: number, max: number) => (n < 0 ? 0 : n > max ? max : n);
  const field = (span: number) => {
    const nx = Math.ceil(w / span) + 2,
      data = Float32Array.from({ length: nx * (Math.ceil(h / span) + 2) }, () => rand() - 0.5);
    return (x: number, y: number) => {
      const a = x / span,
        b = y / span,
        i = (a | 0) + (b | 0) * nx,
        u = a % 1,
        v = b % 1;
      return (
        (data[i] * (1 - u) + data[i + 1] * u) * (1 - v) + (data[i + nx] * (1 - u) + data[i + nx + 1] * u) * v
      );
    };
  };
  const tooth = field(2.5 * scale),
    wash = field(13 * scale),
    broad = field(45 * scale);
  const values = [
    [32, 42, 51],
    [72, 84, 89],
    [123, 134, 132],
    [188, 187, 165],
    [249, 234, 199],
  ];
  const ramps = palette?.colors.map((hex) =>
    [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16)),
  );
  const lut =
    ramps &&
    Array.from({ length: 256 }, (_, i) => {
      const f = (i / 255) * (ramps.length - 1),
        a = Math.floor(f);
      return ramps[a].map((v, c) => v + (f - a) * (ramps[Math.ceil(f)][c] - v));
    });
  const bins = [0, 0, 0, 0, 0];
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      const n = rand() - 0.5,
        t = tooth(x, y),
        b = wash(x, y),
        large = broad(x, y);
      const dx = (level === 3 ? 0.38 : level === 2 ? 1.18 : 1.4) * scale;
      const xx = clamp(Math.round(x + dx * (b + t * 0.75 + n * 0.43)), w - 1);
      const yy = clamp(Math.round(y + dx * (large * 0.8 - t * 0.93 + n * 0.5)), h - 1);
      const j = yy * w + xx,
        v = light[j],
        k = i * 4;
      const gx = light[yy * w + clamp(xx + size, w - 1)] - light[yy * w + clamp(xx - size, w - 1)];
      const gy = light[clamp(yy + size, h - 1) * w + xx] - light[clamp(yy - size, h - 1) * w + xx];
      const edge = Math.abs(gx) + Math.abs(gy);
      const bin = Math.min(4, (v * 5) >> 8);
      bins[bin]++;
      if (level === 0) {
        const dark = 1 - v / 255;
        const hatch = Math.sin(((x + 0.69 * y) / scale) * 1.5 + 2 * b + t * 2) > 0.52;
        const cross = Math.sin(((x - 0.91 * y) / scale) * 1.25 + t * 2) > 0.68;
        const ink = dark * dark * (95 + (hatch ? 82 : 0) + (cross ? 57 : 0)) + Math.min(163, edge * 1.55);
        const q = 241 - ink * (0.92 + n * 0.5) + n * 10 + t * 12;
        out[k] = q + 3;
        out[k + 1] = q;
        out[k + 2] = q - 12 + ink * 0.09;
      } else if (level === 1) {
        for (let c = 0; c < 3; c++) out[k + c] = values[bin][c] + n * 7;
      } else {
        const rough = level === 2;
        const len = ((rough ? 4 : 1.2) * scale * (b + t + n * 0.25)) / (edge + 8);
        const p =
          clamp(Math.round(xx + (gy + 10) * len), w - 1) + clamp(Math.round(yy - (gx + 3) * len), h - 1) * w;
        const mix = rough ? 0.43 : 0.15;
        const grain = (rough ? 1 : 0.46) * (n * 15 + t * 13 + b * 14 + large * 10);
        for (let c = 0; c < 3; c++) {
          const color = source[j * 4 + c] * (1 - mix) + source[p * 4 + c] * mix;
          out[k + c] = (lut ? lut[v][c] * 0.81 + color * 0.19 : color) + grain;
        }
      }
    }
  g.putImageData(image, 0, 0);
  return bins.map((v) => Math.round((v * 100) / (w * h)));
}

export function paint(book: Book, recipe: Recipe, width: number, canvas = document.createElement('canvas')) {
  const s = check(book, recipe),
    start = performance.now();
  if (
    !Number.isInteger(width) ||
    width < 64 ||
    width > 4096 ||
    (width * width * book.height) / book.width > 16777216
  )
    throw Error('Invalid canvas size');
  canvas.width = width;
  canvas.height = Math.round((width * book.height) / book.width);
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#fffaf0';
  g.fillRect(0, 0, width, canvas.height);
  const layers = compose(g, book, recipe, s.layers);
  const values = finish(
    g,
    recipe.level,
    stream('paper/' + book.seed),
    book.palettes?.find((p) => p.name === recipe.palette),
  );
  if (recipe.level === 4) oil(g, stream('brushes/' + book.seed));
  drawMarks(g, book, recipe);
  return { canvas, values, layers, ms: Math.round(performance.now() - start) };
}

// Review marks stay in frame coordinates across camera edits.
export function drawMarks(g: Pen, book: Book, recipe: Recipe) {
  g.save();
  g.setTransform(g.canvas.width / book.width, 0, 0, g.canvas.height / book.height, 0, 0);
  for (const mark of recipe.marks ?? []) stroke(g, mark, stream('mark/' + mark.seed));
  g.restore();
}

export function alternatives(book: Book, recipe: Recipe, layer: string, round: number, mode: Mode = 'mix') {
  return studies(book, recipe, layer, round, mode);
}

export function compose(
  g: Pen,
  book: Book,
  recipe: Recipe,
  deck: Layer[],
  observeDistance?: (metres: number) => void,
) {
  g.save();
  g.scale(g.canvas.width / book.width, g.canvas.height / book.height);
  const f = recipe.frame ?? fullFrame;
  g.translate(-f.x * book.width, -f.y * book.height);
  g.scale(f.zoom, f.zoom);
  const layout = book.shots.find((s) => s.id === recipe.shot)?.perspective;
  const camera = layout && (recipe.camera ?? layout.camera);
  // Frame cropping is already applied on the canvas, so pass uncropped plate coordinates.
  const view = camera && perspective(book.width, book.height, camera, undefined, observeDistance);
  const layers: Record<string, number> = {};
  for (const layer of deck) {
    const edit = recipe.changes[layer.id] ?? fresh();
    if (edit.hide) continue;
    const t = performance.now(),
      scale = (layer.scale ?? 1) * edit.scale;
    g.save();
    g.translate((layer.x ?? 0) + edit.x, (layer.y ?? 0) + edit.y);
    g.rotate(((layer.angle ?? 0) * Math.PI) / 180);
    const [cx, cy] = layer.pivot ?? [0, 0];
    g.translate(cx * (layer.scale ?? 1), cy * (layer.scale ?? 1));
    g.rotate((edit.angle * Math.PI) / 180);
    g.scale(scale, scale);
    g.translate(-cx, -cy);
    g.beginPath();
    const draw =
      edit.design === 'Ink blot'
        ? layer.blot!
        : (layer.designs?.find((d) => d.name === edit.design)?.draw ?? layer.draw);
    draw(
      g,
      stream([book.seed, layer.id, layer.seed ?? 0, edit.seed].join('/')),
      [0.32, 0.1, 0.82, 1, 0.75, 1][recipe.level],
      view,
    );
    g.restore();
    layers[layer.id] = Math.round((performance.now() - t) * 10) / 10;
  }
  g.restore();
  return layers;
}
