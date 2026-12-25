import { media, stroke, type Mark, type Sample } from './marks.ts';
import { stream } from './model.ts';

type Brush = Required<Pick<Mark, 'medium' | 'size' | 'color' | 'smoothing' | 'dynamics'>>;

// The pad uses the same brush path as the book, with its own disposable history.
// Rerender raw input on every settings change, never the previously smoothed line.
export function setupPad(apply: (brush: Brush) => void) {
  const get = <T extends HTMLElement = HTMLButtonElement>(id: string) => document.getElementById(id) as T;
  const pad = get('pad'),
    editor = get('editor'),
    canvas = get<HTMLCanvasElement>('paper');
  const g = canvas.getContext('2d')!;
  const smooth = get<HTMLInputElement>('soften'),
    pressure = get<HTMLInputElement>('weight');
  const medium = get<HTMLSelectElement>('padMedium'),
    size = get<HTMLInputElement>('padSize'),
    color = get<HTMLInputElement>('padColor');
  for (const m of media) medium.add(new Option(m, m));
  const style = () => ({ medium: medium.value as Mark['medium'], size: +size.value, color: color.value });
  const brush = () => ({ ...style(), smoothing: +smooth.value, dynamics: +pressure.value });
  const marks: Mark[] = [];
  let raw = false,
    pointer: number | undefined,
    started = 0,
    example = false;
  const base = (path: Sample[], times?: number[]): Mark => ({
    ...style(),
    path,
    times,
    seed: 1,
  });
  function render() {
    get('smoothNumber').textContent = smooth.value;
    get('weightNumber').textContent = pressure.value;
    get('empty').hidden = !!marks.length;
    get('padUndo').disabled = get('padClear').disabled = !marks.length;
    get('padExample').hidden = !!marks.length;
    get('compare').hidden = !marks.length;
    get('compare').textContent = raw ? 'Show adjusted' : 'Show original';
    g.clearRect(0, 0, canvas.width, canvas.height);
    for (const m of marks) stroke(g, { ...m, ...(raw ? style() : brush()) }, stream('pad'));
  }
  function point(e: PointerEvent): Sample {
    const r = canvas.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * canvas.width) / r.width,
      ((e.clientY - r.top) * canvas.height) / r.height,
      e.pointerType === 'pen' ? e.pressure : 0.5,
    ];
  }
  function append(e: PointerEvent) {
    const mark = marks.at(-1)!;
    const p = point(e),
      last = mark.path.at(-1)!;
    if (Math.hypot(last[0] - p[0], last[1] - p[1]) < 1) return;
    mark.path.push(p);
    if (mark.times) mark.times.push(Math.max(mark.times.at(-1)!, e.timeStamp - started));
  }
  canvas.onpointerdown = (e) => {
    if (pointer !== undefined || e.button !== 0 || !e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    pointer = e.pointerId;
    if (example) {
      marks.length = 0;
      example = false;
    }
    raw = false;
    started = e.timeStamp;
    marks.push(base([point(e)], e.pointerType === 'pen' ? undefined : [0]));
    render();
  };
  canvas.onpointermove = (e) => {
    if (e.pointerId !== pointer) return;
    const events = e.getCoalescedEvents?.() ?? [];
    for (const p of events.length ? events : [e]) append(p);
    render();
  };
  canvas.onpointerup = (e) => {
    if (e.pointerId !== pointer) return;
    append(e);
    pointer = undefined;
    render();
  };
  canvas.onlostpointercapture = (e) => {
    if (e.pointerId === pointer) pointer = undefined;
  };
  for (const input of [smooth, pressure, medium, size, color])
    input.oninput = () => {
      raw = false;
      render();
    };
  get('compare').onclick = () => {
    raw = !raw;
    render();
  };
  get('padUndo').onclick = () => {
    if (pointer !== undefined) return;
    marks.pop();
    raw = false;
    render();
  };
  get('padClear').onclick = () => {
    if (pointer !== undefined) return;
    marks.length = 0;
    raw = false;
    render();
  };
  get('padExample').onclick = () => {
    if (marks.length) return;
    let elapsed = 0;
    const times: number[] = [];
    const path: Sample[] = Array.from({ length: 320 }, (_, i) => {
      const t = i / 319;
      times.push(elapsed);
      elapsed += 5.4 + 4.8 * Math.cos(t * 12.7);
      return [
        65 + 770 * t + 67 * Math.sin(4 * Math.PI * t),
        165 + 97 * Math.sin(t * 4 * Math.PI) + 4 * Math.sin(i * 1.4) + 1.7 * Math.cos(i * 0.73),
        0.5,
      ];
    });
    marks.push(base(path, times));
    example = true;
    raw = false;
    render();
  };
  get('useBrush').onclick = () => {
    pad.hidden = true;
    editor.hidden = false;
    apply(brush());
  };
  return (settings: Brush) => {
    editor.hidden = true;
    pad.hidden = false;
    medium.value = settings.medium;
    size.value = String(settings.size);
    color.value = settings.color;
    smooth.value = String(settings.smoothing);
    pressure.value = String(settings.dynamics);
    if (!marks.length) get('padExample').click();
    raw = false;
    render();
  };
}
