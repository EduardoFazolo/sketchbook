import type { Cue } from './motion.ts';
import { poseEditor } from './rig-controls.ts';
import type { Pose } from './rig.ts';
import { media, stroke, type Mark, type Sample } from './marks.ts';
import { stream } from './model.ts';
import {
  branch,
  dials,
  limits,
  original,
  toolLabel,
  pigment,
  validateDrawing,
  type BrushStudy,
  type Drawing,
  type Look,
} from './accidents.ts';
import { artStyles, resolveArtStyle, styleBrush } from './art-style.ts';
import { isMapTip, mapControls } from './atlas.ts';
import { tips } from './bristles.ts';
import { isLightTip } from './light.ts';
import { gesture, line, prepare, paperGrain } from './study-paint.ts';
export type { BrushStudy } from './accidents.ts';

export function mountStudy(study: BrushStudy, initial?: Drawing, round = 0, initialSpread = 85) {
  const get = <T extends HTMLElement = HTMLButtonElement>(id: string) => document.getElementById(id) as T;
  const art = get<HTMLCanvasElement>('art'),
    sample = get<HTMLCanvasElement>('sample');
  art.width = study.width;
  art.height = study.height;
  const g = art.getContext('2d')!;
  document.title = document.querySelector('h1')!.textContent = study.title;
  const { paint, grain, clearance } = prepare(study);
  const frequency = new Map<string, number>();
  for (const s of study.strokes) if (s.width > 0) frequency.set(s.color, (frequency.get(s.color) ?? 0) + 1);
  const ink = [...frequency].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '#182728';
  const pigmentColor = study.strokes.find((s) => !s.width && s.color !== study.paper)?.color ?? study.paper;
  const example = gesture('M35 86 C140 -55 220 176 332 66 Q392 5 445 56', 27, ink, 47);
  let elapsed = 0;
  example.times = example.path.map(
    (_, i) => (elapsed += 0.8 + 14 * Math.sin((i / example.path.length) * Math.PI * 2) ** 6),
  );

  let look = { ...(initial?.look ?? original) },
    marks = initial?.marks.slice() ?? [],
    hidden = false;
  let cue = initial?.cue;
  let pose: Pose = initial?.pose ?? {},
    posing = false;
  const samePose = (a: Pose = {}, b: Pose = {}) =>
    Object.keys({ ...a, ...b }).every((k) => (a[k] ?? 0) === (b[k] ?? 0));
  const kept = () =>
    saved.findIndex(
      (d) =>
        match(d.look, look) &&
        samePose(d.pose, pose) &&
        JSON.stringify(cue) === JSON.stringify(d.cue) &&
        sameMarks(d.marks, marks),
    );
  let active: { id: number; start: number; mark: Mark } | undefined;
  const pressed = (element: Element, on: boolean) => element.setAttribute('aria-pressed', String(on));
  const drawing = (): Drawing => ({
    format: 'sketchbook/study/1',
    study: study.title,
    look: { ...look },
    marks: marks.slice(),
    ...(study.rig ? { pose, cue } : {}),
  });
  const custom = get<HTMLInputElement>('custom');
  const colors = get<HTMLDivElement>('colors');
  colors.style.setProperty('--original', ink);
  colors.style.setProperty('--pigment', pigmentColor);
  for (const [name, value] of [
    ['Original', ''],
    ['Black', '#151820'],
    ['Indigo', '#254ebe'],
    ['Crimson', '#ba3038'],
    ['Jade', '#007966'],
  ]) {
    const b = document.createElement('button');
    b.title = name;
    b.setAttribute('aria-label', name + ' line color');
    b.value = value;
    if (value) b.style.background = value;
    b.onclick = () => {
      look.color = value;
      render();
    };
    colors.insertBefore(b, custom);
  }
  custom.oninput = () => {
    look.color = custom.value;
    render();
  };
  const form = get<HTMLSelectElement>('form');
  form.hidden = !study.forms?.length;
  for (const [i, name] of (study.forms ?? []).entries()) form.add(new Option(name, String(i)));
  form.onchange = () => {
    look.form = +form.value;
    render();
  };
  const style = get<HTMLSelectElement>('artStyle');
  for (const preset of artStyles) style.add(new Option(preset.name, preset.id));
  style.onchange = () => {
    if (style.value) look.style = resolveArtStyle(style.value);
    else delete look.style;
    delete look.brush;
    render();
  };
  const medium = get<HTMLSelectElement>('medium');
  const mixed = study.strokes.some((s) => s.brush);
  if (mixed) medium.add(new Option('Source tips'));
  medium.add(new Option('Style tips'));
  medium.onchange = () => {
    const tip = tips.find((t) => t === medium.value);
    if (medium.value === 'Style tips' || medium.value === 'Source tips') delete look.brush;
    else if (tip)
      look.brush =
        look.style === 'september-bend'
          ? styleBrush(tip)
          : { ...(look.brush && isMapTip(tip) === isMapTip(look.brush.tip) ? look.brush : {}), tip };
    else {
      look.brush = mixed || look.style ? null : undefined;
      look.medium = medium.value as Mark['medium'];
    }
    render();
  };
  for (const m of media) {
    medium.add(new Option(m, m));
    const b = document.createElement('button'),
      c = document.createElement('canvas');
    c.width = 230;
    c.height = 50;
    const pen = c.getContext('2d')!;
    pen.fillStyle = study.paper;
    pen.fillRect(0, 0, c.width, c.height);
    const demo = gesture('M22 36 C63 -18 146 68 207 13', 22, ink, 13);
    stroke(pen, { ...demo, medium: m, dynamics: 85, smoothing: 65 }, stream('brush'));
    b.value = m;
    b.append(c, m);
    b.onclick = () => {
      look.brush = mixed || look.style ? null : undefined;
      look.medium = m;
      render();
    };
    get('brushes').append(b);
  }
  for (const tip of tips) medium.add(new Option((isMapTip(tip) ? 'Map · ' : isLightTip(tip) ? 'Light · ' : 'Brush · ') + tip, tip));
  const brushDials = { ...mapControls, load: 0.94, dry: 0.18, mix: 0, variation: 0.32 };
  const controls = Object.keys(brushDials) as (keyof typeof brushDials)[];
  for (const key of controls) {
    const input = get<HTMLInputElement>(key);
    input.onchange = () => {
      if (look.brush) look.brush = { ...look.brush, [key]: +input.value / 100 };
      render();
    };
  }
  const editor = study.rig
    ? poseEditor(
        study,
        study.rig,
        () => ({ look, pose, cue }),
        (p, sample) => {
          cue = sample;
          pose = p;
          paintMain();
          reviewStar();
          if (!get('transfer').hidden) code.value = JSON.stringify(drawing());
        },
        (c, p) => paint(c, look, marks, false, true, p),
        (p) => clearance(look, p),
      )
    : undefined;
  if (editor) {
    document.querySelector('main')!.classList.add('rigged');
    get('poseTab').hidden = false;
  }
  function switchTo(id: string) {
    editor?.paused();
    const previous = posing;
    posing = id === 'poseTab';
    for (const key of ['handles', 'posePanel', 'poseFooter', 'motion'])
      get(key).toggleAttribute('hidden', !posing);
    for (const key of ['paintFooter', 'brushChoice', 'choices', 'batchActions']) get(key).hidden = posing;
    get('tuning').hidden = id !== 'explore';
    get('rack').hidden = id !== 'tools';
    for (const key of ['poseTab', 'explore', 'tools']) pressed(get(key), id === key);
    if (posing) {
      if (hidden) {
        hidden = false;
        render();
      }
      editor!.enter();
    } else if (previous) {
      refresh();
      render();
    }
  }
  for (const id of ['poseTab', 'explore', 'tools']) get(id).onclick = () => switchTo(id);
  // Only the unfinished stroke changes while the pointer moves.
  const backing = document.createElement('canvas');
  backing.width = art.width;
  backing.height = art.height;
  function composite() {
    g.drawImage(backing, 0, 0);
    if (active) line(g, active.mark, look);
    paperGrain(g, grain, look, study.paper);
  }
  const match = (a: Look, b: Look) =>
    a.style === b.style &&
    a.scumble === b.scumble &&
    a.grain === b.grain &&
    a.pass === b.pass &&
    JSON.stringify(a.brush) === JSON.stringify(b.brush) &&
    Object.keys(original).every((k) => a[k as keyof Look] === b[k as keyof Look]);
  function render() {
    for (const k of dials) {
      const input = get<HTMLInputElement>(k);
      input.value = String(look[k]);
      document.querySelector('output[for="' + k + '"]')!.textContent =
        input.value + (k === 'hue' ? '°' : '%');
    }
    form.value = String(look.form);
    form.disabled = hidden;
    get('parent').disabled = match(parent, look) && !hidden;
    if (!get('transfer').hidden) code.value = JSON.stringify(drawing());
    style.value = look.style ?? '';
    for (const option of medium.options) {
      if (option.value === 'Style tips') option.hidden = !look.style;
      if (option.value === 'Source tips') option.hidden = !!look.style;
    }
    medium.value = toolLabel(study, look);
    get('bristles').hidden = !look.brush;
    for (const k of controls) {
      if (k in mapControls) get(k).parentElement!.hidden = !look.brush || !isMapTip(look.brush.tip);
      const value = Math.round((look.brush?.[k] ?? brushDials[k]) * 100);
      get<HTMLInputElement>(k).value = String(value);
      document.querySelector('output[for="' + k + '"]')!.textContent = value + '%';
    }
    for (const b of get('brushes').children) pressed(b, (b as HTMLButtonElement).value === medium.value);
    const chosen = Array.from(colors.querySelectorAll('button')).find((b) => b.value === look.color);
    for (const b of colors.children) pressed(b, b === (chosen ?? custom));
    get('colorName').textContent = chosen?.title ?? look.color;
    custom.value = look.color || pigment(ink, look);
    get('undo').disabled = !marks.length || !!active;
    get('hide').textContent = hidden ? 'Show artwork' : 'Hide artwork';
    for (const k of ['fills', 'detail', 'bend', 'twist', 'abstraction', 'chaos', 'bleed'])
      get(k).disabled = hidden;
    get<HTMLInputElement>('night').checked = look.night;
    const pen = sample.getContext('2d')!;
    pen.fillStyle = pigment(study.paper, look);
    pen.fillRect(0, 0, sample.width, sample.height);
    line(pen, example, look);
    if (look.style === 'colored-pencil' || look.style === 'old-kingdom')
      paperGrain(pen, grain, look, study.paper);
    paintMain();
    for (const [i, b] of Array.from(get('choices').children).entries()) pressed(b, match(look, batch[i]));
    reviewStar();
  }
  function paintMain() {
    const total = paint(backing, look, marks, hidden, false, pose, cue);
    get('count').textContent = total + ' lines';
    composite();
  }
  function reviewStar() {
    const star = kept();
    pressed(get('star'), star >= 0);
    get('star').textContent = star >= 0 ? '★ Kept' : '☆ Keep';
  }
  for (const k of dials) {
    const input = get<HTMLInputElement>(k);
    input.min = String(limits[k][0]);
    input.max = String(limits[k][1]);
    input.oninput = () => {
      look[k] = +input.value;
      render();
    };
  }
  get<HTMLInputElement>('night').onchange = () => {
    look.night = get<HTMLInputElement>('night').checked;
    render();
  };
  get('hide').onclick = () => {
    hidden = !hidden;
    render();
  };
  get('undo').onclick = () => {
    if (!active) marks.pop();
    render();
    redrawLines();
  };
  get('reset').onclick = () => {
    editor?.clearHistory();
    pose = {};
    cue = undefined;
    look = { ...original };
    hidden = false;
    render();
    if (posing) editor?.enter();
    else if (editor) {
      refresh();
      render();
    }
  };

  // Freeze the siblings while auditioning. A branch explicitly takes the
  // selected look and current freehand marks as its new parent.
  let batch: Look[] = [],
    parent = { ...look };
  const saved: Drawing[] = [];
  type Page = { batch: Look[]; drawing: Drawing; parent: Look };
  const history: Page[] = [];
  const sameMarks = (a: Mark[], b: Mark[]) => a.length === b.length && a.every((m, i) => m === b[i]);
  // Retain the six untouched plates. A new pencil line should never cost
  // six whole illustration renders at pointer-up.
  const plates: HTMLCanvasElement[] = [];
  function redrawLines() {
    for (const [i, b] of Array.from(get('choices').children).entries()) {
      const c = b.querySelector('canvas')!;
      const pen = c.getContext('2d')!;
      pen.drawImage(plates[i], 0, 0);
      pen.save();
      pen.scale(c.width / study.width, c.height / study.height);
      for (const mark of marks) line(pen, mark, batch[i]);
      paperGrain(pen, grain, batch[i], study.paper);
      pen.restore();
    }
  }
  function tile(
    id: string,
    l: Look,
    lines: Mark[],
    label: string,
    action: () => void,
    tilePose: Pose = pose,
    tileCue?: Cue,
  ) {
    const b = document.createElement('button'),
      c = document.createElement('canvas');
    c.width = 208;
    c.height = Math.round((c.width * art.height) / art.width);
    if (id === 'choices') {
      const plate = document.createElement('canvas');
      plate.width = c.width;
      plate.height = c.height;
      paint(plate, l, [], false, false, tilePose, cue);
      plates.push(plate);
    } else paint(c, l, lines, false, true, tilePose, tileCue);
    b.append(c, label);
    b.title = label + ' · ' + toolLabel(study, l);
    b.onclick = action;
    get(id).append(b);
  }
  function refresh() {
    plates.length = 0;
    get('choices').replaceChildren();
    batch.forEach((l, i) =>
      tile('choices', l, marks, String.fromCharCode(65 + i) + ' · ' + toolLabel(study, l), () => {
        look = { ...l };
        hidden = false;
        render();
      }),
    );
    redrawLines();
    get('back').disabled = !history.length;

    get('generation').textContent = 'Round ' + (history.length + 1);
  }
  function remember() {
    history.push({ batch, drawing: drawing(), parent });
  }
  const strength = get<HTMLSelectElement>('spread');
  if (!Array.from(strength.options).some((o) => +o.value === initialSpread))
    strength.add(new Option(initialSpread + '%', String(initialSpread)));
  strength.value = String(initialSpread);
  function next() {
    const spread = +strength.value;
    batch = branch(parent, round++, spread, study.forms?.length);
    refresh();
    render();
  }
  get('grow').onclick = () => {
    remember();
    parent = { ...look };
    hidden = false;
    next();
  };
  get('parent').onclick = () => {
    look = { ...parent };
    hidden = false;
    render();
  };
  function restore(d: Drawing) {
    look = { ...d.look };
    marks = d.marks.slice();
    editor?.clearHistory();
    pose = d.pose ?? {};
    cue = d.cue;
    hidden = false;
  }
  get('back').onclick = () => {
    const previous = history.pop();
    if (!previous) return;
    batch = previous.batch;
    parent = previous.parent;
    restore(previous.drawing);
    refresh();
    render();
  };
  function load(d: Drawing) {
    remember();
    editor?.paused();
    restore(d);
    parent = { ...look };
    next();
    if (posing) editor?.enter();
  }
  get('star').onclick = () => {
    editor?.paused();
    if (posing) editor?.sync();
    const i = kept();
    if (i >= 0) saved.splice(i, 1);
    else saved.push(drawing());
    get('favorites').hidden = !saved.length;
    get('shelf').replaceChildren();
    saved.forEach((d, i) =>
      tile('shelf', d.look, d.marks, '★ ' + (i + 1), () => load(d), d.pose ?? {}, d.cue),
    );
    render();
  };
  // A plain recipe works in sandboxed chat frames where downloads and the
  // clipboard API may be unavailable. It can also be passed to the CLI.
  const code = get<HTMLTextAreaElement>('code');
  get('recipe').onclick = () => {
    editor?.paused();
    if (posing) editor?.sync();
    const panel = get('transfer');
    panel.hidden = !panel.hidden;
    get('recipe').setAttribute('aria-expanded', String(!panel.hidden));
    get('message').textContent = '';
    if (!panel.hidden) {
      code.value = JSON.stringify(drawing());
      code.select();
    }
  };
  get('restore').onclick = () => {
    try {
      const d = validateDrawing(study, JSON.parse(code.value));
      load(d);
      get('transfer').hidden = true;
      get('recipe').setAttribute('aria-expanded', 'false');
    } catch {
      get('message').textContent = 'Paste a complete recipe for ' + study.title + '.';
    }
  };
  let remaining = 0;
  function append(e: PointerEvent) {
    if (!active || !remaining) return;
    const rect = art.getBoundingClientRect(),
      m = active.mark;
    const x = ((e.clientX - rect.left) * art.width) / rect.width,
      y = ((e.clientY - rect.top) * art.height) / rect.height;
    const prev = m.path.at(-1);
    if (prev && Math.hypot(x - prev[0], y - prev[1]) < 1) return;
    remaining--;
    m.path.push([x, y, e.pointerType === 'pen' ? e.pressure : 0.62]);
    m.times?.push(Math.max(m.times.at(-1) ?? 0, e.timeStamp - active.start));
  }
  art.onpointerdown = (e) => {
    if (posing || active || e.button !== 0 || !e.isPrimary) return;
    const used = marks.reduce((sum, m) => sum + m.path.length, 0);
    if (marks.length >= 1000 || used >= 60000) {
      get('count').textContent = 'Line limit reached';
      return;
    }
    remaining = 60000 - used;
    art.setPointerCapture(e.pointerId);
    active = {
      id: e.pointerId,
      start: e.timeStamp,
      mark: {
        medium: look.medium,
        path: [],
        times: e.pointerType === 'pen' ? undefined : [],
        size: 16,
        color: ink,
        seed: study.strokes.length + marks.length + 1,
      },
    };
    get('undo').disabled = true;
    append(e);
    composite();
  };
  art.onpointermove = (e) => {
    if (e.pointerId !== active?.id) return;
    const events = e.getCoalescedEvents?.();
    for (const p of events?.length ? events : [e]) append(p);
    composite();
  };
  art.onpointerup =
    art.onlostpointercapture =
    art.onpointercancel =
      (e: PointerEvent) => {
        if (active?.id !== e.pointerId) return;
        if (e.type === 'pointerup') append(e);
        if (e.type !== 'pointercancel') marks.push(active.mark);
        active = undefined;
        render();
        redrawLines();
      };
  if (editor) {
    batch = branch(parent, round++, initialSpread, study.forms?.length);
    render();
    switchTo('poseTab');
  } else next();
}
