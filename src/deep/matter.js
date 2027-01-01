// WorldLogicScript: deeper chemistry and materials (MIT)
(S => {
const { fail, MATERIAL, molar, kit:{def,real,pos,zero,whole,list,nums,text,cost,pick}, deep:{take,plain,thin,seeded,fix,res} } = S;
const ORBITALS='1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p 6s 4f 5d 6p 7s 5f 6d 7p'.split(' '),ROOM={s:2,p:6,d:10,f:14};
// common cases that do not follow the filling order: [orbital to take from, orbital to give to, count]
const ODD={24:['4s','3d',1],29:['4s','3d',1],42:['5s','4d',1],47:['5s','4d',1],79:['6s','5d',1],41:['5s','4d',1],44:['5s','4d',1],45:['5s','4d',1],46:['5s','4d',2],78:['6s','5d',1]};
const m=name=>{const[density,young,strength,toughness,thermal,electric]=pick(MATERIAL,name,'materials');return{density,young,strength,toughness,thermal,electric}};
def({
  electrons:symbol=>{
    const z=S.BUILTIN.atomnumber(symbol),fill=new Map();let left=z;
    for(const o of ORBITALS){if(!left)break;const n=Math.min(ROOM[o[1]],left);fill.set(o,n);left-=n}
    if(ODD[z]){const[a,b,n]=ODD[z];fill.set(a,fill.get(a)-n);fill.set(b,(fill.get(b)??0)+n)}
    const shells=[];for(const[o,n]of fill){const s=+o[0]-1;shells[s]=(shells[s]??0)+n}
    const config=[...fill].filter(([,n])=>n).sort((a,b)=>a[0][0]-b[0][0]||'spdf'.indexOf(a[0][1])-'spdf'.indexOf(b[0][1])).map(([o,n])=>o+n).join(' ');
    return res('electrons',{config,shells:Array.from(shells,x=>x??0),outer:shells.at(-1)});
  },
  // materials that are strong enough and light enough, best strength per weight first
  selectmaterial:(minStrength,maxDensity)=>{
    const s=zero(minStrength,'strength'),d=pos(maxDensity,'density');
    return Object.keys(MATERIAL).filter(n=>m(n).strength>=s&&m(n).density<=d).sort((a,b)=>m(b).strength/m(b).density-m(a).strength/m(a).density);
  },
  // mixture([[mass, density]]) for liquids or solids that do not change volume
  mixture:parts=>{
    let mass=0,volume=0;for(const p of list(parts,'parts')){const[a,d]=nums(p,'[mass, density]',2);if(a<0||!(d>0))fail('Logic Error','mass cannot be negative and density must be above zero');mass+=a;volume+=a/d}
    if(!mass)fail('Logic Error','the mixture is empty');
    return res('mixture',{mass:fix(mass),volume:fix(volume,9),density:fix(mass/volume,4),fractions:parts.map(p=>fix(p[0]/mass))});
  },
  waterviscosity:celsius=>{const t=real(celsius,'temperature');if(t<0||t>100)fail('Logic Error','water is liquid from 0 to 100');return 2.414e-5*10**(247.8/(t+273.15-140))},
  // 3D stretching: stress on each axis (Pa), Young modulus (GPa), Poisson ratio
  hooke3d:(stress,young,poisson)=>{
    const[x,y,z]=nums(stress,'stress',3),E=pos(young,'young')*1e9,v=real(poisson,'poisson');if(v<=-1||v>0.5)fail('Logic Error','poisson is above -1 and at most 0.5');
    const strain=[(x-v*(y+z))/E,(y-v*(x+z))/E,(z-v*(x+y))/E];
    return res('hooke3d',{strain,volumeChange:strain.reduce((a,b)=>a+b,0)});
  },
  resistanceat:(resistance,metal,celsius)=>{
    const a=pick({copper:0.00393,aluminum:0.00429,silver:0.0038,tungsten:0.0045,steel:0.005},metal,'resistanceat()'),r=pos(resistance,'resistance at 20 °C')*(1+a*(real(celsius,'temperature')-20));
    if(r<=0)fail('Logic Error','this model does not reach that cold');
    return fix(r);
  },
  // salt A_a B_b: does it precipitate, and how much dissolves in pure water (mol/L)
  ksp:(constant,a,b,cation=0,anion=0)=>{
    const K=pos(constant,'Ksp'),p=whole(a,'a',1,4),q=whole(b,'b',1,4),Q=zero(cation,'cation')**p*zero(anion,'anion')**q;
    return res('ksp',{solubility:(K/(p**p*q**q))**(1/(p+q)),product:Q,precipitates:Q>K});
  },
  // joules to take water from one temperature to another, through ice and steam
  heatwater:(mass,from,to)=>{
    const kg=pos(plain(mass,'kg'),'mass');let a=real(from,'from'),b=real(to,'to');if(a<-273.15||b<-273.15)fail('Logic Error','below absolute zero');
    const sign=b<a?-1:1;if(sign<0)[a,b]=[b,a];
    const span=(lo,hi)=>Math.max(0,Math.min(b,hi)-Math.max(a,lo));
    const parts={ice:kg*2100*span(-273.15,0),melting:a<0&&b>0?kg*334000:0,water:kg*4186*span(0,100),boiling:a<100&&b>100?kg*2256000:0,steam:kg*2010*span(100,1e9)};
    return res('heatwater',{total:sign*Object.values(parts).reduce((x,y)=>x+y,0),...parts});
  },
  // solve start + change = K for reactants <-> products: coefficients and starting mol/L
  icetable:(reactants,products,K)=>{
    const side=(v,name)=>list(v,name).map(p=>{const[c,x]=nums(p,'[coefficient, concentration]',2);if(!Number.isInteger(c)||c<1||c>6||x<0)fail('Logic Error','coefficients are 1 to 6 and concentrations not negative');return{c,x}});
    const r=side(reactants,'reactants'),p=side(products,'products'),k=pos(K,'K');
    let lo=-Math.min(...p.map(s=>s.x/s.c)),hi=Math.min(...r.map(s=>s.x/s.c));
    if(!(hi>lo))fail('Logic Error','nothing can react with these amounts');
    for(let i=0;i<100;i++){cost(.1);const e=(lo+hi)/2,top=p.reduce((t,s)=>t*(s.x+s.c*e)**s.c,1),bot=r.reduce((t,s)=>t*(s.x-s.c*e)**s.c,1);if(top>k*bot)hi=e;else lo=e}
    const e=(lo+hi)/2;return res('icetable',{extent:fix(e),reactants:r.map(s=>fix(s.x-s.c*e)),products:p.map(s=>fix(s.x+s.c*e))});
  },
  // pull a metal bar to a strain: elastic, then hardening, with permanent stretch
  stretchtest:(material,strain,hardening=0.01)=>{
    const v=m(material),e=zero(strain,'strain'),E=v.young*1e3,yieldAt=v.strength/E,h=zero(hardening,'hardening');
    const stress=e<=yieldAt?E*e:v.strength+E*h*(e-yieldAt);
    return res('stretchtest',{stress:fix(stress,3),yieldStrain:fix(yieldAt,8),permanent:fix(e-stress/E,8),state:e<=yieldAt?'elastic':'plastic'});
  },
  // Paris law: load cycles until a crack (m) grows to breaking size; stress range in MPa
  fatigue:(range,crack,toughness,C=6.9e-12,power=3)=>{
    const S0=pos(range,'stress range'),K=pos(toughness,'toughness'),c=pos(C,'C'),p=pos(power,'power'),Y=1.12;let a=pos(plain(crack,'m'),'crack');
    const end=(K/(Y*S0))**2/Math.PI;if(a>=end)return res('fatigue',{cycles:0,finalCrack:a});
    const n=2000,ratio=(end/a)**(1/n);let cycles=0;cost(n/100);
    for(let i=0;i<n;i++){const next=a*ratio,mid=(a+next)/2;cycles+=(next-a)/(c*(Y*S0*Math.sqrt(Math.PI*mid))**p);a=next}
    return res('fatigue',{cycles:Math.round(cycles),finalCrack:fix(end)});
  },
  // burn a fuel: heat released and carbon dioxide made
  burnfuel:(fuel,grams)=>{
    const[formula,carbons,kj]=pick({hydrogen:['H2',0,141.8],methane:['CH4',1,55.5],propane:['C3H8',3,50.3],ethanol:['C2H5OH',2,29.7],octane:['C8H18',8,47.9],carbon:['C',1,32.8]},fuel,'burnfuel()'),g=zero(plain(grams,'kg'),'grams');
    return res('burnfuel',{kilojoules:fix(kj*g,3),co2Grams:fix(carbons*g/molar(formula)*molar('CO2'),3)});
  },
  // two metals touching in salt water: the lower voltage one corrodes
  galvanic:(first,second)=>{
    const E={magnesium:-2.37,aluminum:-1.66,zinc:-0.76,iron:-0.44,nickel:-0.25,tin:-0.14,lead:-0.13,copper:0.34,silver:0.8,gold:1.5};
    const a=pick(E,first,'galvanic()'),b=pick(E,second,'galvanic()');
    return res('galvanic',{voltage:fix(Math.abs(a-b),2),corrodes:a===b?'neither':a<b?first:second});
  },
  requiredheight:(material,load,span,width,safety=2)=>{
    const v=m(material),P=pos(load,'load'),L=pos(plain(span,'m'),'span'),b=pos(plain(width,'m'),'width'),sf=pos(safety,'safety');
    const h=Math.sqrt(1.5*P*L/(b*v.strength*1e6/sf));return res('requiredheight',{height:fix(h),mass:fix(v.density*b*h*L,3)});
  }
});
def({atomnumber:symbol=>{const s=text(symbol,'symbol'),e=S.ELEMENTS[s]??fail('Function Failure','use an element symbol such as "Fe"');return e.number}});
})(globalThis.SWL ||= {});
