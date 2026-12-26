// Combo Plank: one frame of a street skating score attack, eight tricks deep and leaning too far back.
//   sketchbook art combo-plank.ts --width 1920 --grain 0.3 --test --out combo-plank.png
import { hud } from './hud.ts';
import { paper, strokes } from './kit.ts';
import { scene } from './scene.ts';
scene();
hud();
export const study = { title: 'Combo Plank', width: 1920, height: 1080, paper, strokes };
