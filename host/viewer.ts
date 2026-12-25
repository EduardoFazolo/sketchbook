import { defaultCamera, perspective, limits, knobs } from './perspective.ts';
import { guides, snap, type Axis } from './guides.ts';
import { setupPad } from './pad.ts';
import { media, stroke, type Mark, type Sample } from './marks.ts';
import { handoff, layoutReport } from './handoff.ts';
import {
  modesFor,
  studyLabel,
  carry,
  fullFrame,
  validateBook,
  type Mode,
  type SavedBook,
} from './studies.ts';
import {
  paint,
  stream,
  drawMarks,
  compose,
  check,
  fresh,
  alternatives,
  levels,
  type Book,
  type Recipe,
} from './paint.ts';

export function main(
  book: Book,
  initial: Recipe,
  width: number,
  _sheet: boolean,
  _test: boolean,
  _variants: Recipe[],
  options: { pad?: boolean; paint?: boolean; focus: string; saved?: SavedBook },
) {
  const el = <T extends HTMLElement = HTMLButtonElement>(id: string) => document.getElementById(id) as T;
  const hero = el<HTMLCanvasElement>('hero'),
    prev = el<HTMLCanvasElement>('prev');
  const layers = el<HTMLSelectElement>('layer'),
    palette = el<HTMLSelectElement>('palette');
  const scale = el<HTMLInputElement>('scale'),
    angle = el<HTMLInputElement>('angle');
  const note = el<HTMLInputElement>('note'),
    pin = el('pin');
  const mode = el<HTMLSelectElement>('mode');
  const zoom = el<HTMLInputElement>('zoom'),
    panx = el<HTMLInputElement>('panx'),
    pany = el<HTMLInputElement>('pany');
  let marking = false,
    tool = '';
  const current = new Map<string, Recipe>(options.saved?.shots.map((r) => [r.shot, r])),
    undo: SavedBook[] = [];
  const base = (id: string): Recipe => ({ shot: id, level: initial.level, changes: {} });
  let recipe = structuredClone(initial);
  const rounds = new Map<string, number>();
  const status = (s: string) => (el('status').textContent = s);
  document.title = book.title + ' · Sketchbook';
  document.querySelector('h1')!.textContent = book.title;
  palette.add(new Option('Original', ''));
  for (const p of book.palettes ?? []) palette.add(new Option(p.name, p.name));
  palette.hidden = !book.palettes?.length;
  const snapshot = (): SavedBook => ({
    format: 'sketchbook/book/1',
    book: book.title,
    selected: recipe.shot,
    shots: book.shots.map((s) => (s.id === recipe.shot ? recipe : (current.get(s.id) ?? base(s.id)))),
  });
  function remember(keep = false) {
    undo.push(structuredClone(snapshot()));
    if (undo.length > 60) undo.shift();
    el('undo').disabled = false;
    if (!keep) el('branch').replaceChildren();
    status('');
  }
  function pressed(node: Element, b: boolean) {
    node.setAttribute('aria-pressed', String(b));
  }
  const edit = () => recipe.changes[layers.value] ?? fresh();
  function controls() {
    el('handoff').textContent = layout() ? 'Export 3D brief' : 'Export 2D layout';
    const target = check(book, recipe).layers.find((l) => l.id === layers.value)!;
    const names = modesFor(book, recipe, target),
      previous = mode.value as Mode;
    mode.replaceChildren(...names.map((m) => new Option(m[0].toUpperCase() + m.slice(1), m)));
    if (names.includes(previous)) mode.value = previous;
    labelChoices();
    const f = recipe.frame ?? fullFrame;
    zoom.value = String(f.zoom * 100);
    panx.value = String(f.zoom === 1 ? 500 : (f.x / (f.zoom - 1)) * 1000);
    pany.value = String(f.zoom === 1 ? 500 : (f.y / (f.zoom - 1)) * 1000);
    panx.disabled = pany.disabled = f.zoom === 1;
    el('clear').disabled = el('retouch').disabled = !recipe.marks?.length;
    scale.value = String(edit().scale * 100);
    angle.value = String(edit().angle);
    el('hide').textContent = edit().hide ? 'Show' : 'Hide';
    el('undo').disabled = !undo.length;
    palette.value = recipe.palette ?? '';
    palette.disabled = recipe.level < 2;
    Array.from(el('finish').children).forEach((b, i) => pressed(b, i === recipe.level));
  }
  function review() {
    pressed(el('review'), marking);
    hero.classList.toggle('mark', marking || tool === 'draw');
    pin.hidden = note.hidden = !recipe.note;
    if (recipe.note) {
      const n = recipe.note;
      pin.style.left = (n.x / book.width) * 100 + '%';
      pin.style.top = (n.y / book.height) * 100 + '%';
      note.placeholder = 'Feedback on ' + n.layer + ' at ' + n.x + ', ' + n.y + ' · included in the recipe';
      note.value = n.text;
    }
    el('review').textContent = marking ? 'Cancel' : recipe.note ? 'Clear note' : 'Pin note';
  }
  el('review').onclick = () => {
    if (recipe.note) {
      remember();
      delete recipe.note;
      saveState();
    } else marking = !marking;
    status(marking ? 'Click a point in the drawing to place a note.' : '');
    review();
  };
  note.oninput = () => {
    if (recipe.note) {
      recipe.note.text = note.value;
      current.set(recipe.shot, structuredClone(recipe));
    }
  };
  const rulers = el<HTMLCanvasElement>('rulers'),
    rays = el<HTMLInputElement>('rays'),
    boxes = el<HTMLInputElement>('boxes'),
    ruler = el<HTMLSelectElement>('snap');
  const floorGrid = el<HTMLInputElement>('floorGrid');
  const reference = document.getElementById('reference') as HTMLImageElement | null,
    mix = el<HTMLInputElement>('referenceMix');
  function compare() {
    if (!reference) return;
    el('referenceLabel').hidden = tool !== 'perspective' || recipe.shot !== initial.shot;
    reference.hidden = el('referenceLabel').hidden || +mix.value === 0;
    reference.style.opacity = String(+mix.value / 100);
    el('referenceValue').textContent = mix.value + '%';
  }
  mix.oninput = compare;
  const layout = () => book.shots.find((s) => s.id === recipe.shot)?.perspective;
  const camera = () => recipe.camera ?? layout()?.camera ?? defaultCamera;
  const view = () => perspective(book.width, book.height, camera(), recipe.frame);
  const sliders = knobs.map((key) => {
    const label = document.createElement('label'),
      input = document.createElement('input'),
      value = document.createElement('output');
    input.type = 'range';
    input.step = 'any';
    label.append(
      {
        yaw: 'Turn',
        pitch: 'Tilt',
        eye: 'Eye height',
        vfov: 'Vertical FOV',
        x: 'Position X',
        z: 'Position Z',
      }[key],
      input,
      value,
    );
    el('cameraSliders').append(label);
    let editing = false;
    input.oninput = () => {
      if (!editing) {
        remember();
        editing = true;
      }
      mix.value = '0';
      recipe.camera = { ...camera(), [key]: Number(input.value) };
      if (!layout()) rays.checked = true;
      // Interactive passes skip paper texture while dragging.
      const g = hero.getContext('2d')!;
      g.resetTransform();
      g.fillStyle = '#fffaf0';
      g.fillRect(0, 0, hero.width, hero.height);
      compose(g, book, recipe, check(book, recipe).layers);
      drawMarks(g, book, recipe);
      drawGuides();
    };
    input.onchange = () => {
      editing = false;
      draw(false);
      saveState();
    };
    return { key, input, value };
  });
  function drawGuides() {
    compare();
    const on = tool === 'perspective',
      drawing = tool === 'draw' && !!ruler.value;
    const spec = layout();
    rulers.hidden = !on && !drawing;
    if (rulers.hidden) return;
    const p = view();
    if (on) {
      for (const { key, input, value } of sliders) {
        const [lo, hi] = limits(spec, key);
        input.min = String(lo);
        input.max = String(hi);
        input.disabled = hi === lo;
        input.parentElement!.hidden = lo === hi;
        input.value = String(p.camera[key]);
        value.textContent = ['eye', 'x', 'z'].includes(key)
          ? p.camera[key].toFixed(2) + ' m'
          : p.camera[key].toFixed(1) + '°';
      }
      el('boxSwitch').hidden = !spec?.blocks?.length;
      el('varyView').hidden = !spec;
      el('guidePresets').hidden = !!spec;
      el('cameraReadout').textContent =
        (spec ? 'Measured drawing' : 'Guide only · existing ink stays fixed') +
        ' · Horizon ' +
        ((p.horizon / book.height) * 100).toFixed(1) +
        '% from top';
    }
    rulers.width = hero.width;
    rulers.height = hero.height;
    const blocks =
      on && boxes.checked
        ? spec?.blocks?.filter((b) => {
            const c = recipe.changes[b.layer];
            return !c || !(c.hide || c.x || c.y || c.angle || c.scale !== 1);
          })
        : [];
    guides(rulers.getContext('2d')!, p, blocks, drawing || rays.checked, on && floorGrid.checked ? 0.5 : 0);
  }
  ruler.onchange = rays.onchange = boxes.onchange = floorGrid.onchange = drawGuides;
  for (const [id, yaw, pitch] of [
    ['onePoint', 0, 0],
    ['twoPoint', -30, 0],
    ['threePoint', -30, -15],
  ] as const) {
    el(id).onclick = () => {
      remember();
      rays.checked = true;
      show({ ...recipe, camera: { ...camera(), yaw, pitch } });
    };
  }
  el('resetView').onclick = () => {
    remember();
    delete recipe.camera;
    show(recipe);
  };
  el('varyView').onclick = () => {
    mode.value = 'viewpoint';
    el('branch').replaceChildren();
    choose('design');
  };
  function measure() {
    if (tool !== 'frame') return;
    const plan = layoutReport(book, recipe, layers.value, hero);
    el('metrics').textContent = [
      plan.focus + ' covers ' + plan.focusPct + '%',
      'Quietest third: ' + plan.quiet,
      'Strongest contrast: ' + plan.highContrast,
      ...plan.warnings,
    ].join('  ·  ');
  }
  function draw(fade = true) {
    if (fade && hero.width === width) {
      prev.width = width;
      prev.height = hero.height;
      prev.getContext('2d')!.drawImage(hero, 0, 0);
      prev.getAnimations().forEach((a) => a.cancel());
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        prev.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180 });
    }
    const stats = paint(book, recipe, width, hero);
    drawGuides();
    measure();
    el('timing').textContent =
      (recipe.level < 2 ? '' : (recipe.palette ?? 'Original') + '  /  ') + stats.ms + ' ms';
  }
  const thumbnails = new Map<string, HTMLCanvasElement>();
  function saveState() {
    current.set(recipe.shot, structuredClone(recipe));
    const thumb = thumbnails.get(recipe.shot)!;
    const g = thumb.getContext('2d')!;
    g.drawImage(hero, 0, 0, thumb.width, thumb.height);
  }
  function show(next: Recipe) {
    const s = check(book, next);
    recipe = structuredClone(next);
    mix.value = '0';
    const layer = layers.value || options.focus;
    layers.replaceChildren(...s.layers.map((l) => new Option(l.id, l.id)));
    layers.value =
      s.layers.find((l) => l.id === layer)?.id ??
      [...s.layers].reverse().find((l) => l.pivot)?.id ??
      s.layers.at(-1)!.id;
    const index = book.shots.indexOf(s);
    el('title').textContent = 'Shot ' + (index + 1) + ' of ' + book.shots.length + '  ·  ' + s.title;
    el('previous').disabled = index === 0;
    el('next').disabled = index === book.shots.length - 1;
    for (const [id, canvas] of thumbnails) pressed(canvas.parentElement!, id === s.id);
    marking = false;
    status('');
    review();
    controls();
    draw();
    saveState();
    if (tool === 'design' && !el('branch').children.length && el('shots').hidden) explore();
  }
  function tile(container: string, r: Recipe, label: string, action: () => void) {
    const b = document.createElement('button'),
      span = document.createElement('span');
    b.title = label;
    b.setAttribute('aria-label', label);
    span.textContent = label;
    const { canvas } = paint(book, r, 248);
    b.append(canvas, span);
    b.onclick = action;
    el(container).append(b);
    return canvas;
  }
  function shots(open: boolean) {
    el('shots').hidden = !open;
    el('chooseShot').setAttribute('aria-expanded', String(open));
    el('chooseShot').textContent = open ? 'Close shots' : 'All shots';
    el('branch').hidden = open;
  }
  el('chooseShot').onclick = () => shots(!!el('shots').hidden);
  function switchShot(id: string) {
    shots(false);
    el('branch').replaceChildren();
    show(current.get(id) ?? base(id));
  }
  for (const [id, delta] of [
    ['previous', -1],
    ['next', 1],
  ] as const) {
    el(id).onclick = () => {
      const next = book.shots[book.shots.findIndex((s) => s.id === recipe.shot) + delta];
      if (next) switchShot(next.id);
    };
  }
  for (const [i, s] of book.shots.entries()) {
    const canvas = tile(
      'shots',
      current.get(s.id) ?? base(s.id),
      String(i + 1).padStart(2, '0') + '  ' + s.title,
      () => {
        switchShot(s.id);
      },
    );
    thumbnails.set(s.id, canvas);
  }
  levels.forEach((name, i) => {
    const button = document.createElement('button');
    button.textContent = name;
    button.onclick = () => {
      remember();
      show({ ...recipe, level: i });
    };
    el('finish').append(button);
  });
  el('hide').onclick = () => {
    remember();
    recipe.changes[layers.value] = { ...edit(), hide: !edit().hide };
    show(recipe);
  };
  function restore(snapshot: SavedBook) {
    validateBook(book, snapshot);
    el('branch').replaceChildren();
    for (const r of snapshot.shots) {
      if (JSON.stringify(current.get(r.shot) ?? base(r.shot)) !== JSON.stringify(r))
        paint(book, r, 248, thumbnails.get(r.shot)!);
      current.set(r.shot, r);
    }
    show(current.get(snapshot.selected)!);
  }
  el('across').onclick = () => {
    remember();
    const all = snapshot();
    all.shots = carry(book, all.shots, recipe, layers.value);
    restore(all);
    status('Copied the ' + layers.value + ' design and seed to matching shots. Framing preserved.');
  };
  el('undo').onclick = () => {
    const old = undo.pop();
    if (old) restore(old);
  };
  el('revert').onclick = () => {
    remember();
    delete recipe.changes[layers.value];
    show(recipe);
  };
  el('reset').onclick = () => {
    remember();
    show({ ...base(recipe.shot), level: recipe.level });
  };
  layers.onchange = () => {
    mode.replaceChildren();
    controls();
    measure();
    if (tool === 'design') explore();
    else el('branch').replaceChildren();
  };
  palette.onchange = () => {
    remember();
    show({ ...recipe, palette: palette.value || undefined });
  };
  function labelChoices() {
    const layer = layers.value;
    const labels: Record<Mode, string> = {
      design: 'Choose a ' + layer + ' design',
      placement: 'Choose where to place the ' + layer,
      seed: 'Compare variations of the ' + layer,
      silhouette: 'Choose a silhouette for the ' + layer,
      viewpoint: 'Choose a camera angle',
      camera: 'Choose a crop for this shot',
      palette: 'Choose colors for this shot',
      mix: 'Choose a look for this shot',
    };
    el('branchTitle').textContent = labels[mode.value as Mode];
    el('across').hidden = !['design', 'silhouette', 'seed'].includes(mode.value);
    el('across').textContent = 'Use this ' + layer + ' design in all shots';
    const shot = book.shots.findIndex((s) => s.id === recipe.shot) + 1;
    if (mode.value === 'design') el('branchTitle').textContent = 'Choose a ' + layer + ' for shot ' + shot;
    const differs = snapshot().shots.some((r) => {
      const other = r.changes[layer] ?? fresh();
      return (
        book.shots.find((s) => s.id === r.shot)?.layers.some((l) => l.id === layer) &&
        (other.design !== edit().design || other.seed !== edit().seed)
      );
    });
    if (!differs) el('across').hidden = true;
  }
  function explore() {
    shots(false);
    labelChoices();
    el('branch').replaceChildren();
    const what = mode.value as Mode;
    const key = [recipe.shot, layers.value, what].join('/');
    const round = rounds.get(key) ?? 0;
    rounds.set(key, round + 1);
    const variants = alternatives(book, recipe, layers.value, round, what);
    variants.forEach((r, i) =>
      tile('branch', r, studyLabel(r, what, layers.value), () => {
        remember(true);
        show(r);
        Array.from(el('branch').children).forEach((b, j) => pressed(b, i === j));
      }),
    );
  }
  el('explore').onclick = mode.onchange = explore;
  function choose(name: string) {
    tool = name;
    mix.value = '0';
    shots(false);
    el('testBrush').hidden = name !== 'draw';
    el('target').hidden = el('adjust').hidden = name === 'draw' || name === 'perspective';
    el('drafting').hidden = name !== 'perspective';
    if (name === 'perspective' && !layout()) rays.checked = true;
    drawGuides();
    el('vary').hidden = name !== 'design';
    for (const id of ['design', 'draw', 'frame', 'perspective']) pressed(el(id), id === name);
    el('explorer').hidden = name !== 'design';
    el('painter').hidden = name !== 'draw';
    el('framing').hidden = el('grid').hidden = name !== 'frame';
    review();
    measure();
    if (name === 'design' && !el('branch').children.length) explore();
  }
  for (const id of ['design', 'draw', 'frame', 'perspective']) el(id).onclick = () => choose(id);
  el('cameras').onclick = () => {
    mode.value = 'camera';
    el('branch').replaceChildren();
    choose('design');
  };
  el('resetFrame').onclick = () => {
    remember();
    delete recipe.frame;
    show(recipe);
  };
  const color = el<HTMLInputElement>('color'),
    size = el<HTMLInputElement>('size');
  let medium: Mark['medium'] = 'Ink';
  const smoothing = el<HTMLInputElement>('smoothing'),
    dynamics = el<HTMLInputElement>('dynamics');
  const settings = () => ({ smoothing: +smoothing.value, dynamics: +dynamics.value });
  const brush = () => ({ ...settings(), medium, size: +size.value, color: color.value });
  // The same synthetic mouse gesture in both panels. Clock spacing is
  // deliberately uneven so the preview exercises the velocity response.
  const gesture: Sample[] = Array.from({ length: 170 }, (_, i) => [
    33 + i * 3.16,
    54 + 28 * Math.sin(i * 0.098) + 4 * Math.sin(i * 1.32) + 2 * Math.sin(i * 2.4),
    0.5,
  ]);
  let elapsed = 0;
  const times = gesture.map((_, i) => (i === 0 ? 0 : (elapsed += 7.4 + 6.9 * Math.sin(i * 0.098 + 0.4))));
  function swatch() {
    el('smoothValue').textContent = smoothing.value;
    el('dynamicValue').textContent = dynamics.value;
    for (const id of ['raw', 'guided']) {
      const g = el<HTMLCanvasElement>(id).getContext('2d')!;
      g.clearRect(0, 0, 600, 108);
      stroke(
        g,
        {
          medium,
          color: color.value,
          size: +size.value,
          seed: 1,
          path: gesture,
          times,
          ...(id === 'guided' ? settings() : {}),
        },
        stream('sample'),
      );
    }
  }
  for (const input of [smoothing, dynamics, color, size]) input.oninput = swatch;
  swatch();
  el('retouch').onclick = () => {
    const mark = recipe.marks?.at(-1);
    if (!mark) return;
    remember();
    Object.assign(mark, brush());
    show(recipe);
  };
  for (const m of media) {
    const b = document.createElement('button'),
      c = document.createElement('canvas');
    c.width = 220;
    c.height = 56;
    const path: Sample[] = Array.from({ length: 61 }, (_, i) => [
      20 + i * 3,
      28 + 11 * Math.sin(i * 0.1),
      Math.sin((i * Math.PI) / 60),
    ]);
    stroke(c.getContext('2d')!, { medium: m, path, color: '#492e26', size: 24, seed: 1 }, stream(m));
    const label = document.createElement('span');
    label.textContent = m;
    b.append(c, label);
    b.setAttribute('aria-label', m);
    pressed(b, m === medium);
    b.onclick = () => {
      medium = m;
      swatch();
      for (const btn of el('samples').children) pressed(btn, btn === b);
    };
    el('samples').append(b);
  }
  el('clear').onclick = () => {
    remember();
    delete recipe.marks;
    show(recipe);
  };
  let active: Mark | undefined;
  let started = 0;
  const before = document.createElement('canvas');
  function sample(e: PointerEvent): Sample {
    const rect = hero.getBoundingClientRect();
    const pointer: Sample = [
      Math.round(((e.clientX - rect.left) * book.width) / rect.width),
      Math.round(((e.clientY - rect.top) * book.height) / rect.height),
      e.pointerType === 'pen' ? e.pressure : e.pressure || 0.72,
    ];
    if (active && ruler.value) {
      const start = active.path[0];
      const [x, y] = snap(view(), ruler.value as Axis, [start[0], start[1]], [pointer[0], pointer[1]]);
      return [x, y, pointer[2]];
    }
    return pointer;
  }
  function liveMark() {
    if (!active) return;
    const g = hero.getContext('2d')!;
    g.drawImage(before, 0, 0);
    drawMarks(g, book, { ...recipe, marks: [active] });
  }
  // Drag the already painted layer over an isolated background at interactive speed.
  let moving:
    | {
        x: number;
        y: number;
        dx: number;
        dy: number;
        back: HTMLCanvasElement;
        front: HTMLCanvasElement;
        top: HTMLCanvasElement;
      }
    | undefined;
  function split() {
    const deck = check(book, recipe).layers;
    const i = deck.findIndex((l) => l.id === layers.value);
    function part(from: number, to: number) {
      const c = document.createElement('canvas');
      c.width = hero.width;
      c.height = hero.height;
      const g = c.getContext('2d')!;
      if (from === 0 && to === i) {
        g.fillStyle = '#fffaf0';
        g.fillRect(0, 0, c.width, c.height);
      }
      compose(g, book, recipe, deck.slice(from, to));
      return c;
    }
    return { back: part(0, i), front: part(i, i + 1), top: part(i + 1, deck.length) };
  }
  hero.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || active || moving) return;
    if (marking) {
      const rect = hero.getBoundingClientRect();
      remember();
      recipe.note = {
        x: Math.round(((e.clientX - rect.left) * book.width) / rect.width),
        y: Math.round(((e.clientY - rect.top) * book.height) / rect.height),
        layer: layers.value,
        text: '',
      };
      marking = false;
      review();
      saveState();
      note.focus();
      return;
    }
    if (tool === 'draw') {
      const used = recipe.marks?.reduce((n, m) => n + m.path.length, 0) ?? 0;
      if (used > 58000 || (recipe.marks?.length ?? 0) >= 1000) {
        status('Stroke limit reached. Save or clear paint.');
        return;
      }
      remember();
      hero.setPointerCapture(e.pointerId);
      before.width = hero.width;
      before.height = hero.height;
      before.getContext('2d')!.drawImage(hero, 0, 0);
      started = e.timeStamp;
      active = {
        ...brush(),
        times: e.pointerType === 'pen' ? undefined : [0],
        seed: recipe.marks?.length ?? 0,
        path: [sample(e)],
      };
      liveMark();
      return;
    }
    if (tool === 'perspective' || edit().hide) return;
    hero.setPointerCapture(e.pointerId);
    moving = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, ...split() };
  };
  hero.onpointerleave = () => (el('distance').textContent = '');
  hero.onpointermove = (e) => {
    if (tool === 'perspective' && !moving && !active) {
      const [x, y] = sample(e),
        plan = view().ground(x, y);
      el('distance').textContent = plan
        ? 'Floor at pointer · X ' + plan[0].toFixed(2) + ' m   Z ' + plan[1].toFixed(2) + ' m'
        : '';
      return;
    }
    if (active && hero.hasPointerCapture(e.pointerId)) {
      const events = e.getCoalescedEvents?.() ?? [];
      const count = active.path.length;
      for (const event of events.length ? events : [e]) {
        if (active.path.length >= 2000) break;
        const p = sample(event),
          last = active.path.at(-1)!;
        if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 1) continue;
        active.path.push(p);
        if (active.times)
          active.times.push(Math.max(active.times.at(-1)!, Math.round(event.timeStamp - started)));
      }
      if (active.path.length !== count) liveMark();
      return;
    }
    if (!moving || !hero.hasPointerCapture(e.pointerId)) return;
    const f = hero.width / hero.getBoundingClientRect().width;
    moving.dx = (e.clientX - moving.x) * f;
    moving.dy = (e.clientY - moving.y) * f;
    const g = hero.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(moving.back, 0, 0);
    g.drawImage(moving.front, moving.dx, moving.dy);
    g.drawImage(moving.top, 0, 0);
    drawMarks(g, book, recipe);
  };
  hero.onlostpointercapture = () => {
    if (active) {
      (recipe.marks ??= []).push(active);
      active = undefined;
      saveState();
      controls();
      return;
    }
    if (!moving) return;
    if (moving.dx || moving.dy) {
      remember();
      const c = edit();
      const z = recipe.frame?.zoom ?? 1;
      recipe.changes[layers.value] = {
        ...c,
        x: c.x + (moving.dx * book.width) / width / z,
        y: c.y + (moving.dy * book.height) / hero.height / z,
      };
    }
    moving = undefined;
    draw(false);
    saveState();
  };
  for (const input of [scale, angle, zoom, panx, pany]) {
    let editing = false;
    input.oninput = () => {
      if (!editing) {
        remember();
        editing = true;
      }
      if (input === scale || input === angle) {
        recipe.changes[layers.value] = { ...edit(), scale: +scale.value / 100, angle: +angle.value };
      } else {
        const z = +zoom.value / 100;
        recipe.frame = { zoom: z, x: (+panx.value / 1000) * (z - 1), y: (+pany.value / 1000) * (z - 1) };
      }
      const g = hero.getContext('2d')!;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#fffaf0';
      g.fillRect(0, 0, hero.width, hero.height);
      compose(g, book, recipe, check(book, recipe).layers);
      drawMarks(g, book, recipe);
    };
    input.onchange = () => {
      editing = false;
      controls();
      draw(false);
      saveState();
    };
  }
  function download(href: string, ext: string) {
    const a = document.createElement('a');
    a.href = href;
    a.download = recipe.shot + '.' + ext;
    a.click();
  }
  el('png').onclick = () => download(hero.toDataURL(), 'png');
  function json(value: unknown, ext: string) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }));
    download(url, ext);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  el('saveBook').onclick = () => json(snapshot(), 'book.json');
  el('handoff').onclick = () => {
    try {
      json(handoff(book, recipe, layers.value, hero), layout() ? 'handoff.json' : 'layout.json');
      status(
        layout()
          ? 'Camera movement checked. Saved the 3D brief.'
          : 'Saved a 2D layout without measured depth.',
      );
    } catch (error) {
      status(error instanceof Error ? error.message : String(error));
    }
  };
  el('save').onclick = () => {
    json(recipe, 'json');
    status('Saved the current shot recipe. Load it here or use --recipe in the CLI.');
  };
  const file = el<HTMLInputElement>('file');
  el('open').onclick = () => file.click();
  file.onchange = async () => {
    try {
      if (!file.files?.length) return;
      const data = JSON.parse(await file.files[0].text());
      if (data.format === 'sketchbook/book/1') {
        validateBook(book, data);
        remember();
        restore(data);
        return;
      }
      const r = data.format === 'sketchbook/1' ? data.recipe : data;
      check(book, r);
      remember();
      show(r);
    } catch {
      status('This file does not match the current sketchbook.');
    }
    file.value = '';
  };
  const openPad = setupPad((next) => {
    smoothing.value = String(next.smoothing);
    dynamics.value = String(next.dynamics);
    color.value = next.color;
    size.value = String(next.size);
    medium = next.medium;
    for (const btn of el('samples').children) pressed(btn, btn.getAttribute('aria-label') === medium);
    swatch();
    choose('draw');
  });
  const testBrush = () => openPad(brush());
  el('testBrush').onclick = testBrush;
  show(initial);
  choose(options.paint || options.pad ? 'draw' : layout() ? 'perspective' : 'design');
  if (options.pad) testBrush();
}
