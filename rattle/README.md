# Sketchbook in Rattle

Use a small project-owned Rattle file for a pose, measured board, vector drawing, impact chart or pencil test. Start with [a reach](examples/reach.rt), [a two-view board](examples/board.rt), [a tapered contour](examples/nib.rt) or [impact delivery at 60 fps](examples/impact.rt). Keep project art and choreography inside its project.

A `.rt` file is Rust 2021 with these helpers already in scope. It is compiled by your local rustc and prints JSON. Install Rust from [rustup.rs](https://rustup.rs). MP4 export also needs FFmpeg. Rattle runs offline at authoring time. A baked recipe, player or render needs no model calls.

## Try it

Run from the Sketchbook folder. Copy an example before you edit it.

```sh
r=rattle
d=out
sketchbook "$r/examples/board.rt" --check-scene
sketchbook "$r/examples/board.rt" --html --paint --out "$d/board.html"
sketchbook "$r/examples/reach.rt" --bake --out "$d/reach.sketch.json"
sketchbook "$d/reach.sketch.json" --sheet --test --out "$d/keys.png"
sketchbook "$d/reach.sketch.json" --frame 9 --handoff --out "$d/contact.png"
sketchbook motion export "$d/reach.sketch.json" --out "$d/reach.html"
sketchbook motion export "$d/reach.sketch.json" --out "$d/reach.mp4"
sketchbook "$r/examples/nib.rt" --study --sheet --out "$d/nib.png"
sketchbook "$r/examples/impact.rt" --bake --out "$d/impact.sketch.json"
```

Use `--bake` once for repeated stills and exports. Output is capped at 64 MiB. For long sequences, split the motion into overlapping frame ranges, preserving enough neighbouring frames for camera tracking. A clip stores per-frame poses and camera data. The MP4 and silent scrubber use 16:9. `--frame` selects a zero-based exposure. Without it the book uses the clip's review frames. The original TypeScript commands still work.

## Authoring

The loader supplies the Rust dialect header and modules, then appends the author's main function. Print one JSON document. Use the supplied `quote` for JSON strings. No native code or browser callback is loaded from the returned data.

- [Mannequins](modeling/mannequin.rt) have fixed limb lengths, independent head, chest and pelvis axes, reach errors, planted-ankle targets, solver poles and grip centres. `Spec::default()` stands on the floor facing +X. `Chain::Bend` takes upper and lower directions. `Chain::To` takes a world target and pole. Use `recast`, `pin`, `reach` and `grip` for placement and contact. The [profiles](modeling/profile.rt) package one set of sampled stations per book for the renderer.
- [Timeline](timeline.rt) takes increasing integer frame numbers and a stable cast order. Repeat a key for a hold. `animate` calls a spacing function with fraction, start and end. `sample` supports fractional times. `follow` uses keyed frame, yaw, elevation and minimum height. A previously authored track can be imported with [keyInput](wire.ts) and `timeline::input_keys()`. Save the numeric array alongside the source as `name.keys.json` or use `--input`. The file contains cast size followed by each frame and 102 numbers per actor. Use the helpers to preserve joint order and full precision.
- [Camera](camera.rt) and [board](book.rt) take world XYZ in metres, Y up. The bridge converts blocks to plan order. Give each shot a measured camera, draw spatial figures and polylines, and name the reason for every fixed overlay. Use the usual [scene checks](../host/README.md#start-a-spatial-sketch) on roughs and final selections. Confirm a second viewpoint. A board can carry named designs, palettes, blocks, gesture, outline and mannequin layers.
- [Paint](art/paint.rt) handles seeded branching, colour and path variations, distance-based smoothing, speed, pressure, and taper. `mark` takes raw x, y, pressure triples and optional elapsed milliseconds. `plate` requests existing instrument brushes. [Cel](cel.rt) handles bowed landmark interpolation, cubic sampling and variable-width ink ribbons.
- [Motion](gameplay/motion.rt) provides 2D chains and deformation, clip sampling, planted limbs, strand motion, accents and smears. `impact_track` exports the existing impact format with separate contact, hold, compression, reaction and settle timing. See [Impact](../host/IMPACT.md) for the drawing choices. An impact track is data for a consumer, separate from a mannequin clip.

## Grounded attacks

Choose a [release rhythm](../docs/IMPACT.md#pick-a-rhythm) before refining a rig. The [counter example](examples/counter.rt) tests planted feet and sustained contact through compression. For a snapping punch, check that the wrist separates as the receiver travels. A hand can track the sternum perfectly and still look like a shove.

For a timing experiment, `motion::with_approach(&keys, &[0., 0.29, 0.86, 1.], None)` changes travel to three intervals. Keep `lead` fixed to preserve contact. For a loaded wait, key the pose early and keep the support fixed through launch. The Rattle struct has no `suspend` field. Check the clip from both sides and run `node --test rattle/parity.test.ts`.

Start from [counter.rt](examples/counter.rt). Give `mechanics::body_shot` two guards in striking range, the rear hand, one local impact chart and the exposure number. It loads the rear leg, turns the pelvis ahead of the chest, pivots on the ball of the foot, drives the knuckles to the moving sternum and settles both actors. Inspect the wrist error on contact. A distant opponent needs a step.

For specific choreography use the [mechanics](gameplay/mechanics.rt) separately.

1. Mark support with `foot` at the beginning of a plant. Pass the same marks to `drive` throughout the beat. Use `None` for a free leg. Its channels are root XYZ in metres, then pelvis yaw, rib yaw, forward lean, gaze yaw and rear heel pitch in degrees. Keep the rear heel down during the load.
2. Use `transfer` with the local impact frame to sample coil, push, contact, recoil and compression. Drive the receiver before resolving the strike. `strike` targets the fist tip. Use `reach` for a grip.
3. Use `shuffle` for a two-foot transfer between level marks. The first leg lands at 0.5 before the other moves. Retiming that midpoint changes who bears weight. Check both ankle errors and the root height during transfers.
4. Review the clean motion first. On grounded frames check for a stationary contact on the floor, then check fist separation, follow-through and recovery from another angle. Leave deliberate flight free.

Existing takes retain their spacing. The solver enforces authored contacts with inverse kinematics. Balance, collision avoidance and the choice of when to switch support are still the animator's decisions.

A trusted source may include a shared take or curves on a standalone line like `// @include gameplay/exchange.rt`. Fragments must be local .rt files inside the source directory or a subdirectory. Includes are one level deep. Compute a camera before applying pose variations when comparing takes.

## Migrate a vector study

```sh
node "$r/import-study.ts" path/to/trusted-study.ts path/to/new-study.rt
sketchbook path/to/new-study.rt --study --list
sketchbook path/to/new-study.rt --study --html --out "$d/editor.html"
```

The importer evaluates a trusted static BrushStudy once. It converts paths, form membership, rig channels, poses and clip keys to editable Rattle. It cannot translate arbitrary JavaScript drawing callbacks. Source-based CLI clip samples and variation sheets use the Rattle solver. Saved JSON and interactive browser edits use the existing local controls.

## Host boundary and checks

The host validates output, projects editable layers, rasterizes contours and brush media, applies finishes and handles paint, saves, handoff, playback and encoding. Project-specific accents can plug into `export.ts --finish module.ts` through a trusted `finish(decoded, recipe)` function returning a drawing callback for context, frame and FX toggle. Use `--clean` for an MP4 without those accents. Existing projects keep their old entry points. Basic interpolation keeps independent foot arcs for legacy replay. Choose the grounded helpers above for planted exchanges.

Run `npm test` for the original contracts and live compiler comparisons.

### Rigid props in a baked clip

An optional top-level `rigid` array places props in the same depth buffer as
the figures. Each track stores `parts` once and one `poses` row per exposure.
A part has an `ink` grayscale byte (0 black to 255 white) and `rings` of local
XYZ points. Use at least two rings with the same number of points, at least
three points per ring, and omit the repeated closing point. Corresponding
vertices form the sides. The renderer closes both ends.

Each pose row is nine numbers in order, the world origin in metres, the local
X axis in world coordinates and the local Y axis in world coordinates. Use
orthogonal unit axes. Z is X cross Y. Author hand targets and prop transforms
together. The host draws the same track in sheets, stills, the player and MP4
exports. It does not infer a grip or solve collisions.
