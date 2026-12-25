// Time is in authored frame units. Rebuild each pose from rotating bases and
// fixed segment lengths. No projection or image processing in this solver.
import { Matrix4, Quaternion as Q, Vector3 as V } from 'three';
import { type Body, type Joint, type XYZ, type Chain, pose, perpendicular, pin } from './pose.ts';
const unit = (v: V) => v.clone().normalize();
const direction = (a: V, b: V) => unit(b.clone().sub(a));
const axis = (v: V, q: Q) => v.clone().applyQuaternion(q);
const basis = (x: V, y: V) =>
  new Q().setFromRotationMatrix(new Matrix4().makeBasis(x, y, x.clone().cross(y)));
const turn = (a: V, b: V, t: number) => axis(a, new Q().slerp(new Q().setFromUnitVectors(a, b), t));
const field = (b: Body) => basis(b.front, b.up);
const head = (b: Body) => basis(b.look, b.headUp);
const X = new V(1, 0, 0),
  Y = new V(0, 1, 0);
type Side = 'l' | 'r';
export function sole(b: Body, s: Side) {
  return Math.min(b.p[`${s}Heel`].y, b.p[`${s}Toe`].y);
}
export function lift(b: Body, dy: number) {
  return pin(b, 'root', b.p.root.clone().addScaledVector(Y, dy));
}
export function ground(b: Body) {
  return lift(b, -Math.min(sole(b, 'l'), sole(b, 'r')));
}
// Rotate the bend plane and interpolate flexion independently. Interpolating
// the two bone directions separately can reverse a knee during a turn.
function hinge(b: Body, u: Joint, m: Joint, e: Joint) {
  const a = direction(b.p[u], b.p[m]),
    d = direction(b.p[m], b.p[e]);
  return { q: basis(a, perpendicular(d, a)), theta: a.angleTo(d) };
}
export function between(a: Body, b: Body, t: number): Body {
  if (!Number.isFinite(t)) throw Error('Expected a finite fraction');
  if (a === b || t <= 0) return a;
  if (t >= 1) return b;
  const mix = (x: number, y: number) => x + (y - x) * t;
  const vec = (x: V, y: V) => x.clone().lerp(y, t);
  const torso = field(a).slerp(field(b), t),
    face = head(a).slerp(head(b), t);
  const up = axis(Y, torso),
    front = axis(X, torso);
  const hip = (k: Body) => k.up.clone().cross(k.hipRight).applyQuaternion(field(k).invert());
  const hips = axis(turn(hip(a), hip(b), t), torso);
  const limb = (u: Joint, m: Joint, e: Joint): Chain => {
    const p = hinge(a, u, m, e),
      q = hinge(b, u, m, e),
      bend = mix(p.theta, q.theta);
    const frame = p.q.slerp(q.q, t);
    return [axis(X, frame).toArray(), axis(new V(Math.cos(bend), Math.sin(bend), 0), frame).toArray()];
  };
  const leg = (s: Side): Chain => {
    const h = `${s}Hip` as const,
      k = `${s}Knee` as const,
      f = `${s}Ankle` as const;
    if (Math.abs(sole(a, s)) < 0.012 && Math.abs(sole(b, s)) < 0.012) {
      const dest = vec(a.p[f], b.p[f]);
      const travel = a.p[f].distanceTo(b.p[f]);
      // A planted foot stays put. A moving foot clears the support plane.
      dest.y += Math.min(0.115, Math.max(0, travel - 0.035) * 0.23) * Math.sin(t * Math.PI);
      const pole = (p: Body) => perpendicular(direction(p.p[h], p.p[k]), direction(p.p[h], p.p[f]));
      return { to: dest.toArray(), pole: turn(pole(a), pole(b), t).toArray() };
    }
    return limb(h, k, f);
  };
  const toe = (s: Side): XYZ => {
    const aim = (p: Body) => direction(p.p[`${s}Heel`], p.p[`${s}Toe`]);
    return turn(aim(a), aim(b), t).toArray();
  };
  const ratio = (k: Body, arm: boolean) =>
    arm
      ? k.p.rShoulder.distanceTo(k.p.rElbow) / (0.316 * k.scale)
      : k.p.lHip.distanceTo(k.p.lKnee) / (0.45 * k.scale);
  const result = pose({
    at: vec(a.p.root, b.p.root).toArray(),
    scale: mix(a.scale, b.scale),
    build: mix(a.build, b.build),
    arms: mix(ratio(a, true), ratio(b, true)),
    legs: mix(ratio(a, false), ratio(b, false)),
    up: up.toArray(),
    face: front.toArray(),
    hips: hips.toArray(),
    look: axis(X, face).toArray(),
    la: limb('lShoulder', 'lElbow', 'lWrist'),
    ra: limb('rShoulder', 'rElbow', 'rWrist'),
    ll: leg('l'),
    rl: leg('r'),
    lt: toe('l'),
    rt: toe('r'),
  });
  const bottom = Math.min(sole(result, 'l'), sole(result, 'r'));
  return bottom < 0 ? lift(result, -bottom) : result;
}
export type Beat = [frame: number, ...bodies: Body[]];
export type Curve = (fraction: number, from: number, to: number) => number;
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const settle = (x: number) => 0.45 * x + 0.55 * smooth(x);
export function track(keys: Beat[], ease: Curve = settle) {
  if (
    !keys.length ||
    keys.some(
      (k, i) =>
        k.length < 2 ||
        k.length !== keys[0].length ||
        !Number.isFinite(k[0]) ||
        (i && k[0] <= keys[i - 1][0]),
    )
  )
    throw Error('Expected increasing frame numbers and a constant cast');
  const actors = keys.map(([, ...b]) => b);
  return (f: number) => {
    if (!Number.isFinite(f)) throw Error('Expected a finite frame');
    const next = keys.findIndex((k) => k[0] >= f);
    if (next < 0) return actors.at(-1)!;
    if (next === 0 || keys[next][0] === f) return actors[next];
    const lo = keys[next - 1][0],
      hi = keys[next][0];
    const u = ease((f - lo) / (hi - lo), lo, hi);
    return actors[next - 1].map((a, i) => between(a, actors[next][i], u));
  };
}

