// WorldLogicScript: helpers for the deeper models (MIT)
(S => {
const { fail, kit:{dict,real,pos} } = S;
const take=(o,use,keys)=>{dict(o,use);for(const k of Object.keys(o))if(!keys.includes(k))fail('Function Failure',`${use} does not use "${k}"`);return o};
const plain=(v,u)=>v?.u===u?v.n:v;
const thin=a=>{const step=Math.max(1,Math.ceil((a.length-1)/20)),r=a.filter((_,i)=>i%step==0);if((a.length-1)%step)r.push(a.at(-1));return r};
const seeded=seed=>{let s=S.kit.whole(seed,'seed',0,1e9)%2147483646+1;for(let i=0;i<3;i++)s=s*48271%2147483647;return()=>(s=s*48271%2147483647)/2147483647};
const fix=(v,d=6)=>{if(!Number.isFinite(v))fail('Logic Error','the result is not a usable number');return +v.toFixed(d)};
// a plain result with named values, without printing
const res=(kind,props)=>({kind,props});
S.deep={take,plain,thin,seeded,fix,res};
})(globalThis.SWL ||= {});
