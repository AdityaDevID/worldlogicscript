const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const { runSWL, registerPlugin, registerPackage } = require('../src/interpreter.js');
const { runParallel } = require('../src/parallel.js');
const has = (code, re) => assert.match(runSWL(code).text, re);
const ex = (name, re) => test('example ' + name, () => has(fs.readFileSync(`${__dirname}/../examples/${name}.swl`, 'utf8'), re));

ex('physics', /force 20[\s\S]*size 5[\s\S]*magnification -0\.5[\s\S]*left 25/);
ex('chemistry', /2 H2 \+ O2 -> 2 H2O[\s\S]*4 Fe \+ 3 O2 -> 2 Fe2O3[\s\S]*CH4 \+ 2 O2 -> CO2 \+ 2 H2O/);
ex('calculus', /slope at 3: 6[\s\S]*area 0\.\.3: 9[\s\S]*root: 1\.414[\s\S]*y\(1\): 0\.368[\s\S]*\[1, 3\]/);
ex('logic', /\[wet, slippery\][\s\S]*\[bird, animal\][\s\S]*\[core, lib, app\][\s\S]*choice b/);
ex('ai', /\[0, 0\] -> 0\n\[0, 1\] -> 1\n\[1, 0\] -> 1\n\[1, 1\] -> 0[\s\S]*value 20/);
ex('world', /after 1 s: \[2, 5\.046\]\nrewound: \[0, 10\]/);
ex('earth', /celsius -4\.5[\s\S]*total 1060[\s\S]*sediment/);
ex('life', /-> MAW[\s\S]*fox 3[\s\S]*rate 5/);
ex('engineering', /health: 50\nrobot: 3 4[\s\S]*pin 13: 1/);
ex('tools', /27\.778 212[\s\S]*16 8[\s\S]*Tower$/);

test('cannot balance impossible reaction', () => has('balance(["H2"],["O2"])', /Logic Error/));
test('bad chemical formula', () => has('molecule("Xx2")', /Logic Error/));
test('dependency circle', () => has('depends({a:["b"],b:["a"]})', /depends on itself/));
test('attempt catches errors', () => has('function f(){return 1/0}\nsay(attempt(f).ok)', /^false$/));
test('attempt cannot hide endless loops', () => has('function f(){while(true){}}\nattempt(f)\nsay("no")', /never stops/));
test('unit conversion mismatch', () => has('convert(1,"m","kg")', /Unit Error/));
test('heavy work stops', () => has('function f(x){return x}\nfor(let i=0;i<1000;i+=1){integrate(f,0,1,2000)}', /too much|never stops/));
test('records reset each run', () => { has('record("a",1)\nsay(len(history("a")))', /^1$/); has('say(len(history("a")))', /^0$/); });
test('plugin and package from JavaScript', () => {
  registerPlugin('hello', { greet: () => 'hi from js' });
  registerPackage('extra', { source: 'function triple(x) { return x * 3 }' });
  has('use("hello")\nuse("extra")\nsay(greet(), triple(3))', /^hi from js 9$/);
});
test('parallel programs', async () => {
  const out = await runParallel(['say(1)', 'say(2)', 'say(nope)'], { threads: 2 });
  assert.deepStrictEqual(out.slice(0, 2), ['1', '2']);
  assert.match(out[2], /Name Error/);
});
