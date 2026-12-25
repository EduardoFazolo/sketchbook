// Coordinates are in drawing space. Angles in recipes are clockwise degrees.
// Bind against the rest drawing once. Always evaluate from that rest pose.
export type Point = readonly [number, number];
export type Pose = Readonly<Record<string, number>>;
export type Leg = {
  id: string;
  label: string;
  root: Point;
  joint: Point;
  tip: Point;
  blend: number;
  minReach: number;
  maxSwing: number;
};
export type Strand = {
  id: string;
  label: string;
  points: readonly Point[];
  limit: number;
  forms?: readonly number[];
};
export type Clip = {
  contact?: { t: number; part: string; hold: number; offset?: Point };
  name: string;
  seconds: number;
  keys: readonly { t: number; pose: Pose }[];
};
export type Rig = {
  body: { pivot: Point; travel: Point; tilt: number; archSpan: number };
  head?: { pivot: Point; handle: Point; tilt: number };
  face?: {
    eye: Point;
    eyeAngle: number;
    earBase: Point;
    earTip: Point;
    farEarBase: Point;
    farEarTip: Point;
    mouth: Point;
  };
  legs: readonly Leg[];
  tails: readonly Strand[];
  poses: readonly { name: string; pose: Pose }[];
  clips: readonly Clip[];
};
export const rad = Math.PI / 180;
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const smooth = (n: number) => {
  const v = clamp(n, 0, 1);
  return v * v * (3 - 2 * v);
};
export const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const angle = (a: Point, b: Point) => Math.atan2(b[1] - a[1], b[0] - a[0]);
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const step = (p: Point, a: number, d: number): Point => [p[0] + d * Math.cos(a), p[1] + d * Math.sin(a)];
type Transform = (p: Point) => Point;
function rotation(src: Point, dest: Point, a: number): Transform {
  const c = Math.cos(a),
    s = Math.sin(a);
  return ([x, y]) => [
    dest[0] + c * (x - src[0]) - s * (y - src[1]),
    dest[1] + s * (x - src[0]) + c * (y - src[1]),
  ];
}
function blend(a: Point, b: Point, w: number): Point {
  return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w];
}

export function channels(rig: Rig) {
  const ranges: Record<string, [number, number]> = {};
  function add(id: string, max: number, min = -max) {
    if (id in ranges || !Number.isFinite(max) || max <= min)
      throw Error('Invalid or duplicate control ' + id);
    ranges[id] = [min, max];
  }
  add('x', rig.body.travel[0]);
  add('y', rig.body.travel[1]);
  add('tilt', rig.body.tilt);
  add('arch', rig.body.archSpan * 0.2);
  if (rig.head) add('head', rig.head.tilt);
  if (rig.face) {
    add('blink', 1, 0);
    add('smile', 1);
    add('ears', 20);
  }
  for (const tail of rig.tails) add(tail.id, tail.limit);
  for (const leg of rig.legs) {
    const d = distance(leg.root, leg.joint) + distance(leg.joint, leg.tip);
    add(leg.id + 'X', 2 * d + rig.body.travel[0]);
    add(leg.id + 'Y', 2 * d + rig.body.travel[1]);
  }
  return ranges;
}

export function checkPose(rig: Rig | undefined, pose: Pose) {
  if (!rig || !pose || typeof pose !== 'object' || Array.isArray(pose))
    throw Error('Expected a rig and a pose');
  const bounds = channels(rig);
  for (const [id, value] of Object.entries(pose)) {
    if (
      !Object.hasOwn(bounds, id) ||
      !Number.isFinite(value) ||
      value < bounds[id][0] ||
      value > bounds[id][1]
    )
      throw Error('Invalid pose control ' + id);
  }
  return pose;
}

