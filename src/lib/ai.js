// WorldLogicScript: small teaching AI: networks, learning, search, prediction (MIT)
(S => {
const { fail, kit:{def,real,pos,whole,list,nums,dict,func,cost,out} } = S;
const sig=x=>1/(1+Math.exp(-x));
const samples=(data,inputs)=>list(data,'data').map(r=>{const[x,y]=list(r,'[[inputs], [outputs]]',2);const a=nums(x,'inputs'),b=nums(y,'outputs');if(inputs&&a.length!=inputs)fail('Logic Error','wrong number of inputs');return[a,b]});
// every layer is a list of neurons, every neuron is its weights followed by its bias
function forward(net,x){
  const all=[x];
  for(const layer of net.layers){const v=all.at(-1);all.push(layer.map(w=>sig(v.reduce((s,a,i)=>s+a*w[i],w[v.length]))))}
  return all;
}
const inputsOf=net=>net.layers[0][0].length-1;
const isNet=n=>n?.kind=='network'?n:fail('Function Failure','expected a network from network()');
def({
  // network(inputs, hidden, outputs, seed): hidden is a number, or a list like [6, 4] for more layers
  network:(inputs,hidden,outputs,seed=1)=>{
    const sizes=[whole(inputs,'inputs',1,16),...(Array.isArray(hidden)?list(hidden,'hidden'):[hidden]).map(h=>whole(h,'hidden',1,16)),whole(outputs,'outputs',1,16)];
    if(sizes.length>6)fail('Logic Error','at most 4 hidden layers');
    let s=whole(seed,'seed',0,1e9)+1;const rnd=()=>(s=s*48271%2147483647)/2147483647*2-1;
    return{kind:'network',layers:sizes.slice(1).map((n,l)=>[...Array(n)].map(()=>[...Array(sizes[l]+1)].map(rnd))),props:{error:1}};
  },
  train:(net,data,epochs=1000,rate=0.5)=>{
    isNet(net);const d=samples(data,inputsOf(net)),n=whole(epochs,'epochs',1,20000),r=pos(rate,'rate'),outputs=net.layers.at(-1).length;
    if(d.some(([,y])=>y.length!=outputs||y.some(v=>v<0||v>1)))fail('Logic Error','outputs must match the network and be from 0 to 1');
    const size=net.layers.reduce((s,l)=>s+l.length*l[0].length,0);
    if((S.work+=n*d.length*size)>2e7)fail('Logic Error','too much training, use fewer epochs');
    let error=0;
    for(let e=0;e<n;e++){
      error=0;
      for(const[x,y]of d){
        const all=forward(net,x),o=all.at(-1);
        // backpropagation: find every layer's blame before changing any weight
        const delta=Array(net.layers.length);
        delta[delta.length-1]=o.map((v,k)=>(y[k]-v)*v*(1-v));
        for(let l=delta.length-2;l>=0;l--)delta[l]=all[l+1].map((v,j)=>v*(1-v)*delta[l+1].reduce((s,g,k)=>s+g*net.layers[l+1][k][j],0));
        net.layers.forEach((layer,l)=>layer.forEach((w,k)=>{all[l].forEach((v,i)=>w[i]+=r*delta[l][k]*v);w[all[l].length]+=r*delta[l][k]}));
        error+=o.reduce((s,v,k)=>s+(y[k]-v)**2,0);
      }
    }
    return net.props.error=error/d.length;
  },
  think:(net,input)=>{isNet(net);const x=nums(input,'input');if(x.length!=inputsOf(net))fail('Logic Error','wrong number of inputs');return forward(net,x).at(-1)},
  // learn(choices, reward, rounds): try, score, remember the best (epsilon-greedy)
  learn:(choices,reward,rounds)=>{
    const c=list(choices,'choices');func(reward,'learn');const n=whole(rounds,'rounds',1,5000);cost(n);
    const value=c.map(()=>0),count=c.map(()=>0);
    for(let i=0;i<n;i++){
      let k=i<c.length?i:value.indexOf(Math.max(...value));
      if(i>=c.length&&S.random()<0.1)k=Math.floor(S.random()*c.length);
      const r=real(reward(c[k]),'reward');value[k]+=(r-value[k])/++count[k];
    }
    const k=value.indexOf(Math.max(...value.map((v,i)=>count[i]?v:-Infinity)));
    return out('learning',{best:c[k],reward:value[k]});
  },
  // golden-section search for the lowest value between two ends
  optimize:(f,a,b)=>{
    func(f,'optimize');let x=real(a,'from'),y=real(b,'to');const g=(Math.sqrt(5)-1)/2;
    if(x>y)fail('Logic Error','from must be below to');
    for(let i=0;i<60;i++){cost(2);const p=y-g*(y-x),q=x+g*(y-x);if(real(f(p),'result')<real(f(q),'result'))y=q;else x=p}
    const at=(x+y)/2;
    return out('optimum',{x:+at.toPrecision(7),value:real(f(at),'result')});
  },
  // straight line fitted to the data, then read at x
  predict:(xs,ys,at)=>{
    const x=nums(xs,'x',2),y=nums(ys,'y',2);if(x.length!=y.length)fail('Logic Error','lists need the same size');
    const m=v=>v.reduce((s,k)=>s+k,0)/v.length,mx=m(x),my=m(y),d=x.reduce((s,v)=>s+(v-mx)**2,0);
    if(!d)fail('Logic Error','x never changes');
    const slope=x.reduce((s,v,i)=>s+(v-mx)*(y[i]-my),0)/d;
    return out('prediction',{value:my+slope*(real(at,'x')-mx),slope,start:my-slope*mx});
  },
  // shortest path on a grid, rows of text where # is a wall; points are [column, row]
  pathfind:(grid,from,to)=>{
    const g=list(grid,'grid').map(r=>S.kit.text(r,'row'));
    if(g.length>100||g.some(r=>r.length>100))fail('Logic Error','the grid is at most 100 x 100');
    const open=([x,y])=>y>=0&&y<g.length&&x>=0&&x<g[y].length&&g[y][x]!='#';
    const a=nums(from,'from',2),b=nums(to,'to',2);
    if(![a,b].every(p=>p.every(Number.isInteger)&&open(p)))fail('Logic Error','start and goal must be open cells');
    cost(g.length*g[0].length/100+1);
    const prev=new Map([[a+'',null]]),q=[a];
    for(let i=0;i<q.length;i++){
      const[x,y]=q[i];
      if(x==b[0]&&y==b[1]){const path=[];for(let p=q[i];p;p=prev.get(p+''))path.unshift([p[0],p[1]]);return path}
      for(const n of[[x+1,y],[x-1,y],[x,y+1],[x,y-1]])if(open(n)&&!prev.has(n+'')){prev.set(n+'',q[i]);q.push(n)}
    }
    return[];
  }
});
})(globalThis.SWL ||= {});
