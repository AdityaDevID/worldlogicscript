// WorldLogicScript: deeper physics and fields (MIT)
(S => {
const { fail, kit:{def,real,pos,zero,whole,list,nums,text,func,cost,pick}, deep:{take,plain,thin,seeded,fix,res} } = S;
const G=6.674e-11,K=8.988e9,MU0=4e-7*Math.PI,g=9.81;
const points=(v,key)=>list(v,'sources').map(s=>{take(s,`{ x, y, ${key} }`,['x','y',key]);return{x:real(plain(s.x,'m'),'x'),y:real(plain(s.y,'m'),'y'),q:real(plain(s[key],'kg'),key)}});
function field(sources,at,key,factor){
  const p=nums(at,'point',2);let x=0,y=0,potential=0;
  for(const s of points(sources,key)){const dx=p[0]-s.x,dy=p[1]-s.y,r=Math.hypot(dx,dy);if(!r)fail('Logic Error','the point is on top of a source');x+=factor*s.q*dx/r**3;y+=factor*s.q*dy/r**3;potential+=factor*s.q/r}
  return{x,y,size:Math.hypot(x,y),potential};
}
def({
  // Newton: any force(t, x, v) on one body, solved step by step
  newton:(mass,force,time,x0=0,v0=0)=>{
    const m=pos(plain(mass,'kg'),'mass'),t=pos(time,'time');func(force,'newton');
    const n=400,h=t/n;cost(n*4);let x=real(x0,'position'),v=real(v0,'speed');
    const a=(T,X,V)=>real(force(T,X,V),'force')/m,path=[[0,x,v]];
    for(let i=0;i<n;i++){
      const T=i*h,k1=a(T,x,v),k2=a(T+h/2,x+h/2*v,v+h/2*k1),k3=a(T+h/2,x+h/2*v+h*h/4*k1,v+h/2*k2),k4=a(T+h,x+h*v+h*h/2*k2,v+h*k3);
      x+=h*v+h*h/6*(k1+k2+k3);v+=h/6*(k1+2*k2+2*k3+k4);path.push([(i+1)*h,x,v]);
    }
    return res('newton',{position:fix(x),speed:fix(v),history:thin(path).map(r=>r.map(k=>fix(k,4)))});
  },
  // falling with air drag
  fall:(height,mass,area,coefficient=0.47)=>{
    let y=pos(plain(height,'m'),'height'),v=0,t=0;const m=pos(plain(mass,'kg'),'mass'),k=0.5*1.225*zero(coefficient,'coefficient')*pos(area,'area')/m,dt=0.002;
    for(let i=0;y>0;i++){if(i>=200000)fail('Logic Error','the fall is too long');if(i%500==0)cost(1);const old=v;v+=(g-k*v*v)*dt;const dy=(old+v)/2*dt;if(dy>=y){t+=dt*y/dy;break}y-=dy;t+=dt}
    return res('fall',{time:fix(t,3),speed:fix(v,3),terminal:k?fix(Math.sqrt(g/k),3):-1});
  },
  // pressure under layers of fluid, top first: [[density, height]]
  pressurecolumn:(layers,surface=101325)=>{
    let p=zero(surface,'surface pressure');const marks=list(layers,'layers').map(l=>{const[d,h]=nums(l,'[density, height]',2);if(!(d>0)||h<0)fail('Logic Error','density must be above zero and height not negative');return p+=d*g*h});
    return res('pressurecolumn',{bottom:fix(p,3),levels:marks.map(x=>fix(x,3))});
  },
  // forces [[fx, fy, x, y]]: net force and turning effect about a pivot
  torque:(forces,pivot=[0,0])=>{
    const[px,py]=nums(pivot,'pivot',2);let x=0,y=0,m=0;
    for(const f of list(forces,'forces')){const[fx,fy,ax,ay]=nums(f,'[fx, fy, x, y]',4);x+=fx;y+=fy;m+=(ax-px)*fy-(ay-py)*fx}
    return res('torque',{x:fix(x),y:fix(y),torque:fix(m),balanced:Math.hypot(x,y)<1e-9&&Math.abs(m)<1e-9});
  },
  // charged particle in electric and magnetic fields (2D, field B out of the page)
  chargemotion:(o)=>{
    take(o,'chargemotion({ charge, mass, ex, ey, b, vx, vy, time })',['charge','mass','ex','ey','b','vx','vy','time']);
    const q=real(o.charge,'charge'),m=pos(plain(o.mass,'kg'),'mass'),ex=real(o.ex??0,'ex'),ey=real(o.ey??0,'ey'),B=real(o.b??0,'b'),T=pos(o.time,'time');
    const n=Math.max(200,Math.ceil(T*Math.abs(q*B/m)*40));if(!(n<=20000))fail('Logic Error','use a shorter time');cost(n/20);
    let x=0,y=0,vx=real(o.vx??0,'vx'),vy=real(o.vy??0,'vy');const h=T/n,half=q*h/(2*m),tn=half*B,sn=2*tn/(1+tn*tn),path=[[0,0]];
    for(let i=0;i<n;i++){
      let ux=vx+ex*half,uy=vy+ey*half;const wx=ux+uy*tn,wy=uy-ux*tn;ux+=wy*sn;uy-=wx*sn;
      const ox=vx,oy=vy;vx=ux+ex*half;vy=uy+ey*half;x+=(ox+vx)/2*h;y+=(oy+vy)/2*h;path.push([x,y]);
    }
    return res('chargemotion',{x:fix(x),y:fix(y),speed:fix(Math.hypot(vx,vy)),path:thin(path).map(p=>p.map(k=>fix(k)))});
  },
  // light through flat layers: snellstack(angle, [1, 1.5, 1.33])
  snellstack:(angle,indexes)=>{
    let a=real(angle,'angle');const n=nums(indexes,'indexes',2);if(a<0||a>=90||n.some(v=>v<1))fail('Logic Error','angle is 0 to below 90, indexes are 1 or more');
    const angles=[a];let reflected=0;
    for(let i=1;i<n.length;i++){const s=n[i-1]/n[i]*Math.sin(a*Math.PI/180);if(s>1){reflected=i;break}a=Math.asin(s)*180/Math.PI;angles.push(fix(a,4))}
    return res('snellstack',{angles,totalReflection:reflected>0,atLayer:reflected});
  },
  // chance that a particle passes a square barrier (energies in eV, width in nm)
  tunneling:(energy,barrier,width,mass=9.1093837e-31)=>{
    const E=pos(energy,'energy'),V=pos(barrier,'barrier'),a=pos(width,'width')*1e-9,m=pos(mass,'mass'),hbar=1.054571817e-34,ev=1.602176634e-19,d=V-E;
    const k=Math.sqrt(2*m*Math.abs(d)*ev)/hbar;
    const T=Math.abs(d)<1e-12?1/(1+m*a*a*V*ev/(2*hbar*hbar)):d>0?1/(1+V*V*Math.sinh(k*a)**2/(4*E*d)):1/(1+V*V*Math.sin(k*a)**2/(4*E*-d));
    return res('tunneling',{through:T,reflected:1-T});
  },
  gravityfield:(masses,point)=>{const f=field(masses,point,'mass',-G);return res('gravityfield',{x:f.x,y:f.y,size:f.size,potential:f.potential})},
  electricfield:(charges,point)=>res('electricfield',field(charges,point,'charge',K)),
  // field of long straight wires pointing out of the page
  wirefield:(wires,point)=>{
    const p=nums(point,'point',2);let x=0,y=0;
    for(const w of points(wires,'current')){const dx=p[0]-w.x,dy=p[1]-w.y,r2=dx*dx+dy*dy;if(!r2)fail('Logic Error','the point is on a wire');const c=MU0*w.q/(2*Math.PI*r2);x+=-c*dy;y+=c*dx}
    return res('wirefield',{x,y,size:Math.hypot(x,y)});
  },
  solenoid:(turns,length,current,area,core=1)=>{
    const N=pos(turns,'turns'),l=pos(plain(length,'m'),'length'),I=real(current,'current'),A=pos(area,'area'),mu=MU0*pos(core,'core');
    const L=mu*N*N*A/l;return res('solenoid',{field:mu*N/l*I,inductance:L,energy:L*I*I/2});
  },
  // dose behind layers: [[material, thickness in cm]], gamma rays near 1 MeV
  shielding:(dose,layers)=>{
    const MU={lead:0.797,steel:0.47,concrete:0.149,water:0.0707};let d=zero(dose,'dose');
    const after=list(layers,'layers').map(l=>{const[m,t]=list(l,'[material, thickness]',2);return d*=Math.exp(-pick(MU,m,'shielding()')*zero(plain(t,'m'),'thickness'))});
    return res('shielding',{dose:d,after});
  },
  // sun height for a latitude, day of year and local solar hour
  sunposition:(latitude,day,hour)=>{
    const lat=real(latitude,'latitude'),d=whole(day,'day',1,366),h=real(hour,'hour');if(Math.abs(lat)>90||h<0||h>24)fail('Logic Error','latitude is -90 to 90 and hour 0 to 24');
    const R=Math.PI/180,dec=-23.44*Math.cos(360/365*(d+10)*R),H=15*(h-12);
    const el=Math.asin(Math.sin(lat*R)*Math.sin(dec*R)+Math.cos(lat*R)*Math.cos(dec*R)*Math.cos(H*R))/R;
    const x=-Math.tan(lat*R)*Math.tan(dec*R),daylight=x>=1?0:x<=-1?24:2*Math.acos(x)/R/15;
    return res('sunposition',{elevation:fix(el,3),declination:fix(dec,3),daylight:fix(daylight,3)});
  },
  rocket:(dry,fuel,exhaust,burn)=>{
    const m=pos(plain(dry,'kg'),'dry mass'),f=zero(plain(fuel,'kg'),'fuel'),ve=pos(exhaust,'exhaust speed'),t=pos(burn,'burn time'),dv=ve*Math.log((m+f)/m);
    return res('rocket',{deltaV:fix(dv,3),thrust:fix(ve*f/t,3),startAcceleration:fix(ve*f/t/(m+f),3)});
  },
  planetinfo:(mass,radius,distance,luminosity=1)=>{
    const M=pos(plain(mass,'kg'),'mass'),R=pos(plain(radius,'m'),'radius'),au=pos(distance,'distance in AU');
    return res('planetinfo',{gravity:fix(G*M/R**2,3),escape:fix(Math.sqrt(2*G*M/R),1),density:fix(M/(4/3*Math.PI*R**3),1),celsius:fix(278.5*pos(luminosity,'luminosity')**.25/Math.sqrt(au)*0.7**.25-273.15,2)});
  },
  starmagnitude:(apparent,parsecs,redshift=0)=>{
    const m=real(apparent,'apparent'),d=pos(parsecs,'distance'),z=zero(redshift,'redshift'),M=m-5*Math.log10(d/10),s=(1+z)**2;
    return res('starmagnitude',{absolute:fix(M,3),suns:fix(10**((4.83-M)/2.5),4),recession:fix(299792.458*(s-1)/(s+1),3)});
  }
});
})(globalThis.SWL ||= {});
