const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const { runSWL } = require('../src/interpreter.js');
const last = code => runSWL(code).text.split('\n').pop();
const xor = 'let n = network(2, [6, 4], 1, 3)\ntrain(n, [[[0,0],[0]], [[0,1],[1]], [[1,0],[1]], [[1,1],[0]]], 5000, 0.8)\n';
test('a network with two hidden layers learns xor', () => {
  assert.strictEqual(last(xor + 'say(round(think(n,[0,0])[0]), round(think(n,[0,1])[0]), round(think(n,[1,0])[0]), round(think(n,[1,1])[0]))'), '0 1 1 0');
});
test('a deep network survives saving and loading', () => assert.strictEqual(last(xor + 'say(think(n,[1,0])[0] == think(loadnet(savenet(n)),[1,0])[0])'), 'true'));
test('too many layers are rejected', () => assert.match(last('network(2, [2,2,2,2,2], 1)'), /at most 4/));
test('gpuparticles matches the formula', () => {
  assert.strictEqual(last('let p = gpuparticles(100, 0, 2)\nsay(len(p[0]), p[1][0])'), '100 -19.62');
});
test('VS Code grammar knows every built-in', () => {
  const g = fs.readFileSync(`${__dirname}/../editors/vscode/syntaxes/swl.tmLanguage.json`, 'utf8');
  const names = JSON.parse(g).patterns.find(p => p.name === 'support.function.swl').match.split('(')[1].split(')')[0].split('|');
  assert.deepStrictEqual(names, Object.keys(SWL.BUILTIN).sort());
});
