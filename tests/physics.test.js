const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const { runSWL } = require('../src/interpreter.js');
const cases = require('./physics.cases.js');
const doc = fs.readFileSync(`${__dirname}/../PHYSICS.md`, 'utf8');
const plain = n => n.toFixed(12).replace(/\.?0+$/, '');
for (const [name, , , code, expected] of [...cases.mechanics, ...cases.electricity]) {
  test(`textbook values: ${name}`, () => {
    const checks = Object.entries(expected).map(([key, want]) => {
      const got = key ? `r.${key}` : 'r';
      // within 0.1%, or half of the last printed decimal
      return typeof want == 'boolean' ? `assert(${got} == ${want}, "${key}")`
        : `assert(abs(${got} - (${plain(want)})) <= ${plain(Math.max(Math.abs(want) * 0.001, Math.abs(want) >= 1 ? 0.006 : 0))}, "${key}", ${got})`;
    });
    const { text } = runSWL([code, ...checks].join('\n'));
    assert.doesNotMatch(text, /(Error|Failure) \(line/);
    assert.ok(doc.includes(code), 'example missing from PHYSICS.md');
  });
}
