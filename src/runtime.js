// WorldLogicScript: runs the tree (MIT)
(S => {
const { fail, Q, num, fmt, positive } = S;
function find(env,n){for(;env;env=env.p)if(n in env.v)return env.v;fail('Name Error',`"${n}" has not been created`)}
const child=p=>({v:Object.create(null),p});
function math(op,a,b){
  if(op=='=='||op=='!=')return (fmt(a)==fmt(b))==(op=='==');
  if(op=='+'&&(typeof a=='string'||typeof b=='string'))return fmt(a)+fmt(b);
  const[x,u]=num(a),[y,w]=num(b);let unit=u||w;
  if('+-<><=>='.includes(op)&&u!=w&&!('<><=>='.includes(op)&&(x===0||y===0)))fail('Unit Error',`cannot use ${u||'plain number'} with ${w||'plain number'}`);
  if(op=='*'&&u&&w)fail('Unit Error','unit × unit is not supported yet');
  if(op=='/'&&w){if(u!=w)fail('Unit Error','these units cannot be divided');unit=''}
  if((op=='/'||op=='%')&&y==0)fail('Logic Error','cannot divide by zero');
  const e=1e-9;
  switch(op){
    case'+':return Q(x+y,unit);case'-':return Q(x-y,unit);case'*':return Q(x*y,unit);
    case'/':return Q(x/y,unit);case'%':return Q(x%y,unit);
    case'<':return x<y-e;case'>':return x>y+e;case'<=':return x<=y+e;case'>=':return x>=y-e;
  }
}
function get(o,k){
  if(o&&o.kind){
    if(o.kind=='support'){if(k=='broken')return S.check(o).broken;if(k=='stress')return +(S.check(o).stress/1e6).toFixed(1);if(k=='material')return o.material}
    if(k=='name')return o.name;
    if(k in o.props)return o.props[k];
  }
  fail('Name Error',`there is no property "${k}"`);
}
function setProp(o,k,v){
  get(o,k);
  if(o.kind!='building'&&o.kind!='support')fail('Function Failure','results cannot be changed');
  if(!(k in o.props))fail('Function Failure',`"${k}" cannot be changed`);
  o.props[k]=Q(positive(v,o.props[k].u,k),o.props[k].u);
}
function spot(list,i){
  if(!Array.isArray(list))fail('Function Failure','only a list can use [ ]');
  if(!Number.isInteger(i)||i<0||i>=list.length)fail('Logic Error',`there is no item ${fmt(i)} in a list of ${list.length}`);
  return i;
}
function run(n,env){
  if(!n)return;
  if(++S.steps>100000)fail('Logic Error','the program never stops. Check your loop');
  const[k,a,b,c,d]=n;
  switch(k){
    case'lit':return a;
    case'var':S.line=b;return find(env,a)[a];
    case'obj':return Object.fromEntries(a.map(([k,v])=>[k,run(v,env)]));
    case'not':return !run(a,env);
    case'neg':{const v=run(a,env);S.line=b;const[x,u]=num(v);return Q(-x,u)}
    case'bin':{
      const x=run(b,env);
      if(a=='&&')return x&&run(c,env);if(a=='||')return x||run(c,env);
      const y=run(c,env);S.line=d;return math(a,x,y);
    }
    case'get':{const o=run(a,env);S.line=c;return get(o,b)}
    case'list':return a.map(x=>run(x,env));
    case'index':{const list=run(a,env),i=run(b,env);S.line=c;return list[spot(list,i)]}
    case'set':{
      if(b[0]=='index'){
        const list=run(b[1],env),i=run(b[2],env);S.line=d;
        const at=spot(list,i),old=list[at];
        let v=run(c,env);S.line=d;
        if(a!='=')v=math(a[0],old,v);
        return list[at]=v;
      }
      const o=b[0]=='get'?run(b[1],env):null;
      let v=run(c,env);S.line=d;
      if(a!='=')v=math(a[0],o?get(o,b[2]):run(b,env),v);
      S.line=d;
      if(o)setProp(o,b[2],v);else find(env,b[1])[b[1]]=v;
      return v;
    }
    case'call':{
      const f=run(a,env),args=b.map(x=>run(x,env));S.line=c;
      if(typeof f!='function')fail('Function Failure','this is not a function');
      return f(...args);
    }
    case'let':env.v[a]=run(b,env);return;
    case'block':{const e=child(env);for(const s of a)run(s,e);return}
    case'if':return run(a,env)?run(b,env):run(c,env);
    case'for':{const e=child(env);run(a,e);while(run(b,e)){run(d,e);run(c,e)}return}
    case'fn':env.v[a]=(...args)=>{
      if(args.length!=b.length)fail('Function Failure',`${a}() needs ${b.length} value(s)`);
      if(++S.depth>100)fail('Function Failure',`${a}() calls itself too many times`);
      const e=child(env);b.forEach((p,i)=>e.v[p]=args[i]);
      try{run(c,e);return ''}catch(x){if(x&&'ret'in x)return x.ret;throw x}finally{S.depth--}
    };return;
    case'return':throw{ret:run(a,env)};
  }
}
Object.assign(S,{child,run});
})(globalThis.SWL ||= {});
