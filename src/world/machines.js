// WorldLogicScript: simple machines (MIT)
(S => {
const { fail, positive, free, keep, plain, BUILTIN } = S;
Object.assign(BUILTIN, {
  lift:(b,height,o={})=>{
    const W=free(b,'lift(building, height, { ropes })'),h=positive(height,'m','height'),n=o.ropes??1;
    if(!Number.isInteger(n)||n<1)fail('Logic Error','ropes must be a whole number, 1 or more');
    const force=keep(W/n),rope=keep(h*n),work=keep(W*h);
    BUILTIN.say(`Lift ${b.name} ${keep(h)} m with ${n} rope(s): pull ${force} N, rope pulled ${rope} m, work ${work} J (no friction)`);
    return{kind:'machine',name:b.name,props:{force,rope,work}};
  },
  lever:(b,o={})=>{
    const W=free(b,'lever(building, { load, effort })'),a=positive(o.load,'m','load'),c=positive(o.effort,'m','effort');
    const force=keep(W*a/c),advantage=keep(c/a);
    BUILTIN.say(`Lever on ${b.name}: push ${force} N, mechanical advantage ${advantage} (no friction)`);
    return{kind:'machine',name:b.name,props:{force,advantage}};
  },
  ramp:(b,o={})=>{
    const W=free(b,'ramp(building, { angle, friction, length })'),a=plain(o.angle,'angle'),mu=plain(o.friction??0,'friction');
    if(!(a>0&&a<90))fail('Logic Error','angle must be between 0 and 90 degrees');
    if(mu<0)fail('Logic Error','friction cannot be negative');
    const r=a*Math.PI/180,down=W*Math.sin(r),grip=mu*W*Math.cos(r),slides=down>grip+1e-9;
    const acc=slides?(down-grip)/b.props.mass.n:0,acceleration=keep(acc),push=keep(down+grip);
    const props={slides,acceleration,push};
    let more='';
    if(o.length!==undefined){
      const len=positive(o.length,'m','length');
      if(slides){props.speed=keep(Math.sqrt(2*acc*len));props.time=keep(Math.sqrt(2*len/acc));more=`, reaches ${props.speed} m/s after ${props.time} s`}
    }
    BUILTIN.say(`${b.name} on a ${keep(a)}° ramp: ${slides?`it slides, acceleration ${acceleration} m/s²${more}`:'it stays still'}. Push up needs ${push} N`);
    return{kind:'machine',name:b.name,props};
  },
  wheel:(b,o={})=>{
    const W=free(b,'wheel(building, { radius, axle })'),R=positive(o.radius,'m','radius'),r=positive(o.axle,'m','axle');
    if(r>=R)fail('Logic Error','axle must be smaller than radius');
    const force=keep(W*r/R),advantage=keep(R/r);
    BUILTIN.say(`Wheel and axle on ${b.name}: turn with ${force} N, mechanical advantage ${advantage} (no friction)`);
    return{kind:'machine',name:b.name,props:{force,advantage}};
  }
});
})(globalThis.SWL ||= {});
