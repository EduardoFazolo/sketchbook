// Numbers only cross the Rattle process boundary. Rehydrate the host's
// vector type once for depth-tested ink and for checking migrated motion.
import { rigidTracks, type RigidTrack } from '../host/mannequin/rigid.ts';
import { Vector3 } from 'three';
import type { Body, Joint } from '../host/mannequin/pose.ts';
import { validateCamera, type Camera } from '../host/perspective.ts';
import { anatomy, withProfiles, type Profiles } from '../host/mannequin/volume.ts';
export function checkProfiles(table: Profiles) {
  for (const name of anatomy) {
    const p = table?.[name];
    if (
      !p ||
      !Number.isFinite(p.power) ||
      p.power <= 0 ||
      typeof p.seam !== 'boolean' ||
      !Array.isArray(p.samples) ||
      p.samples.length < 2 ||
      p.samples.length > 256 ||
      p.samples.some(
        (row) =>
          !Array.isArray(row) ||
          row.length !== 4 ||
          !row.every(Number.isFinite) ||
          row[1] <= 0 ||
          row[2] <= 0,
      ) ||
      !Array.isArray(p.guides) ||
      p.guides.some((i) => !Number.isInteger(i) || !p.samples[i])
    )
      throw Error('Invalid stations for ' + name);
  }
}
const joints: Joint[] = [
  'root',
  'chest',
  'sternum',
  'neck',
  'head',
  'chin',
  'crown',
  'lShoulder',
  'lElbow',
  'lWrist',
  'lFist',
  'lHip',
  'lKnee',
  'lAnkle',
  'lHeel',
  'lToe',
  'rShoulder',
  'rElbow',
  'rWrist',
  'rFist',
  'rHip',
  'rKnee',
  'rAnkle',
  'rHeel',
  'rToe',
];
const axes = ['up', 'right', 'front', 'hipRight', 'look', 'headRight', 'headUp'] as const;
const errors = ['lWrist', 'lAnkle', 'rWrist', 'rAnkle'] as const;
export function pack(b: Body) {
  return [
    ...joints.flatMap((j) => b.p[j].toArray()),
    ...axes.flatMap((a) => b[a].toArray()),
    b.scale,
    b.build,
    ...errors.map((k) => b.errors[k] ?? 0),
  ];
}
export function keyInput(frames: number[], sample: (frame: number) => Body[]) {
  if (!frames.length) throw Error('No keys');
  const actors = sample(frames[0]).length;
  if (!actors || actors > 16) throw Error('Expected 1–16 actors');
  return [
    actors,
    ...frames.flatMap((f, i) => {
      const cast = sample(f);
      if (!Number.isSafeInteger(f) || f < 0 || (i > 0 && frames[i - 1] >= f) || cast.length !== actors)
        throw Error('Invalid key sequence');
      return [f, ...cast.flatMap(pack)];
    }),
  ];
}
export function unpack(row: number[]): Body {
  if (
    !Array.isArray(row) ||
    row.length !== 102 ||
    !row.every(Number.isFinite) ||
    row[96] <= 0 ||
    row[97] <= 0
  )
    throw Error('Invalid Rattle mannequin record');
  const vector = (i: number) => new Vector3().fromArray(row, i * 3);
  const p = Object.fromEntries(joints.map((j, i) => [j, vector(i)])) as Body['p'];
  const basis = Object.fromEntries(axes.map((a, i) => [a, vector(25 + i)])) as Pick<
    Body,
    (typeof axes)[number]
  >;
  if (axes.some((a) => Math.abs(basis[a].length() - 1) > 1e-5)) throw Error('Invalid mannequin axis');
  return {
    p,
    ...basis,
    scale: row[96],
    build: row[97],
    errors: Object.fromEntries(errors.map((j, i) => [j, row[98 + i]])),
  };
}
export type Clip = {
  format: 'sketchbook/clip/1';
  profiles: Profiles;
  title: string;
  fps: number;
  review: number[];
  rigid?: RigidTrack[];
  frames: { camera: Camera; actors: number[][] }[];
};
export function decode(clip: Clip) {
  if (
    clip?.format !== 'sketchbook/clip/1' ||
    !Number.isSafeInteger(clip.fps) ||
    clip.fps < 1 ||
    !Array.isArray(clip.frames) ||
    !clip.frames.length ||
    typeof clip.title !== 'string' ||
    !Array.isArray(clip.review) ||
    clip.review.some((f) => !Number.isSafeInteger(f) || !clip.frames[f]) ||
    new Set(clip.review).size !== clip.review.length
  )
    throw Error('Invalid Rattle clip');
  checkProfiles(clip.profiles);
  const tracks = rigidTracks(clip.rigid ?? [], clip.frames.length);
  const frames = clip.frames.map(({ camera, actors }, index) => {
    validateCamera(camera);
    if (
      !Array.isArray(actors) ||
      actors.length < 1 ||
      actors.length > 16 ||
      actors.length !== clip.frames[0].actors.length
    )
      throw Error('Inconsistent cast');
    return { camera, rigid: tracks.map(track => track[index]), bodies: actors.map((row) => withProfiles(unpack(row), clip.profiles)) };
  });
  return { fps: clip.fps, frames, title: clip.title, review: clip.review };
}
