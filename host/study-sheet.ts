import { toolLabel, type BrushStudy, type Drawing } from './accidents.ts';
import type { Box } from './crop.ts';
import { prepare } from './study-paint.ts';

export function studySheet(
  study: BrushStudy,
  variants: Drawing[],
  width: number,
  test: boolean,
  grain = true,
  crop?: Box,
) {
  const start = performance.now();
  const { paint } = prepare(study);
  const cols = variants.length === 1 ? 1 : 3;
  const gap = cols === 1 ? 0 : 12;
  const height = Math.round((width * study.height) / study.width);
  const output = document.createElement('canvas');
  output.width = cols * (width + gap) + gap;
  output.height = Math.ceil(variants.length / cols) * (height + gap + (gap ? 28 : 0)) + gap;
  if (output.width * output.height > 16e6) throw Error('Reduce study width or batch size');
  // Whole pixels of the finished still, so a crop can be laid over it.
  const scale = width / study.width;
  const [left, top, right, bottom] = crop
    ? [
        Math.floor(crop[0] * scale),
        Math.floor(crop[1] * scale),
        Math.min(width, Math.ceil(crop[2] * scale)),
        Math.min(height, Math.ceil(crop[3] * scale)),
      ]
    : [0, 0, width, height];
  if (crop) {
    output.width = right - left;
    output.height = bottom - top;
  }
  const g = output.getContext('2d')!;
  g.fillStyle = study.paper;
  g.fillRect(0, 0, output.width, output.height);
  g.fillStyle = '#182728';
  g.font = '14px sans-serif';
  const panel = document.createElement('canvas');
  panel.width = width;
  panel.height = height;
  variants.forEach(({ look, marks, pose, cue }, i) => {
    const settings = grain ? look : { ...look, grain: 0 };
    paint(panel, settings, marks, false, true, pose, cue, crop);
    if (test) {
      const first = panel.toDataURL();
      paint(panel, settings, marks, false, true, pose, cue, crop);
      if (first !== panel.toDataURL()) throw Error('Unstable study ' + i);
    }
    if (crop) {
      g.drawImage(panel, -left, -top);
      return;
    }
    const x = gap + (i % cols) * (width + gap),
      y = gap + Math.floor(i / cols) * (height + gap + 28);
    g.drawImage(panel, x, y);
    if (gap) g.fillText(String(i + 1).padStart(2, '0') + '    ' + toolLabel(study, look), x, y + height + 20);
  });
  return { ms: Math.round(performance.now() - start), png: output.toDataURL() };
}
