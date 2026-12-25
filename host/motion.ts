// A marker gives the action its meaning. All offsets are evaluated from clip
// time so seeking, stepping backwards and frame drops produce the same drawing.
import { clamp, distance, sampleClip, solve, type Clip, type Point, type Pose, type Rig } from './rig.ts';

export type Cue = { clip: string; phase: number; accents: boolean };
export function clock(clip: Clip, phase: number, accents = true) {
  const event = clip.contact;
  const hold = accents && event ? event.hold : 0,
    travel = clip.seconds - hold;
  const dt = phase * clip.seconds - (event?.t ?? 0) * travel;
  const time = !hold
    ? phase
    : event && dt >= 0 && dt <= hold
      ? event.t
      : (phase * clip.seconds - clamp(dt, 0, hold)) / travel;
  return { time, dt, hold, travel };
}

export function motionPose(rig: Rig, clip: Clip, phase: number, accents = true): Pose {
  const { time, hold, dt } = clock(clip, phase, accents);
  const pose = sampleClip(clip, time);
  if (!accents || !clip.contact || dt <= hold) return pose;
  // A fast stop excites a small damped follow-through, strongest at the
  // flexible ends. Zero envelope at both ends of the loop.
  const since = dt - hold;
  const decay = Math.exp(-since * 8) * clamp((1 - phase) * 20, 0, 1);
  const impulse = Math.sin(since * Math.PI * 10) * decay;
  const p = { ...pose };
  if (rig.face) p.ears = clamp((pose.ears ?? 0) + impulse * 7, -20, 20);
  rig.tails.forEach((tail, i) => {
    const lag = i * 0.021;
    if (since <= lag) return;
    const angle = (p[tail.id] ?? 0) + Math.sin((since - lag) * Math.PI * 8) * decay * 4;
    p[tail.id] = clamp(angle, -tail.limit, tail.limit);
  });
  return p;
}

export function checkCue(rig: Rig | undefined, cue: Cue, pose?: Pose) {
  const clip = rig?.clips.find((c) => c.name === cue?.clip);
  if (
    !rig ||
    !clip ||
    !pose ||
    !Number.isFinite(cue.phase) ||
    cue.phase < 0 ||
    cue.phase > 1 ||
    typeof cue.accents !== 'boolean'
  )
    throw Error('Invalid motion sample');
  const expected = motionPose(rig, clip, cue.phase, cue.accents);
  for (const id of new Set([...Object.keys(expected), ...Object.keys(pose)])) {
    if (Math.abs((expected[id] ?? 0) - (pose[id] ?? 0)) > 1e-6)
      throw Error('Pose does not match the motion sample');
  }
}

function path(rig: Rig, clip: Clip, t: number, travel: number) {
  const id = clip.contact!.part;
  return Array.from({ length: 6 }, (_, i) => {
    const k = Math.max(0, t - i / (travel * 100));
    return solve(rig, sampleClip(clip, k)).legs[id].tip;
  });
}

export function accentsAt(rig: Rig, clip: Clip, phase: number) {
  const contact = clip.contact;
  if (!contact) return;
  const { time, dt, hold, travel } = clock(clip, phase);
  if (dt < -0.22 || dt > hold + 0.14) return;
  const limb = rig.legs.find((l) => l.id === contact.part)!;
  const length = distance(limb.root, limb.joint) + distance(limb.joint, limb.tip);
  const points = path(rig, clip, Math.min(time, contact.t), travel);
  const [now, previous] = points,
    past = points.at(-1)!;
  const speed = (distance(now, previous) * 100) / length;
  const forward =
    (now[0] - previous[0]) * (previous[0] - past[0]) + (now[1] - previous[1]) * (previous[1] - past[1]) > 0;
  const force = dt < 0 && forward ? clamp((speed - 1.9) / 4.2, 0, 1) : 0;
  const pulse = dt < 0 ? 0 : clamp(1 - (dt - hold) / 0.14, 0, 1);
  if (!force && !pulse) return;
  const offset = contact.offset ?? [0, 0];
  return {
    points,
    force,
    pulse,
    length,
    part: limb.id,
    origin: [now[0] + offset[0], now[1] + offset[1]] as Point,
  };
}

