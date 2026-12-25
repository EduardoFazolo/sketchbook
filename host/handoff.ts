import { check, compose, fresh, levels, type Book, type Recipe } from './paint.ts';
import { perspective, draftBrief } from './perspective.ts';
import { fullFrame } from './studies.ts';
import { checkScene } from './scene-check.ts';

// Projected bounds come from actual drawn pixels, including all transforms.
// Reverse compositing discounts the alpha of nearer layers.
export function visibleRegion(alpha: Uint8ClampedArray, cover: Float32Array, w: number, h: number) {
  let x0 = w,
    x1 = -1,
    y0 = h,
    y1 = -1,
    sx = 0,
    sy = 0,
    area = 0,
    total = 0;
  for (let i = 0; i < w * h; i++) {
    const a = alpha[i * 4 + 3] / 255;
    if (!a) continue;
    const v = a * (1 - cover[i]);
    cover[i] += v;
    total += a;
    if (v < 0.04) continue;
    const x = i % w,
      y = Math.floor(i / w);
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
    sx += v * (x + 0.5);
    sy += v * (y + 0.5);
    area += v;
  }
  const pct = (n: number) => Math.round(n * 1000) / 10;
  return {
    bounds: area ? [pct(x0 / w), pct(y0 / h), pct((x1 + 1) / w), pct((y1 + 1) / h)] : null,
    centroid: area ? [pct(sx / area / w), pct(sy / area / h)] : null,
    edges: [
      x0 === 0 ? 'left' : '',
      y0 === 0 ? 'top' : '',
      x1 === w - 1 ? 'right' : '',
      y1 === h - 1 ? 'bottom' : '',
    ].filter(Boolean),
    visiblePct: pct(area / (w * h)),
    obscuredPct: total ? pct(1 - area / total) : null,
  };
}

export function handoff(book: Book, r: Recipe, focus: string, canvas: HTMLCanvasElement) {
  const sceneCheck = check(book, r).perspective ? checkScene(book, r) : undefined;
  return { ...layoutReport(book, r, focus, canvas), sceneCheck };
}

