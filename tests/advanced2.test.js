const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const { runSWL } = require('../src/interpreter.js');
const out = code => runSWL(code).text;
const has = (code, re) => assert.match(out(code), re);
const near = (code, want, tol) => { const v = Number(out(code).split('\n').pop()); assert.ok(Math.abs(v - want) <= tol, `${v} not near ${want}`); };
const ex = n => fs.readFileSync(`${__dirname}/../examples/${n}.swl`, 'utf8');

test('science example', () => has(ex('deep-science'), /A_B_: 56\.25%[\s\S]*aabb: 6\.25%[\s\S]*ph 2\.8/));
test('earth example', () => has(ex('deep-earth'), /after rain:[\s\S]*(sunny|cloudy|rain)\]/));
test('build example', () => has(ex('deep-build'), /moment 2000[\s\S]*halfGap[\s\S]*type turbulent[\s\S]*\[330, 660, 990/));
test('reaction A to B follows the exponential', () => near('say(reactionnetwork({A:1},[{from:["A"],to:["B"],rate:1}],2).A)', Math.exp(-2), 1e-3));
test('decay chain keeps the total', () => near('say(sum(decaychain(1000,[5,2],10).amounts))', 1000, 0.01));
test('first step of a decay chain is the half life rule', () => near('say(decaychain(1000,[5],10).amounts[0])', 250, 0.01));
test('simple beam with a middle load', () => near('say(beamload({span:4m,point:1000,width:0.1m,height:0.2m}).moment)', 1000, 1e-6));
test('erosion keeps the soil', () => near('let m=heightmap(8,8,1)\nfunction t(g){let s=0\nfor(let i=0;i<len(g);i+=1){s+=sum(g[i])}\nreturn s}\nsay(t(erode(m,20))-t(m))', 0, 0.05));
test('same seed, same weather', () => has('say(tojson(forecast(10,5))==tojson(forecast(10,5)))', /true$/));
test('genes must match', () => has('genes("Aa","Bb")', /same genes/));
