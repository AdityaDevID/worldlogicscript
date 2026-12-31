// WorldLogicScript: materials, fluids and reactions (MIT)
(S => {
const { fail, positive, two, plain, body, BUILTIN } = S;
// melting and boiling points in °C, heat capacity of one state in J/(kg·°C)
const SUB={water:{melt:0,boil:100,c:4186,lo:0,hi:100},iron:{melt:1538,boil:2862,c:449,lo:-50,hi:1538},aluminum:{melt:660,boil:2470,c:897,lo:-50,hi:660},oxygen:{melt:-218.8,boil:-183}};
const REACT={steel:{water:'rusts when air is also present',acid:'corrodes',fire:'loses strength when very hot'},concrete:{acid:'slowly dissolves',fire:'can crack and break off'},wood:{water:'swells and can rot',fire:'burns'}};
Object.assign(BUILTIN, {
  state:(name,temp)=>{
    if(!Object.hasOwn(SUB,name))fail('Function Failure','state() knows: '+Object.keys(SUB).join(', '));
    const t=plain(temp,'temperature'),s=SUB[name];
    if(t<-273.15)fail('Logic Error','nothing is colder than -273.15 °C');
    const phase=t<s.melt?'solid':t==s.melt?'melting':t<s.boil?'liquid':t==s.boil?'boiling':'gas';
    BUILTIN.say(`${name} at ${two(t)} °C: ${phase}`);
    return phase;
  },
  heat:(b,o={})=>{
    const m=body(b,'heat(building, { substance, from, to })');
    if(!Object.hasOwn(SUB,o.substance)||!SUB[o.substance].c)fail('Function Failure','heat() knows: water, iron, aluminum');
    const s=SUB[o.substance],from=plain(o.from,'from'),to=plain(o.to,'to');
    if([from,to].some(t=>t<s.lo||t>s.hi))fail('Logic Error',`for ${o.substance}, temperatures must be from ${s.lo} to ${s.hi} °C (melting and boiling are not supported yet)`);
    const energy=two(m*s.c*(to-from));
    BUILTIN.say(`${b.name} (${o.substance}) from ${two(from)} to ${two(to)} °C: ${energy<0?'releases':'needs'} ${Math.abs(energy)} J`);
    return{kind:'heat',name:b.name,props:{energy}};
  },
  pressure:(depth,o={})=>{
    const h=positive(depth,'m','depth'),rho=plain(o.density??1000,'density');
    if(!(rho>0))fail('Logic Error','density must be more than zero');
    const pascal=two(rho*9.81*h),kpa=two(pascal/1000);
    BUILTIN.say(`Pressure at ${two(h)} m deep: ${kpa} kPa (from the liquid only)`);
    return{kind:'fluid',props:{pascal,kpa}};
  },
  density:(b,o={})=>{
    const m=body(b,'density(building, { width, depth, height })');
    const volume=positive(o.width,'m','width')*positive(o.depth,'m','depth')*positive(o.height,'m','height');
    const density=two(m/volume),floats=m/volume<1000;
    BUILTIN.say(`${b.name}: volume ${+volume.toFixed(3)} m³, density ${density} kg/m³, ${floats?'floats on water':'does not float on water'}`);
    return{kind:'matter',name:b.name,props:{density,volume,floats}};
  },
  buoyancy:(b,o={})=>{
    const m=body(b,'buoyancy(building, { width, depth, height, liquid })');
    const volume=positive(o.width,'m','width')*positive(o.depth,'m','depth')*positive(o.height,'m','height'),rho=plain(o.liquid??1000,'liquid');
    if(!(rho>0))fail('Logic Error','liquid density must be more than zero');
    const floats=m<rho*volume,force=two(9.81*Math.min(m,rho*volume)),under=two(Math.min(1,m/(rho*volume))*100);
    BUILTIN.say(`${b.name} in liquid: ${floats?`floats, ${under}% under the surface`:'sinks'}, buoyant force ${force} N`);
    return{kind:'fluid',name:b.name,props:{floats,force,under}};
  },
  flow:(speed,o={})=>{
    const v=plain(speed,'speed'),a=positive(o.from,'m','from'),b=positive(o.to,'m','to');
    if(v<0)fail('Logic Error','speed cannot be negative');
    const out_=two(v*(a/b)**2);
    BUILTIN.say(`Pipe ${two(a)} m to ${two(b)} m wide: speed ${two(v)} m/s becomes ${out_} m/s`);
    return{kind:'fluid',props:{speed:out_}};
  },
  react:(material,agent)=>{
    if(!Object.hasOwn(REACT,material))fail('Function Failure','react() needs steel, concrete or wood');
    if(!['water','fire','acid'].includes(agent))fail('Function Failure','react() needs "water", "fire" or "acid"');
    const reacts=Object.hasOwn(REACT[material],agent),effect=reacts?REACT[material][agent]:'no major change in this model';
    BUILTIN.say(`${material} + ${agent}: ${effect}`);
    return{kind:'reaction',name:material+' + '+agent,props:{reacts,effect}};
  }
});
})(globalThis.SWL ||= {});
