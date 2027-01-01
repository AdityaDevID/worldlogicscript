// WorldLogicScript: deeper data, testing, package and resource tools (MIT)
(S => {
const { fail, truthy, fmt, isDict, num, kit:{def,show,real,pos,zero,whole,list,nums,dict,text,func,cost}, deep:{take,thin,seeded,fix,res} } = S;
const say=(...x)=>S.BUILTIN.say(...x);
const version=v=>{const m=/^(\d+)\.(\d+)\.(\d+)$/.exec(v);if(!m)fail('Logic Error',`"${v}" is not a version like 1.2.3`);return m.slice(1).map(Number)};
const cmp=(a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2];
def({
  // find mistakes in a program given as text, without running it
  checkcode:source=>{
    const s=text(source,'source');if(s.length>20000)fail('Logic Error','the source is too long');
    try{S.parse(S.lex(s));return res('checkcode',{ok:true,error:''})}
    catch(e){if(!(e instanceof S.Err))return res('checkcode',{ok:false,error:'Syntax Error: the code is nested too deeply'});return res('checkcode',{ok:false,error:`${e.type}: ${e.msg}`})}
    finally{}
  },
  // checkschema(value, { type: "object", fields: { age: { type: "number", min: 0 } } })
  checkschema:(value,rules)=>{
    const errors=[];
    const go=(v,r,path,d)=>{
      cost(1);if(d>10)fail('Logic Error','the rules are nested too deeply');
      take(r,'{ type, min, max, optional, fields, items }',['type','min','max','optional','fields','items']);
      const t=S.BUILTIN.typeof(v);if(r.type!==undefined&&t!==r.type){errors.push(`${path} must be ${r.type}, not ${t}`);return}
      const size=t=='number'?v:t=='text'||t=='list'?v.length:undefined;
      if(size!==undefined){if(r.min!==undefined&&size<r.min)errors.push(`${path} is below ${r.min}`);if(r.max!==undefined&&size>r.max)errors.push(`${path} is above ${r.max}`)}
      if(r.fields!==undefined&&isDict(v))for(const[k,s]of Object.entries(dict(r.fields,'fields'))){if(Object.hasOwn(v,k))go(v[k],s,`${path}.${k}`,d+1);else if(!truthy(dict(s,'rule').optional??false))errors.push(`${path}.${k} is missing`)}
      if(r.items!==undefined&&Array.isArray(v))v.forEach((x,i)=>go(x,r.items,`${path}[${i}]`,d+1));
    };
    go(value,rules,'value',0);return errors;
  },
  // how many program steps a function costs
  profile:(fn,...args)=>{func(fn,'profile');const before=S.steps,value=fn(...args);return res('profile',{value:value??'',steps:S.steps-before})},
  histogram:(values,bins=10)=>{
    const a=nums(values,'values'),n=whole(bins,'bins',1,30),lo=Math.min(...a),hi=Math.max(...a),w=(hi-lo)/n||1,count=Array(n).fill(0);
    for(const v of a)count[Math.min(n-1,Math.floor((v-lo)/w))]++;
    const top=Math.max(...count);count.forEach((c,i)=>say(`${show(lo+i*w).padStart(8)} | ${'█'.repeat(Math.round(c/top*20))} ${c}`));
    return count;
  },
  // quartiles, outliers and a moving average
  analyze:(values,window=3)=>{
    const a=nums(values,'values'),s=[...a].sort((x,y)=>x-y),w=whole(window,'window',1,a.length);
    const q=p=>{const i=p*(s.length-1),lo=Math.floor(i);return s[lo]+(s[Math.min(lo+1,s.length-1)]-s[lo])*(i-lo)},q1=q(.25),q3=q(.75),r=1.5*(q3-q1);
    cost(a.length*w/500);
    return res('analyze',{q1:fix(q1),median:fix(q(.5)),q3:fix(q3),outliers:a.filter(v=>v<q1-r||v>q3+r),moving:a.slice(w-1).map((_,i)=>fix(a.slice(i,i+w).reduce((x,y)=>x+y,0)/w))});
  },
  // repeat each trial and report mean and spread
  repeatexperiment:(fn,inputs,repeats)=>{
    func(fn,'repeatexperiment');const a=list(inputs,'inputs'),n=whole(repeats,'repeats',2,100);cost(a.length*n);
    return a.map(input=>{const r=Array.from({length:n},()=>real(fn(input),'result')),m=r.reduce((x,y)=>x+y,0)/n;return res('trial',{input,mean:fix(m),deviation:fix(Math.sqrt(r.reduce((s,v)=>s+(v-m)**2,0)/(n-1)))})});
  },
  // strong acid titrated with strong base: pH after each added volume (L)
  titration:(acidM,acidL,baseM,volumes)=>{
    const ca=pos(acidM,'acid molarity'),va=pos(acidL,'acid volume'),cb=pos(baseM,'base molarity');
    const ph=nums(volumes,'volumes').map(vb=>{if(vb<0)fail('Logic Error','volume cannot be negative');const d=(ca*va-cb*vb)/(va+vb),h=d>=0?(d+Math.sqrt(d*d+4e-14))/2:2e-14/(-d+Math.sqrt(d*d+4e-14));return fix(-Math.log10(h),3)});
    return res('titration',{ph,equivalence:fix(ca*va/cb)});
  },
  // registry { name: [["1.2.0", ["other@^1.0.0"]]] } -> what to install, in order
  installplan:(registry,wanted)=>{
    dict(registry,'installplan(registry, "name@^1.0.0")');const chosen=new Map(),order=[],busy=new Set();
    const need=(spec,d)=>{
      cost(1);const m=/^([\w-]+)(?:@(\^?)([\d.]+))?$/.exec(text(spec,'package'))??fail('Logic Error',`"${spec}" is not a package name`);
      const[,name,caret,v]=m;if(!Object.hasOwn(registry,name))fail('Name Error',`there is no package "${name}"`);
      const fits=x=>!v||(caret?version(x)[0]===version(v)[0]&&cmp(version(x),version(v))>=0:cmp(version(x),version(v))===0);
      if(chosen.has(name)){if(!fits(chosen.get(name)))fail('Logic Error',`two packages need different versions of "${name}"`);if(busy.has(name))fail('Logic Error',`"${name}" depends on itself`);return}
      const table=new Map(list(registry[name],'versions').map(r=>{const[x,needs]=list(r,'[version, needs]',2);return[text(x,'version'),needs]}));
      const versions=[...table.keys()].filter(fits).sort((a,b)=>cmp(version(b),version(a)));
      if(!versions.length)fail('Logic Error',`no version of "${name}" fits ${spec}`);
      if(d>50)fail('Logic Error','the chain is too deep');
      chosen.set(name,versions[0]);busy.add(name);for(const x of list(table.get(versions[0]),'needs',0))need(x,d+1);busy.delete(name);order.push(name+'@'+versions[0]);
    };
    need(wanted,0);return order;
  },
  // CSV text with a header row -> list of objects
  fromcsv:source=>{
    const s=text(source,'CSV');if(s.length>100000)fail('Logic Error','the data is too large');cost(s.length/500);
    const rows=[[]];let cell='',quoted=false;
    for(let i=0;i<s.length;i++){const c=s[i];if(quoted){if(c=='"'){if(s[i+1]=='"'){cell+='"';i++}else quoted=false}else cell+=c}else if(c=='"')quoted=true;else if(c==','){rows.at(-1).push(cell);cell=''}else if(c=='\n'){rows.at(-1).push(cell);cell='';rows.push([])}else if(c!='\r')cell+=c}
    rows.at(-1).push(cell);if(quoted)fail('Syntax Error','a quote is not closed');
    const[head,...body]=rows.filter(r=>r.length>1||r[0]!=='');if(!head)return[];
    return body.map(r=>Object.fromEntries(head.map((h,i)=>{const v=r[i]??'';return[h=='kind'||h=='__proto__'?'_'+h:h,v.trim()!==''&&Number.isFinite(+v)?+v:v]})));
  },
  // remember results of a function, keeping at most "limit" of them
  memoize:(fn,limit=100)=>{
    func(fn,'memoize');const n=whole(limit,'limit',1,10000),seen=new Map();
    return(...args)=>{const k=S.BUILTIN.tojson(args);if(seen.has(k)){const v=seen.get(k);seen.delete(k);seen.set(k,v);return v}const v=fn(...args);seen.set(k,v);if(seen.size>n)seen.delete(seen.keys().next().value);return v};
  },
  // items [[weight, value]]: the most value that fits (whole weights)
  knapsack:(items,capacity)=>{
    const a=list(items,'items').map(i=>{const[w,v]=nums(i,'[weight, value]',2);if(!Number.isInteger(w)||w<1)fail('Logic Error','weights are whole numbers above zero');return[w,v]}),C=whole(capacity,'capacity',0,10000);
    cost(a.length*C/2000);if(a.length>100)fail('Logic Error','at most 100 items');
    const best=Array(C+1).fill(0),used=Array.from({length:C+1},()=>[]);
    a.forEach(([w,v],i)=>{for(let c=C;c>=w;c--)if(best[c-w]+v>best[c]){best[c]=best[c-w]+v;used[c]=[...used[c-w],i]}});
    return res('knapsack',{value:best[C],chosen:used[C]});
  },
  // jobs { name: [duration, ["needs"]] } on some workers
  schedulejobs:(jobs,workers)=>{
    dict(jobs,'schedulejobs({ name: [time, ["needs"]] }, workers)');const n=whole(workers,'workers',1,50);
    const graph=Object.fromEntries(Object.entries(jobs).map(([k,v])=>[k,list(v,'[time, needs]',2)[1]]));
    const order=S.order(graph);if(order.length>200)fail('Logic Error','at most 200 jobs');
    const free=Array(n).fill(0),done=new Map(),plan=[],left=new Set(order);
    while(left.size){
      let best;
      for(const k of left){if(!Object.hasOwn(jobs,k))fail('Name Error',`"${k}" is needed but not a job`);cost(.05);if(!graph[k].every(x=>done.has(x)))continue;const ready=Math.max(0,...graph[k].map(x=>done.get(x))),w=free.indexOf(Math.min(...free)),at=Math.max(ready,free[w]),len=zero(jobs[k][0],'time');if(!best||at<best.at||(at===best.at&&len>best.len))best={k,w,at,len}}
      const{k,w,at,len}=best;free[w]=at+len;done.set(k,at+len);left.delete(k);plan.push([k,w+1,at,at+len]);
    }
    return res('schedulejobs',{total:Math.max(...free),plan});
  }
});
// more built-in packages
S.registerPackage('statistics',{version:'1.0.0',source:'function spread(a) { return max(a) - min(a) }\nfunction midrange(a) { return (max(a) + min(a)) / 2 }'});
S.registerPackage('mechanics',{version:'1.0.0',source:'function kinetic(m, v) { return m * v * v / 2 }\nfunction weight(m) { return m * 9.81 }'});
})(globalThis.SWL ||= {});
