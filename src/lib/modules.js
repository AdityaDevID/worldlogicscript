// WorldLogicScript: modules, packages, plugins and task running (MIT)
(S => {
const { fail, isDict, kit:{def,list,dict,func,text,whole,cost} } = S;
// packages written in the language itself
const PACKAGES={
  shapes:{version:'1.0.0',needs:[],source:'function square(s) { return s * s }\nfunction cube(s) { return s * s * s }'},
  finance:{version:'1.0.0',needs:[],source:'function compound(start, rate, years) { return start * pow(1 + rate, years) }'},
  space:{version:'1.0.0',needs:['shapes'],source:'function lightseconds(meters) { return meters / 299792458 }\nfunction boxvolume(s) { return cube(s) }'}
};
const PLUGINS=Object.create(null);
def({
  packages:()=>Object.keys(PACKAGES).map(n=>n+'@'+PACKAGES[n].version),
  use:name=>{
    text(name,'name');
    if(Object.hasOwn(PLUGINS,name)){Object.assign(S.env.v,PLUGINS[name]);return true}
    if(!Object.hasOwn(PACKAGES,name))fail('Name Error',`there is no package "${name}"`);
    const graph=Object.fromEntries(Object.entries(PACKAGES).map(([k,v])=>[k,v.needs]));
    const need=new Set();const add=n=>{if(need.has(n))return;cost(1);(graph[n]??fail('Name Error',`there is no package "${n}"`)).forEach(add);need.add(n)};add(name);
    for(const n of need)if(!S.loaded.has(n)){S.loaded.add(n);const tree=S.parse(S.lex(PACKAGES[n].source));for(const node of tree[1])S.run(node,S.env)}
    return true;
  },
  // module("name", { key: value }) shares values; importing("name") reads them
  module:(name,exports)=>{S.modules.set(text(name,'name'),dict(exports,'module("name", { ... })'))},
  importing:name=>S.modules.get(text(name,'name'))??fail('Name Error',`there is no module "${name}"`),
  // tasks([fn, fn]) runs independent jobs one after another and collects the results
  tasks:fns=>list(fns,'tasks').map(f=>{cost(1);return func(f,'tasks')()}),
  // split(list, parts) and merge(lists): share work between simulated nodes
  split:(items,parts)=>{const a=list(items,'items'),n=whole(parts,'parts',1,100),r=Array.from({length:n},()=>[]);a.forEach((x,i)=>r[i%n].push(x));return r},
  merge:parts=>list(parts,'parts').flatMap(x=>list(x,'part',0))
});
// host API: add functions from JavaScript, or publish a package written in .swl
S.registerPlugin=(name,functions)=>{
  if(typeof name!='string'||Object.entries(functions).some(([,f])=>typeof f!='function'))throw new TypeError('registerPlugin(name, { fn })');
  PLUGINS[name]=functions;
};
S.registerPackage=(name,{source,version='0.0.0',needs=[]})=>{
  if(typeof name!='string'||typeof source!='string'||Object.hasOwn(PACKAGES,name))throw new TypeError('registerPackage(name, { source }) with a new name');
  PACKAGES[name]={source,version,needs};
};
})(globalThis.SWL ||= {});
