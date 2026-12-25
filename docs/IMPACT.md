# Directing speed, weight and impact

**Can you tell where the attack would have gone if nobody stopped it?** In a convincing dodge the defender leaves that line and something behind them takes the hit. In a convincing block the weapon stops there and the support under the defender pays for it. Sketch those two endings from the same approach. If the difference disappears when the flash is hidden, fix the action first.

For a first pass, draw loose silhouettes, a ground line and a familiar object for scale. Follow the action from **loaded pose → release → last gap → first touch → separation → surviving damage**. Keep the source and its target visible together through the decisive interval. Play once muted, at delivery size and speed, with accents and camera shake off.

## Pick a rhythm

Choose the resistance first. It tells you where to spend time.

- **A fast combination.** Work against one planted target. Group the cuts by purpose. Three quick changes of height open the guard, a traveling pair closes distance, then the attacker plants and loads the finisher. Let the early cuts exit straight through. When the last cut meets resistance, check the blade briefly while the hips sink and the stance catches the remaining momentum. Leave a visible loss of material at the cutting plane. Equal stops on every cut erase the difference between glancing and decisive contact.
- **A snap or a drive.** For a snap, fit the distance with the feet. Reverse the hips, then ribs, then shoulder. Spend most of the arm extension closing the last gap. Show a local crease on arrival. The hand comes off while the receiver keeps traveling. For a drive, stay connected and carry the receiver across its base. Reserve that sustained contact for a push, tackle or crush.
- **A charged projectile.** Establish the destination. Let tension build against a fixed support while one witness moves, such as a guard lifting or grit drawing inward. Accelerate out past a foreground landmark. Keep that speed through the crossing. If it returns, show it overshooting, turning in depth and passing the same landmark on a new line. A trail can make this arc legible once the leading edge reads on its own.

### Keep the action from the board

Carry the line of attack, body lean, support foot, overlap and escape space from the key drawing into the rig. Compare at the same lens and framing. A matching hand position with upright hips can lose the whole gesture. Solve the pose again for the actual limb lengths. Inspect from the reverse angle, then judge the result in the delivery view.

For a dodge, replay the attack against the defender **frozen in the original pose**. The swept threat must intersect that pose and clear the moving one. Continue it into the background along the same line. For the return blow, show the guard catching it and the ground giving way underneath. A wider shot can reveal how far the break traveled. Keep the contact visible across any cut.

For a draw, keep the off hand on the scabbard until clearance. Check thumb and index finger against the guard, little finger toward the pommel, and the cutting edge against the stroke. Scrub the blade through the mouth of the scabbard and the hand through every grip change. Review grip separately even when the rhythm works.

## Make force visible

**Give a spell a source, a route and a material consequence.** The caster commits to a direction. A moving boundary reaches something that resists it. The target changes there first. Keep one adjacent patch intact long enough to see the difference.

| Force | First visible change | How to tell it worked |
|---|---|---|
| Moving vortex | The nearest exposed edge peels into the flow. Roofs break loose along its path. | The next street corner survives until the front turns it. Damage traces the route after the funnel leaves. |
| Pressure from below | A seam opens, slabs tilt on their far edges, then the trapped growth forces its way out. | The crack and uplift lead the emergence. The growth occupies the opening it made. |
| Blade barrage | Each pass leaves a narrow cut on the plane swept by the edge. The severed mass can slip later. | Hide the luminous strokes. The cut faces still locate the passes. Heat can build where passes overlap. |
| Heavy projectile | The nose breaches one surface before the blast opens outward. | The silhouette stays broken after the dust clears. More distant objects react in order. |

Scale power by changing **what resistance is overcome**. A panel dents, its hinges tear out, or the supporting frame comes away with it. Show the extra cost in the stance, recoil or recovery. Hold a stable reference in frame. Use foreground parallax to sell speed on approach and give the viewer a clear view of the collision. Restore a short directional camera kick only if the player can still track the target and aim again.

## Separate the explosion into events

