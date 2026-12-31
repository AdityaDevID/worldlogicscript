// WorldLogicScript: geometry (MIT)
(S => {
const { fail, two, plain, positive, BUILTIN } = S;
Object.assign(BUILTIN, {
  circle:radius=>{
    const r=positive(radius,'m','radius'),props={area:two(Math.PI*r*r),around:two(2*Math.PI*r)};
    BUILTIN.say(`Circle: area ${props.area} m², around ${props.around} m`);
    return{kind:'shape',props};
  },
  sphere:radius=>{
    const r=positive(radius,'m','radius'),props={volume:two(4/3*Math.PI*r**3),surface:two(4*Math.PI*r*r)};
    BUILTIN.say(`Sphere: volume ${props.volume} m³, surface ${props.surface} m²`);
    return{kind:'shape',props};
  },
  distance:(a,b)=>{
    if(!Array.isArray(a)||!Array.isArray(b)||!a.length||a.length!=b.length)fail('Function Failure','use distance([x, y], [x, y])');
    return Math.hypot(...a.map((v,i)=>plain(v,'position')-plain(b[i],'position')));
  }
});
})(globalThis.SWL ||= {});
