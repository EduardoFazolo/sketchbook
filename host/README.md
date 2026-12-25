# Sketchbook editor and TypeScript book API

For a still picture or a painted film, start with the [guide](../docs/GUIDE.md). [Author in Rattle](../rattle/README.md) with the same CLI. Pass a trusted `.rt` file for a live generator or a `.sketch.json` file for compiler-free review. See the [motion example](../rattle/examples/reach.rt) for native keys, in-betweens and a continuous camera.

Sketchbook draws 2D concept boards. Start with Rattle or use the TypeScript drawing API below. The interactive HTML editor supports comparing compositions, moving layers, changing medium and saving a shot recipe or the edited book. Still images and video frames use a local Canvas worker. Run `npm install` in the Sketchbook folder. MP4 export also requires FFmpeg. Run only trusted books and finish modules.

For **new scene sketches**, start with the [shared camera and floor plan](#start-a-spatial-sketch). Run `sketchbook <book.rt> --check-scene` during blocking and on the final selection.

For action studies, see [Drawing the instant of force](IMPACT.md) for research, six key drawings, timing controls and the 3D handoff.

## Block an action with mannequins

For an opt-in motion study use [the reusable figure](mannequin/README.md). Author joint directions or wrist and ankle targets once, then orbit the pose, check contact points or switch to gesture and outline passes without redrawing it.

## The short loop

The names below come from an example book. Use your own.

```sh
book=book.ts
dir=out/example
sketchbook "$book" --list
sketchbook "$book" --shot approach --vary ship --mode design --width 480 --out "$dir/ship.png"
sketchbook "$book" --recipe "$dir/ship-E.json" --vary port --mode design --width 480 --out "$dir/harbors.png"
sketchbook "$book" --recipe "$dir/harbors-B.json" --sheet --carry ship,port --width 480 --out "$dir/sequence.png"
sketchbook "$book" --recipe "$dir/sequence.book.json" --html --width 1040 --out "$dir/instruments.html"
sketchbook "$book" --recipe "$dir/sequence.book.json" --shot approach --layout-only --focus ship --out "$dir/moon.png"
```

Each study writes the source plus five labeled choices on one PNG and saves matching A–E JSON recipes. Choose one, pass it into the next study and vary another layer. Change `--round 0` to `--round 1` for another reproducible batch. Give batches different output names to keep their files. The default mode on the command line is `mix`. The viewer starts with design studies when available.

| Mode | What changes |
|---|---|
| design | The selected layer’s drawing and random seed. Five families in the demo for each of ship, port, ridge, clouds and the first shot’s headland. |
| silhouette | New abstract shapes generated from a spine, mirrored or asymmetric lobes and interior marks. Available on layers with a blot instrument. |
| seed | Only the stream for the selected drawing. A drawing that ignores its stream stays identical. |
| placement | Layer position, scale and rotation. The selected drawing and seed stay fixed. |
| palette | Color mapping only. Works with color finishes and named palettes. |
| camera | Five crops centered near the selected pivot. The whole stack moves together. |
| viewpoint | Five camera positions or angles for a measured shot. All layers using the shared view redraw together. |
| mix | Combine design, placement, seed and palette changes. |

Use a trusted book. It runs as code on the host and in the renderer. The viewer bundles the drawing code into one offline HTML file. Rebuild after source changes. The project owns its art and output folder. The generic engine does not import the example.

## Start a spatial sketch

For a sketch that will guide modeling, set the eye height, sight line and vertical field of view first. Mark the floor contacts, openings and major silhouettes before painting details. Give the shot a `perspective` layout and use the fourth argument of each layer's draw function. This example draws a row of posts one metre apart.

```ts
import { sight, type Shot } from './paint.ts'
const street: Shot = {
  id: 'street', title: 'Crossing',
  perspective: {
    camera: sight([0, 1.6, 2], [0, 1, -4], 55),
    limits: { x: [-0.4, 0.4], yaw: [-15, 15], pitch: [-15, 0] },
    blocks: [{ name: 'Post', layer: 'rail', min: [1, 0, 0], max: [1.1, 0.1, 1.2] }]
  },
  layers: [{ id: 'rail', draw(g, _random, _detail, p) {
    if (!p) throw Error('This sketch needs a measured view')
    g.beginPath()
    for (let i = 0; i < 8; i++) {
      g.moveTo(...p.at(1, -i, 0))
      g.lineTo(...p.at(1, -i, 1.2))
    }
    g.stroke()
  }}]
}
```

- `sight(pos, look, vfov)` accepts camera vectors in metres, ordered **[x, y, z]** with Y up. Angles are degrees. Drafting marks and block bounds use **[x, z, height]**. Set limits to the range your artwork covers. X and Z stay fixed until you give them travel.
- `p.at(x,z,height)` returns a point on the page. Use `p.plane(origin,u,v)` for a wall or patterned surface. Use `p.clip(polygon)` or `p.clip([a,b],false)` for shapes crossing the eye plane. `p.ground(u,v,height)` recovers a position on a horizontal surface or returns null when the ray misses.
- In **Perspective**, try the vanishing lines, floor grid, blocking and **5 angles**. In **Paint**, use the perspective ruler to constrain new strokes. Older flat shots get one-, two- and three-point guides. Their existing ink stays fixed. Freehand annotations and screen edits also stay in page coordinates. Paint hidden surfaces and order overlapping layers explicitly.
- Use `--list` to inspect the book, `--vary rail --mode viewpoint` for angle studies and `--handoff` to save the camera, crop and block bounds. For comparison, `--html --reference frame.png` embeds a fixed reference in the viewer only. The PNG export contains only the drawing.

### Verify a scene

Run `--check-scene` to check every shot. Use `--shot id` for one scene in a mixed book, or `--recipe path` for the selected designs, visibility and edits. The command reports each shot and exits unsuccessfully if any fail. The same check runs on **Export 3D brief** and `--handoff`. The brief records the two camera settings, layers checked, projected distance range and overlay reasons under `sceneCheck`.

For each visible layer the check samples the drawing at the chosen camera, moves the camera within its allowed range and repeats the original. It requires calls to the shared projection, a pixel change when the camera moves, stable replay and at least two plan distances across the scene. It excludes paint annotations, hidden layers and deliberate overlays such as `screenSpace: 'Subtitle in the lower margin'`. An overlay cannot own a measured block. Use `--layout-only` or **Export 2D layout** for a flat drawing.

Inspect a second angle before modeling. The test catches fixed layers and ignored coordinates. It cannot establish that every object within a moving layer sits on the right surface, has the intended scale or occludes its neighbors correctly.

## Human and agent review

- Choose **Design** and a layer and compare the small panels. Each click keeps the other choices available. Recompose by dragging or changing scale and angle. Reset layer restores the authored plate. Changing the medium redraws the current shot. Graphite and Values ignore palettes. Fine keeps narrow details. Oil builds up coarse strokes and adds smaller strokes at edges.
- **Use this design in all shots** copies the selected layer’s design and seed to compatible layer IDs. Every shot keeps its own placement, visibility, palette, camera, notes and paint. Undo reverses a whole batch. On the command line, apply one or several selected layers with `--recipe chosen.json --sheet --carry ship,port`. This writes a sheet and a reusable `.book.json`.
- **Paint** directly on the frame. Choose a mark, color and size. Stylus pressure is recorded when available. Paint sits above the finish in frame coordinates, so annotations stay fixed through changes in framing. Clear paint removes the current shot’s strokes. Undo restores them.
- **Frame** shows thirds and a 5% inset. Adjust the crop or choose five framings. The quietest cell measures the share of low-contrast pixels in each of nine regions. The strongest contrast uses mean local brightness differences. Inspect the picture to judge hierarchy. These measurements are proxies.
- **Pin note** stores a point, layer and text. Save shot stores one recipe. Save book stores all edited shots and the selected shot. Load accepts a shot, book or handoff. Unsaved edits last for the session. PNG contains only the artwork.
- **File & export → Export 3D brief** or `--handoff --focus ship` returns a JSON plan with the recipe, design names, streams, transforms, visible bounds, centroids, edge and occlusion warnings, value distribution and instructions by department. The CLI writes the matching PNG. Use the JSON directly as a new `--recipe`. Layer coverage comes from alpha masks at up to 240 pixels per side. It excludes final paint marks. The finished frame supplies contrast and tone measurements. For flat shots, choose distances, light placement and lens during blocking. Measured shots also export their camera and authored bounds. Check the warnings for any layers moved by hand.
- The CLI reports per-layer draw submission times, a five-bin dark-to-light histogram of the underlying composition and panel time in milliseconds. Add `--test` to compare two PNG encodings of the selected shot in one session.

## Happy accidents

A study starts from editable paths. Pick a thumbnail to see the full drawing, change any setting and choose **Make 6 from this**. Subtle keeps most of the current design. Wild explores a wider range of shapes, brushwork and colors. **Parent** shows the starting point for the current six. **Back** restores the previous round and its selected drawing. **Original** resets the look while keeping your lines.

**Keep** stores a snapshot with your freehand lines for this session. Clicking a kept drawing opens it as a new parent. For a permanent copy, open **Recipe**, copy the JSON and save it in a file. To restore it, open the same study and paste the JSON into **Recipe** or use the CLI. Reloading clears the session. A recipe stores one look and the raw drawing, excluding navigation history, visibility toggles and favorites.

### Generate and branch from the command line

```sh
fox=fox.ts
dir=out/example
sketchbook "$fox" --study --html --out "$dir/accidents.html"
sketchbook "$fox" --study --sheet --batches 4 --width 300 --test --out "$dir/fox-studies.png"
sketchbook "$fox" --study --recipe "$dir/fox-studies-02.json" --test --out "$dir/fox-moon.png"
sketchbook "$fox" --study --recipe "$dir/fox-studies-02.json" --sheet --spread 22 --round 1 --out "$dir/descendants.png"
sketchbook koi.ts --study --html --out "$dir/koi.html"
```

Each sheet has six drawings per batch with numbered JSON files alongside. Use a new output name to keep earlier batches. Round 0 starts the first batch. Choose 1–8 batches and a spread of 1–100. The viewer offers 22, 52, 85 and 100. An exported recipe can also seed a new interactive HTML page with `--recipe file.json --html`. The test option compares PNG encodings after a second render on the same machine.

### Author a study

A project module exports a named `study` matching `BrushStudy` in [accidents.ts](accidents.ts). Supply a title, dimensions, six-digit hex paper color and ordered strokes. Each has an SVG path string `d`, hex color and width. Use one continuous gesture per entry. Width zero fills a shape. The viewer samples the curves once with repeatable hand movement and timing. A study can define named `forms`. Set a path's `forms` to the zero-based indices where it appears. Omit it for shared paths. Use `keep: true` for essential details and `fixed: true` to exclude a path from geometric distortion. New silhouettes depend on the supplied artwork and form groups.

Bend and twist move neighboring paths together. Abstraction reduces curve samples. Detail thins secondary elements around a seeded focus. Harmony draws inks toward a common hue. Soft edges spreads fill boundaries. Chaos adds ripples, stray droplets and broken echo strokes. Freehand lines stay where you draw them while brush changes restyle them. **Hide artwork** isolates your strokes. Ordinary book layers drawn with arbitrary canvas commands keep their authored appearance.

### Brush rack

The study, practice pad and book share twelve media. The original five are Ink, Charcoal, Watercolor, Knife and Dry oil. The seven new ones use the same pressure trace. Sumi-e pools pigment where the brush presses hardest. Gouache overlaps opaque strips. Palette knife leaves a wide scrape with gaps. Graphite adds diagonal hatching. Pastel deposits colored grit. Impasto shades ridges. Wet-on-wet moves nearby pigment inside a damp edge and adds translucent blooms. These are fast 2D approximations.

## Pose a vector study

A study can supply a `rig` and tag paths with `part` as each drawing function emits them. In the viewer, **Pose** opens first for rigged drawings. Drag a handle or adjust the Body, Face, Paws and Tails controls. **Bones** shows the chains. **Plant paws** keeps the current foot targets fixed while you move the body. At full extension the body stops. With the option off, moving the torso carries the feet. Manual edits also stop at the frame edge. Presets, the motion selector and the scrubber replace the current pose. Pause to tweak a frame, then use **Keep** or **Recipe**. A paused recipe saves the pose, clip, phase and accent setting. Editing a joint makes it a standalone pose.

For clips with a contact marker, use **Smear**, **Contact** and **Recovery** to jump to each beat. Toggle **Motion accents** for a comparison. See [Motion vocabulary and tests](MOTION.md) for the timing model, research tools and limits.

**Explore** and **Brushes** retain the pose across design and brush changes. Selecting a form can hide attachments, including their handles. Freehand annotations remain in frame coordinates. **Reset pose** keeps the look. **Original** restores both the look and the neutral pose. Unrigged study files and old recipes still work.

```sh
fox=fox.ts
sketchbook "$fox" --study --list
sketchbook "$fox" --study --html --out out/example/fox-rig.html
sketchbook "$fox" --study --pose Listen --test --out out/example/listen.png
sketchbook "$fox" --study --clip Bound --phase 0.65 --test --out out/example/bound-65.png
sketchbook "$fox" --study --clip Pounce --phase 0.423 --test --out out/example/fox-contact.png
sketchbook "$fox" --study --pose Gather --sheet --out out/example/gather.png
```

### Bind a new drawing

Use [rig.ts](rig.ts) for the data types, solver and clip sampler. Keep anatomy and motion data in the project. The template accepts any number of two-link limbs and multi-segment strands. The head and face are optional. Draw each path in rest coordinates. Use `body`, `ruff`, `head`, `brow`, `eye`, `mouth`, or a limb or strand ID. Leave the backdrop unbound. Part names select the eligible bones. The engine calculates weights once from the joint locations and path samples. It does not infer anatomy from flattened art. The optional face controls assume a profile with an eye, two ears and a mouth. Supply the drawing's own anchors. A strand's form list should mirror the paths it owns.

A pose is a sparse map of named numeric values. Unspecified values are neutral. Units are drawing pixels and clockwise degrees. Positive Y points down. Each limb's `<id>X` and `<id>Y` are offsets from its resting paw in drawing space. A strand's ID gives its curl. `arch` lifts the middle of the back. `blink` ranges from 0 to 1 and `smile` from −1 to 1. A looping clip has a positive duration in seconds and ordered keys spanning phase 0 to 1 with matching first and last poses. Playback interpolates each channel with monotone cubic curves and resolves joint constraints on each sample. A keyed drawing is posed before the shared variation field and brush finish. Extreme angles may require extra overlap or corrective art.

## Stroke feel

Use `--html --pad` or choose **Paint → Practice brush**. Change brush, color, size, smoothing or width variation to restyle the example. Drawing replaces the example with your own lines. **Show original** compares the current brush on the raw path. **Use brush in Paint** transfers the settings. Practice lines stay separate.

Use `--html --paint` for drawing directly on a shot. **Compare sample strokes** replays one mouse gesture. **Smoothing** rounds wobble while keeping both endpoints fixed. **Width variation** tapers the ends and varies width. Fast mouse and touch strokes get thinner. A stylus uses actual pressure. Try Ink with smoothing 48 and width variation 75. Use **Apply to last stroke** to transfer the current brush, color, size and dynamics to the last line. Both sliders at zero restore the raw stroke. Paint preserves earlier lines when you switch brushes.

The recipe stores raw coordinates and optional `smoothing` and `dynamics` values from 0 to 100 per mark. Missing settings mean zero for backward compatibility. Supply a nondecreasing `times` array of elapsed milliseconds, one per point, for simulated pressure. Omit it to use pressure from the path. The algorithm is an approximation inspired by [Adobe’s brush smoothing](https://helpx.adobe.com/animate/desktop/animation/custom-brushes.html) and [Fluid Brush controls](https://helpx.adobe.com/ph_fil/animate/desktop/using/fluid-brushes.html).

## Instruments for agents

Import `grove`, `crags`, `cumulus`, `skyline`, `silhouette` and `blot` from [instruments.ts](instruments.ts). Each returns a drawing function. Supply the local width and height and your own four pigments. Use a named design for a repeatable interpretation and a blot for exploratory shapes.

```ts
const plate = {width: 450, height: 240,
  dyes: {dark:'#243946', mid:'#50797b', light:'#fff2c7', accent:'#be492c'}};
const layer = {
  id: 'bank', pivot: [225,120] as [number,number], draw: crags(plate,6),
  brief: 'Keep the near bank below the horizon.',
  designs: [
    {name:'Grove',draw:grove(plate,8)}, {name:'Roofs',draw:skyline(plate,12)},
    {name:'Pillars',draw:crags(plate,3)}, {name:'Mist',draw:cumulus(plate,11)},
    {name:'Mass',draw:silhouette(plate,true,.45)}
  ], blot: blot(plate)
};
```

The viewer uses [marks.ts](marks.ts) for its hand tools. Call the same function from a drawing layer to put marks under the finish. Paths are arrays of x, y and optional pressure in [0,1]. Inside a layer supply its random stream to `stroke`. For saved frame marks, the recipe replays each stroke using its saved seed.

```ts
stroke(g, {medium:'Charcoal', color:'#283641', size:18, seed:3,
  path:[[10,40,.15],[90,8,1],[180,60,.3]]}, rng);
```

## Write a book

Start with large shapes at thumbnail size. Give geometry, atmosphere and subjects stable layer IDs. Use the same drawing function in several shots. Each call receives a Canvas 2D context in book units, a deterministic random stream, a detail level from 0 to 1 and an optional perspective view. The detail level lets a drawing omit costly detail in studies. Draw the silhouette before detail-dependent work so random draws for extra detail cannot move major forms.

A minimal book looks like this. Replace the import path with the folder printed by `sketchbook root`.

```ts
import type { Book, Draw } from '/path/to/sketchbook/host/paint.ts';
import { brush } from '/path/to/sketchbook/host/brush.ts';
const field: Draw = (g, rng) => {
  const { drag } = brush(g, rng);
  for (let i = 0; i < 60; i++) {
    const y = rng() * 280;
    drag('#32546925', -40, y, 560, y - 40, 25);
  }
};
const disc: Draw = g => {
  g.fillStyle = '#cb4421';
  g.beginPath();
  g.arc(50, 50, 48, 0, 2 * Math.PI);
  g.fill();
};
export default {
  title: 'Placement', seed: 4, width: 480, height: 270,
  shots: [110, 320].map((x,i) => ({
    id: 'study-' + i, title: 'Study ' + (i+1),
    layers: [{id:'field', draw:field}, {id:'disc', x, y:60, pivot:[50,50], draw:disc}]
  }))
} satisfies Book;
```

Use `shape` for a flat polygon, `broken` for a jagged segment that omits its last point and `drag` for a bristled stroke. Native paths, fills, clipping and gradients also work. Keep save/restore balanced. Positions are local translations and angles are degrees. The optional pivot is the local center for subsequent edits. The final layer with a pivot is selected initially.

The seed combines book seed, layer ID, optional layer seed and the recipe’s variation seed. The same layer can be carried across shots. New random seeds affect only marks driven by the supplied stream. Optional book palettes contain a name and an array of dark-to-light six-digit hex colors. For a recognizable new subject, provide a drawing function. Abstract silhouette studies are starting points for design.

## Boundaries

These are still concepts. No existing movie, world file or renderer setting changes. No automatic conversion into 3D, physics validation, script interpretation, image model or automatic choreography. The quick iteration timings begin after the assets exist. Output can differ with resolution, fonts and browser. Sheet and still sizes are bounded to avoid large allocations. Use `node --test host/paint.test.ts` for the contract tests.
