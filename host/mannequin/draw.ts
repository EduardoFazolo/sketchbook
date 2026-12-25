import { Vector3 as V } from 'three';
import type { Book, Pen } from '../model.ts';
import { perspective, sight, type Perspective } from '../perspective.ts';
import { type Body, type Key } from './pose.ts';
import type { RigidPose } from './rigid.ts';
import { forms } from './volume.ts';

const cache = new WeakMap<Body, ReturnType<typeof forms>>();
// Release the expensive per-vertex cache when a player leaves a frame.
// Its sparse body and profile data remain available for scrubbing.
export function releaseVolumes(b: Body) {
  cache.delete(b);
}
function volumes(b: Body) {
  if (!cache.has(b)) cache.set(b, forms(b));
  return cache.get(b)!;
}
export function orbit(
  key: Key,
  azimuth = key.angle ?? 0,
  elevation = key.elevation ?? 10,
  aspect = 1.4,
  zoom = 1,
) {
  const pts = key.bodies.flatMap((b) =>
    volumes(b).flatMap((f) => f.rings.flatMap((r) => r.filter((_, i) => i % 4 === 0))),
  );
  const lo = new V(Infinity, Infinity, Infinity),
    hi = lo.clone().negate();
  for (const p of pts) {
    lo.min(p);
    hi.max(p);
  }
  const c = lo.clone().lerp(hi, 0.5),
    rad = Math.PI / 180,
    az = azimuth * rad;
  const dist = hi.distanceTo(lo) * 1.24;
  const el = Math.max(
    Math.asin(Math.max(-0.99, Math.min(0.99, (0.035 - c.y) / dist))),
    Math.min(1.48, elevation * rad),
  );
  const pos = c
    .clone()
    .addScaledVector(new V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), dist);
  const view = () => sight(pos.toArray(), c.toArray(), 38);
  // Centre the projected silhouette, even when the leading fist is much nearer.
  let span = 0;
  for (let i = 0; i < 3; i++) {
    const p = perspective(1000 * aspect, 1000, view());
    let x = Infinity,
      y = Infinity,
      X = -Infinity,
      Y = -Infinity;
    for (const v of pts) {
      const [u, w] = p.at(v.x, v.z, v.y);
      x = Math.min(x, u);
      X = Math.max(X, u);
      y = Math.min(y, w);
      Y = Math.max(Y, w);
    }
    span = Math.max((X - x) / aspect, Y - y) / p.optics.focalPixels;
    if (i < 2) {
      const fwd = c.clone().sub(pos).normalize(),
        right = fwd
          .clone()
          .cross(new V(0, 1, 0))
          .normalize();
      c.addScaledVector(right, ((x + X - 1000 * aspect) * 0.5 * dist) / p.optics.focalPixels);
      c.addScaledVector(right.cross(fwd), ((1000 - y - Y) * 0.5 * dist) / p.optics.focalPixels);
    }
  }
  return { ...view(), vfov: (2 * Math.atan((span * 0.56) / zoom)) / rad };
}

