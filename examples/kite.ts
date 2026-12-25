// A short loop. Each frame is a whole drawing, made from the time you are given.
// Run: sketchbook film kite.ts --out sheet.png, then --out kite.gif or kite.mp4
type Pt = [number, number];
type Stroke = { d: string; color: string; width: number; brush?: { tip: string; load?: number; dry?: number; variation?: number } };
const W = 960, H = 540, TAU = Math.PI * 2;

// Fixed random numbers, so the painted sky does not flicker from frame to frame.
const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const line = (p: Pt[]) => 'M' + p.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L');

function draw(_time: number, phase: number) {
  const strokes: Stroke[] = [];
  // Use whole turns of `phase` for every motion and the last frame meets the first.
  const wave = (turns: number, at = 0) => Math.sin(TAU * (phase * turns + at));
  for (let i = 0; i < 90; i++) {
    const y = hash(i) * 400, x = hash(i + 200) * (W + 200) - 100, sway = 5 * wave(1, hash(i + 90));
    const color = ['#f8c78f', '#f3a683', '#e88f86', '#bf7f9b', '#8f79a8'][Math.max(0, 4 - Math.floor((y / 400) * 5))];
    strokes.push({ d: line([[x - 150, y + sway], [x, y + 8], [x + 150, y - sway]]), color, width: 44, brush: { tip: 'flat', load: 0.85, dry: 0.4, variation: 0.35 } });
  }
  strokes.push({ d: 'M0 420Q240 370 480 410T960 392V540H0Z', color: '#3d3f63', width: 0 });
  // Grass bends in the same wind that holds the kite.
  for (let i = 0; i < 120; i++) {
    const x = hash(i + 400) * W, y = 418 + hash(i + 500) * 110, lean = 16 + 10 * wave(2, x / W);
    strokes.push({ d: line([[x, y], [x + lean * 0.4, y - 16], [x + lean, y - 30]]), color: ['#56618a', '#6f7a9c', '#2f3155'][i % 3], width: 5, brush: { tip: 'leaf', load: 0.9 } });
  }
  const kx = 640 + 34 * wave(1), ky = 150 + 22 * wave(2, 0.15), tilt = 0.35 + 0.16 * wave(1, 0.25);
  const at = (x: number, y: number): Pt => [kx + x * Math.cos(tilt) - y * Math.sin(tilt), ky + x * Math.sin(tilt) + y * Math.cos(tilt)];
  const hand: Pt = [196, 392];
  strokes.push({ d: `M${hand.join(' ')}Q${(hand[0] + kx) / 2 + 10} ${(hand[1] + ky) / 2 + 46} ${kx} ${ky}`, color: '#fff3da', width: 2, brush: { tip: 'round', load: 1 } });
  const tail: Pt[] = Array.from({ length: 16 }, (_, i) => at(9 * Math.sin(i * 0.8 - TAU * phase * 2) * (i / 9), 62 + i * 9));
  strokes.push({ d: line(tail), color: '#fff3da', width: 4, brush: { tip: 'round', load: 1 } });
  strokes.push({ d: line([at(0, -64), at(44, 0), at(0, 66), at(-44, 0)]) + 'Z', color: '#d8412f', width: 0 });
  strokes.push({ d: line([at(0, -64), at(44, 0), at(0, 66)]) + 'Z', color: '#f2b13c', width: 0 });
  // Someone small on the hill.
  strokes.push({ d: line([[190, 424], [192, 402], [hand[0], hand[1]]]), color: '#211f38', width: 9, brush: { tip: 'round', load: 1 } });
  strokes.push({ d: 'M183 392a7 7 0 1 0 14 0a7 7 0 1 0 -14 0', color: '#211f38', width: 0 });
  return { title: 'Kite', width: W, height: H, paper: '#f8c78f', strokes };
}
export const film = { fps: 24, seconds: 3, draw };
// Any single frame is also a still: sketchbook art kite.ts --html opens it in the editor.
export const study = draw(0, 0);
