// WorldLogicScript interpreter (MIT)
const MAT={steel:{s:250e6,E:200e9},concrete:{s:30e6,E:30e9},wood:{s:40e6,E:11e9}};
// melting and boiling points in °C, heat capacity of one state in J/(kg·°C)
const SUB={water:{melt:0,boil:100,c:4186,lo:0,hi:100},iron:{melt:1538,boil:2862,c:449,lo:-50,hi:1538},aluminum:{melt:660,boil:2470,c:897,lo:-50,hi:660},oxygen:{melt:-218.8,boil:-183}};
const REACT={steel:{water:'rusts when air is also present',acid:'corrodes',fire:'loses strength when very hot'},concrete:{acid:'slowly dissolves',fire:'can crack and break off'},wood:{water:'swells and can rot',fire:'burns'}};
const UNIT={m:['m',1],cm:['m',.01],mm:['m',.001],kg:['kg',1],g:['kg',.001],t:['kg',1000]};
class Err{constructor(type,msg,line){Object.assign(this,{type,msg,line})}}
let line=1,out=[],placed=[],steps=0,depth=0;
const fail=(t,m)=>{throw new Err(t,m,line)};
const Q=(n,u='')=>u?{n,u}:n;
const num=v=>typeof v=='number'?[v,'']:v&&v.u?[v.n,v.u]:fail('Unit Error','expected a number');
const fmt=v=>v&&v.u?+v.n.toFixed(3)+' '+v.u:typeof v=='number'?String(+v.toFixed(3)):v&&v.kind?v.kind+(v.name?' "'+v.name+'"':''):String(v);

function lex(src){
  const re=/(\s+|\/\/.*)|(\d+(?:\.\d+)?)([a-z]*)|("[^"\n]*")|([A-Za-z_]\w*)|(==|!=|<=|>=|&&|\|\||[-+*\/]=|[-+*\/%<>=!(){},.:;])|(.)/g;
  const T=[];let m,l=1;
  while(m=re.exec(src)){
    line=l;
    if(m[7])fail('Syntax Error','unexpected character '+m[7]);
    if(m[1]){l+=m[1].split('\n').length-1;continue}
    if(m[2]){
      const u=m[3];if(u&&!UNIT[u])fail('Unit Error','unknown unit "'+u+'"');
      T.push({k:'num',v:u?Q(m[2]*UNIT[u][1],UNIT[u][0]):+m[2],l});
    }else if(m[4])T.push({k:'str',v:m[4].slice(1,-1),l});
    else T.push({k:m[5]?'id':'op',v:m[5]||m[6],l});
  }
  T.push({k:'end',v:'end of file',l});return T;
}

