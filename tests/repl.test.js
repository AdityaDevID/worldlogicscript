const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { execFileSync } = require('child_process');
const { runSWL, createSession } = require('../src/interpreter.js');

const cli = (args, input) => execFileSync(process.execPath, [path.join(__dirname, '..', 'bin', 'swl.js'), ...args], { input, encoding: 'utf8' });

test('a session keeps variables and shows values', () => {
  const s = createSession();
  assert.strictEqual(s.eval('let h = 10m'), '');
  assert.strictEqual(s.eval('h / 2'), '5 m');
  assert.strictEqual(s.eval('say("hi")'), 'hi');
  assert.match(s.eval('nope'), /Name Error/);
  assert.strictEqual(s.eval('h'), '10 m');
});
test('a session knows when a bracket is open', () => {
  const s = createSession();
  assert.ok(s.incomplete('function f() {'));
  assert.ok(!s.incomplete('say("{")'));
});
test('a session reports a support only when its load changes', () => {
  const s = createSession();
  s.eval('let p = support({width: 1m, material: "steel"})');
  assert.match(s.eval('place(building("A", {mass: 100kg}), p)'), /A: STANDING/);
  assert.strictEqual(s.eval('1 + 1'), '2');
});
test('command line prompt', () => {
  assert.strictEqual(cli([], 'let a = 2\nfunction f() {\n  return a * 3\n}\nf()\n.reset\na\n.exit\n'),
    '6\nAll variables are forgotten.\nName Error (line 1): "a" has not been created\n');
  assert.match(cli(['--version']), /^\d+\.\d+\.\d+\n$/);
});
test('suggestions for misspelled names', () => {
  const is = (src, re) => assert.match(runSWL(src).text, re);
  is('sey("a")', /Did you mean "say"\?/);
  is('wrold()', /Did you mean "world"\?/);
  is('let tinggi=1\nsay(tingi)', /Did you mean "tinggi"\?/);
  is('let o={mass:1}\nsay(o.mas)', /Did you mean "mass"\?/);
  assert.doesNotMatch(runSWL('say(qqqqqqq)').text, /Did you mean/);
});
