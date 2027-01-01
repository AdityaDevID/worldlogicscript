// WorldLogicScript: deeper life and earth models (MIT)
(S => {
const { fail, kit:{def,real,pos,zero,whole,list,nums,text,cost,pick}, deep:{take,plain,thin,seeded,fix,res} } = S;
def({
  mutate:(dna,rate,seed)=>{
    const d=text(dna,'DNA').toUpperCase(),r=real(rate,'rate');if(!/^[ACGT]{1,3000}$/.test(d)||r<0||r>1)fail('Logic Error','DNA uses A C G T and rate is 0 to 1');
    const rnd=seeded(seed);let changes=0;cost(d.length/100);
    const out=[...d].map(c=>{if(rnd()>=r)return c;changes++;const others='ACGT'.replace(c,'');return others[Math.floor(rnd()*3)]}).join('');
    return res('mutate',{dna:out,changes});
  },
  // von Bertalanffy growth curve
  growth:(start,largest,rate,time)=>{
    const a=pos(start,'start'),L=pos(largest,'largest'),k=pos(rate,'rate'),t=zero(time,'time');if(a>L)fail('Logic Error','start cannot be above largest');
    const at=x=>L-(L-a)*Math.exp(-k*x);return res('growth',{size:fix(at(t)),history:Array.from({length:11},(_,i)=>[fix(t*i/10,3),fix(at(t*i/10),3)])});
  },
  // energy carriers from glucose with or without enough oxygen
  glucoseyield:(glucose,oxygen)=>{
    const g=zero(glucose,'glucose'),o=zero(oxygen,'oxygen'),air=Math.min(g,o/6),rest=g-air;
    return res('glucoseyield',{atp:fix(30*air+2*rest),aerobic:fix(air),anaerobic:fix(rest),co2:fix(6*air),lactate:fix(2*rest)});
  },
  // one gene with two forms in a large population: fitness of each genotype, plus mutation
  diploidselection:(p,fitness,generations,mutation=0)=>{
    let q=real(p,'p');const[AA,Aa,aa]=nums(fitness,'fitness',3),n=whole(generations,'generations',1,10000),u=real(mutation,'mutation');
    if(q<0||q>1||u<0||u>1||Math.min(AA,Aa,aa)<0)fail('Logic Error','p and mutation are 0 to 1 and fitness is not negative');
    cost(n/100);const path=[q];
    for(let i=0;i<n;i++){const mean=q*q*AA+2*q*(1-q)*Aa+(1-q)**2*aa;if(!mean)fail('Logic Error','no one survives');q=(q*q*AA+q*(1-q)*Aa)/mean*(1-u);path.push(q)}
    return res('diploidselection',{p:fix(q),history:thin(path).map(v=>fix(v,4))});
  },
  // pollutant in a lake or room: d c/dt = (emission - flow c)/volume - decay c
  pollution:(emission,flow,volume,decay,time)=>{
    const E=zero(emission,'emission'),Q=zero(flow,'flow'),V=pos(volume,'volume'),k=zero(decay,'decay'),t=zero(time,'time'),a=Q/V+k,steady=a?E/V/a:-1;
    return res('pollution',{now:a?steady*(1-Math.exp(-a*t)):E*t/V,steady});
  },
  // soil water bucket month by month
  waterbalance:(rain,evaporation,capacity,start=0)=>{
    const r=nums(rain,'rain'),e=nums(evaporation,'evaporation'),c=pos(capacity,'capacity');if(r.length!=e.length||[...r,...e].some(v=>v<0))fail('Logic Error','give the same number of months, not negative');
    let s=Math.min(c,zero(start,'start'));const soil=[],runoff=[],shortage=[];
    r.forEach((x,i)=>{s+=x-e[i];runoff.push(fix(Math.max(0,s-c),3));shortage.push(fix(Math.max(0,-s),3));s=Math.min(c,Math.max(0,s));soil.push(fix(s,3))});
    return res('waterbalance',{soil,runoff,shortage});
  },
  // rock layers from the top: [[name, thickness in m, mm deposited per year]]
  strata:(layers,depth)=>{
    const d=zero(plain(depth,'m'),'depth');let top=0,years=0;
    for(const l of list(layers,'layers')){const[name,t,r]=list(l,'[name, thickness, rate]',3),h=pos(plain(t,'m'),'thickness'),rate=pos(r,'rate');
      if(d<=top+h)return res('strata',{layer:text(name,'name'),years:Math.round(years+(d-top)*1000/rate)});
      top+=h;years+=h*1000/rate}
    fail('Logic Error','that depth is below the last layer');
  },
  // two plates: velocities and the direction of the boundary line
  boundary:(first,second,line)=>{
    const a=nums(first,'velocity',2),b=nums(second,'velocity',2),l=nums(line,'line',2),size=Math.hypot(l[0],l[1]);if(!size)fail('Logic Error','the line needs a direction');
    const t=[l[0]/size,l[1]/size],n=[t[1],-t[0]],d=[b[0]-a[0],b[1]-a[1]],open=d[0]*n[0]+d[1]*n[1],slide=d[0]*t[0]+d[1]*t[1];
    // the first plate is on the left of the line, the second on the right
    const type=Math.hypot(open,slide)<1e-9?'locked':Math.abs(slide)>Math.abs(open)?'transform':open>0?'divergent':'convergent';
    return res('boundary',{type,opening:fix(open),sliding:fix(slide)});
  },
  // logistic cell culture with division and death rates per hour
  cellculture:(cells,hours,division,death,capacity)=>{
    const c=pos(cells,'cells'),t=zero(hours,'hours'),b=zero(division,'division'),d=zero(death,'death'),K=pos(capacity,'capacity'),r=b-d;
    const at=x=>{if(Math.abs(r)<1e-12)return c/(1+b*c*x/K);const end=K*r/(b||1);return b?end/(1+(end/c-1)*Math.exp(-r*x)):c*Math.exp(r*x)};
    return res('cellculture',{cells:fix(at(t),3),limit:r>0&&b?fix(K*r/b,3):0,history:Array.from({length:11},(_,i)=>[fix(t*i/10,3),fix(at(t*i/10),3)])});
  },
  inhibition:(substrate,vmax,km,inhibitor,ki,type)=>{
    const s=zero(substrate,'substrate'),V=pos(vmax,'vmax'),K=pos(km,'km'),f=1+zero(inhibitor,'inhibitor')/pos(ki,'ki');
    const rate={competitive:V*s/(K*f+s),noncompetitive:V/f*s/(K+s),uncompetitive:V*s/(K+s*f)};
    const r=pick(rate,type,'inhibition()'),free=V*s/(K+s);return res('inhibition',{rate:fix(r),slowedPercent:free?fix((1-r/free)*100,3):0});
  },
  // standard atmosphere up to 47 km
  standardatmosphere:altitude=>{
    const z=zero(plain(altitude,'m'),'altitude');if(z>47000)fail('Logic Error','this model ends at 47000 m');
    let T=288.15,p=101325;const M=9.80665*0.0289644/8.31447;
    for(const[base,top,lapse]of[[0,11000,-0.0065],[11000,20000,0],[20000,32000,0.001],[32000,47000,0.0028]]){
      if(z<=base)break;const h=Math.min(z,top)-base,next=T+lapse*h;p*=lapse?(next/T)**(-M/lapse):Math.exp(-M*h/T);T=next;
    }
    return res('standardatmosphere',{celsius:fix(T-273.15,3),pascal:fix(p,2),density:fix(p/(287.05*T),6),sound:fix(Math.sqrt(1.4*287.05*T),3)});
  },
  // a wave coming to shore (linear wave theory with shoaling and breaking)
  shorewave:(height,period,depth)=>{
    const H=pos(plain(height,'m'),'height'),T=pos(period,'period'),d=pos(plain(depth,'m'),'depth'),w=2*Math.PI/T;
    let lo=0,hi=w*w/9.81+w/Math.sqrt(9.81*d)+1;
    for(let i=0;i<100;i++){const k=(lo+hi)/2;if(9.81*k*Math.tanh(k*d)>w*w)hi=k;else lo=k}
    const k=(lo+hi)/2,c=w/k,cg=c/2*(1+2*k*d/Math.sinh(2*k*d)),deep=9.81*T/(2*Math.PI)/2,at=H*Math.sqrt(deep/cg);
    return res('shorewave',{wavelength:fix(2*Math.PI/k,3),speed:fix(c,3),height:fix(Math.min(at,0.78*d),3),breaking:at>=0.78*d});
  }
});
})(globalThis.SWL ||= {});
