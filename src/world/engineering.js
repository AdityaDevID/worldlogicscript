// WorldLogicScript: construction, circuits, sensors, robots and hardware (simulated) (MIT)
(S => {
const { fail, kit:{formula,def,real,pos,zero,whole,list,dict,func,text,cost,pick,out} } = S;
// rectangular beam supported at both ends, load in the middle (N, m, GPa)
formula('beam',{load:'0',span:'+m',width:'+m',height:'+m',young:'+=200',strength:'+=250'},a=>{
  const I=a.width*a.height**3/12,stress=a.load*a.span/4*(a.height/2)/I/1e6;
  return{stress,sag:a.load*a.span**3/(48*a.young*1e9*I),safety:stress?a.strength/stress:999,fails:stress>a.strength};
});
formula('rccircuit',{voltage:'*',resistance:'+',capacitance:'+',time:'0'},a=>{const tau=a.resistance*a.capacitance;return{tau,voltage:a.voltage*(1-Math.exp(-a.time/tau))}});
formula('divider',{voltage:'*',top:'+',bottom:'+'},a=>({voltage:a.voltage*a.bottom/(a.top+a.bottom)}));
const pins=()=>S.pins??=new Map();
def({
  // blueprint({ rooms: [{ name, width, depth }] })
  blueprint:o=>{
    dict(o,'blueprint({ rooms: [{ name: "a", width: 3m, depth: 4m }] })');
    let area=0;const size=v=>pos(v?.u=='m'?v.n:v,'room size');
    for(const r of list(o.rooms,'rooms'))area+=size(dict(r,'a room object').width)*size(r.depth);
    return out('blueprint',{rooms:o.rooms.length,area});
  },
  // each blow removes health according to force and material strength (MPa)
  damage:(item,force)=>{
    if(item?.kind!='structure')fail('Function Failure','use damage(structure("wall", "wood"), force)');
    const p=item.props;
    p.health=Math.max(0,p.health-zero(force,'force')/p.strength);p.destroyed=p.health===0;
    return p.health;
  },
  structure:(name,material)=>({kind:'structure',name:text(name,'name'),props:{strength:pick(S.MATERIAL,material,'materials')[2]||1,health:100,destroyed:false}}),
  sensor:(name,value,noise=0)=>{
    const v=real(value,'value'),n=zero(noise,'noise');
    return out('sensor',{name:text(name,'name'),reading:v+(Math.random()*2-1)*n},null);
  },
  robot:(x=0,y=0)=>({kind:'robot',props:{x:real(x,'x'),y:real(y,'y'),heading:0,travelled:0}}),
  turn:(r,deg)=>{if(r?.kind!='robot')fail('Function Failure','use turn(robot, degrees)');return r.props.heading=((r.props.heading+real(deg,'degrees'))%360+360)%360},
  drive:(r,d)=>{
    if(r?.kind!='robot')fail('Function Failure','use drive(robot, distance)');
    const p=r.props,v=real(d?.u=='m'?d.n:d,'distance'),a=p.heading*Math.PI/180;
    p.x=+(p.x+v*Math.cos(a)).toFixed(9);p.y=+(p.y+v*Math.sin(a)).toFixed(9);p.travelled+=Math.abs(v);
  },
  // automate(read, decide, act, times): sense -> decide -> act loop
  automate:(read,decide,act,times)=>{
    func(read,'automate');func(decide,'automate');func(act,'automate');
    const n=whole(times,'times',1,1000);cost(n*3);
    for(let i=0;i<n;i++)act(decide(read()));
  },
  pid:(o={})=>{
    dict(o,'pid({ target, start, p, i, d, steps })');
    const target=real(o.target,'target'),P=zero(o.p??0.5,'p'),I=zero(o.i??0,'i'),D=zero(o.d??0,'d'),n=whole(o.steps??50,'steps',1,1000);
    let x=real(o.start??0,'start'),sum=0,last=target-x;cost(n);
    for(let k=0;k<n;k++){const e=target-x;sum+=e;x+=P*e+I*sum+D*(e-last);last=e}
    return out('pid',{value:x,error:target-x});
  },
  // virtual hardware pins: no real device is touched
  pinwrite:(pin,value)=>{pins().set(whole(pin,'pin',0,63),real(value,'value'))},
  pinread:pin=>pins().get(whole(pin,'pin',0,63))??0
});
})(globalThis.SWL ||= {});
