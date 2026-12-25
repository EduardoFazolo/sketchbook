import { beats, motionPose, type Cue } from './motion.ts';
import { flow, type BrushStudy, type Look } from './accidents.ts';
import {
  angle,
  clamp,
  distance,
  moveBody,
  rad,
  solve,
  wrap,
  type Pose,
  type Point,
  type Rig,
} from './rig.ts';

export function poseEditor(
  study: BrushStudy,
  rig: Rig,
  read: () => { look: Look; pose: Pose; cue?: Cue },
  commit: (pose: Pose, cue?: Cue) => void,
  thumbnail: (c: HTMLCanvasElement, p: Pose) => void,
  clearance: (p: Pose) => number,
) {
  const el = <T extends HTMLElement = HTMLButtonElement>(id: string) => document.getElementById(id) as T;
  const svg = document.getElementById('handles') as unknown as SVGSVGElement;
  svg.setAttribute('viewBox', `0 0 ${study.width} ${study.height}`);
  const pinned = el<HTMLInputElement>('pinFeet'),
    bones = el<HTMLInputElement>('bones');
  const scrub = el<HTMLInputElement>('scrub'),
    clip = el<HTMLSelectElement>('clip');
  const history: { pose: Pose; cue?: Cue }[] = [];
  let area = 'Body',
    leg = rig.legs[0],
    playing = false,
    raf = 0,
    editing = false;
  let dragging: { id: string; pointer: number; start: Point; pose: Pose } | undefined;
  const visibleTails = () => rig.tails.filter((t) => !t.forms || t.forms.includes(read().look.form));
  const paused = () => {
    if (playing) sync();
    playing = false;
    cancelAnimationFrame(raf);
    el('playClip').textContent = '▶ Play';
    svg.style.visibility = '';
  };
  function begin() {
    paused();
    history.push({ pose: read().pose, cue: read().cue });
    if (history.length > 60) history.shift();
    el('undoPose').disabled = false;
  }
  function change(p: Pose) {
    if (editing || dragging) {
      const prev = read().pose;
      if (clearance(p) < Math.min(9, clearance(prev)) - 0.00001) {
        // A strongly distorted design may already extend off the sheet.
        // Let the artist move back in from that state.
        const limit = Math.min(9, clearance(prev));
        let a = 0,
          b = 1,
          best = prev;
        for (let j = 0; j < 8; j++) {
          const t = (a + b) * 0.5,
            trial: Record<string, number> = {};
          for (const k of new Set([...Object.keys(p), ...Object.keys(prev)]))
            trial[k] = (prev[k] ?? 0) * (1 - t) + (p[k] ?? 0) * t;
          if (clearance(trial) >= limit) {
            best = trial;
            a = t;
          } else b = t;
        }
        p = best;
        el('poseStatus').textContent = 'Edge of frame';
      } else if (el('poseStatus').textContent === 'Edge of frame') el('poseStatus').textContent = '';
    }
    commit(p);
    sync();
  }
  function one(p: Pose) {
    begin();
    editing = false;
    el('poseStatus').textContent = '';
    change(p);
  }
  el('undoPose').onclick = () => {
    paused();
    const previous = history.pop();
    if (previous) {
      commit(previous.pose, previous.cue);
      loadClock();
      sync();
    }
    el('undoPose').disabled = !history.length;
  };
  el('rest').onclick = () => one({});
  function adjust(start: Pose, next: Pose) {
    const p = moveBody(rig, start, next, pinned.checked);
    const blocked = Object.keys(next).some((k) => Math.abs((p[k] ?? 0) - next[k]) > 0.05);
    el('poseStatus').textContent = blocked ? 'Paw reach limit' : pinned.checked ? 'Paws planted' : '';
    return p;
  }
  function pawTarget(start: Pose, id: string, pos: Point) {
    const l = rig.legs.find((x) => x.id === id)!;
    const x = id + 'X',
      y = id + 'Y';
    const p = { ...start, [x]: pos[0] - l.tip[0], [y]: pos[1] - l.tip[1] };
    const result = solve(rig, p).legs[id];
    el('poseStatus').textContent = result.limited ? 'Paw reach limit' : l.label;
    return { ...p, [x]: result.tip[0] - l.tip[0], [y]: result.tip[1] - l.tip[1] };
  }
  const sliders = el('rigSliders');
  function slider(key: string, title: string, max: number, unit = '°', min = -max) {
    const label = document.createElement('label'),
      row = document.createElement('span'),
      out = document.createElement('output');
    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = 'any';
    input.dataset.key = key;
    input.dataset.unit = unit;
    input.id = 'rig-' + key;
    row.className = 'label';
    row.append(title, out);
    label.append(row, input);
    sliders.append(label);
    input.oninput = () => {
      if (!editing) {
        begin();
        editing = true;
      }
      const start = read().pose,
        v = +input.value;
      if (area === 'Body') change(adjust(start, { [key]: v }));
      else if (area === 'Paws') {
        const p = { ...start, [key]: v };
        change(
          pawTarget(start, leg.id, [
            leg.tip[0] + (p[leg.id + 'X'] ?? 0),
            leg.tip[1] + (p[leg.id + 'Y'] ?? 0),
          ]),
        );
      } else change({ ...start, [key]: v });
    };
    input.onchange = input.onblur = () => {
      editing = false;
    };
  }
  function panel(name: string) {
    area = name;
    sliders.replaceChildren();
    editing = false;
    for (const b of el('regions').children) b.setAttribute('aria-pressed', String(b.textContent === name));
    if (area === 'Body') {
      slider('x', 'Horizontal', rig.body.travel[0], 'px');
      slider('y', 'Vertical', rig.body.travel[1], 'px');
      slider('tilt', 'Tilt', rig.body.tilt);
      slider('arch', 'Spine arch', rig.body.archSpan * 0.2, 'px');
    } else if (area === 'Face' && rig.head) {
      slider('head', 'Nod', rig.head.tilt);
      if (rig.face) {
        slider('ears', 'Ears', 20);
        slider('blink', 'Blink', 1, '%', 0);
        slider('smile', 'Smile', 1, '%');
      }
    } else if (area === 'Tails') {
      for (const s of visibleTails()) slider(s.id, s.label, s.limit);
    } else if (area === 'Paws') {
      const picker = document.createElement('select');
      picker.setAttribute('aria-label', 'Paw');
      for (const l of rig.legs) picker.add(new Option(l.label, l.id));
      picker.value = leg.id;
      picker.onchange = () => {
        leg = rig.legs[picker.selectedIndex];
        panel('Paws');
      };
      sliders.append(picker);
      slider(leg.id + 'X', 'Reach', study.width - leg.tip[0], 'px', -leg.tip[0]);
      slider(leg.id + 'Y', 'Height', study.height - leg.tip[1], 'px', -leg.tip[1]);
    }
    sync();
  }
  for (const name of [
    'Body',
    ...(rig.head ? ['Face'] : []),
    ...(rig.legs.length ? ['Paws'] : []),
    ...(rig.tails.length ? ['Tails'] : []),
  ]) {
    const b = document.createElement('button');
    b.textContent = name;
    b.onclick = () => panel(name);
    el('regions').append(b);
  }
  pinned.parentElement!.hidden = !rig.legs.length;
  pinned.onchange = () => {
    el('poseStatus').textContent = pinned.checked ? 'Body stops at paw limits' : '';
  };
  bones.onchange = sync;
  const dots = el<HTMLInputElement>('dots');
  dots.onchange = sync;
  function sync() {
    const { pose, look } = read();
    const f = solve(rig, pose),
      warp = flow(study, look);
    for (const input of sliders.querySelectorAll('input')) {
      const v = pose[input.dataset.key!] ?? 0,
        u = input.dataset.unit ?? '';
      input.value = String(v);
      input.parentElement!.querySelector('output')!.textContent = Math.round(v * (u === '%' ? 100 : 1)) + u;
    }
    const coords = (p: Point) =>
      warp(...p)
        .map((x) => x.toFixed(2))
        .join(',');
    const skeleton: string[] = [],
      handles: string[] = [],
      labels: string[] = [];
    function chain(points: readonly Point[]) {
      const pointsAttr = points.map(coords).join(' ');
      skeleton.push(
        `<polyline fill="none" stroke="#12262b" stroke-width="7" points="${pointsAttr}"/><polyline fill="none" stroke="#b1fff0" stroke-width="3" points="${pointsAttr}"/>`,
      );
      for (const pt of points.slice(0, -1))
        skeleton.push(
          `<circle transform="translate(${coords(pt)})" r="6" fill="#162c31" stroke="#b1fff0" stroke-width="3"/>`,
        );
    }
    function dot(id: string, p: Point, label: string) {
      labels.push(label);
      const on = dragging?.id === id,
        r = id === 'body' ? 18 : 13;
      handles.push(
        `<g data-id="${id}" transform="translate(${coords(p)})"><circle r="30" fill="transparent"/><circle r="${r + 2}" fill="#08272ccc"/><circle r="${r}" fill="${on ? '#ffe9a7' : '#103d41'}" stroke="#fffdf1" stroke-width="3.5"/><path stroke="${on ? '#172525' : '#95ffe9'}" stroke-width="3" stroke-linecap="round" d="M-6 0H6M0 -6V6"/></g>`,
      );
    }
    const center = f.body(rig.body.pivot);
    for (const l of rig.legs) {
      const { root, joint, tip } = f.legs[l.id];
      chain([center, root, joint, tip]);
      dot(l.id, tip, l.label);
    }
    for (const tail of visibleTails()) {
      const { points } = f.tails[tail.id];
      chain([center, ...points]);
      dot(tail.id, points.at(-1)!, tail.label);
    }
    if (rig.head) {
      const nose = f.head(rig.head.handle);
      chain([center, f.head(rig.head.pivot), nose]);
      dot('head', nose, 'Head');
      if (rig.face) {
        const ear = f.head(f.ear!(rig.face.earTip));
        chain([f.head(rig.face.earBase), ear]);
        dot('ears', ear, 'Ears');
      }
    }
    dot('body', center, 'Body');
    svg.innerHTML = (bones.checked ? skeleton.join('') : '') + (dots.checked ? handles.join('') : '');
    for (const [i, node] of Array.from(svg.querySelectorAll('g[data-id]')).entries()) {
      const title = document.createElementNS('http://www.w3.org/2000/svg', 'title');
      title.textContent = labels[i];
      node.prepend(title);
    }
    for (const [i, b] of Array.from(el('presets').children).entries()) {
      const target = rig.poses[i].pose;
      b.setAttribute(
        'aria-pressed',
        String(Object.keys({ ...target, ...pose }).every((k) => (target[k] ?? 0) === (pose[k] ?? 0))),
      );
    }
  }
  // Pull a screen target back through the same field used for design variants.
  function point(e: PointerEvent): Point {
    const box = svg.getBoundingClientRect();
    const x = ((e.clientX - box.left) * study.width) / box.width,
      y = ((e.clientY - box.top) * study.height) / box.height;
    const flowAt = flow(study, read().look);
    let u = x,
      v = y;
    for (let i = 0; i < 12; i++) {
      const [a, b] = flowAt(u, v);
      u += x - a;
      v += y - b;
    }
    return [u, v];
  }
  svg.onpointerdown = (e) => {
    const id = (e.target as Element).closest('[data-id]')?.getAttribute('data-id');
    if (!id || dragging || !e.isPrimary || e.button !== 0) return;
    begin();
    svg.setPointerCapture(e.pointerId);
    dragging = { id, pointer: e.pointerId, start: point(e), pose: read().pose };
    const l = rig.legs.find((l) => l.id === id);
    if (l) leg = l;
    panel(l ? 'Paws' : id === 'body' ? 'Body' : id === 'head' || id === 'ears' ? 'Face' : 'Tails');
    el('poseStatus').textContent = l?.label ?? rig.tails.find((t) => t.id === id)?.label ?? area;
  };
  svg.onpointermove = (e) => {
    if (!dragging || e.pointerId !== dragging.pointer) return;
    const { id, pose, start } = dragging,
      here = point(e),
      f = solve(rig, pose);
    const dx = here[0] - start[0],
      dy = here[1] - start[1];
    if (id === 'body') {
      const [x, y] = rig.body.travel;
      change(adjust(pose, { x: clamp((pose.x ?? 0) + dx, -x, x), y: clamp((pose.y ?? 0) + dy, -y, y) }));
    } else if (id === 'head' || id === 'ears') {
      const pivot = id === 'head' ? f.head(rig.head!.pivot) : f.head(rig.face!.earBase);
      const limit = id === 'head' ? rig.head!.tilt : 20;
      change({
        ...pose,
        [id]: clamp((pose[id] ?? 0) + wrap(angle(pivot, here) - angle(pivot, start)) / rad, -limit, limit),
      });
    } else if (f.legs[id]) {
      const [x, y] = f.legs[id].tip;
      change(
        pawTarget(pose, id, [clamp(x + dx, 24, study.width - 24), clamp(y + dy, 24, study.height - 24)]),
      );
    } else {
      const tail = rig.tails.find((t) => t.id === id)!;
      const [x, y] = f.tails[id].points.at(-1)!;
      const error = (a: number) =>
        distance(solve(rig, { ...pose, [id]: a }).tails[id].points.at(-1)!, [x + dx, y + dy]);
      let lo = -tail.limit,
        hi = tail.limit;
      for (let i = 0; i < 16; i++) {
        const step = (hi - lo) / 3;
        if (error(lo + step) < error(hi - step)) hi -= step;
        else lo += step;
      }
      change({ ...pose, [id]: (lo + hi) / 2 });
    }
  };
  svg.onlostpointercapture =
    svg.onpointercancel =
    svg.onpointerup =
      (e: PointerEvent) => {
        if (e.pointerId === dragging?.pointer) {
          const start = dragging.pose;
          dragging = undefined;
          if (e.type === 'pointercancel') change(start);
          else sync();
        }
      };
  const accents = el<HTMLInputElement>('accentOn');
  function loadClock() {
    const cue = read().cue;
    if (cue) {
      clip.value = cue.clip;
      accents.checked = cue.accents;
      scrub.value = String(cue.phase * 1000);
    }
    const c = rig.clips[clip.selectedIndex];
    el('accents').hidden = !c?.contact;
    if (c) el('motionTime').textContent = ((+scrub.value * c.seconds) / 1000).toFixed(2) + 's';
  }
  function sample(t: number) {
    const c = rig.clips[clip.selectedIndex];
    scrub.value = String(t * 1000);
    el('motionTime').textContent = (t * c.seconds).toFixed(2) + 's';
    el('poseStatus').textContent = '';
    el('accents').hidden = !c.contact;
    const pose = motionPose(rig, c, t, accents.checked);
    commit(pose, { clip: c.name, phase: t, accents: accents.checked });
    if (!playing) sync();
  }
  for (const c of rig.clips) clip.add(new Option(c.name, c.name));
  const featured = rig.clips.find((c) => c.contact);
  if (featured) clip.value = featured.name;
  for (const name of ['fast', 'contact', 'recover'] as const)
    el(name).onclick = () => {
      begin();
      sample(beats(rig, rig.clips[clip.selectedIndex], accents.checked)[name]);
    };
  accents.onchange = () => {
    const c = rig.clips[clip.selectedIndex],
      old = beats(rig, c, !accents.checked),
      next = beats(rig, c, accents.checked);
    const t = +scrub.value / 1000;
    const key = (['fast', 'contact', 'recover'] as const).find((k) => Math.abs(old[k] - t) < 0.001);
    if (!playing) {
      begin();
      sample(key ? next[key] : t);
    }
  };
  clip.onchange = () => {
    const resume = playing;
    begin();
    sample(0);
    if (resume) el('playClip').click();
  };
  scrub.oninput = () => {
    if (!editing) {
      begin();
      editing = true;
    }
    sample(+scrub.value / 1000);
  };
  scrub.onchange = scrub.onblur = () => {
    editing = false;
  };
  el('motionBar').hidden = !rig.clips.length;
  el('motionTime').textContent = '0.00s';
  el('playClip').onclick = () => {
    if (playing) {
      paused();
      sync();
      return;
    }
    begin();
    playing = true;
    svg.style.visibility = 'hidden';
    el('poseStatus').textContent = '';
    el('playClip').textContent = 'Ⅱ Pause';
    const duration = rig.clips[clip.selectedIndex].seconds * 1000,
      start = performance.now() - duration * (+scrub.value / 1000);
    const tick = () => {
      if (!playing) return;
      sample(((performance.now() - start) % duration) / duration);
      raf = requestAnimationFrame(tick);
    };
    tick();
  };
  function enter() {
    loadClock();
    el('presets').replaceChildren();
    for (const preset of rig.poses) {
      const b = document.createElement('button'),
        c = document.createElement('canvas');
      c.width = 246;
      c.height = Math.round((c.width * study.height) / study.width);
      thumbnail(c, preset.pose);
      b.append(c, preset.name);
      b.onclick = () => one(preset.pose);
      el('presets').append(b);
    }
    panel(area);
    el('poseStatus').textContent = '';
  }
  function clearHistory() {
    paused();
    history.length = 0;
    el('undoPose').disabled = true;
  }
  return { enter, paused, sync, clearHistory };
}
