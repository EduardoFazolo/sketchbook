import { artStyle, type ArtStyle } from './art-style.ts';
import { checkBrush, type Brush } from './bristles.ts';
import { checkCue, type Cue } from './motion.ts';
import { checkPose, type Rig, type Pose } from './rig.ts';
import { media, validateMarks, type Mark } from './marks.ts';
import { stream } from './model.ts';

export type BrushStudy = {
  artStyle?: ArtStyle;
  title: string;
  width: number;
  height: number;
  paper: string;
  rig?: Rig;
  forms?: string[];
  strokes: {
    brush?: Brush;
    pass?: number;
    part?: string;
    d: string;
    color: string;
    width: number;
    keep?: boolean;
    forms?: number[];
    fixed?: boolean;
  }[];
};
export const limits = {
  size: [20, 320],
  smoothing: [0, 100],
  dynamics: [0, 100],
  fills: [0, 100],
  hue: [0, 359],
  harmony: [0, 100],
  bend: [-100, 100],
  twist: [-100, 100],
  abstraction: [0, 100],
  detail: [0, 100],
  bleed: [0, 100],
  chaos: [0, 100],
} as const;
export type Dial = keyof typeof limits;
export const dials = Object.keys(limits) as Dial[];
export type Look = Record<Dial, number> & {
  style?: ArtStyle;
  // Omitted uses authored tips. Null selects the legacy medium for every line.
  brush?: Brush | null;
  grain?: number;
  scumble?: number;
  pass?: number;
  medium: Mark['medium'];
  seed: number;
  form: number;
  color: string;
  night: boolean;
};
export type Drawing = {
  format: 'sketchbook/study/1';
  study: string;
  look: Look;
  pose?: Pose;
  cue?: Cue;
  marks: Mark[];
};
export const original: Look = {
  medium: 'Ink',
  size: 115,
  smoothing: 64,
  dynamics: 80,
  fills: 100,
  color: '',
  seed: 0,
  form: 0,
  hue: 0,
  harmony: 0,
  night: false,
  bend: 0,
  twist: 0,
  abstraction: 0,
  detail: 100,
  bleed: 0,
  chaos: 0,
};

export function toolLabel(study: BrushStudy, look: Look) {
  if (look.brush) return look.brush.tip;
  if (look.style && look.brush === undefined) return 'Style tips';
  return look.brush === undefined && study.strokes.some((s) => s.brush) ? 'Source tips' : look.medium;
}