export function validateRig(rig: Rig) {
  const ids = channels(rig);
  const point = (v: Point) => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite);
  if (!point(rig.body.pivot) || !point(rig.body.travel) || rig.body.archSpan <= 0)
    throw Error('Invalid torso');
  if (rig.head && (!point(rig.head.pivot) || !point(rig.head.handle))) throw Error('Invalid head');
  if (
    rig.face &&
    (!rig.head ||
      !Number.isFinite(rig.face.eyeAngle) ||
      ![
        rig.face.eye,
        rig.face.earBase,
        rig.face.earTip,
        rig.face.farEarBase,
        rig.face.farEarTip,
        rig.face.mouth,
      ].every(point))
  )
    throw Error('Invalid face');
  const parts = new Set(['body', 'ruff', 'head', 'eye', 'mouth', 'brow']);
  for (const part of [...rig.legs, ...rig.tails]) {
    if (!/^[a-z][a-z0-9]*$/i.test(part.id) || parts.has(part.id)) throw Error('Invalid rig part ' + part.id);
    parts.add(part.id);
  }
  for (const l of rig.legs) {
    if (
      ![l.root, l.joint, l.tip].every(point) ||
      !(l.blend > 0 && l.maxSwing > 0 && l.minReach >= 0 && l.minReach <= distance(l.root, l.tip)) ||
      distance(l.root, l.joint) < 1 ||
      distance(l.joint, l.tip) < 1
    )
      throw Error('Invalid limb ' + l.id);
  }
  for (const s of rig.tails) {
    if (s.points.length < 2 || s.points.some((p, i) => !point(p) || (i && distance(p, s.points[i - 1]) < 1)))
      throw Error('Invalid strand ' + s.id);
  }
  for (const preset of rig.poses) checkPose(rig, preset.pose);
  for (const { keys, seconds, name, contact } of rig.clips) {
    if (
      contact &&
      (!(contact.t > 0 && contact.t < 1 && contact.hold >= 0 && contact.hold < seconds) ||
        !rig.legs.some((l) => l.id === contact.part) ||
        !keys.some((k) => k.t === contact.t) ||
        (contact.offset && !point(contact.offset)))
    )
      throw Error('Invalid contact in ' + name);
    if (!Number.isFinite(seconds) || seconds <= 0 || keys[0]?.t !== 0 || keys.at(-1)?.t !== 1)
      throw Error('Invalid clip ' + name);
    keys.forEach(({ t, pose }, i) => {
      if (!Number.isFinite(t) || (i && t <= keys[i - 1].t)) throw Error('Unordered keys ' + name);
      checkPose(rig, pose);
    });
    for (const k of Object.keys(ids))
      if ((keys[0].pose[k] ?? 0) !== (keys.at(-1)!.pose[k] ?? 0)) throw Error('Open loop ' + name);
  }
  return parts;
}

export function bodyTransform(rig: Rig, p: Pose) {
  const {
    pivot: [x, y],
    archSpan,
  } = rig.body;
  const rigid = rotation([x, y], [x + (p.x ?? 0), y + (p.y ?? 0)], (p.tilt ?? 0) * rad);
  return ([u, v]: Point) => rigid([u, v - (p.arch ?? 0) * Math.max(0, 1 - ((u - x) / archSpan) ** 2) ** 2]);
}

// Solve in the original bend direction even when the target crosses a singularity.
export function twoBone(leg: Leg, root: Point, target: Point, tilt = 0) {
  const l = distance(leg.root, leg.joint),
    k = distance(leg.joint, leg.tip);
  const a0 = angle(leg.root, leg.joint),
    b0 = angle(leg.joint, leg.tip);
  const rest = angle(leg.root, leg.tip) + tilt;
  const reach = clamp(distance(root, target), Math.max(0.001, leg.minReach, Math.abs(l - k)), l + k);
  const heading = rest + clamp(wrap(angle(root, target) - rest), -leg.maxSwing * rad, leg.maxSwing * rad);
  const bend = Math.sign(wrap(b0 - a0)) || 1;
  const a = heading - bend * Math.acos(clamp((l * l + reach * reach - k * k) / (2 * l * reach), -1, 1));
  const tip = step(root, heading, reach),
    joint = step(root, a, l),
    b = angle(joint, tip);
  return {
    root,
    joint,
    tip,
    limited: distance(tip, target) > 0.001,
    upper: rotation(leg.root, root, a - a0),
    lower: rotation(leg.joint, joint, b - b0),
  };
}