// Used for live framing metrics. Only the actual export runs the second view.
export function layoutReport(book: Book, r: Recipe, focus: string, canvas: HTMLCanvasElement) {
  const shot = check(book, r);
  if (!shot.layers.some((l) => l.id === focus)) throw Error('Unknown focus layer ' + focus);
  const sampling = document.createElement('canvas');
  const w = (sampling.width = Math.min(240, Math.max(1, Math.round((240 * book.width) / book.height))));
  const h = (sampling.height = Math.max(1, Math.round((w * book.height) / book.width)));
  const g = sampling.getContext('2d', { willReadFrequently: true })!;
  const cover = new Float32Array(w * h);
  const layers = [...shot.layers]
    .reverse()
    .map((l) => {
      g.clearRect(0, 0, w, h);
      compose(g, book, r, [l]);
      const edit = r.changes[l.id] ?? fresh();
      const region = visibleRegion(g.getImageData(0, 0, w, h).data, cover, w, h);
      return {
        id: l.id,
        design: edit.design ?? 'Original',
        brief: l.brief,
        hidden: edit.hide,
        ...region,
        placement: {
          x: (l.x ?? 0) + edit.x,
          y: (l.y ?? 0) + edit.y,
          scale: (l.scale ?? 1) * edit.scale,
          plateAngle: l.angle ?? 0,
          pivot: l.pivot ?? [0, 0],
          editAngle: edit.angle,
        },
        randomStream: [book.seed, l.id, l.seed ?? 0, edit.seed].join('/'),
      };
    })
    .reverse();
  // Quiet area is a proxy for negative space, based on the finished panel.
  g.drawImage(canvas, 0, 0, w, h);
  const data = g.getImageData(0, 0, w, h).data;
  const lum = (i: number) => (data[4 * i] * 54 + data[4 * i + 1] * 183 + data[4 * i + 2] * 19) / 256;
  const grids = Array.from({ length: 9 }, () => ({ quiet: 0, count: 0, contrast: 0 }));
  const tones = [0, 0, 0, 0, 0];
  for (let i = 0; i < w * h; i++) {
    const x = i % w,
      y = Math.floor(i / w);
    const v = lum(i),
      cell = grids[Math.floor((y * 3) / h) * 3 + Math.floor((x * 3) / w)];
    const contrast = Math.abs(v - lum(x ? i - 1 : i)) + Math.abs(v - lum(y ? i - w : i));
    tones[Math.floor((v * 5) / 256)]++;
    cell.contrast += contrast;
    cell.count++;
    if (contrast < 14) cell.quiet++;
  }
  const zones = grids.map((c, i) => ({
    name: ['upper', 'middle', 'lower'][Math.floor(i / 3)] + ' ' + ['left', 'center', 'right'][i % 3],
    quietPct: Math.round((100 * c.quiet) / Math.max(1, c.count)),
    contrast: Math.round(c.contrast / Math.max(1, c.count)),
  }));
  const quiet = zones.reduce((a, b) => (a.quietPct >= b.quietPct ? a : b));
  const high = zones.reduce((a, b) => (a.contrast >= b.contrast ? a : b));
  const subject = layers.find((l) => l.id === focus)!;
  const aim = subject.centroid?.join('%, ') + '%';
  const warnings: string[] = [];
  if (!subject.visiblePct) warnings.push('Focus is hidden or outside the frame');
  if (subject.edges.length) warnings.push('Focus touches ' + subject.edges.join(' and '));
  if ((subject.obscuredPct ?? 0) > 25) warnings.push('Over one quarter of the focus is covered');
  const camera = r.camera ?? shot.perspective?.camera;
  const view = camera && perspective(book.width, book.height, camera, r.frame);
  const layout = shot.perspective;
  if (!layout) warnings.push('2D layout only. No measured perspective was used to construct this drawing.');
  const moved = layers
    .filter(({ placement: p }) => p.x || p.y || p.scale !== 1 || p.plateAngle || p.editAngle)
    .map((l) => l.id);
  if (layout && moved.length) warnings.push('Screen edits outside the measured layout: ' + moved.join(', '));
  const blocks = layout?.blocks?.filter((b) => !r.changes[b.layer]?.hide && !moved.includes(b.layer));
  const instructions = {
    world: layout
      ? 'Use the measured camera and block extents, then apply the frame crop. Check supports and sightlines before modeling.'
      : 'Block out from back to front. Match bounds, horizon cues and overlaps. Establish real distances and physical support separately.',
    modeling: layers
      .filter((l) => l.visiblePct > 0)
      .map((l) => l.id + ' / ' + l.design + ' / ' + l.visiblePct + '% of frame'),
    art:
      'Match the value distribution and ' +
      (r.palette ?? 'original') +
      ' palette. Check ' +
      high.name +
      ' for competing detail. Preserve breathing room at ' +
      quiet.name +
      '.',
    gameplay: subject.centroid
      ? 'Frame ' +
        focus +
        ' around ' +
        aim +
        ' from the upper left. Verify the silhouette after camera motion.'
      : 'Restore visibility for ' + focus + ' before blocking.',
  };
  return {
    format: 'sketchbook/1',
    book: book.title,
    shot: shot.id,
    title: shot.title,
    focus,
    medium: levels[r.level],
    frame: r.frame ?? fullFrame,
    plate: [book.width, book.height],
    palette: book.palettes?.find((p) => p.name === r.palette),
    ...(view ? { perspective: { ...draftBrief(view, blocks), guideOnly: !layout } } : {}),
    units: layout
      ? 'Screen bounds and centroids in frame percentages. See perspective for camera and blocking units.'
      : '2D plate units and degrees. Bounds are left, top, right, bottom in frame percentages. Centroids use the same origin. Layer coverage excludes paint-over. No metric depth or lens is inferred.',
    valuePct: tones.map((v) => Math.round((100 * v) / (w * h))),
    quiet: quiet.name,
    highContrast: high.name,
    zones,
    focusPct: subject.visiblePct,
    layers,
    warnings,
    instructions,
    recipe: r,
  };
}
