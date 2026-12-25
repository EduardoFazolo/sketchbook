import { Vector3 as V } from 'three';
import { perpendicular, type Body } from './pose.ts';

// Rings follow each anatomical axis. Width, depth and centre offset are in
// millimetres on the base figure. Each continuous limb shares one ink region.
type Ring = [along: number, width: number, depth: number, offset?: number];
export type Form = { rings: V[][]; part: number; guides: number[]; seam?: boolean };
export const anatomy = [
  'torso',
  'neck',
  'head',
  'thigh',
  'calf',
  'foot',
  'upperArm',
  'forearm',
  'fist',
] as const;
export type Profiles = Record<
  (typeof anatomy)[number],
  { samples: Ring[]; guides: number[]; seam: boolean; power: number }
>;
// Bind baked stations to an individual body. Old books keep their original profiles.
const baked = new WeakMap<Body, Profiles>();
export function withProfiles(body: Body, profiles: Profiles) {
  baked.set(body, profiles);
  return body;
}
const cuts = 24;
export function forms(body: Body) {
  const { p, right, up, hipRight, headUp, headRight, scale, build } = body;
  const unit = scale * 0.001,
    deck: Form[] = [];
  function tube(
    name: keyof Profiles,
    part: number,
    start: V,
    end: V,
    ref: V,
    profile: Ring[],
    guides: number[] = [],
    seam = false,
    girth = 1,
    power = 1,
  ) {
    const axis = end.clone().sub(start).normalize();
    const across = perpendicular(ref, axis),
      depth = axis.clone().cross(across);
    // Interpolate section shapes rather than drawing straight facets between
    // the calf, knee and thigh. Retain the original stations for guide curves.
    const source = baked.get(body)?.[name];
    if (source) {
      seam = source.seam;
      power = source.power;
    }
    const samples: Ring[] = source?.samples ?? [];
    if (!source)
      for (let i = 0; i < profile.length; i++) {
        samples.push(profile[i]);
        if (!i || i >= profile.length - 2) continue;
        const mid = profile[i].map((x, j) =>
          j === 0
            ? ((x ?? 0) + profile[i + 1][0]) * 0.5
            : (9 * ((x ?? 0) + (profile[i + 1][j] ?? 0)) -
                (profile[i - 1][j] ?? 0) -
                (profile[i + 2][j] ?? 0)) /
              16,
        );
        samples.push(mid as Ring);
      }
    const rings = samples.map(([at, w, h, f = 0]) => {
      let r = across,
        d = depth;
      if (part === 1) {
        r = hipRight
          .clone()
          .lerp(across, Math.min(1, Math.max(0, (at - 0.1) * 1.6)))
          .normalize();
        d = axis.clone().cross(r);
      }
      const c = start
        .clone()
        .lerp(end, at)
        .addScaledVector(d, f * unit);
      return Array.from({ length: cuts }, (_, i) => {
        const a = (i * 2 * Math.PI) / cuts,
          curve = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), power);
        return c
          .clone()
          .addScaledVector(r, w * unit * girth * curve(Math.sin(a)))
          .addScaledVector(d, h * unit * girth * curve(Math.cos(a)));
      });
    });
    deck.push({
      rings,
      part,
      guides: source?.guides ?? guides.map((i) => samples.indexOf(profile[i])),
      seam,
    });
  }
  const beyond = (c: V, d: V) => c.clone().addScaledVector(d, scale);
  // The waist turns between two independent transverse axes.
  tube(
    'torso',
    1,
    p.root,
    p.chest,
    right,
    [
      [-0.235, 20, 22],
      [-0.19, 110, 86, -18],
      [-0.094, 157, 114, -19],
      [0.035, 155, 120, -16],
      [0.19, 132, 101, -2],
      [0.32, 125, 94],
      [0.5, 146, 109, 4],
      [0.68, 177, 133, 5],
      [0.81, 190, 139, 5],
      [0.94, 208, 116],
      [1.015, 188, 92],
      [1.09, 95, 73],
      [1.14, 44, 36],
    ],
    [4, 8],
    true,
    build,
  );
  tube(
    'neck',
    2,
    p.chest,
    p.head,
    right,
    [
      [0, 80, 79],
      [0.43, 60, 60],
      [0.88, 61, 62],
    ],
    [],
    false,
    Math.sqrt(build),
  );
  tube(
    'head',
    3,
    p.head,
    beyond(p.head, headUp),
    headRight,
    [
      [-0.118, 17, 20, 67],
      [-0.103, 42, 48, 43],
      [-0.07, 68, 74, 24],
      [-0.025, 86, 97, 4],
      [0.003, 90, 102],
      [0.055, 91, 104, -6],
      [0.093, 78, 92, -9],
      [0.12, 54, 64, -9],
      [0.135, 26, 31, -8],
      [0.138, 1, 1, -8],
    ],
    [4],
    true,
  );
  for (const side of ['l', 'r'] as const) {
    const id = side === 'l' ? 4 : 8;
    const hip = p[`${side}Hip`],
      knee = p[`${side}Knee`],
      ankle = p[`${side}Ankle`],
      heel = p[`${side}Heel`],
      toe = p[`${side}Toe`];
    const shoulder = p[`${side}Shoulder`],
      elbow = p[`${side}Elbow`],
      wrist = p[`${side}Wrist`];
    const girth = Math.sqrt(build);
    // Along a downward limb, -right gives a forward-facing depth axis.
    const outer = hipRight.clone().negate();
    tube(
      'thigh',
      id,
      hip,
      knee,
      outer,
      [
        [-0.18, 20, 23],
        [-0.11, 72, 83, -14],
        [0.03, 89, 107, -11],
        [0.21, 91, 108],
        [0.43, 82, 94, 6],
        [0.68, 67, 76, 6],
        [0.84, 55, 62],
        [0.99, 52, 59],
        [1.08, 39, 41],
        [1.13, 3, 3],
      ],
      [],
      false,
      girth,
    );
    tube(
      'calf',
      id,
      knee,
      ankle,
      outer,
      [
        [-0.12, 2, 2],
        [-0.06, 48, 48],
        [0.08, 52, 54],
        [0.27, 61, 71, -13],
        [0.41, 58, 66, -15],
        [0.63, 43, 50, -7],
        [0.86, 31, 34],
        [1, 34, 34],
        [1.08, 12, 14],
      ],
      [2],
      false,
      girth,
    );
    const footUp = ankle
        .clone()
        .sub(heel.clone().lerp(toe, 47 / 221))
        .normalize(),
      footDir = toe.clone().sub(heel).normalize();
    tube(
      'foot',
      id + 1,
      heel,
      toe,
      footUp.clone().cross(footDir),
      [
        [-0.06, 9, 13, 33],
        [0, 31, 38, 38],
        [0.18, 38, 53, 53],
        [0.33, 39, 53, 57],
        [0.59, 41, 36, 43],
        [0.8, 49, 27, 27],
        [1, 42, 20, 20],
        [1.065, 20, 12, 18],
        [1.08, 2, 2, 16],
      ],
      [],
      false,
      1,
      0.76,
    );
    // Keep the heel rocker and toe box inside the support plane of the sole.
    const bottom = Math.min(heel.y, toe.y);
    if (bottom >= -1e-5 && bottom < 0.035 * scale) {
      for (const ring of deck[deck.length - 1].rings) for (const v of ring) v.y = Math.max(0, v.y);
    }
    tube(
      'upperArm',
      id + 2,
      shoulder,
      elbow,
      right,
      [
        [-0.23, 4, 4],
        [-0.17, 53, 52],
        [-0.04, 78, 79],
        [0.14, 83, 84],
        [0.33, 68, 72],
        [0.52, 63, 70],
        [0.71, 54, 58],
        [0.94, 42, 43],
        [1.075, 34, 32],
        [1.14, 3, 3],
      ],
      [],
      false,
      girth,
    );
    tube(
      'forearm',
      id + 2,
      elbow,
      wrist,
      right,
      [
        [-0.14, 4, 4],
        [-0.07, 37, 35],
        [0.06, 49, 46],
        [0.24, 54, 53],
        [0.48, 47, 46],
        [0.85, 32, 32],
        [1.02, 30, 26],
        [1.08, 12, 13],
      ],
      [2],
      false,
      girth,
    );
    // Closed-hand envelope sampled from hands-engine handlib.frame, palm_skin
    // and layout at HL=.184, PW=.089 with the engine's 1.35/1.4/1.0 fist curl.
    const dir = wrist.clone().sub(elbow).normalize();
    const palm = perpendicular(
      Math.abs(dir.dot(up)) < 0.85
        ? up.clone().negate()
        : right.clone().multiplyScalar(side === 'l' ? 1 : -1),
      dir,
    );
    tube(
      'fist',
      id + 3,
      wrist,
      beyond(wrist, dir),
      palm.cross(dir),
      [
        [-0.009, 27, 23],
        [0.007, 31, 25],
        [0.04, 43, 23, 4],
        [0.062, 46, 32, 14],
        [0.078, 46, 36, 17],
        [0.095, 42, 31, 15],
        [0.105, 31, 23, 15],
        [0.11, 2, 2, 11],
      ],
      [1],
      false,
      1,
      0.62,
    );
  }
  return deck;
}
