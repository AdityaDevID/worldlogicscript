// WorldLogicScript: shared state and helpers (MIT)
(S => {
class Err{constructor(type,msg,line){Object.assign(this,{type,msg,line})}}
const fail=(t,m)=>{throw new Err(t,m,S.line)};
const Q=(n,u='')=>u?{n,u}:n;
const num=v=>typeof v=='number'?[v,'']:v&&v.u?[v.n,v.u]:fail('Unit Error','expected a number');
// text of any value, with a size limit so huge or self-containing values stop safely
function fmt(value){
  let nodes=20000,chars=100000;
  const tooBig=()=>fail('Logic Error','this value is too large to show, or contains itself');
  const go=(v,depth)=>{
    if(--nodes<0||depth>20)tooBig();
    let s;
    if(Array.isArray(v))return '['+v.map(x=>go(x,depth+1)).join(', ')+']';
    if(v&&v.u)s=(Math.abs(v.n)<0.001&&Math.abs(v.n)>1e-9?+v.n.toPrecision(3):+v.n.toFixed(3))+' '+v.u;
    // tiny numbers keep 3 digits; leftovers of rounding (like cos(90)) still show as 0
    else if(typeof v=='number')s=String(Math.abs(v)<0.001&&Math.abs(v)>1e-9?+v.toPrecision(3):+v.toFixed(3));
    else if(typeof v=='function')s='function';
    else if(v===undefined)s='';
    else if(v&&v.kind)s=v.kind+(v.name!==undefined?' "'+v.name+'"':'');
    else if(isDict(v))return '{'+Object.keys(v).map(k=>k+': '+go(v[k],depth+1)).join(', ')+'}';
    else s=String(v);
    if((chars-=s.length)<0)tooBig();
    return s;
  };
  return go(value,0);
}
// an object written by the user as { ... }; engine results always have a kind
const isDict=v=>!!v&&Object.getPrototypeOf(v)===Object.prototype&&!Object.hasOwn(v,'kind');
const truthy=v=>v&&v.u?v.n!==0:!!v;

function positive(v,u,name){const[n,w]=num(v);if(w!=u)fail('Unit Error',`${name} needs ${u}`);if(!(n>0))fail('Logic Error',name+' must be more than zero');return n}
const free=(b,use)=>{
  if(b?.kind!='building')fail('Function Failure',`use ${use}`);
  if(S.placed.some(p=>p.items.includes(b)))fail('Function Failure',`"${b.name}" is on a support and cannot be moved`);
  return b.props.mass.n*9.81;
};
const two=x=>+x.toFixed(2);
// like two(), but small answers keep 4 significant digits instead of turning into 0
const keep=x=>Math.abs(x)>=1?+x.toFixed(2):+x.toPrecision(4);
const plain=(v,name)=>{const[n,u]=num(v);if(u||!Number.isFinite(n))fail('Unit Error',name+' must be a plain number');return n};
const body=(b,use)=>{if(b?.kind!='building')fail('Function Failure',`use ${use}`);return b.props.mass.n};
const BUILTIN={};
Object.assign(BUILTIN, {
  // seed(n): every random function after this gives the same results each run
  seed:n=>{
    const[v,u]=num(n);if(u||!Number.isInteger(v)||v<0||v>1e9)fail('Logic Error','seed must be a whole number from 0 to 1000000000');
    let s=v%2147483646+1;for(let i=0;i<3;i++)s=s*48271%2147483647;
    S.random=()=>(s=s*48271%2147483647)/2147483647;
  },
  say:(...a)=>{if(S.out.length>200)fail('Logic Error','too many say() lines');const line=a.map(fmt).join(' ');if(S.out.reduce((n,l)=>n+l.length,line.length)>200000)fail('Logic Error','say() has printed too much text');S.out.push(line)}
});
Object.assign(S,{Err,fail,Q,num,fmt,isDict,truthy,positive,free,two,keep,plain,body,BUILTIN,random:Math.random,line:1,out:[],placed:[],steps:0,depth:0});
})(globalThis.SWL ||= {});
