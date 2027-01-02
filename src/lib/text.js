// WorldLogicScript: working with text, and asking the user (MIT)
(S => {
const { BUILTIN, fail, fmt } = S;
const str=(v,what)=>typeof v=='string'?v:fail('Function Failure',`${what} needs text`);
const short=t=>t.length>100000?fail('Logic Error','the text is too long'):t;
const parts=BUILTIN.split;
Object.assign(BUILTIN,{
  str:v=>short(fmt(v)),
  num:v=>{
    const t=str(v,'num()').trim();
    if(!/^-?(\d+(\.\d*)?|\.\d+)$/.test(t)||!Number.isFinite(+t))fail('Logic Error',`"${t.slice(0,30)}" is not a number`);
    return +t;
  },
  // split(text, separator) cuts text; split(list, parts) still shares out a list
  split:(value,by)=>{
    if(typeof value!='string')return parts(value,by);
    const list=by===''?Array.from(value):value.split(str(by??' ','split()'));
    return list.length>10000?fail('Logic Error','the list is too long'):list;
  },
  join:(list,by='')=>Array.isArray(list)?short(list.map(fmt).join(str(by,'join()'))):fail('Function Failure','join() needs a list'),
  replace:(text,from,to)=>{
    const t=str(text,'replace()'),a=str(from,'replace()'),b=str(to,'replace()');
    if(!a)fail('Logic Error','replace() needs something to look for');
    const cut=t.split(a);
    return t.length+(cut.length-1)*(b.length-a.length)>100000?fail('Logic Error','the text is too long'):cut.join(b);
  },
  upper:t=>short(str(t,'upper()').toUpperCase()),
  lower:t=>str(t,'lower()').toLowerCase(),
  trim:t=>str(t,'trim()').trim(),
  // position of the first match, counted from 0, or -1
  find:(text,part)=>{
    const t=str(text,'find()'),at=t.indexOf(str(part,'find()'));
    return at<0?-1:Array.from(t.slice(0,at)).length;
  },
  slice:(value,from,to)=>{
    const list=typeof value=='string'?Array.from(value):Array.isArray(value)?value:fail('Function Failure','slice() needs text or a list');
    const ok=n=>n===undefined||Number.isInteger(n);
    if(!ok(from)||!ok(to))fail('Logic Error','slice() needs whole numbers');
    const r=list.slice(from,to);
    return typeof value=='string'?r.join(''):r;
  },
  // the host decides how to ask: the command line reads a line, the playground shows a box
  input:(question='')=>{
    if(!S.readInput)fail('Function Failure','input() works when running a file with swl, or in the playground');
    if((S.asked=(S.asked??0)+1)>100)fail('Logic Error','too many input() questions');
    const answer=S.readInput(fmt(question));
    return typeof answer=='string'?short(answer):fail('Function Failure','input() was cancelled');
  }
});
})(globalThis.SWL);
