import test from 'node:test';
import assert from 'node:assert/strict';
import { rustSource } from './native.ts';

test('only code is normalized for rustc', () => {
  const code = `// <- header
#![dialect(Rust)]`;
  assert.throws(() => rustSource('#![dialect(Other)]'));
  assert.ok(!rustSource('#![dialect(Rust)]\nfn main(){}').includes('dialect'));
  assert.ok(rustSource(code).includes('// <- header'));
  const body = `fn main(){ /* a /* <- */ <- */ let s = r#"<- "x" <-"#; let c = '<'; let q = '\\''; let t: &'static str = "<-\\"<-"; if n<-10 {} }`;
  assert.equal(rustSource(body), body.replace('n<-10', 'n< -10'));
});
