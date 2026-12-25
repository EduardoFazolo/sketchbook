// Local drawing context for a trusted Sketchbook bundle. The interactive HTML
// player still uses the browser's own Canvas and SVG implementations.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createCanvas, Path2D, ImageData, DOMMatrix } from '@napi-rs/canvas';
import { svgPathProperties } from 'svg-path-properties';

Object.assign(globalThis, {
  Path2D, ImageData, DOMMatrix,
  document: {
    createElement(tag: string) {
      if (tag !== 'canvas') throw Error('Unsupported drawing element ' + tag);
      return createCanvas(300, 150);
    },
    createElementNS(ns: string, tag: string) {
      if (ns !== 'http://www.w3.org/2000/svg' || tag !== 'path') throw Error('Expected an SVG path');
      let curve: InstanceType<typeof svgPathProperties>;
      return {
        setAttribute(name: string, value: string) {
          if (name !== 'd') throw Error('Unsupported path attribute ' + name);
          curve = new svgPathProperties(value);
        },
        getTotalLength: () => curve.getTotalLength(),
        getPointAtLength: (s: number) => curve.getPointAtLength(s),
      };
    },
  },
});
// Drawing data that the caller already computed, so authored code runs once.
if (process.argv[3]) Object.assign(globalThis, { sketchbookData: JSON.parse(readFileSync(process.argv[3], 'utf8')) });
const draw = await import(pathToFileURL(process.argv[2]).href);
process.stdout.write(JSON.stringify({ result: await draw.default() }));
