const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const { runSWL } = require('../src/interpreter.js');
const out = code => runSWL(code).text;
const has = (code, re) => assert.match(out(code), re);
const near = (code, want, tol) => { const v = Number(out(code).split('\n').pop()); assert.ok(Math.abs(v - want) <= tol, `${v} not near ${want}`); };
const ex = n => fs.readFileSync(`${__dirname}/../examples/${n}.swl`, 'utf8');

test('push energy', () => has(ex('push'), /kinetic 125, friction 0, climb 0, total 125[\s\S]*friction 235\.44, climb 0, total 360\.44/));
test('circuit solver', () => has(ex('circuit-solver'), /node a: 12 V\nnode b: 6 V[\s\S]*a -> b \(4 ohm\): 1\.5 A[\s\S]*b -> 0 \(8 ohm\): 0\.75 A/));
test('lab example', () => has(ex('lab'), /limiting: O2[\s\S]*makes 36\.03\d* g H2O[\s\S]*type circle[\s\S]*6 \[\[0, 0\]/));
test('flight without drag matches the formula', () => near('say(flight({speed:20,angle:45,coefficient:0}).range)', 400 / 9.81, 0.15));
test('drag shortens a flight', () => has('say(flight({speed:30,angle:45,mass:0.145kg,area:0.0043}).range < 80)', /true$/));
test('isothermal work equals heat', () => has('let g=gasprocess({type:"isothermal",moles:1,temperature:300,v1:1,v2:2})\nsay(round(g.work), round(g.heat))', /1729 1729$/));
test('adiabatic has no heat', () => near('say(gasprocess({type:"adiabatic",moles:1,temperature:300,v1:1,v2:2}).heat)', 0, 1e-6));
test('predator and prey at balance stay still', () => near('say(predatorprey({prey:20,predators:10,time:10}).prey)', 20, 1e-6));
test('warming approaches sensitivity', () => near('say(warming({co2:560,years:1000}).now)', 3, 0.001));
test('floating circuit is rejected', () => has('circuit([{from:"a",to:"b",ohm:1}])', /ground/));
test('two shorted batteries are rejected', () => has('circuit([{from:"a",to:"0",volts:1},{from:"a",to:"0",volts:2}])', /no single solution/));
test('friction needs distance', () => has('pushenergy({mass:1kg,speed:1,friction:0.5})', /need a distance/));
test('no route', () => has('say(route([".#."],[0,0],[2,0]).cost)', /^-1$/));
test('constant forces are exact, not one step ahead', () => {
  near('say(chargemotion({charge:1,mass:1,ex:2,time:3}).x)', 9, 1e-6);
  near('say(flight({speed:20,angle:45,coefficient:0}).range)', 400 / 9.81, 0.002);
  near('say(fall(20,1,0.01,0).time)', Math.sqrt(40 / 9.81), 0.001);
});
