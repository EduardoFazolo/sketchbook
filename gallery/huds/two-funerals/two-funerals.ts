import { type P, strokes, place, W, H } from './pen.ts';
import { PAPER } from './ink.ts';
import { sky, field, grave, impact, foreground } from './field.ts';
import { TIP, kingBody, kingReach, sword } from './king.ts';
import { sexton } from './sexton.ts';
import { hud } from './hud.ts';

sky(); field();
// The king is drawn at his own size, then set back until the sky over his crown belongs to the procession.
const start = strokes.length, K = 0.9, DX = 34, wound: P = [1156, 596];
kingBody(); grave(); kingReach(); sword(); impact();
place(start, TIP, K, DX);
sexton(); foreground();
hud([TIP[0] + (wound[0] - TIP[0]) * K + DX, TIP[1] + (wound[1] - TIP[1]) * K]);
export const study = { title: 'Two Funerals', width: W, height: H, paper: PAPER, strokes };
