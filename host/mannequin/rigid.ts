// One mesh per rigid prop, shared across the clip. Each pose gives its
// origin and local X and Y unit axes in world space (metres, Y up).
import { Vector3 as V } from 'three';

export type RigidTrack = {
  parts: { ink: number; rings: number[][][] }[];
  poses: number[][];
};
export type RigidPose = { parts: RigidTrack['parts']; origin: V; x: V; y: V; z: V };

export function rigidTracks(tracks: RigidTrack[], count: number) {
  if (!Array.isArray(tracks) || tracks.length > 64) throw Error('Invalid prop list');
  return tracks.map(({ parts, poses }) => {
    if (!Array.isArray(parts) || !parts.length || parts.length > 256 ||
        !Array.isArray(poses) || poses.length !== count) throw Error('Invalid prop track');
    for (const { ink, rings } of parts) {
      if (!Number.isInteger(ink) || ink < 0 || ink > 255 || !Array.isArray(rings) ||
          rings.length < 2 || rings.some(row => !Array.isArray(row) || row.length < 3 ||
            row.length !== rings[0].length || row.some(p =>
              !Array.isArray(p) || p.length !== 3 || !p.every(Number.isFinite))))
        throw Error('Invalid prop mesh');
    }
    return poses.map(row => {
      if (!Array.isArray(row) || row.length !== 9 || !row.every(Number.isFinite))
        throw Error('Invalid prop pose');
      const origin = new V().fromArray(row), x = new V().fromArray(row, 3), y = new V().fromArray(row, 6);
      if (Math.max(Math.abs(x.lengthSq() - 1), Math.abs(y.lengthSq() - 1), Math.abs(x.dot(y))) > 1e-5)
        throw Error('Invalid prop axes');
      return { parts, origin, x, y, z: x.clone().cross(y) };
    });
  });
}
