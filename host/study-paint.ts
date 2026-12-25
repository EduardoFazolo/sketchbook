import { parchment } from './atlas.ts';
import { finishPencil, pencilStroke } from './colored-pencil.ts';
import { accentsAt, motionInk, smear, type Accent, type Cue } from './motion.ts';
import { bind, solve, validateRig, type Pose, type Point } from './rig.ts';
import { sweep, scumble, checkBrush } from './bristles.ts';
import { artStyle, pathBrush, styleBrush, lightColor } from './art-style.ts';
import { isLightTip } from './light.ts';
import { isMapTip } from './atlas.ts';
import { area, around, grow, hull, type Box } from './crop.ts';
import { trace } from './trace.ts';
import { stroke, type Mark, type Sample } from './marks.ts';
import { stream, type Pen } from './model.ts';
import { flow, original, pigment, type BrushStudy, type Look } from './accidents.ts';
export type Gesture = Pick<Mark, 'path' | 'times' | 'seed' | 'size' | 'color'>;

// Recover a repeatable raw gesture from the artist's curve. The small unevenness
// and variable speed let the two sliders work on scripted and freehand marks alike.
export function gesture(d: string, size: number, color: string, seed: number, fill = false): Gesture {
  const curve = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  curve.setAttribute('d', d);
  const length = curve.getTotalLength();
  const n = Math.max(2, Math.ceil(length / 4));
  const phase = seed * 1.761;
  const times: number[] = [],
    path: Sample[] = [];
  let elapsed = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      s = t * length,
      p = curve.getPointAtLength(s);
    const wobble = fill ? 0 : Math.min(8, size * 0.52, length * 0.04) * Math.sin(Math.PI * t);
    path.push([p.x + wobble * Math.cos(s * 0.19 + phase), p.y + wobble * Math.sin(s * 0.28 + phase), 0.62]);
    times.push(elapsed);
    elapsed += (length / n) * (2.1 + 1.77 * Math.cos(phase + t * 7.7));
  }
  return { path, times, size, color, seed };
}

export function line(pen: Pen, mark: Gesture, look: Look) {
  if (look.style === 'colored-pencil' && look.brush === undefined) {
    const size = (mark.size * look.size) / 100;
    const path = trace({ ...mark, size, medium: 'Ink', smoothing: look.smoothing, dynamics: look.dynamics });
    pencilStroke(pen, path, size, look.color || pigment(mark.color, look));
    return;
  }
  const brush =
    look.brush === undefined && look.style === 'old-kingdom'
      ? { tip: 'dip-pen' as const }
      : look.brush === undefined && look.style === 'september-bend'
        ? styleBrush('filbert')
        : look.brush;
  if (brush) {
    sweep(
      pen,
      trace({ ...mark, medium: look.medium, smoothing: look.smoothing, dynamics: look.dynamics }),
      (mark.size * look.size) / original.size,
      look.color || pigment(mark.color, look),
      brush,
      stream('line/' + look.seed + '/' + mark.seed),
    );
    return;
  }
  stroke(
    pen,
    {
      ...mark,
      medium: look.medium,
      color: look.color || pigment(mark.color, look),
      size: (mark.size * look.size) / 100,
      smoothing: look.smoothing,
      dynamics: look.dynamics,
    },
    stream('line/' + look.seed + '/' + mark.seed),
  );
}

// Bind a pressure-sensitive ink outline once per brush setting. Its edges
// move with the stroke, with no new pressure or jitter samples on each frame.
function inkRibbon(raw: Gesture, look: Look) {
  const size = (raw.size * look.size) / 100;
  const path = trace({ ...raw, size, medium: 'Ink', smoothing: look.smoothing, dynamics: look.dynamics });
  const left: Point[] = [],
    right: Point[] = [];
  for (let i = 0; i < path.length; i++) {
    const a = path[Math.max(0, i - 1)],
      b = path[Math.min(path.length - 1, i + 1)];
    const [x, y, p = 0.72] = path[i],
      r = size * (0.12 + 0.38 * p);
    const u = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const side = (d: number): Point => [x + r * Math.cos(u + d), y + r * Math.sin(u + d)];
    if (i === 0) for (let j = 0; j < 6; j++) left.push(side(1.5 * Math.PI - (j * Math.PI) / 6));
    left.push(side(Math.PI / 2));
    right.push(side(-Math.PI / 2));
    if (i === path.length - 1) for (let j = 1; j < 6; j++) left.push(side((0.5 - j / 6) * Math.PI));
  }
  return left.concat(right.reverse());
}

