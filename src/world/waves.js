// WorldLogicScript: waves, sound and light (MIT)
(S => {
const { fail, two, plain, BUILTIN } = S;
const above=(v,name)=>{const x=plain(v,name);if(!(x>0))fail('Logic Error',name+' must be more than zero');return x};
const SOUND=343; // m/s in air at about 20 °C
Object.assign(BUILTIN, {
  wave:(o={})=>{
    const f=above(o.frequency,'frequency'),v=above(o.speed??SOUND,'speed');
    const props={wavelength:+(v/f).toPrecision(4),period:+(1/f).toPrecision(4)};
    BUILTIN.say(`Wave ${two(f)} Hz at ${two(v)} m/s: wavelength ${props.wavelength} m, period ${props.period} s`);
    return{kind:'wave',props};
  },
  echo:time=>{
    const d=two(SOUND*above(time,'time')/2);
    BUILTIN.say(`Echo after ${two(time)} s: the wall is ${d} m away`);
    return d;
  },
  refract:(angle,o={})=>{
    const a=plain(angle,'angle'),n=above(o.from??1,'from'),m=above(o.to,'to');
    if(a<0||a>=90)fail('Logic Error','angle must be from 0 to less than 90 degrees');
    if(n<1||m<1)fail('Logic Error','a refractive index is 1 or more');
    const s=n*Math.sin(a*Math.PI/180)/m,reflected=s>1,out=reflected?a:two(Math.asin(s)*180/Math.PI);
    BUILTIN.say(`Light at ${two(a)}°: ${reflected?'total internal reflection':`bends to ${out}°`}`);
    return{kind:'light',props:{reflected,angle:out}};
  }
});
})(globalThis.SWL ||= {});
