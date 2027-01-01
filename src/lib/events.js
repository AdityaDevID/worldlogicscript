// WorldLogicScript: events, simulated time and state machines (MIT)
(S => {
const { fail, two, plain, fmt, isDict, BUILTIN } = S;
const func=f=>typeof f=='function'?f:fail('Function Failure','expected a function name, without ()');
const machineOf=m=>m?.kind=='states'?m:fail('Function Failure','expected a state machine from machine()');
function timer(seconds,fn,repeat){
  const t=plain(seconds,'seconds');
  if(!(t>=0.001))fail('Logic Error','seconds must be at least 0.001');
  if(S.timers.length>=1000)fail('Logic Error','too many timers');
  S.timers.push({at:S.clock+t,every:repeat?t:0,fn:func(fn)});
}
const allowed=(m,next)=>m.rules[m.props.state].includes(next);
Object.assign(BUILTIN, {
  on:(name,fn)=>{
    const list=S.events.get(fmt(name))??[];
    if(list.length>=100)fail('Logic Error','too many listeners');
    S.events.set(fmt(name),[...list,func(fn)]);
  },
  emit:(name,...value)=>{
    const list=S.events.get(fmt(name))??[];
    for(const fn of list)fn(...value);
    return list.length;
  },
  after:(seconds,fn)=>timer(seconds,fn,false),
  every:(seconds,fn)=>timer(seconds,fn,true),
  now:()=>two(S.clock),
  advance:seconds=>{
    const t=plain(seconds,'seconds');
    if(t<0)fail('Logic Error','time cannot go backwards');
    if(S.advancing)fail('Logic Error','advance() cannot be used inside a timer');
    const end=S.clock+t,EPS=1e-9;
    S.advancing=true;
    for(let fired=0;;fired++){
      let next=null;
      for(const x of S.timers)if(x.at<=end+EPS&&(!next||x.at<next.at-EPS))next=x;
      if(!next)break;
      if(fired>=10000)fail('Logic Error','too many timer events');
      S.clock=next.at;
      if(next.every)next.at+=next.every;else S.timers.splice(S.timers.indexOf(next),1);
      next.fn();
    }
    S.clock=end;S.advancing=false;
  },
  machine:(start,rules)=>{
    if(!isDict(rules))fail('Function Failure','use machine("start", { start: ["next"] })');
    for(const[from,to]of Object.entries(rules))
      if(!Array.isArray(to)||to.some(x=>!Object.hasOwn(rules,x)))fail('Logic Error',`state "${from}" needs a list of states that are all defined`);
    if(typeof start!='string')fail('Logic Error','the first state must be text');
    if(!Object.hasOwn(rules,start))fail('Logic Error',`there is no state "${start}"`);
    // keep a private copy so later edits cannot break the machine
    const copy=Object.fromEntries(Object.entries(rules).map(([from,to])=>[from,[...to]]));
    return{kind:'states',rules:copy,props:{state:start}};
  },
  can:(m,next)=>allowed(machineOf(m),next),
  go:(m,next)=>{
    if(!allowed(machineOf(m),next))fail('Logic Error',`cannot go from "${m.props.state}" to "${next}"`);
    m.props.state=next;
  }
});
})(globalThis.SWL ||= {});
