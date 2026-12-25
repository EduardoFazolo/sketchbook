# Directing 2D motion

Start with the action the audience should read. A paw can swipe past a leaf or land on it at the same speed. Only the landing should pin the paw, compress the body and interrupt the timing.

## Find the technique

Match what you see to a term, search for it, and run the first experiment.

| What you see | What to look up | First experiment |
| --- | --- | --- |
| The jump comes out of nowhere | Anticipation, countermovement, line of action | Pause before takeoff. Can you predict the direction from the silhouette? |
| The action floats | Timing chart, spacing, favoring | Keep the duration. Move the breakdown closer to the starting pose and widen the last gap. |
| The burst works but the approach feels slow | [Loaded pose and release](../docs/IMPACT.md#isolate-the-cause-of-a-weak-hit) | Hold first touch fixed. Move launch later. Check the last open gap in the delivery camera. |
| The dodge looks unnecessary | [Threat and clearance](../docs/IMPACT.md#keep-the-action-from-the-board) | Freeze the defender before the dodge. The attack should hit that pose and miss the moving one. |
| The punch looks like a shove | [Reach and release](../docs/IMPACT.md#pick-a-rhythm) | Mark first touch and separation. Check how much of the arm extension happens while attached. |
| The hit has no consequence | [Resistance and recovery](../docs/IMPACT.md#make-force-visible) | Hide the accents. Look for local yielding first, motion of the whole next and a changed silhouette after the smoke clears. |
| The paw teleports | Motion arc, smear frame, multiples | Track the tip over three drawings. Extend its trailing contour along the arc for the widest spacing. Keep the next silhouette clean. |
| The landing feels weak | Contact pose, compression, hit stop, impact frame | Hold the support point while the mass continues down. Test a short pause and a graphic accent separately. |
| Everything stops together | Drag, overlapping action, follow-through, damped oscillation | Let the ear tips and tail settle after the chest. Reduce amplitude with each swing. |
| A line pops through another shape | Occlusion, stroke correspondence, corrective shapes | Inspect the crossing frame by frame. Check which stroke belongs in front before adding more inbetweens. |

## Inspect the rig

For a marked clip in the [study viewer](README.md#pose-a-vector-study), play it once with **Motion accents** off, then on. Pause, hide **Handles** and use the three beat buttons. Toggling at a named beat aligns the comparison to that event. A hold changes the playback time of the event.

1. **Smear** finds the greatest incoming spacing in the final 200 ms. The renderer samples the solved limb tip over 50 ms. Sufficient speed and consistent direction stretch the trailing contour and draw motion lines. A reversal suppresses them.
2. **Contact** shows the support point. The author sets the contact key, affected limb, hold duration and optional drawing-space offset from the tip to the visible point of touch. The hold changes timing. The local ink burst changes the drawing. A pinned tip through compression comes from repeating its target in the keys.
3. **Recovery** samples 120 ms after the hold. Ears and flexible strands get a damped response with staggered timing. Sample the same frame backwards to verify reproducibility.

For example, in a 1.56 s clip with a 60 ms hold and a contact key at 0.42, the moving portion lasts 1.50 s. First touch is at 0.630 s, the hold ends at 0.690 s and recovery is sampled at 0.810 s. The clip duration stays fixed. A saved recipe retains the sample. Editing the pose drops the time-dependent ink.

The current [motion code](motion.ts) supports one marked limb contact per clip. It uses authored keys and deterministic sampling. The artist supplies intent, anatomy, overlaps and contact timing. Automatic collision detection, arbitrary re-layering, drawing multiples and learned inbetweening remain research topics.

## Follow the research

Search the generated terms in recent SIGGRAPH, MIG and SCA proceedings, then check newer papers citing the starting work. Record the required input, artist controls, runtime, code availability and what fails on reversals or occlusion. Compare the same action at delivery speed with sound muted, then step through the contact. Keep the technique only if the action reads more clearly.

- [SMEAR, SIGGRAPH 2024](https://mostyle.github.io/blog/sig2024/) explores art direction for elongated drawings, multiples and motion lines. [Trajectory-aware Smears, MIG 2025](https://mostyle.github.io/blog/mig2025/) follows curved motion and treats contact separately. Both work in 3D. The sketchbook applies the path idea to 2D vector points.
- [Dynamic Skinning, IEEE TVCG 2026](https://velocityskinning.com/) explores driving cartoon deformation from joint motion. Compare the authors’ history-dependent response with the simpler timed impulse here.
- [LayerInbetween, SIGGRAPH 2026](https://github.com/MarkMoHR/LayerInbetween) addresses 2D stroke matching and occlusion across drawings. Test it on a limb passing behind the torso before considering a dependency.
