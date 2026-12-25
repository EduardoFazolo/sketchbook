import { draw, releaseVolumes } from '../host/mannequin/draw.ts';
import { perspective } from '../host/perspective.ts';
import type { decode } from './wire.ts';
type Frame = (g: CanvasRenderingContext2D, f: number, effects: boolean) => void;
type Take = ReturnType<typeof decode>;
export function plain({ frames }: Take): Frame {
  return (g, f) => {
    const { camera, bodies, rigid } = frames[f],
      { width, height } = g.canvas;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, width, height);
    draw(g, perspective(width, height, camera), { name: String(f), bodies, rigid });
  };
}
export function mount(take: Take, render: Frame, hasEffects: boolean) {
  const { frames, fps, review, title } = take;
  const get = (id: string) => document.getElementById(id)!;
  get('title').textContent = title;
  const canvas = get('canvas') as HTMLCanvasElement;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  const seek = get('seek') as HTMLInputElement,
    speed = get('speed') as HTMLSelectElement;
  const play = get('play'),
    fx = get('fx');
  const last = frames.length - 1;
  seek.max = String(last);
  let f = 0,
    raf = 0,
    epoch = 0,
    effects = hasEffects;
  function show(n: number) {
    if (n !== f) for (const body of frames[f].bodies) releaseVolumes(body);
    f = Math.max(0, Math.min(n, last));
    render(g, f, effects);
    seek.value = String(f);
    get('clock').textContent = 'F' + f + ' / ' + last;
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    play.textContent = 'Play';
  }
  function go(n: number) {
    stop();
    show(n);
  }
  function tick(t: number) {
    const n = Math.floor(((t - epoch) * fps * Number(speed.value)) / 1000);
    if (n !== f) show(n);
    if (f === last) stop();
    else raf = requestAnimationFrame(tick);
  }
  function sync() {
    epoch = performance.now() - (1000 * f) / (fps * Number(speed.value));
  }
  play.onclick = canvas.onclick = () => {
    if (raf) return stop();
    if (f === last) show(0);
    sync();
    play.textContent = 'Pause';
    raf = requestAnimationFrame(tick);
  };
  speed.onchange = sync;
  seek.oninput = () => go(Number(seek.value));
  get('prev').onclick = () => go(f - 1);
  get('next').onclick = () => go(f + 1);
  fx.hidden = !hasEffects;
  fx.onclick = () => {
    effects = !effects;
    fx.textContent = effects ? 'FX on' : 'FX off';
    show(f);
  };
  for (const n of review) {
    const b = document.createElement('button');
    b.textContent = String(n);
    b.onclick = () => go(n);
    get('keys').append(b);
  }
  show(0);
}
