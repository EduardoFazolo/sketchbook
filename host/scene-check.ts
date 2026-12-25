import { check, compose, type Book, type Recipe, type Layer } from './paint.ts';
import { limits, type Camera, type Layout } from './perspective.ts';

// Prefer a translation. Stay inside the authored travel even at a slider endpoint.
function secondView(layout: Layout, camera: Camera) {
  const steps = { x: 0.24, z: 0.2, eye: 0.2, yaw: 5, pitch: 4, vfov: 6 };
  for (const key of ['x', 'eye', 'z', 'yaw', 'pitch', 'vfov'] as const) {
    const [lo, hi] = limits(layout, key);
    const start = camera[key];
    const to = hi - start >= start - lo ? Math.min(hi, start + steps[key]) : Math.max(lo, start - steps[key]);
    if (Math.abs(to - start) > 1e-6) return { ...camera, [key]: to };
  }
  throw Error('Allow a second viewpoint in perspective.limits to check the drawing.');
}

function sampler(book: Book) {
  const canvas = document.createElement('canvas');
  const k = 320 / Math.max(book.width, book.height);
  const w = (canvas.width = Math.max(1, Math.round(k * book.width)));
  const h = (canvas.height = Math.max(1, Math.round(k * book.height)));
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  return (recipe: Recipe, layer: Layer, observe?: (distance: number) => void) => {
    g.clearRect(0, 0, w, h);
    compose(g, book, recipe, [layer], observe);
    return g.getImageData(0, 0, w, h).data;
  };
}

// Probe isolated artwork before finishes, overlays or guides can mask a fixed layer.
export function checkScene(book: Book, recipe: Recipe, makeSampler = sampler) {
  const shot = check(book, recipe);
  const layout = shot.perspective;
  const prefix = 'Sketchbook shot ' + shot.id + ' — ';
  if (!layout)
    throw Error(
      prefix +
        'set shot.perspective and draw with the shared view. See sketchbook/host/README.md#start-a-spatial-sketch',
    );
  const camera = recipe.camera ?? layout.camera;
  const probe = secondView(layout, camera);
  const sample = makeSampler(book);
  const layers: string[] = [],
    fixed: string[] = [];
  const overlays: Record<string, string> = {};
  let near = Infinity,
    far = -Infinity;
  for (const layer of shot.layers) {
    if (recipe.changes[layer.id]?.hide) continue;
    if (layer.screenSpace) {
      overlays[layer.id] = layer.screenSpace;
      continue;
    }
    let min = Infinity,
      max = -Infinity;
    const original = sample(recipe, layer, (d) => {
      min = Math.min(min, d);
      max = Math.max(max, d);
    });
    const shifted = sample({ ...recipe, camera: probe }, layer);
    let visible = false,
      changed = false;
    for (let i = 0; i < original.length; i += 4) {
      if (Math.max(original[i + 3], shifted[i + 3]) < 4) continue;
      visible = true;
      for (let j = i; j < i + 4; j++) {
        if (Math.abs(original[j] - shifted[j]) >= 4) changed = true;
      }
      if (changed) break;
    }
    if (!visible) continue;
    if (!changed || !Number.isFinite(min)) {
      fixed.push(layer.id);
      continue;
    }
    // Random texture or time-dependent paint can otherwise masquerade as camera motion.
    const replay = sample(recipe, layer);
    if (original.some((v, i) => Math.abs(v - replay[i]) >= 4))
      throw Error(prefix + layer.id + ' changes at a fixed viewpoint. Use the seeded drawing stream.');
    layers.push(layer.id);
    near = Math.min(min, near);
    far = Math.max(max, far);
  }
  if (fixed.length)
    throw Error(
      prefix +
        'no projected motion on ' +
        fixed.join(', ') +
        '. Place scene marks with view.at, view.plane or view.clip. Reserve screenSpace for intentional overlays.',
    );
  if (!layers.length || far - near < 1e-6)
    throw Error(prefix + 'draw visible scene geometry at distinct near and far distances.');
  return { shot: shot.id, layers, overlays, near, far, camera, probe };
}
