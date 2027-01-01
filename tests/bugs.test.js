const test = require('node:test');
const assert = require('node:assert');
const { runSWL } = require('../src/interpreter.js');
const out = code => runSWL(code).text;
const nums = code => out(code).split('\n').pop().match(/-?\d+(\.\d+)?/g).map(Number);
const flat = 'let w = world({ gravity: [0, 0], ground: false })\n';
test('tiny numbers are not shown as 0', () => {
  assert.strictEqual(out('say(0.0001, 1 / 3000, cos(90))'), '0.0001 0.000333 0');
});
for (const [what, body] of [['box', 'shape: "box", size: [0.5, 0.5]'], ['ball', 'radius: 0.2']]) {
  test(`a fast ${what} cannot jump through a thin box`, () => {
    const [x] = nums(`${flat}spawn(w, "wall", { position: [10, 0], shape: "box", size: [0.1, 5], fixed: true })\nspawn(w, "b", { position: [0, 0], velocity: [200, 0], ${body} })\nsimulate(w, 1)\nsay(entity(w, "b").position)`);
    assert.ok(x < 10, x);
  });
}
test('a point resting on a ramp does not fall through', () => {
  const [, y] = nums('let w = world({})\nslope(w, [-5, 5], [5, 5])\nspawn(w, "b", { position: [0, 10] })\nsimulate(w, 3)\nsay(entity(w, "b").position)');
  assert.ok(Math.abs(y - 5) < 0.01, y);
});
test('a ball hitting a ramp from below stays below', () => {
  const [, y] = nums('let w = world({ gravity: [0, 0] })\nslope(w, [-5, 5], [5, 5])\nspawn(w, "b", { position: [0, 2], velocity: [0, 5], radius: 0.5 })\nsimulate(w, 2)\nsay(entity(w, "b").position)');
  assert.ok(y <= 4.5, y);
});
test('misspelled options are errors', () => {
  assert.match(out('world({ gravty: [0, 0] })'), /does not use "gravty"/);
  assert.match(out('let w = world({})\nspawn(w, "a", { postion: [1, 1] })'), /does not use "postion"/);
});
test('rewind also removes ramps added later', () => {
  const [y] = nums('let w = world({ ground: false })\nspawn(w, "b", { position: [0, 10] })\nsnapshot(w)\nslope(w, [-5, 5], [5, 5])\nrewind(w, 0)\nsimulate(w, 2)\nsay(entity(w, "b").position[1])');
  assert.ok(y < 0, y);
});
test('a state must be text', () => assert.match(out('machine({}, {})'), /state must be text/));
test('misspelled options of formulas are errors', () => {
  assert.match(out('ohm({ voltage: 1, current: 1, resistence: 5 })'), /does not use "resistence"/);
  assert.match(out('let b = building("a", { mass: 1kg })\nslide(b, { push: 1, friction: 0, frction: 2 })'), /does not use "frction"/);
});
test('swl exits with 1 when a program fails', () => {
  const fs = require('fs'), os = require('os'), path = require('path');
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'swl-')), 'e.swl');
  fs.writeFileSync(file, 'say(1 / 0)');
  const run = require('child_process').spawnSync(process.execPath, [`${__dirname}/../bin/swl.js`, file]);
  assert.strictEqual(run.status, 1);
});
test('huge output is stopped', () => assert.match(out('let s = "aaaaaaaaaa"\nfor (let i = 0; i < 12; i += 1) { s = s + s }\nfor (let i = 0; i < 100; i += 1) { say(s) }'), /too much text/));
