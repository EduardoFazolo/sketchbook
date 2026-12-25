// Anatomical right is +Z when facing +X. All inputs are in world axes.
import { Vector3 as V } from 'three';
export type XYZ = [number, number, number];
export type Chain = [upper: XYZ, lower: XYZ] | { to: XYZ; pole: XYZ };
export type Spec = {
  at?: XYZ;
  scale?: number;
  build?: number;
  legs?: number;
  arms?: number;
  up?: XYZ;
  face?: XYZ;
  hips?: XYZ;
  look?: XYZ;
  ra?: Chain;
  la?: Chain;
  rl?: Chain;
  ll?: Chain;
  rt?: XYZ;
  lt?: XYZ;
};
export type Joint =
  | 'root'
  | 'chest'
  | 'sternum'
  | 'neck'
  | 'head'
  | 'chin'
  | 'crown'
  | `${'l' | 'r'}${'Shoulder' | 'Elbow' | 'Wrist' | 'Fist' | 'Hip' | 'Knee' | 'Ankle' | 'Heel' | 'Toe'}`;
export type Body = ReturnType<typeof pose>;
export type Key = { name: string; bodies: Body[]; angle?: number; elevation?: number };
export const vec = (a: XYZ) => new V(...a);
const X = new V(1, 0, 0),
  Y = new V(0, 1, 0);
