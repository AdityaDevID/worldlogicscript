// WorldLogicScript: shared state and helpers (MIT)
(S => {
class Err{constructor(type,msg,line){Object.assign(this,{type,msg,line})}}
const fail=(t,m)=>{throw new Err(t,m,S.line)};
const Q=(n,u='')=>u?{n,u}:n;
const num=v=>typeof v=='number'?[v,'']:v&&v.u?[v.n,v.u]:fail('Unit Error','expected a number');
const fmt=v=>Array.isArray(v)?'['+v.map(fmt).join(', ')+']':v&&v.u?+v.n.toFixed(3)+' '+v.u:typeof v=='number'?String(+v.toFixed(3)):v&&v.kind?v.kind+(v.name?' "'+v.name+'"':''):String(v);

function positive(v,u,name){const[n,w]=num(v);if(w!=u)fail('Unit Error',`${name} needs ${u}`);if(!(n>1e-9))fail('Logic Error',name+' must be more than zero');return n}
const free=(b,use)=>{
  if(b?.kind!='building')fail('Function Failure',`use ${use}`);
  if(S.placed.some(p=>p.items.includes(b)))fail('Function Failure',`"${b.name}" is on a support and cannot be moved`);
  return b.props.mass.n*9.81;
};
const two=x=>+x.toFixed(2);
const plain=(v,name)=>{const[n,u]=num(v);if(u||!Number.isFinite(n))fail('Unit Error',name+' must be a plain number');return n};
const body=(b,use)=>{if(b?.kind!='building')fail('Function Failure',`use ${use}`);return b.props.mass.n};
const BUILTIN={};
Object.assign(BUILTIN, {
  say:(...a)=>{if(S.out.length>200)fail('Logic Error','too many say() lines');S.out.push(a.map(fmt).join(' '))}
});
Object.assign(S,{Err,fail,Q,num,fmt,positive,free,two,plain,body,BUILTIN,line:1,out:[],placed:[],steps:0,depth:0});
})(globalThis.SWL ||= {});
