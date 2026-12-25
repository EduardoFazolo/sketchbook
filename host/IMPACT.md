# Drawing the instant of force
### A practical study of anime timing, collision and transfer to 3D

Use the [production guide](../docs/IMPACT.md) to choose what to keep in a shot. The experiments here isolate drawing and timing choices. Their frame counts belong to the individual tests.

**Question.** How much of an impact can we decide in a handful of drawings, before modeling or simulating the shot?

**Working answer.** Six poses are a useful first test. Show what was accelerating, where it stopped or turned, what yielded locally, and what kept moving. Keep the first contact point identifiable across the two shapes. Spend the largest change in silhouette on the consequence. If a viewer can describe the exchange after one silent viewing with the effects hidden, the blocking is doing its job.

This is an artist's working method and a reproducible engineering experiment. The three studies below have different response models. The settings are our choices at 24 fps. No audience preference study was conducted.

## 1 · What the research changes in the drawing

**Give the incoming motion room.** In [Madhouse's interview with Jun Shishido](https://madhouse.co.jp/special2/ippo_rising/ippo_rising_shishido.html), the director of *Hajime no Ippo Rising* discusses the constraints of boxing, the depth of the action and rhythmic camera work. Draw a recognizable guard or windup. Preserve negative space between the striking surface and its target in the final approach drawing. Work out the line of force in the shot's perspective before moving the camera. A fist coming towards us can accelerate through a change in apparent size and overlap even with little lateral travel.

**Budget the gaps.** [Masahito Yamashita describes deliberately crowding in-betweens](https://www.tapanime.furinkan.com/features/interviews/yamashita.html). [Naoki Yoshibe shows a rough pass on fours, tighter drawings on twos and fast movement on ones](https://tips.clip-studio.com/en-us/articles/1293). At 24 fps these mean holding each new drawing for four, two or one display frames. Timing is how long a move lasts. Spacing is how much the silhouette changes between exposures. An eased arrival often looks like the striker chose to stop. Put a wide gap immediately before touch. Reserve a clean silhouette for the instant the gap closes.

**Preserve cause and effect.** In [Experiment 4 of a registered replication of Michotte's launching experiments](https://pmc.ncbi.nlm.nih.gov/articles/PMC12434928/), changing the delay between two simple movements altered observers' impressions of launching and sticking. The results varied with the delay. Those simple displays cannot prescribe an anime hold length. Our inference is to show a local response at the collision and let the broader movement take longer. If the striker withdraws before the struck object reacts, the viewer may see two unrelated actions.

**Give a held frame a job.** [Masahiro Sakurai's demonstrations](https://www.youtube.com/watch?v=OdVkEOzdCPw) and [eight hit stop techniques](https://www.youtube.com/watch?v=tycbMSjDDLg) provide useful game examples. An *impact frame* is a drawing choice, often a highly graphic interruption. *Hit stop* is an exposure choice. They can be tested separately. A stop keeps the two surfaces visibly connected. Freezing only the receiver while the source continues through it produces a different event. Try holding the pose while droplets or a glint keep moving.

**Draw a turn as a turn.** [SMEAR, SIGGRAPH 2024](https://mostyle.github.io/blog/sig2024/) separates elongated in-betweens, multiples and motion lines. [Trajectory-aware Smears, MIG 2025](https://mostyle.github.io/blog/mig2025/) addresses curved paths and changes of direction at contact. For a ricochet, end the incoming smear at the collision. Bend the tail along the incoming tangent, hold the head against the surface and start a fresh outgoing arc. Interpolating directly across the bend makes a projectile appear to pass through the shield.

**Separate local stress from the movement of the whole.** [Dynamic Skinning](https://velocityskinning.com/) demonstrates how secondary deformations can continue after the skeleton stops. In a 2D sketch, bend the near contour first, rotate the larger mass around its support, then let loose material oscillate. In an explosion, [the explosion timing examples in *Timing for Animation*](https://www.toonsmag.com/wp-content/uploads/2019/12/Timing-For-Animation.pdf#page=93) contrast fast expansion with slower clearing. Give the cloud, ejecta and fracture different trajectories and lifetimes.

## 2 · The six drawings

Think of a sheet of *genga* (key drawings), a timing chart and a short pencil test. Each thumbnail needs an observable change. Keep the camera still for the first pass.

| Drawing | What to mark | Failure to look for |
| --- | --- | --- |
| Load | Support or pivot, direction of travel, rest silhouette | The audience cannot predict the next direction |
| Incoming | Last visible gap, tip position, incoming tangent | The silhouette brakes early or a smear is detached |
| Touch | One shared point on both contours, contact normal | Daylight, penetration, premature debris |
| Compress | Peak local deformation, where volume goes | Uniform scaling or a shape sliding off its support |
| Response | Largest secondary action, redirect or propagation | Every element reaches its peak together |
| Settle | Restored or permanently changed state | Explosion vanishes and undamaged ground reappears |

For a punch, mark first touch and first separation. Work backwards to find the last open gap. Track how much reach remains at touch. A fist that spends most of its extension attached to the receiver can turn a snap into a push. For a fracture, draw the damaged state early. It establishes what fragments are available to eject. For a spell, decide whether the barrier absorbs, redirects, pierces or breaks before drawing any light.

### Three worked tests

All numbers below are **display frame offsets from first touch**. Negative values precede it. The hold counts extra exposures beyond the original drawing.

| Study | Load | Incoming | Touch | Extra hold | Compress | Response | Settle |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Glove into bag | −6 | −1 | 0 | 1 | +3 | +8 | +31 |
| Spell into ward | −8 | −1 | 0 | 2 | +6 | +12 | +41 |
| Meteor into earth | −16 | −1 | 0 | 0 | +4 | +14 | +54 |

The bag and glove share a crease while the suspension starts to rotate. The glove pulls back as the bag travels away. The spell tip follows the displaced membrane through its bend. The tail still points down the old path as the tip starts to redirect. The meteor penetrates the ground, changing the silhouette permanently. Its first burst is short. The dust spreads beyond the original point as fragments arc back toward the floor. The meteor's response key marks a useful view of that spread. Individual rocks peak at different times.

## 3 · Choose the kind of impact

The first three rows describe the tested studies. The rest are directions for new drawings.

| Material or event | What must change at touch | What should continue | What remains |
| --- | --- | --- | --- |
| Padded blow | Flatten the contact patch, swell the sides | Bag swing, sweat, wrist withdrawal | Damped return |
| Elastic magic | Bow the membrane around the tip | Traveling ripple and redirected tail | Ring oscillation |
| Meteor | Break the rim at the nose | Outward pressure, delayed ejecta, drifting dust | Crater and downrange debris |
| Sword parry | Pin the crossing, break the attack arc | Blade vibration, wrist recoil, sliding spark | New guard and angle |
| Body blow | Shorten the struck side, rotate ribs around planted hip | Head, cloth and distal arm lag | Stagger or step to recover balance |
| Heavy landing | Foot locks while pelvis descends | Knee flexion, straps, small surface reaction | Weight settles above the support |
| Piercing shot | Small entry silhouette with continued forward travel | Delayed exit, narrow spray beyond | Directional tear |
| Shock wave | Strike each receiver when the front reaches it | Stagger the rows by distance | Moving wake |
| Water entry | Open a cavity around the leading edge | Crown, inward collapse, detached drops | Broadening ripples |
| Implosion | Pull edges toward a common center | Delayed collapse of the outer shell | Void, settling fragments |

A short hard knock may need only touch and recoil. A large rupture can need extra drawings for the first crack, a silhouette split and the revealed interior. Add a drawing when a contact constraint, direction, overlap or topology changes.

## 4 · How the clock works

The TypeScript `ImpactKeys` option `suspend` is the number of intervals at full load before launch. It defaults to zero. Use a nonnegative integer with `suspend + attack < lead` so there is time to wind up. The load channel reaches one at `lead - attack - suspend` and stays there. To unwind a limb during release, try `sample.load * (1 - sample.travel)`. The existing `exposure(keys).load` still marks launch at `lead - attack`. The key named `release` marks the end of compression after the stop. Use a separate pose channel for a trembling grip or a bracing witness. Check with `node --test sketchbook/host/impact.test.ts` from the engine root.

[The sampler](impact.ts) accepts a sparse exposure sheet. [The tests](impact.test.ts) document exact frame conventions. A shot supplies its own geometry and how that geometry responds. The engine evaluates controls on any frame, including a backwards seek.

- Set `age = displayed frame − contact frame`. Local light and loose marks can use this clock.
- Before contact, motion time `t = age`. Afterwards, `t = max(0, age − stop)`. Bind surfaces to this clock during a hold.
- Incoming progress is `clamp(1 + t / attack, 0, 1) ^ spacing`. At spacing 1 the gaps are even. The glove uses 2.35, spending about 35% of its normalized travel in the final interval compared with 17% at even spacing. This describes the travel control only. Perspective, anticipation and local drawing offsets affect the final screen distance.
- Compression and response each rise quickly to their own peak and relax with a smooth return. The sampler passes `power` and `fx` through to the artist. Bind power to the area of a fracture or the distance traveled by loose pieces. Changing it alone leaves travel and timing unchanged.
- For landmark drawings, feed the normalized progress to [between](cel.ts) with matching point pairs. Keep the contact landmark shared. Switch drawings for a silhouette split, newly exposed surface or occlusion change. Arbitrary sketches require authored correspondences.

### Transfer to 3D

Export a 60 Hz reference track with `impactTrack(keys, {position, direction}, options, 60)`. It contains the contact frame, position in metres, normalized incoming direction, source timing and frame samples. Contact is aligned to a delivery frame. The timing remains stepped at the drawing rate. Use the exported frame index for one-shot events. Several delivery frames can share the same source age.

1. Place the contact mark and camera in the shot's coordinate system. Use +Y up. Convert Sketchbook marks from [x, z, height] to [x, height, z]. The incoming vector and the receiver's surface normal can differ. Obtain the normal from the receiver.
2. Author source and receiver poses in your 3D tool. Bind the same contact point on both sides until release. Use compression for a corrective shape or surface displacement, and response for a larger joint, pivot or deformation. Preserve foot and grip constraints.
3. Send the same contact frame to your effects. Drive a pulse with elapsed seconds. Start distant responses at `distance / front speed`, use a separate seed per fragment, and keep the earliest affected surface visible before smoke covers it. Use a signed offset for effects intentionally leading the strike.
4. The JSON is an interchange reference. A 3D shot still needs bindings to its own rig, collision surfaces and shader inputs. The track carries timing and direction. It does not create a character performance or solve dynamics.

## 5 · Evaluate before spending on detail

Start muted. Play once at full speed, then step from incoming through the first two recovery drawings. Disable shake and decorative ink. Compare the six key poses with the continuous pass. Change one variable at a time.

| Symptom | First comparison |
| --- | --- |
| Stopping short | Watch the last gap with spacing 1 and 2.35 at identical attack duration |
| Sticky or frozen | Compare zero, one and three extra contact exposures |
| Weightless | Keep the striker fixed and delay the larger body's peak while preserving local contact |
| Unclear direction | Hide the burst, trace incoming and departing tips, then check another viewpoint |
| Tiny meteor | Keep the rock speed fixed and extend debris travel and dust clearance against a known scale |
| Only works with shake | Lock the camera, isolate silhouettes and redraw the receiving contour |

For an actual preference test, randomize two takes, keep their scale and sound identical and ask a fresh viewer which object supplied the force, where contact occurred, which material yielded and which take felt heavier. Record identification accuracy separately from preference. Technical checks can catch a slipping point or an unstable replay. They cannot measure what an audience feels.

**Search vocabulary.** Start with `node tools/vocab.ts gameplay --research "impact"`. Continue with *tsume* (favoring), timing charts, contact constraint, hitlag, recoil, breakdown drawing, stepped exposure, trajectory-aware smears, impulse response, dynamic skinning, secondary motion, debris flight and delayed wave arrival.

## 6 · When the hit works and the approach floats

**Direction for the animator.** Keep the landing frame. Move the release closer to it. Favor the loaded pose, then cross a large gap. Try both a wide final interval and a big penultimate interval followed by one clear near miss. Compare at speed. Put the smear behind the leading edge. Test the result with the original poses first, then draw the extra contour work.

- [D'Source on timing and spacing](https://www.dsource.in/course/principles-animation/timing) illustrates how changing the gaps alone changes the snap. A drawn spacing chart lets the last interval be larger than every preceding one without easing to a stop.
- [Yoshibe's animation demonstration](https://tips.clip-studio.com/en-us/articles/1293) relates screen speed to distance and uses single-frame drawings for fast passage. Check a diving object's projected tip at the actual lens. It can travel a long distance far away while barely changing its position on the page.
- [The motion-streak experiments of Burr and Ross](https://pubmed.ncbi.nlm.nih.gov/12351740/) concern direction discrimination. They give a reason to align a streak with the trajectory. They do not establish that adding more lines increases perceived speed.
- [SMEAR](https://mostyle.github.io/blog/sig2024/) and [Trajectory-aware Smears](https://mostyle.github.io/blog/mig2025/) motivate limiting elongation to moving regions and handling a discontinuous path at collision. In the 2D drawings, keep the tip sharp, stretch the trailing contour, and stop the incoming deformation on the touch frame.

In [the sampler](impact.ts), `withApproach(keys, [0, .11, .51, 1])` places release three intervals before contact. Each value is the normalized travel control on that drawing. Pass an optional third argument to retime the chart by linear resampling. A supplied chart takes priority over the spacing exponent. The front still reaches 1 at first touch. Before contact, `rush` is twice the previous interval's travel, clamped to 1. This artistic control drives stroke length. Omit it to compare the old artwork with the new timing. At contact and afterwards it is absent.

Measure the distance between consecutive projected tips in the actual camera. Chart distance can differ from screen distance because the subject can turn, change depth or rotate about its support. Compare the original at the same contact frame, the edited timing alone and the complete drawing. Judge the fast pass at normal speed before slowing down for inspection.

## 7 · How the whole body delivers a hit

Start with a blank head, a rib cage, a pelvis and two values for near and far limbs. Draw the supporting foot, the direction of the gaze and the point of contact. Turn off the camera move, the burst and the sound. Stop before cleanup until the action reads at playback speed.

[Anticipation](https://www.animationmentor.com/blog/anticipation-the-12-basic-principles-of-animation/) prepares the viewer for the action. The **wind-up** is the physical preparation. A [moving hold](https://www.animationmentor.com/blog/why-all-animators-need-to-master-the-moving-hold/) lets the loaded silhouette linger while weight, joint angles or the resistance in a prop keep changing slightly. A **hit stop** comes later, when the bodies meet. Lengthening the wind-up, the moving hold and the hit stop produces three different rhythms.

### Keep a restrained take

Our first full-body test worked as a reference for balance, weight transfer and recovering the stance. The feedback was that the blows felt too restrained. Keep those poses to compare against the exaggerated take. At 24 fps we used the following timings. These are drawing choices, not biomechanical measurements.

| Action | Restrained study | Extra time in the loaded silhouette | Exaggerated study | Extra frames at contact |
| --- | --- | ---: | --- | ---: |
| Punch | Rear heel lifts, pelvis leads, shoulder overtakes, wrist arrives last | 6 frames | Sink deep, cross the gap, plant on contact, catch the body with the trailing leg | 3 |
| Kick | Transfer weight onto the support foot, chamber the knee, extend, fold and land | 3 frames | Compress almost to the floor, launch, unfold in the air and land one foot at a time | 2 |
| Tear | Brace and pull the cloth taut, then let the arms overshoot | 5 frames | Sink off center, reverse the hips, pull diagonally, fling both arms open and drop back down | 1 |

The restrained take used two extra contact frames for all three. The table's moving-hold column belongs to that take. The last column belongs to the exaggerated take.

### Draw the reversals

1. **Set and load.** Mark where the weight will go next. Draw the opposite shoulder and hip turning against one another. Keep the line between the head and the target readable.
2. **Suspend.** Favor the loaded pose. Compress a little farther or remove the last slack in the prop. Compare a short and a long moving hold while keeping release speed fixed.
3. **Release.** Stagger the reversals of the pelvis, rib cage and limb. This succession is the visible part of the kinetic chain. In the exaggerated punch the fist covers roughly 130 drawing units in the last interval on a 960-wide page. Keep one clear gap before contact.
4. **Meet resistance.** Pin a blocked strike at contact. Carry a slicing edge through the seam. A rigid target can crack immediately and separate later. For a tear, the contact event is the failure of the material between two already attached hands.
5. **Carry through.** Let the mass keep traveling after the event. The loose ends of a torn band lag the hands. For a flying kick, draw the landing compression and the step that catches the weight.
6. **Check twice.** First play the plain figure against a fixed target with a locked camera. Then stage the accent along the outgoing direction. Leave the fist or heel visible. The two takes change choreography and target response together, so compare with effects disabled before assigning credit to any one change.

For a 3D block, retain the support switches, pelvis and chest reversals, contact interval and recovery timing. Solve the joints and balance again on the actual rig. A short limb in the drawing can stand for foreshortening.
