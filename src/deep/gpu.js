// WorldLogicScript: GPU computing with WebGL2, with a CPU fallback (MIT)
// Formulas are parsed here and rebuilt, so script text never reaches the shader compiler directly.
(S => {
const { fail, kit:{def,real,whole,list,nums,text,cost}, deep:{res} } = S;
const FUNCS={sin:1,cos:1,tan:1,sqrt:1,abs:1,exp:1,log:1,floor:1,min:2,max:2,pow:2};
const RAD=Math.PI/180;
// every step must give a real number, the same rule the shader follows
const ok=v=>Number.isFinite(v)?v:fail('Logic Error','the result is not a usable number');
const JS={sin:x=>Math.sin(x*RAD),cos:x=>Math.cos(x*RAD),tan:x=>Math.tan(x*RAD),sqrt:Math.sqrt,abs:Math.abs,exp:Math.exp,log:Math.log,floor:Math.floor,min:Math.min,max:Math.max,pow:Math.pow};
const OPS={'+':(a,b)=>a+b,'-':(a,b)=>a-b,'*':(a,b)=>a*b,'/':(a,b)=>a/b};
// "a * a + sin(b)" -> { run(i, a, b), glsl }
function compile(source){
  const s=text(source,'formula');
  if(s.length>200)fail('Logic Error','the formula is too long');
  const tokens=s.match(/\d+(?:\.\d+)?(?:e-?\d+)?|[a-z]+|\S/g)??[];
  let at=0,depth=0;
  const bad=why=>fail('Syntax Error',`formula: ${why}`);
  const take=t=>{if(tokens[at++]!==t)bad(`expected "${t}"`)};
  const expr=()=>{
    if(++depth>30)bad('nested too deeply');
    let l=term();
    while(tokens[at]=='+'||tokens[at]=='-')l=both(tokens[at++],l,term());
    depth--;return l;
  };
  const term=()=>{let l=unary();while(tokens[at]=='*'||tokens[at]=='/')l=both(tokens[at++],l,unary());return l};
  const both=(op,a,b)=>({glsl:op=='/'?`sdiv(${a.glsl},${b.glsl})`:`(${a.glsl}${op}${b.glsl})`,run:(i,x,y)=>ok(OPS[op](a.run(i,x,y),b.run(i,x,y)))});
  const unary=()=>{
    if(tokens[at]=='-'){at++;if(++depth>30)bad('nested too deeply');const v=unary();depth--;return{glsl:`(-${v.glsl})`,run:(i,x,y)=>-v.run(i,x,y)}}
    const t=tokens[at++];
    if(t===undefined)bad('it ends too early');
    if(/^\d/.test(t)){const n=+t;if(!(n<1e38))bad('number too large');return{glsl:n.toExponential(),run:()=>n}}
    if(t=='('){const v=expr();take(')');return v}
    if(t=='i')return{glsl:'i',run:i=>i};
    if(t=='a')return{glsl:'a',run:(i,x)=>x};
    if(t=='b')return{glsl:'b',run:(i,x,y)=>y};
    if(t=='pi')return{glsl:Math.PI.toExponential(),run:()=>Math.PI};
    if(!Object.hasOwn(FUNCS,t))bad(`unknown name "${t}" (use i, a, b, pi or ${Object.keys(FUNCS).join(' ')})`);
    take('(');const args=[expr()];while(tokens[at]==','){at++;args.push(expr())}take(')');
    if(args.length!=FUNCS[t])bad(`${t}() needs ${FUNCS[t]} value(s)`);
    const name={sin:'dsin',cos:'dcos',tan:'dtan',pow:'spow',sqrt:'ssqrt',log:'slog'}[t]??t,[p,q]=args;
    return{glsl:`${name}(${args.map(v=>v.glsl).join(',')})`,run:q?(i,x,y)=>ok(JS[t](p.run(i,x,y),q.run(i,x,y))):(i,x,y)=>ok(JS[t](p.run(i,x,y)))};
  };
  const tree=expr();
  if(at<tokens.length)bad(`unexpected "${tokens[at]}"`);
  return tree;
}
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
out vec4 o;
`;
// a GPU does not report invalid math by itself, so these helpers raise a flag
const HELPERS=`float bad=0.0;
float dsin(float x){return sin(radians(x));}float dcos(float x){return cos(radians(x));}float dtan(float x){return tan(radians(x));}
float sdiv(float x,float y){if(y==0.0){bad=1.0;return 0.0;}return x/y;}
float ssqrt(float x){if(x<0.0){bad=1.0;return 0.0;}return sqrt(x);}
float slog(float x){if(x<=0.0){bad=1.0;return 0.0;}return log(x);}
float spow(float x,float y){
  if(x>0.0)return pow(x,y);
  if(x==0.0){if(y>0.0)return 0.0;if(y==0.0)return 1.0;bad=1.0;return 0.0;}
  if(floor(y)!=y){bad=1.0;return 0.0;}
  float r=pow(-x,y);return mod(y,2.0)==0.0?r:-r;
}
`;
let gpu; // undefined = not tried yet, null = not available
function device(){
  if(S.gpuOff)return null; // host switch, used to compare speeds
  if(gpu!==undefined&&!(gpu&&gpu.gl.isContextLost()))return gpu;
  gpu=null;
  try{
    const canvas=typeof OffscreenCanvas=='function'?new OffscreenCanvas(1,1):typeof document=='object'?document.createElement('canvas'):null;
    const gl=canvas?.getContext('webgl2');
    if(!gl||!gl.getExtension('EXT_color_buffer_float'))return gpu;
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    gpu={gl,programs:new Map(),max:Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE)),name:String(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER))};
  }catch{gpu=null}
  return gpu;
}
function program(d,body){
  let p=d.programs.get(body);
  if(p)return p;
  const{gl}=d,make=(type,src)=>{const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));return sh};
  p=gl.createProgram();
  gl.attachShader(p,make(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.0:-1.0,gl_VertexID==2?3.0:-1.0,0.0,1.0);}'));
  gl.attachShader(p,make(gl.FRAGMENT_SHADER,HEAD+body));
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  if(d.programs.size>=50){for(const old of d.programs.values())gl.deleteProgram(old);d.programs.clear()}
  d.programs.set(body,p);
  return p;
}
// run a fragment shader once per output cell; returns null if the GPU cannot do it
function draw(body,width,height,inputs,uniforms){
  const d=device();
  if(!d||width>d.max||height>d.max)return null;
  const{gl}=d,made=[];
  try{
    const p=program(d,body);gl.useProgram(p);
    const texture=(unit,w,h,data,inner=gl.R32F,format=gl.RED)=>{
      const t=gl.createTexture();made.push(t);gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D,0,inner,w,h,0,format,gl.FLOAT,data);return t;
    };
    // two channels: the value and the invalid-math flag. RGBA + FLOAT is the read format WebGL2 always allows
    const target=texture(7,width,height,null,gl.RG32F,gl.RG),frame=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,0);
    inputs.forEach(([name,w,h,data],unit)=>{texture(unit,w,h,data);gl.uniform1i(gl.getUniformLocation(p,name),unit)});
    for(const[name,v]of Object.entries(uniforms))gl.uniform1i(gl.getUniformLocation(p,name),v);
    gl.viewport(0,0,width,height);gl.drawArrays(gl.TRIANGLES,0,3);
    const pixels=new Float32Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.FLOAT,pixels);
    const ok=gl.getError()===gl.NO_ERROR&&!gl.isContextLost();gl.deleteFramebuffer(frame);
    return ok?pixels:null;
  }catch{return null}
  finally{for(const t of made)gl.deleteTexture(t)}
}
let last='none';
const finite=v=>{if(!Number.isFinite(v))fail('Logic Error','the result is not a usable number');return v};
const single=(v,name)=>{const x=real(v,name);if(Math.abs(x)>1e38)fail('Logic Error',name+' is too large for the GPU');return x};
// evaluate a formula for i = 0 .. n-1
function evaluate(source,n,a,b){
  const f=compile(source);
  cost(n/200+1);
  const width=Math.min(n,2048),height=Math.ceil(n/width);
  // unused cells get index n-1, so they never divide by an index that does not exist
  const body=`${HELPERS}uniform int width,count;${a?'uniform sampler2D A;':''}${b?'uniform sampler2D B;':''}
void main(){ivec2 at=ivec2(gl_FragCoord.xy);int k=min(at.y*width+at.x,count-1);float i=float(k);
float a=${a?'texelFetch(A,ivec2(k%width,k/width),0).r':'0.0'};float b=${b?'texelFetch(B,ivec2(k%width,k/width),0).r':'0.0'};
float v=${f.glsl};o=vec4(v,bad,0.0,1.0);}`;
  const pad=v=>{const r=new Float32Array(width*height);r.set(v);return r};
  const pixels=draw(body,width,height,[...a?[['A',width,height,pad(a)]]:[],...b?[['B',width,height,pad(b)]]:[]],{width,count:n});
  const out=new Array(n);
  if(pixels){last='gpu';for(let k=0;k<n;k++){if(pixels[k*4+1]>0)ok(NaN);out[k]=finite(pixels[k*4])}}
  else{last='cpu';for(let k=0;k<n;k++)out[k]=finite(f.run(k,a?a[k]:0,b?b[k]:0))}
  return out;
}
def({
  // gpumap("i * i", 1000) or gpumap("a * b", listA, listB)
  gpumap:(formula,a,b)=>{
    if(!Array.isArray(a)){if(b!==undefined)fail('Function Failure','use gpumap(formula, count) or gpumap(formula, list, list)');return evaluate(formula,whole(a,'count',1,100000))}
    const x=nums(a,'a').map(v=>single(v,'a')),y=b===undefined?null:nums(b,'b').map(v=>single(v,'b'));
    if(y&&y.length!=x.length)fail('Logic Error','both lists need the same size');
    return evaluate(formula,x.length,x,y);
  },
  gpusum:(formula,count)=>evaluate(formula,whole(count,'count',1,4000000)).reduce((s,v)=>s+v,0),
  // like particles(), but the positions are worked out on the GPU; returns [x list, y list]
  gpuparticles:(count,speed,seconds,gravity=-9.81)=>{
    const n=whole(count,'count',1,100000),v=single(speed,'speed'),t=single(seconds,'seconds'),g=single(gravity,'gravity');
    if(v<0||t<0)fail('Logic Error','speed and seconds cannot be negative');
    cost(n/100);
    const angle=[],s=[];for(let i=0;i<n;i++){angle.push(S.random()*360);s.push(S.random()*v)}
    return[evaluate(`cos(a) * b * ${t}`,n,angle,s),evaluate(`sin(a) * b * ${t} + ${g*t*t/2}`,n,angle,s)];
  },
  gpumatmul:(first,second)=>{
    const matrix=(m,name)=>{const r=list(m,name).map(x=>nums(x,'matrix row').map(v=>single(v,name)));if(r.length>256||r[0].length>256||r.some(x=>x.length!=r[0].length))fail('Logic Error','a matrix needs equal rows, at most 256 x 256');return r};
    const a=matrix(first,'first'),b=matrix(second,'second'),rows=a.length,inner=a[0].length,cols=b[0].length;
    if(b.length!=inner)fail('Logic Error','these matrix sizes cannot be multiplied');
    cost(rows*inner*cols/2000+1);
    const body=`uniform sampler2D A,B;uniform int inner;
void main(){ivec2 at=ivec2(gl_FragCoord.xy);float s=0.0;for(int k=0;k<inner;k++)s+=texelFetch(A,ivec2(k,at.y),0).r*texelFetch(B,ivec2(at.x,k),0).r;o=vec4(s,0.0,0.0,1.0);}`;
    const pixels=draw(body,cols,rows,[['A',inner,rows,new Float32Array(a.flat())],['B',cols,inner,new Float32Array(b.flat())]],{inner});
    last=pixels?'gpu':'cpu';
    return a.map((row,y)=>Array.from({length:cols},(_,x)=>finite(pixels?pixels[(y*cols+x)*4]:row.reduce((s,v,k)=>s+v*b[k][x],0))));
  },
  gpuinfo:()=>{const d=device();return res('gpuinfo',{available:!!d,device:d?d.name:'none',last})}
});
S.resetGPU=()=>{last='none'};
})(globalThis.SWL ||= {});
