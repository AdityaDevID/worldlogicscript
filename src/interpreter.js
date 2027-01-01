// WorldLogicScript interpreter: loads the modules and runs a program (MIT)
if (typeof require === 'function') {
  for (const file of ['core', 'lexer', 'parser', 'runtime', 'lib/kit', 'lib/math', 'lib/calculus', 'lib/logic', 'lib/ai', 'lib/data', 'lib/events', 'lib/geometry', 'lib/modules', 'world/structures', 'world/mechanics', 'world/machines', 'world/matter', 'world/electric', 'world/waves', 'world/space', 'world/nature', 'world/life', 'world/physics', 'world/quantum', 'world/chemistry', 'world/biosphere', 'world/earth', 'world/engineering', 'world/simulation', 'world/advanced', 'world/advanced2', 'deep/common', 'deep/physics', 'deep/matter', 'deep/nature', 'deep/engine', 'deep/logic', 'deep/system', 'deep/gpu']) require(`./${file}.js`);
}
(S => {
const { Err, check, fmt, lex, parse, run, child, BUILTIN } = S;
function runSWL(src){
  S.line=1;S.out=[];S.placed=[];S.steps=S.depth=0;
  S.events=new Map();S.timers=[];S.clock=0;S.advancing=false;
  S.resetGPU();S.modules=new Map();S.loaded=new Set();S.logs=new Map();S.pins=new Map();S.random=Math.random;S.work=0;
  const env=child(null);S.env=env;
  Object.assign(env.v,BUILTIN,{steel:'steel',concrete:'concrete',wood:'wood'});
  try{
    run(parse(lex(src)),env);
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
  }catch(e){
    if(e&&'ret'in e)S.out.push(`Syntax Error (line ${S.line}): return only works inside a function`);
    else if(e instanceof Err)S.out.push(`${e.type} (line ${e.line}): ${e.msg}`);
    else S.out.push(`Function Failure (line ${S.line}): ${e instanceof RangeError?'the code or value is nested too deeply':e.message}`);
  }
  return { text: S.out.join('\n') || 'Done. Nothing to show.', placed: S.placed };
}
const { registerPlugin, registerPackage } = S;
Object.assign(globalThis, { runSWL, check });
if (typeof module !== 'undefined') module.exports = { runSWL, registerPlugin, registerPackage };
})(globalThis.SWL);
