// WorldLogicScript: genetics, reaction networks, decay, heat, beams, pipes, sound, terrain, weather (MIT)
(S => {
const { fail, kit:{def,real,pos,zero,whole,list,nums,dict,text,cost,out,show} } = S;
const say=(...x)=>S.BUILTIN.say(...x);
const take=(o,use,keys)=>{dict(o,use);for(const k of Object.keys(o))if(!keys.includes(k))fail('Function Failure',`${use} does not use "${k}"`);return o};
const plain=(v,u)=>v?.u===u?v.n:v;
const thin=a=>{const step=Math.max(1,Math.ceil((a.length-1)/20)),r=a.filter((_,i)=>i%step==0);if((a.length-1)%step)r.push(a.at(-1));return r};
const seeded=seed=>{let s=whole(seed,'seed',0,1e9)%2147483646+1;for(let i=0;i<3;i++)s=s*48271%2147483647;return()=>(s=s*48271%2147483647)/2147483647};
const grid=v=>{const a=list(v,'map').map(r=>nums(r,'map row'));if(a.length>64||a[0].length>64||a.some(r=>r.length!=a[0].length))fail('Logic Error','a map needs equal rows, at most 64 x 64');return a};
def({
  // genes("AaBb", "AaBb"): every child genotype and the share of each visible type
  genes:(first,second)=>{
    const split=p=>{const s=text(p,'genotype');if(!/^([A-Za-z]{2}){1,4}$/.test(s))fail('Logic Error','use 1 to 4 genes, such as "AaBb"');return s.match(/../g).map(g=>{if(g[0].toLowerCase()!=g[1].toLowerCase())fail('Logic Error',`"${g}" mixes two genes`);return[...g]})};
    const a=split(first),b=split(second);
    if(a.length!=b.length||a.some((g,i)=>g[0].toLowerCase()!=b[i][0].toLowerCase()))fail('Logic Error','both parents need the same genes in the same order');
    let kids=[['','',1]];
    a.forEach((g,i)=>{kids=kids.flatMap(([code,look,p])=>g.flatMap(x=>b[i].map(y=>{const pair=[x,y].sort().join(''),main=pair[0],low=main.toLowerCase(),strong=pair!==low+low;return[code+pair,look+(strong?low.toUpperCase()+'_':low+low),p/4]})))});
    const sum=k=>{const m=new Map();for(const c of kids)m.set(c[k],(m.get(c[k])??0)+c[2]);return Object.fromEntries(m)};
    const genotypes=sum(0),looks=sum(1);
    for(const[k,v]of Object.entries(looks))say(`${k}: ${show(v*100)}%`);
    return{kind:'genes',props:{genotypes,looks}};
  },
  // reactionnetwork({ A: 1 }, [{ from: ["A"], to: ["B"], rate: 1 }], time): mass action
  reactionnetwork:(start,reactions,time)=>{
    dict(start,'reactionnetwork({ A: 1 }, [{ from, to, rate }], time)');
    const names=new Set(Object.keys(start));
    const rs=list(reactions,'reactions').map(r=>{take(r,'{ from, to, rate }',['from','to','rate']);const from=list(r.from,'from').map(x=>text(x,'from')),to=list(r.to,'to',0).map(x=>text(x,'to'));[...from,...to].forEach(n=>names.add(n));return{from,to,rate:zero(r.rate,'rate')}});
    const ns=[...names];if(ns.length>20||rs.length>20)fail('Logic Error','at most 20 substances and 20 reactions');
    const ix=new Map(ns.map((n,i)=>[n,i])),t=pos(time,'time');
    let y=ns.map(n=>Object.hasOwn(start,n)?zero(start[n],n):0);
    const f=c=>{const d=c.map(()=>0);for(const r of rs){const v=r.from.reduce((p,n)=>p*Math.max(0,c[ix.get(n)]),r.rate);for(const n of r.from)d[ix.get(n)]-=v;for(const n of r.to)d[ix.get(n)]+=v}return d};
    // enough steps for the fastest rate
    const speed=rs.reduce((s,r)=>s+r.rate*Math.max(1,y.reduce((a,b)=>a+b,0))**(r.from.length-1),0),steps=Math.max(200,Math.ceil(t*speed*10));
    if(!(steps<=20000))fail('Logic Error','use a shorter time or slower rates');
    cost(steps*rs.length/100);
    const h=t/steps,add=(u,k,s)=>u.map((x,i)=>x+k[i]*s);
    for(let i=0;i<steps;i++){const a=f(y),b=f(add(y,a,h/2)),c=f(add(y,b,h/2)),d=f(add(y,c,h));y=y.map((v,j)=>Math.max(0,v+h/6*(a[j]+2*b[j]+2*c[j]+d[j])))}
    if(!y.every(Number.isFinite))fail('Logic Error','the reaction grows without end');
    const props=Object.fromEntries(ns.map((n,i)=>[n,+y[i].toFixed(6)]));
    ns.forEach(n=>say(`${n}: ${show(props[n])}`));
    return{kind:'reactionnetwork',props};
  },
  // weak acid: Ka = x² / (c - x)
  weakacid:(concentration,ka)=>{const c=pos(concentration,'concentration'),k=pos(ka,'Ka'),x=2*k*c/(k+Math.sqrt(k*k+4*k*c)),w=1e-14,h=Math.sqrt(x*x+w);return out('weakacid',{ph:-Math.log10(h),hydrogen:h,ionized:x/c*100})},
  // decay chain A -> B -> C ...: amounts after a time (last one may be stable)
  decaychain:(amount,halves,time)=>{
    const n0=zero(amount,'amount'),hl=nums(halves,'half lives'),t=zero(time,'time');
    if(hl.length>8||hl.some(h=>!(h>0)))fail('Logic Error','give 1 to 8 half lives above zero');
    const k=hl.map(h=>Math.LN2/h),fast=Math.max(...k),steps=Math.max(100,Math.ceil(t*fast*20));
    if(!(steps<=100000))fail('Logic Error','that time is too long for the shortest half life');
    cost(steps/100);
    let y=[n0,...k.map(()=>0)];const h=t/steps,f=v=>v.map((_,i)=>(i?k[i-1]*v[i-1]:0)-(i<k.length?k[i]*v[i]:0)),add=(u,d,s)=>u.map((x,i)=>x+d[i]*s);
    for(let i=0;i<steps;i++){const a=f(y),b=f(add(y,a,h/2)),c=f(add(y,b,h/2)),d=f(add(y,c,h));y=y.map((v,j)=>v+h/6*(a[j]+2*b[j]+2*c[j]+d[j]))}
    const amounts=y.map(v=>+Math.max(0,v).toFixed(6));say('amounts:',amounts);
    return{kind:'decaychain',props:{amounts}};
  },
  // heat through a layered wall: heatwall([{ thickness, k }], inside, outside, area)
  heatwall:(layers,inside,outside,area=1)=>{
    const ls=list(layers,'layers').map(l=>{take(l,'{ thickness, k }',['thickness','k']);return pos(plain(l.thickness,'m'),'thickness')/pos(l.k,'k')});
    const hot=real(inside,'inside'),cold=real(outside,'outside'),A=pos(area,'area'),R=ls.reduce((a,b)=>a+b,0),flux=(hot-cold)/R;
    let at=hot;const between=ls.slice(0,-1).map(r=>+(at-=flux*r).toFixed(4));
    const r=out('heatwall',{watts:flux*A,resistance:R});r.props.between=between;return r;
  },
  // Newton cooling
  cooling:(start,around,rate,time)=>{const a=real(start,'start'),b=real(around,'around'),k=pos(rate,'rate'),t=zero(time,'time');return out('cooling',{temperature:b+(a-b)*Math.exp(-k*t),halfGap:Math.LN2/k})},
  // beamload({ type: "simple" or "cantilever", span, point, at, uniform, width, height })
  beamload:o=>{
    take(o,'beamload({ type, span, point, at, uniform, width, height, young, strength })',['type','span','point','at','uniform','width','height','young','strength']);
    const L=pos(plain(o.span,'m'),'span'),P=zero(o.point??0,'point'),w=zero(o.uniform??0,'uniform'),type=text(o.type??'simple','type');
    const b=pos(plain(o.width,'m'),'width'),d=pos(plain(o.height,'m'),'height'),I=b*d**3/12,EI=pos(o.young??200,'young')*1e9*I;
    if(type!='simple'&&type!='cantilever')fail('Function Failure','type is "simple" or "cantilever"');
    const a=real(plain(o.at??(type=='simple'?L/2:L),'m'),'at');if(a<0||a>L)fail('Logic Error','the load must be on the beam');
    let moment=0,sag=0,left,right;
    if(type=='cantilever'){
      const M=x=>P*Math.max(0,a-x)+w*(L-x)**2/2;moment=M(0);left=P+w*L;right=0;
      sag=P*a*a*(3*L-a)/(6*EI)+w*L**4/(8*EI);
    }else{
      right=P*a/L+w*L/2;left=P+w*L-right;
      for(let i=0;i<=200;i++){
        const x=L*i/200,m=left*x-w*x*x/2-P*Math.max(0,x-a),c=L-a;
        const point=x<=a?P*c*x*(L*L-c*c-x*x)/(6*L*EI):P*a*(L-x)*(L*L-a*a-(L-x)**2)/(6*L*EI);
        moment=Math.max(moment,m);sag=Math.max(sag,point+w*x*(L**3-2*L*x*x+x**3)/(24*EI));
      }
      moment=Math.max(moment,left*a-w*a*a/2);
    }
    const stress=moment*(d/2)/I/1e6,strength=pos(o.strength??250,'strength');
    return out('beamload',{leftSupport:left,rightSupport:right,moment,stress,sag,fails:stress>strength});
  },
  // water in a full round pipe: pressure lost to friction
  pipeflow:o=>{
    take(o,'pipeflow({ flow, diameter, length, roughness, density, viscosity })',['flow','diameter','length','roughness','density','viscosity']);
    const Q=pos(o.flow,'flow'),D=pos(plain(o.diameter,'m'),'diameter'),L=pos(plain(o.length,'m'),'length'),rho=pos(o.density??1000,'density'),mu=pos(o.viscosity??0.001,'viscosity'),e=zero(o.roughness??0.000045,'roughness');
    const speed=Q/(Math.PI*D*D/4),Re=rho*speed*D/mu,lam=64/Re,turb=()=>0.25/Math.log10(e/(3.7*D)+5.74/Re**0.9)**2;
    const factor=Re<2300?lam:turb(),drop=factor*L/D*rho*speed**2/2;
    return out('pipeflow',{speed,reynolds:Re,type:Re<2300?'laminar':Re<4000?'changing':'turbulent',pascal:drop,pumpWatts:drop*Q});
  },
  // first harmonics of a string or a pipe ("string", "open", "closed")
  harmonics:(kind,length,speed=343,count=5)=>{
    const t=text(kind,'kind'),L=pos(plain(length,'m'),'length'),v=pos(speed,'speed'),n=whole(count,'count',1,20);
    if(!['string','open','closed'].includes(t))fail('Function Failure','kind is "string", "open" or "closed"');
    return Array.from({length:n},(_,i)=>+(t=='closed'?(2*i+1)*v/(4*L):(i+1)*v/(2*L)).toFixed(3));
  },
  // Sabine: reverberation time of a room, surfaces = [[area, absorption]]
  reverb:(volume,surfaces)=>{
    const V=pos(volume,'volume'),A=list(surfaces,'surfaces').reduce((s,p)=>{const[a,c]=nums(p,'[area, absorption]',2);if(a<0||c<0||c>1)fail('Logic Error','area cannot be negative and absorption is 0 to 1');return s+a*c},0);
    if(!A)fail('Logic Error','a room that absorbs nothing echoes forever');
    return out('reverb',{seconds:0.161*V/A,absorption:A});
  },
  // a seeded height map, and rain erosion that moves soil downhill
  heightmap:(width,depth,seed,height=10)=>{
    const w=whole(width,'width',2,64),d=whole(depth,'depth',2,64),h=pos(height,'height'),s=whole(seed,'seed',0,1e9);
    const rnd=(x,y)=>{const v=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return v-Math.floor(v)};
    const smooth=(x,y,size)=>{const i=Math.floor(x/size),j=Math.floor(y/size),ease=t=>t*t*(3-2*t),u=ease(x/size-i),v=ease(y/size-j),mix=(a,b,t)=>a+(b-a)*t;return mix(mix(rnd(i,j),rnd(i+1,j),u),mix(rnd(i,j+1),rnd(i+1,j+1),u),v)};
    cost(w*d/50);
    return Array.from({length:d},(_,y)=>Array.from({length:w},(_,x)=>+((smooth(x,y,8)*.7+smooth(x,y,3)*.3)*h).toFixed(3)));
  },
  erode:(map,times,strength=0.25)=>{
    const m=grid(map),n=whole(times,'times',1,500),k=pos(strength,'strength');
    if(k>0.5)fail('Logic Error','strength must be at most 0.5');
    cost(n*m.length*m[0].length/200);
    for(let i=0;i<n;i++)for(let y=0;y<m.length;y++)for(let x=0;x<m[0].length;x++){
      let low=null;
      for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const v=m[y+dy]?.[x+dx];if(v!==undefined&&v<m[y][x]&&(!low||v<low[2]))low=[x+dx,y+dy,v]}
      if(low){const moved=(m[y][x]-low[2])*k;m[y][x]-=moved;m[low[1]][low[0]]+=moved}
    }
    return m.map(r=>r.map(v=>+v.toFixed(3)));
  },
  showmap:map=>{const m=grid(map),all=m.flat(),lo=Math.min(...all),hi=Math.max(...all),shade=' .:-=+*#%@';for(const r of m)say(r.map(v=>shade[Math.round((v-lo)/(hi-lo||1)*9)]).join(''))},
  // day-by-day weather as a chain: tomorrow depends on today
  forecast:(days,seed,today='sunny')=>{
    const chain={sunny:[['sunny',.7],['cloudy',.25],['rain',.05]],cloudy:[['sunny',.3],['cloudy',.4],['rain',.3]],rain:[['sunny',.15],['cloudy',.4],['rain',.45]]};
    const n=whole(days,'days',1,365),rnd=seeded(seed);let now=text(today,'today');
    if(!Object.hasOwn(chain,now))fail('Function Failure','today is "sunny", "cloudy" or "rain"');
    cost(n/10);
    return Array.from({length:n},()=>{let r=rnd();return now=chain[now].find(([,p])=>(r-=p)<0)?.[0]??'rain'});
  }
});
})(globalThis.SWL ||= {});
