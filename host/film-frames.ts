// Paints a few frames of a film inside the drawing worker.
import { original, type BrushStudy, type Look } from './accidents.ts';
import { prepare } from './study-paint.ts';

export type Film = {
  /** Frames per second, 1 to 60. */
  fps: number;
  seconds: number;
  /** One complete drawing. `time` runs in seconds, `phase` from 0 up to 1. */
  draw(time: number, phase: number): BrushStudy;
  /** Paper texture from 0 (default) to 1. It stays still while the drawing moves. */
  grain?: number;
};
export function paintFrames(film: Film, list: number[], width: number, type: 'png' | 'jpeg') {
  const count = Math.round(film.fps * film.seconds);
  return list.map((i) => {
    const study = film.draw(i / film.fps, i / count);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    // Video needs even sides.
    canvas.height = Math.round((width * study.height) / study.width / 2) * 2;
    const look = { ...original, style: study.artStyle, grain: film.grain ?? 0 } as Look;
    prepare(study).paint(canvas, look, [], false, film.grain !== undefined && film.grain > 0);
    return canvas.toDataURL('image/' + type, 0.96).split(',')[1];
  });
}
