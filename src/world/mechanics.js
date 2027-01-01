// WorldLogicScript: forces and motion (MIT)
(S => {
const { fail, positive, free, keep, plain, body, BUILTIN } = S;
Object.assign(BUILTIN, {
  drop:(b,height)=>{
    if(b?.kind!='building')fail('Function Failure','use drop(building, height)');
    if(S.placed.some(p=>p.items.includes(b)))fail('Function Failure',`"${b.name}" is on a support and cannot be dropped`);
    const h=positive(height,'m','height'),r=keep,energy=r(b.props.mass.n*9.81*h),speed=r(Math.sqrt(2*9.81*h)),time=r(Math.sqrt(2*h/9.81));
    BUILTIN.say(`Drop ${b.name} from ${r(h)} m: potential energy ${energy} J, impact speed ${speed} m/s, kinetic energy at impact ${energy} J, time ${time} s (no air resistance)`);
    return{kind:'fall',name:b.name,props:{energy,speed,time}};
  },
  slide:(b,o={})=>{
    const use='slide(building, { push, friction })',W=free(b,use),m=b.props.mass.n;
    const push=plain(o.push,'push'),mu=plain(o.friction,'friction');
    if(push<0||mu<0)fail('Logic Error','push and friction cannot be negative');
    const limit=mu*W,moving=push>limit+1e-9,friction=keep(moving?limit:push),acceleration=moving?keep((push-limit)/m):0;
    BUILTIN.say(`Push ${b.name} with ${keep(push)} N: friction ${friction} N, ${moving?`it moves, acceleration ${acceleration} m/s²`:'it does not move'}`);
    return{kind:'motion',name:b.name,props:{friction,moving,acceleration}};
  },
  momentum:(b,speed)=>{
    const m=body(b,'momentum(building, speed)'),v=plain(speed,'speed'),momentum=keep(m*v),energy=keep(m*v*v/2);
    BUILTIN.say(`${b.name} at ${keep(v)} m/s: momentum ${momentum} kg·m/s, kinetic energy ${energy} J`);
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
    const speedA=keep(x),speedB=keep(y),lost=keep((m*u*u+n*w*w-m*x*x-n*y*y)/2);
    BUILTIN.say(`${a.name} hits ${b.name}: ${a.name} ${speedA} m/s, ${b.name} ${speedB} m/s, energy lost ${lost} J`);
    return{kind:'collision',name:a.name+' + '+b.name,props:{speedA,speedB,lost}};
  },
  tip:(b,o={})=>{
    const W=free(b,'tip(building, { width, height, push, at })');
    const w=positive(o.width,'m','width'),h=positive(o.height,'m','height'),at=o.at===undefined?h:positive(o.at,'m','at'),push=plain(o.push,'push');
    if(push<0)fail('Logic Error','push cannot be negative');
    if(at>h+1e-9)fail('Logic Error','at cannot be above the object');
    const exact=W*w/2/at,tips=push>exact+1e-9,limit=keep(exact),angle=keep(Math.atan(w/h)*180/Math.PI),center=keep(h/2);
    BUILTIN.say(`Push ${b.name} with ${keep(push)} N at ${keep(at)} m: ${tips?'it TIPS OVER':'it stays upright'} (limit ${limit} N, center of mass ${center} m high, max tilt ${angle}°)`);
    return{kind:'balance',name:b.name,props:{tips,limit,angle,center}};
  }
});
})(globalThis.SWL ||= {});