export type Accent = NonNullable<ReturnType<typeof accentsAt>>;

// Elongate only the trailing side of the distal shape along the actual arc.
// The front edge, joint and all other parts stay put.
export function smear(fx: Accent, p: Point): Point {
  if (!fx.force) return p;
  const [tip, prev] = fx.points,
    len = distance(tip, prev) || 1;
  const along = ((p[0] - tip[0]) * (prev[0] - tip[0]) + (p[1] - tip[1]) * (prev[1] - tip[1])) / len;
  const w =
    clamp(along / (fx.length * 0.12), 0, 1) *
    clamp(1 - distance(p, tip) / (fx.length * 0.44), 0, 1) *
    fx.force;
  const trail = fx.points[3];
  return [p[0] + (trail[0] - tip[0]) * w, p[1] + (trail[1] - tip[1]) * w];
}

export function motionInk(
  g: CanvasRenderingContext2D,
  fx: Accent,
  warp: (x: number, y: number) => Point,
  ink: string,
  highlight: string,
) {
  const [tip] = fx.points,
    last = fx.points.at(-1)!;
  const scale = fx.length;
  const a = Math.atan2(tip[1] - last[1], tip[0] - last[0]);
  const polar = (p: Point, d: number, t: number): Point =>
    warp(p[0] + d * Math.cos(t), p[1] + d * Math.sin(t));
  g.save();
  g.lineJoin = 'round';
  if (fx.force) {
    g.globalAlpha = fx.force;
    for (const i of [-1, 1, -1.4]) {
      const [p0, , p2, , , p5] = fx.points;
      const off = i * scale * 0.1;
      g.beginPath();
      g.moveTo(...polar(p5, off * 0.8, a + Math.PI / 2));
      g.quadraticCurveTo(
        ...polar(p2, off + scale * 0.01, a + Math.PI / 2),
        ...polar(p0, off, a + Math.PI / 2),
      );
      g.quadraticCurveTo(
        ...polar(p2, off - scale * 0.015, a + Math.PI / 2),
        ...polar(p5, off * 0.8, a + Math.PI / 2),
      );
      g.fillStyle = i > 0 ? highlight : ink;
      g.fill();
    }
  }
  if (fx.pulse) {
    const r = scale * (0.23 + 0.16 * (1 - fx.pulse));
    g.globalAlpha = fx.pulse;
    for (let i = 0; i < 9; i++) {
      const t = a + Math.PI / 2 + (i * Math.PI) / 8;
      const d = r * (i % 2 ? 0.94 : 1.34),
        inside = scale * (0.048 + 0.14 * (1 - fx.pulse));
      g.beginPath();
      g.moveTo(...polar(fx.origin, inside, t - 0.15));
      g.lineTo(...polar(fx.origin, d, t));
      g.lineTo(...polar(fx.origin, inside, t + 0.15));
      g.closePath();
      g.strokeStyle = ink;
      g.lineWidth = scale * 0.01;
      g.stroke();
      g.fillStyle = highlight;
      g.fill();
    }
  }
  g.restore();
}

// Find the largest incoming spacing instead of hard-coding a frame number.
export function beats(rig: Rig, clip: Clip, accents: boolean) {
  const event = clip.contact!;
  const { travel, hold } = clock(clip, 0, accents);
  const moment = event.t * travel;
  let best = 0,
    fast = moment;
  for (let i = 1; i <= 40; i++) {
    const seconds = moment - i * 0.005;
    if (seconds < 0) break;
    const [now, previous] = path(rig, clip, seconds / travel, travel);
    const d = distance(now, previous);
    if (d > best) {
      best = d;
      fast = seconds;
    }
  }
  return {
    fast: fast / clip.seconds,
    contact: (moment + hold * 0.5) / clip.seconds,
    recover: Math.min(0.999, (moment + hold + 0.12) / clip.seconds),
  };
}
