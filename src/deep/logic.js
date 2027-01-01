// WorldLogicScript: deeper logic, decisions and learning (MIT)
(S => {
const { fail, truthy, fmt, isDict, kit:{def,real,pos,zero,whole,list,nums,dict,text,func,cost}, deep:{take,thin,seeded,fix,res} } = S;
def({
  // structural causal model: { wet: [["rain"], fn] } with given causes; "do" forces a value
  causalmodel:(model,given,forced={})=>{
    dict(model,'causalmodel(model, given, do)');dict(given,'given values');dict(forced,'forced values');
    const value=new Map(Object.entries(given)),busy=new Set();for(const[k,v]of Object.entries(forced))value.set(k,v);
    const get=(n,d)=>{
      if(value.has(n))return value.get(n);
      if(!Object.hasOwn(model,n))fail('Name Error',`"${n}" has no value and no cause`);
      if(busy.has(n)||d>50)fail('Logic Error','causes go in a circle');busy.add(n);cost(1);
      const[parents,f]=list(model[n],'[["causes"], function]',2),v=func(f,'causalmodel')(...list(parents,'causes',0).map(p=>get(p,d+1)));
      busy.delete(n);value.set(n,v);return v;
    };
    for(const n of Object.keys(model))get(n,0);
    return Object.fromEntries(value);
  },
  convexhull:points=>{
    const p=list(points,'points').map(v=>nums(v,'point',2)).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(p.length<3)return p;
    const turn=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
    const half=q=>{const h=[];for(const x of q){while(h.length>1&&turn(h.at(-2),h.at(-1),x)<=0)h.pop();h.push(x)}h.pop();return h};
    return[...half(p),...half([...p].reverse())];
  },
  // constraint solver: { x: [1,2,3], y: [1,2,3] } and tests that receive the partial answer
  satisfy:(domains,tests)=>{
    dict(domains,'satisfy({ x: [1, 2] }, [tests])');const names=Object.keys(domains),rules=list(tests,'tests').map(t=>{const[need,f]=list(t,'[["names"], function]',2);return[list(need,'names').map(x=>text(x,'name')),func(f,'satisfy')]});
    for(const[need]of rules)for(const n of need)if(!names.includes(n))fail('Name Error',`"${n}" has no choices`);
    const pickd=new Map();
    const go=i=>{
      if(i==names.length)return true;
      for(const v of list(domains[names[i]],'choices')){
        cost(1);pickd.set(names[i],v);
        if(rules.every(([need,f])=>!need.includes(names[i])||!need.every(n=>pickd.has(n))||truthy(f(...need.map(n=>pickd.get(n)))))&&go(i+1))return true;
        pickd.delete(names[i]);
      }
      return false;
    };
    const found=go(0);return res('satisfy',{found,values:Object.fromEntries(pickd)});
  },
  // rules with priority that change a facts object until nothing more applies
  runrules:(facts,rules)=>{
    dict(facts,'runrules(facts, rules)');
    const all=list(rules,'rules').map(r=>{take(r,'{ when, then, priority }',['when','then','priority']);return{when:func(r.when,'runrules'),then:func(r.then,'runrules'),p:real(r.priority??0,'priority')}}).sort((a,b)=>b.p-a.p);
    const used=new Set();let fired=0;
    for(let again=true;again;){again=false;for(const[i,r]of all.entries()){cost(1);if(!used.has(i)&&truthy(r.when(facts))){r.then(facts);used.add(i);fired++;again=true;break}}}
    return res('runrules',{facts,fired});
  },
  // options { name: [[probability, value]] }: expected value and spread
  expectedvalue:options=>{
    dict(options,'expectedvalue({ name: [[probability, value]] })');
    const table=Object.entries(options).map(([n,outcomes])=>{
      const o=list(outcomes,'outcomes').map(x=>nums(x,'[probability, value]',2)),total=o.reduce((s,[p])=>s+p,0);
      if(o.some(([p])=>p<0)||Math.abs(total-1)>1e-6)fail('Logic Error',`chances for "${n}" must add up to 1`);
      const mean=o.reduce((s,[p,v])=>s+p*v,0);return[n,fix(mean),fix(Math.sqrt(o.reduce((s,[p,v])=>s+p*(v-mean)**2,0)))];
    });
    if(!table.length)fail('Logic Error','there is nothing to choose');
    return res('expectedvalue',{best:table.reduce((a,b)=>b[1]>a[1]?b:a)[0],values:Object.fromEntries(table.map(t=>[t[0],t[1]])),spread:Object.fromEntries(table.map(t=>[t[0],t[2]]))});
  },
  // utility AI: every action scores the state, the highest runs
  utilityai:(actions,state)=>{
    dict(actions,'utilityai({ name: scoreFunction }, state)');let best,score=-Infinity;const scores={};
    for(const[n,f]of Object.entries(actions)){cost(1);const s=real(func(f,'utilityai')(state),'score');Object.defineProperty(scores,n,{value:s,enumerable:true});if(s>score){score=s;best=n}}
    if(best===undefined)fail('Logic Error','there is nothing to choose');
    return res('utilityai',{action:best,score,scores});
  },
  savenet:n=>{if(n?.kind!='network')fail('Function Failure','expected a network');return JSON.stringify(n.layers.length==2?{w1:n.layers[0],w2:n.layers[1]}:{layers:n.layers})},
  loadnet:saved=>{
    let d;try{d=JSON.parse(text(saved,'saved network'))}catch{fail('Syntax Error','this is not a saved network')}
    const ok=m=>Array.isArray(m)&&m.length>0&&m.length<=16&&m.every(r=>Array.isArray(r)&&r.length>1&&r.length<=17&&r.length===m[0].length&&r.every(Number.isFinite));
    const layers=d?.layers??[d?.w1,d?.w2];
    if(!Array.isArray(layers)||layers.length<2||layers.length>5||!layers.every(ok)||!layers.every((l,i)=>!i||l[0].length===layers[i-1].length+1))fail('Syntax Error','this is not a saved network');
    return{kind:'network',layers,props:{error:1}};
  },
  // Q-learning on a grid: # wall, G goal, X trap
  qlearn:(grid,start,episodes,seed)=>{
    const g=list(grid,'grid').map(r=>text(r,'row'));if(g.length>15||g.some(r=>r.length>15))fail('Logic Error','the grid is at most 15 x 15');
    const s0=nums(start,'start',2),n=whole(episodes,'episodes',1,5000),rnd=seeded(seed),moves=[[1,0],[-1,0],[0,1],[0,-1]],Q=new Map();
    const q=k=>Q.get(k)??Q.set(k,[0,0,0,0]).get(k),cell=(x,y)=>g[y]?.[x];
    if(![undefined,'#'].every(v=>cell(...s0)!==v))fail('Logic Error','start must be an open cell');
    if((S.work+=n*200)>2e7)fail('Logic Error','too much training, use fewer episodes');
    const step=([x,y],a)=>{const nx=x+moves[a][0],ny=y+moves[a][1],c=cell(nx,ny);if(c===undefined||c=='#')return[[x,y],-1,false];return[[nx,ny],c=='G'?10:c=='X'?-10:-1,c=='G'||c=='X']};
    const argmax=v=>v.indexOf(Math.max(...v));
    for(let e=0;e<n;e++){let at=s0;for(let i=0;i<200;i++){const row=q(at+''),a=rnd()<0.2?Math.floor(rnd()*4):argmax(row),[next,r,end]=step(at,a);row[a]+=0.5*(r+(end?0:0.95*Math.max(...q(next+'')))-row[a]);at=next;if(end)break}}
    const path=[s0];let at=s0,reached=false;
    for(let i=0;i<g.length*15&&!reached;i++){const[next,,end]=step(at,argmax(q(at+'')));path.push(next);at=next;if(end){reached=cell(...at)=='G';break}}
    return res('qlearn',{reached,path});
  },
  // lowest point of a function of a list of numbers (Nelder-Mead)
  minimize:(f,start,rounds=200)=>{
    func(f,'minimize');const x0=nums(start,'start'),d=x0.length,n=whole(rounds,'rounds',1,1000);if(d>6)fail('Logic Error','at most 6 numbers');
    const at=p=>{cost(1);return[real(f([...p]),'result'),p]},mix=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v));
    let s=[at(x0),...x0.map((_,i)=>at(x0.map((v,k)=>k==i?v+(v?v*0.1:0.5):v)))];
    for(let r=0;r<n;r++){
      s.sort((a,b)=>a[0]-b[0]);if(s[d][0]-s[0][0]<1e-12&&Math.max(...s[d][1].map((v,i)=>Math.abs(v-s[0][1][i])))<1e-7)break;
      const mid=x0.map((_,i)=>s.slice(0,d).reduce((t,p)=>t+p[1][i],0)/d),worst=s[d][1],R=at(mix(mid,worst,-1));
      if(R[0]<s[0][0]){const E=at(mix(mid,worst,-2));s[d]=E[0]<R[0]?E:R}
      else if(R[0]<s[d-1][0])s[d]=R;
      else{const C=at(mix(mid,worst,0.5));if(C[0]<s[d][0])s[d]=C;else s=s.map((p,i)=>i?at(mix(s[0][1],p[1],0.5)):p)}
    }
    s.sort((a,b)=>a[0]-b[0]);return res('minimize',{point:s[0][1].map(v=>fix(v)),value:s[0][0]});
  },
  // curve of any degree fitted by least squares
  polyfit:(xs,ys,degree,at)=>{
    const x=nums(xs,'x',2),y=nums(ys,'y',2),d=whole(degree,'degree',1,5);if(x.length!=y.length||x.length<=d)fail('Logic Error','give more points than the degree, with equal lists');
    const A=Array.from({length:d+1},(_,i)=>Array.from({length:d+1},(_,j)=>x.reduce((s,v)=>s+v**(i+j),0))),b=A.map((_,i)=>x.reduce((s,v,k)=>s+y[k]*v**i,0)),c=S.BUILTIN.solve(A,b);
    const f=v=>c.reduce((s,k,i)=>s+k*v**i,0),mean=y.reduce((a,b)=>a+b,0)/y.length,total=y.reduce((s,v)=>s+(v-mean)**2,0),miss=y.reduce((s,v,i)=>s+(v-f(x[i]))**2,0);
    return res('polyfit',{value:fix(f(real(at,'at'))),coefficients:c.map(v=>fix(v)),r2:total?fix(1-miss/total):1});
  }
});
})(globalThis.SWL ||= {});
