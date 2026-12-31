// WorldLogicScript: weather and population (MIT)
(S => {
const { fail, two, plain, BUILTIN } = S;
Object.assign(BUILTIN, {
  dewpoint:(temp,humidity)=>{
    const t=plain(temp,'temperature'),h=plain(humidity,'humidity');
    if(t<-45||t>60)fail('Logic Error','temperature must be from -45 to 60 °C');
    if(!(h>0&&h<=100))fail('Logic Error','humidity must be more than 0 and at most 100');
    const g=Math.log(h/100)+17.62*t/(243.12+t),dew=two(243.12*g/(17.62-g));
    BUILTIN.say(`${two(t)} °C with ${two(h)}% humidity: dew point ${dew} °C`);
    return dew;
  },
  population:(o={})=>{
    const p=plain(o.start,'start'),r=plain(o.rate,'rate'),t=plain(o.years,'years'),K=o.capacity===undefined?null:plain(o.capacity,'capacity');
    if(!(p>0)||t<0||(K!==null&&!(K>0)))fail('Logic Error','start and capacity must be more than zero, years cannot be negative');
    const n=Math.round(K===null?p*Math.exp(r*t):K/(1+(K-p)/p*Math.exp(-r*t)));
    if(!Number.isFinite(n))fail('Logic Error','the population is too large to count');
    BUILTIN.say(`Population after ${two(t)} years: ${n}`);
    return n;
  }
});
})(globalThis.SWL ||= {});