// Reuse an authored pose at a new position, orientation or proportion.
// Re-solve the directions at the new lengths, then pin any shared contact.
export function recast(b: Body, at: XYZ, yaw = 0, roll = 0, scale = b.scale, build = b.build) {
  const q = new Q()
    .setFromAxisAngle(new V(0, 0, 1), (roll * Math.PI) / 180)
    .multiply(new Q().setFromAxisAngle(Y, (yaw * Math.PI) / 180));
  const rotate = (v: V): XYZ => axis(v, q).toArray();
  const aim = (j: Joint, k: Joint) => rotate(direction(b.p[j], b.p[k]));
  const bend = (j: Joint, k: Joint, l: Joint): Chain => [aim(j, k), aim(k, l)];
  return pose({
    at,
    scale,
    build,
    arms: b.p.rElbow.distanceTo(b.p.rShoulder) / (0.316 * b.scale),
    legs: b.p.lHip.distanceTo(b.p.lKnee) / (0.45 * b.scale),
    up: rotate(b.up),
    face: rotate(b.front),
    hips: rotate(b.up.clone().cross(b.hipRight)),
    look: rotate(b.look),
    ra: bend('rShoulder', 'rElbow', 'rWrist'),
    la: bend('lShoulder', 'lElbow', 'lWrist'),
    rl: bend('rHip', 'rKnee', 'rAnkle'),
    ll: bend('lHip', 'lKnee', 'lAnkle'),
    rt: aim('rHeel', 'rToe'),
    lt: aim('lHeel', 'lToe'),
  });
}
