const test = require('node:test');
const assert = require('node:assert');
const { runSWL, createSession } = require('../src/interpreter.js');

test('simulate records movement for the playground', () => {
  const m = runSWL('let w=world()\nspawn(w,"b",{position:[0,100]})\nsimulate(w,2)').motion;
  assert.strictEqual(m.frames[0].balls[0][2], 100);
  assert.ok(Math.abs(m.frames.at(-1).balls[0][2] - 80.38) < 1e-6);
  assert.strictEqual(runSWL('say(1)').motion, null);
});
test('a long simulation keeps a limited number of frames', () => {
  const m = runSWL('let w=world()\nspawn(w,"b")\nsimulate(w,90)').motion;
  assert.ok(m.frames.length <= 1200);
  assert.ok(Math.abs(m.frames.at(-1).t - 90) < 1e-6);
});
test('the prompt hides spawn and simulate numbers', () => {
  const s = createSession();
  s.eval('let w=world()');
  assert.strictEqual(s.eval('spawn(w,"b")'), '');
  assert.strictEqual(s.eval('simulate(w,1)'), '');
});