export function paperGrain(
  g: Pen,
  grain: HTMLCanvasElement | (() => HTMLCanvasElement),
  look: Look,
  paper: string,
) {
  if (look.style === 'old-kingdom') {
    parchment(g, look.grain ?? artStyle(look.style)!.grain, stream('atlas/paper'));
    return;
  }
  if (look.style === 'colored-pencil') {
    finishPencil(g, look.grain, undefined, pigment(paper, look));
    return;
  }
  const alpha = look.grain ?? artStyle(look.style)?.grain ?? 1;
  if (!alpha) return;
  g.save();
  g.globalAlpha = alpha;
  g.drawImage(typeof grain === 'function' ? grain() : grain, 0, 0);
  g.restore();
}

export function prepare(study: BrushStudy) {
  const layer = document.createElement('canvas');
  const shortSide = Math.min(study.width, study.height);
  // A fully brushed study already has its own block-in and finishing strokes.
  const painted = study.strokes.some((s) => s.brush) && study.strokes.every((s) => !s.width || s.brush);
  const parts = study.rig && validateRig(study.rig);
  const shapes = study.strokes.map(({ width, d, color, keep, forms, fixed, part, brush, pass = 1 }, i) => {
    if (part && !parts?.has(part)) throw Error('Unknown rig part ' + part);
    if (brush) checkBrush(brush);
    // Sampling a curve is slow. Plain fills never need it.
    let sampled: Gesture | undefined;
    const sample = () => (sampled ??= gesture(d, width, color, i + 1, !width || !!brush));
    const extent = hull(d);
    if (!extent) sample();
    const bound =
      part && study.rig
        ? bind(
            study.rig,
            part,
            sample().path.map(([x, y]): Point => [x, y]),
          )
        : undefined;
    let ribbon: { key: string; edge: Point[]; sample: ReturnType<typeof bind> } | undefined;
    function ink(pen: Pen, look: Look, frame: ReturnType<typeof solve>, fx?: Accent) {
      const key = [look.size, look.dynamics, look.smoothing].join('/');
      if (ribbon?.key !== key) {
        const edge = inkRibbon(sample(), look);
        ribbon = { key, edge, sample: bind(study.rig!, part!, edge) };
      }
      pen.fillStyle = look.color || pigment(color, look);
      pen.beginPath();
      for (let i = 0; i < ribbon.edge.length; i++) {
        const v = ribbon.sample(frame, i),
          pt = fx ? smear(fx, v) : v;
        pen.lineTo(pt[0], pt[1]);
      }
      pen.closePath();
      pen.fill();
    }
    return {
      part,
      ink,
      bound,
      brush,
      pass,
      sample,
      extent,
      size: width,
      color,
      seed: i + 1,
      outline: width && !brush ? d : undefined,
      fill: width ? null : new Path2D(d),
      keep,
      forms,
      fixed,
    };
  });
  const sheets: Record<string, Box> = {};
  let texture: HTMLCanvasElement | undefined, textured: Box | undefined;
  function grain(area?: Box) {
    if (texture && textured === area) return texture;
    textured = area;
    texture = document.createElement('canvas');
    texture.width = study.width;
    texture.height = study.height;
    const paper = texture.getContext('2d', { willReadFrequently: true })!,
      random = stream(study.title);
    for (let i = 0; i < study.width * study.height * 0.18; i++) {
      const tint = random() > 0.5 ? '#5b3c2414' : '#fffef632',
        x = random() * texture.width,
        y = random() * texture.height,
        width = random() * 3,
        height = 0.5 + random();
      if (area && (x > area[2] || y > area[3] || x + width < area[0] || y + height < area[1])) continue;
      paper.fillStyle = tint;
      paper.fillRect(x, y, width, height);
    }
    return texture;
  }
  function paint(
    canvas: HTMLCanvasElement,
    look: Look,
    marks: Gesture[],
    hidden = false,
    texture = true,
    pose?: Pose,
    cue?: Cue,
    // Page area that must be finished. Strokes that cannot affect it are skipped.
    crop?: Box,
  ) {
    const clip = cue?.accents && study.rig?.clips.find((c) => c.name === cue.clip);
    const fx = clip ? accentsAt(study.rig!, clip, cue!.phase) : undefined;
    const frame = study.rig ? solve(study.rig, pose ?? {}) : undefined;
    // Keep the same raster backend before and after repeated PNG reads.
    // Switching from GPU to software halfway through changes edge coverage.
    const pen = canvas.getContext('2d', { willReadFrequently: true })!;
    const w = study.width,
      h = study.height;
    pen.save();
    pen.scale(canvas.width / w, canvas.height / h);
    pen.fillStyle = pigment(study.paper, look);
    pen.fillRect(0, 0, w, h);
    const style = artStyle(look.style);
    const automatic = style?.id === 'september-bend' && !painted;
    const pencil = style?.id === 'colored-pencil' && look.brush === undefined;
    const warp = flow(study, look);

    function brushFor({ sample, fill, size, brush: authored }: (typeof shapes)[number]) {
      if (look.brush !== undefined) return look.brush ?? undefined;
      if (style?.id === 'september-bend' && !fill && !(authored && isLightTip(authored.tip)))
        return pathBrush(size, (sample().path.length - 1) * 4, shortSide, authored);
      return pencil ? undefined : authored;
    }
    const bends = (fixed?: boolean) => !fixed && !!(look.twist || look.bend || look.chaos);
    const included = ({ pass, forms }: (typeof shapes)[number]) =>
      pass <= (look.pass ?? 3) && (!forms || forms.includes(look.form));

    // Walk back from the last stroke. One that picks up color also needs whatever lies under it.
    function visible(box: Box) {
      const pixel = w / canvas.width,
        page: Box = [0, 0, w, h],
        needed = area(w, h);
      // Paper finishes move color by a few pixels.
      needed.add(grow(box, 12 * pixel));
      const wet = look.medium === 'Wet-on-wet';
      if (marks.length && (look.brush ? look.brush.mix : wet)) needed.add(page);
      const kept = new Set<(typeof shapes)[number]>();
      for (let i = shapes.length - 1; i >= 0; i--) {
        const shape = shapes[i];
        if (!included(shape)) continue;
        const { fill, size, fixed, bound, sample } = shape;
        const brush = brushFor(shape);
        const mixes = fill
          ? look.scumble
            ? brush?.mix
            : automatic && (brush ?? styleBrush('filbert')).mix
          : brush
            ? brush.mix
            : wet && !pencil;
        if ((frame && bound) || bends(fixed) || look.chaos || (!fixed && look.abstraction)) {
          kept.add(shape);
          if (mixes) needed.add(page);
          continue;
        }
        // Allow for the widest mark each tool can leave beside its path.
        const reach = fill
          ? 2 + look.bleed * 0.15
          : 24 + ((size * look.size) / 100) * (!brush ? 4 : isMapTip(brush.tip) ? 20 : 3);
        const extent = grow(shape.extent ?? grow(around(sample().path), 4), reach + 3 * pixel);
        if (!needed.touches(extent)) continue;
        kept.add(shape);
        if (!mixes) continue;
        needed.add(fill || !brush ? extent : grow(around(sample().path.slice(0, 1)), 4 + 2 * pixel));
      }
      return kept;
    }
    const kept = crop && !hidden ? visible(crop) : undefined;
    const sheet = crop && (sheets[crop.join()] ??= grow(crop, 4 + (4 * w) / canvas.width));

    let count = 0;
    if (!hidden)
      for (const shape of shapes) {
        if (!included(shape) || (kept && !kept.has(shape))) continue;
        const { part, outline, fill, keep, fixed, bound, ink, brush: authored } = shape;
        const brush = brushFor(shape);
        const local = fx && part === fx.part ? fx : undefined;
        const warped = bends(fixed);
        const distort = (frame && bound) || warped || (!fixed && look.abstraction);
        if (fill && !distort && !look.scumble && !automatic && !look.bleed && (keep || look.detail === 100)) {
          pen.fillStyle = pigment(shape.color, look);
          pen.globalAlpha = (look.fills / 100) * (pencil ? 0.88 : 1);
          pen.fill(fill);
          pen.globalAlpha = 1;
          continue;
        }
        const raw = shape.sample();
        // Fixed linework and multiple pen lifts in ornamental linework must not be bridged by the SVG sampler.
        if (
          outline &&
          look.style === 'old-kingdom' &&
          look.brush === undefined &&
          !distort &&
          (fixed || /[Mm]/.test(outline.trim().slice(1)))
        ) {
          pen.lineJoin = pen.lineCap = 'round';
          pen.strokeStyle = look.color || pigment(raw.color, look);
          pen.lineWidth = (raw.size * look.size) / original.size;
          pen.stroke(new Path2D(outline));
          count++;
          continue;
        }
        const rng = stream('shape/' + look.seed + '/' + raw.seed);
        const last = raw.path.length - 1;
        // Preserve structural lines and keep more detail around one focal area.
        const [x, y] = raw.path[Math.floor(last / 2)];
        const focus = Math.hypot(x / w - (0.3 + (look.seed % 41) / 100), y / h - 0.5);
        if (
          !keep &&
          (fill ? last < 34 : raw.size < 7) &&
          rng() < (1 - look.detail / 100) * Math.min(1, 0.28 + focus * 1.9)
        )
          continue;
        if (
          !pencil &&
          !brush &&
          frame &&
          bound &&
          !fill &&
          look.medium === 'Ink' &&
          !warped &&
          !look.abstraction
        ) {
          ink(pen, look, frame, local);
          count++;
          continue;
        }
        const stride = keep
          ? 1
          : Math.min(
              Math.max(1, Math.floor(last / (fill ? 6 : 3))),
              1 + Math.round(look.abstraction * 0.07 + (look.abstraction / 100) ** 2 * 18),
            );
        const points: Sample[] = [],
          times: number[] = [];
        if (distort)
          for (let i = 0; ; i = Math.min(last, i + stride)) {
            const [px, py, p] = raw.path[i];
            const pos: Point = bound && frame ? bound(frame, i) : [px, py];
            const xy = local ? smear(local, pos) : pos;
            const [u, v] = warped ? warp(...xy) : xy;
            points.push([u, v, p]);
            times.push(raw.times![i]);
            if (i === last) break;
          }
        const color = pigment(automatic ? lightColor(raw.color) : raw.color, look);
        if (fill) {
          let path = fill;
          if (distort) {
            path = new Path2D();
            for (const [u, v] of points) path.lineTo(u, v);
            path.closePath();
          }
          pen.fillStyle = color;
          pen.globalAlpha = (look.fills / 100) * (pencil ? 0.88 : 1);
          pen.fill(path);
          const contour = distort ? points : raw.path;
          if (look.scumble) {
            scumble(pen, layer, path, contour, look.scumble, color, brush, rng);
          } else if (automatic) {
            // Follow the contour at two scales. Keep the base color at pass 1.
            const width = Math.max(2, (shortSide * style.massWidth) / style.referenceHeight);
            if ((look.pass ?? 3) >= 2)
              scumble(pen, layer, path, contour, width * 1.6, color, brush ?? styleBrush('filbert'), rng);
            if ((look.pass ?? 3) >= 3)
              scumble(pen, layer, path, contour, width * 0.75, color, brush ?? styleBrush('bristle'), rng);
          }
          if (look.bleed && !keep) {
            pen.strokeStyle = color;
            pen.lineJoin = 'round';
            for (let i = 1; i <= 3; i++) {
              pen.lineWidth = i * look.bleed * 0.09;
              pen.globalAlpha = (look.fills / 100) * 0.18;
              pen.stroke(path);
            }
          }
          pen.globalAlpha = 1;
        } else {
          const mark = distort ? { ...raw, path: points, times } : raw;
          if (brush) {
            // Smooth the legacy gesture wobble before pulling long bristles through it.
            const path =
              style && !authored
                ? trace({ ...mark, medium: look.medium, smoothing: look.smoothing })
                : mark.path;
            sweep(pen, path, (mark.size * look.size) / original.size, look.color || color, brush, rng);
            count++;
            continue;
          }
          if (!keep && look.chaos > 0 && last > 45) {
            // Loose secondary strokes and satellite droplets along the gesture.
            const energy = look.chaos / 100;
            pen.fillStyle = look.color || color;
            for (let i = 0; i < energy * 10; i++) {
              const [u, v] = mark.path[Math.floor(rng() * mark.path.length)];
              const distance = energy * raw.size * 7;
              pen.beginPath();
              pen.arc(
                u + (rng() - 0.5) * distance,
                v + (rng() - 0.5) * distance,
                energy * raw.size * rng() * 0.52,
                0,
                Math.PI * 2,
              );
              pen.globalAlpha = 0.22 + 0.55 * rng();
              pen.fill();
            }
            if (rng() < energy * 0.6) {
              pen.save();
              pen.translate((rng() - 0.5) * 50 * energy, (rng() - 0.5) * 50 * energy);
              pen.globalAlpha = 0.45 * energy;
              line(pen, { ...mark, size: mark.size * 0.57 }, look);
              pen.restore();
            }
            pen.globalAlpha = 1;
          }
          line(pen, mark, look);
          count++;
        }
      }
    if (!hidden && fx)
      motionInk(pen, fx, warp, look.color || pigment('#192632', look), pigment('#ffbc47', look));
    for (const mark of marks) line(pen, mark, look);
    if (texture) paperGrain(pen, () => grain(sheet), look, study.paper);
    pen.restore();
    return count + marks.length;
  }
  // Only articulated paths constrain dragging. Scenic paths deliberately
  // continue beyond the paper. Keep handles and extremities within reach.
  function clearance(look: Look, pose: Pose) {
    const frame = solve(study.rig!, pose),
      warp = flow(study, look);
    const warped = look.twist || look.bend || look.chaos;
    let gap = Infinity;
    for (const { sample, forms, bound } of shapes) {
      if (!bound || (forms && !forms.includes(look.form))) continue;
      const end = sample().path.length - 1;
      for (let i = 0; ; i = Math.min(end, i + 4)) {
        const pt = bound(frame, i),
          [x, y] = warped ? warp(...pt) : pt;
        gap = Math.min(gap, x, y, study.width - x, study.height - y);
        if (i === end) break;
      }
    }
    return gap;
  }
  return { paint, grain, clearance };
}
