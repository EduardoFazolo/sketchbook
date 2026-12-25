import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withApproach, exposure, sampleImpact, impactTrack, type Strike } from './impact.ts';
import { timing } from "./timing.ts";
const k = {
  fps: 24,
  lead: 18,
  attack: 6,
  spacing: 2.35,
  stop: 2,
  crush: 2,
  release: 6,
  peak: 7,
  settle: 30,
  end: 35,
};
const hit: Strike = { position: [0, 1, 0], direction: [3, -4, 0] };
test('approach accelerates to the exact contact and does not start the response early', () => {
  const a = exposure(k);
  const samples = Array.from({ length: a.contact + 1 }, (_, i) => sampleImpact(k, i));
  assert.equal(samples[a.load].load, 1);
  assert.equal(samples[a.load].travel, 0);
  assert.equal(samples[a.contact].travel, 1);
  for (const s of samples) assert.equal(s.response + s.compression, 0);
  const path = samples.slice(a.load).map((s) => s.travel);
  for (let i = 2; i < path.length; i++) assert.ok(path[i] - path[i - 1] > path[i - 1] - path[i - 2]);
});
test('extra exposures advance the effect clock while keeping the contact pose', () => {
  for (const stop of [0, 1, 2, 6]) {
    const settings = { ...k, stop },
      a = exposure(settings);
    for (let i = 0; i <= stop; i++) {
      const s = sampleImpact(settings, a.contact + i);
      assert.equal(s.age, i);
      assert.equal(s.t, 0);
    }
    assert.equal(sampleImpact(settings, a.contact + stop + 1).t, 1);
    assert.equal(sampleImpact(settings, a.compression).compression, 1);
    assert.equal(sampleImpact(settings, a.response).response, 1);
    assert.equal(sampleImpact(settings, a.settle).response, 0);
  }
});
test('60 Hz track carries one first-touch event and deterministic exposures', () => {
  const track = impactTrack(k, hit, {}, 60);
  assert.equal(track.contactFrame, 45);
  assert.deepEqual(track.direction, [0.6, -0.8, 0]);
  assert.equal(track.frames.filter((s) => s.seconds === 0).length, 1);
  for (const s of [...track.frames].reverse()) {
    assert.equal(s.compression, track.frames[s.frame].compression);
    assert.equal(s.age < 0, s.frame < track.contactFrame);
  }
  assert.deepEqual(impactTrack(k, hit, {}, 60), track);
});
test('timing and direction errors fail before export', () => {
  for (const edit of [
    { stop: -1 },
    { lead: 6 },
    { attack: 0 },
    { fps: 0 },
    { spacing: 0 },
    { release: 2 },
    { settle: 6 },
    { peak: 1.1 },
  ])
    assert.throws(() => exposure({ ...k, ...edit }));
  assert.throws(() => impactTrack(k, { ...hit, direction: [0, 0, 0] }));
  assert.throws(() => impactTrack(k, hit, {}, 0));
});
test('an authored approach can move release without moving contact or any response', () => {
  const profile = [0, 0.11, 0.51, 1];
  const edited = withApproach(k, profile);
  const a = exposure(edited);
  assert.equal(a.contact, exposure(k).contact);
  assert.equal(a.load, k.lead - 3);
  profile.forEach((distance, i) =>
    assert.ok(Math.abs(sampleImpact(edited, a.load + i).travel - distance) < 1e-10),
  );
  assert.equal(sampleImpact(edited, a.load).rush, 0);
  assert.ok(sampleImpact(edited, a.incoming).rush! > 0.79);
  for (let f = a.contact; f <= a.last; f++) assert.deepEqual(sampleImpact(edited, f), sampleImpact(k, f));
  assert.equal(sampleImpact(k, a.incoming).rush, undefined);
});
test('changing travel duration resamples the drawing chart without overshoot', () => {
  for (const attack of [2, 4, 7, 16]) {
    const edit = withApproach(k, [0, 0.44, 1], attack),
      a = exposure(edit);
    assert.equal(sampleImpact(edit, a.load).travel, 0);
    assert.equal(sampleImpact(edit, a.contact).travel, 1);
    for (let i = a.load; i < a.contact; i++)
      assert.ok(sampleImpact(edit, i + 1).travel > sampleImpact(edit, i).travel);
  }
  for (const invalid of [[0, 0.4], [0.1, 1], [0, 0.9, 0.8, 1], [0, NaN, 1], [], [0, 1, 1]])
    assert.throws(() => withApproach(k, invalid));
});


test('suspense changes only preparation and keeps a distinct contact hold', () => {
  const hold = { ...k, suspend: 5 };
  const launch = exposure(k).load;
  assert.ok(sampleImpact(hold, launch - 6).load < 1);
  for (let f = launch - 5; f <= launch; f++) {
    const pose = sampleImpact(hold, f);
    assert.equal(pose.load, 1);
    assert.equal(pose.travel, 0);
  }
  for (let f = launch; f <= exposure(k).last; f++)
    assert.deepEqual(sampleImpact(hold, f), sampleImpact(k, f));
  for (const suspend of [-1, NaN, 1.5, k.lead - k.attack, null])
    assert.throws(() => exposure({ ...k, suspend: suspend as number }));
});

test('timing studies preserve touch and aftermath across spacing and duration comparisons', () => {
  for (const [name, ready, launch, touch, stop] of [
    ['snap', 22, 33, 36, 2], ['shear', 23, 32, 34, 2],
    ['wave', 23, 31, 37, 3], ['blast', 13, 19, 24, 0],
  ] as const) {
    const a = timing([name]);
    assert.ok('travel' in a);
    assert.equal(a.frames.ready,ready);
    assert.equal(a.frames.launch,launch);
    assert.equal(a.frames.touch,touch);
    assert.equal(a.frames.holdThrough,touch+stop);
    assert.equal(a.travel.length,touch-launch+1);
    assert.ok(a.travel.at(-2)! < 1 && a.travel.at(-1) === 1);
    for (const option of ['--linear','--even']) {
      const b = timing([name, option]);
      assert.ok('travel' in b);
      assert.equal(b.keys.attack, option === '--linear' ? touch-launch : 18);
      if (option === '--even') {
        assert.equal(b.frames.ready, b.frames.launch);
        assert.match(b.prepare, /18 equal intervals/);
      } else {
        assert.equal(b.prepare, a.prepare);
      }
      assert.equal(b.touch, a.touch);
      assert.equal(b.aftermath, a.aftermath);
      assert.equal(b.frames.touch,touch);
      assert.notDeepEqual(a.travel,b.travel);
      for (let f=touch;f<=a.frames.last;f++)
        assert.deepEqual(sampleImpact(b.keys,f),sampleImpact(a.keys,f));
    }
    const track = timing([name,'--track','60']);
    assert.ok('contactFrame' in track);
    assert.equal(track.contactFrame, Math.round(touch*60/24));
    assert.equal(track.frames.filter(frame=>frame.seconds===0).length,1);
    assert.equal(track.frames[track.contactFrame].t,0);
  }
  assert.throws(()=>timing(['snap','--linear','--even']));
  assert.throws(()=>timing(['constructor']));
  assert.throws(()=>timing(['snap','--track','241']));
});
