import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rigidTracks } from './rigid.ts';

test('rigid props share their mesh and retain right-handed local axes', () => {
  const ring = [[0,0,0], [0,1,0], [0,0,1]];
  const parts = [{ ink: 42, rings: [ring, ring.map(([,y,z]) => [1,y,z])] }];
  const poses = [[0,1,2, 1,0,0, 0,1,0], [1,1,2, 0,0,1, 0,1,0]];
  const [[a,b]] = rigidTracks([{ parts, poses }], 2);
  assert.equal(a.parts, b.parts);
  assert.equal(b.z.x, -1);
  assert.deepEqual(a.origin.toArray(), [0,1,2]);
  assert.throws(() => rigidTracks([{ parts, poses }], 1), /track/);
  assert.throws(() => rigidTracks([{ parts, poses: [[0,0,0,1,0,0,1,0,0]] }], 1), /axes/);
  assert.throws(() => rigidTracks([{ parts: [{ ink: 5, rings: [ring, []] }], poses }], 2), /mesh/);
});

test('a prop crosses in front of the torso and is hidden behind it', async () => {
  const { createCanvas } = await import('@napi-rs/canvas');
  const { pose } = await import('./pose.ts');
  const { draw } = await import('./draw.ts');
  const { perspective } = await import('../perspective.ts');
  const canvas = createCanvas(400, 400);
  const g = canvas.getContext('2d');
  const view = perspective(400,400,{ x:0, eye:1.2, z:4, yaw:0, pitch:0, vfov:32 });
  const rings = [-.4,.4].map(x => [[x,-.06,-.02],[x,-.06,.02],[x,.06,.02],[x,.06,-.02]]);
  const [track] = rigidTracks([{parts:[{ink:32,rings}], poses:[-.6,.6].map(z=>[0,1.2,z,1,0,0,0,1,0])}],2);
  const bodies = [pose({face: [0,0,1]})];
  const initial = Object.getOwnPropertyDescriptor(globalThis, 'document');
  try {
    Object.defineProperty(globalThis,'document',{ configurable:true, value:{createElement:()=>createCanvas(1,1)} });
    const sample = (prop: (typeof track)[number], visiblePart?: (actor: number, part: number) => boolean) => {
      g.clearRect(0,0,400,400);
      draw(g as unknown as CanvasRenderingContext2D,view,{name:'depth',bodies,rigid:[prop],visiblePart});
      return g.getImageData(200,200,1,1).data[0];
    };
    assert.ok(sample(track[0]) > 160);
    assert.equal(sample(track[1]),32);
    // The replacement is local to this drawing, even for a cached body.
    assert.equal(sample(track[0], (actor, part) => actor !== 0 || part !== 1),32);
    assert.ok(sample(track[0]) > 160);
  } finally {
    if (initial) Object.defineProperty(globalThis,'document',initial);
    else Reflect.deleteProperty(globalThis,'document');
  }
});
