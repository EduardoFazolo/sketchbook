// One-time migration of a trusted, static BrushStudy. Emit editable paths,
// native rig definitions and sparse clip controls, never rendered pixels.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { asStudy } from './host.ts';
import { evaluate } from './compile.ts';
import { dials, type Look, type BrushStudy } from '../host/accidents.ts';
import type { Rig, Pose, Point } from '../host/rig.ts';
const q = (s: string) =>
  '"' +
  Array.from(s, (c) =>
    c === '"' || c === '\\'
      ? '\\' + c
      : c.charCodeAt(0) < 32
        ? '\\u{' + c.charCodeAt(0).toString(16) + '}'
        : c,
  ).join('') +
  '"';
function number(x: number) {
  if (!Number.isFinite(x)) throw Error('Nonfinite value');
  const s = String(x);
  return /^-?\d+$/.test(s) ? s + '.0' : s;
}
const xy = (p: Point) => '[' + p.map(number).join(',') + ']';
const vec = (items: string[]) => 'vec![\n' + items.join(',\n') + '\n]';
const pose = (p: Pose) =>
  'pose(&[' +
  Object.entries(p)
    .map(([k, v]) => '(' + q(k) + ',' + number(v) + ')')
    .join(',') +
  '])';
function rigSource(r: Rig) {
  const { body: b, head: h, face: f } = r;
  const legs = r.legs.map(
    (l) =>
      `Leg{id:${q(l.id)}.into(),root:${xy(l.root)},joint:${xy(l.joint)},tip:${xy(l.tip)},blend:${number(l.blend)},min_reach:${number(l.minReach)},max_swing:${number(l.maxSwing)}}`,
  );
  const tails = r.tails.map(
    (t) => `Strand{id:${q(t.id)}.into(),limit:${number(t.limit)},points:vec![${t.points.map(xy)}]}`,
  );
  const clips = r.clips.map((c) => {
    const e = c.contact;
    const contact = e
      ? `Some(Contact{part:${q(e.part)}.into(),t:${number(e.t)},hold:${number(e.hold)},offset:${xy(e.offset ?? [0, 0])}})`
      : 'None';
    return `Clip{name:${q(c.name)}.into(),seconds:${number(c.seconds)},contact:${contact},keys:${vec(c.keys.map((k) => '(' + number(k.t) + ',' + pose(k.pose) + ')'))}}`;
  });
  return `let r=Rig{
 body:Body{pivot:${xy(b.pivot)},travel:${xy(b.travel)},tilt:${number(b.tilt)},arch_span:${number(b.archSpan)}},
 head:${h ? `Some(Head{pivot:${xy(h.pivot)},handle:${xy(h.handle)},tilt:${number(h.tilt)}})` : 'None'},
 face:${f ? `Some(Face{eye:${xy(f.eye)},eye_angle:${number(f.eyeAngle)},mouth:${xy(f.mouth)},ear_base:${xy(f.earBase)},ear_tip:${xy(f.earTip)},far_ear_base:${xy(f.farEarBase)},far_ear_tip:${xy(f.farEarTip)}})` : 'None'},
 legs:${vec(legs)},tails:${vec(tails)}
 };
 let clips=${vec(clips)};
 let poses:Vec<(&str,Pose)>=${vec(r.poses.map((p) => '(' + q(p.name) + ',' + pose(p.pose) + ')'))};
 `;
}
export function migrate(study: BrushStudy) {
  asStudy({ ...study, format: 'sketchbook/paths/1' });
  const { rig } = study;
  const labels = rig
    ? [...rig.legs, ...rig.tails].map(
        (p) => `(${q(p.id)},${q(p.label)},&[${'points' in p ? (p.forms ?? []) : ''}])`,
      )
    : [];
  const paths = study.strokes.map((s) => {
    let path = `path(${q(s.d)},${q(s.color)},${number(s.width)},${q(s.part ?? '')})`;
    const b = s.brush;
    if (b?.clip) {
      path = `String::from(${q(JSON.stringify({ d: s.d, color: s.color, width: s.width, part: s.part, pass: s.pass, brush: b }))})`;
    } else if (b) {
      const settings = [b.load ?? 0.94, b.dry ?? 0.18, b.mix ?? 0, b.variation ?? 0.32].map(number);
      path = `tufts(${path},${q(b.tip)},${settings},${s.pass ?? 1},&[${(b.profile ?? []).map(number)}])`;
      if (b.density !== undefined || b.perspective !== undefined || b.ink !== undefined)
        path = `map_brush(${path},${number(b.density ?? 0.55)},${number(b.perspective ?? 0.6)},${number(b.ink ?? 0.5)})`;
    } else if (s.pass !== undefined) {
      path = `String::from(${q(JSON.stringify({ d: s.d, color: s.color, width: s.width, part: s.part, pass: s.pass }))})`;
    }
    return `path_options(${path},${!!s.keep},${!!s.fixed},&[${s.forms ?? []}])`;
  });
  return `use book::*;
use motion::*;
fn main(){
 ${rig ? rigSource(rig) + 'let rig=rig_json(&r,&poses,&clips);' : ''}
 let paths=${vec(paths)};
 let drawing=study(${q(study.title)},${study.width},${study.height},${q(study.paper)},&paths,${rig ? 'Some(&rig)' : 'None'});
 ${study.artStyle ? `let drawing=styled(drawing,${q(study.artStyle)});` : ''}
 println!("{}",variants(drawing,&[${(study.forms ?? []).map(q)}],&[${labels}]));
}
`;
}
if (import.meta.main) {
  const [source, out] = process.argv.slice(2);
  if (!source || !out?.endsWith('.rt')) throw Error('import-study.ts <study.ts> <new file.rt>');
  const { study } = await import(resolve(source));
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, migrate(study), { flag: 'wx' });
}

// Only explicit .rt commands run a generator for these interactive controls.
// A saved JSON book or standalone HTML keeps working without the toolchain.
export function sampleMotion(rig: Rig, name: string, phase: number): Pose {
  const index = rig.clips.findIndex((c) => c.name === name);
  if (index < 0) throw Error('Unknown clip');
  return evaluate(`use motion::*;
 fn main(){
 ${rigSource(rig)}
 let result=motion_pose(&r,&clips[${index}],${number(phase)},true);
 let values:Vec<String>=result.iter().map(|(k,v)|format!("{}:{}",quote(k),v)).collect();
 println!("{{{}}}",values.join(","));
 }`);
}
export function looks(parent: Look, round: number, spread: number, forms: number, batches: number): Look[] {
  const fields = dials.map((k) => k + ':' + number(parent[k]).replace(/\.0$/, '')).join(',');
  if (
    ![parent.seed, parent.form, round, spread, forms, batches].every(Number.isSafeInteger) ||
    batches < 1 ||
    batches > 8
  )
    throw Error('Invalid study controls');
  return evaluate(`fn main(){
 let parent=paint::Look{medium:${q(parent.medium)}.into(),color:${q(parent.color)}.into(),night:${!!parent.night},seed:${parent.seed},form:${parent.form},${fields}};
 let mut looks=Vec::new();
 for i in 0..${batches}{
 for look in paint::branch(&parent,${round}+i,${spread},${forms}){looks.push(look.json());}
 }
 println!("{}",book::list(&looks));
 }`);
}
