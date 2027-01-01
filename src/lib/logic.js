// WorldLogicScript: boolean, causal, rules, constraints, dependencies and decisions (MIT)
(S => {
const { fail, truthy, fmt, isDict, kit:{def,list,dict,func,whole,text,cost,out} } = S;
const names=(v,name)=>list(v,name,0).map(x=>text(x,name));
// graph { item: [needs] } in an order where needs come first
function order(graph){
  dict(graph,'{ item: ["what it needs"] }');
  const done=[],seen=new Set();
  const visit=(n,path,d)=>{
    if(path.has(n))fail('Logic Error',`"${n}" depends on itself`);
    if(seen.has(n))return;
    if(d>100)fail('Logic Error','the chain is too deep');
    cost(1);path.add(n);
    if(Object.hasOwn(graph,n))for(const x of names(graph[n],'needs'))visit(x,path,d+1);
    path.delete(n);seen.add(n);done.push(n);
  };
  Object.keys(graph).forEach(n=>visit(n,new Set(),0));
  return done;
}
def({
  and:(...v)=>v.every(truthy),or:(...v)=>v.some(truthy),xor:(a,b)=>truthy(a)!=truthy(b),
  nand:(a,b)=>!(truthy(a)&&truthy(b)),nor:(a,b)=>!(truthy(a)||truthy(b)),implies:(a,b)=>!truthy(a)||truthy(b),
  truthtable:(fn,count)=>{
    func(fn,'truthtable');const n=whole(count,'inputs',1,6),rows=[];cost(2**n);
    for(let i=0;i<2**n;i++){const input=[...Array(n)].map((_,j)=>!!(i>>(n-1-j)&1)),result=fn(...input);rows.push([...input,result]);S.BUILTIN.say(input.map(x=>x?1:0).join(' '),'->',truthy(result)?1:0)}
    return rows;
  },
  // causes({ rain: ["wet"], wet: ["slippery"] }, "rain") -> every effect
  causes:(graph,start)=>{
    dict(graph,'causes({ cause: ["effect"] }, "start")');
    const found=[],queue=[text(start,'start')];
    while(queue.length){const n=queue.shift();if(Object.hasOwn(graph,n))for(const x of names(graph[n],'effects'))if(x!=start&&!found.includes(x)){cost(1);found.push(x);queue.push(x)}}
    return found;
  },
  // infer(facts, [{ if: ["a"], then: "b" }]) -> all facts that follow
  infer:(facts,rules)=>{
    const known=new Set(names(facts,'facts'));
    const all=list(rules,'rules').map(r=>[names(dict(r,'{ if: [..], then: ".." }')['if'],'if'),text(r.then,'then')]);
    for(let changed=true;changed;){changed=false;for(const[need,then]of all){cost(1);if(!known.has(then)&&need.every(x=>known.has(x))){known.add(then);changed=true}}}
    return[...known];
  },
  // rules(value, [[test, action], ...]) runs every action whose test is true
  rules:(value,pairs)=>{
    let fired=0;
    for(const p of list(pairs,'rules')){const[test,act]=list(p,'[test, action]',2);cost(1);if(truthy(func(test,'rules')(value))){func(act,'rules')(value);fired++}}
    return fired;
  },
  constrain:(value,tests)=>list(tests,'tests').every(t=>truthy(func(t,'constrain')(value))),
  clamp:(v,low,high)=>{const[x,a,b]=[v,low,high].map(n=>S.kit.real(n,'clamp()'));if(a>b)fail('Logic Error','low is above high');return Math.min(b,Math.max(a,x))},
  depends:graph=>order(graph),
  // decide({ cheap: { price: 9, quality: 3 } }, { price: -1, quality: 2 })
  decide:(options,weights)=>{
    dict(options,'decide(options, weights)');dict(weights,'decide(options, weights)');
    let best,score=-Infinity;
    for(const[n,o]of Object.entries(options)){
      const s=Object.entries(weights).reduce((t,[k,w])=>t+S.kit.real(Object.hasOwn(dict(o,'option objects'),k)?o[k]:0,k)*S.kit.real(w,k),0);
      if(s>score){score=s;best=n}
    }
    if(best===undefined)fail('Logic Error','there is nothing to choose');
    return out('decision',{choice:best,score});
  },
  // behavior(["sequence"|"select", [fn, fn]], value): a small behavior tree
  behavior:(tree,value)=>{
    const go=(n,d)=>{
      cost(1);if(d>20)fail('Logic Error','the tree is too deep');
      if(typeof n=='function')return truthy(n(value));
      const[type,kids]=list(n,'a tree node',2);
      if(type=='sequence')return list(kids,'children').every(k=>go(k,d+1));
      if(type=='select')return list(kids,'children').some(k=>go(k,d+1));
      fail('Function Failure','a node is a function, or ["sequence" or "select", [children]]');
    };
    return go(tree,0);
  }
});
S.order=order;
})(globalThis.SWL ||= {});
