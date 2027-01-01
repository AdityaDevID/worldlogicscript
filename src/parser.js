// WorldLogicScript: tokens to tree (MIT)
(S => {
const { fail } = S;
const KEYWORDS=['let','if','else','while','for','function','return','true','false','break','continue','null'];
function parse(T){
  let i=0,loops=0;
  const body=()=>{loops++;const b=block();loops--;return b};
  const at=v=>T[i].k!='str'&&T[i].v===v;
  const eat=v=>at(v)&&!!++i;
  const need=v=>{S.line=T[i].l;if(!eat(v))fail('Syntax Error',`expected "${v}" but found "${T[i].v}"`)};
  const id=()=>{S.line=T[i].l;if(T[i].k!='id')fail('Syntax Error','expected a name');return T[i++].v};
  const name=()=>{const n=id();if(KEYWORDS.includes(n))fail('Syntax Error',`"${n}" is a reserved word`);return n};
  const key=k=>{if(k=='kind'||k=='__proto__')fail('Syntax Error',`"${k}" is a reserved property name`);return k};
  const list=(end,fn)=>{const a=[];while(!eat(end)){a.push(fn());if(!eat(',')){need(end);break}}return a};
  const block=()=>{need('{');const a=[];while(!eat('}')){if(T[i].k=='end')need('}');a.push(stmt())}return['block',a]};
  const PREC=[['||'],['&&'],['==','!='],['<','>','<=','>='],['+','-'],['*','/','%']];
  function bin(p){
    if(p==PREC.length)return unary();
    let a=bin(p+1);
    while(PREC[p].some(at)){const t=T[i++];a=['bin',t.v,a,bin(p+1),t.l]}
    return a;
  }
  function unary(){const l=T[i].l;if(eat('!'))return['not',unary(),l];if(eat('-'))return['neg',unary(),l];return post()}
  function post(){
    const t=T[i++];let e;S.line=t.l;
    if(t.k=='num'||t.k=='str')e=['lit',t.v];
    else if(t.v=='true'||t.v=='false')e=['lit',t.v=='true'];
    else if(t.v=='null')e=['lit',null];
    else if(t.k=='id'){if(KEYWORDS.includes(t.v))fail('Syntax Error',`unexpected "${t.v}"`);e=['var',t.v,t.l]}
    else if(t.v=='('){e=expr();need(')')}
    else if(t.v=='[')e=['list',list(']',expr)];
    else if(t.v=='{')e=['obj',list('}',()=>{const k=key(id());need(':');return[k,expr()]})];
    else fail('Syntax Error',`unexpected "${t.v}"`);
    for(;;){
      const l=T[i].l;
      if(eat('.'))e=['get',e,id(),l];
      else if(at('(')&&l==T[i-1].l){i++;e=['call',e,list(')',expr),l]}
      else if(at('[')&&l==T[i-1].l){i++;const x=expr();need(']');e=['index',e,x,l]}
      else return e;
    }
  }
  function expr(){
    const a=bin(0),t=T[i];
    if(t.k=='op'&&['=','+=','-=','*=','/='].includes(t.v)){
      i++;S.line=t.l;
      if(a[0]!='var'&&a[0]!='get'&&a[0]!='index')fail('Syntax Error','cannot assign to this');
      if(a[0]=='get')key(a[2]);
      return['set',t.v,a,expr(),t.l];
    }
    return a;
  }
  function stmt(){
    const l=T[i].l;S.line=l;let s;
    if(eat('let')){const n=name();need('=');s=['let',n,expr()]}
    else if(eat('if')){need('(');const c=expr();need(')');const a=block();s=['if',c,a,eat('else')?(at('if')?stmt():block()):null]}
    else if(eat('while')){need('(');const c=expr();need(')');s=['for',null,c,null,body()]}
    else if(eat('for')){need('(');const a=stmt(),c=expr();need(';');const d=expr();need(')');s=['for',a,c,d,body()]}
    else if(eat('function')){const n=name();need('(');const p=list(')',name),outer=loops;loops=0;s=['fn',n,p,block()];loops=outer}
    else if(eat('return'))s=['return',at(';')||at('}')||T[i].k=='end'||T[i].l!=l?['lit','']:expr()];
    else if(at('break')||at('continue')){const w=T[i++].v;if(!loops)fail('Syntax Error',`${w} only works inside a loop`);s=[w]}
    else s=expr();
    eat(';');return s;
  }
  const a=[];while(T[i].k!='end')a.push(stmt());return['block',a];
}

S.parse=parse;
})(globalThis.SWL ||= {});
