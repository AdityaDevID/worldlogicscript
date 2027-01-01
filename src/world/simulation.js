// WorldLogicScript: worlds, entities, particles, voxels, terrain, laws and time (MIT)
(S => {
const { fail, isDict, truthy, kit:{def,real,pos,zero,whole,list,nums,dict,func,text,cost,out} } = S;
const isWorld=w=>w?.kind=='world'?w:fail('Function Failure','expected a world from world()');
const isVox=v=>v?.kind=='voxels'?v:fail('Function Failure','expected voxels from voxels()');
const vec=(v,n,name)=>{const a=nums(v,name);if(a.length!=n)fail('Logic Error',`${name} needs ${n} numbers`);return a};
function step(w,dt){
  const e=w.items.filter(x=>x.alive);cost(1+e.length/10);
  const g=w.gravity;
  for(const x of e){
    for(let i=0;i<w.props.dimensions;i++){x.velocity[i]+=(g[i]??0)*dt;x.position[i]+=x.velocity[i]*dt}
    // the ground is height 0 on the second axis
    if(w.ground&&x.position[1]<0){x.position[1]=0;x.velocity[1]=-x.velocity[1]*w.bounce;const k=Math.max(0,1-w.friction*dt);for(let i=0;i<x.velocity.length;i++)if(i!=1)x.velocity[i]*=k}
    for(const law of w.laws)law(view(x),dt);
  }
  w.props.time+=dt;
}
// a law can change position and velocity of the entity it gets
const view=x=>({name:x.name,mass:x.mass,position:x.position,velocity:x.velocity});
const copy=w=>({kind:'world',props:{...w.props},gravity:[...w.gravity],ground:w.ground,bounce:w.bounce,friction:w.friction,laws:[...w.laws],items:w.items.map(x=>({...x,position:[...x.position],velocity:[...x.velocity]})),saved:[]});
const find=(w,name)=>isWorld(w).items.find(x=>x.name===name&&x.alive)??fail('Name Error',`there is no entity "${name}"`);
def({
  // world({ dimensions: 2, gravity: [0, -9.81], ground: true, bounce: 0.5, friction: 0 })
  world:(o={})=>{
    dict(o,'world({ dimensions, gravity, ground, bounce, friction })');
    const d=whole(o.dimensions??2,'dimensions',1,8);
    return{kind:'world',props:{time:0,dimensions:d},gravity:o.gravity===undefined?Array.from({length:d},(_,i)=>i==1?-9.81:0):vec(o.gravity,d,'gravity'),ground:o.ground===undefined?d>1:truthy(o.ground),bounce:zero(o.bounce??0,'bounce'),friction:zero(o.friction??0,'friction'),laws:[],items:[],saved:[]};
  },
  spawn:(w,name,o={})=>{
    isWorld(w);dict(o,'spawn(world, name, { position, velocity, mass })');const d=w.props.dimensions;
    if(w.items.length>=500)fail('Logic Error','a world holds at most 500 entities');
    if(w.items.some(x=>x.alive&&x.name===name))fail('Logic Error',`"${name}" already exists`);
    w.items.push({name:text(name,'name'),mass:pos(o.mass?.u=='kg'?o.mass.n:o.mass??1,'mass'),position:[...o.position===undefined?Array(d).fill(0):vec(o.position,d,'position')],velocity:[...o.velocity===undefined?Array(d).fill(0):vec(o.velocity,d,'velocity')],alive:true});
    return w.items.length;
  },
  remove:(w,name)=>{find(w,name).alive=false},
  entity:(w,name)=>{const x=find(w,name);return{name:x.name,mass:x.mass,position:[...x.position],velocity:[...x.velocity]}},
  entities:w=>isWorld(w).items.filter(x=>x.alive).map(x=>x.name),
  push_entity:(w,name,impulse)=>{const x=find(w,name),f=vec(impulse,x.velocity.length,'impulse');x.velocity=x.velocity.map((v,i)=>v+f[i]/x.mass)},
  law:(w,fn)=>{isWorld(w);if(w.laws.length>=20)fail('Logic Error','too many laws');w.laws.push(func(fn,'law'))},
  simulate:(w,seconds,dt=0.01)=>{
    isWorld(w);const t=zero(seconds,'seconds'),h=pos(dt,'step'),n=Math.round(t/h);
    if(n>10000)fail('Logic Error','use a shorter time or a bigger step');
    for(let i=0;i<n;i++)step(w,h);
    return w.props.time;
  },
  // simulate several worlds in step with each other
  multiverse:(worlds,seconds,dt=0.01)=>{const a=list(worlds,'worlds').map(isWorld);if(a.length>10)fail('Logic Error','at most 10 worlds');for(const w of a)S.BUILTIN.simulate(w,seconds,dt)},
  clone:w=>copy(isWorld(w)),
  snapshot:w=>{isWorld(w);if(w.saved.length>=100)fail('Logic Error','too many snapshots');cost(w.items.length/10);w.saved.push(copy(w));return w.saved.length-1},
  rewind:(w,index)=>{const s=isWorld(w).saved[whole(index,'snapshot',0,99)]??fail('Logic Error','there is no such snapshot');const c=copy(s);w.items=c.items;w.props.time=c.props.time},
  // random specks that move and fade
  particles:(count,speed,seconds,gravity=-9.81)=>{
    const n=whole(count,'count',1,5000),v=zero(speed,'speed'),t=zero(seconds,'seconds'),g=real(gravity,'gravity');cost(n/10);
    let far=0,high=0;
    for(let i=0;i<n;i++){const a=Math.random()*2*Math.PI,s=Math.random()*v,x=Math.cos(a)*s*t,y=Math.sin(a)*s*t+g*t*t/2;far=Math.max(far,Math.abs(x));high=Math.max(high,y)}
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
