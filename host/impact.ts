// A small exposure sheet. All durations are integer drawing frames at the author's rate.
// The clock for debris and light keeps running while the contact pose is exposed.
export type ImpactKeys = {
  fps: number;
  lead: number; // first pose to contact
  attack: number; // release to contact
  suspend?: number; // intervals at full load before release
  stop: number; // additional exposures of first contact
  crush: number; // peak deformation, after the stop
  release: number; // deformation gone
  peak: number; // broadest reaction
  settle: number; // reaction at rest
  end: number; // last drawing relative to contact, excluding stop
  spacing: number; // incoming power curve, 1 = linear
  // Optional timing chart from release (0) to first touch (1). Overrides the power curve.
  approach?: readonly number[];
};
export type ImpactControls = { power?: number; fx?: boolean };
export type ImpactSample = {
  t: number;
  age: number;
  load: number;
  travel: number;
  rush?: number; // fraction of the preceding path interval, normalized to a half-path smear
  compression: number;
  response: number;
  power: number;
  fx: boolean;
};
export type Strike = {
  position: [number, number, number]; // metres, Y up
  direction: [number, number, number];
};
export function checkImpact(k: ImpactKeys) {
  const { fps, lead, attack, suspend = 0, stop, crush, release, peak, settle, end, spacing } = k;
  if (
    ![fps, lead, attack, stop, crush, release, peak, settle, end].every(Number.isSafeInteger) ||
    !(
      fps > 0 &&
      Number.isSafeInteger(suspend) &&
      suspend >= 0 &&
      lead > attack + suspend &&
      attack > 0 &&
      stop >= 0 &&
      crush > 0 &&
      release > crush &&
      peak >= crush &&
      settle > peak &&
      end >= Math.max(release, settle) &&
      Number.isFinite(spacing) &&
      spacing > 0
    )
  )
    throw Error(
      'Check the exposure sheet. Separate anticipation, travel, contact, compression, response and settle.',
    );
  const path = k.approach;
  if (
    path !== undefined &&
    (!Array.isArray(path) ||
      path.length < 2 ||
      path[0] !== 0 ||
      path.at(-1) !== 1 ||
      Array.from(path).some((x, i) => !Number.isFinite(x) || (i > 0 && x <= path[i - 1])))
  )
    throw Error('Approach distances must increase from 0 to 1.');
}
// Re-time travel independently of first touch and the response. Linear segments
// preserve the animator's last gap, including when the duration is edited.
export function withApproach(
  keys: ImpactKeys,
  distances: readonly number[],
  frames = distances.length - 1,
): ImpactKeys {
  const result = { ...keys, attack: frames, approach: [...distances] };
  checkImpact(result);
  return result;
}
function travelAt(k: ImpactKeys, t: number) {
  const u = clamp(1 + t / k.attack),
    path = k.approach;
  if (!path) return u ** k.spacing;
  if (u === 1) return 1;
  const index = u * (path.length - 1),
    i = Math.floor(index);
  return path[i] + (index - i) * (path[i + 1] - path[i]);
}
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => {
  const a = clamp(x);
  return a * a * (3 - 2 * a);
};
const pulse = (t: number, peak: number, end: number) =>
  t <= peak ? 1 - (1 - clamp(t / peak)) ** 2 : 1 - smooth((t - peak) / (end - peak));
export function exposure(k: ImpactKeys) {
  checkImpact(k);
  const f = k.lead + k.stop;
  return {
    start: 0,
    load: k.lead - k.attack,
    incoming: k.lead - 1,
    contact: k.lead,
    compression: f + k.crush,
    response: f + k.peak,
    settle: f + k.settle,
    last: f + k.end,
  };
}
export function sampleImpact(k: ImpactKeys, frame: number, options: ImpactControls = {}): ImpactSample {
  const { last } = exposure(k);
  const { power = 1, fx = true } = options;
  if (!Number.isFinite(frame) || !Number.isFinite(power) || power < 0) throw Error('Invalid frame or force');
  const age = Math.max(0, Math.min(last, Math.floor(frame))) - k.lead;
  const t = age <= 0 ? age : Math.max(0, age - k.stop);
  const travel = travelAt(k, t);
  return {
    t,
    age,
    power,
    fx,
    load: smooth((t + k.lead) / (k.lead - k.attack - (k.suspend ?? 0))),
    travel,
    ...(k.approach && t < 0 ? { rush: clamp(2 * (travel - travelAt(k, t - 1))) } : {}),
    compression: pulse(t, k.crush, k.release),
    response: pulse(t, k.peak, k.settle),
  };
}
// Resample by absolute time, with contact mapped to the nearest delivery frame.
// Interpreted as artist curves, not physical impulses or a baked mesh.
export function impactTrack(keys: ImpactKeys, strike: Strike, options: ImpactControls = {}, fps = keys.fps) {
  const keysAt = exposure(keys);
  const norm = Math.hypot(...strike.direction);
  if (
    !Number.isSafeInteger(fps) ||
    fps <= 0 ||
    !Number.isFinite(norm) ||
    norm === 0 ||
    !strike.position.every(Number.isFinite)
  )
    throw Error('Use a positive delivery rate, finite contact and nonzero direction');
  const contactFrame = Math.round((keys.lead * fps) / keys.fps);
  const count = Math.ceil(((keysAt.last + 1) * fps) / keys.fps);
  if (contactFrame >= count || count > 100000)
    throw Error('Choose a rate and duration that preserve contact within 100000 frames');
  return {
    format: 'sketchbook/impact/1',
    fps,
    contactFrame,
    position: strike.position,
    direction: strike.direction.map((x) => x / norm),
    units:
      'Y up, metres. Keys and t/age use authored frames. Seconds are relative to first touch. Motion channels are unitless.',
    keys,
    frames: Array.from({ length: count }, (_, frame) => {
      const seconds = (frame - contactFrame) / fps;
      const source = keys.lead + Math.floor(((frame - contactFrame) * keys.fps) / fps);
      return { frame, seconds, ...sampleImpact(keys, source, options) };
    }),
  };
}
