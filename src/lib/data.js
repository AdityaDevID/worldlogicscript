// WorldLogicScript: units, measurement, checks, recording, charts and saving (MIT)
(S => {
const { fail, fmt, truthy, isDict, num, kit:{def,show,real,pos,zero,whole,list,nums,dict,func,text,pick,cost,out} } = S;
const UNITS={length:{m:1,km:1000,cm:.01,mm:.001,inch:.0254,ft:.3048,mile:1609.344},mass:{kg:1,g:.001,t:1000,lb:.45359237},time:{s:1,min:60,h:3600,day:86400,year:31557600},area:{m2:1,km2:1e6,hectare:1e4},volume:{m3:1,L:.001,mL:1e-6},speed:{'m/s':1,'km/h':1/3.6,mph:.44704},energy:{J:1,kJ:1000,cal:4.184,kWh:3.6e6,eV:1.602176634e-19},pressure:{Pa:1,kPa:1000,bar:1e5,atm:101325,psi:6894.757}};
const TEMP={C:[x=>x+273.15,k=>k-273.15],F:[x=>(x-32)*5/9+273.15,k=>(k-273.15)*9/5+32],K:[x=>x,k=>k]};
const logs=()=>S.logs??=new Map();
// plain data only: numbers, text, true/false, lists and objects
function clean(v,d=0){
  cost(.05);
  if(d>20)fail('Logic Error','the data is nested too deeply');
  if(v===null)return null;
  if(v?.u)return{value:v.n,unit:v.u};
  if(typeof v=='number'||typeof v=='string'||typeof v=='boolean')return v;
  if(Array.isArray(v))return v.map(x=>clean(x,d+1));
  if(isDict(v))return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,clean(x,d+1)]));
  if(v?.kind&&v.props)return clean({type:v.kind,...v.name!==undefined&&{name:v.name},...v.props},d+1);
  fail('Function Failure','this value cannot be saved');
}
function load(v,d=0){
  cost(.05);
  if(v===null)return null;
  if(d>20)fail('Logic Error','this data cannot be loaded');
  if(Array.isArray(v))return v.map(x=>load(x,d+1));
  if(typeof v!='object')return v;
  return Object.fromEntries(Object.entries(v).map(([k,x])=>[k=='kind'||k=='__proto__'?'_'+k:k,load(x,d+1)]));
}
const save=v=>{const s=JSON.stringify(clean(v));if(s.length>100000)fail('Logic Error','the data is too large');return s};
def({
  convert:(value,from,to)=>{
    const x=real(value?.u?value.n:value,'value');text(from,'unit');text(to,'unit');
    if(value?.u&&value.u!=from)fail('Unit Error',`the value is in ${value.u}, not ${from}`);
    if(Object.hasOwn(TEMP,from)&&Object.hasOwn(TEMP,to))return +TEMP[to][1](TEMP[from][0](x)).toPrecision(10);
    const group=Object.values(UNITS).find(g=>Object.hasOwn(g,from)&&Object.hasOwn(g,to));
    if(!group)fail('Unit Error',`cannot convert ${from} to ${to}`);
    return +(x*group[from]/group[to]).toPrecision(10);
  },
  // several readings -> mean and its standard error
  measure:readings=>{const a=nums(readings,'readings',2),m=a.reduce((x,y)=>x+y,0)/a.length,sd=Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/(a.length-1));return out('measurement',{value:m,error:sd/Math.sqrt(a.length),count:a.length})},
  precision:(value,digits)=>+real(value,'value').toPrecision(whole(digits,'digits',1,15)),
  decimals:(value,places)=>+real(value,'value').toFixed(whole(places,'places',0,12)),
  percenterror:(measured,actual)=>{const a=real(actual,'actual');if(!a)fail('Logic Error','actual cannot be zero');return Math.abs((real(measured,'measured')-a)/a)*100},
  assert:(ok,message='assert failed')=>{if(!truthy(ok))fail('Logic Error',fmt(message))},
  typeof:v=>v===undefined?fail('Function Failure','typeof() needs a value'):v===null?'null':Array.isArray(v)?'list':isDict(v)?'object':v?.u?'quantity':v?.kind?v.kind:typeof v=='boolean'?'boolean':typeof v=='string'?'text':typeof v,
  validate:(data,shape)=>{
    dict(data,'validate(object, { name: "type" })');dict(shape,'validate(object, { name: "type" })');
    const bad=[];
    for(const[k,t]of Object.entries(shape))if(!Object.hasOwn(data,k)||S.BUILTIN.typeof(data[k])!=t)bad.push(k);
    return bad;
  },
  // attempt(fn) runs a function and returns { ok, value, error } instead of stopping
  attempt:(fn,...args)=>{
    const depth=S.depth;
    try{return{ok:true,value:func(fn,'attempt')(...args),error:''}}
    catch(e){if(!(e instanceof S.Err)||/never stops|too much|too many/.test(e.msg))throw e;S.depth=depth;return{ok:false,value:'',error:`${e.type}: ${e.msg}`}}
  },
  debug:(label,value)=>value===undefined?fail('Function Failure','debug(label, value) needs a value'):S.BUILTIN.say(`[debug] ${fmt(label)} (${S.BUILTIN.typeof(value)}) =`,value),
  resources:()=>({steps:S.steps,timers:S.timers.length,records:[...logs().values()].reduce((s,a)=>s+a.length,0),output:S.out.length}),
  forget:name=>logs().delete(text(name,'name')),
  record:(name,value)=>{
    const k=text(name,'name'),a=logs().get(k)??[];
    if(a.length>=10000||logs().size>=100)fail('Logic Error','too many records');
    a.push(value);logs().set(k,a);return a.length;
  },
  history:name=>[...logs().get(text(name,'name'))??[]],
  chart:(values,labels)=>{
    const a=nums(values,'values'),top=Math.max(...a.map(Math.abs))||1;
    if(a.length>50)fail('Logic Error','chart() shows at most 50 values');
    a.forEach((v,i)=>S.BUILTIN.say(`${String(labels?.[i]??i+1).slice(0,12).padEnd(12)} ${'█'.repeat(Math.round(Math.abs(v)/top*20))} ${show(v)}`));
  },
  canvas:(points,width=30,height=12)=>{
    const p=list(points,'points').map(v=>nums(v,'point',2)),w=whole(width,'width',2,60),h=whole(height,'height',2,30);
    const xs=p.map(a=>a[0]),ys=p.map(a=>a[1]),x0=Math.min(...xs),y0=Math.min(...ys),dx=Math.max(...xs)-x0||1,dy=Math.max(...ys)-y0||1;
    const g=[...Array(h)].map(()=>Array(w).fill('·'));
    for(const[x,y]of p)g[h-1-Math.round((y-y0)/dy*(h-1))][Math.round((x-x0)/dx*(w-1))]='●';
    for(const r of g)S.BUILTIN.say(r.join(''));
  },
  tojson:save,
  fromjson:s=>{let v;try{v=JSON.parse(text(s,'JSON'))}catch{fail('Syntax Error','this is not valid JSON')}return load(v)},
  tocsv:rows=>{const a=list(rows,'rows').map(r=>list(r,'row').map(c=>{const s=fmt(c);return/[",\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s}).join(','));return a.join('\n')},
  // experiment(name, fn, inputs): run fn for each input and record the results
  experiment:(name,fn,inputs)=>{
    func(fn,'experiment');const a=list(inputs,'inputs');if(a.length>100)fail('Logic Error','at most 100 trials');
    S.BUILTIN.say('Experiment:',name);
    return a.map(x=>{cost(1);const y=fn(x);S.BUILTIN.say(' ',x,'->',y);S.BUILTIN.record(fmt(name),[x,y]);return y});
  },
  // scenario(name, setup, check): PASS or FAIL
  scenario:(name,setup,check)=>{const ok=truthy(func(check,'scenario')(func(setup,'scenario')()));S.BUILTIN.say(`Scenario ${fmt(name)}: ${ok?'PASS':'FAIL'}`);return ok}
});
})(globalThis.SWL ||= {});
