// WorldLogicScript: motion, forces, fields, heat, fluids (MIT)
(S => {
const { fail, kit:{formula,def,real,pos,nums,out} } = S;
const G=6.674e-11,K=8.988e9,R=8.314,SIGMA=5.67e-8,MU0=4e-7*Math.PI;
formula('force',{mass:'+kg',acceleration:'*'},a=>({force:a.mass*a.acceleration}));
formula('accelerate',{from:'*',to:'*',time:'+'},a=>({acceleration:(a.to-a.from)/a.time}));
formula('velocity',{displacement:'*m',time:'+'},a=>({velocity:a.displacement/a.time}));
formula('motion',{speed:'*=0',acceleration:'*=0',time:'0'},a=>({distance:a.speed*a.time+a.acceleration*a.time**2/2,speed:a.speed+a.acceleration*a.time}));
formula('projectile',{speed:'+',angle:'+',gravity:'+=9.81'},a=>{
  if(a.angle>90)fail('Logic Error','angle must be at most 90 degrees');
  const r=a.angle*Math.PI/180,time=2*a.speed*Math.sin(r)/a.gravity;
  return{time,range:a.speed*Math.cos(r)*time,height:(a.speed*Math.sin(r))**2/(2*a.gravity)};
});
formula('energy',{mass:'+kg',speed:'0=0',height:'0m=0',gravity:'+=9.81'},a=>{const kinetic=a.mass*a.speed**2/2,potential=a.mass*a.gravity*a.height;return{kinetic,potential,total:kinetic+potential}});
formula('work',{force:'*',distance:'0m',time:'+=1'},a=>({work:a.force*a.distance,power:a.force*a.distance/a.time}));
formula('gravity',{mass1:'+kg',mass2:'+kg',distance:'+m'},a=>({force:G*a.mass1*a.mass2/a.distance**2,field:G*a.mass1/a.distance**2}));
formula('coulomb',{charge1:'*',charge2:'*',distance:'+m'},a=>({force:K*a.charge1*a.charge2/a.distance**2,field:K*a.charge1/a.distance**2,potential:K*a.charge1/a.distance}));
formula('magnetic',{current:'*',distance:'+m'},a=>({field:MU0*a.current/(2*Math.PI*a.distance)}));
formula('lorentz',{charge:'*',speed:'*',field:'*',angle:'*=90',electric:'*=0'},a=>({force:a.charge*(a.electric+a.speed*a.field*Math.sin(a.angle*Math.PI/180))}));
formula('induction',{turns:'+',flux:'*',time:'+'},a=>({voltage:-a.turns*a.flux/a.time}));
formula('idealgas',{moles:'+',temperature:'+',volume:'+'},a=>({pascal:a.moles*R*a.temperature/a.volume}));
formula('carnot',{hot:'+',cold:'+'},a=>{if(a.cold>a.hot)fail('Logic Error','cold must not be hotter than hot');return{efficiency:(1-a.cold/a.hot)*100}});
formula('conduction',{k:'+',area:'+',thickness:'+m',hot:'*',cold:'*'},a=>({watts:a.k*a.area*(a.hot-a.cold)/a.thickness}));
formula('convection',{h:'+',area:'+',surface:'*',air:'*'},a=>({watts:a.h*a.area*(a.surface-a.air)}));
formula('radiate',{area:'+',temperature:'0',emissivity:'0=1'},a=>{if(a.emissivity>1)fail('Logic Error','emissivity must be at most 1');return{watts:a.emissivity*SIGMA*a.area*a.temperature**4}});
formula('bernoulli',{pressure:'*',speed1:'0',speed2:'0',height:'*m=0',density:'+=1000'},a=>({pressure:a.pressure+a.density*(a.speed1**2-a.speed2**2)/2-a.density*9.81*a.height}));
formula('reynolds',{speed:'0',size:'+m',density:'+=1000',viscosity:'+=0.001'},a=>({number:a.density*a.speed*a.size/a.viscosity}));
formula('stokes',{radius:'+m',particle:'+',liquid:'+=1000',viscosity:'+=0.001'},a=>({speed:2/9*(a.particle-a.liquid)*9.81*a.radius**2/a.viscosity}));
formula('drag',{speed:'0',area:'+',coefficient:'0=0.47',density:'+=1.225'},a=>({force:a.density*a.speed**2*a.coefficient*a.area/2}));
formula('hydraulic',{force:'0',small:'+',large:'+'},a=>({pressure:a.force/a.small,output:a.force*a.large/a.small}));
formula('decibel',{intensity:'+'},a=>({level:10*Math.log10(a.intensity/1e-12)}));
formula('doppler',{frequency:'+',source:'*=0',observer:'*=0',sound:'+=343'},a=>{if(a.source>=a.sound||a.observer<=-a.sound)fail('Logic Error','speeds must stay below the speed of sound');return{frequency:a.frequency*(a.sound+a.observer)/(a.sound-a.source)}});
formula('lens',{focal:'*m',object:'+m'},a=>{if(!a.focal||Math.abs(a.object-a.focal)<1e-12)fail('Logic Error','no image forms here');const image=1/(1/a.focal-1/a.object);return{image,magnification:-image/a.object}});
def({
  netforce:forces=>{
    if(!Array.isArray(forces)||!forces.length)fail('Function Failure','use netforce([[x, y], [x, y]])');
    const v=forces.map(f=>nums(f,'force',2));
    const x=v.reduce((s,f)=>s+f[0],0),y=v.reduce((s,f)=>s+f[1],0);
    return out('netforce',{x,y,size:Math.hypot(x,y),angle:Math.atan2(y,x)*180/Math.PI});
  },
  interfere:(a,b,phase)=>{
    const x=pos(a,'amplitude'),y=pos(b,'amplitude'),p=real(phase,'phase')*Math.PI/180;
    return out('interfere',{amplitude:Math.sqrt(Math.max(0,x*x+y*y+2*x*y*Math.cos(p)))});
  }
});
})(globalThis.SWL ||= {});
