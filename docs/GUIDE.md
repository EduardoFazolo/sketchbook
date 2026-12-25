# Sketchbook guide

Three commands share one painter. **Art** draws a still, **Film** paints every frame of an animation, and **Motion** poses figures and stages scenes. Sources are trusted code: TypeScript, or [Rattle](../rattle/README.md) (`.rt`, compiled by your local Rust). A baked `.sketch.json` needs neither. Each `new` command copies an editable example and never overwrites a file.

- [Write a study](#write-a-study), [paint with bristles](#paint-with-bristles), [paint with light](#paint-with-light), [check part of a picture](#check-part-of-a-picture)
- [Film](#film), [Motion](#motion)
- Styles: [September Bend](#reuse-september-bend), [Colored Pencil](#colored-pencil), [Old Kingdom maps](#old-kingdom)
- Deep dives: [books, rigs and the editor](../host/README.md), [impact and timing](IMPACT.md), [Rattle](../rattle/README.md)

## Write a study

A drawing is a TypeScript file that exports `study`. Strokes are painted in order, so later ones sit on top.

```ts
export const study = {
  title: 'Light', width: 512, height: 512, paper: '#faf2dd',
  strokes: [
    { d: 'M0 0H512V512H0Z', color: '#203945', width: 0 },
    { d: 'M64 398Q91 160 430 91', color: '#719252', width: 105, pass: 2,
      brush: { tip: 'filbert', load: 0.95, dry: 0.2, mix: 0.08, variation: 0.35 } },
  ],
};
```

| Field | Meaning |
| --- | --- |
| `d` | An SVG path in canvas units, one continuous gesture. Curves, arcs and closed shapes all work. |
| `width` | `0` fills the path. A positive number paints along it. |
| `color` | Six-digit hex. `paper` too. |
| `pass` | `1` block-in, `2` forms, `3` finish. Only used by `--pass` and `--list`. |
| `brush.tip` | `flat` `round` `filbert` `fan` `bristle` `leaf`, the [light tips](#paint-with-light) or the [map tips](#old-kingdom). |
| `brush.load` `dry` `mix` `variation` | 0 to 1. See [the controls](#paint-with-bristles). |
| `brush.clip` | An SVG boundary for light and map tips only. Keep bristle strokes inside a form with your own math. |
| `artStyle` | A preset for the whole study, such as `'colored-pencil'`. |

The file is a program, so use one. Write a camera function, a light function or a surface you can sample, and let it decide where each stroke goes and what color it is. The [gallery](../gallery) does exactly that. Use a seeded random function so the same file always gives the same picture.

## Film

`film.draw(time, phase)` returns a full study for each frame. `time` is in seconds and `phase` runs from 0 up to 1, so whole turns of `phase` make a perfect loop.

```sh
sketchbook film new kite.ts
sketchbook film kite.ts --out sheet.png
sketchbook film kite.ts --out kite.gif --width 640
sketchbook film kite.ts --from 1 --to 2 --out part.mp4
```

```ts
export const film = { fps: 24, seconds: 3, draw: (time, phase) => ({ title, width, height, paper, strokes }) };
```

Look at the sheet before a full render. Tie random values to an object's index, not to call order, or the paint flickers. `grain` adds still paper texture. Four workers paint at once. See [the kite](../examples/kite.ts), [a seamless loop](../gallery/night-hauler/night-hauler.ts) and [a film with eight shots](../gallery/cyber-chase/cyber-chase.ts).

## Motion

Use Motion for posed figures, staging and timing. For a hit, spell or explosion, the [staging guide](IMPACT.md) shows how to draw the threat, decide what resists it and compare the result with the effects hidden.

Start with a [reach](../rattle/examples/reach.rt). Edit the pose directions and key numbers, repeat a key to hold the pose, and adjust the camera track. The last line selects the frame rate and review frames. Bake once after each edit to use the same frames for checks, ink and playback.

```sh
sketchbook motion new reach.rt
sketchbook motion reach.rt --bake --out out/reach.sketch.json
clip=out/reach.sketch.json
sketchbook motion "$clip" --list
sketchbook motion "$clip" --check-scene
sketchbook motion "$clip" --test --out out/poses.png
sketchbook motion "$clip" --frame 9 --out out/contact.png
sketchbook motion export "$clip" --out out/play.html
sketchbook motion export "$clip" --out out/reach.mp4
```

A clip opens as a review sheet. `--list` reports frame count, fps, duration in seconds, review frames and shot layers. `--frame` selects one zero-based exposure. `--check-scene` probes camera movement and depth at the selected poses. Inspect floor contacts and timing in the player.

- Stage a scene with a [measured view](../host/README.md#start-a-spatial-sketch) and [board](../rattle/examples/board.rt). Use `--html --paint` for the book editor and `motion export` for clip playback.
- See the [two-guard counter](../rattle/examples/counter.rt), [weight transfer](../rattle/README.md#grounded-attacks) and [impact chart](../rattle/examples/impact.rt) for delivery, contact and reaction.

## Art

Start with a [square print](../rattle/examples/print.rt). Edit the paper and ink colors, move curves and reorder paths to change the composition. A zero width fills a path. Positive widths use the brush selected by `--medium`. No rig, camera, keys or clip are needed.

```sh
sketchbook art new print.rt
sketchbook art print.rt --bake --out out/print.sketch.json
art=out/print.sketch.json
sketchbook art "$art" --list
sketchbook art "$art" --medium Gouache --test --out out/print.png
sketchbook art "$art" --sheet --spread 65 --out out/ideas.png
sketchbook art "$art" --recipe out/ideas-01.json --out out/choice.png
sketchbook art "$art" --html --out out/edit.html
```

`--list` reports canvas size, paper, colors, path count and available media. `--test` repeats the drawing and checks identical pixels. Each sheet gives six numbered recipes. Change `--round` for another set or `--spread` from 1 to 100 to control how much changes. Reuse a recipe for the editor, still or texture. See [nib](../rattle/examples/nib.rt) for a tapered contour.

### Old Kingdom

Use this built-in **Art** style for a weathered fantasy atlas. The preset inks plain strokes and adds parchment to the whole drawing. For terrain, assign specific brushes to paths. The [editable example](../rattle/examples/atlas.rt) uses separate strokes for the sea, coastline, relief, mountains, river, trees and settlement.

```sh
sketchbook art styles "cartography"
cp "$(sketchbook root)/rattle/examples/atlas.rt" chart.rt
sketchbook art chart.rt --list
sketchbook art chart.rt --style old-kingdom --test --out out/chart.png
sketchbook art chart.rt --style "fantasy map" --html --out out/chart.html
```

The CLI lists the map tips and defaults with `--list`. The Art editor lists the same tips in the brush menu. A global `--tip` or menu choice replaces **every** positive-width stroke, including freehand lines. Choose **Style tips** to restore the authored map. To tune a single path use a Rattle brush or TypeScript study. Set `artStyle: 'old-kingdom'` or wrap the study in `book::styled`. The style and brushes survive baking and saved recipes. Motion does not use this style.

| Tip | Gesture and result |
| --- | --- |
| `forest` | Draw a line of trees or close an outline to scatter roots inside it. Crowns can overhang. Closed groves are capped at 4,096 trees. |
| `mountains`, `settlement` | Trace a ridge or a sequence of towns. A short dab places one symbol. Width sets the nominal symbol height. |
| `relief`, `sea` | Close a boundary for an area of shaded ridges or engraved currents. Open strokes build a soft band. Width controls the feature scale. |
| `river` | Draw from source to mouth. The river widens downstream. Density adds curved side branches. Draw separate paths to place tributaries precisely. |
| `coast` | Trace land with fading parallel lines. Close the path for outward contours. On an open stroke the contours fall to the left. Tight bends can overlap. |
| `engraving`, `crosshatch`, `stipple` | Lay parallel cuts, intersecting cuts or irregular dots across a band. |
| `dip-pen`, `calligraphy`, `wash`, `dry-brush` | Use a tapered nib, chisel nib, translucent color or broken pigment. |

Close one region per path with `Z` or return to within half a drawing unit of the start. Width must be positive. For example, a Rattle grove can be authored as follows.

```rust
let grove = book::brush("M20 60 L200 40 L230 160 L25 130 Z", "#596645",
                        24., "forest", 1., 0.15, 0., 0.6, 1);
let grove = book::map_brush(grove, 0.7, 0.45, 0.5);
```

The three numbers in `map_brush` match the TypeScript brush properties and the CLI controls below. Each accepts 0–1 with a map tip. The original variation control adjusts irregularity. Load controls opacity. In TypeScript you can supply a fixed SVG boundary in `brush.clip` to confine map ink to a land shape. It stays in page coordinates during distortion.

| Flag | Default | Effect |
| --- | --- | --- |
| `--density` | 0.55 | Placement frequency, tributaries, line spacing or relief frequency |
| `--perspective` | 0.6 | Vertical scale of symbols and depth of shaded relief |
| `--ink` | 0.5 | Stroke weight or shadow contrast |

For instance, try `sketchbook art chart.rt --tip engraving --density 0.7 --ink 0.4 --test --out out/cuts.png` to compare the paths. Map marks are decorative 2D art. They do not generate playable terrain, route data or automatic labels. A grain setting of zero removes the paper noise and edge wear. Square texture exports use that setting automatically and keep the drawn relief.

### Colored Pencil

Use `--style colored-pencil` for warm paper, translucent strokes, fine hatching and indigo shadows. This is a Sketchbook style for Art and Motion. It uses the colors in your drawing. To color just a spell, draw a few colored strokes or shapes behind its outlines. The finish keeps the paper fixed across frames at the same output size.

Try the [print](../rattle/examples/print.rt) and [reach](../rattle/examples/reach.rt) starters above from a project.

```sh
sketchbook art styles "pencil on paper"
sketchbook art print.rt --style colored-pencil --grain 0.6 --test --out out/pencil.png
sketchbook art print.rt --style "hand drawn" --html --out out/pencil.html
sketchbook motion reach.rt --style colored-pencil --frame 9 --test --out out/contact.png
sketchbook motion export reach.rt --style colored-pencil --out out/reach.mp4
```

- **Art** uses the preset for source paths and freehand lines. Pressure changes the width of the lead. Drawing over a stroke deepens the color. Change the paper texture with `--grain` from 0 to 1 (default 0.78). Mesh textures omit paper grain and retain the hatching. An explicit `--tip` or `--medium` replaces the pencil tip while keeping the finish. Select **Art style → Colored Pencil** in the editor or save the ID in a recipe, a baked study, `book::styled` or a TypeScript study's `artStyle`.
- **Motion** uses a finish on the composed drawing. The editor and saved recipes use the appended **Colored Pencil** finish (level 5). `--style colored-pencil` and `--level colored-pencil` select the same finish for book renders. Use one flag at a time. Apply it when rendering, after baking. Review marks stay on top. Motion uses fixed grain. For Rattle clip export to HTML or MP4, pass `--style colored-pencil` to the export command. If supplied, `--finish` draws first. September Bend remains Art-only.
- `--test` checks identical pixels on replay. Keep frame size constant for animated work. Paper texture is screen-space and does not move with a camera or model.

### Reuse September Bend

Search the presets in plain words with `sketchbook art styles "visible brushstrokes"`. Each result lists the phrases you can use with `--style`, including `"hand painted"`, `"storybook"` and `"autumn forest"`. A keyword must identify one preset. Sketchbook stores its ID in recipes and baked studies.

`september-bend` is a built-in Sketchbook Art style. Use it from any project without copying a painting, installing a style or supplying a reference image.

```sh
sketchbook art styles
sketchbook art print.rt --style september-bend --out out/painting.png
sketchbook art print.rt --style september-bend --texture --out paint-texture.png
```

To keep the style with an artwork, use `--style september-bend --bake --out out/paint.sketch.json`. Subsequent renders of that file inherit the style. In Rattle, wrap the study with `book::styled(drawing, "september-bend")`. A TypeScript study can set `artStyle: 'september-bend'`. The HTML editor's **Art style** selector and numbered recipes also retain the selection. A saved recipe takes precedence over the study default. An explicit CLI style takes precedence over both.

The preset keeps the subject and stroke directions you draw. It picks tips for plain lines according to width and length, nudges darks toward cool blue and lights toward warm cream, and adds broad filbert marks then finer bristles inside flat fills. If every positive-width stroke already has a brush, it preserves the artist's tip choices, colors and block-in and applies the preset's paint settings. New freehand marks use a filbert. The `styles` command prints the palette and settings. Use `--tip`, `--scumble` or `--grain` to override individual choices.

### Check part of a picture

`--crop x,y,width,height` renders one area of a still. Use the same canvas units as the paths. `--list` reports the canvas size.

```sh
sketchbook art print.rt --width 400 --out out/small.png
sketchbook art print.rt --crop 0,0,128,128 --out out/corner.png
sketchbook art print.rt --crop 0,0,128,128 --width 2048 --out out/close.png
```

`--width` still sets the size of the whole picture, so raising it zooms into the crop. The result has the same pixels as that area of the full still at the same width. Strokes that cannot reach the area are skipped. A brush that picks up color with `mix` also keeps the strokes beneath its starting point.

Cropping saves painting time. Code in a TypeScript study still runs in full, once per command. Distorted, posed or abstracted strokes are always painted. `--crop` works in Art for one PNG at a time, with `--recipe`, `--style`, `--pass` and `--test`. It does not combine with `--html`, `--sheet`, `--texture`, `--list` or `--bake`. To verify a crop, add `--test` or compare it with the same area of a full render.

### Paint with bristles

`sketchbook art <file> --list` reports fills, strokes per tip and counts for each pass. Use `--pass 1` for the block-in, `--pass 2` to include the main forms and `--pass 3` for the finished work. These select marks in the original drawing order. Untagged paths belong to pass 1.

```sh
sketchbook art "$art" --tip filbert --load 0.9 --dry 0.35 --mix 0.1 --variation 0.4 --grain 0.2 --test --out out/brush.png
sketchbook art "$art" --scumble 14 --grain 0 --out out/broken-color.png
```

The first command replaces the tips of positive-width strokes. For a study made of flat fills, the second command paints short strokes inside each contour. `--scumble` sets their width in canvas units (1–512). Their direction follows the nearest sampled edge. Choose a width close to the size of the forms you want to suggest. Tiny forms retain the base color. The default scumble uses a dry bristle tip. Use `--tip` to change it.

Use `flat` for broad planes, `round` for full rounded ends, `filbert` for a softer oval end, `fan` for splayed tufts, `bristle` for streaks and `leaf` for tapered dabs. The HTML editor offers the same tips in the brush menu. Choose **Source tips** to restore a study's individual brushes or choose a medium to override them.

| Control | Range | Effect |
|---|---|---|
| `--load` | 0–1 | More pigment covers a longer distance. Zero lays down no paint. |
| `--dry` | 0–1 | Separates bristles and breaks the edge as paint runs out. |
| `--mix` | 0–1 | Picks up the underlying color at the start and carries it along the stroke. |
| `--variation` | 0–1 | Varies lightness and warmth between strokes and across tufts. |
| `--grain` | 0–1 | Sets paper texture independently. Texture export always skips paper grain. |

For local control, mix paths and brushes in the same Rattle study. The arguments after the tip are load, dryness, pickup, variation and pass. The optional density profile in `tufts` has 2–64 entries between 0 and 1 running across the brush. Zero leaves a gap.

```rust
fn main() {
    let strokes = [
        book::path("M0 0H512V512H0Z", "#203945", 0., ""),
        book::brush("M64 398Q91 160 430 91", "#719252", 105., "filbert", 0.95, 0.2, 0.08, 0.35, 2),
        book::tufts(book::path("M115 305Q187 162 365 123", "#efc76f", 42., ""),
            "flat", 0.86, 0.4, 0.06, 0.4, 3, &[1., 0.3, 0., 0.8, 1., 0., 0.4]),
    ];
    println!("{}", book::study("Light", 512, 512, "#faf2dd", &strokes, None));
}
```

### Paint with light

Four tips fade out at the edges. Use them over flat fills and bristle marks for night scenes, fog, haloes and still water. They work in Art from Rattle, TypeScript studies, the CLI `--tip` flag and the HTML editor. Motion does not use brush tips.

```sh
cp "$(sketchbook root)/rattle/examples/moonwater.rt" water.rt
sketchbook art water.rt --list
sketchbook art water.rt --grain .1 --test --out out/water.png
```

| Tip | Gesture and result |
| --- | --- |
| `glow` | Adds light to what is underneath. A short dab makes a halo and a long stroke makes a neon line. Width is the full diameter of the falloff. |
| `mist` | Lays soft opaque color. Use wide strokes for gradients and fog, or dark colors for soft shadow. |
| `glitter` | Scatters specks and four-point glints. An open stroke makes a drifting band. Close the path to fill an area, where width sets the spacing. |
| `ripple` | Scatters level lens-shaped marks. Close the path to fill a sheet of water with marks that grow toward the bottom edge. |

- **Load** sets brightness for `glow`, opacity for `mist` and the number of marks for the other two.
- **Dryness** tightens a glow or mist into its core, leaves glitter as fine dust with fewer glints and thins a ripple.
- **Variation** changes the strength along a glow, adds pastel tints to glitter and shifts the tone of ripples.
- Set `brush.clip` in a TypeScript study to an SVG boundary to shade inside a shape. The boundary stays in page coordinates during distortion.

Glow and glitter use screen blending, so they show on dark or midtone paint and disappear on white. Overlapping glows add up. Start near 0.2 load for a wide halo. An area is capped at 6,000 specks or ripples per stroke. Faint wide gradients can band in 8-bit color, which a little `--grain` hides. An Art render stops after 300 seconds, and `--test` draws the picture twice within that limit.

```rust
let halo = book::brush("M256 150l1 0", "#ffb8e6", 300., "glow", 0.35, 0.2, 0., 0.1, 2);
let dust = book::brush("M40 300Q256 180 480 320", "#ffffff", 90., "glitter", 0.8, 0.3, 0., 0.7, 3);
let sea = book::brush("M0 300H512V512H0Z", "#8fa8f0", 26., "ripple", 0.7, 0.4, 0., 0.6, 3);
```

### Put art on a mesh

```sh
sketchbook art "$art" --texture --test --width 1024 --out print-texture.png
```

This writes one PNG with the paper color and brush marks, without the paper grain. Use a square canvas and 128, 256, 512 or 1024 pixels per side (default 1024). Map the face once over UV 0 to 1 and check orientation and lighting on the real surface. The JSON result also carries a `material` object for openMOG scenes.

## Setup and other entries

`sketchbook <file>` opens layered books, `--study` opens rigged studies and `sketchbook export` renders clips. The [host guide](../host/README.md) covers books, palette variations, rigs and handoffs.

Paths resolve from the current folder. `.rt` sources run locally with rustc and a limited sandbox on macOS. Only run sources you trust. Baked files draw without a compiler. `.mp4`, `.gif` and film sheets need FFmpeg. Set `SKETCHBOOK_DEBUG=1` for full stack traces and `SKETCHBOOK_BUN` to choose a Bun binary.
