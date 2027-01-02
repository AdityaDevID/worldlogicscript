const test = require('node:test');
const assert = require('node:assert');
const { runSWL } = require('../src/interpreter.js');
const out = code => runSWL(code).text.split('\n').pop();
const num = code => Number(out(code));
const near = (got, want, tol) => assert.ok(Math.abs(got - want) <= tol, `${got} not near ${want}`);
// a 30 degree ramp, long enough that the body stays on it for 1 second
const ramp = (world, body) => `let w = world(${world})
slope(w, [0, 10], [17.320508, 0])
spawn(w, "b", { position: [1.25, 9.9], ${body} })
simulate(w, 1)
let v = entity(w, "b").velocity
say(sqrt(v[0] * v[0] + v[1] * v[1]))`;
const G = 9.81, s = 0.5, c = Math.sqrt(3) / 2;
const ball = 'radius: 0.5', crate = 'shape: "box", size: [1, 1], angle: -30';
// start each body exactly touching the ramp
const on = (world, body) => ramp(world, body).replace('position: [1.25, 9.9]', 'position: [1.25, 9.855662]');
test('a ball with grip rolls: 5/7 g sin θ', () => near(num(on('{ grip: 0.8 }', ball)), 5 / 7 * G * s, 0.1));
test('without grip it slides: g sin θ', () => near(num(on('{}', ball)), G * s, 0.1));
test('a box on a ramp: g (sin θ - μ cos θ)', () => near(num(on('{ grip: 0.2 }', crate)), G * (s - 0.2 * c), 0.1));
test('a box holds still when grip > tan θ', () => near(num(on('{ grip: 0.8 }', crate)), 0, 0.05));
test('a ball on flat ground ends rolling at 5/7 of its speed', () => {
  const code = 'let w = world({ grip: 0.5 })\nspawn(w, "b", { position: [0, 1], radius: 1, velocity: [7, 0] })\nsimulate(w, 3)\n';
  near(num(code + 'say(entity(w, "b").velocity[0])'), 5, 0.05);
  near(num(code + 'say(entity(w, "b").spin)'), -5, 0.05);
});
test('a sliding box stops after v² / 2μg', () => near(num('let w = world({ grip: 0.5 })\nspawn(w, "b", { position: [0, 0.5], shape: "box", size: [1, 1], velocity: [5, 0] })\nsimulate(w, 3)\nsay(entity(w, "b").position[0])'), 25 / (2 * 0.5 * G), 0.06));
test('stacked boxes stay stacked', () => near(num('let w = world({ grip: 0.5 })\nspawn(w, "a", { position: [0, 0.5], shape: "box" })\nspawn(w, "b", { position: [0, 1.5], shape: "box" })\nspawn(w, "c", { position: [0, 2.5], shape: "box" })\nsimulate(w, 10)\nsay(entity(w, "c").position[1])'), 2.5, 0.05));
test('a ball lands on a box', () => near(num('let w = world({})\nspawn(w, "a", { position: [0, 0.5], shape: "box", fixed: true })\nspawn(w, "b", { position: [0, 3], radius: 0.5 })\nsimulate(w, 4)\nsay(entity(w, "b").position[1])'), 1.5, 0.05));
test('wrong shapes are rejected', () => {
  assert.match(out('let w = world({})\nspawn(w, "a", { shape: "cone" })'), /shape must be/);
  assert.match(out('let w = world({})\nspawn(w, "a", { shape: "box", radius: 1 })'), /box needs/);
});
const push = (size, extra = '') => `let w = world({ grip: 0.9 })\nspawn(w, "b", { position: [0, ${size[1] / 2}], shape: "box", size: [${size}], velocity: [5, 0] ${extra} })\nsimulate(w, 3)\nsay(entity(w, "b").angle)`;
test('a tall box that brakes hard tips over, a flat one does not', () => {
  assert.ok(Math.abs(num(push([0.4, 2]))) > 80);
  near(num(push([2, 0.5])), 0, 2);
});
test('a tall box tumbles on a steep ramp', () => assert.ok(Math.abs(num(ramp('{ grip: 1 }', 'shape: "box", size: [0.4, 1.6], angle: -30') .replace(/say\(sqrt.*$/, 'say(entity(w, "b").angle)'))) > 60));
test('a tilted box falls flat', () => near(Math.abs(num('let w = world({ grip: 0.5 })\nspawn(w, "b", { position: [0, 2], shape: "box", angle: 30 })\nsimulate(w, 5)\nsay(entity(w, "b").angle)')) % 90, 0, 1));
test('the terminal draws a lying box wider than tall', () => {
  const { view } = require('../src/animate.js');
  const shot = { t: 0, springs: [], balls: [[0, 0, 0.2, 0, Math.PI / 2, 0.4, 2]] };
  const rows = view({ frames: [shot], ground: true }, 40, 20)(shot).filter(l => l.includes('o'));
  assert.ok(rows.length > 0 && rows.length < 6, rows.join('\n'));
});
