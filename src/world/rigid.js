// WorldLogicScript: rigid bodies for worlds with boxes: boxes turn, tip over and tumble (MIT)
(S => {
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k];
const axesOf=x=>{const c=Math.cos(x.angle),s=Math.sin(x.angle);return[[c,s],[-s,c]]};
const corners=x=>{const[u,v]=axesOf(x),w=x.size[0]/2,h=x.size[1]/2;return[[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j])=>add(add(x.position,u,i*w),v,j*h))};
const inside=(p,x)=>{const[u,v]=axesOf(x),d=sub(p,x.position);return Math.abs(dot(d,u))<=x.size[0]/2+1e-6&&Math.abs(dot(d,v))<=x.size[1]/2+1e-6};
// every contact: bodies a (null for the ground or a ramp) and b, the point, the direction from a to b, the depth
function ground(w,x,dt,out){
  const list=w.ground?[{from:[0,0],u:[1,0],n:[0,1],length:Infinity,ground:true},...w.slopes]:w.slopes;
  for(const s of list){
    const d=dot(sub(x.position,s.from),s.n),along=dot(sub(x.position,s.from),s.u);
    const side=s.ground||d-dot(x.velocity,s.n)*dt>= -1e-7?1:-1,n=[s.n[0]*side,s.n[1]*side];
    const on=t=>s.ground||(t>=0&&t<=s.length);
    if(!x.size){
      const depth=x.radius-side*d;
      if(on(along)&&depth>=0)out.push({a:null,b:x,p:add(x.position,n,-x.radius),n,depth});
      continue;
    }
    const deep=Math.min(...x.size);
    for(const c of corners(x)){
      const depth=-dot(sub(c,s.from),n);
      if(on(dot(sub(c,s.from),s.u))&&depth>= -1e-9&&(s.ground||depth<deep))out.push({a:null,b:x,p:c,n,depth});
    }
    // the end of a ramp can poke into the side of a box
    if(!s.ground)for(const end of[s.from,s.to])if(inside(end,x))out.push({a:null,b:x,p:end,n,depth:Math.max(0,Math.min(deep/2,x.size[1]/2-side*d))});
  }
}
function ballBox(ball,box,out){
  const[u,v]=axesOf(box),d=sub(ball.position,box.position),x=dot(d,u),y=dot(d,v),hw=box.size[0]/2,hh=box.size[1]/2;
  const cx=Math.max(-hw,Math.min(hw,x)),cy=Math.max(-hh,Math.min(hh,y));
  let ex=x-cx,ey=y-cy,far=Math.hypot(ex,ey),depth=ball.radius-far;
  if(far>0){ex/=far;ey/=far}
  else if(hw-Math.abs(x)<hh-Math.abs(y)){ex=Math.sign(x)||1;ey=0;depth=ball.radius+hw-Math.abs(x)}
  else{ex=0;ey=Math.sign(y)||1;depth=ball.radius+hh-Math.abs(y)}
  if(depth<0)return;
  const n=add([u[0]*ex,u[1]*ex],v,ey);
  out.push({a:box,b:ball,p:add(ball.position,n,-ball.radius),n,depth});
}
function boxBox(a,b,out){
  const A=corners(a),B=corners(b),between=sub(b.position,a.position);
  let best=null;
  for(let n of[...axesOf(a),...axesOf(b)]){
    if(dot(between,n)<0)n=[-n[0],-n[1]];
    const pa=A.map(p=>dot(p,n)),pb=B.map(p=>dot(p,n)),depth=Math.min(Math.max(...pa)-Math.min(...pb),Math.max(...pb)-Math.min(...pa));
    if(depth< -1e-9)return;
    if(!best||depth<best.depth-1e-9)best={n,depth,top:Math.max(...pa),bottom:Math.min(...pb)};
  }
  const{n,top,bottom}=best,points=[];
  const take=(p,depth)=>{if(!points.some(q=>Math.hypot(...sub(p,q.p))<1e-4))points.push({a,b,p,n,depth:Math.max(0,depth)})};
  for(const p of B)if(inside(p,a))take(p,top-dot(p,n));
  for(const p of A)if(inside(p,b))take(p,dot(p,n)-bottom);
  // two edges crossing without a corner inside
  if(!points.length)take(add(a.position,between,.5),best.depth);
  out.push(...points);
}
const inverse=x=>!x||x.fixed?[0,0]:[1/x.mass,x.size?12/(x.mass*(x.size[0]**2+x.size[1]**2)):x.radius?1/(0.4*x.mass*x.radius**2):0];
const speedAt=(x,r)=>x?[x.velocity[0]-x.spin*r[1],x.velocity[1]+x.spin*r[0]]:[0,0];
function kick(x,m,i,r,p,sign){
  if(!x)return;
  x.velocity[0]+=sign*p[0]*m;x.velocity[1]+=sign*p[1]*m;x.spin+=sign*(r[0]*p[1]-r[1]*p[0])*i;
}
S.rigidContacts=(w,e,dt,slowest)=>{
  const list=[];
  const solid=e.filter(x=>x.size||x.radius>0||!x.fixed);
  for(const x of solid)x.touch=false;
  for(let i=0;i<solid.length;i++){
    const a=solid[i];
    if(!a.fixed)ground(w,a,dt,list);
    for(let k=i+1;k<solid.length;k++){
      const b=solid[k];if(a.fixed&&b.fixed)continue;
      const reach=x=>x.size?Math.hypot(...x.size)/2:x.radius;
      if(Math.hypot(...sub(b.position,a.position))>reach(a)+reach(b))continue;
      if(a.size&&b.size)boxBox(a,b,list);
      else if(a.size)ballBox(b,a,list);
      else if(b.size)ballBox(a,b,list);
      else{
        const d=sub(b.position,a.position),far=Math.hypot(...d),n=far?[d[0]/far,d[1]/far]:[1,0],depth=a.radius+b.radius-far;
        if(depth>=0&&a.radius+b.radius>0)list.push({a,b,p:add(a.position,n,a.radius),n,depth});
      }
    }
  }
  const pairs=new Map();
  for(const c of list){
    [c.ma,c.ia]=inverse(c.a);[c.mb,c.ib]=inverse(c.b);
    c.ra=c.a?sub(c.p,c.a.position):[0,0];c.rb=sub(c.p,c.b.position);c.t=[c.n[1],-c.n[0]];
    const mass=d=>{const ka=c.ra[0]*d[1]-c.ra[1]*d[0],kb=c.rb[0]*d[1]-c.rb[1]*d[0],k=c.ma+c.mb+ka*ka*c.ia+kb*kb*c.ib;return k?1/k:0};
    c.mn=mass(c.n);c.mt=mass(c.t);c.jn=c.jt=0;
    const vn=dot(sub(speedAt(c.b,c.rb),speedAt(c.a,c.ra)),c.n);
    c.target=vn< -slowest?-vn*w.bounce:0;
    c.b.touch=true;if(c.a)c.a.touch=true;
    const key=c.a??c.b,others=pairs.get(key)??pairs.set(key,new Map()).get(key);
    if(vn< -slowest&&c.a&&!others.has(c.b))w.props.collisions++;
    others.set(c.b,(others.get(c.b)??0)+1);
  }
  const apply=(c,d,j)=>{const p=[d[0]*j,d[1]*j];kick(c.a,c.ma,c.ia,c.ra,p,-1);kick(c.b,c.mb,c.ib,c.rb,p,1)};
  for(let round=0;round<30;round++)for(const c of list){
    const rel=()=>sub(speedAt(c.b,c.rb),speedAt(c.a,c.ra));
    const jn=Math.max(0,c.jn+(c.target-dot(rel(),c.n))*c.mn);apply(c,c.n,jn-c.jn);c.jn=jn;
    if(!w.grip)continue;
    const limit=w.grip*c.jn,jt=Math.max(-limit,Math.min(limit,c.jt-dot(rel(),c.t)*c.mt));apply(c,c.t,jt-c.jt);c.jt=jt;
  }
  // push overlapping bodies apart a little at a time, shared by mass
  for(const c of list){
    const total=c.ma+c.mb;if(!total)continue;
    const count=pairs.get(c.a??c.b).get(c.b),push=Math.max(0,c.depth-5e-4)*0.8/count/total;
    if(c.a){c.a.position[0]-=c.n[0]*push*c.ma;c.a.position[1]-=c.n[1]*push*c.ma}
    c.b.position[0]+=c.n[0]*push*c.mb;c.b.position[1]+=c.n[1]*push*c.mb;
  }
};
})(globalThis.SWL);
