// WorldLogicScript: atmosphere, weather, climate, ocean, ground and sky (MIT)
(S => {
const { fail, kit:{formula,def,real,pos,zero,whole,out,pick,cost} } = S;
formula('atmosphere',{altitude:'0m'},a=>{if(a.altitude>11000)fail('Logic Error','this model ends at 11000 m');const t=288.15-.0065*a.altitude,p=101325*(t/288.15)**5.2559;return{celsius:t-273.15,pascal:p,density:p/(287.05*t)}});
formula('weather',{temperature:'*',humidity:'0',pressure:'+=1013',wind:'0=0'},a=>{
  if(a.humidity>100)fail('Logic Error','humidity must be at most 100');
  const sky=a.pressure<1000&&a.humidity>70?(a.temperature<=0?'snow likely':'rain likely'):a.humidity>85?'cloudy or foggy':a.pressure>1020?'clear':'partly cloudy';
  const chill=a.temperature<=10&&a.wind>4.8?13.12+.6215*a.temperature-11.37*a.wind**.16+.3965*a.temperature*a.wind**.16:a.temperature;
  return{sky,feels:chill};
});
formula('climate',{solar:'0=1361',albedo:'0=0.3',greenhouse:'0=0.612'},a=>{if(a.albedo>1||!a.greenhouse||a.greenhouse>1)fail('Logic Error','albedo and greenhouse must be from 0 to 1');return{celsius:(a.solar*(1-a.albedo)/(4*5.67e-8*a.greenhouse))**.25-273.15}});
formula('ocean',{depth:'+m',wavelength:'+m=100000'},a=>({bar:1.013+1025*9.81*a.depth/1e5,waveSpeed:Math.sqrt(9.81*a.wavelength/(2*Math.PI)*Math.tanh(2*Math.PI*a.depth/a.wavelength))}));
// universal soil loss equation
formula('erosion',{rain:'0',soil:'0',slope:'0',cover:'0=1',practice:'0=1'},a=>({tonsPerHectare:a.rain*a.soil*a.slope*a.cover*a.practice}));
formula('plate',{speed:'0',years:'0'},a=>({kilometers:a.speed*a.years/1e5}));
formula('quake',{magnitude:'*'},a=>({joules:10**(1.5*a.magnitude+4.8)}));
formula('radiodate',{left:'+',half:'+'},a=>{if(a.left>1)fail('Logic Error','left is a part from 0 to 1');return{years:a.half*Math.log2(1/a.left)}});
formula('kepler',{axis:'+',mass:'+=1',eccentricity:'0=0'},a=>{if(a.eccentricity>=1)fail('Logic Error','eccentricity must be below 1');return{years:Math.sqrt(a.axis**3/a.mass),near:a.axis*(1-a.eccentricity),far:a.axis*(1+a.eccentricity)}});
formula('hohmann',{from:'+',to:'+',mu:'+=398600'},a=>({burn1:Math.sqrt(a.mu/a.from)*(Math.sqrt(2*a.to/(a.from+a.to))-1),burn2:Math.sqrt(a.mu/a.to)*(1-Math.sqrt(2*a.from/(a.from+a.to))),seconds:Math.PI*Math.sqrt((a.from+a.to)**3/(8*a.mu))}));
formula('star',{radius:'+',temperature:'+'},a=>({suns:a.radius**2*(a.temperature/5772)**4,peakNanometers:2.897771955e6/a.temperature}));
formula('parallax',{arcseconds:'+'},a=>({parsecs:1/a.arcseconds,lightYears:3.26156/a.arcseconds}));
formula('schwarzschild',{mass:'+kg'},a=>({meters:2*6.674e-11*a.mass/299792458**2}));
formula('gravitytime',{mass:'+kg',radius:'+m',time:'0'},a=>{const x=1-2*6.674e-11*a.mass/(a.radius*299792458**2);if(x<=0)fail('Logic Error','that is inside a black hole');return{far:a.time/Math.sqrt(x)}});
def({
  // one box each for sea, cloud and land; water is never lost
  watercycle:(sea,cloud,land,steps)=>{
    let a=zero(sea,'sea'),b=zero(cloud,'cloud'),c=zero(land,'land');const n=whole(steps,'steps',0,10000);cost(n);
    for(let i=0;i<n;i++){const up=a*.02,rain=b*.5,run=c*.1;a+=run-up+rain*.6;b+=up-rain;c+=rain*.4-run}
    return out('watercycle',{sea:a,cloud:b,land:c,total:a+b+c});
  },
  rock:(type,process)=>{
    const next=pick({igneous:{weathering:'sediment',heat:'metamorphic',melting:'magma'},sediment:{pressure:'sedimentary'},sedimentary:{heat:'metamorphic',weathering:'sediment',melting:'magma'},metamorphic:{melting:'magma',weathering:'sediment'},magma:{cooling:'igneous'}},type,'rock()');
    return pick(next,process,type+' rock');
  }
});
})(globalThis.SWL ||= {});
