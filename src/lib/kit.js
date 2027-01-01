// WorldLogicScript: shared helpers for the world modules (MIT)
(S => {
const { fail, num, fmt, isDict, BUILTIN } = S;
const def=map=>{for(const[k,v]of Object.entries(map)){if(Object.hasOwn(BUILTIN,k))throw new Error('duplicate built-in '+k);BUILTIN[k]=v}};
const show=x=>typeof x=='number'?String(+x.toPrecision(5)):fmt(x);
const real=(v,name)=>{const[n,u]=num(v);if(u)fail('Unit Error',name+' must be a plain number');if(!Number.isFinite(n))fail('Logic Error',name+' must be a finite number');return n};
const pos=(v,name)=>{const n=real(v,name);if(!(n>0))fail('Logic Error',name+' must be more than zero');return n};
const zero=(v,name)=>{const n=real(v,name);if(n<0)fail('Logic Error',name+' cannot be negative');return n};
const whole=(v,name,min,max)=>{const n=real(v,name);if(!Number.isInteger(n)||n<min||n>max)fail('Logic Error',`${name} must be a whole number from ${min} to ${max}`);return n};
const list=(v,name='value',min=1)=>Array.isArray(v)&&v.length>=min&&v.length<=10000?v:fail('Function Failure',`${name} needs a list with at least ${min} item(s)`);
const nums=(v,name,min=1)=>list(v,name,min).map(x=>real(x,name));
const dict=(v,use)=>isDict(v)?v:fail('Function Failure','use '+use);
const func=(f,name)=>typeof f=='function'?f:fail('Function Failure',name+' needs a function name, without ()');
const text=(v,name)=>typeof v=='string'?v:fail('Function Failure',name+' must be text');
const pick=(table,key,name)=>Object.hasOwn(table,key)?table[key]:fail('Function Failure',`${name} knows: ${Object.keys(table).join(', ')}`);
// heavy work counts toward the program limit, so nothing can freeze the page
const cost=n=>{if((S.steps+=Math.ceil(n))>100000)fail('Logic Error','too much to simulate, use smaller numbers')};
const tidy=v=>{if(typeof v!='number')return v;if(!Number.isFinite(v))fail('Logic Error','the result is not a usable number');return +v.toPrecision(10)};
const out=(kind,props,msg)=>{for(const k in props)props[k]=tidy(props[k]);if(msg!==null)BUILTIN.say(msg??`${kind}: ${Object.entries(props).map(([k,v])=>k+' '+show(v)).join(', ')}`);return{kind,props}};
// a formula takes { ... }. spec per input: "+" above zero, "0" zero or more, "*" any; then an optional unit and =default
function formula(name,spec,calc){
  def({[name]:o=>{
    dict(o,`${name}({ ${Object.keys(spec).join(', ')} })`);
    for(const k of Object.keys(o))if(!Object.hasOwn(spec,k))fail('Function Failure',`${name}() does not use "${k}"`);
    const a={};
    for(const[k,s]of Object.entries(spec)){
      const[,rule,unit,dflt]=/^([+0*])([a-z]*)(?:=(.+))?$/.exec(s);
      let v=o[k];
      if(v===undefined){if(dflt===undefined)fail('Function Failure',`${name}() needs ${k}`);v=+dflt}
      if(unit&&v?.u==unit)v=v.n;
      a[k]=(rule=='+'?pos:rule=='0'?zero:real)(v,k);
    }
    return out(name,calc(a));
  }});
}
Object.assign(S,{kit:{def,show,real,pos,zero,whole,list,nums,dict,func,text,pick,cost,tidy,out,formula}});
})(globalThis.SWL ||= {});