export function validateDrawing(study: BrushStudy, drawing: Drawing) {
  const l = drawing?.look;
  if (
    drawing?.format !== 'sketchbook/study/1' ||
    drawing.study !== study.title ||
    !l ||
    !media.includes(l.medium) ||
    typeof l.night !== 'boolean' ||
    typeof l.color !== 'string' ||
    (l.color !== '' && !/^#[0-9a-f]{6}$/i.test(l.color)) ||
    !Number.isSafeInteger(l.seed) ||
    l.seed < 0 ||
    !Number.isInteger(l.form) ||
    l.form < 0 ||
    l.form >= (study.forms?.length ?? 1) ||
    dials.some((k) => !Number.isInteger(l[k]) || l[k] < limits[k][0] || l[k] > limits[k][1]) ||
    !Array.isArray(drawing.marks)
  )
    throw Error('Invalid recipe or wrong study');
  if (drawing.pose !== undefined) checkPose(study.rig, drawing.pose);
  if (drawing.cue !== undefined) checkCue(study.rig, drawing.cue, drawing.pose);
  artStyle(l.style);
  if (l.brush != null) checkBrush(l.brush);
  if (l.scumble !== undefined && !(Number.isFinite(l.scumble) && l.scumble >= 1 && l.scumble <= 512))
    throw Error('Expected scumble width in 1..512');
  if (l.grain !== undefined && !(Number.isFinite(l.grain) && l.grain >= 0 && l.grain <= 1))
    throw Error('Expected paper grain in 0..1');
  if (l.pass !== undefined && ![1, 2, 3].includes(l.pass)) throw Error('Expected painting pass 1, 2 or 3');
  validateMarks(drawing.marks);
  return drawing;
}

// Stratify a batch across the color wheel and brush rack. Turning down the
// spread keeps more of the parent, including the deformation and line character.
export function branch(parent: Look, round: number, spread = 85, forms = 1) {
  if (!Number.isSafeInteger(forms) || forms < 1) throw Error('Expected at least one form');
  if (!Number.isSafeInteger(round) || round < 0 || !Number.isInteger(spread) || spread < 1 || spread > 100)
    throw Error('Expected a nonnegative round and spread 1–100');
  const palette = stream('palette/' + parent.seed + '/' + round);
  const shift = round === 0 ? 0 : palette() * 360;
  const rand = stream('family/' + parent.seed + '/' + round);
  const brushes = media.filter((m) => m !== parent.medium);
  for (let i = brushes.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [brushes[i], brushes[j]] = [brushes[j], brushes[i]];
  }
  const amount = spread / 100;
  const between = (lo: number, hi: number) => lo + (hi - lo) * rand();
  return Array.from({ length: 6 }, (_, i) => {
    const child = { ...parent, seed: Math.floor(rand() * 0x7fffffff) };
    const mix = (key: Dial, target: number) => {
      child[key] = Math.round(parent[key] + (target - parent[key]) * amount) || 0;
    };
    if (i < Math.floor(6 * amount)) child.form = (parent.form + i + 1 + round) % forms;
    child.medium = i < Math.ceil(6 * amount) ? brushes[i] : parent.medium;
    const angle = (i % 2 ? 1 : -1) * (Math.floor(i / 2) * 61 + between(18, 58));
    child.hue = (parent.hue + Math.round((((angle + shift + 540) % 360) - 180) * amount) + 360) % 360;
    mix('harmony', i === 2 ? 100 : palette() * 82);
    if (amount > 0.5 && (i === 1 || i === 4)) child.night = !parent.night;
    const heavy = ['Wet-on-wet', 'Impasto', 'Gouache', 'Pastel'].includes(child.medium);
    mix('size', heavy ? between(55, 128) : between(84, 192));
    mix('smoothing', between(8, 98));
    mix('dynamics', between(30, 100));
    mix('fills', i === 2 ? between(10, 40) : between(78, 100));
    mix('bend', (i % 2 ? -1 : 1) * between(30, 100));
    mix('twist', between(-100, 100));
    mix('abstraction', i === 3 ? 100 : between(0, 66));
    mix('detail', between(23, 100));
    mix('bleed', between(0, 84));
    mix('chaos', i === 5 ? 100 : between(5, 62));
    return child;
  });
}

// Rotate the inks together, keeping their relationship to the paper. Night
// reverses the value scale and gives neutral paper a complementary cool tint.
export function pigment(hex: string, look: Look) {
  if (!look.hue && !look.night && !look.harmony) return hex;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const top = Math.max(r, g, b),
    low = Math.min(r, g, b),
    range = top - low;
  const h =
    range === 0
      ? 0
      : 60 * (top === r ? (g - b) / range : top === g ? 2 + (b - r) / range : 4 + (r - g) / range);
  let l = (low + top) / 2;
  let s = range === 0 ? 0 : range / (1 - Math.abs(2 * l - 1));
  // Pull distant pigments toward the primary hue for an analogous palette.
  const harmony = look.harmony / 100;
  let hue = h + look.hue + (((20 - h + 540) % 360) - 180) * harmony;
  s *= 1 - harmony * 0.48;
  l = Math.max(0.02, Math.min(0.98, l + (l - 0.5) * harmony * 0.17));
  if (look.night) {
    l = 0.07 + 0.88 * (1 - l);
    if (l < 0.24 || l > 0.79) {
      hue += 180;
      s = Math.max(0.36, s * 0.7);
    }
  }
  // Keep maximum chroma for the source warm pigments. Large hue
  // excursions soften highly saturated primaries into printing inks.
  s *= 1 - 0.39 * Math.abs(Math.sin((look.hue * Math.PI) / 360));
  return (
    '#' +
    [0, 8, 4]
      .map((n) => {
        const k = (n + hue / 30 + 12) % 12;
        const v = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
        return Math.round(v * 255)
          .toString(16)
          .padStart(2, '0');
      })
      .join('')
  );
}

// The whole sheet shares one smooth field. Contours and their underlying
// pigment shapes meet even when the arc of the subject changes dramatically.
export function flow(study: BrushStudy, look: Look) {
  const { width: w, height: h } = study;
  const phase = stream('flow/' + look.seed)() * 2 * Math.PI;
  return (x: number, y: number): [number, number] => {
    const u = x / w,
      v = y / h;
    const sx = Math.sin(Math.PI * u),
      sy = Math.sin(Math.PI * v);
    const f = look.chaos * 0.00023;
    return [
      x + w * sx * (look.twist * 0.00105 * Math.sin(v * Math.PI * 2) + f * Math.sin(v * 16 + phase + u * 3)),
      y + h * sy * (look.bend * 0.00105 * Math.cos(u * Math.PI * 2) + f * Math.cos(u * 14 - phase + v * 4)),
    ];
  };
}