function unit(a: V) {
  if (!Number.isFinite(a.lengthSq()) || a.lengthSq() < 1e-12)
    throw Error('Expected a nonzero finite direction');
  return a.normalize();
}
export function perpendicular(ref: V, axis: V) {
  const v = ref.clone().addScaledVector(axis, -ref.dot(axis));
  if (v.lengthSq() < 1e-8) return unit(axis.clone().cross(Math.abs(axis.y) < 0.95 ? Y : X));
  return unit(v);
}
export function solve(a: V, chain: Chain, l: number, m: number) {
  if (Array.isArray(chain)) {
    const b = a.clone().addScaledVector(unit(vec(chain[0])), l);
    return [b, b.clone().addScaledVector(unit(vec(chain[1])), m)];
  }
  const line = vec(chain.to).sub(a),
    reach = line.length(),
    d = Math.min(l + m, Math.max(Math.abs(l - m) + 1e-7, reach));
  const dir = unit(line),
    along = (l * l - m * m + d * d) / (2 * d);
  return [
    a
      .clone()
      .addScaledVector(dir, along)
      .addScaledVector(perpendicular(vec(chain.pole), dir), Math.sqrt(Math.max(0, l * l - along * along))),
    a.clone().addScaledVector(dir, d),
  ];
}
export function pose(s: Spec = {}) {
  const scale = s.scale ?? 1,
    build = s.build ?? 1,
    legs = s.legs ?? 1,
    arms = s.arms ?? 1;
  if (![scale, build, legs, arms].every((v) => Number.isFinite(v) && v > 0))
    throw Error('Expected positive proportions');
  const up = unit(vec(s.up ?? [0, 1, 0])),
    facing = unit(vec(s.face ?? [1, 0, 0]));
  const right = unit(facing.clone().cross(up)),
    front = up.clone().cross(right);
  const hipRight = s.hips ? unit(vec(s.hips).cross(up)) : right;
  const look = s.look ? unit(vec(s.look)) : front;
  const headRight = perpendicular(right, look),
    headUp = headRight.clone().cross(look);
  const p = {} as Record<Joint, V>;
  p.root = vec(s.at ?? [0, (0.89 * legs + 0.09) * scale, 0]);
  p.chest = p.root.clone().addScaledVector(up, 0.465 * scale);
  p.sternum = p.chest
    .clone()
    .addScaledVector(front, 0.132 * scale)
    .addScaledVector(up, -0.076 * scale);
  p.neck = p.chest
    .clone()
    .addScaledVector(up, 0.105 * scale)
    .addScaledVector(front, 0.024 * scale);
  p.head = p.neck
    .clone()
    .addScaledVector(headUp, 0.107 * scale)
    .addScaledVector(look, 0.034 * scale);
  p.chin = p.head
    .clone()
    .addScaledVector(look, 0.085 * scale)
    .addScaledVector(headUp, -0.111 * scale);
  p.crown = p.head.clone().addScaledVector(headUp, 0.138 * scale);
  const errors: Partial<Record<Joint, number>> = {};
  for (const side of ['r', 'l'] as const) {
    const dir = side === 'r' ? 1 : -1;
    const shoulder = (p[`${side}Shoulder`] = p.chest
      .clone()
      .addScaledVector(right, dir * 0.196 * scale * build));
    const hip = (p[`${side}Hip`] = p.root.clone().addScaledVector(hipRight, dir * 0.1 * scale * build));
    const arm: Chain = s[`${side}a`] ?? [
      [0, -1, 0.18 * dir],
      [0.15, -1, 0],
    ];
    const leg: Chain = s[`${side}l`] ?? [
      [0, -1, 0],
      [0, -1, 0],
    ];
    const [elbow, wrist] = solve(shoulder, arm, 0.316 * scale * arms, 0.269 * scale * arms);
    const [knee, ankle] = solve(hip, leg, 0.45 * scale * legs, 0.44 * scale * legs);
    p[`${side}Elbow`] = elbow;
    p[`${side}Wrist`] = wrist;
    p[`${side}Fist`] = wrist.clone().addScaledVector(unit(wrist.clone().sub(elbow)), 0.105 * scale);
    p[`${side}Knee`] = knee;
    p[`${side}Ankle`] = ankle;
    const toe = unit(vec(s[`${side}t`] ?? s.hips ?? s.face ?? [1, 0, 0]));
    const sole = ankle.clone().addScaledVector(perpendicular(knee.clone().sub(ankle), toe), -0.09 * scale);
    p[`${side}Heel`] = sole.clone().addScaledVector(toe, -0.047 * scale);
    p[`${side}Toe`] = sole.clone().addScaledVector(toe, 0.174 * scale);
    if (!Array.isArray(arm)) errors[`${side}Wrist`] = wrist.distanceTo(vec(arm.to));
    if (!Array.isArray(leg)) errors[`${side}Ankle`] = ankle.distanceTo(vec(leg.to));
  }
  if (!Object.values(p).every((v) => Number.isFinite(v.lengthSq()))) throw Error('Nonfinite joint');
  return { p, scale, build, up, right, front, hipRight, look, headRight, headUp, errors };
}
// Rigid translation only. Pin before requesting world-space IK, or check that
// previously solved contacts did not move. The original figure stays reusable.
export function pin(body: Body, joint: Joint, target: V | XYZ): Body {
  const delta = (Array.isArray(target) ? vec(target) : target.clone()).sub(body.p[joint]);
  const p = { ...body.p };
  for (const k of Object.keys(p) as Joint[]) p[k] = p[k].clone().add(delta);
  return { ...body, p };
}

// Reach with the middle of the closed hand. Wrist targets alone place the
// knuckles up to a hand length beyond a catch. Pole is a world direction.
export function reach(body: Body, side: 'l' | 'r', center: XYZ, pole: XYZ): Body {
  const p = { ...body.p },
    shoulder = p[`${side}Shoulder`],
    wrist = `${side}Wrist` as const,
    e = `${side}Elbow` as const;
  const l = shoulder.distanceTo(p[e]),
    m = p[e].distanceTo(p[wrist]);
  const [elbow, grip] = solve(shoulder, { to: center, pole }, l, m + 0.071 * body.scale);
  const direction = unit(grip.clone().sub(elbow));
  p[e] = elbow;
  p[wrist] = elbow.clone().addScaledVector(direction, m);
  p[`${side}Fist`] = p[wrist].clone().addScaledVector(direction, 0.105 * body.scale);
  return { ...body, p, errors: { ...body.errors, [wrist]: grip.distanceTo(vec(center)) } };
}
export function grip(b: Body, s: 'l' | 'r') {
  return b.p[`${s}Wrist`].clone().lerp(b.p[`${s}Fist`], 71 / 105);
}
