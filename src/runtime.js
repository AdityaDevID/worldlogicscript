// WorldLogicScript: runs the tree (MIT)
(S => {
const { fail, Q, num, fmt, positive, isDict, truthy } = S;
// edit distance where swapping two neighbouring letters counts as one mistake
function distance(a,b){
  const d=[...Array(a.length+1)].map((_,i)=>[i,...Array(b.length).fill(0)]);
  for(let j=0;j<=b.length;j++)d[0][j]=j;
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
    d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]==b[j-1]?0:1));
    if(i>1&&j>1&&a[i-1]==b[j-2]&&a[i-2]==b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);
  }
  return d[a.length][b.length];
}
// " Did you mean ...?" for a misspelled name, or nothing when no name is close
function hint(word,names){
  if(word.length<3||word.length>40)return '';
  const limit=word.length<5?1:2,common=['say','let','world','spawn','simulate','building','support','place','drop','random','length','push'];
  let best='',score=Infinity;
  for(const n of names){
    if(Math.abs(n.length-word.length)>limit)continue;
    const d=distance(word.toLowerCase(),n.toLowerCase());
    if(d>limit)continue;
    // closer first, then the same first letter, then the most used names
    const s=d*4+(n[0]==word[0]?0:2)+(common.includes(n)?0:1);
    if(s<score){best=n;score=s}
  }
  return best?`. Did you mean "${best}"?`:'';
}
function find(env,n){
  const names=[];
  for(;env;env=env.p){if(n in env.v)return env.v;names.push(...Object.keys(env.v))}
  fail('Name Error',`"${n}" has not been created${hint(n,names)}`);
}
const BREAK={},CONTINUE={};
const child=p=>({v:Object.create(null),p});
const isNum=v=>typeof v=='number'||!!v?.u;
// value equality for numbers, text, lists and objects; engine things are equal only to themselves
function equal(a,b){
  let left=20000;
  const go=(a,b,depth)=>{
    if(--left<0||depth>20)fail('Logic Error','this value is too large to compare, or contains itself');
    if(isNum(a)&&isNum(b)){
      const[x,u]=num(a),[y,w]=num(b);
      return (u==w||(x===0&&!u)||(y===0&&!w))&&(x===y||Math.abs(x-y)<=1e-9*Math.max(1,Math.abs(x),Math.abs(y)));
    }
    if(Array.isArray(a)&&Array.isArray(b))return a.length==b.length&&a.every((x,i)=>go(x,b[i],depth+1));
    if(isDict(a)&&isDict(b)){const k=Object.keys(a);return k.length==Object.keys(b).length&&k.every(n=>Object.hasOwn(b,n)&&go(a[n],b[n],depth+1))}
    return a===b;
  };
  return go(a,b,0);
}
function math(op,a,b){
  if(op=='=='||op=='!=')return equal(a,b)==(op=='==');
  if(op=='+'&&(typeof a=='string'||typeof b=='string')){
    const text=fmt(a)+fmt(b);
    if(text.length>100000)fail('Logic Error','the text is too long');
    return text;
  }
  const[x,u]=num(a),[y,w]=num(b);let unit=u||w;
  if(op=='**'){
    if(u||w)fail('Unit Error','** needs plain numbers');
    const r=x**y;
    if(Number.isNaN(r))fail('Logic Error','a negative number cannot have a fraction as its power');
    if(!Number.isFinite(r))fail('Logic Error','the number is too large');
    return r;
  }
  // a plain 0 works with any unit
  if(['+','-','<','>','<=','>='].includes(op)&&u!=w&&!((x===0&&!u)||(y===0&&!w)||('<><=>='.includes(op)&&(x===0||y===0))))fail('Unit Error',`cannot use ${u||'plain number'} with ${w||'plain number'}`);
  if(op=='*'&&u&&w)fail('Unit Error','unit × unit is not supported yet');
  if(op=='%'&&w&&u!=w)fail('Unit Error','these units cannot be divided');
  if(op=='/'&&w){if(u!=w)fail('Unit Error','these units cannot be divided');unit=''}
  if((op=='/'||op=='%')&&y==0)fail('Logic Error','cannot divide by zero');
  const e=1e-9;
  const finite=r=>Number.isFinite(r)?Q(r,unit):fail('Logic Error','the number is too large');
  switch(op){
    case'+':return finite(x+y);case'-':return finite(x-y);case'*':return finite(x*y);
    case'/':return finite(x/y);case'%':return finite(x%y);
    case'<':return x<y-e;case'>':return x>y+e;case'<=':return x<=y+e;case'>=':return x>=y-e;
  }
}
function get(o,k){
  if(isDict(o)){if(Object.hasOwn(o,k))return o[k]}
  else if(o&&o.kind){
    if(o.kind=='support'){if(k=='broken')return S.check(o).broken;if(k=='stress')return +(S.check(o).stress/1e6).toFixed(1);if(k=='material')return o.material}
    if(k=='name'&&o.name!==undefined)return o.name;
    if(o.props&&Object.hasOwn(o.props,k))return o.props[k];
  }
  const keys=isDict(o)?Object.keys(o):Object.keys(o?.props??{});
  fail('Name Error',`there is no property "${k}"${hint(k,keys)}`);
}
function setProp(o,k,v){
  if(isDict(o)){o[k]=v;return}
  get(o,k);
  if(o.kind!='building'&&o.kind!='support')fail('Function Failure','results cannot be changed');
  if(!Object.hasOwn(o.props,k))fail('Function Failure',`"${k}" cannot be changed`);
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
    case'not':return !truthy(run(a,env));
    case'neg':{const v=run(a,env);S.line=b;const[x,u]=num(v);return Q(-x,u)}
    case'bin':{
      const x=run(b,env);
      if(a=='&&')return truthy(x)?run(c,env):x;if(a=='||')return truthy(x)?x:run(c,env);
      const y=run(c,env);S.line=d;return math(a,x,y);
    }
    case'get':{const o=run(a,env);S.line=c;return get(o,b)}
    case'list':return a.map(x=>run(x,env));
    case'index':{
      let list=run(a,env);const i=run(b,env);S.line=c;
      if(typeof list=='string')list=Array.from(list);
      return list[spot(list,i)];
    }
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
      let r;
      try{r=f(...args)}catch(x){if(x instanceof TypeError)fail('Function Failure','this function cannot use these values (check for null or a missing value)');throw x}
      return r===undefined?'':r;
    }
    case'let':env.v[a]=run(b,env);return;
    case'block':{const e=child(env);for(const s of a)run(s,e);return}
    case'if':return truthy(run(a,env))?run(b,env):run(c,env);
    case'for':{const e=child(env);run(a,e);while(truthy(run(b,e))){
      try{run(d,e)}catch(x){if(x===BREAK)break;if(x!==CONTINUE)throw x}
      run(c,e)}return}
    case'each':{
      const things=run(b,env);S.line=d;
      const list=typeof things=='string'?Array.from(things):Array.isArray(things)?[...things]:isDict(things)?Object.keys(things):fail('Function Failure','for (x in ...) needs a list, a text or a { } value');
      for(const item of list){
        if(++S.steps>100000)fail('Logic Error','the program never stops. Check your loop');
        const e=child(env);e.v[a]=item;
        try{run(c,e)}catch(x){if(x===BREAK)break;if(x!==CONTINUE)throw x}
      }
      return;
    }
    case'break':throw BREAK;
    case'continue':throw CONTINUE;
    case'fn':env.v[a]=(...args)=>{
      if(args.length!=b.length)fail('Function Failure',`${a}() needs ${b.length} value(s)`);
      if(++S.depth>100)fail('Function Failure',`${a}() calls itself too many times`);
      const e=child(env);b.forEach((p,i)=>e.v[p]=args[i]);
      try{run(c,e);return ''}catch(x){if(x&&'ret'in x)return x.ret;throw x}finally{S.depth--}
    };return;
    case'return':throw{ret:run(a,env)};
  }
}
Object.assign(S,{child,run,hint});
})(globalThis.SWL ||= {});
