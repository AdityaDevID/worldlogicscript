// WorldLogicScript: cells, organisms, metabolism, evolution and food webs (MIT)
(S => {
const { fail, kit:{formula,def,real,pos,zero,whole,dict,cost,out,text} } = S;
formula('enzyme',{substrate:'0',vmax:'+',km:'+'},a=>({rate:a.vmax*a.substrate/(a.km+a.substrate)}));
formula('metabolism',{mass:'+kg'},a=>({watts:3.4*a.mass**.75,kilojoulesPerDay:3.4*a.mass**.75*86.4}));
formula('photosynthesis',{co2:'0',water:'0',light:'0=1'},a=>{const m=Math.min(a.co2/6,a.water/6,a.light);return{glucose:m,oxygen:6*m}});
formula('respiration',{glucose:'0',oxygen:'0'},a=>{const m=Math.min(a.glucose,a.oxygen/6);return{co2:6*m,water:6*m,atp:30*m}});
formula('cell',{radius:'+'},a=>({surface:4*Math.PI*a.radius**2,volume:4/3*Math.PI*a.radius**3,ratio:3/a.radius}));
const CODON='KNKNTTTTRSRSIIMIQHQHPPPPRRRRLLLLEDEDAAAAGGGGVVVV*Y*YSSSS*CWCLFLF';
def({
  organism:(name,o={})=>{
    dict(o,'organism(name, { energy, age })');
    return{kind:'organism',name:text(name,'name'),props:{energy:zero(o.energy??100,'energy'),age:zero(o.age??0,'age'),alive:true}};
  },
  live:(it,food,time)=>{
    if(it?.kind!='organism')fail('Function Failure','use live(organism, food, time)');
    const p=it.props,t=zero(time,'time');
    if(!p.alive)fail('Logic Error',`"${it.name}" is no longer alive`);
    p.energy=Math.max(0,p.energy+zero(food,'food')-t);p.age+=t;p.alive=p.energy>0;
    return p.alive;
  },
  protein:dna=>{
    const d=text(dna,'DNA').toUpperCase();
    if(!/^[ACGT]{3,3000}$/.test(d))fail('Logic Error','DNA uses only A, C, G and T (3 or more)');
    let p='';for(let i=0;i+2<d.length;i+=3){const a=CODON[[...d.slice(i,i+3)].reduce((n,c)=>n*4+'ACGT'.indexOf(c),0)];if(a=='*')break;p+=a}
    const pair={A:'T',T:'A',C:'G',G:'C'};
    return out('protein',{chain:p,rna:d.replaceAll('T','U'),complement:[...d].map(c=>pair[c]).join('')},`${d} -> ${p||'(stop)'}`);
  },
  // selection with random drift in a fixed-size population
  evolve:(o={})=>{
    dict(o,'evolve({ size, frequency, fitness, generations })');
    const N=whole(o.size??100,'size',2,10000),g=whole(o.generations??10,'generations',1,1000),s=pos(o.fitness??1,'fitness');
    let p=real(o.frequency??0.5,'frequency');
    if(p<0||p>1)fail('Logic Error','frequency must be from 0 to 1');
    cost(N*g/100);
    for(let i=0;i<g;i++){const q=p*s/(p*s+1-p);let k=0;for(let j=0;j<N;j++)if(Math.random()<q)k++;p=k/N}
    return out('evolution',{frequency:p,fixed:p===1,lost:p===0});
  },
  hardyweinberg:p=>{const x=real(p,'frequency');if(x<0||x>1)fail('Logic Error','frequency must be from 0 to 1');return out('hardyweinberg',{AA:x*x,Aa:2*x*(1-x),aa:(1-x)**2})},
  // foodweb({ grass: [], rabbit: ["grass"] }) -> trophic level of each
  foodweb:web=>{
    dict(web,'foodweb({ animal: ["food"] })');
    const level=Object.create(null),seen=new Set();
    const find=(n,d)=>{
      if(!Object.hasOwn(web,n)||!Array.isArray(web[n]))fail('Logic Error',`"${n}" needs its own list of food`);
      if(n in level)return level[n];
      if(seen.has(n)||d>50)fail('Logic Error','the food web goes in a circle');
      cost(1);seen.add(n);
      return level[n]=web[n].length?1+Math.max(...web[n].map(x=>find(x,d+1))):1;
    };
    const props={};for(const n of Object.keys(web))props[n]=find(n,0);
    return out('foodweb',props);
  }
});
})(globalThis.SWL ||= {});
