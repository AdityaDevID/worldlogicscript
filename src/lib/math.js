// WorldLogicScript: math, lists, statistics and chance (MIT)
(S => {
const { fail, Q, num, positive, plain, BUILTIN } = S;
const list=v=>Array.isArray(v)?v:fail('Function Failure','expected a list, like [1, 2, 3]');
// numbers that share one unit, from a list or from separate values
function same(values,name){
  const a=values.length==1&&Array.isArray(values[0])?values[0]:values;
  if(!a.length)fail('Logic Error',name+'() needs at least one number');
  const p=a.map(num),u=p[0][1];
  if(p.some(x=>x[1]!=u))fail('Unit Error',name+'() needs numbers with the same unit');
  return[p.map(x=>x[0]),u];
}
const keep=fn=>v=>{const[x,u]=num(v);return Q(fn(x),u)};
const total=a=>a.reduce((x,y)=>x+y,0);
const rad=v=>plain(v,'angle')*Math.PI/180;
const clean=x=>+x.toFixed(10);
Object.assign(BUILTIN, {
  pi:Math.PI,
  abs:keep(Math.abs),round:keep(Math.round),floor:keep(Math.floor),ceil:keep(Math.ceil),
  sqrt:v=>{const x=plain(v,'sqrt()');if(x<0)fail('Logic Error','sqrt() needs zero or more');return Math.sqrt(x)},
  pow:(a,b)=>{const r=plain(a,'base')**plain(b,'power');if(!Number.isFinite(r))fail('Logic Error','pow() has no usable result');return r},
  sin:v=>clean(Math.sin(rad(v))),cos:v=>clean(Math.cos(rad(v))),
  tan:v=>{if(Math.abs(Math.cos(rad(v)))<1e-9)fail('Logic Error','tan() has no value at this angle');return clean(Math.tan(rad(v)))},
  min:(...v)=>{const[a,u]=same(v,'min');return Q(a.reduce((x,y)=>Math.min(x,y)),u)},
  max:(...v)=>{const[a,u]=same(v,'max');return Q(a.reduce((x,y)=>Math.max(x,y)),u)},
  sum:(...v)=>{const[a,u]=same(v,'sum');return Q(total(a),u)},
  average:(...v)=>{const[a,u]=same(v,'average');return Q(total(a)/a.length,u)},
  median:(...v)=>{const[a,u]=same(v,'median');const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return Q(s.length%2?s[m]:(s[m-1]+s[m])/2,u)},
  len:v=>typeof v=='string'?v.length:list(v).length,
  push:(a,v)=>{if(list(a).length>=10000)fail('Logic Error','the list is too long');a.push(v);return a.length},
  pop:a=>list(a).length?a.pop():fail('Logic Error','pop() on an empty list'),
  random:(a,b)=>{
    const x=plain(a,'min'),y=plain(b,'max');
    if(!Number.isInteger(x)||!Number.isInteger(y)||x>y)fail('Logic Error','random(min, max) needs whole numbers, min first');
    return x+Math.floor(Math.random()*(y-x+1));
  }
});
})(globalThis.SWL ||= {});
