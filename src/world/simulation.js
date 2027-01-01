// WorldLogicScript: worlds, entities, particles, voxels, terrain, laws and time (MIT)
(S => {
const { fail, isDict, truthy, kit:{def,real,pos,zero,whole,list,nums,dict,func,text,cost,out} } = S;
const isWorld=w=>w?.kind=='world'?w:fail('Function Failure','expected a world from world()');
// a misspelled option is an error, not silently ignored
const only=(o,use,keys)=>{dict(o,use);for(const k of Object.keys(o))if(!keys.includes(k))fail('Function Failure',`${use} does not use "${k}"`)};
const isVox=v=>v?.kind=='voxels'?v:fail('Function Failure','expected voxels from voxels()');
const vec=(v,n,name)=>{const a=nums(v,name);if(a.length!=n)fail('Logic Error',`${name} needs ${n} numbers`);return a};
const resting=(w,dt)=>4*Math.hypot(...w.gravity)*dt+1e-9;
// first moment in [0,limit] when two separate, approaching round bodies touch (null if never)
function impact(a,b,limit,rest){
  const reach=a.radius+b.radius;let qa=0,qb=0,qc=-reach*reach;
  for(let k=0;k<a.position.length;k++){
    const p=b.position[k]-a.position[k],v=(b.fixed?0:b.velocity[k])-(a.fixed?0:a.velocity[k]);
    qa+=v*v;qb+=p*v;qc+=p*p;
  }
  const disc=qb*qb-qa*qc,slow=rest*limit<reach/2?rest:0;
  if(qc<=0||qb>=0||disc<0)return null;
  // slow resting contact is handled by the contact step, not as an impact
  if(slow&&-qb/Math.sqrt(qc+reach*reach)<=slow)return null;
  const t=qc/(-qb+Math.sqrt(disc));
  return t<=limit?t:null;
}
// boxes, slopes and gripping worlds use the contact model below; plain balls keep the simple ground
const rigid=(w,x)=>w.props.dimensions==2&&(w.grip>0||w.slopes.length>0||!!x.size);
const half=(x,i)=>x.size?x.size[i]/2:x.radius;
// ground and slopes: push out, bounce, then friction. A ball that gets friction starts to roll.
function surfaces(w,x,dt){
  x.touch=false;
  const list=w.ground?[{from:[0,0],u:[1,0],n:[0,1],length:Infinity,ground:true},...w.slopes]:w.slopes;
  const r=x.size?0:x.radius,reach=x.size?x.size[1]/2:x.radius;
  for(const s of list){
    const px=x.position[0]-s.from[0],py=x.position[1]-s.from[1],along=px*s.u[0]+py*s.u[1],d=px*s.n[0]+py*s.n[1];
    if(!s.ground&&(along<0||along>s.length))continue;
    // a ramp is solid from both sides: the side is where the body was one step ago
    const side=s.ground||d-(x.velocity[0]*s.n[0]+x.velocity[1]*s.n[1])*dt>= -1e-7?1:-1;
    if(side*d>reach+1e-9)continue;
    const nx=s.n[0]*side,ny=s.n[1]*side,vn=x.velocity[0]*nx+x.velocity[1]*ny;
    x.position[0]+=nx*(reach-side*d);x.position[1]+=ny*(reach-side*d);
    x.touch=true;
    if(x.size)x.angle=Math.atan2(-nx,ny);
    if(vn>=0)continue;
    let up=-vn*w.bounce;if(up<=resting(w,dt))up=0;
    const push=(up-vn)*x.mass;
    x.velocity[0]+=nx*push/x.mass;x.velocity[1]+=ny*push/x.mass;
    if(!w.grip)continue;
    // solid ball: moment of inertia 2/5 m r², so stopping a slip moves 2/7 of it into spin
    const tx=ny,ty=-nx,slip=x.velocity[0]*tx+x.velocity[1]*ty+x.spin*r,need=-slip*x.mass/(r?3.5:1);
    const j=Math.max(-w.grip*push,Math.min(w.grip*push,need));
    x.velocity[0]+=tx*j/x.mass;x.velocity[1]+=ty*j/x.mass;
    if(r)x.spin+=j*r/(0.4*x.mass*r*r);
  }
}
// where a box meets a box or a ball: the direction from a to b and how deep (boxes are level here)
function overlap(a,b){
  const dx=b.position[0]-a.position[0],dy=b.position[1]-a.position[1];
  if(a.size&&b.size){
    const ox=half(a,0)+half(b,0)-Math.abs(dx),oy=half(a,1)+half(b,1)-Math.abs(dy);
    if(ox<=0||oy<=0)return null;
    return ox<oy?{n:[Math.sign(dx)||1,0],depth:ox}:{n:[0,Math.sign(dy)||1],depth:oy};
  }
  const box=a.size?a:b,ball=a.size?b:a,flip=a.size?1:-1,cx=dx*flip,cy=dy*flip,hw=half(box,0),hh=half(box,1);
  const ex=cx-Math.max(-hw,Math.min(hw,cx)),ey=cy-Math.max(-hh,Math.min(hh,cy)),far=Math.hypot(ex,ey);
  if(far>0)return far<ball.radius?{n:[ex/far*flip,ey/far*flip],depth:ball.radius-far}:null;
  const ox=hw-Math.abs(cx),oy=hh-Math.abs(cy);
  return ox<oy?{n:[(Math.sign(cx)||1)*flip,0],depth:ox+ball.radius}:{n:[0,(Math.sign(cy)||1)*flip],depth:oy+ball.radius};
}
function boxes(w,e,dt){
  const solid=e.filter(x=>x.size||x.radius>0).sort((a,b)=>a.position[1]-b.position[1]);
  const held=new Set(solid.filter(x=>x.fixed||x.touch));
  for(let i=0;i<solid.length;i++)for(let k=i+1;k<solid.length;k++){
    const a=solid[i],b=solid[k];if((!a.size&&!b.size)||(a.fixed&&b.fixed))continue;
    const hit=overlap(a,b);if(!hit)continue;
    const{n,depth}=hit,closing=(b.velocity[0]-a.velocity[0])*n[0]+(b.velocity[1]-a.velocity[1])*n[1],slow=closing>=-resting(w,dt);
    // a body that already rests on something holds up the one above it
    const onA=slow&&held.has(a)&&n[1]>.5,onB=slow&&held.has(b)&&n[1]< -.5;
    const ia=a.fixed||onA?0:1/a.mass,ib=b.fixed||onB?0:1/b.mass;
    if(!(ia+ib))continue;
    const push=closing<0?-(1+(slow?0:w.bounce))*closing/(ia+ib):0;
    const slip=(b.velocity[0]-a.velocity[0])*n[1]-(b.velocity[1]-a.velocity[1])*n[0];
    const j=Math.max(-w.grip*push,Math.min(w.grip*push,-slip/(ia+ib))),jx=n[0]*push+n[1]*j,jy=n[1]*push-n[0]*j;
    a.position[0]-=n[0]*depth*ia/(ia+ib);a.position[1]-=n[1]*depth*ia/(ia+ib);
    b.position[0]+=n[0]*depth*ib/(ia+ib);b.position[1]+=n[1]*depth*ib/(ia+ib);
    a.velocity[0]-=jx*ia;a.velocity[1]-=jy*ia;b.velocity[0]+=jx*ib;b.velocity[1]+=jy*ib;
    if(onA)held.add(b);if(onB)held.add(a);
    if(!slow)w.props.collisions++;
  }
}
// move everything for dt, stopping at each impact so fast bodies do not pass through each other
function move(w,e,dt,hits){
  const axes=w.props.dimensions,solid=e.filter(x=>x.radius>0);
  const go=t=>{for(const x of e)if(!x.fixed)for(let i=0;i<axes;i++)x.position[i]+=x.velocity[i]*t};
  let left=dt;
  for(let n=0;n<50&&solid.length>1;n++){
    let first=null;
    for(let i=0;i<solid.length;i++)for(let j=i+1;j<solid.length;j++){
      const a=solid[i],b=solid[j];if(a.fixed&&b.fixed)continue;
      const t=impact(a,b,left,resting(w,dt));if(t!==null&&(!first||t<first.t))first={t,a,b};
    }
    if(!first)break;
    if(n)cost(solid.length*solid.length/1000);
    const{t,a,b}=first;go(t);left-=t;
    const d=a.position.map((v,k)=>b.position[k]-v),size=Math.hypot(...d),u=d.map(v=>v/size);
    const ia=a.fixed?0:1/a.mass,ib=b.fixed?0:1/b.mass;
    const closing=u.reduce((s,v,k)=>s+v*((b.fixed?0:b.velocity[k])-(a.fixed?0:a.velocity[k])),0),j=-(1+w.bounce)*closing/(ia+ib);
    for(let k=0;k<axes;k++){a.velocity[k]-=u[k]*j*ia;b.velocity[k]+=u[k]*j*ib}
    if(closing<-resting(w,dt))w.props.collisions++;hits.add(a);hits.add(b);
  }
  go(left);
}
// positions over time for the playground animation: at most about 60000 points are kept
function record(w,force){
  if(w.props.dimensions<2)return;
  let r=S.recordings.get(w);
  if(!r)S.recordings.set(w,r={frames:[],every:1/60,walls:w.walls,ground:w.ground,slopes:w.slopes});
  const t=w.props.time,last=r.frames.at(-1);
  if(last&&!force&&t>=last.t&&t-last.t<r.every-1e-9)return;
  const balls=[];
  w.items.forEach((x,id)=>{
    if(!x.alive)return;
    const b=[id,x.position[0],x.position[1],x.radius];
    if(rigid(w,x))b.push(x.angle,...(x.size??[]));
    balls.push(b)});
  const at=name=>w.items.findIndex(x=>x.alive&&x.name===name);
  const frame={t,balls,springs:w.springs.map(s=>[at(s.a),at(s.b)])};
  if(last&&last.t===t)r.frames[r.frames.length-1]=frame;else r.frames.push(frame);
  if(r.frames.length>1200||r.frames.length*balls.length>60000){r.frames=r.frames.filter((_,i)=>i%2==0||i==r.frames.length-1);r.every*=2}
  S.recorded=r;
}
function step(w,dt){
  const e=w.items.filter(x=>x.alive),axes=w.props.dimensions;
  // box contacts are only checked after moving, so fast bodies take smaller steps and cannot jump through
  if(e.some(x=>x.size)){
    const thin=Math.min(...e.filter(x=>x.size||x.radius>0).map(x=>x.size?Math.min(...x.size):2*x.radius));
    const fast=Math.max(...e.map(x=>x.fixed?0:Math.hypot(...x.velocity)));
    const parts=Math.min(100,Math.ceil(2*fast*dt/(thin||1)-1e-9));
    if(parts>1){
      const end=w.props.time+dt;
      for(let i=0;i<parts;i++)step(w,dt/parts);
      w.props.time=end;return;
    }
  }
  const pairs=w.attraction||e.some(x=>x.radius>0)?e.length*(e.length-1)/2:0;
  cost(1+e.length/10+w.springs.length/10+w.slopes.length/10+pairs/500);
  const pull=(x,f)=>{if(!x.fixed)for(let i=0;i<axes;i++)x.velocity[i]+=f[i]*dt/x.mass};
  const gap=(a,b)=>{const d=a.position.map((v,i)=>b.position[i]-v),size=Math.hypot(...d);return{size,n:size?d.map(v=>v/size):d.map((_,i)=>i?0:1)}};
  for(const x of e)if(!x.fixed){
    const speed=Math.hypot(...x.velocity),slow=Math.max(0,1-w.drag*speed*dt/x.mass);
    for(let i=0;i<axes;i++)x.velocity[i]=(x.velocity[i]+(w.gravity[i]??0)*dt)*slow;
  }
  for(const s of w.springs){
    const a=e.find(x=>x.name===s.a),b=e.find(x=>x.name===s.b);if(!a||!b)continue;
    const{size,n}=gap(a,b),closing=n.reduce((t,v,i)=>t+v*(b.velocity[i]-a.velocity[i]),0),f=s.stiffness*(size-s.length)+s.damping*closing;
    pull(a,n.map(v=>v*f));pull(b,n.map(v=>-v*f));
  }
  if(w.attraction)for(let i=0;i<e.length;i++)for(let j=i+1;j<e.length;j++){
    const a=e[i],b=e[j],{size,n}=gap(a,b),f=w.attraction*a.mass*b.mass/Math.max(size,a.radius+b.radius,.001)**2;
    pull(a,n.map(v=>v*f));pull(b,n.map(v=>-v*f));
  }
  const hits=new Set();move(w,e,dt,hits);
  // with gravity as the only force, use the exact formula x + v*t + g*t*t/2
  const free=x=>!x.fixed&&!x.touch&&!w.drag&&!w.attraction&&!w.springs.some(s=>s.a===x.name||s.b===x.name);
  const exact=new Set(e.filter(x=>free(x)&&!hits.has(x)));
  for(const x of exact)for(let i=0;i<axes;i++)x.position[i]-=(w.gravity[i]??0)*dt*dt/2;
  for(const x of e){
    if(x.fixed)continue;
    // the ground is height 0 on the second axis
    if(!rigid(w,x)&&w.ground&&x.position[1]<x.radius){
      // speed at the moment of touching, not after sinking below the ground
      const g=w.gravity[1]??0;
      if(exact.has(x)&&g<0&&x.velocity[1]<0)x.velocity[1]=-Math.sqrt(Math.max(0,x.velocity[1]**2+2*g*(x.radius-x.position[1])));
      x.position[1]=x.radius;if(x.velocity[1]<0){x.velocity[1]*=-w.bounce;if(x.velocity[1]<=resting(w,dt))x.velocity[1]=0}const k=Math.max(0,1-w.friction*dt);for(let i=0;i<axes;i++)if(i!=1)x.velocity[i]*=k}
    // walls: a box from 0 to the given size on each axis
    if(w.walls)for(let i=0;i<axes;i++){const low=half(x,i),high=w.walls[i]-half(x,i);if(x.position[i]<low||x.position[i]>high){const under=x.position[i]<low;x.position[i]=under?low:high;if(under?x.velocity[i]<0:x.velocity[i]>0)x.velocity[i]*=-w.bounce}}
  }
  for(const x of e)if(!x.fixed&&rigid(w,x)){
    surfaces(w,x,dt);
    if(x.touch&&w.friction){const k=Math.max(0,1-w.friction*dt);x.velocity[0]*=k}
    x.angle+=x.size?0:x.spin*dt;
  }
  if(e.some(x=>x.size))boxes(w,e,dt);
  // round bodies: push apart, then exchange momentum along the line between centers.
  // Lower pairs go first, and a body held by the ground or a fixed body holds up the one resting on it.
  if(pairs){
    const g=Math.hypot(...w.gravity),up=w.gravity.map(v=>g?-v/g:0),height=x=>x.position.reduce((t,v,k)=>t+v*up[k],0);
    const held=new Set(e.filter(x=>x.fixed||(g&&w.ground&&x.position[1]<=x.radius+1e-9&&Math.abs(x.velocity[1])<=resting(w,dt))));
    const solid=e.filter(x=>x.radius>0).sort((a,b)=>height(a)-height(b));
    for(let i=0;i<solid.length;i++)for(let j=i+1;j<solid.length;j++){
      const a=solid[i],b=solid[j],reach=a.radius+b.radius;
      const{size,n}=gap(a,b);if(size>=reach)continue;
      const closing=n.reduce((t,v,k)=>t+v*(b.velocity[k]-a.velocity[k]),0),slow=g&&closing>=-resting(w,dt);
      const lift=n.reduce((t,v,k)=>t+v*up[k],0),onA=slow&&held.has(a)&&lift>.5,onB=slow&&held.has(b)&&lift<-.5;
      const ia=a.fixed?0:1/a.mass,ib=b.fixed?0:1/b.mass;
      // a held body cannot be pushed into its support, but it can still slide sideways
      const side=n.map((v,k)=>v-lift*up[k]),da=onA?side:n,db=onB?side:n;
      const give=ia*da.reduce((t,v,k)=>t+v*n[k],0)+ib*db.reduce((t,v,k)=>t+v*n[k],0);
      if(!(give>1e-12))continue;
      const hit=closing<0?-(1+(slow?0:w.bounce))*closing/give:0,push=(reach-size)/give;
      for(let k=0;k<axes;k++){a.position[k]-=da[k]*push*ia;b.position[k]+=db[k]*push*ib;a.velocity[k]-=da[k]*hit*ia;b.velocity[k]+=db[k]*hit*ib}
      if(onA)held.add(b);if(onB)held.add(a);
      // bodies that only rest on each other are not new collisions
      if(closing<-resting(w,dt))w.props.collisions++;
    }
  }
  for(const x of e)if(!x.fixed)for(const law of w.laws)law(view(x),dt);
  if(!e.every(x=>x.position.every(Number.isFinite)&&x.velocity.every(Number.isFinite)))fail('Logic Error','the simulation blew up, use a smaller step or softer springs');
  w.props.time+=dt;
}
// a law can change position and velocity of the entity it gets
const view=x=>({name:x.name,mass:x.mass,position:x.position,velocity:x.velocity});
const copy=w=>({kind:'world',props:{...w.props},gravity:[...w.gravity],ground:w.ground,bounce:w.bounce,friction:w.friction,grip:w.grip,slopes:[...w.slopes],laws:[...w.laws],drag:w.drag,attraction:w.attraction,walls:w.walls,springs:w.springs.map(s=>({...s})),items:w.items.map(x=>({...x,position:[...x.position],velocity:[...x.velocity]})),saved:[]});
const find=(w,name)=>(isWorld(w),text(name,'name'),w.items.find(x=>x.name===name&&x.alive))??fail('Name Error',`there is no entity "${name}"`);
def({
  // world({ dimensions: 2, gravity: [0, -9.81], ground: true, bounce: 0.5, friction: 0, drag: 0, attraction: 0, walls: [20, 10], grip: 0 })
  world:(o={})=>{
    only(o,'world({ dimensions, gravity, ground, bounce, friction, drag, attraction, walls, grip })',['dimensions','gravity','ground','bounce','friction','drag','attraction','walls','grip']);
    const bounce=zero(o.bounce??0,'bounce');if(bounce>1)fail('Logic Error','bounce must be from 0 to 1');
    const d=whole(o.dimensions??2,'dimensions',1,8);
    return{kind:'world',props:{time:0,dimensions:d,collisions:0},gravity:o.gravity===undefined?Array.from({length:d},(_,i)=>i==1?-9.81:0):vec(o.gravity,d,'gravity'),ground:o.ground===undefined?d>1:truthy(o.ground),bounce,drag:zero(o.drag??0,'drag'),attraction:zero(o.attraction??0,'attraction'),walls:o.walls===undefined?null:vec(o.walls,d,'walls'),springs:[],friction:zero(o.friction??0,'friction'),grip:zero(o.grip??0,'grip'),slopes:[],laws:[],items:[],saved:[]};
  },
  spawn:(w,name,o={})=>{
    isWorld(w);only(o,'spawn(world, name, { position, velocity, mass, radius, fixed, shape, size, spin })',['position','velocity','mass','radius','fixed','shape','size','spin']);const d=w.props.dimensions;
    if(w.items.length>=500)fail('Logic Error','a world holds at most 500 entities');
    if(w.items.some(x=>x.alive&&x.name===name))fail('Logic Error',`"${name}" already exists`);
    const shape=o.shape??'ball';
    if(shape!=='ball'&&shape!=='box')fail('Logic Error','shape must be "ball" or "box"');
    if(shape==='box'&&(d!=2||o.radius!==undefined))fail('Logic Error','a box needs a 2D world and a size, not a radius');
    if(shape==='ball'&&o.size!==undefined)fail('Logic Error','size is for boxes, balls use radius');
    const size=shape==='box'?list(o.size??[1,1],'size',2).map(v=>pos(v?.u=='m'?v.n:v,'size')):null;
    if(size&&size.length!=2)fail('Logic Error','size needs [width, height]');
    w.items.push({size,angle:0,spin:real(o.spin??0,'spin'),touch:false,name:text(name,'name'),mass:pos(o.mass?.u=='kg'?o.mass.n:o.mass??1,'mass'),position:[...o.position===undefined?Array(d).fill(0):vec(o.position,d,'position')],velocity:[...o.velocity===undefined?Array(d).fill(0):vec(o.velocity,d,'velocity')],radius:zero(o.radius?.u=='m'?o.radius.n:o.radius??0,'radius'),fixed:truthy(o.fixed??false),alive:true});
    return w.items.length;
  },
  // a straight ramp or floor piece from one point to another
  slope:(w,from,to)=>{
    isWorld(w);if(w.props.dimensions!=2)fail('Logic Error','slopes need a 2D world');
    if(w.slopes.length>=50)fail('Logic Error','at most 50 slopes');
    const a=vec(from,2,'from'),b=vec(to,2,'to'),length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(!length)fail('Logic Error','a slope needs two different points');
    const u=[(b[0]-a[0])/length,(b[1]-a[1])/length],up=u[0]<0?-1:1;
    w.slopes.push({from:a,to:b,u,n:[-u[1]*up+0,u[0]*up+0],length});
  },
  remove:(w,name)=>{find(w,name).alive=false},
  entity:(w,name)=>{const x=find(w,name);return{name:x.name,mass:x.mass,position:[...x.position],velocity:[...x.velocity],...(rigid(w,x)?{angle:x.angle,spin:x.spin}:{})}},
  entities:w=>isWorld(w).items.filter(x=>x.alive).map(x=>x.name),
  push_entity:(w,name,impulse)=>{const x=find(w,name),f=vec(impulse,x.velocity.length,'impulse');x.velocity=x.velocity.map((v,i)=>v+f[i]/x.mass)},
  // spring(world, a, b, stiffness, restLength, damping)
  spring:(w,a,b,stiffness,length,damping=0)=>{
    find(w,a);find(w,b);if(a===b)fail('Logic Error','a spring needs two different entities');
    if(w.springs.length>=1000)fail('Logic Error','too many springs');
    w.springs.push({a,b,stiffness:pos(stiffness,'stiffness'),length:zero(length?.u=='m'?length.n:length,'length'),damping:zero(damping,'damping')});
  },
  totals:w=>{
    const e=isWorld(w).items.filter(x=>x.alive);
    return out('totals',{momentum:Array.from({length:w.props.dimensions},(_,i)=>+e.reduce((s,x)=>s+x.mass*x.velocity[i],0).toFixed(9)),kinetic:e.reduce((s,x)=>s+x.mass*x.velocity.reduce((t,v)=>t+v*v,0)/2+0.2*x.mass*x.radius**2*x.spin**2,0)},null);
  },
  // run the world and return the path of one entity, ready for canvas()
  track:(w,name,seconds,points=40)=>{
    find(w,name);const t=pos(seconds,'seconds'),n=whole(points,'points',2,200),path=[[...find(w,name).position]];
    for(let i=1;i<n;i++){S.BUILTIN.simulate(w,t/(n-1),t/(n-1)/Math.ceil(t/(n-1)/0.01-1e-9));path.push([...find(w,name).position])}
    return path;
  },
  law:(w,fn)=>{isWorld(w);if(w.laws.length>=20)fail('Logic Error','too many laws');w.laws.push(func(fn,'law'))},
  simulate:(w,seconds,dt=0.01)=>{
    isWorld(w);const t=zero(seconds,'seconds'),h=pos(dt,'step'),n=Math.ceil(t/h-1e-9); // whole steps that add up to exactly t, none longer than dt
    if(n>10000)fail('Logic Error','use a shorter time or a bigger step');
    record(w,true);
    for(let i=0;i<n;i++){step(w,t/n);record(w,i==n-1)}
    return w.props.time;
  },
  // simulate several worlds in step with each other
  multiverse:(worlds,seconds,dt=0.01)=>{const a=list(worlds,'worlds').map(isWorld);if(a.length>10)fail('Logic Error','at most 10 worlds');for(const w of a)S.BUILTIN.simulate(w,seconds,dt)},
  clone:w=>copy(isWorld(w)),
  snapshot:w=>{isWorld(w);if(w.saved.length>=100)fail('Logic Error','too many snapshots');cost(w.items.length/10);w.saved.push(copy(w));return w.saved.length-1},
  rewind:(w,index)=>{const s=isWorld(w).saved[whole(index,'snapshot',0,99)]??fail('Logic Error','there is no such snapshot');const c=copy(s);w.items=c.items;w.springs=c.springs;w.slopes=c.slopes;w.props=c.props;w.laws=c.laws},
  // random specks that move and fade
  particles:(count,speed,seconds,gravity=-9.81)=>{
    const n=whole(count,'count',1,5000),v=zero(speed,'speed'),t=zero(seconds,'seconds'),g=real(gravity,'gravity');cost(n/10);
    let far=0,high=0;
    for(let i=0;i<n;i++){const a=S.random()*2*Math.PI,s=S.random()*v,x=Math.cos(a)*s*t,y=Math.sin(a)*s*t+g*t*t/2;far=Math.max(far,Math.abs(x));high=Math.max(high,y)}
    return out('particles',{count:n,spread:far,highest:high});
  },
  voxels:(x,y,z)=>({kind:'voxels',size:[x,y,z].map(v=>whole(v,'size',1,64)),cells:new Map(),props:{count:0}}),
  setvoxel:(v,x,y,z,block)=>{
    isVox(v);const at=[x,y,z].map((n,i)=>whole(n,'position',0,v.size[i]-1)).join();
    if(block===''||block===false)v.cells.delete(at);else{if(v.cells.size>=10000&&!v.cells.has(at))fail('Logic Error','too many voxels');v.cells.set(at,text(block,'block'))}
    v.props.count=v.cells.size;
  },
  getvoxel:(v,x,y,z)=>isVox(v).cells.get([x,y,z].map(n=>whole(n,'position',0,63)).join())??'',
  // procedural height map: the same seed gives the same land
  terrain:(width,seed,height=10)=>{
    const n=whole(width,'width',2,500),s=whole(seed,'seed',0,1e9),h=pos(height,'height');
    const rnd=i=>{const x=Math.sin(i*127.1+s*311.7)*43758.5453;return x-Math.floor(x)};
    const smooth=(x,size)=>{const i=Math.floor(x/size),f=x/size-i,u=f*f*(3-2*f);return rnd(i+size*1000)*(1-u)+rnd(i+1+size*1000)*u};
    return Array.from({length:n},(_,i)=>+((smooth(i,16)*.6+smooth(i,8)*.3+smooth(i,4)*.1)*h).toFixed(2));
  },
  // one cellular-automaton step on rows of "#" and "." (Conway rules)
  life:rows=>{
    const g=list(rows,'rows').map(r=>text(r,'row'));if(g.length>60||g.some(r=>r.length>60))fail('Logic Error','at most 60 x 60');
    cost(g.length*g[0].length/20);
    return g.map((r,y)=>[...r].map((c,x)=>{let n=0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if((a||b)&&g[y+a]?.[x+b]=='#')n++;return n==3||(n==2&&c=='#')?'#':'.'}).join(''));
  }
});
// realtime(seconds, fps, fn): fixed simulated frames, no real waiting
def({realtime:(seconds,fps,fn)=>{
  const t=zero(seconds,'seconds'),r=whole(fps,'fps',1,240),n=Math.round(t*r);func(fn,'realtime');
  if(n>5000)fail('Logic Error','too many frames');cost(n);
  for(let i=0;i<n;i++)fn(+((i+1)/r).toFixed(6));
  return n;
}});
})(globalThis.SWL ||= {});
