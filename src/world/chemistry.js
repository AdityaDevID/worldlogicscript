// WorldLogicScript: atoms, molecules, reactions and materials (MIT)
(S => {
const { fail, kit:{formula,def,real,pos,whole,list,text,pick,cost,out} } = S;
// atomic number order: symbol and standard atomic weight
const ATOMS='H1.008 He4.0026 Li6.94 Be9.0122 B10.81 C12.011 N14.007 O15.999 F18.998 Ne20.180 Na22.990 Mg24.305 Al26.982 Si28.085 P30.974 S32.06 Cl35.45 Ar39.95 K39.098 Ca40.078 Sc44.956 Ti47.867 V50.942 Cr51.996 Mn54.938 Fe55.845 Co58.933 Ni58.693 Cu63.546 Zn65.38 Ga69.723 Ge72.630 As74.922 Se78.971 Br79.904 Kr83.798 Rb85.468 Sr87.62 Y88.906 Zr91.224 Nb92.906 Mo95.95 Tc97 Ru101.07 Rh102.91 Pd106.42 Ag107.87 Cd112.41 In114.82 Sn118.71 Sb121.76 Te127.60 I126.90 Xe131.29 Cs132.91 Ba137.33 La138.91 Ce140.12 Pr140.91 Nd144.24 Pm145 Sm150.36 Eu151.96 Gd157.25 Tb158.93 Dy162.50 Ho164.93 Er167.26 Tm168.93 Yb173.05 Lu174.97 Hf178.49 Ta180.95 W183.84 Re186.21 Os190.23 Ir192.22 Pt195.08 Au196.97 Hg200.59 Tl204.38 Pb207.2 Bi208.98 Po209 At210 Rn222 Fr223 Ra226 Ac227 Th232.04 Pa231.04 U238.03 Np237 Pu244 Am243 Cm247 Bk247 Cf251 Es252 Fm257 Md258 No259 Lr266 Rf267 Db268 Sg269 Bh270 Hs269 Mt278 Ds281 Rg282 Cn285 Nh286 Fl289 Mc290 Lv293 Ts294 Og294'.split(' ');
const EL=Object.create(null);
ATOMS.forEach((s,i)=>{const[,sym,w]=/^([A-Za-z]+)([\d.]+)$/.exec(s);EL[sym]={number:i+1,weight:+w}});
// "Ca(OH)2" -> { Ca: 1, O: 2, H: 2 }
function parts(f){
  text(f,'formula');
  if(f.length>60)fail('Logic Error','the formula is too long');
  const bad=()=>fail('Logic Error',`"${f}" is not a chemical formula`);
  const tokens=f.match(/[A-Z][a-z]?|\d+|\(|\)|./g)||bad(),stack=[Object.create(null)];
  for(let i=0;i<tokens.length;i++){
    const t=tokens[i],n=()=>/^\d+$/.test(tokens[i+1])?+tokens[++i]:1;
    if(t=='(')stack.push(Object.create(null));
    else if(t==')'){if(stack.length<2)bad();const g=stack.pop(),k=n();for(const e in g)stack.at(-1)[e]=(stack.at(-1)[e]||0)+g[e]*k}
    else{if(!(t in EL))bad();stack.at(-1)[t]=(stack.at(-1)[t]||0)+n()}
  }
  if(stack.length!=1||!Object.keys(stack[0]).length)bad();
  return stack[0];
}
const molar=f=>Object.entries(parts(f)).reduce((s,[e,n])=>s+EL[e].weight*n,0);
const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
// smallest whole coefficients: solve the element matrix with exact fractions
function balance(left,right){
  const all=[...list(left,'reactants'),...list(right,'products')];
  if(all.length>8)fail('Logic Error','at most 8 substances');
  const comp=all.map(parts),elements=[...new Set(comp.flatMap(Object.keys))];
  const M=elements.map(e=>comp.map((c,i)=>BigInt((c[e]||0)*(i<left.length?1:-1))));
  const g=(a,b)=>b?g(b,a%b):a<0n?-a:a,cut=r=>{const d=r.reduce(g,0n);return d>1n?r.map(x=>x/d):r};
  const pivots=[];
  for(let col=0,row=0;col<all.length&&row<M.length;col++){
    const p=M.findIndex((r,i)=>i>=row&&r[col]);
    if(p<0)continue;
    [M[row],M[p]]=[M[p],M[row]];
    for(let i=0;i<M.length;i++)if(i!=row&&M[i][col])M[i]=cut(M[i].map((x,j)=>x*M[row][col]-M[row][j]*M[i][col]));
    pivots.push(col);row++;
  }
  const free=[...all.keys()].filter(i=>!pivots.includes(i));
  if(free.length!=1)fail('Logic Error','this reaction cannot be balanced in only one way');
  const f=free[0],abs=x=>x<0n?-x:x;
  const scale=pivots.reduce((s,col,i)=>{const d=abs(M[i][col]);return s/g(s,d)*d},1n);
  let v=all.map(()=>0n);v[f]=scale;
  pivots.forEach((col,i)=>v[col]=-M[i][f]*scale/M[i][col]);
  v=cut(v).map(Number);
  if(v.every(x=>x<0))v=v.map(x=>-x);
  if(v.some(x=>!(x>0)))fail('Logic Error','these substances cannot react this way');
  return v;
}
// density kg/m3, Young modulus GPa, yield MPa, toughness MPa√m, thermal W/(m·K), electric S/m
const MATERIAL={steel:[7850,200,250,50,50,6e6],aluminum:[2700,69,95,24,237,3.5e7],copper:[8960,117,70,40,401,5.96e7],concrete:[2400,30,30,1,1.7,0.01],wood:[600,11,40,8,0.15,1e-10],glass:[2500,70,50,0.75,1,1e-12],rubber:[1100,0.05,15,2,0.16,1e-14],water:[1000,0,0,0,0.6,0.005]};
const LIQUID={water:0.001,oil:0.1,honey:10,glycerin:1.4,air:1.8e-5,mercury:0.00155};
// grams per 100 g of water near 20 °C
const SOLUBLE={salt:36,sugar:200,baking_soda:9.6,chalk:0.0013,potassium_nitrate:32};
const mat=n=>{const[density,young,strength,toughness,thermal,electric]=pick(MATERIAL,n,'materials');return{density,young,strength,toughness,thermal,electric}};
def({
  atom:sym=>{const e=EL[text(sym,'symbol')]??fail('Function Failure','atom() needs an element symbol such as "Fe"');
    let left=e.number;const shells=[];for(const cap of e.number<=20?[2,8,8,2]:[]){if(left<=0)break;shells.push(Math.min(cap,left));left-=cap}
    return out('atom',{number:e.number,weight:e.weight,shells},`${sym}: atomic number ${e.number}, weight ${e.weight}${shells.length?', shells '+shells.join('-'):''}`)},
  molecule:f=>{const mass=molar(f);return out('molecule',{mass,atoms:Object.values(parts(f)).reduce((a,b)=>a+b,0)},`${f}: molar mass ${+mass.toFixed(3)} g/mol`)},
  moles:(grams,f)=>{const n=pos(grams,'grams')/molar(f);return out('moles',{moles:n,particles:n*6.02214076e23})},
  balance:(left,right)=>{
    const v=balance(left,right),side=(a,o)=>a.map((f,i)=>(v[i+o]>1?v[i+o]+' ':'')+f).join(' + ');
    const equation=side(left,0)+' -> '+side(right,left.length);
    return out('equation',{equation,coefficients:v},equation);
  },
  combustion:(carbon,hydrogen)=>{
    const c=whole(carbon,'carbon',1,30),h=whole(hydrogen,'hydrogen',2,62);
    if(h%2||h>2*c+2)fail('Logic Error','that hydrocarbon does not exist');
    const fuel='C'+(c>1?c:'')+'H'+h,v=balance([fuel,'O2'],['CO2','H2O']);
    const eq=`${v[0]>1?v[0]+' ':''}${fuel} + ${v[1]>1?v[1]+" ":""}O2 -> ${v[2]>1?v[2]+" ":""}CO2 + ${v[3]>1?v[3]+" ":""}H2O`;
    return out('combustion',{equation:eq,oxygen:v[1]/v[0],co2:molar('CO2')*c/molar(fuel)},eq);
  },
  substance:name=>out('substance',mat(name)),
  buildingmaterial:(name,volume)=>{const m=mat(name),v=pos(volume,'volume in m³');return out('buildingmaterial',{mass:m.density*v,strength:m.strength,young:m.young})},
  solubility:(solute,water,grams)=>{
    const s=pick(SOLUBLE,solute,'solubility()'),limit=s*pos(water,'grams of water')/100,g=pos(grams,'grams of solute');
    return out('solubility',{limit,dissolved:Math.min(g,limit),leftover:Math.max(0,g-limit)});
  },
  viscosity:name=>out('viscosity',{pascalSeconds:pick(LIQUID,name,'viscosity()')}),
  corrosion:(metal,years,wet)=>{
    const rate=pick({steel:0.05,aluminum:0.002,copper:0.0015,zinc:0.015},metal,'corrosion()'),t=pos(years,'years');
    return out('corrosion',{millimeters:rate*t*(wet?3:1),rate:rate*(wet?3:1)});
  },
  // first or second order kinetics
  kinetics:(start,rate,time,order=1)=>{
    const a=pos(start,'concentration'),k=pos(rate,'rate'),t=real(time,'time');
    if(t<0)fail('Logic Error','time cannot be negative');
    const n=whole(order,'order',0,2),left=n==0?Math.max(0,a-k*t):n==1?a*Math.exp(-k*t):a/(1+k*a*t);
    return out('kinetics',{left,product:a-left});
  },
  // A <-> B with equilibrium constant K
  equilibrium:(a,b,K)=>{
    const x=real(a,'A'),y=real(b,'B'),k=pos(K,'K');
    if(x<0||y<0||!(x+y>0))fail('Logic Error','concentrations cannot be negative or both zero');
    const A=(x+y)/(1+k),B=x+y-A,q=x?y/x:Infinity;
    return out('equilibrium',{A,B,direction:Math.abs(q-k)<1e-9?'balanced':q<k?'forward':'backward'});
  }
});
formula('ph',{hydrogen:'+'},a=>({ph:-Math.log10(a.hydrogen),poh:14+Math.log10(a.hydrogen)}));
formula('arrhenius',{factor:'+',activation:'0',temperature:'+'},a=>({rate:a.factor*Math.exp(-a.activation/(8.314*a.temperature))}));
formula('phase',{mass:'+kg',latent:'+'},a=>({joules:a.mass*a.latent}));
formula('elasticity',{force:'*',area:'+',length:'+m',young:'+'},a=>{const stress=a.force/a.area,strain=stress/(a.young*1e9);return{stress,strain,stretch:strain*a.length}});
formula('deform',{stress:'0',young:'+',yield:'+',ultimate:'+'},a=>({strain:a.stress/(a.young*1000),state:a.stress<=a.yield?'elastic':a.stress<a.ultimate?'plastic':'broken'}));
formula('fracture',{stress:'0',crack:'+m',toughness:'+',shape:'+=1.12'},a=>{const k=a.shape*a.stress*Math.sqrt(Math.PI*a.crack);return{intensity:k,breaks:k>=a.toughness,critical:(a.toughness/(a.shape*(a.stress||1)))**2/Math.PI}});
formula('resistance',{length:'+m',area:'+',conductivity:'+'},a=>({ohm:a.length/(a.conductivity*a.area)}));
formula('massdensity',{mass:'+kg',volume:'+'},a=>({density:a.mass/a.volume}));
S.ELEMENTS=EL;S.MATERIAL=MATERIAL;S.molar=molar;S.balance=balance;
})(globalThis.SWL ||= {});
