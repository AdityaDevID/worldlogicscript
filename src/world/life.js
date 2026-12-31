// WorldLogicScript: genetics, cells, food chains and ecosystems (MIT)
(S => {
const { fail, two, plain, BUILTIN } = S;
const count=(v,name,max)=>{const n=plain(v,name);if(!Number.isInteger(n)||n<0||n>max)fail('Logic Error',`${name} must be a whole number from 0 to ${max}`);return n};
const gene=g=>typeof g=='string'&&/^[A-Za-z]{2}$/.test(g)&&g[0].toLowerCase()==g[1].toLowerCase()?g:fail('Function Failure','a gene is two forms of one letter, like "Aa"');
Object.assign(BUILTIN, {
  cross:(a,b)=>{
    gene(a);gene(b);
    if(a[0].toLowerCase()!=b[0].toLowerCase())fail('Logic Error','both parents need the same letter');
    const kids=[...a].flatMap(x=>[...b].map(y=>[x,y].sort().join('')));
    const dominant=kids.filter(k=>k!=k.toLowerCase()).length*25,recessive=100-dominant;
    BUILTIN.say(`${a} x ${b}: ${kids.join(' ')} (dominant ${dominant}%, recessive ${recessive}%)`);
    return{kind:'genes',props:{kids,dominant,recessive}};
  },
  divide:(cells,times)=>{
    const n=count(cells,'cells',1e6)*2**count(times,'times',30);
    BUILTIN.say(`Cells after ${times} divisions: ${n}`);
    return n;
  },
  foodchain:(energy,levels)=>{
    let e=plain(energy,'energy');
    if(!(e>0))fail('Logic Error','energy must be more than zero');
    const n=count(levels,'levels',10),list=[];
    for(let i=0;i<n;i++){list.push(two(e));e/=10}
    BUILTIN.say(`Energy at each level: ${list.join(' > ')} (about 10% moves up)`);
    return list;
  },
  ecosystem:(o={})=>{
    let x=plain(o.prey,'prey'),y=plain(o.predators,'predators');
    const years=count(o.years,'years',1000);
    if(x<0||y<0||x>1e6||y>1e6)fail('Logic Error','prey and predators must be from 0 to 1000000');
    // long runs count toward the program limit, so a loop cannot freeze the page
    if((S.steps+=years*10)>100000)fail('Logic Error','too many years to simulate');
    // predator-prey model, Runge-Kutta with 100 steps a year
    const f=(x,y)=>[0.1*x-0.02*x*y,0.01*x*y-0.1*y],h=0.01;
    for(let i=0;i<years*100;i++){
      const a=f(x,y),b=f(x+h/2*a[0],y+h/2*a[1]),c=f(x+h/2*b[0],y+h/2*b[1]),d=f(x+h*c[0],y+h*c[1]);
      x=Math.max(0,x+h/6*(a[0]+2*b[0]+2*c[0]+d[0]));
      y=Math.max(0,y+h/6*(a[1]+2*b[1]+2*c[1]+d[1]));
      if(!Number.isFinite(x+y))fail('Logic Error','these numbers are too large for this model');
    }
    const props={prey:Math.round(x),predators:Math.round(y)};
    BUILTIN.say(`After ${years} years: prey ${props.prey}, predators ${props.predators}`);
    return{kind:'ecosystem',props};
  }
});
})(globalThis.SWL ||= {});
