import { handoff } from './handoff.ts';
import { studyLabel, type Mode, type SavedBook } from './studies.ts';
import { paint, levels, type Book, type Recipe } from './paint.ts';
export function main(
  book: Book,
  recipe: Recipe,
  width: number,
  sheet: boolean,
  test: boolean,
  variants: Recipe[],
  options: {
    layer?: string;
    mode: Mode;
    focus: string;
    handoff?: boolean;
    saved?: SavedBook;
    overrideLevel?: boolean;
  },
) {
  const start = performance.now();
  const items = variants.length
    ? [recipe, ...variants]
    : sheet
      ? book.shots.map((s) => {
          const saved = options.saved?.shots.find((r) => r.shot === s.id);
          return saved
            ? { ...saved, level: options.overrideLevel ? recipe.level : saved.level }
            : { ...recipe, shot: s.id };
        })
      : [recipe];
  const cols = Math.min(2, items.length),
    rows = Math.ceil(items.length / cols);
  if ((width + 14) * cols * rows * ((width * book.height) / book.width + 47) > 12000000)
    throw Error('Reduce sheet width or split the book');
  const label = (i: number) =>
    variants.length
      ? i
        ? String.fromCharCode(64 + i) + '    ' + studyLabel(items[i], options.mode, options.layer!)
        : 'Source'
      : String(i + 1).padStart(2, '0') + '    ' + book.shots[i].title;
  const panels = items.map((r) => paint(book, r, width));
  let canvas = panels[0].canvas;
  if (test) {
    const again = paint(book, recipe, width);
    const original = panels[items.findIndex((i) => i.shot === recipe.shot)].canvas;
    if (original.toDataURL() !== again.canvas.toDataURL()) throw Error('Unstable replay');
  }
  if (sheet || variants.length) {
    const h = canvas.height,
      gap = 14;
    canvas = document.createElement('canvas');
    canvas.width = cols * (width + gap) + gap;
    canvas.height = rows * (h + gap + 33) + gap;
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#f7f3e9';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = '#313333';
    g.font = '16px Georgia';
    panels.forEach((p, i) => {
      const x = gap + (i % cols) * (width + gap),
        y = gap + Math.floor(i / cols) * (h + gap + 33);
      g.drawImage(p.canvas, x, y);
      g.fillText(label(i), x + 1, y + h + 23);
    });
    if (cols === 2 && items.length % 2) {
      g.font = 'italic 42px Georgia';
      g.fillText(book.title, width + 3 * gap, canvas.height - h / 2 - 45);
      g.font = '14px monospace';
      g.fillText(
        (new Set(items.map((i) => i.level)).size > 1 ? 'MIXED' : levels[recipe.level].toUpperCase()) +
          '   /   ' +
          items.length +
          ' STUDIES',
        width + 3 * gap,
        canvas.height - h / 2 - 8,
      );
    }
  }
  const ms = Math.round(performance.now() - start);
  return {
    ms,
    plan: options.handoff ? handoff(book, recipe, options.focus, canvas) : undefined,
    level: levels[recipe.level],
    panels: panels.map(({ canvas, ...p }, i) => ({ id: variants.length ? label(i) : items[i].shot, ...p })),
    png: canvas.toDataURL('image/png'),
  };
}
