// Node has no WebGL, so these cover the parser and the CPU fallback; open gpu-test.html to check the GPU
const test = require('node:test');
const assert = require('node:assert');
const { runSWL } = require('../src/interpreter.js');
const is = (code, want) => assert.strictEqual(runSWL(code).text, want);
const has = (code, re) => assert.match(runSWL(code).text, re);

test('map over indexes', () => is('say(gpumap("i * i", 5))', '[0, 1, 4, 9, 16]'));
test('map over two lists', () => is('say(gpumap("a * b + 1", [1,2,3], [4,5,6]))', '[5, 11, 19]'));
test('degrees and negative powers', () => is('say(gpumap("sin(a) + pow(b, 3)", [30,90], [-2,2]))', '[-7.5, 9]'));
test('sum', () => is('say(gpusum("i", 1000))', '499500'));
test('matrix product', () => is('say(gpumatmul([[1,2],[3,4]], [[5,6],[7,8]]))', '[[19, 22], [43, 50]]'));
test('reports the fallback', () => is('gpusum("1", 3)\nsay(gpuinfo().available, gpuinfo().last)', 'false cpu'));
test('divide by zero is an error', () => has('gpumap("1 / i", 3)', /not a usable number/));
test('invalid math is an error, even in the middle of a formula', () => {
  for (const f of ['pow(0-8, 0.5)', 'log(0-1)', 'sqrt(0-1)', 'pow(0, 0-1)', 'min(log(0-1), 5)', '1 / (1 / i)'])
    has(`gpumap("${f}", 1)`, /not a usable number/);
});
test('negative base with a whole power', () => is('say(gpumap("pow(0-2, i)", 4), gpumap("pow(0, 0)", 1))', '[1, -2, 4, -8] [1]'));
test('only known names reach the shader', () => {
  has('gpumap("x", 3)', /unknown name/);
  has('gpumap("constructor", 3)', /unknown name/);
  has('gpumap("i; discard", 3)', /unexpected/);
  has('gpumap("i }", 3)', /unexpected/);
});
test('deep nesting is rejected', () => has(`gpumap("${'('.repeat(80)}i${')'.repeat(80)}", 3)`, /nested too deeply/));
test('heavy loops stop', () => has('for(let i=0;i<1000;i+=1){gpusum("i",4000000)}', /too much|never stops/));
