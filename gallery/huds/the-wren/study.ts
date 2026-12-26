// The Wren. The screen of a deep-sea game, seen from the seat of a one-man submarine.
// Nothing floats over the picture: the readings are needles, number wheels, paper, wax pencil and a piece of string.
// The string is tied from wall to wall. The deeper the boat, the more the sea squeezes the hull and the more it sags.
import { H, W, strokes } from './kit.ts';
import { cabin, finish, glass } from './cabin.ts';
import { instruments } from './instruments.ts';
import { sea } from './sea.ts';

sea();
glass();
cabin();
instruments();
finish();

export const study = { title: 'The Wren', width: W, height: H, paper: '#0a0c10', strokes };