function solveStrand(tail: Strand, body: Transform, tilt: number, curl: number) {
  const p = tail.points,
    points = [body(p[0])],
    frames: Transform[] = [];
  const lengths = p.slice(1).map((v, i) => distance(p[i], v)),
    total = lengths.reduce((a, b) => a + b, 0);
  let along = 0;
  for (const [i, len] of lengths.entries()) {
    const a = tilt + curl * (0.32 + (0.68 * (along + len * 0.5)) / total);
    frames.push(rotation(p[i], points[i], a));
    points.push(frames[i](p[i + 1]));
    along += len;
  }
  return { points, frames };
}

export function solve(rig: Rig, p: Pose) {
  const body = bodyTransform(rig, p),
    tilt = (p.tilt ?? 0) * rad;
  const legs: Record<string, ReturnType<typeof twoBone>> = {},
    tails: Record<string, ReturnType<typeof solveStrand>> = {};
  for (const leg of rig.legs) {
    const target: Point = [leg.tip[0] + (p[leg.id + 'X'] ?? 0), leg.tip[1] + (p[leg.id + 'Y'] ?? 0)];
    legs[leg.id] = twoBone(leg, body(leg.root), target, tilt);
  }
  for (const tail of rig.tails) tails[tail.id] = solveStrand(tail, body, tilt, (p[tail.id] ?? 0) * rad);
  const head = rig.head ? rotation(rig.head.pivot, body(rig.head.pivot), tilt + (p.head ?? 0) * rad) : body;
  const face = rig.face;
  const ear = face ? rotation(face.earBase, face.earBase, (p.ears ?? 0) * rad) : undefined;
  const far = face ? rotation(face.farEarBase, face.farEarBase, (p.ears ?? 0) * rad) : undefined;
  return { body, head, legs, tails, ear, far, p };
}
type Frame = ReturnType<typeof solve>;

// Precompute bindings once, in rest space. A nearby leg or a crossing tail
// cannot influence these samples because each path declares its owner.
export function bind(rig: Rig, part: string, points: readonly Point[]) {
  const leg = rig.legs.find((l) => l.id === part),
    tail = rig.tails.find((s) => s.id === part);
  if (leg) {
    const a = angle(leg.root, leg.joint) + wrap(angle(leg.joint, leg.tip) - angle(leg.root, leg.joint)) * 0.5;
    const weights = points.map(([x, y]) =>
      smooth(0.5 + ((x - leg.joint[0]) * Math.cos(a) + (y - leg.joint[1]) * Math.sin(a)) / leg.blend),
    );
    return (f: Frame, i: number) => {
      const { upper, lower } = f.legs[part],
        w = weights[i],
        v = points[i];
      return w === 0 ? upper(v) : w === 1 ? lower(v) : blend(upper(v), lower(v), w);
    };
  }
  if (tail) {
    const chain = tail.points;
    const weights = points.map((v) => {
      let best = Infinity,
        s = 0;
      for (let j = 0; j < chain.length - 1; j++) {
        const a = chain[j],
          b = chain[j + 1],
          d = distance(a, b);
        const t = clamp(((v[0] - a[0]) * (b[0] - a[0]) + (v[1] - a[1]) * (b[1] - a[1])) / (d * d), 0, 1);
        const gap = distance(v, blend(a, b, t));
        if (gap < best) {
          best = gap;
          s = j + t;
        }
      }
      return clamp(s - 0.5, 0, chain.length - 2);
    });
    return (f: Frame, i: number) => {
      const a = f.tails[part].frames,
        s = weights[i],
        j = Math.floor(s),
        v = points[i];
      return s === j ? a[j](v) : blend(a[j](v), a[j + 1](v), s - j);
    };
  }
  if (part === 'body') return (f: Frame, i: number) => f.body(points[i]);
  if (part === 'ruff') return (f: Frame, i: number) => blend(f.body(points[i]), f.head(points[i]), 0.42);
  const face = rig.face;
  if (!face) return (f: Frame, i: number) => f.head(points[i]);
  const [cx, cy] = face.eye,
    c = Math.cos(face.eyeAngle * rad),
    s = Math.sin(face.eyeAngle * rad);
  const ears =
    part === 'head'
      ? points.map(([x, y]) => {
          const front = x > (face.earBase[0] + face.farEarBase[0]) / 2;
          const base = front ? face.earBase : face.farEarBase,
            tip = front ? face.earTip : face.farEarTip;
          return (front ? 1 : -1) * smooth((base[1] - y) / (base[1] - tip[1]));
        })
      : [];
  return (f: Frame, i: number) => {
    const [x, y] = points[i];
    const blink = f.p.blink ?? 0,
      smile = f.p.smile ?? 0;
    if (part === 'eye') {
      const u = (x - cx) * c + (y - cy) * s,
        v = (y - cy) * c - (x - cx) * s;
      const height = v * (1 - 0.98 * blink) + blink * (4 - u * u * 0.006);
      return f.head([cx + u * c - height * s, cy + u * s + height * c]);
    }
    if (part === 'mouth') return f.head([x, y - 17 * smile * smooth((x - face.mouth[0]) / 68)]);
    if (part === 'brow') return f.head([x, y + blink * 9 + smile * (x - cx) * 0.29]);
    const w = ears[i];
    return f.head(w ? blend(points[i], (w > 0 ? f.ear! : f.far!)(points[i]), Math.abs(w)) : points[i]);
  };
}

