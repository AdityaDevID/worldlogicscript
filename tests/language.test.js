const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { runSWL } = require('../src/interpreter.js');
const is = (src, re) => assert.match(runSWL(src).text, re);

test('break and continue', () => {
  is('for(let i=0;i<9;i+=1){if(i==1){continue}\nif(i==4){break}\nsay(i)}', /^0\n2\n3$/);
  is('let i=0\nwhile(true){i+=1\nif(i<3){continue}\nbreak}\nsay(i)', /^3$/);
  is('break', /only works inside a loop/);
  is('while(true){function f(){continue}\nbreak}', /only works inside a loop/);
});
test('null', () => is('let a=null\nsay(a, a==null, a==0, !a)', /^null true false true$/));
test('escapes in text', () => is('say("dia bilang \\"halo\\"")', /^dia bilang "halo"$/));
test('tiny mass and size', () => {
  is('let b=building("debu",{mass:0.000000000001kg})\nsay("ok")', /^ok$/);
  is('building("x",{mass:0kg})', /Logic Error/);
});
test('free fall matches the formula', () =>
  is('let w=world()\nspawn(w,"b",{position:[0,100]})\nsimulate(w,2)\nsay(entity(w,"b").position)', /^\[0, 80\.38\]$/));
test('a body at rest stays at rest', () =>
  is('let w=world({bounce:0.8})\nspawn(w,"b",{radius:1,position:[0,1]})\nsimulate(w,5)\nsay(entity(w,"b").velocity)', /^\[0, 0\]$/));
test('fast small bodies collide', () =>
  is('let w=world({gravity:[0,0],ground:false,bounce:1})\nspawn(w,"a",{velocity:[5000,0],radius:0.01})\nspawn(w,"b",{position:[10,0],radius:0.01})\nsimulate(w,0.1)\nsay(entity(w,"a").velocity, entity(w,"b").velocity)', /^\[0, 0\] \[5000, 0\]$/));
test('every example runs', () => {
  const dir = path.join(__dirname, '..', 'examples');
  for (const f of fs.readdirSync(dir)) assert.doesNotMatch(runSWL(fs.readFileSync(path.join(dir, f), 'utf8')).text, /(Error|Failure) \(line/, f);
});
test('null saves, loads and has a type', () =>
  is('say(tojson({a:null}), fromjson("null"), typeof(null))', /^\{"a":null\} null null$/));
test('null never leaks a JavaScript error', () => {
  for (const f of ['ohm', 'wave', 'support', 'population', 'ecosystem']) is(`${f}(null)`, /^Function Failure \(line 1\): this function cannot use/);
});
test('resting contact is not counted as collisions', () =>
  is('let w=world({bounce:0.5})\nspawn(w,"base",{position:[0,1],radius:1,fixed:true})\nspawn(w,"b",{position:[0,3],radius:1})\nsimulate(w,10)\nsay(w.collisions)', /^0$/));
test('impossibly thin support is an error', () =>
  is(`let s=support({width:0.${'0'.repeat(200)}1m,material:"steel"})\nplace(building("b",{mass:1kg}),s)`, /too thin/));
