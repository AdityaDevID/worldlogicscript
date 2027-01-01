// WorldLogicScript: deeper models: pushing, flight, circuits, reactions, gases, ecology, orbits (MIT)
(S => {
const { fail, kit:{def,real,pos,zero,whole,list,nums,dict,text,cost,out,show} } = S;
const g=9.81,R=8.314;
const take=(o,use,keys)=>{dict(o,use);for(const k of Object.keys(o))if(!keys.includes(k))fail('Function Failure',`${use} does not use "${k}"`);return o};
const plain=(v,u)=>v?.u===u?v.n:v;
const say=(...x)=>S.BUILTIN.say(...x);
// about 20 evenly spaced samples of a long run
const thin=a=>{const step=Math.max(1,Math.ceil((a.length-1)/20)),r=a.filter((_,i)=>i%step==0);if((a.length-1)%step)r.push(a.at(-1));return r};
def({
  // energy to bring a resting body to a speed while pushing it over a distance
  pushenergy:o=>{
    take(o,'pushenergy({ mass, speed, friction, distance, slope })',['mass','speed','friction','distance','slope']);
    const m=pos(plain(o.mass,'kg'),'mass'),v=zero(o.speed,'speed'),mu=zero(o.friction??0,'friction'),d=zero(plain(o.distance??0,'m'),'distance'),a=real(o.slope??0,'slope');
    if(a<0||a>=90)fail('Logic Error','slope must be from 0 to below 90 degrees');
    if((mu||a)&&!d)fail('Logic Error','friction and slope need a distance');
    const r=a*Math.PI/180,kinetic=m*v*v/2,friction=mu*m*g*Math.cos(r)*d,climb=m*g*Math.sin(r)*d,total=kinetic+friction+climb;
    return out('pushenergy',{kinetic,friction,climb,total,force:d?total/d:0});
  },
  // projectile with air drag and wind
  flight:o=>{
    take(o,'flight({ speed, angle, mass, area, coefficient, wind, height })',['speed','angle','mass','area','coefficient','wind','height']);
    const speed=pos(o.speed,'speed'),a=real(o.angle,'angle')*Math.PI/180,m=pos(plain(o.mass??1,'kg'),'mass');
    const k=1.225*zero(o.coefficient??0.47,'coefficient')*zero(o.area??0.01,'area')/(2*m),wind=real(o.wind??0,'wind');
    let x=0,y=zero(plain(o.height??0,'m'),'height'),vx=speed*Math.cos(a),vy=speed*Math.sin(a),t=0,top=y;
    const dt=0.005,path=[[0,y]];
    if(y===0&&vy<=0)fail('Logic Error','from the ground the angle must point up');
    for(let i=1;;i++){
      if(i>60000)fail('Logic Error','the flight is too long');
      if(i%200==1)cost(1);
      const rx=vx-wind,s=Math.hypot(rx,vy),px=x,py=y;
      const ox=vx,oy=vy;vx-=k*s*rx*dt;vy-=(g+k*s*vy)*dt;x+=(ox+vx)/2*dt;y+=(oy+vy)/2*dt;t+=dt;top=Math.max(top,y);
      if(y<=0){const f=py/(py-y);x=px+(x-px)*f;t-=dt*(1-f);path.push([x,0]);break}
      if(i%20==0)path.push([x,y]);
    }
    const r=out('flight',{time:t,range:x,height:top,impact:Math.hypot(vx,vy)});
    r.props.path=thin(path);return r;
  },
  // circuit([{ from: "a", to: "0", volts: 12 }, { from: "a", to: "0", ohm: 6 }]); node "0" is ground
  circuit:parts=>{
    const all=list(parts,'parts').map(p=>{
      take(p,'{ from, to, ohm } or { from, to, volts }',['from','to','ohm','volts']);
      const from=text(p.from,'from'),to=text(p.to,'to');
      if((p.ohm===undefined)==(p.volts===undefined))fail('Logic Error','each part needs ohm or volts, not both');
      return p.ohm===undefined?{from,to,volts:real(p.volts,'volts')}:{from,to,ohm:pos(p.ohm,'ohm')};
    });
    const nodes=[...new Set(all.flatMap(p=>[p.from,p.to]))].filter(n=>n!=='0'),sources=all.filter(p=>p.volts!==undefined),size=nodes.length+sources.length;
    if(!all.some(p=>p.from==='0'||p.to==='0'))fail('Logic Error','connect something to node "0" (ground)');
    if(!size||size>12)fail('Logic Error','the circuit is limited to 12 nodes and batteries together');
    const A=Array.from({length:size},()=>Array(size).fill(0)),b=Array(size).fill(0),at=n=>nodes.indexOf(n);
    for(const p of all)if(p.ohm!==undefined){
      const i=at(p.from),j=at(p.to),c=1/p.ohm;
      if(i>=0)A[i][i]+=c;if(j>=0)A[j][j]+=c;if(i>=0&&j>=0){A[i][j]-=c;A[j][i]-=c}
    }
    sources.forEach((p,k)=>{
      const row=nodes.length+k,i=at(p.from),j=at(p.to);
      if(i>=0){A[i][row]+=1;A[row][i]+=1}if(j>=0){A[j][row]-=1;A[row][j]-=1}
      b[row]=p.volts;
    });
    const x=S.BUILTIN.solve(A,b),volt=n=>n==='0'?0:x[at(n)];
    const voltages=Object.fromEntries(nodes.map(n=>[n,+volt(n).toFixed(9)]));
    let k=0;
    const currents=all.map(p=>+(p.ohm!==undefined?(volt(p.from)-volt(p.to))/p.ohm:x[nodes.length+k++]).toFixed(9));
    for(const n of nodes)say(`node ${n}: ${show(voltages[n])} V`);
    all.forEach((p,i)=>say(`${p.from} -> ${p.to} (${p.ohm!==undefined?p.ohm+' ohm':p.volts+' V battery'}): ${show(currents[i])} A`));
    return{kind:'circuit',props:{voltages,currents}};
  },
  // which reactant runs out first, and how much is made
  limiting:(reactants,products,grams)=>{
    const left=list(reactants,'reactants'),right=list(products,'products'),have=nums(grams,'grams');
    if(have.length!=left.length||have.some(x=>x<0))fail('Logic Error','give one amount in grams for each reactant');
    const v=S.balance(left,right),M=[...left,...right].map(S.molar),runs=have.map((x,i)=>x/M[i]/v[i]),extent=Math.min(...runs);
    const made=right.map((f,i)=>+(extent*v[i+left.length]*M[i+left.length]).toFixed(6));
    const rest=left.map((f,i)=>+(have[i]-extent*v[i]*M[i]).toFixed(6));
    const first=left[runs.indexOf(extent)];
    say('limiting:',first);
    right.forEach((f,i)=>say(`makes ${show(made[i])} g ${f}`));
    left.forEach((f,i)=>say(`leftover ${show(rest[i])} g ${f}`));
    return{kind:'limiting',props:{first,made,leftover:rest}};
  },
  // ideal gas process: work done by the gas, heat added, change of internal energy
  gasprocess:o=>{
    take(o,'gasprocess({ type, moles, temperature, v1, v2, temperature2, gamma })',['type','moles','temperature','v1','v2','temperature2','gamma']);
    const n=pos(o.moles,'moles'),T=pos(o.temperature,'temperature'),y=real(o.gamma??1.4,'gamma');
    if(!(y>1))fail('Logic Error','gamma must be above 1');
    const cv=R/(y-1),type=text(o.type,'type');
    let T2=T,W=0;
    if(type=='isochoric')T2=pos(o.temperature2,'temperature2');
    else{
      const a=pos(o.v1,'v1'),b=pos(o.v2,'v2');
      if(type=='isothermal')W=n*R*T*Math.log(b/a);
      else if(type=='isobaric'){T2=T*b/a;W=n*R*(T2-T)}
      else if(type=='adiabatic'){T2=T*(a/b)**(y-1);W=-n*cv*(T2-T)}
      else fail('Function Failure','type is isothermal, isobaric, isochoric or adiabatic');
    }
    const internal=n*cv*(T2-T);
    return out('gasprocess',{temperature2:T2,work:W,heat:internal+W,internal});
  },
  // predator and prey over time (Lotka-Volterra with an optional prey capacity)
  predatorprey:o=>{
    take(o,'predatorprey({ prey, predators, growth, hunting, death, gain, capacity, time })',['prey','predators','growth','hunting','death','gain','capacity','time']);
    const v=(k,d)=>zero(o[k]??d,k);
    const a=v('growth',1),b=v('hunting',0.1),c=v('death',1.5),e=v('gain',0.075),K=v('capacity',0),time=pos(o.time??20,'time');
    let y=[v('prey',10),v('predators',5)];
    const dt=0.01,n=Math.round(time/dt);
    if(n<1||n>20000)fail('Logic Error','time must be from 0.01 to 200');
    cost(n/20);
    const f=([p,q])=>[a*p*(K?1-p/K:1)-b*p*q,e*p*q-c*q],add=(u,k,h)=>u.map((x,i)=>x+k[i]*h),rows=[[0,...y]];
    for(let i=1;i<=n;i++){
      const k1=f(y),k2=f(add(y,k1,dt/2)),k3=f(add(y,k2,dt/2)),k4=f(add(y,k3,dt));
      y=y.map((x,j)=>Math.max(0,x+dt/6*(k1[j]+2*k2[j]+2*k3[j]+k4[j])));
      if(!y.every(Number.isFinite))fail('Logic Error','the populations grow without end');
      rows.push([i*dt,...y]);
    }
    const r=out('predatorprey',{prey:y[0],predators:y[1],mostPrey:Math.max(...rows.map(x=>x[1])),mostPredators:Math.max(...rows.map(x=>x[2]))});
    r.props.history=thin(rows).map(x=>x.map(k=>+k.toFixed(3)));return r;
  },
  // orbit shape from one position (km) and velocity (km/s)
  orbitfrom:o=>{
    take(o,'orbitfrom({ position: [x, y], velocity: [x, y], mu })',['position','velocity','mu']);
    const p=nums(o.position,'position',2),v=nums(o.velocity,'velocity',2),mu=pos(o.mu??398600,'mu');
    if(p.length!=2||v.length!=2)fail('Logic Error','position and velocity need 2 numbers');
    const r=Math.hypot(...p),v2=v[0]**2+v[1]**2;if(!r)fail('Logic Error','position cannot be the center');
    const h=p[0]*v[1]-p[1]*v[0],E=v2/2-mu/r,ecc=Math.sqrt(Math.max(0,1+2*E*h*h/mu**2)),near=h*h/(mu*(1+ecc));
    if(E>=0)return out('orbitfrom',{type:'escape',eccentricity:ecc,near});
    const axis=-mu/(2*E);
    return out('orbitfrom',{type:ecc<0.001?'circle':'ellipse',eccentricity:ecc,axis,near,far:axis*(1+ecc),period:2*Math.PI*Math.sqrt(axis**3/mu)});
  },
  // warming after CO2 changes, with a slow-heating ocean layer
  warming:o=>{
    take(o,'warming({ co2, years, start, sensitivity, depth })',['co2','years','start','sensitivity','depth']);
    const co2=pos(o.co2,'co2'),base=pos(o.start??280,'start'),years=whole(o.years??100,'years',1,1000);
    const feedback=5.35*Math.LN2/pos(o.sensitivity??3,'sensitivity'),heat=4.18e6*pos(o.depth??100,'depth');
    const forcing=5.35*Math.log(co2/base),final=forcing/feedback,tau=heat/feedback/31557600;
    const after=t=>final*(1-Math.exp(-t/tau));
    const r=out('warming',{forcing,now:after(years),final});
    r.props.history=thin(Array.from({length:years+1},(_,t)=>[t,+after(t).toFixed(3)]));return r;
  },
  // several thin lenses in a row: lenssystem([{ at: 0, focal: 0.1 }], objectAt)
  lenssystem:(lenses,object)=>{
    const a=list(lenses,'lenses').map(l=>{take(l,'{ at, focal }',['at','focal']);const focal=real(plain(l.focal,'m'),'focal');if(!focal)fail('Logic Error','focal cannot be zero');return{at:real(plain(l.at,'m'),'at'),focal}}).sort((x,y)=>x.at-y.at);
    let source=real(plain(object,'m'),'object position'),mag=1;
    if(source>=a[0].at)fail('Logic Error','the object must be before the first lens');
    for(const l of a){
      // source = where the light seems to come from; null means parallel rays
      if(source===null){source=l.at+l.focal;mag=NaN;continue}
      const u=l.at-source;
      if(u===0){continue}
      const inv=1/l.focal-1/u;
      if(Math.abs(inv)<1e-12){source=null;continue}
      const v=1/inv;mag*=-v/u;source=l.at+v;
    }
    if(source===null||Number.isNaN(mag))fail('Logic Error','the rays leave parallel or the size cannot be traced for this setup');
    return out('lenssystem',{image:source,magnification:mag,real:source>a.at(-1).at});
  },
  // cheapest path: digits are the cost of entering a cell, "." is 1, "#" is a wall
  route:(grid,from,to,diagonal=false)=>{
    const m=list(grid,'grid').map(r=>text(r,'row'));
    if(m.length>60||m.some(r=>r.length>60))fail('Logic Error','the grid is at most 60 x 60');
    if(m.some(r=>!/^[.#1-9]*$/.test(r)))fail('Logic Error','use only . # and 1 to 9');
    cost(m.length*m[0].length/20+1);
    const open=(x,y)=>m[y]?.[x]!==undefined&&m[y][x]!='#';
    const a=nums(from,'from',2),b=nums(to,'to',2);
    if(![a,b].every(p=>p.every(Number.isInteger)&&open(p[0],p[1])))fail('Logic Error','start and goal must be open cells');
    const steps=[[1,0],[-1,0],[0,1],[0,-1],...diagonal===true?[[1,1],[1,-1],[-1,1],[-1,-1]]:[]];
    const best=new Map([[a+'',0]]),prev=new Map(),done=new Set(),queue=[[0,a[0],a[1]]];
    while(queue.length){
      let k=0;for(let i=1;i<queue.length;i++)if(queue[i][0]<queue[k][0])k=i;
      const[d,x,y]=queue.splice(k,1)[0],id=x+','+y;
      if(done.has(id))continue;done.add(id);
      if(x==b[0]&&y==b[1]){const path=[[x,y]];for(let p=prev.get(id);p;p=prev.get(p+''))path.unshift(p);return{kind:'route',props:{cost:+d.toFixed(6),path}}}
      for(const[dx,dy]of steps){
        const nx=x+dx,ny=y+dy;
        // no cutting past the corner of a wall
        if(!open(nx,ny)||(dx&&dy&&!(open(nx,y)&&open(x,ny))))continue;
        const nd=d+(+m[ny][nx]||1)*(dx&&dy?Math.SQRT2:1),nid=nx+','+ny;
        if(!best.has(nid)||nd<best.get(nid)){best.set(nid,nd);prev.set(nid,[x,y]);queue.push([nd,nx,ny])}
      }
    }
    return{kind:'route',props:{cost:-1,path:[]}};
  }
});
})(globalThis.SWL ||= {});
