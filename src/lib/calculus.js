// WorldLogicScript: algebra, calculus, geometry, statistics and probability (MIT)
(S => {
const { fail, kit:{def,real,pos,zero,whole,list,nums,func,cost,out} } = S;
const call=(f,...x)=>real(f(...x),'the function result');
const vec=(v,n)=>{const a=nums(v,'vector');if(n!==undefined&&a.length!=n)fail('Logic Error','vectors need the same size');return a};
const mat=m=>{const a=list(m,'matrix').map(r=>nums(r,'matrix row'));if(a.length>12||a[0].length>12||a.some(r=>r.length!=a[0].length))fail('Logic Error','a matrix needs equal rows, at most 12 x 12');return a};
const R=Math.PI/180;
// Gauss elimination with pivoting
function reduce(a,b){
  const n=a.length;let det=1;
  for(let c=0;c<n;c++){
    let p=c;for(let r=c+1;r<n;r++)if(Math.abs(a[r][c])>Math.abs(a[p][c]))p=r;
    if(Math.abs(a[p][c])<1e-12)return{det:0};
    if(p!=c){[a[p],a[c]]=[a[c],a[p]];if(b)[b[p],b[c]]=[b[c],b[p]];det=-det}
    det*=a[c][c];
    for(let r=0;r<n;r++)if(r!=c){const f=a[r][c]/a[c][c];for(let k=c;k<n;k++)a[r][k]-=f*a[c][k];if(b)b[r]-=f*b[c]}
  }
  return{det,x:b&&b.map((v,i)=>v/a[i][i])};
}
const square=m=>{const a=mat(m);if(a.length!=a[0].length)fail('Logic Error','the matrix must be square');return a};
const variance=a=>{const m=a.reduce((x,y)=>x+y,0)/a.length;return a.reduce((s,x)=>s+(x-m)**2,0)/a.length};
const choose=(n,k)=>{let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return r};
def({
  log:v=>Math.log(pos(v,'log()')),log10:v=>Math.log10(pos(v,'log10()')),exp:v=>{const r=Math.exp(real(v,'exp()'));return Number.isFinite(r)?r:fail('Logic Error','exp() is too large')},
  asin:v=>{const x=real(v,'asin()');if(Math.abs(x)>1)fail('Logic Error','asin() needs -1 to 1');return Math.asin(x)/R},
  acos:v=>{const x=real(v,'acos()');if(Math.abs(x)>1)fail('Logic Error','acos() needs -1 to 1');return Math.acos(x)/R},
  atan:v=>Math.atan(real(v,'atan()'))/R,atan2:(y,x)=>Math.atan2(real(y,'y'),real(x,'x'))/R,
  triangle:(a,b,c)=>{
    const[x,y,z]=[a,b,c].map(v=>pos(v?.u=='m'?v.n:v,'side'));
    if(x+y<=z||x+z<=y||y+z<=x)fail('Logic Error','these sides cannot make a triangle');
    const h=(x+y+z)/2,angle=(p,q,r)=>Math.acos((q*q+r*r-p*p)/(2*q*r))/R;
    return out('triangle',{area:Math.sqrt(h*(h-x)*(h-y)*(h-z)),around:2*h,A:angle(x,y,z),B:angle(y,x,z),C:angle(z,x,y)});
  },
  polygon:points=>{
    const p=list(points,'points',3).map(v=>vec(v,2));let area=0,around=0;
    p.forEach((a,i)=>{const b=p[(i+1)%p.length];area+=a[0]*b[1]-b[0]*a[1];around+=Math.hypot(b[0]-a[0],b[1]-a[1])});
    return out('polygon',{area:Math.abs(area)/2,around});
  },
  vadd:(a,b)=>{const x=vec(a),y=vec(b,x.length);return x.map((v,i)=>v+y[i])},
  vscale:(a,k)=>{const s=real(k,'scale');return vec(a).map(v=>v*s)},
  dot:(a,b)=>{const x=vec(a),y=vec(b,x.length);return x.reduce((s,v,i)=>s+v*y[i],0)},
  cross3:(a,b)=>{const x=vec(a,3),y=vec(b,3);return[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]]},
  length:v=>Math.hypot(...vec(v)),
  project3d:(point,camera=5)=>{const[x,y,z]=vec(point,3),f=pos(camera,'camera');if(z+f<=0)fail('Logic Error','the point is behind the camera');return[x*f/(z+f),y*f/(z+f)]},
  rotate:(point,deg)=>{const[x,y]=vec(point,2),a=real(deg,'degrees')*R;return[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)].map(v=>+v.toFixed(10))},
  matmul:(a,b)=>{const x=mat(a),y=mat(b);if(x[0].length!=y.length)fail('Logic Error','these matrix sizes cannot be multiplied');return x.map(r=>y[0].map((_,j)=>r.reduce((s,v,k)=>s+v*y[k][j],0)))},
  det:m=>reduce(square(m)).det,
  solve:(m,b)=>{const a=square(m),r=reduce(a,vec(b,a.length));if(!r.x)fail('Logic Error','there is no single solution');return r.x.map(v=>+v.toPrecision(10))},
  derivative:(f,x)=>{func(f,'derivative');const v=real(x,'x'),h=1e-5*Math.max(1,Math.abs(v));return +((call(f,v+h)-call(f,v-h))/(2*h)).toPrecision(8)},
  integrate:(f,a,b,n=100)=>{
    func(f,'integrate');const x=real(a,'from'),y=real(b,'to');let m=whole(n,'steps',2,2000);m+=m%2;cost(m);
    const h=(y-x)/m;let s=call(f,x)+call(f,y);
    for(let i=1;i<m;i++)s+=(i%2?4:2)*call(f,x+i*h);
    return +(s*h/3).toPrecision(10);
  },
  root:(f,a,b)=>{
    func(f,'root');let x=real(a,'from'),y=real(b,'to'),fx=call(f,x);const fy=call(f,y);
    if(fx===0)return x;if(fy===0)return y;
    if(fx*fy>0)fail('Logic Error','root() needs the function to change sign between the two ends');
    for(let i=0;i<60;i++){cost(1);const m=(x+y)/2,fm=call(f,m);if(fm===0)return m;if(fx*fm<0)y=m;else{x=m;fx=fm}}
    return +((x+y)/2).toPrecision(10);
  },
  // ode(f(t, y), start, end, steps): Runge-Kutta, y may be a number or a list
  ode:(f,start,end,steps=100)=>{
    func(f,'ode');const many=Array.isArray(start);let y=many?vec(start):[real(start,'start')];
    const n=whole(steps,'steps',1,5000),h=real(end,'end')/n;cost(n*4);
    const d=(t,v)=>{const r=f(t,many?[...v]:v[0]);return many?vec(r,y.length):[real(r,'the function result')]};
    const add=(v,k,s)=>v.map((x,i)=>x+k[i]*s);
    for(let i=0;i<n;i++){const t=i*h,a=d(t,y),b=d(t+h/2,add(y,a,h/2)),c=d(t+h/2,add(y,b,h/2)),e=d(t+h,add(y,c,h));y=y.map((v,j)=>v+h/6*(a[j]+2*b[j]+2*c[j]+e[j]))}
    if(!y.every(Number.isFinite))fail('Logic Error','the solution grows too large');
    return many?y:y[0];
  },
  stats:v=>{const a=nums(v,'stats'),s=[...a].sort((x,y)=>x-y),va=variance(a);return out('stats',{count:a.length,mean:a.reduce((x,y)=>x+y,0)/a.length,variance:va,deviation:Math.sqrt(va),low:s[0],high:s.at(-1)})},
  correlation:(a,b)=>{const x=nums(a,'x',2),y=nums(b,'y',2);if(x.length!=y.length)fail('Logic Error','lists need the same size');const m=v=>v.reduce((s,k)=>s+k,0)/v.length,mx=m(x),my=m(y),d=Math.sqrt(variance(x)*variance(y));if(!d)fail('Logic Error','a list never changes');return x.reduce((s,v,i)=>s+(v-mx)*(y[i]-my),0)/x.length/d},
  factorial:n=>{let r=1;for(let i=2;i<=whole(n,'n',0,170);i++)r*=i;return r},
  choose:(n,k)=>{const a=whole(n,'n',0,1000);return Math.round(choose(a,whole(k,'k',0,a)))},
  binomial:(n,k,p)=>{const a=whole(n,'n',0,1000),b=whole(k,'k',0,a),q=real(p,'p');if(q<0||q>1)fail('Logic Error','p must be from 0 to 1');return choose(a,b)*q**b*(1-q)**(a-b)},
  normal:(x,mean=0,dev=1)=>{const d=pos(dev,'deviation'),z=(real(x,'x')-real(mean,'mean'))/d;return Math.exp(-z*z/2)/(d*Math.sqrt(2*Math.PI))},
  chance:p=>{const q=real(p,'p');if(q<0||q>1)fail('Logic Error','p must be from 0 to 1');return Math.random()<q}
});
})(globalThis.SWL ||= {});