function parse(T){
  let i=0;
  const at=v=>T[i].k!='str'&&T[i].v===v;
  const eat=v=>at(v)&&!!++i;
  const need=v=>{line=T[i].l;if(!eat(v))fail('Syntax Error',`expected "${v}" but found "${T[i].v}"`)};
  const id=()=>{line=T[i].l;if(T[i].k!='id')fail('Syntax Error','expected a name');return T[i++].v};
  const list=(end,fn)=>{const a=[];while(!eat(end)){a.push(fn());if(!eat(',')){need(end);break}}return a};
  const block=()=>{need('{');const a=[];while(!eat('}')){if(T[i].k=='end')need('}');a.push(stmt())}return['block',a]};
  const PREC=[['||'],['&&'],['==','!='],['<','>','<=','>='],['+','-'],['*','/','%']];
  function bin(p){
    if(p==PREC.length)return unary();
    let a=bin(p+1);
    while(PREC[p].some(at)){const t=T[i++];a=['bin',t.v,a,bin(p+1),t.l]}
    return a;
  }
  function unary(){const l=T[i].l;if(eat('!'))return['not',unary(),l];if(eat('-'))return['neg',unary(),l];return post()}
  function post(){
    const t=T[i++];let e;line=t.l;
    if(t.k=='num'||t.k=='str')e=['lit',t.v];
    else if(t.k=='id')e=t.v=='true'||t.v=='false'?['lit',t.v=='true']:['var',t.v,t.l];
    else if(t.v=='('){e=expr();need(')')}
    else if(t.v=='{')e=['obj',list('}',()=>{const k=id();need(':');return[k,expr()]})];
    else fail('Syntax Error',`unexpected "${t.v}"`);
    for(;;){
      const l=T[i].l;
      if(eat('.'))e=['get',e,id(),l];
      else if(eat('('))e=['call',e,list(')',expr),l];
      else return e;
    }
  }
  function expr(){
    const a=bin(0),t=T[i];
    if(t.k=='op'&&['=','+=','-=','*=','/='].includes(t.v)){
      i++;line=t.l;
      if(a[0]!='var'&&a[0]!='get')fail('Syntax Error','cannot assign to this');
      return['set',t.v,a,expr(),t.l];
    }
    return a;
  }
  function stmt(){
    const l=T[i].l;line=l;let s;
    if(eat('let')){const n=id();need('=');s=['let',n,expr()]}
    else if(eat('if')){need('(');const c=expr();need(')');const a=block();s=['if',c,a,eat('else')?(at('if')?stmt():block()):null]}
    else if(eat('while')){need('(');const c=expr();need(')');s=['for',null,c,null,block()]}
    else if(eat('for')){need('(');const a=stmt(),c=expr();need(';');const d=expr();need(')');s=['for',a,c,d,block()]}
    else if(eat('function')){const n=id();need('(');const p=list(')',id);s=['fn',n,p,block()]}
    else if(eat('return'))s=['return',at('}')?['lit','']:expr()];
    else s=expr();
    eat(';');return s;
  }
  const a=[];while(T[i].k!='end')a.push(stmt());return['block',a];
}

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
function positive(v,u,name){const[n,w]=num(v);if(w!=u)fail('Unit Error',`${name} needs ${u}`);if(!(n>1e-9))fail('Logic Error',name+' must be more than zero');return n}
function check(s){
  const m=MAT[s.material],w=s.props.width.n,h=s.props.height.n,W=s.load*9.81;
  const stress=W/(w*w),crit=Math.PI**2*m.E*(w**4/12)/(2*h)**2;
  const min=Math.max(Math.sqrt(W/m.s),(12*W*4*h*h/(Math.PI**2*m.E))**.25);
  return{stress,strength:m.s,buckle:W>crit,broken:stress>m.s||W>crit,min};
}
function get(o,k){
  if(o&&o.kind){
    if(o.kind=='support'){if(k=='broken')return check(o).broken;if(k=='stress')return +(check(o).stress/1e6).toFixed(1);if(k=='material')return o.material}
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
const free=(b,use)=>{
  if(b?.kind!='building')fail('Function Failure',`use ${use}`);
  if(placed.some(p=>p.items.includes(b)))fail('Function Failure',`"${b.name}" is on a support and cannot be moved`);
  return b.props.mass.n*9.81;
};
const two=x=>+x.toFixed(2);
const plain=(v,name)=>{const[n,u]=num(v);if(u||!Number.isFinite(n))fail('Unit Error',name+' must be a plain number');return n};
const body=(b,use)=>{if(b?.kind!='building')fail('Function Failure',`use ${use}`);return b.props.mass.n};
const BUILTIN={
  slide:(b,o={})=>{
    const use='slide(building, { push, friction })',W=free(b,use),m=b.props.mass.n;
    const push=plain(o.push,'push'),mu=plain(o.friction,'friction');
    if(push<0||mu<0)fail('Logic Error','push and friction cannot be negative');
    const limit=mu*W,moving=push>limit+1e-9,friction=two(moving?limit:push),acceleration=moving?two((push-limit)/m):0;
    BUILTIN.say(`Push ${b.name} with ${two(push)} N: friction ${friction} N, ${moving?`it moves, acceleration ${acceleration} m/s²`:'it does not move'}`);
    return{kind:'motion',name:b.name,props:{friction,moving,acceleration}};
  },
  momentum:(b,speed)=>{
    const m=body(b,'momentum(building, speed)'),v=plain(speed,'speed'),momentum=two(m*v),energy=two(m*v*v/2);
    BUILTIN.say(`${b.name} at ${two(v)} m/s: momentum ${momentum} kg·m/s, kinetic energy ${energy} J`);
    return{kind:'motion',name:b.name,props:{momentum,energy}};
  },
  collide:(a,va,b,vb,o={})=>{
    const use='collide(a, speedA, b, speedB, { bounce })',m=body(a,use),n=body(b,use),u=plain(va,'speed'),w=plain(vb,'speed');
    if(a===b)fail('Logic Error','an object cannot collide with itself');
    free(a,use);free(b,use);
    if(u<=w)fail('Logic Error','they never meet: speedA must be more than speedB');
    const e=plain(o.bounce??0,'bounce');
    if(e<0||e>1)fail('Logic Error','bounce must be from 0 to 1');
    const p=m*u+n*w,x=(p+n*e*(w-u))/(m+n),y=(p+m*e*(u-w))/(m+n);
    const speedA=two(x),speedB=two(y),lost=two((m*u*u+n*w*w-m*x*x-n*y*y)/2);
    BUILTIN.say(`${a.name} hits ${b.name}: ${a.name} ${speedA} m/s, ${b.name} ${speedB} m/s, energy lost ${lost} J`);
    return{kind:'collision',name:a.name+' + '+b.name,props:{speedA,speedB,lost}};
  },
  tip:(b,o={})=>{
    const W=free(b,'tip(building, { width, height, push, at })');
    const w=positive(o.width,'m','width'),h=positive(o.height,'m','height'),at=o.at===undefined?h:positive(o.at,'m','at'),push=plain(o.push,'push');
    if(push<0)fail('Logic Error','push cannot be negative');
    if(at>h+1e-9)fail('Logic Error','at cannot be above the object');
    const exact=W*w/2/at,tips=push>exact+1e-9,limit=two(exact),angle=two(Math.atan(w/h)*180/Math.PI),center=two(h/2);
    BUILTIN.say(`Push ${b.name} with ${two(push)} N at ${two(at)} m: ${tips?'it TIPS OVER':'it stays upright'} (limit ${limit} N, center of mass ${center} m high, max tilt ${angle}°)`);
    return{kind:'balance',name:b.name,props:{tips,limit,angle,center}};
  },
  ramp:(b,o={})=>{
    const W=free(b,'ramp(building, { angle, friction, length })'),a=plain(o.angle,'angle'),mu=plain(o.friction??0,'friction');
    if(!(a>0&&a<90))fail('Logic Error','angle must be between 0 and 90 degrees');
    if(mu<0)fail('Logic Error','friction cannot be negative');
    const r=a*Math.PI/180,down=W*Math.sin(r),grip=mu*W*Math.cos(r),slides=down>grip+1e-9;
    const acc=slides?(down-grip)/b.props.mass.n:0,acceleration=two(acc),push=two(down+grip);
    const props={slides,acceleration,push};
    let more='';
    if(o.length!==undefined){
      const len=positive(o.length,'m','length');
      if(slides){props.speed=two(Math.sqrt(2*acc*len));props.time=two(Math.sqrt(2*len/acc));more=`, reaches ${props.speed} m/s after ${props.time} s`}
    }
    BUILTIN.say(`${b.name} on a ${two(a)}° ramp: ${slides?`it slides, acceleration ${acceleration} m/s²${more}`:'it stays still'}. Push up needs ${push} N`);
    return{kind:'machine',name:b.name,props};
  },
  wheel:(b,o={})=>{
    const W=free(b,'wheel(building, { radius, axle })'),R=positive(o.radius,'m','radius'),r=positive(o.axle,'m','axle');
    if(r>=R)fail('Logic Error','axle must be smaller than radius');
    const force=two(W*r/R),advantage=two(R/r);
    BUILTIN.say(`Wheel and axle on ${b.name}: turn with ${force} N, mechanical advantage ${advantage} (no friction)`);
    return{kind:'machine',name:b.name,props:{force,advantage}};
  },
  pressure:(depth,o={})=>{
    const h=positive(depth,'m','depth'),rho=plain(o.density??1000,'density');
    if(!(rho>0))fail('Logic Error','density must be more than zero');
    const pascal=two(rho*9.81*h),kpa=two(pascal/1000);
    BUILTIN.say(`Pressure at ${two(h)} m deep: ${kpa} kPa (from the liquid only)`);
    return{kind:'fluid',props:{pascal,kpa}};
  },
  state:(name,temp)=>{
    if(!Object.hasOwn(SUB,name))fail('Function Failure','state() knows: '+Object.keys(SUB).join(', '));
    const t=plain(temp,'temperature'),s=SUB[name];
    if(t<-273.15)fail('Logic Error','nothing is colder than -273.15 °C');
    const phase=t<s.melt?'solid':t==s.melt?'melting':t<s.boil?'liquid':t==s.boil?'boiling':'gas';
    BUILTIN.say(`${name} at ${two(t)} °C: ${phase}`);
    return phase;
  },
  heat:(b,o={})=>{
    const m=body(b,'heat(building, { substance, from, to })');
    if(!Object.hasOwn(SUB,o.substance)||!SUB[o.substance].c)fail('Function Failure','heat() knows: water, iron, aluminum');
    const s=SUB[o.substance],from=plain(o.from,'from'),to=plain(o.to,'to');
    if([from,to].some(t=>t<s.lo||t>s.hi))fail('Logic Error',`for ${o.substance}, temperatures must be from ${s.lo} to ${s.hi} °C (melting and boiling are not supported yet)`);
    const energy=two(m*s.c*(to-from));
    BUILTIN.say(`${b.name} (${o.substance}) from ${two(from)} to ${two(to)} °C: ${energy<0?'releases':'needs'} ${Math.abs(energy)} J`);
    return{kind:'heat',name:b.name,props:{energy}};
  },
  buoyancy:(b,o={})=>{
    const m=body(b,'buoyancy(building, { width, depth, height, liquid })');
    const volume=positive(o.width,'m','width')*positive(o.depth,'m','depth')*positive(o.height,'m','height'),rho=plain(o.liquid??1000,'liquid');
    if(!(rho>0))fail('Logic Error','liquid density must be more than zero');
    const floats=m<rho*volume,force=two(9.81*Math.min(m,rho*volume)),under=two(Math.min(1,m/(rho*volume))*100);
    BUILTIN.say(`${b.name} in liquid: ${floats?`floats, ${under}% under the surface`:'sinks'}, buoyant force ${force} N`);
    return{kind:'fluid',name:b.name,props:{floats,force,under}};
  },
  flow:(speed,o={})=>{
    const v=plain(speed,'speed'),a=positive(o.from,'m','from'),b=positive(o.to,'m','to');
    if(v<0)fail('Logic Error','speed cannot be negative');
    const out_=two(v*(a/b)**2);
    BUILTIN.say(`Pipe ${two(a)} m to ${two(b)} m wide: speed ${two(v)} m/s becomes ${out_} m/s`);
    return{kind:'fluid',props:{speed:out_}};
  },
  react:(material,agent)=>{
    if(!Object.hasOwn(REACT,material))fail('Function Failure','react() needs steel, concrete or wood');
    if(!['water','fire','acid'].includes(agent))fail('Function Failure','react() needs "water", "fire" or "acid"');
    const reacts=Object.hasOwn(REACT[material],agent),effect=reacts?REACT[material][agent]:'no major change in this model';
    BUILTIN.say(`${material} + ${agent}: ${effect}`);
    return{kind:'reaction',name:material+' + '+agent,props:{reacts,effect}};
  },
  density:(b,o={})=>{
    const m=body(b,'density(building, { width, depth, height })');
    const volume=positive(o.width,'m','width')*positive(o.depth,'m','depth')*positive(o.height,'m','height');
    const density=two(m/volume),floats=m/volume<1000;
    BUILTIN.say(`${b.name}: volume ${+volume.toFixed(3)} m³, density ${density} kg/m³, ${floats?'floats on water':'does not float on water'}`);
    return{kind:'matter',name:b.name,props:{density,volume,floats}};
  },
  lift:(b,height,o={})=>{
    const W=free(b,'lift(building, height, { ropes })'),h=positive(height,'m','height'),n=o.ropes??1;
    if(!Number.isInteger(n)||n<1)fail('Logic Error','ropes must be a whole number, 1 or more');
    const force=two(W/n),rope=two(h*n),work=two(W*h);
    BUILTIN.say(`Lift ${b.name} ${two(h)} m with ${n} rope(s): pull ${force} N, rope pulled ${rope} m, work ${work} J (no friction)`);
    return{kind:'machine',name:b.name,props:{force,rope,work}};
  },
  lever:(b,o={})=>{
    const W=free(b,'lever(building, { load, effort })'),a=positive(o.load,'m','load'),c=positive(o.effort,'m','effort');
    const force=two(W*a/c),advantage=two(c/a);
    BUILTIN.say(`Lever on ${b.name}: push ${force} N, mechanical advantage ${advantage} (no friction)`);
    return{kind:'machine',name:b.name,props:{force,advantage}};
  },
  drop:(b,height)=>{
    if(b?.kind!='building')fail('Function Failure','use drop(building, height)');
    if(placed.some(p=>p.items.includes(b)))fail('Function Failure',`"${b.name}" is on a support and cannot be dropped`);
    const h=positive(height,'m','height'),r=x=>+x.toFixed(2),energy=r(b.props.mass.n*9.81*h),speed=r(Math.sqrt(2*9.81*h)),time=r(Math.sqrt(2*h/9.81));
    BUILTIN.say(`Drop ${b.name} from ${r(h)} m: potential energy ${energy} J, impact speed ${speed} m/s, kinetic energy at impact ${energy} J, time ${time} s (no air resistance)`);
    return{kind:'fall',name:b.name,props:{energy,speed,time}};
  },
  say:(...a)=>{if(out.length>200)fail('Logic Error','too many say() lines');out.push(a.map(fmt).join(' '))},
  building:(name,o={})=>({kind:'building',name:String(name),props:{mass:Q(positive(o.mass,'kg','mass'),'kg')}}),
  support:(o={})=>{
    if(!MAT[o.material])fail('Function Failure','support() needs material: steel, concrete or wood');
    return{kind:'support',material:o.material,items:[],get load(){return this.items.reduce((a,b)=>a+b.props.mass.n,0)},props:{width:Q(positive(o.width,'m','width'),'m'),height:Q(positive(o.height??Q(3,'m'),'m','height'),'m')}};
  },
  place:(b,s)=>{
    if(b?.kind!='building'||s?.kind!='support')fail('Function Failure','use place(building, support)');
    if(s.load&&check(s).broken)fail('Function Failure','place(): this support is already broken. Create a new support first');
    if(placed.some(p=>p.items.includes(b)))fail('Logic Error',`"${b.name}" is already placed`);
    s.items.push(b);if(!placed.includes(s))placed.push(s);
  }
};
function run(n,env){
  if(!n)return;
  if(++steps>100000)fail('Logic Error','the program never stops. Check your loop');
  const[k,a,b,c,d]=n;
  switch(k){
    case'lit':return a;
    case'var':line=b;return find(env,a)[a];
    case'obj':return Object.fromEntries(a.map(([k,v])=>[k,run(v,env)]));
    case'not':return !run(a,env);
    case'neg':{const v=run(a,env);line=b;const[x,u]=num(v);return Q(-x,u)}
    case'bin':{
      const x=run(b,env);
      if(a=='&&')return x&&run(c,env);if(a=='||')return x||run(c,env);
      const y=run(c,env);line=d;return math(a,x,y);
    }
    case'get':{const o=run(a,env);line=c;return get(o,b)}
    case'set':{
      const o=b[0]=='get'?run(b[1],env):null;
      let v=run(c,env);line=d;
      if(a!='=')v=math(a[0],o?get(o,b[2]):run(b,env),v);
      line=d;
      if(o)setProp(o,b[2],v);else find(env,b[1])[b[1]]=v;
      return v;
    }
    case'call':{
      const f=run(a,env),args=b.map(x=>run(x,env));line=c;
      if(typeof f!='function')fail('Function Failure','this is not a function');
      return f(...args);
    }
    case'let':env.v[a]=run(b,env);return;
    case'block':{const e=child(env);for(const s of a)run(s,e);return}
    case'if':return run(a,env)?run(b,env):run(c,env);
    case'for':{const e=child(env);run(a,e);while(run(b,e)){run(d,e);run(c,e)}return}
    case'fn':env.v[a]=(...args)=>{
      if(args.length!=b.length)fail('Function Failure',`${a}() needs ${b.length} value(s)`);
      if(++depth>100)fail('Function Failure',`${a}() calls itself too many times`);
      const e=child(env);b.forEach((p,i)=>e.v[p]=args[i]);
      try{run(c,e);return ''}catch(x){if(x&&'ret'in x)return x.ret;throw x}finally{depth--}
    };return;
    case'return':throw{ret:run(a,env)};
  }
}
function runSWL(src){
  line=1;out=[];placed=[];steps=depth=0;
  const env=child(null);
  Object.assign(env.v,BUILTIN,{steel:'steel',concrete:'concrete',wood:'wood'});
  try{
    run(parse(lex(src)),env);
    for(const s of placed){
      const r=check(s),mp=x=>+(x/1e6).toFixed(1)+' MPa';
      if(placed.length>1){
        out.push(`${placed.indexOf(s)?'':'\n'}${placed.indexOf(s)+1}. ${s.items.map(b=>b.name).join(' + ')}: ${r.broken?'COLLAPSED':'STANDING'} (${fmt(s.props.width)} ${s.material}, ${+(r.stress/1e6).toFixed(1)}/${r.strength/1e6} MPa)`);
        continue;
      }
      out.push(`\n${s.items.map(b=>b.name).join(' + ')}: ${r.broken?'COLLAPSED':'STANDING'}\nLoad ${+(s.load/1000).toFixed(1)} t, stress ${mp(r.stress)}, limit ${mp(r.strength)} (${s.material})`);
      if(r.buckle)out.push('The support buckles: it is too thin for its height.');
      if(r.broken)out.push(`Tip: make the support at least ${(Math.ceil(r.min*100)/100).toFixed(2)} m wide.`);
    }
  }catch(e){
    if(e&&'ret'in e)out.push(`Syntax Error (line ${line}): return only works inside a function`);
    else out.push(e instanceof Err?`${e.type} (line ${e.line}): ${e.msg}`:'Function Failure: '+e.message);
  }
  return { text: out.join('\n') || 'Done. Nothing to show.', placed };
}
if (typeof module !== 'undefined') module.exports = { runSWL };
