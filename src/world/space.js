// WorldLogicScript: planets, orbits and time dilation (MIT)
(S => {
const { fail, two, plain, body, BUILTIN } = S;
const G=6.674e-11;
// mass in kg, mean radius in m
const PLANET={mercury:[3.301e23,2439.7e3],venus:[4.867e24,6051.8e3],earth:[5.972e24,6371e3],moon:[7.342e22,1737.4e3],mars:[6.417e23,3389.5e3],jupiter:[1.898e27,69911e3]};
const find=n=>Object.hasOwn(PLANET,n)?PLANET[n]:fail('Function Failure','known places: '+Object.keys(PLANET).join(', '));
Object.assign(BUILTIN, {
  planet:name=>{
    const[M,R]=find(name),props={gravity:two(G*M/R**2),escape:two(Math.sqrt(2*G*M/R)/1000)};
    BUILTIN.say(`${name}: gravity ${props.gravity} m/s², escape speed ${props.escape} km/s`);
    return{kind:'planet',name,props};
  },
  weigh:(b,name)=>{
    const m=body(b,'weigh(building, "moon")'),[M,R]=find(name),force=two(m*G*M/R**2);
    BUILTIN.say(`${b.name} on ${name}: weight ${force} N`);
    return force;
  },
  orbit:(name,altitude)=>{
    const[M,R]=find(name),h=plain(altitude,'altitude in km');
    if(!(h>0))fail('Logic Error','altitude must be more than zero');
    const r=R+h*1000,v=Math.sqrt(G*M/r),props={speed:two(v/1000),minutes:two(2*Math.PI*r/v/60)};
    BUILTIN.say(`Orbit ${two(h)} km above ${name}: speed ${props.speed} km/s, one round takes ${props.minutes} minutes`);
    return{kind:'orbit',name,props};
  },
  dilate:(fraction,time)=>{
    const f=plain(fraction,'speed as a part of light speed'),t=plain(time,'time');
    if(f<0||f>=1)fail('Logic Error','speed must be from 0 to less than 1 (light speed)');
    if(t<0)fail('Logic Error','time cannot be negative');
    const outside=two(t/Math.sqrt(1-f*f));
    BUILTIN.say(`At ${two(f*100)}% of light speed, ${two(t)} on board is ${outside} outside`);
    return outside;
  }
});
})(globalThis.SWL ||= {});
