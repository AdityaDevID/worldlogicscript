// WorldLogicScript: text to tokens (MIT)
(S => {
const { fail, Q } = S;
const UNIT={m:['m',1],cm:['m',.01],mm:['m',.001],kg:['kg',1],g:['kg',.001],t:['kg',1000]};
function lex(src){
  const re=/(\s+|\/\/.*|\/\*[\s\S]*?\*\/)|(\d+(?:\.\d+)?)([a-z]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|([A-Za-z_]\w*)|(\/\*|\+\+(?![\w(.\[])|--(?![\w(.\[])|\*\*|\?|==|!=|<=|>=|&&|\|\||[-+*\/]=|[-+*\/%<>=!(){}\[\],.:;])|(.)/g;
  const T=[];let m,l=1;
  while(m=re.exec(src)){
    S.line=l;
    if(m[7])fail('Syntax Error',m[7]=='"'||m[7]=="'"?'this text is missing its closing quote':'unexpected character '+m[7]);
    if(m[6]=='/*')fail('Syntax Error','this comment is missing its closing */');
    if(m[1]){l+=m[1].split('\n').length-1;continue}
    if(m[2]){
      const u=m[3];if(u&&!Object.hasOwn(UNIT,u))fail('Unit Error','unknown unit "'+u+'"');
      T.push({k:'num',v:u?Q(m[2]*UNIT[u][1],UNIT[u][0]):+m[2],l});
    }else if(m[4])T.push({k:'str',v:m[4].slice(1,-1).replace(/\\(["'\\nt])/g,(_,c)=>c=='n'?'\n':c=='t'?'\t':c),l});
    else T.push({k:m[5]?'id':'op',v:m[5]||m[6],l});
  }
  T.push({k:'end',v:'end of file',l});return T;
}

S.lex=lex;
})(globalThis.SWL ||= {});