// Periodic, monotone Hermite interpolation. Missing values at a key are rest.
export function sampleClip(clip: Clip, phase: number): Pose {
  const t = phase - Math.floor(phase),
    keys = clip.keys;
  const i = keys.findIndex((k) => k.t > t) - 1;
  const a = keys[i],
    b = keys[i + 1],
    dt = b.t - a.t,
    u = (t - a.t) / dt;
  const prev = keys[i === 0 ? keys.length - 2 : i - 1],
    next = keys[i === keys.length - 2 ? 1 : i + 2];
  const out: Record<string, number> = {};
  function tangent(x: number, y: number) {
    return x * y > 0 ? (2 * x * y) / (x + y) : 0;
  }
  for (const k of new Set([...Object.keys(a.pose), ...Object.keys(b.pose)])) {
    const x = a.pose[k] ?? 0,
      y = b.pose[k] ?? 0,
      d = (y - x) / dt;
    const before = (x - (prev.pose[k] ?? 0)) / (a.t - prev.t + (i === 0 ? 1 : 0));
    const after = ((next.pose[k] ?? 0) - y) / (next.t - b.t + (i === keys.length - 2 ? 1 : 0));
    out[k] =
      x + (y - x) * smooth(u) + dt * u * (1 - u) * ((1 - u) * tangent(before, d) - u * tangent(d, after));
  }
  return out;
}

// Move the torso as a unit or stop at the boundary of the planted workspace.
export function moveBody(rig: Rig, start: Pose, changes: Pose, pinned: boolean): Pose {
  const next = { ...start, ...changes };
  const from = solve(rig, start);
  if (!pinned) {
    const to = bodyTransform(rig, next),
      a = ((next.tilt ?? 0) - (start.tilt ?? 0)) * rad;
    for (const leg of rig.legs) {
      const { root, tip } = from.legs[leg.id];
      const dest = rotation(root, to(leg.root), a)(tip);
      next[leg.id + 'X'] = dest[0] - leg.tip[0];
      next[leg.id + 'Y'] = dest[1] - leg.tip[1];
    }
    return next;
  }
  for (const l of rig.legs) {
    const { tip } = from.legs[l.id];
    next[l.id + 'X'] = tip[0] - l.tip[0];
    next[l.id + 'Y'] = tip[1] - l.tip[1];
  }
  const feasible = (pose: Pose) => Object.values(solve(rig, pose).legs).every((l) => !l.limited);
  if (feasible(next)) return next;
  let low = 0,
    high = 1,
    best = start;
  for (let i = 0; i < 16; i++) {
    const t = (low + high) / 2,
      candidate = { ...next };
    for (const k of Object.keys(changes)) candidate[k] = (start[k] ?? 0) * (1 - t) + t * changes[k];
    if (feasible(candidate)) {
      best = candidate;
      low = t;
    } else high = t;
  }
  return best;
}
