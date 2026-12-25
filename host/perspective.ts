// Drafting coordinates: a plan in (x,z) metres and an elevation above it.
// All output is a point or stroke on the original 2D plate. No scene graph,
// mesh, depth buffer or inferred geometry for existing ink.
export type Camera = { x: number; z: number; eye: number; yaw: number; pitch: number; vfov: number };
export type Point = [number, number];
export type Mark3 = [x: number, z: number, height: number];
export type Block = { name: string; layer: string; min: Mark3; max: Mark3 };
export const knobs = ['yaw', 'pitch', 'eye', 'vfov', 'x', 'z'] as const;
export type Knob = (typeof knobs)[number];
export type Layout = { camera: Camera; blocks?: Block[]; limits?: Partial<Record<Knob, Point>> };
type Frame = { x: number; y: number; zoom: number };
const rad = Math.PI / 180;
const near = 0.01;
export const defaultCamera: Camera = { x: 0, z: 0, eye: 1.55, yaw: -30, pitch: 0, vfov: 55 };
export function validateCamera(c: Camera) {
  if (
    !c ||
    ![c.eye, c.x, c.z, c.yaw, c.pitch, c.vfov].every(Number.isFinite) ||
    c.eye <= 0 ||
    Math.abs(c.pitch) >= 90 ||
    c.vfov <= 0 ||
    c.vfov >= 179
  )
    throw Error('Check camera position, positive eye height, pitch and vertical field of view');
}
export function limits(layout: Layout | undefined, k: Knob): Point {
  const interval = layout?.limits?.[k];
  if (interval) return interval;
  const c = layout?.camera ?? defaultCamera;
  const range: Record<Knob, Point> = {
    x: [c.x, c.x],
    z: [c.z, c.z],
    eye: [0.2, 3],
    yaw: [c.yaw - 45, c.yaw + 45],
    pitch: [-45, 45],
    vfov: [22, 108],
  };
  return [Math.min(range[k][0], c[k]), Math.max(range[k][1], c[k])];
}
export function validateLayout(layout: Layout | undefined, override: Camera | undefined, ids: string[]) {
  if (!layout) {
    if (override !== undefined) validateCamera(override);
    return;
  }
  validateCamera(layout.camera);
  const camera = override === undefined ? layout.camera : override;
  validateCamera(camera);
  for (const k of knobs) {
    const range = layout.limits?.[k];
    if (range !== undefined) {
      if (
        !Array.isArray(range) ||
        range.length !== 2 ||
        !range.every(Number.isFinite) ||
        range[0] > range[1] ||
        [layout.camera[k], camera[k]].some((v) => v < range[0] || v > range[1])
      )
        throw Error('Outside drawing range for ' + k);
      for (const v of range) validateCamera({ ...layout.camera, [k]: v });
    }
  }
  for (const b of layout.blocks ?? []) {
    if (
      !b.name ||
      !ids.includes(b.layer) ||
      ![b.min, b.max].every((p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite)) ||
      b.min.some((v, i) => v > b.max[i])
    )
      throw Error('Invalid blocking dimensions for ' + b.name);
  }
}
// Convert a pos/look pair and vertical field of view, preserving its axes.
export function sight(pos: Point3, look: Point3, vfov: number): Camera {
  const [x, eye, z] = pos,
    dx = look[0] - x,
    dz = look[2] - z,
    run = Math.hypot(dx, dz);
  if (!run) throw Error('Choose a nonvertical sight line');
  const camera = {
    x,
    z,
    eye,
    yaw: Math.atan2(dx, -dz) / rad,
    pitch: Math.atan2(look[1] - eye, run) / rad,
    vfov,
  };
  validateCamera(camera);
  return camera;
}
type Point3 = [x: number, y: number, z: number];
export function corners({ min: [x, z, h], max: [X, Z, H] }: Block): Mark3[] {
  return [h, H].flatMap(
    (y) =>
      [
        [x, z, y],
        [X, z, y],
        [X, Z, y],
        [x, Z, y],
      ] as Mark3[],
  );
}
export function perspective(
  width: number,
  height: number,
  camera: Camera,
  frame: Frame = { zoom: 1, x: 0, y: 0 },
  observeDistance?: (metres: number) => void,
) {
  validateCamera(camera);
  const yaw = camera.yaw * rad,
    pitch = camera.pitch * rad,
    a = Math.cos(yaw),
    b = Math.sin(yaw),
    c = Math.cos(pitch),
    s = Math.sin(pitch);
  const f = (frame.zoom * height) / (2 * Math.tan((camera.vfov * rad) / 2));
  const cx = width * (frame.zoom / 2 - frame.x),
    cy = height * (frame.zoom / 2 - frame.y);
  const horizon = cy + (f * s) / c;
  const forward = (x: number, z: number) => b * (x - camera.x) - a * (z - camera.z);
  const depth = (x: number, z: number, h = 0) => c * forward(x, z) + s * (h - camera.eye);
  function scale(x: number, z: number, h = 0) {
    const d = depth(x, z, h);
    if (!(d >= near) || !Number.isFinite(d))
      throw RangeError('Point outside drawing plane. Clip the line or polygon first.');
    // Use distance along the floor so a tall flat card cannot supply two depths by tilting the camera.
    observeDistance?.(forward(x, z));
    return f / d;
  }
  function at(x: number, z: number, h = 0): Point {
    const k = scale(x, z, h);
    return [cx + k * (a * (x - camera.x) + b * (z - camera.z)), horizon - (k * (h - camera.eye)) / c];
  }
  // Invert the homography on any horizontal surface, including tabletops.
  function ground(u: number, v: number, h = 0): Point | null {
    if (Math.abs(v - horizon) < 1e-8) return null;
    const d = (f * (camera.eye - h)) / (c * (v - horizon));
    if (!(d >= near)) return null;
    const side = ((u - cx) * d) / f,
      run = (d - s * (h - camera.eye)) / c;
    return [camera.x + a * side + b * run, camera.z + b * side - a * run];
  }
  // null denotes parallel strokes. No fake far-away coordinate for infinity.
  const vanishing = {
    x: Math.abs(b) < 1e-9 ? null : ([cx + (f * a) / (b * c), horizon] as Point),
    z: Math.abs(a) < 1e-9 ? null : ([cx - (f * b) / (a * c), horizon] as Point),
    up: Math.abs(s) < 1e-9 ? null : ([cx, cy - (f * c) / s] as Point),
  };
  function clip(points: Mark3[], closed = true): Point[] {
    if (!points.length) return [];
    const result: Point[] = [];
    let prev = closed ? points[points.length - 1] : points[0],
      last = depth(...prev);
    for (const cur of points) {
      const d = depth(...cur);
      if (last < near !== d < near) {
        const t = (near - last) / (d - last);
        const mid = prev.map((v, i) => v + (cur[i] - v) * t) as Mark3;
        result.push([
          cx + (f * (a * (mid[0] - camera.x) + b * (mid[1] - camera.z))) / near,
          horizon - (f * (mid[2] - camera.eye)) / (near * c),
        ]);
      }
      if (d >= near) result.push(at(...cur));
      last = d;
      prev = cur;
    }
    return result;
  }
  // Draw a metric rectangle or a motif with a pair of in-plane basis vectors.
  function plane(origin: Mark3, u: Mark3, v: Mark3) {
    return (i: number, j: number): Point =>
      at(origin[0] + u[0] * i + v[0] * j, origin[1] + u[1] * i + v[1] * j, origin[2] + u[2] * i + v[2] * j);
  }
  const pos: Point3 = [camera.x, camera.eye, camera.z];
  const look: Point3 = [camera.x + c * b, camera.eye + s, camera.z - c * a];
  return {
    at,
    scale,
    depth,
    ground,
    plane,
    clip,
    vanishing,
    horizon,
    camera,
    width,
    height,
    optics: { pos, look, fov_deg: camera.vfov, focalPixels: f, principal: [cx, cy] as Point },
  };
}
export type Perspective = ReturnType<typeof perspective>;
export function draftBrief(p: Perspective, blocks: Block[] = []) {
  return {
    camera: p.camera,
    ...p.optics,
    horizon: p.horizon,
    vanishing: p.vanishing,
    units:
      'Metres. Camera pos/look use [x,y,z], Y up, looking along -Z at yaw 0. Blocks use [x,z,height]. Screen points in cropped plate units; null vanishing points are at infinity. Apply frame crop after camera setup.',
    blocks: blocks.map((b) => ({
      ...b,
      screen: corners(b).map((m) => (p.depth(...m) >= near ? p.at(...m) : null)),
    })),
  };
}
