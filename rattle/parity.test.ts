// Explicit integration suite. This uses the installed Rust compiler.
import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, evaluate } from './compile.ts';
import { asBook, asStudy } from './host.ts';
import { decode } from './wire.ts';
import { migrate, looks, sampleMotion } from './import-study.ts';
import { pose } from '../host/mannequin/pose.ts';
import { impactTrack } from '../host/impact.ts';
import { branch, original, type BrushStudy } from '../host/accidents.ts';
import { ribbon } from '../host/satsuei.ts';
import { motionPose } from '../host/motion.ts';
import { trace } from '../host/trace.ts';
const example = (id: string) => compile(import.meta.dirname + '/examples/' + id + '.rt');
function close(a: number[], b: number[]) {
  assert.equal(a.length, b.length);
  for (let i = 0; i < a.length; i++)
    assert.ok(Math.abs(a[i] - b[i]) < 1e-9, `offset ${i} · ${a[i]} vs ${b[i]}`);
}

test('Rattle library contracts, camera inversion, calligraphic contour', () => {
  const result = evaluate(`fn main(){
 paint::tests();motion::tests();mannequin::tests();
 let c=camera::sight([2.,3.,5.],[0.,1.,0.],38.);
 let [x,y]=c.project([1.,0.,-2.],1280.,720.).unwrap();
 let p=c.ground(x,y,1280.,720.,0.).unwrap();
 assert!((p[0]-1.).abs()<1e-8 && (p[2]+2.).abs()<1e-8);
 let curve=[[10.,5.],[17.,19.],[19.,12.],[33.,17.]];
 println!("{:?}",cel::ribbon(curve,&[1.,6.,0.],32));
 }`);
  close(
    result.flat(),
    ribbon(
      [
        [10, 5],
        [17, 19],
        [19, 12],
        [33, 17],
      ],
      [1, 6, 0],
    ).flat(),
  );
});
test('measured book, second camera and pressure data', () => {
  const page = example('board');
  const book = asBook(page);
  assert.equal(book.shots.length, 2);
  const m = page.shots[0].layers[2].marks[0];
  close(
    m.guided.flat(),
    trace(m).flatMap(([x, y, p]) => [x, y, p ?? 0.72]),
  );
  delete page.shots[0].layers[2].screenSpace;
  assert.throws(() => asBook(page));
});
test('60 fps impact handoff preserves compression, contact and spacing', () => {
  const result = example('impact');
  const expected = impactTrack(result.keys, { position: [0, 1, 0], direction: [3, -4, 0] }, {}, 60);
  assert.equal(result.frames.length, 140);
  assert.equal(result.contactFrame, expected.contactFrame);
  close(result.direction, expected.direction);
  expected.frames.forEach((frame, i) => {
    for (const [key, x] of Object.entries(frame))
      if (typeof x === 'number') close([result.frames[i][key]], [x]);
  });
});
test('rigged study import, native clip sample and seeded branches', () => {
  const study: BrushStudy = {
    title: 'Test "nib" · μ',
    width: 320,
    height: 240,
    paper: '#ffffff',
    strokes: [{ d: 'M10 20L30 50L20 10Z', color: '#101010', width: 0, part: 'body' }],
    rig: {
      body: { pivot: [20, 30], tilt: 20, travel: [10, 10], archSpan: 80 },
      legs: [],
      tails: [],
      poses: [],
      clips: [
        {
          name: 'Lean',
          seconds: 1,
          keys: [
            { t: 0, pose: {} },
            { t: 0.5, pose: { tilt: 14 } },
            { t: 1, pose: {} },
          ],
        },
      ],
    },
  };
  const restored = asStudy(evaluate(migrate(study)));
  assert.equal(restored.title, study.title);
  const rig = restored.rig!;
  close([sampleMotion(rig, 'Lean', 0.3).tilt], [motionPose(rig, rig.clips[0], 0.3).tilt]);
  const parent = branch(original, 3, 46, 4)[1];
  assert.deepEqual(looks(parent, 2, 50, 4, 2), [...branch(parent, 2, 50, 4), ...branch(parent, 3, 50, 4)]);
});

test('rear straight plants both guards, holds contact and returns to the original pose', () => {
  const clip = example('counter');
  const { frames } = decode(clip);
  const first = frames[0].bodies;
  assert.deepEqual(clip.frames.at(-1).actors, clip.frames[0].actors);
  assert.deepEqual(clip.frames[11].actors, clip.frames[10].actors);
  for (const [i, { bodies }] of frames.entries()) {
    const [a, b] = bodies;
    for (const [j, body] of bodies.entries()) {
      for (const toe of ['lToe', 'rToe'] as const) {
        assert.ok(Math.abs(body.p[toe].y) < 1e-7);
        assert.ok(body.p[toe].distanceTo(first[j].p[toe]) < 1e-7);
      }
    }
    if (i >= 10 && i <= 13) assert.ok(a.p.rFist.distanceTo(b.p.sternum) < 1e-7);
  }
  assert.ok(frames[6].bodies[0].p.root.y < first[0].p.root.y - 0.04);
  assert.ok(frames[10].bodies[0].p.rHeel.y > 0.06);
  assert.ok(frames[16].bodies[1].p.root.x > first[1].p.root.x + 0.07);
});
test('foot switches keep support and a missed target reports residual distance', () => {
  const result = evaluate(`fn main(){
    use mannequin::*;
    use mechanics::*;
    let a=pose(Spec::default());
    let b=pin(a,0,[0.24,0.98,0.]);
    for first in [L,R] {
        for i in 0..=20 {
          let t=i as f64/20.;
          let p=shuffle(between(a,b,t),a,b,first,t,0.06);
          let planted=if i<10 {1-first}else{first};
          assert!(dist(foot(p,planted).toe,foot(if i<10 {a}else{b},planted).toe)<1e-7);
          assert!(sole(p,L).min(sole(p,R)).abs()<1e-7);
        }
    }
    let s=strike(a,R,[3.,1.,0.],[0.,-1.,0.],1.);
    assert!(s.errors[2]>2. && (dist(s.p[16],s.p[17])-0.316).abs()<1e-7);
    println!("true");
  }`);
  assert.equal(result, true);
});

