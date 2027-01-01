// WorldLogicScript interpreter: loads the modules and runs a program (MIT)
if (typeof require === 'function') {
  for (const file of ['core', 'lexer', 'parser', 'runtime', 'lib/kit', 'lib/math', 'lib/calculus', 'lib/logic', 'lib/ai', 'lib/data', 'lib/events', 'lib/geometry', 'lib/modules', 'world/structures', 'world/mechanics', 'world/machines', 'world/matter', 'world/electric', 'world/waves', 'world/space', 'world/nature', 'world/life', 'world/physics', 'world/quantum', 'world/chemistry', 'world/biosphere', 'world/earth', 'world/engineering', 'world/simulation', 'world/advanced', 'world/advanced2', 'deep/common', 'deep/physics', 'deep/matter', 'deep/nature', 'deep/engine', 'deep/logic', 'deep/system', 'deep/gpu']) require(`./${file}.js`);
}
(S => {
const { Err, check, fmt, lex, parse, run, child, BUILTIN } = S;
// a fresh program state and its top-level variables
function start(){
  S.line=1;S.out=[];S.placed=[];S.steps=S.depth=0;
  S.events=new Map();S.timers=[];S.clock=0;S.advancing=false;
  S.resetGPU();S.modules=new Map();S.loaded=new Set();S.logs=new Map();S.pins=new Map();S.random=Math.random;S.work=0;S.recordings=new Map();S.recorded=null;
  const env=child(null);S.env=env;
  Object.assign(env.v,BUILTIN,{steel:'steel',concrete:'concrete',wood:'wood'});
  return env;
}
// one line for every support that carries something
function report(){
    for(const s of S.placed){
      const r=check(s),mp=x=>+(x/1e6).toFixed(1)+' MPa';
      if(S.placed.length>1){
        S.out.push(`${S.placed.indexOf(s)?'':'\n'}${S.placed.indexOf(s)+1}. ${s.items.map(b=>b.name).join(' + ')}: ${r.broken?'COLLAPSED':'STANDING'} (${fmt(s.props.width)} ${s.material}, ${+(r.stress/1e6).toFixed(1)}/${r.strength/1e6} MPa)`);
        continue;
      }
      S.out.push(`\n${s.items.map(b=>b.name).join(' + ')}: ${r.broken?'COLLAPSED':'STANDING'}\nLoad ${+(s.load/1000).toFixed(1)} t, stress ${mp(r.stress)}, limit ${mp(r.strength)} (${s.material})`);
      if(r.buckle)S.out.push('The support buckles: it is too thin for its height.');
      if(r.broken)S.out.push(`Tip: make the support at least ${(Math.ceil(r.min*100)/100).toFixed(2)} m wide.`);
    }
}
function explain(e){
  if(e&&'ret'in e)S.out.push(`Syntax Error (line ${S.line}): return only works inside a function`);
  else if(e instanceof Err)S.out.push(`${e.type} (line ${e.line}): ${e.msg}`);
  else S.out.push(`Function Failure (line ${S.line}): ${e instanceof RangeError?'the code or value is nested too deeply':e.message}`);
}
function runSWL(src){
  const env=start();
  try{run(parse(lex(src)),env);report()}catch(e){explain(e)}
  return { text: S.out.join('\n') || 'Done. Nothing to show.', placed: S.placed, motion: S.recorded };
}
// keeps variables between calls, for the interactive prompt. Only one session can be active at a time.
const VALUES=['lit','var','bin','call','get','index','list','obj','not','neg'];
function createSession(){
  const env=start(),load=()=>S.placed.reduce((n,s)=>n+s.items.length,0);
  return {
    // true while a bracket is still open, so the prompt should ask for another line
    incomplete(src){
      try{let depth=0;for(const t of lex(src))if(t.k=='op'){if('([{'.includes(t.v))depth++;else if(')]}'.includes(t.v))depth--}return depth>0}
      catch{return false}
    },
    eval(src){
      S.line=1;S.out=[];S.steps=S.depth=S.work=0;
      const before=load();
      try{
        let last,value;
        for(const n of parse(lex(src))[1]){last=n;value=run(n,env)}
        // show the value of a bare expression, like a calculator
        // spawn and simulate return bookkeeping numbers that only add noise here
        const quiet=last&&last[0]=='call'&&last[1][0]=='var'&&['spawn','simulate'].includes(last[1][1]);
        if(!quiet&&!S.out.length&&last&&VALUES.includes(last[0])&&value!==''&&value!==undefined&&!value?.kind)S.out.push(fmt(value));
        if(load()!==before)report();
      }catch(e){explain(e)}
      return S.out.join('\n').replace(/^\n/,'');
    }
  };
}
const { registerPlugin, registerPackage } = S;
Object.assign(globalThis, { runSWL, createSession, check });
if (typeof module !== 'undefined') module.exports = { runSWL, createSession, registerPlugin, registerPackage };
})(globalThis.SWL);
