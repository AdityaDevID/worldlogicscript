// WorldLogicScript: deeper engine, building and simulation tools (MIT)
(S => {
const { fail, truthy, kit:{def,real,pos,zero,whole,list,nums,dict,text,func,cost,pick}, deep:{take,plain,thin,seeded,fix,res} } = S;
const isWorld=w=>w?.kind=='world'?w:fail('Function Failure','expected a world from world()');
const alive=w=>isWorld(w).items.filter(x=>x.alive);
const energy=w=>alive(w).reduce((s,x)=>s+x.mass*x.velocity.reduce((t,v)=>t+v*v,0)/2-x.mass*x.position.reduce((t,p,i)=>t+p*(w.gravity[i]??0),0),0);
const mom=w=>Array.from({length:w.props.dimensions},(_,i)=>alive(w).reduce((s,x)=>s+x.mass*x.velocity[i],0));
def({
  // a whole world as text, and back again
  saveworld:w=>{isWorld(w);cost(w.items.length/5+w.springs.length/10);const{props,gravity,ground,bounce,friction,drag,attraction,walls,springs}=w;return JSON.stringify({props,gravity,ground,bounce,friction,drag,attraction,walls,springs,items:alive(w)})},
  loadworld:saved=>{
    let d;try{d=JSON.parse(text(saved,'saved world'))}catch{fail('Syntax Error','this is not a saved world')}
    if(!d||typeof d!='object'||!d.props||!Array.isArray(d.items)||!Array.isArray(d.springs))fail('Syntax Error','this is not a saved world');
    const w=S.BUILTIN.world({dimensions:d.props.dimensions,gravity:d.gravity,ground:d.ground,bounce:d.bounce,friction:d.friction,drag:d.drag,attraction:d.attraction,...d.walls&&{walls:d.walls}});
    for(const x of list(d.items,'items',0))S.BUILTIN.spawn(w,x.name,{position:x.position,velocity:x.velocity,mass:x.mass,radius:x.radius,fixed:x.fixed});
    for(const s of list(d.springs,'springs',0)){if(alive(w).some(x=>x.name===s.a)&&alive(w).some(x=>x.name===s.b))S.BUILTIN.spring(w,s.a,s.b,s.stiffness,s.length,s.damping)}
    w.props.time=zero(d.props.time,'time');w.props.collisions=zero(d.props.collisions??0,'collisions');return w;
  },
  // how much energy and momentum change over a run
  lawcheck:(w,seconds,dt=0.01)=>{
    isWorld(w);const e=energy(w),p=mom(w);S.BUILTIN.simulate(w,seconds,dt);const e2=energy(w),p2=mom(w);
    return res('lawcheck',{energyBefore:fix(e),energyAfter:fix(e2),energyDrift:fix(e2-e),momentumDrift:fix(Math.hypot(...p2.map((v,i)=>v-p[i])))});
  },
  // many universes: the same setup with a different value each time
  sweep:(build,values,seconds,name)=>{
    func(build,'sweep');const a=list(values,'values');if(a.length>20)fail('Logic Error','at most 20 universes');
    return a.map(v=>{cost(1);const w=isWorld(build(v));S.BUILTIN.simulate(w,seconds);const e=S.BUILTIN.entity(w,name);return res('universe',{value:v,position:e.position.map(k=>fix(k)),velocity:e.velocity.map(k=>fix(k))})});
  },
  // record every frame, then read the state at any past moment
  replay:(w,seconds,frames=50)=>{
    const t=pos(seconds,'seconds'),n=whole(frames,'frames',1,500),start=isWorld(w).props.time,all=[];
    const shot=()=>all.push({time:w.props.time-start,at:new Map(alive(w).map(x=>[x.name,[...x.position]]))});shot();
    for(let i=0;i<n;i++){S.BUILTIN.simulate(w,t/n,t/n/Math.ceil(t/n/0.01-1e-9));shot()}
    return{kind:'replay',frames:all,props:{seconds:fix(t),frames:n}};
  },
  replayat:(r,name,time)=>{
    if(r?.kind!='replay')fail('Function Failure','use replayat(replay(...), name, time)');
    const t=zero(time,'time'),i=r.frames.findIndex(f=>f.time>=t-1e-9);if(i<0)fail('Logic Error','that is after the recording');
    const b=r.frames[i],a=r.frames[Math.max(0,i-1)],p=a.at.get(name),q=b.at.get(name);if(!p||!q)fail('Name Error',`"${name}" is not in the recording`);
    const f=b.time===a.time?0:(t-a.time)/(b.time-a.time);return p.map((v,k)=>fix(v+(q[k]-v)*f));
  },
  // a day of outdoor temperature from sun height
  daycycle:(latitude,day,mean=25,swing=6)=>{
    const m=real(mean,'mean'),s=zero(swing,'swing');
    return Array.from({length:24},(_,h)=>{const sun=S.BUILTIN.sunposition(latitude,day,h).props.elevation;return res('hour',{hour:h,sun,celsius:fix(m+s*Math.cos((h-14)/12*Math.PI),2)})});
  },
  // bricks and mortar for a wall (metres); openings are [[width, height]]
  brickwork:(length,height,openings=[],brick=[0.2,0.1,0.1],joint=0.01)=>{
    const L=pos(plain(length,'m'),'length'),H=pos(plain(height,'m'),'height'),[bl,bh,bw]=nums(brick,'brick',3),j=zero(joint,'joint');
    if(!(bl>0&&bh>0&&bw>0))fail('Logic Error','brick sizes must be above zero');
    const holes=list(openings,'openings',0).reduce((s,o)=>{const[a,b]=nums(o,'[width, height]',2);return s+a*b},0),area=L*H-holes;
    if(area<=0)fail('Logic Error','the openings are bigger than the wall');
    const count=area/((bl+j)*(bh+j));
    return res('brickwork',{area:fix(area),bricks:Math.ceil(count*1.05-1e-9),mortar:fix(Math.max(0,area*bw-count*bl*bh*bw),4)});
  },
  // rooms [{ name, x, y, width, depth }]: overlaps, shared walls and total area
  floorplan:rooms=>{
    const r=list(rooms,'rooms').map(o=>{take(o,'{ name, x, y, width, depth }',['name','x','y','width','depth']);const v=k=>real(plain(o[k],'m'),k);const x=v('x'),y=v('y'),w=v('width'),d=v('depth');if(!(w>0&&d>0))fail('Logic Error','rooms need a size');return{name:text(o.name,'name'),x,y,X:x+w,Y:y+d}});
    if(r.length>50)fail('Logic Error','at most 50 rooms');cost(r.length**2/50);
    const overlaps=[],doors=[];
    r.forEach((a,i)=>r.slice(i+1).forEach(b=>{const w=Math.min(a.X,b.X)-Math.max(a.x,b.x),h=Math.min(a.Y,b.Y)-Math.max(a.y,b.y);if(w>1e-9&&h>1e-9)overlaps.push([a.name,b.name]);else if((Math.abs(w)<=1e-9&&h>=0.8)||(Math.abs(h)<=1e-9&&w>=0.8))doors.push([a.name,b.name])}));
    return res('floorplan',{area:fix(r.reduce((s,a)=>s+(a.X-a.x)*(a.Y-a.y),0)),overlaps,neighbors:doors});
  },
  // break an object into pieces; total mass and momentum stay the same
  shatter:(mass,energy,pieces,seed)=>{
    const m=pos(plain(mass,'kg'),'mass'),E=zero(energy,'energy'),n=whole(pieces,'pieces',2,200),rnd=seeded(seed);cost(n/20);
    const raw=Array.from({length:n},()=>0.2+rnd()),sum=raw.reduce((a,b)=>a+b,0),ms=raw.map(v=>v/sum*m);
    const v=ms.map(()=>{const a=rnd()*2*Math.PI;return[Math.cos(a),Math.sin(a)]});
    const mean=[0,1].map(k=>ms.reduce((s,x,i)=>s+x*v[i][k],0)/m);v.forEach(p=>{p[0]-=mean[0];p[1]-=mean[1]});
    const now=ms.reduce((s,x,i)=>s+x*(v[i][0]**2+v[i][1]**2)/2,0),k=now?Math.sqrt(E/now):0;
    return ms.map((x,i)=>res('piece',{mass:x,velocity:v[i].map(c=>c*k)}));
  },
  // particles released over time with spread, gravity, drag and a lifetime
  emitter:o=>{
    take(o,'emitter({ rate, speed, angle, spread, gravity, drag, life, time, seed })',['rate','speed','angle','spread','gravity','drag','life','time','seed']);
    const rate=pos(o.rate??10,'rate'),speed=zero(o.speed??5,'speed'),angle=real(o.angle??90,'angle'),spread=zero(o.spread??30,'spread'),G=real(o.gravity??-9.81,'gravity'),drag=zero(o.drag??0,'drag'),life=pos(o.life??2,'life'),time=pos(o.time??1,'time'),rnd=seeded(o.seed??1);
    const born=Math.floor(rate*time+1e-9);if(born>1000||life>100)fail('Logic Error','too many particles or too long a life');cost(born/5);
    const alivenow=[];
    for(let i=0;i<born;i++){
      const a=(angle+(rnd()-0.5)*spread)*Math.PI/180,age=time-i/rate;if(age>life)continue;
      let x=0,y=0,vx=speed*Math.cos(a),vy=speed*Math.sin(a);const steps=Math.ceil(age*50),h=steps?age/steps:0;
      for(let k=0;k<steps;k++){const f=Math.max(0,1-drag*h);vx*=f;vy=vy*f+G*h;x+=vx*h;y+=vy*h}
      alivenow.push([fix(x,3),fix(y,3)]);
    }
    return res('emitter',{born,alive:alivenow.length,points:alivenow});
  },
  // a maze with one path between any two open cells, ready for route()
  maze:(width,height,seed)=>{
    const w=whole(width,'width',3,59),h=whole(height,'height',3,59),rnd=seeded(seed);if(!(w%2&&h%2))fail('Logic Error','use odd sizes such as 11 x 9');
    const g=Array.from({length:h},()=>Array(w).fill('#')),stack=[[1,1]];g[1][1]='.';cost(w*h/20);
    while(stack.length){
      const[x,y]=stack.at(-1),next=[[2,0],[-2,0],[0,2],[0,-2]].filter(([dx,dy])=>g[y+dy]?.[x+dx]=='#'&&x+dx>0&&x+dx<w-1&&y+dy>0&&y+dy<h-1);
      if(!next.length){stack.pop();continue}
      const[dx,dy]=next[Math.floor(rnd()*next.length)];g[y+dy/2][x+dx/2]='.';g[y+dy][x+dx]='.';stack.push([x+dx,y+dy]);
    }
    return g.map(r=>r.join(''));
  },
  // 2D rays against circles [[x, y, radius]]: the first hit
  raycast:(circles,origin,angle)=>{
    const o=nums(origin,'origin',2),a=real(angle,'angle')*Math.PI/180,d=[Math.cos(a),Math.sin(a)];let best=Infinity,hit=-1;
    list(circles,'circles',0).forEach((c,i)=>{const[x,y,r]=nums(c,'[x, y, radius]',3),ex=x-o[0],ey=y-o[1],along=ex*d[0]+ey*d[1],off=ex*ex+ey*ey-along*along;cost(.02);if(off>r*r)return;const s=Math.sqrt(r*r-off),t=along-s>=0?along-s:along+s;if(t>=0&&t<best){best=t;hit=i}});
    return res('raycast',{hit,distance:hit<0?-1:fix(best),point:hit<0?[]:[fix(o[0]+best*d[0]),fix(o[1]+best*d[1])]});
  },
  // a 3D solid from triangles: surface area, volume and center
  mesh:(vertices,faces)=>{
    const v=list(vertices,'vertices',3).map(p=>nums(p,'vertex',3));let area=0,vol=0;const c=[0,0,0];cost(list(faces,'faces').length/20);
    for(const f of faces){
      const[i,j,k]=nums(f,'face',3).map(n=>v[n]??fail('Logic Error','a face uses a vertex that does not exist'));
      const cr=[i[1]*j[2]-i[2]*j[1],i[2]*j[0]-i[0]*j[2],i[0]*j[1]-i[1]*j[0]],t=(cr[0]*k[0]+cr[1]*k[1]+cr[2]*k[2])/6;
      const u=j.map((n,x)=>n-i[x]),w=k.map((n,x)=>n-i[x]);
      area+=Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])/2;vol+=t;
      for(let x=0;x<3;x++)c[x]+=t*(i[x]+j[x]+k[x])/4;
    }
    return res('mesh',{area:fix(area),volume:fix(Math.abs(vol)),center:vol?c.map(x=>fix(x/vol)):[0,0,0]});
  }
});
})(globalThis.SWL ||= {});
