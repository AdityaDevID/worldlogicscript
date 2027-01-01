// WorldLogicScript: electric circuits (MIT)
(S => {
const { fail, keep, plain, BUILTIN } = S;
const above=(v,name)=>{const x=plain(v,name);if(!(x>0))fail('Logic Error',name+' must be more than zero');return x};
const resistors=a=>Array.isArray(a)&&a.length?a.map(r=>above(r,'resistance')):fail('Function Failure','expected a list of resistances, like [10, 20]');
const total=(name,r)=>{BUILTIN.say(`${name}: total resistance ${keep(r)} ohm`);return keep(r)};
Object.assign(BUILTIN, {
  ohm:(o={})=>{
    const keys=['voltage','current','resistance'],given=keys.filter(k=>o[k]!==undefined);
    if(given.length!=2)fail('Function Failure','ohm() needs exactly two of: voltage, current, resistance');
    let{voltage:V,current:I,resistance:R}=Object.fromEntries(given.map(k=>[k,above(o[k],k)]));
    V??=I*R;I??=V/R;R??=V/I;
    const props={voltage:keep(V),current:keep(I),resistance:keep(R),power:keep(V*I)};
    BUILTIN.say(`Circuit: ${props.voltage} V, ${props.current} A, ${props.resistance} ohm, power ${props.power} W`);
    return{kind:'circuit',props};
  },
  series:a=>total('Series',resistors(a).reduce((x,y)=>x+y,0)),
  parallel:a=>total('Parallel',1/resistors(a).reduce((x,y)=>x+1/y,0))
});
})(globalThis.SWL ||= {});
