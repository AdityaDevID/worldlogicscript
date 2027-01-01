// WorldLogicScript: buildings and supports (MIT)
(S => {
const { fail, Q, positive, fmt, BUILTIN } = S;
const MAT={steel:{s:250e6,E:200e9},concrete:{s:30e6,E:30e9},wood:{s:40e6,E:11e9}};
function check(s){
  const m=MAT[s.material],w=s.props.width.n,h=s.props.height.n,W=s.load*9.81;
  const stress=W/(w*w),crit=Math.PI**2*m.E*(w**4/12)/(2*h)**2;
  if(!Number.isFinite(stress))fail('Logic Error','this support is too thin to calculate');
  const min=Math.max(Math.sqrt(W/m.s),(12*W*4*h*h/(Math.PI**2*m.E))**.25);
  return{stress,strength:m.s,buckle:W>crit,broken:stress>m.s||W>crit,min};
}
Object.assign(BUILTIN, {
  building:(name,o={})=>({kind:'building',name:fmt(name),props:{mass:Q(positive(o.mass,'kg','mass'),'kg')}}),
  support:(o={})=>{
    if(!Object.hasOwn(MAT,o.material))fail('Function Failure','support() needs material: steel, concrete or wood');
    return{kind:'support',material:o.material,items:[],get load(){return this.items.reduce((a,b)=>a+b.props.mass.n,0)},props:{width:Q(positive(o.width,'m','width'),'m'),height:Q(positive(o.height??Q(3,'m'),'m','height'),'m')}};
  },
  place:(b,s)=>{
    if(b?.kind!='building'||s?.kind!='support')fail('Function Failure','use place(building, support)');
    if(s.load&&check(s).broken)fail('Function Failure','place(): this support is already broken. Create a new support first');
    if(S.placed.some(p=>p.items.includes(b)))fail('Logic Error',`"${b.name}" is already placed`);
    s.items.push(b);if(!S.placed.includes(s))S.placed.push(s);
  }
});
Object.assign(S,{MAT,check});
})(globalThis.SWL ||= {});