1. **Acceleration.** Show the incoming mass against landmarks. Carry its position and velocity continuously into the hit. Check the last gap for accidental braking.
2. **Impact.** Break the contact patch immediately. Give the strike a short localized crack. Leave the point of entry readable through the flash.
3. **Explosion.** Expand through the weak side. Throw chips ahead of rotating slabs. Let heavy debris land while dust is still drifting. Reveal the changed structure again.
4. **Shockwave.** If a second wave is meant to do damage, launch it separately. Establish a row of survivors outside the first break. Let the front reach them in sequence and cause fresh failures. Switch the wave off and verify that those failures disappear.

Give each event its own time. Align the physics, the visible front and the sound with the corresponding source. At positive speed, arrival in seconds is `launchTime + distance / speed` for a stationary point. At zero wave speed the driver acts throughout its radius at launch. A shader alone cannot move bodies.

Leave space in the mix for the strike. Compare the sharp onset, the lower burst and the scattered sounds of debris against the action one layer at a time. A rising sweep can announce a charge. If it masks the instant of impact, shorten or remove it. Listen once without the picture and check whether you can place the contacts.

## Isolate the cause of a weak hit

Start from the strongest existing take. Preserve what worked and change one thing. Review at speed before stepping through the frames.

| Symptom | Comparison to run | Decision |
|---|---|---|
| The explosion works but the approach drifts | Keep first touch fixed. Move launch later and spend the saved time visibly loaded. Then compare equal and accelerating spacing over the same short release. | Track the tip **relative to the moving target**. For a head-on shot check apparent size and foreground crossings. Keep a readable last gap without a string of tiny braking steps. |
| The punch looks like a shove | Mark first touch, maximum extension and first separation. Measure how far the fist travels while pinned to the chest. | If most extension happens while attached, change starting distance and release earlier. A low contact error alone can reward sticking. |
| The blade floats | Hide streaks and check the swept edge against the target from two views. Compare the exit path on a cut with the rebound on a block. | Align the seam with the sweep. Stop the incoming smear at a block and start a new arc on recoil. |
| A fast hit vanishes | Compare with and without a short contact hold. Keep the same first local response and inspect the first moving pose after the hold. | Keep the shortest readable contact. Let an unobstructed pass carry through. |
| The attack only works with effects | Lock the camera, mute and remove glow, smoke and trails. Restore layers separately. | Keep only layers that clarify the same origin, direction or consequence. |

**For the next artist**, record the input or seed, camera, fps, decisive frames, and the one change worth keeping. Pair a normal-speed clean take with the finished take. Separate what you watched from what you measured. A successful rhythm can coexist with a bad grip, a missed collision or a broken landing. A contact sheet can verify poses. It cannot establish perceived speed.

## Timing tools and limits

Use the [drawing studies](../host/IMPACT.md) for research and the [grounded attack example](../rattle/README.md#grounded-attacks) for foot and contact checks. The command offers four **test inputs** (`snap`, `shear`, `wave`, `blast`). Their frame counts are experimental. Choose the action above before trying a chart.

```sh
sketchbook motion timing snap --even
sketchbook motion timing snap --linear
sketchbook motion timing snap
sketchbook motion timing snap --track 60
```

- **Sketchbook Motion.** JSON uses zero-based drawings at 24 fps. `--even` changes two things together, using 18 equal travel intervals and no loaded wait. Its `prepare` note describes that control. Compare `--linear` with the plain command to isolate spacing. Map `travel` onto the arc, check the projected gaps and keep accents off. `frames.touch` is first contact. `frames.holdThrough` includes the last held drawing. `frames.response` marks a broad peak.
- **TypeScript.** `--track FPS` exports a `sketchbook/impact/1` track at an integer 1–240 fps from the origin along +X. Drawing exposures stay stepped at 24 Hz. Trigger once when playback crosses `contactFrame`. Use [impactTrack](../host/impact.ts) for world placement. Change only `suspend` to test the loaded wait.
- **Rattle.** In [impact.rt](../rattle/examples/impact.rt), use `attack`, `spacing` and optional `approach`. Key the wait in the poses. The TypeScript `suspend` field belongs to the host sampler.
- **Playable scenes.** Drive the telegraph, active interval and recovery from game state. Use the real contact for a moving target. Guard against repeated damage from a resting pair. Keep presentation holds independent of gameplay unless a pause is intentional. Replay a miss, block, hit and interrupted windup. Check input response and the first controllable frame after each.
