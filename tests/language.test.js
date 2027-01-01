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
test('stacked bodies rest without sinking', () => {
  for (const bounce of [0, 0.5]) is(`let w=world({bounce:${bounce}})\nfor(let i=0;i<5;i+=1){spawn(w,"b"+i,{position:[0,1+2*i],radius:1})}\nsimulate(w,10)\nsay(entity(w,"b4").position, entity(w,"b4").velocity, w.collisions)`, /^\[0, 9\] \[0, 0\] 0$/);
});
test('a dropped ball settles on another', () =>
  is('let w=world({bounce:0.3})\nspawn(w,"a",{position:[0,1],radius:1})\nspawn(w,"b",{position:[0,6],radius:1,mass:3})\nsimulate(w,20)\nsay(entity(w,"a").position, entity(w,"b").position, entity(w,"b").velocity)', /^\[0, 1\] \[0, 3\] \[0, 0\]$/));
test('seed repeats random results', () => {
  const src = 'seed(7)\nsay(chance(0.5), random(1,1000))\nparticles(50,5,1)\nevolve({size:50,generations:5})';
  assert.strictEqual(runSWL(src).text, runSWL(src).text);
  assert.notStrictEqual(runSWL(src).text, runSWL(src.replace('seed(7)', 'seed(8)')).text);
  is('seed(1.5)', /Logic Error/);
});
test('missing values are named clearly', () => {
  is('typeof()', /needs a value/);
  is('remove(world())', /name must be text/);
});
test('an off-center ball falls and pushes the lower one the other way', () =>
  is('let w=world({bounce:0})\nspawn(w,"a",{position:[0,1],radius:1})\nspawn(w,"b",{position:[0.01,3],radius:1})\nsimulate(w,3)\nlet a=entity(w,"a")\nlet b=entity(w,"b")\nsay(a.position[0]<0, b.position[0]>1, b.position[1]<1.1, totals(w).momentum[0]<0.001 && totals(w).momentum[0]>0-0.001)', /true true true true$/));
