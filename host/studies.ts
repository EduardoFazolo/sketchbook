export { fullFrame } from './model.ts';
import { limits } from './perspective.ts';
import { check, fresh, stream, fullFrame, supports, type Book, type Recipe, type Layer } from './model.ts';

export const modes = [
  'design',
  'silhouette',
  'placement',
  'palette',
  'camera',
  'viewpoint',
  'seed',
  'mix',
] as const;
export type Mode = (typeof modes)[number];
export function modesFor(book: Book, recipe: Recipe, target: Layer) {
  return modes.filter(
    (m) =>
      (m !== 'viewpoint' || !!book.shots.find((s) => s.id === recipe.shot)?.perspective) &&
      (m !== 'silhouette' || target.blot) &&
      (m !== 'palette' || (recipe.level >= 2 && book.palettes?.length)) &&
      (m !== 'design' || target.designs?.length),
  );
}

export function studyLabel(r: Recipe, mode: Mode, layer: string) {
  const c = r.changes[layer];
  switch (mode) {
    case 'design':
      return c?.design ?? 'Original';
    case 'viewpoint':
      return (
        r.camera!.yaw.toFixed(1) +
        '° · ' +
        r.camera!.eye.toFixed(2) +
        ' m · ' +
        r.camera!.vfov.toFixed(0) +
        '° FOV'
      );
    case 'camera':
      return (r.frame?.zoom ?? 1).toFixed(2) + '×';
    case 'placement':
      return (c?.scale ?? 1).toFixed(2) + '×';
    case 'silhouette':
      return 'Ink ' + c.seed;
    case 'seed':
      return 'Seed ' + c.seed;
    case 'mix':
      return c?.design ?? r.palette ?? 'Original';
    default:
      return r.palette ?? 'Original';
  }
}

export function studies(book: Book, recipe: Recipe, layer: string, round: number, mode: Mode) {
  const s = check(book, recipe),
    target = s.layers.find((l) => l.id === layer);
  if (!target || !modesFor(book, recipe, target).includes(mode))
    throw Error('Unavailable study ' + mode + ' for ' + layer);
  if (!Number.isSafeInteger(round) || round < 0) throw Error('Round must be a nonnegative integer');
  const rng = stream([book.seed, s.id, layer, round].join('/'));
  const base = recipe.changes[layer] ?? fresh();
  const designs = target.designs ?? [],
    colors = [undefined, ...(book.palettes?.map((p) => p.name) ?? [])];
  const [px, py] = target.pivot ?? [0, 0],
    z = target.scale ?? 1,
    a = ((target.angle ?? 0) * Math.PI) / 180;
  const x = (target.x ?? 0) + z * (px * Math.cos(a) - py * Math.sin(a));
  const y = (target.y ?? 0) + z * (py * Math.cos(a) + px * Math.sin(a));
  const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
  return [0.5, 1.47, 0.79, 1.19, 1].map((zoom, i) => {
    const r = structuredClone(recipe);
    if (mode === 'viewpoint') {
      const layout = s.perspective!;
      const camera = (r.camera = { ...(recipe.camera ?? layout.camera) });
      for (const key of ['yaw', 'eye', 'vfov'] as const) {
        const span = limits(layout, key);
        const t = 0.06 + (0.88 * (((i * { yaw: 1, eye: 2, vfov: 3 }[key] + round) % 5) + rng() * 0.8)) / 5;
        camera[key] = span[0] + t * (span[1] - span[0]);
      }
      return r;
    }
    if (mode === 'camera') {
      const zoom = [1.12, 1.37, 1.72, 2.14, 2.8][i];
      const frame = recipe.frame ?? fullFrame;
      const centerX = target.pivot ? (x + base.x) / book.width : (frame.x + 0.5) / frame.zoom;
      const centerY = target.pivot ? (y + base.y) / book.height : (frame.y + 0.5) / frame.zoom;
      const left = clamp(
        centerX * zoom - [0.33, 0.67, 0.5, 0.33, 0.5][i] + (rng() - 0.5) * 0.22,
        0,
        zoom - 1,
      );
      const top = clamp(centerY * zoom - [0.5, 0.33, 0.66, 0.5, 0.5][i] + (rng() - 0.5) * 0.22, 0, zoom - 1);
      r.frame = { zoom, x: left, y: top };
      return r;
    }
    if (mode === 'palette' || (mode === 'mix' && recipe.level >= 2)) {
      r.palette = colors[(i + round) % colors.length];
      if (mode === 'palette') return r;
    }
    const change = { ...base, hide: false };
    if (mode !== 'placement') change.seed = Math.floor(rng() * 1e7);
    if (mode === 'silhouette') change.design = 'Ink blot';
    if ((mode === 'design' || mode === 'mix') && designs.length) {
      change.design = designs[(round * 5 + i) % designs.length].name;
    }
    if (mode === 'placement' || mode === 'mix') {
      change.scale = clamp(base.scale * zoom, 0.15, 3);
      change.angle = clamp(base.angle + Math.round((rng() - 0.5) * 26), -60, 60);
      change.x += Math.round((rng() - 0.4) * book.width * 0.38);
      change.y += Math.round((rng() - 0.5) * book.height * 0.43);
      if (target.pivot) {
        const w = Math.min(0.47, (px * z * change.scale) / book.width),
          h = Math.min(0.46, (py * z * change.scale) / book.height);
        change.x = Math.round(book.width * clamp((x + change.x) / book.width, w, 1 - w) - x);
        change.y = Math.round(book.height * clamp((y + change.y) / book.height, h, 1 - h) - y);
      }
    }
    r.changes[layer] = change;
    return r;
  });
}

export type SavedBook = { format: 'sketchbook/book/1'; book: string; selected: string; shots: Recipe[] };
export function validateBook(book: Book, save: SavedBook) {
  if (
    save.format !== 'sketchbook/book/1' ||
    save.book !== book.title ||
    !Array.isArray(save.shots) ||
    save.shots.length !== book.shots.length ||
    new Set(save.shots.map((r) => check(book, r).id)).size !== book.shots.length ||
    !save.shots.some((r) => r.shot === save.selected)
  )
    throw Error('Mismatched book');
  return save;
}

// Carry the design only. Keep each shot’s original blocking, visibility, and frame.
export function carry(book: Book, shots: Recipe[], source: Recipe, id: string) {
  const chosen = source.changes[id] ?? fresh();
  return shots.map((r) => {
    const target = check(book, r).layers.find((l) => l.id === id);
    if (!target || (chosen.design && !supports(target, chosen.design))) return r;
    const c = { ...(r.changes[id] ?? fresh()), seed: chosen.seed, design: chosen.design };
    return { ...r, changes: { ...r.changes, [id]: c } };
  });
}