type P = [x: number, y: number, inverseZ: number];
export type Mode = 'gesture' | 'mannequin' | 'outline';
const pad = new WeakMap<Pen, HTMLCanvasElement>();
export function draw(
  g: Pen,
  view: Perspective,
  key: Key & { rigid?: RigidPose[]; visiblePart?: (actor: number, part: number) => boolean },
  mode: Mode = 'mannequin',
) {
  const w = view.width,
    h = view.height;
  const pt = (q: V) => view.at(q.x, q.z, q.y);
  g.save();
  // Sparse contact marks make it possible to distinguish airborne and planted feet.
  for (const { p, scale } of key.bodies) {
    for (const side of ['r', 'l'] as const) {
      const toe = p[`${side}Toe`],
        heel = p[`${side}Heel`];
      if (Math.min(toe.y, heel.y) > 0.06 * scale) continue;
      const foot = toe.y < heel.y ? toe : heel;
      const [x, y] = pt(foot),
        size = view.scale(foot.x, foot.z, foot.y) * scale;
      g.fillStyle = '#18181828';
      g.beginPath();
      g.ellipse(x, y, 0.215 * size, 0.012 * size, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#212123a6';
      g.lineWidth = h / 550;
      g.beginPath();
      g.moveTo(x - size * 0.3, y);
      g.lineTo(x + size * 0.32, y);
      g.stroke();
    }
  }
  if (mode === 'gesture') {
    for (const [i, { p }] of key.bodies.entries()) {
      g.lineJoin = g.lineCap = 'round';
      g.strokeStyle = i ? '#777' : '#151515';
      g.lineWidth = h * 0.006;
      function line(...qs: V[]) {
        g.beginPath();
        for (const q of qs) g.lineTo(...pt(q));
        g.stroke();
      }
      line(p.root, p.chest, p.neck, p.head);
      line(p.rShoulder, p.lShoulder);
      line(p.lHip, p.rHip);
      for (const side of ['l', 'r'] as const) {
        line(p[`${side}Shoulder`], p[`${side}Elbow`], p[`${side}Fist`]);
        line(p[`${side}Hip`], p[`${side}Knee`], p[`${side}Ankle`], p[`${side}Toe`]);
      }
      const r = view.scale(p.head.x, p.head.z, p.head.y) * 0.106 * key.bodies[i].scale;
      g.beginPath();
      g.arc(...pt(p.head), r, 0, Math.PI * 2);
      g.fillStyle = 'white';
      g.fill();
      g.stroke();
      line(p.head, p.chin);
    }
    g.restore();
    return;
  }
  // Resolve visibility per sample. Painter sorting by limb centres fails when a
  // forearm wraps behind one figure and in front of the other in the same key.
  const W = Math.round(Math.min(2200, Math.max(800, g.canvas.width * 1.55))),
    H = Math.round((W * h) / w);
  const z = new Float32Array(W * H),
    id = key.rigid?.length ? new Uint16Array(z.length) : new Uint8Array(z.length);
  const project = (q: V): P => {
    const [x, y] = pt(q);
    return [(x * W) / w, (y * H) / h, 1 / view.depth(q.x, q.z, q.y)];
  };
  function fill(a: P, b: P, c: P, tag: number) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      ex = c[0] - a[0],
      ey = c[1] - a[1],
      area = dx * ey - dy * ex;
    if (Math.abs(area) < 1e-6) return;
    const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))),
      x1 = Math.min(W - 1, Math.floor(Math.max(a[0], b[0], c[0])));
    const y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))),
      y1 = Math.min(H - 1, Math.floor(Math.max(a[1], b[1], c[1])));
    const du = ey / area,
      dv = -dy / area;
    for (let y = y0; y <= y1; y++) {
      let u = (x0 - a[0]) * du - ((y - a[1]) * ex) / area,
        v = (x0 - a[0]) * dv + ((y - a[1]) * dx) / area;
      for (let x = x0, i = y * W + x0; x <= x1; x++, i++, u += du, v += dv) {
        if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue;
        const depth = a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v;
        if (depth > z[i]) {
          z[i] = depth;
          id[i] = tag;
        }
      }
    }
  }
  function surface(rings: P[][], tag: number) {
    for (let r = 0; r < rings.length; r++) {
      const row = rings[r],
        prev = rings[r - 1];
      for (let j = 0; j < row.length; j++) {
        const k = (j + 1) % row.length;
        if (prev) {
          fill(prev[j], prev[k], row[k], tag);
          fill(prev[j], row[j], row[k], tag);
        }
        if (!prev || r === rings.length - 1) fill(row[0], row[j], row[k], tag);
      }
    }
  }
  // Up to 16 actors reserve tags 0..255. Prop parts share the same depth
  // test, so fingers, sleeves and tools can occlude each other mid-stroke.
  const tones: number[] = [];
  for (const { parts, origin, x, y, z: axis } of key.rigid ?? []) {
    const v = new V();
    for (const { ink, rings } of parts) {
      const tag = 256 + tones.length;
      tones.push(ink);
      surface(rings.map(row => row.map(([a,b,c]) =>
        project(v.copy(origin).addScaledVector(x,a).addScaledVector(y,b).addScaledVector(axis,c))
      )), tag);
    }
  }
  const lines: { pts: P[]; tag: number; bold: boolean }[] = [];
  for (const [i, body] of key.bodies.entries()) {
    for (const shape of volumes(body)) {
      if (key.visiblePart && !key.visiblePart(i, shape.part)) continue;
      const tag = i * 16 + shape.part,
        rings = shape.rings.map((r) => r.map(project));
      surface(rings, tag);
      for (let r = 0; r < rings.length; r++) {
        const row = rings[r];
        if (shape.guides.includes(r)) lines.push({ pts: [...row, row[0]], tag, bold: shape.part === 3 });
      }
      if (shape.seam) lines.push({ pts: rings.map((r) => r[0]), tag, bold: true });
      if (shape.part === 3) lines.push({ pts: rings.map((r) => r[12]), tag, bold: false });
    }
  }
  let layer = pad.get(g);
  if (!layer) {
    layer = document.createElement('canvas');
    pad.set(g, layer);
  }
  if (layer.width !== W || layer.height !== H) {
    layer.width = W;
    layer.height = H;
  }
  const ctx = layer.getContext('2d', { willReadFrequently: true })!,
    image = ctx.createImageData(W, H),
    rgba = image.data;
  const ink = new Uint8Array(z.length),
    focal = (view.optics.focalPixels * W) / w;
  const radius = Math.max(1, Math.round(H / 515));
  for (let y = 1; y < H - 1; y++)
    for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) {
      if (!id[i]) continue;
      const d = z[i],
        tag = id[i],
        hue = (tag >> 4) % 2;
      let edge = 0;
      for (const k of [i - 1, i + 1, i - W, i + W]) {
        if (tag >= 256 && id[k] >= 256) continue;
        if (!id[k] || tag >> 4 !== id[k] >> 4) edge = 255;
        else if ((d - z[k]) * focal > 11 * d) edge = Math.max(edge, 216);
        else if (id[k] !== tag) edge = Math.max(edge, tag % 16 === 3 || id[k] % 16 === 3 ? 190 : 98);
      }
      // A sparse pencil hatch turns the receding plane. No lighting or textures.
      const slope = ((z[i + W] - z[i - W] + 0.42 * (z[i + 1] - z[i - 1])) * focal) / d;
      const hatch = slope < -1.35 && (x + y * 2) % Math.max(8, Math.round(H * 0.016)) < 2;
      const base =
        mode === 'outline' ? 255 : tag >= 256 ? tones[tag - 256] : (hue ? 213 : 253) - (hatch ? Math.min(63, (-slope - 1.35) * 28) : 0);
      const j = i * 4;
      rgba[j] = rgba[j + 1] = rgba[j + 2] = base;
      rgba[j + 3] = 255;
      if (edge) {
        const thick = edge > 200 ? radius : 0;
        for (let dy = -thick; dy <= thick; dy++)
          for (let dx = -thick; dx <= thick; dx++) {
            const k = i + dx + dy * W;
            if (k >= 0 && k < ink.length)
              ink[k] = Math.max(ink[k], edge * (dx * dx + dy * dy > thick * thick ? 0.45 : 1));
          }
      }
    }
  for (let i = 0; i < ink.length; i++)
    if (ink[i]) {
      const j = i * 4,
        a = ink[i] / 255;
      rgba[j] = rgba[j + 1] = rgba[j + 2] = rgba[j + 3] ? rgba[j] * (1 - a) + 20 * a : 20;
      rgba[j + 3] = Math.max(rgba[j + 3], ink[i]);
    }
  ctx.putImageData(image, 0, 0);
  if (mode === 'mannequin')
    for (const { pts, tag, bold } of lines) {
      ctx.lineWidth = Math.max(1.35, H / (bold ? 435 : 610));
      ctx.strokeStyle = bold ? '#191919bd' : '#27272782';
      ctx.beginPath();
      let down = false;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1],
          b = pts[i],
          steps = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 2);
        for (let j = 0; j <= steps; j++) {
          const t = j / (steps || 1),
            x = a[0] + (b[0] - a[0]) * t,
            y = a[1] + (b[1] - a[1]) * t,
            d = a[2] + (b[2] - a[2]) * t,
            k = Math.round(x) + Math.round(y) * W;
          if (id[k] !== tag || z[k] > d * 1.002) {
            down = false;
            continue;
          }
          if (down) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
          down = true;
        }
      }
      ctx.stroke();
    }
  g.imageSmoothingQuality = 'high';
  g.drawImage(layer, 0, 0, w, h);
  g.restore();
}

export function book(title: string, keys: Key[], mode: Mode = 'mannequin'): Book {
  return {
    title,
    seed: 1,
    width: 980,
    height: 700,
    shots: keys.map((key, i) => {
      const camera = orbit(key);
      return {
        id: 'pose-' + (i + 1),
        title: key.name,
        perspective: { camera, limits: { x: [camera.x - 0.4, camera.x + 0.4] } },
        layers: [
          {
            id: 'figures',
            draw(g, _r, _d, p) {
              if (!p) throw Error('Camera required');
              draw(g, p, key, mode);
            },
          },
        ],
      };
    }),
  };
}
