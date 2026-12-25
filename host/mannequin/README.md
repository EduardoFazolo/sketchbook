# Mannequin studies

Use these modules from a project book. The figure has fixed bone lengths, a facing axis and optional two-bone targets. It draws into a normal Sketchbook layer with a measured camera. The depth buffer resolves overlapping limbs independently of draw order. One light and one gray silhouette distinguish the performers.

```ts
import {pose,pin,type Key} from './pose.ts'
import {book} from './draw.ts'

const jab = pose({up:[.25,1,0],face:[1,0,-.5],
  ra:[[1,0,0],[1,.1,0]], la:[[0,-1,-.3],[.6,1,.2]]})
const target = pin(pose({face:[-1,0,0]}),'chin',jab.p.rFist)
const key:Key = {name:'Contact',bodies:[jab,target],angle:-22,elevation:14}
export default book('Blocking',[key])
```

- Use world XYZ in metres with Y up. The default pose faces +X, with anatomical right toward +Z. Set `at` for the pelvis, `up` for the spine, `face` for chest facing, `hips` for pelvis facing, `look` for head direction. Specify independent positive multipliers for `scale`, `build`, `legs`, `arms`.
- Set `ra/la/rl/ll` with two directions (upper and lower segment) or `{to,pole}` (world wrist or ankle position, elbow or knee bend direction). `rt/lt` point from heel to toe. For IK inspect `body.errors` for missed reach in metres. Use `reach(body,'r',center,pole)` for a closed hand and `grip(body,'r')` to check the achieved centre.
- `pin` translates an entire copy, including its targets. Check the feet again after aligning a strike. Treat returned bodies as immutable. Rebuild when editing. The IK solver constrains distances but does not prevent reverse bends, body collisions or loss of balance.
- Use `orbit(key,azimuth,elevation,aspect)` for auto framing in degrees from +Z toward +X. Elevation is limited to keep the camera above ground. Use `draw(ctx,view,key,mode)` on a measured layer. Modes are `gesture`, `mannequin` (default) and `outline`. For subsequent ink, add a separate layer and project anchors with `view.at(j.x,j.z,j.y)`. These are held drawings, with no implied motion between them.

When a prop replaces part of a figure, pass `visiblePart(actor, part)` on the
key to filter mannequin surfaces for that drawing. Actor indices start at
zero. Part numbers come from `forms(body)`, with 7 for the left fist and 11
for the right. For example, `visiblePart: (i, part) => i !== 0 || part !== 11`
leaves room for a custom right hand on the first actor. The gesture skeleton
and camera framing still use the complete pose.

## Animate existing poses

`track` samples one or more bodies by frame, including fractional frames. Keep actor order stable across keys. Repeat the same body at two times for a hold. Pass a timing curve as the second argument to change spacing.

```ts
import { track, recast } from './tween.ts'

const guard = pose({})
const sample = track([[0, guard], [8, jab], [10, jab], [18, guard]])
const midway = sample(4)
const reverse = recast(midway[0], [2, 1, 0], 180)
```

`recast` takes a pelvis position in metres, yaw and roll in degrees, then optional scale and build. The sampler rotates limb bend planes and handles grounded ankles. Author grip paths, obstacle clearance and strike contacts separately. Check the motion with effects off.
