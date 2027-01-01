const test = require('node:test');
const assert = require('node:assert');
const { runSWL } = require('../src/interpreter.js');
for (const [system, functions, code, want] of require('./deep.cases.js')) {
  test(`${system} (${functions})`, () => {
    const text = runSWL(code).text.split('\n').pop();
    if (want instanceof RegExp) assert.match(text, want); else assert.strictEqual(text, want);
  });
}

test('short recordings still move, with exact time', () => {
  const setup = 'let w=world({gravity:[0,0],ground:false})\nspawn(w,"a",{velocity:[100,0]})\n';
  assert.strictEqual(runSWL(setup + 'say(replayat(replay(w,0.1,50),"a",0.1))').text, '[10, 0]');
  assert.strictEqual(runSWL(setup + 'let p=track(w,"a",0.1,40)\nsay(p[39])').text, '[10, 0]');
});
