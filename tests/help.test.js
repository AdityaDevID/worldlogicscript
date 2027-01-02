const test = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('child_process');
const { runSWL } = require('../src/interpreter.js');
const help = require('../src/help.js');
const gallery = require('../src/gallery.js');
test('every function has help, and no help is left over', () => {
  assert.deepStrictEqual(help.names().sort(), Object.keys(SWL.BUILTIN).sort());
});
test('every help example runs and shows something', () => {
  SWL.readInput = () => 'Ana';
  for (const name of help.names()) {
    const { text } = runSWL(help.find(name).example);
    assert.doesNotMatch(text, /(Error|Failure) \(line|^Done\. Nothing/m, name);
  }
});
test('search and spelling hints', () => {
  assert.strictEqual(help.search('drop')[0], 'drop');
  assert.match(help.text('dorp'), /drop/);
});
test('swl help', () => {
  assert.match(execFileSync(process.execPath, [`${__dirname}/../bin/swl.js`, 'help', 'drop'], { encoding: 'utf8' }), /drop - Free fall/);
});
test('gallery animations move', () => {
  for (const g of gallery) assert.ok(runSWL(g.code).motion?.frames.length > 1, g.id);
});
