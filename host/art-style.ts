// Built-in painting settings contain no geometry, project paths or saved marks.
import type { Brush } from './bristles.ts';

export const septemberBend = {
  id: 'september-bend',
  name: 'September Bend',
  description: 'Layered gouache with cool shadows, warm light and directional bristle marks.',
  keywords: [
    'hand painted',
    'looks like a painting',
    'painterly',
    'painted textures',
    'visible brush strokes',
    'painted by hand',
    'brush strokes',
    'brushy',
    'brushwork',
    'dry brush',
    'bristle marks',
    'gouache',
    'plein air',
    'impressionistic',
    'storybook',
    'cozy forest',
    'painted woods',
    'painted forest',
    'autumn woods',
    'autumn forest',
    'fall colors',
    'warm sunlight',
    'dappled light',
    'cool shadows',
    'warm light',
  ],
  grain: 0.18,
  paint: { load: 0.94, dry: 0.15, mix: 0.07, variation: 0.37 },
  bristleDry: 0.34,
  // Widths are in painting coordinates, independent of the PNG resolution.
  referenceHeight: 900,
  accentWidth: 5,
  massWidth: 25,
  palette: {
    shadow: '#1d343e',
    bark: '#a85634',
    foliage: '#577874',
    water: '#305f73',
    vermilion: '#de502c',
    sunlight: '#f2c752',
    highlight: '#fff1bc',
  },
} as const;

export const coloredPencil = {
  id: 'colored-pencil',
  name: 'Colored Pencil',
  description: 'Layered pencil strokes, directional hatching and warm textured paper for Art and Motion.',
  keywords: [
    'colored pencils',
    'coloured pencil',
    'coloured pencils',
    'color pencil',
    'pencil on paper',
    'paper colored pencil',
    'colored pencil on paper',
    'coloured pencil on paper',
    'hand drawn',
    'sketchbook drawing',
    'traditional illustration',
    'pencil sketch',
    'pencil crayon',
    'paper grain',
    'pencil shading',
  ],
  grain: 0.78,
  palette: { paper: '#faf5e8', lead: '#253458' },
} as const;

export const oldKingdom = {
  id: 'old-kingdom',
  name: 'Old Kingdom',
  description:
    'Weathered fantasy cartography with engraved relief, gray-green seas and path-based terrain brushes.',
  keywords: [
    'fantasy map',
    'dark fantasy',
    'dark fantasy map',
    'fantasy maps',
    'medieval',
    'parchment',
    'cartography',
    'woodcut',
    'engraving',
    'hand drawn atlas',
    'antique map',
    'treasure map',
    'mountain range',
    'coastal contours',
  ],
  grain: 0.8,
  palette: {
    ink: '#403326',
    paper: '#fff4ce',
    forest: '#81915a',
    stone: '#c79b67',
    water: '#3a8294',
    roof: '#b34023',
  },
} as const;
export const artStyles = [septemberBend, coloredPencil, oldKingdom] as const;
export type ArtStyle = (typeof artStyles)[number]['id'];

function phrase(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\bhandpainted\b/g, 'hand painted')
    .replace(/\bbrush\s*strokes?\b/g, 'brush stroke')
    .replace(/\bcolours?\b/g, 'color')
    .replace(/\b(colors|textures|marks|shadows|forests|paintings)\b/g, (word) => word.slice(0, -1));
}

// Match whole phrases in a request. Only a complete name or keyword may select
// a preset for rendering, so a search result never silently changes a recipe.
export function findArtStyles(query = '', exact = false) {
  const text = phrase(query);
  if (!text) return query.trim() || exact ? [] : [...artStyles];
  return artStyles.filter((style) =>
    [style.name, style.id, ...style.keywords].some((key) => {
      const term = phrase(key);
      return exact ? text === term : (' ' + text + ' ').includes(' ' + term + ' ');
    }),
  );
}

export function resolveArtStyle(query: string): ArtStyle {
  const named = artStyles.find((style) => style.id === query);
  if (named) return named.id;
  const matches = findArtStyles(query, true);
  if (matches.length === 1) return matches[0].id;
  if (matches.length > 1) throw Error('Choose a style ID from ' + matches.map((s) => s.id).join(', '));
  throw Error('Unknown Sketchbook Art style. Run sketchbook art styles');
}

export function artStyle(id: unknown) {
  if (id === undefined) return;
  const style = artStyles.find((s) => s.id === id);
  if (style) return style;
  throw Error('Unknown Sketchbook Art style. Run sketchbook art styles');
}

export function styleBrush(tip: Brush['tip']): Brush {
  const { paint, bristleDry } = septemberBend;
  return { ...paint, tip, dry: tip === 'bristle' ? bristleDry : paint.dry };
}

// Keep an artist's chosen tip. For ordinary paths infer the mark from scale
// and aspect, so fine flicks and long grain lines need no semantic labels.
export function pathBrush(width: number, length: number, shortSide: number, authored?: Brush): Brush {
  if (authored) return { ...authored, ...styleBrush(authored.tip) };
  const size = (width * septemberBend.referenceHeight) / shortSide;
  if (length < width) return styleBrush('round');
  if (length > width * 7) return styleBrush('bristle');
  if (size < septemberBend.accentWidth) return styleBrush('leaf');
  return styleBrush(size > septemberBend.massWidth ? 'flat' : 'filbert');
}

// Preserve local hue while steering the value extremes toward the palette.
export function lightColor(hex: string): string {
  const rgb = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const c = rgb(hex);
  const value = (0.21 * c[0] + 0.72 * c[1] + 0.07 * c[2]) / 255;
  const { shadow, highlight } = septemberBend.palette;
  const target = rgb(value < 0.5 ? shadow : highlight);
  const weight = Math.abs(value - 0.5) * 0.48;
  return (
    '#' +
    c
      .map((v, i) =>
        Math.round(v + weight * (target[i] - v))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

export function motionStyle(query: string) {
  if (resolveArtStyle(query) !== coloredPencil.id)
    throw Error('Motion supports --style colored-pencil. Use sketchbook art for other styles.');
  return coloredPencil;
}
