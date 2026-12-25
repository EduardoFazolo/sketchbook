// Starter charts. Frame numbers describe drawings at 24 Hz, independent of delivery rate.
import { exposure, impactTrack, sampleImpact, type ImpactKeys } from './impact.ts';

type Study = { keys: ImpactKeys; prepare: string; touch: string; aftermath: string };
const studies: Record<string, Study> = {
  snap: {
    keys: { fps: 24, lead: 36, attack: 3, suspend: 11, stop: 2, crush: 1, release: 5,
      peak: 5, settle: 18, end: 21, spacing: 1, approach: [0, 0.29, 0.86, 1] },
    prepare: 'Bend against resistance. Let the target notice and brace while the hand stays loaded.',
    touch: 'Check the last gap, then share one contour. Let the hand separate as the target moves.',
    aftermath: 'Launch the target after the hold. Recoil the hand and let grit skip behind.',
  },
  shear: {
    keys: { fps: 24, lead: 34, attack: 2, suspend: 9, stop: 2, crush: 1, release: 3,
      peak: 13, settle: 22, end: 23, spacing: 1, approach: [0, 0.31, 1] },
    prepare: 'Open a wide wedge. Keep the pivot fixed and draw loose chips toward the cutting plane.',
    touch: 'Close on a clean seam. Align both sides even after the cut.',
    aftermath: 'Clear the blade. First slip at contact + 7, then tilt the severed mass and shed chips.',
  },
  wave: {
    keys: { fps: 24, lead: 37, attack: 6, suspend: 8, stop: 3, crush: 1, release: 9,
      peak: 6, settle: 17, end: 19, spacing: 1.85 },
    prepare: 'Plant the feet and pull against the ground. Lift the near edge before the crest travels.',
    touch: 'Track the crest into the support. Change the receiver silhouette on arrival.',
    aftermath: 'Carry the target upward while the fold subsides. Give loose fragments different arcs.',
  },
  blast: {
    keys: { fps: 24, lead: 24, attack: 5, suspend: 6, stop: 0, crush: 1, release: 4,
      peak: 9, settle: 44, end: 47, spacing: 2.35 },
    prepare: 'Show the surface intact. Bend one loose detail toward the source as pressure builds.',
    touch: 'Break the near rim at the nose. Keep the origin clear before the cloud expands.',
    aftermath: 'Separate flash, pressure front and settling dust. Expose permanent damage again.',
  },
};

export const usage = 'Usage: sketchbook motion timing snap|shear|wave|blast [--linear|--even] [--track FPS]';

export function timing(args: string[]) {
  const [name, ...options] = args;
  if (!Object.hasOwn(studies, name)) throw Error(usage);
  let comparison: string | undefined;
  let fps: number | undefined;
  while (options.length) {
    const option = options.shift();
    if ((option === '--linear' || option === '--even') && !comparison) comparison = option;
    else if (option === '--track' && fps === undefined) {
      const rate = options.shift() ?? '';
      if (!/^[1-9][0-9]*$/.test(rate) || Number(rate) > 240) throw Error('Use --track FPS with an integer from 1 to 240.');
      fps = Number(rate);
    } else throw Error(usage);
  }

  const { keys: source, ...direction } = studies[name];
  const keys = { ...source };
  if (comparison) {
    delete keys.approach;
    keys.spacing = 1;
    if (comparison === '--even') {
      keys.suspend = 0;
      keys.attack = 18;
      direction.prepare = 'Launch as soon as the load completes. Cover the path in 18 equal intervals.';
    }
  }
  if (fps !== undefined) {
    // Local origin and +X serve as a reference. Bind to the actual shot in the consumer.
    return impactTrack(keys, { position: [0, 0, 0], direction: [1, 0, 0] }, {}, fps);
  }
  const e = exposure(keys);
  return {
    name, keys,
    frames: {
      ready: e.load - (keys.suspend ?? 0), launch: e.load, lastGap: e.incoming,
      touch: e.contact, holdThrough: e.contact + keys.stop, compression: e.compression,
      response: e.response, settle: e.settle, last: e.last,
    },
    travel: Array.from({length: keys.attack + 1}, (_, i) =>
      Number(sampleImpact(keys, e.load + i).travel.toFixed(4))),
    ...direction,
  };
}
