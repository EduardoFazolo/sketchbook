---
name: sketchbook
description: Draw finished stills and animation by writing strokes in code. Use for illustration, concept art, posters, type, fashion plates, maps, textures, storyboards, GIFs and short films, whenever a picture should be made from scratch and stay editable, without an image model.
---

# Sketchbook

You write a file that exports strokes. Sketchbook paints it. Run `sketchbook doctor` first. If the command is missing, clone https://github.com/EduardoFazolo/sketchbook, then `npm install && npm link`.

```sh
sketchbook art new art.ts                       # commented starter
sketchbook art art.ts --width 600 --out a.png   # small and fast
sketchbook art art.ts --crop 0,0,300,300 --width 1800 --out corner.png
sketchbook art art.ts --width 2400 --test --out final.png
sketchbook film new loop.ts                     # animation, exports film = { fps, seconds, draw }
sketchbook film loop.ts --out sheet.png         # twelve moments, before any full render
```

Flags: `sketchbook art --help`. Fields, brushes and limits: `$(sketchbook root)/docs/GUIDE.md`. Finished sources: `$(sketchbook root)/gallery`.

## Method

1. **Decide the picture in one sentence.** Something is happening, and one thing in it is unexpected. "A castle on a hill" is a place. "She hauls the night over the city like laundry" is a picture.
2. **Write the machinery before the marks.** A camera function that turns metres into canvas points, one light direction, a seeded random function. The strongest gallery pieces all start this way.
3. **Block in** with big fills and wide flat strokes, three to five values. Render at 600 px and look at it. If it does not read at that size, no detail will save it.
4. **Paint forms.** Run strokes along the surface and choose color from the light, not from a list. Many thin strokes with small color shifts look painted. Large flat areas look like clip art.
5. **Spend detail in one place.** Sharpest edges and strongest contrast where the eye should land. Leave the rest loose.
6. **Look, then fix the biggest problem.** Open the PNG after every pass. Zoom with `--crop` on faces, hands and contacts.
7. **Finish** at full width with `--test`.

## What goes wrong

- **Everything the same size.** Mix wide strokes and hairlines. Overlap foreground, subject and background.
- **Floating things.** Give every object a contact point and a shadow with the same light.
- **Flicker.** In a film, take random values from an object's index with a hash. A shared random stream changes with every frame.
- **`clip` on a bristle brush** is refused. It works on light and map tips. Keep other strokes inside a form with math.
- **Glow on white** is invisible. Light tips need dark or midtone paint under them.
- **Slow renders.** Draw small while you work. A still stops after 300 seconds.
- **Copying the gallery.** Learn the technique and bring your own subject, palette and format.

## Handing it over

Give the finished PNG and keep the source next to it. `--html` writes one offline page where a person can restyle and redraw it. `--sheet` writes six variations with a saved recipe each, useful when someone asks for options.
