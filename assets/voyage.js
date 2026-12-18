// C++ generates the world and integrates the boat/camera. WebGL does lighting,
// the mirrored scene pass, wave optics and perspective projection.
(() => {
'use strict';
const glsl = `#version 300 es
precision highp float;
uniform vec3 eye;
uniform vec4 lens;  // CSS width, height, focal length, horizon
uniform vec4 boat;
uniform vec4 light; // clock, night, dusk, sun position
uniform vec3 motion;
`;
const world = glsl + `
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 paint;
layout(location=3) in vec3 tex;
uniform float mirror;
uniform highp int moving;
out vec3 tint, P, N, pattern;
void main(){
 vec3 p=pos,n=normal;
 if(moving==1){
  float a=motion.x+.35*cos(light.x*.77)+.21;
  float b=.046*sin(light.x*2.4);
  mat2 turn=mat2(cos(a),-sin(a),sin(a),cos(a));
  mat2 roll=mat2(cos(b),sin(b),-sin(b),cos(b));
  p.xy=roll*p.xy;n.xy=roll*n.xy;p.xz=turn*p.xz;n.xz=turn*n.xz;
  p=boat.xyz+boat.w*(p+vec3(0.,.057*sin(light.x*2.9),0.));
 }
 if(tex.x==7.){
  float phase=light.x*.17+.046*tex.z;
  p.x+=51.*sin(phase);p.z-=11.*cos(phase);
  p.y+=sin(phase*5.+tex.z)*.67+.28*tex.y*sin(light.x*5.3+tex.z*.46);
 }
 if(tex.x==6.){
  float bob=sin(light.x*1.63+tex.y);
  p.y+=.081*bob;p.x+=.034*p.y*bob;
 }
 // The camera can travel past the foreground reeds on narrow screens.
 if(tex.x==8. && lens.x/lens.y<1.05)p.z+=180.;
 P=p;N=n;tint=paint;pattern=tex;
 p.y*=mirror;
 float d=eye.z-p.z;
 gl_Position=vec4((p.xy-eye.xy)*lens.z*2./lens.xy+vec2(0.,(1.-2.*lens.w)*d),d*1.0005-.30,d);
}`;
const finish=glsl+`
in vec3 tint,P,N,pattern;
uniform highp sampler2DArray art;
uniform float mirror;
uniform highp int moving;
out vec4 frag;
void main(){
 if(mirror<0. && P.y<0.)discard;
 vec3 n=normalize(N),v=normalize(eye-P);
 if(dot(n,v)<0.)n=-n;
 float m=pattern.x,night=light.y;
 vec3 l=normalize(vec3(light.w*1.8-.9,.82,.54));
 float sun=max(dot(l,n),0.);
 vec3 rgb=tint*(vec3(.56,.61,.7)+sun*vec3(.63,.58,.48));
 rgb*=mix(vec3(1),vec3(.29,.42,.63),night);
 rgb+=tint*vec3(.34,.073,.005)*light.z*sun;
 rgb*=.73+.27*smoothstep(-.15,1.8,P.y);
 if(m==1.||m==8.){
  float needle=fract(sin(dot(floor(P*23.),vec3(1.21,1.647,5.95)))*6532.);
  float shade=.91+.18*needle+.075*sin(P.x*8.+P.y+P.z*4.);
  rgb*=shade;
 }
 if(m==2.)rgb*=.93+.07*sin(36.*P.y+sin(P.x*.74+P.z)*2.);
 if(m==3.)rgb+=vec3(.74,.9,1.)*(pow(max(dot(reflect(-l,n),v),0.),32.)*.62+.22*pow(1.-max(0.,dot(n,v)),3.));
 if(moving==1)rgb=mix(rgb,tint*(.72+.35*sun)+vec3(.46)*pow(max(dot(reflect(-l,n),v),0.),24.),.76);
 if(m==4.)rgb=mix(vec3(.26,.48,.59),vec3(1.,.74,.32),night);
 if(m==5.)rgb=tint*1.25;
 if(m==7.)rgb=tint;
 if(m>9.){
  vec2 uv=vec2(pattern.y,1.-pattern.z);
  rgb=texture(art,vec3(uv,m>=20.?m-15.:m-10.)).rgb;
  rgb*=1.-.14*night;
  if(mirror<0. && m<15. && abs(eye.x-P.x)<12.){
   vec3 paper=vec3(.97,.874,.669);
   if(uv.y>.28&&uv.y<.72&&fract(uv.y*10.)<.32&&uv.x>.05&&uv.x<.93)paper*=.59;
   if(uv.y>.78&&uv.y<.92&&uv.x>.05&&uv.x<.44)paper=vec3(.11,.28,.26);
   rgb=mix(rgb,paper,1.-smoothstep(.09,.26,motion.z));
  }
 }
 vec3 haze=mix(vec3(.63,.76,.79),vec3(.104,.18,.288),night);
 float fog=1.-exp(-max(0.,-P.z-8.)*.017);
 frag=vec4(mix(rgb,haze,fog),1.);
}`;
const surface=glsl+`
out vec2 uv;
void main(){
 uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
 gl_Position=vec4(2.*uv-1.,0.,1.);
}`;
const water=glsl+`
in vec2 uv;
uniform sampler2D image,wind;
out vec4 frag;
vec2 ripple(vec2 p){
 vec2 cell=p*128.-.5;
 vec2 wave=fract(cell);
 wave=wave*wave*(3.-2.*wave);
 return textureLod(wind,(floor(cell)+wave+.5)/128.,0.).rg-.5;
}
void main(){
 float t=light.x,night=light.y;
 float y=1.-uv.y-lens.w;
 if(y<=0.)discard;
 float d=eye.y*lens.z/(lens.y*y);
 if(d>eye.z+88.)discard;
 gl_FragDepth=.5+.5*(1.0005-.30/d);
 vec2 p=eye.xz+vec2((uv.x-.5)*lens.x/lens.z,-1.)*d;
 vec2 q=(p-boat.xz)/boat.w;
 float r=length(q);
 vec2 flow=vec2(.008,-.016)*t;
 vec2 n=ripple(p*vec2(.011,.040)+flow)*.28+
        ripple(p*vec2(.042,.142)-flow.yx)*.205+
        ripple(p*vec2(.12,.49)+flow*2.)*.112;
 float ring=sin(13.*r-5.*t)*exp(-.65*abs(r-1.1));
 float trail=(abs(q.x)-1.-.5*q.y);
 float wake=exp(-abs(trail)*3.-abs(q.y)*.32)*smoothstep(0.,1.,q.y)*motion.y;
 n+=vec2(.025,.034)*sin(dot(p,vec2(1.35,4.7))+t*1.9+sin(p.x*2.21+t));
 n+=q/(.3+r)*(.19*ring+.4*wake);
 vec3 normal=normalize(vec3(n.x,1.,n.y));
 vec3 v=normalize(eye-vec3(p.x,0,p.y));
 float fres=pow(1.-clamp(dot(v,normal),0.,1.),3.);
 vec2 duv=vec2(n.x*.042,n.y*.155)*min(1.,y*4.);
 vec4 ref=texture(image,vec2(uv.x,max(.003,uv.y+duv.y))+vec2(duv.x,0.));
 vec3 sky=mix(vec3(.37,.66,.78),vec3(.78,.84,.83),fres);
 sky=mix(sky,vec3(.067,.136,.228)+fres*.15,night);
 sky+=vec3(.32,.08,-.035)*light.z;
 vec3 base=mix(vec3(.022,.265,.29),vec3(.014,.092,.128),night);
 base+=vec3(.01,.097,.068)*(1.-smoothstep(.1,.45,abs(p.y)*.035))*(.88-night*.66);
 vec3 col=mix(base,mix(sky,ref.rgb,ref.a),.32+.59*fres);
 vec3 ray=reflect(-v,normal);
 float shine=max(0.,dot(ray,normalize(vec3((light.w-.5)*lens.x/lens.z,.32,-1.))));
 col+=mix(vec3(1.,.89,.62),vec3(.55,.73,.95),night)*(.16*pow(shine,37.)+.95*pow(shine,620.));
 col*=1.-.46*exp(-.64*r*r);
 col+=vec3(.44,.77,.76)*(.7*wake+.31*max(ring,0.))*(1.-night*.5);
 frag=vec4(col,1.);
}`;

// Paint project motifs once at print resolution. Each becomes a mipmapped
// surface in both the forward pass and the water reflection.
function paintArt(c,i){
 const g=c.getContext('2d'),w=c.width,h=c.height;
 const panel=i<5,k=panel?i:[0,1,2,3,5,4][i-5];
 g.setTransform(w/1000,0,0,h/560,0,0);
 const color=['#92402c','#0b5046','#662836','#273d74','#176368','#912843'][k];
 const bg=g.createLinearGradient(0,0,0,560);
 bg.addColorStop(0,color);bg.addColorStop(1,'#101f2a');g.fillStyle=bg;g.fillRect(0,0,1000,560);
 function text(s,y,size,ink='#fff2cc',x=500){
  g.fillStyle=ink;g.font='bold '+size+'px Arial';g.textAlign='center';g.fillText(s,x,y);
 }
 function line(points,width,ink){
  g.beginPath();for(let j=0;j<points.length;j+=2)g.lineTo(points[j],points[j+1]);
  g.strokeStyle=ink;g.lineWidth=width;g.stroke();
 }
 const cream='#fff3d6',amber='#ffc762',ice='#75f0e6';
 if(panel){
  g.strokeStyle='#efc884';g.lineWidth=7;g.strokeRect(20,20,960,520);
  text(['ON THE AIR','SPORTS BETTING','AGE CHECKS','AI & DATING','HEALTH PRIVACY'][k],149,88);
  if(k===0)text('1971',459,342,amber);
  if(k===1){
   for(let j=0;j<6;j++){
    g.beginPath();g.arc(136+j*145,344,64,0,Math.PI*2);g.fillStyle=j===5?amber:cream;g.fill();
    text(['4','8','15','16','23','42'][j],369,67,color,136+j*145);
   }
  }
  if(k===2)text('18+',461,338,amber);
  if(k===3){text('AI',433,282,ice,303);text('♥',454,360,'#ff7875',694);}
  if(k===4)line([62,347,300,347,375,251,451,452,534,215,632,347,938,347],29,ice);
 }else if(i===5){
  g.fillStyle=cream;g.fillRect(185,262,614,79);g.fillStyle=amber;g.fillRect(185,262,174,79);
  g.strokeStyle='#fe5848';g.lineWidth=48;g.beginPath();g.arc(500,280,227,0,Math.PI*2);g.stroke();
  line([322,113,677,446],50,'#fe5848');
  for(let j=0;j<560;j+=7){g.fillStyle='#0003';g.fillRect(0,j,1000,2);}
 }else if(i===6){text('HOME     AWAY',141,112);text('07   14',461,288,amber);}
 else if(i===7){text('VERIFY AGE',160,112);text('18+',462,316,cream);}
 else {
  g.setTransform(w/300,0,0,h/540,0,0);
  if(i===8){
   text('AI',182,99,ice,150);
   for(let j=0;j<3;j++){
    g.fillStyle=j%2?ice:cream;g.beginPath();g.roundRect(j%2?85:21,230+j*78,192,60,23);g.fill();
    text('•••',271+j*78,37,color,j%2?180:115);
   }
  }else if(i===9){text('♥',313,238,'#ff807c',150);text('MATCH',417,48,cream,150);}
  else {
   text('HEALTH',110,49,cream,150);
   line([18,202,76,202,111,149,149,249,178,171,209,202,282,202],12,ice);
   g.lineWidth=18;g.strokeStyle=cream;g.beginPath();g.arc(150,355,50,Math.PI,2*Math.PI);g.stroke();
   g.fillStyle=cream;g.fillRect(74,350,152,104);g.fillStyle=color;g.fillRect(141,391,18,34);
  }
 }
}
function renderer(gl,wasm){
 const locations=new Map();
 function program(v,f){
  const p=gl.createProgram(),m={};
  for(const [type,code] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
   const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(p,s);gl.deleteShader(s);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  locations.set(p,m);
  for(const key of ['eye','lens','boat','light','motion','mirror','moving','image','art','wind'])m[key]=gl.getUniformLocation(p,key);
  return p;
 }
 const main=program(world,finish),lake=program(surface,water);
 const ptr=wasm.init(),split=wasm.split(),end=wasm.total();
 const buffer=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(wasm.memory.buffer,ptr,end*12),gl.STATIC_DRAW);
 for(let j=0;j<4;j++){gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,3,gl.FLOAT,false,48,12*j);}
 const tex=gl.TEXTURE_2D,arr=gl.TEXTURE_2D_ARRAY;
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(arr,gl.createTexture());
 const c=document.createElement('canvas');c.width=768;c.height=432;
 gl.texImage3D(arr,0,gl.RGBA8,c.width,c.height,11,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(let i=0;i<11;i++){
  paintArt(c,i);
  gl.texSubImage3D(arr,0,0,0,i,c.width,c.height,1,gl.RGBA,gl.UNSIGNED_BYTE,c);
 }
 gl.generateMipmap(arr);gl.texParameteri(arr,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(tex,gl.createTexture());
 const noise=new Uint8Array(128*128*2);
 let seed=14;
 for(let i=0;i<noise.length;i++){seed=Math.imul(1664525,seed)+1013904223|0;noise[i]=seed>>>24;}
 gl.texImage2D(tex,0,gl.RG8,128,128,0,gl.RG,gl.UNSIGNED_BYTE,noise);gl.generateMipmap(tex);
 gl.activeTexture(gl.TEXTURE0);
 const frame=gl.createFramebuffer(),img=gl.createTexture(),depth=gl.createRenderbuffer();
 gl.bindTexture(tex,img);gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(tex,a,gl.CLAMP_TO_EDGE);
 gl.enable(gl.DEPTH_TEST);
 let rw,rh;
 return (s,w,h,t,night,dusk,sun)=>{
  const canvas=gl.canvas,ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(2150000/(w*h)));
  const width=Math.round(w*ratio),height=Math.round(h*ratio);
  gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
  if(!rw||width!==canvas.width||height!==canvas.height){
   canvas.width=width;canvas.height=height;rw=Math.ceil(width*.57);rh=Math.ceil(height*.57);
   gl.texImage2D(tex,0,gl.RGBA,rw,rh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,rw,rh);
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,tex,img,0);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Lake framebuffer unavailable');
  }
  function bind(program){
   const m=locations.get(program);gl.useProgram(program);
   gl.uniform3f(m.eye,s[0],s[1],s[2]);gl.uniform4f(m.lens,w,h,s[3],s[4]);
   gl.uniform4f(m.boat,s[5],0,s[6],s[7]);gl.uniform4f(m.light,t,night,dusk,sun/w);
   gl.uniform3f(m.motion,s[8],s[12],s[9]);return m;
  }
  const m=bind(main);gl.uniform1i(m.art,1);
  for(const side of [-1,1]){
   if(side===1)gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   gl.viewport(0,0,side===1?width:rw,side===1?height:rh);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(m.mirror,side);
   gl.uniform1i(m.moving,0);gl.drawArrays(gl.TRIANGLES,0,split);
   gl.uniform1i(m.moving,1);gl.drawArrays(gl.TRIANGLES,split,end-split);
  }
  const a=bind(lake);gl.uniform1i(a.wind,2);gl.uniform1i(a.image,0);gl.drawArrays(gl.TRIANGLES,0,3);
 };
}
const findings=[
 ['Cigarette ads','Two national surveys found increased smoking among Americans who were teenagers after the 1971 broadcast ad ban.'],
 ['Gambling spillovers','State lottery sales fell 5.4% to 6.2% in the first 16 months after online sports betting began.'],
 ['Age verification','In the first year of age checks on pornography sites, police recorded 2.5% more rape offenses in affected counties than in their synthetic controls.'],
 ['AI and dating','After adopting AI apps, users spent 54% less time on dating apps and opened them 62% less often.'],
 ['Dobbs and privacy','Immediately after the Dobbs draft leaked, weekly health app sessions fell 8.8% and average time spent fell 23.7%.']
];
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const coasts=[4,-2,0,-3,3];
window.createVoyage=async ({band,ports,bar,tools,cv,expanded,dragging,reduce,redraw,fail})=>{
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
 if(!gl)return null;
 const file=await fetch('assets/lake.wasm?v=50');
 if(!file.ok)throw Error('Missing C++ scene');
 const {instance}=await WebAssembly.instantiate(await file.arrayBuffer(),{env:{sinf:Math.sin,cosf:Math.cos}});
 const wasm=instance.exports,render=renderer(gl,wasm);
 canvas.className='lake-world';canvas.setAttribute('aria-hidden','true');
 band.appendChild(canvas);band.classList.add('sailing-world');
 const events=new AbortController();
 function on(node,event,fn,opts={}){node.addEventListener(event,fn,{...opts,signal:events.signal});}
 function add(tag,cls,text,parent=band){
  const a=document.createElement(tag);a.className=cls;a.textContent=text;parent.appendChild(a);return a;
 }
 const duck=add('span','pilot','Ducky');
 const help=add('span','piloting','Select a project to sail closer');
 const back=add('button','offshore','Back to lake',tools);tools.prepend(back);
 const sign=add('a','finding','',bar);
 const heading=add('strong','','',sign),body=add('span','','',sign);
 add('b','','Paper overview  ↗',sign);sign.hidden=true;
 let x=0,z=1,selected=-1,shown=-1,start=true,last=null,pan=null,block=false;
 let focusSign=false;
 const active=()=>Math.round(x/23)+2;
 function steer(xx,zz,select=-1){
  x=clamp(xx,-46,46);z=clamp(zz,0,1.56);selected=select;
  if(reduce)redraw();
 }
 function visit(i){
  if(!expanded()&&band.getBoundingClientRect().top<-2)band.scrollIntoView({block:'start',behavior:reduce?'instant':'smooth'});
  steer((i-2)*23,0,i);
 }
 function home(){steer(0,1);}
 function next(d){visit(((selected<0?active():selected)+d+5)%5);}
 on(back,'click',home);
 on(band,'pointerdown',e=>{
  if(dragging()||e.button!==0||e.target.closest('button,.finding,.wx-pick'))return;
  block=false;pan={x:e.clientX,y:e.clientY,tx:last[10],tz:last[9],id:e.pointerId,scale:last[3]/last[2]};
 });
 on(band,'pointermove',e=>{
  if(!pan||pan.id!==e.pointerId||dragging())return;
  const dx=e.clientX-pan.x,dy=e.clientY-pan.y;
  if(!block&&Math.hypot(dx,dy)<7)return;
  block=true;band.setPointerCapture(e.pointerId);
  steer(pan.tx-dx/pan.scale,pan.tz+dy/(band.clientHeight*.58));
 });
 on(band,'pointercancel',()=>{pan=null;block=false;});
 on(band,'pointerup',e=>{
  if(!pan||pan.id!==e.pointerId)return;
  if(!block&&e.target===cv){
   const box=band.getBoundingClientRect();
   const y=(e.clientY-box.top)/box.height;
   if(y>.32){
    const xx=last[0]+(e.clientX-box.left-box.width*.5)*last[2]/last[3];
    if(y<.61)visit(clamp(Math.round(xx/23)+2,0,4));
    else steer(xx,clamp((y-.6)*2.7,0,1));
   }
  }
  pan=null;setTimeout(()=>block=false,100);
 });
 on(band,'wheel',e=>{
  if(!expanded()||e.ctrlKey)return;
  e.preventDefault();steer(x+e.deltaX*.025,z+e.deltaY*.0016);
 },{passive:false});
 on(document,'keydown',e=>{
  if((!expanded()&&!band.contains(e.target))||e.altKey||e.ctrlKey||e.metaKey)return;
  const k=e.key.toLowerCase();
  if(['arrowup','arrowdown','a','d','s','w','home'].includes(k)){
   e.preventDefault();
   if(k==='home')home();
   else steer(x+(k==='a'?-2:k==='d'?2:0),z+(['w','arrowup'].includes(k)?-.12:['s','arrowdown'].includes(k)?.12:0));
  }
 });
 ports.forEach((o,i)=>{
  o.node.setAttribute('role','button');o.node.setAttribute('aria-label','Sail to '+o.t);
  on(o.node,'keydown',e=>{if(e.key===' '){e.preventDefault();focusSign=true;visit(i);}});
  on(o.node,'click',e=>{
   if(e.metaKey||e.ctrlKey)return;
   e.preventDefault();if(!block){focusSign=e.detail===0;visit(i);}
  });
 });
 function dispose(){
  events.abort();band.classList.remove('sailing-world');
  [duck,help,back,sign,canvas].forEach(n=>n.remove());
  for(const o of ports){o.node.removeAttribute('role');o.node.setAttribute('aria-label',o.t);o.node.removeAttribute('style');o.node.hidden=false;}
  fail();
 }
 on(canvas,'webglcontextlost',dispose);
 function frame(w,h,t,dt,night,dusk,sun){
  if(!w||!h)return;
  const s=new Float32Array(wasm.memory.buffer,wasm.step(dt,x,z,w,h,+(start||reduce),+expanded()),13);
  start=false;last=s;
  try{render(s,w,h,reduce?0:t,night,dusk,sun);}catch(e){console.warn(e);dispose();return;}
  const [cx,cy,cz,f,hz]=s;
  const project=(xx,yy,zz)=>[w*.5+(xx-cx)*f/(cz-zz),h*hz+(cy-yy)*f/(cz-zz)];
  const at=(el,x,y)=>el.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0)';
  duck.style.left=project(s[5],0,s[6])[0]+'px';
  duck.style.top=Math.round(h*s[11]+6)+'px';
  back.hidden=Math.abs(z-1)<.02&&Math.abs(x)<.3;
  const instruction=expanded()?'WASD to steer  ·  ← → projects  ·  Scroll to sail':'Select a project to sail closer';
  if(help.textContent!==instruction)help.textContent=instruction;
  help.hidden=s[9]<.5&&!expanded();
  band.classList.toggle('at-shore',s[9]<.38);
  const nearest=clamp(Math.round(s[10]/23)+2,0,4);
  const close=clamp((.26-s[9])/.17,0,1);
  const aligned=Math.abs(s[10]-(nearest-2)*23)<(w/h<1.1?1.3:6);
  if(close>.7&&Math.abs(x-(nearest-2)*23)>.1&&!pan&&selected<0&&z<.075&&Math.abs(s[10]-x)<.12){
   // Manual approach within a pier settles with the sign fully in view.
   x=(nearest-2)*23;z=0;selected=nearest;
   if(reduce){requestAnimationFrame(redraw);return;}
  }
  ports.forEach((o,i)=>{
   const center=(i-2)*23,sz=coasts[i],a=o.node;
   const [px,py]=project(center,0,sz);
   const top=project(center,[12.6,8,7,7.5,7.5][i],sz)[1]-43;
   const width=Math.min(w,21.5*f/(cz-sz));
   const y=Math.max(expanded()?32:w<600?123:89,top-(w<560&&i%2===0?23:0));
   a.hidden=px<53||px>w-53||s[9]<.26;
   if(!a.hidden){
    at(a,px-width*.5,y);a.style.width=width+'px';a.style.height=Math.max(39,py-y+8)+'px';
    a.style.pointerEvents='auto';a.classList.toggle('sailing',i===selected);
   }
  });
  const sz=coasts[nearest]+1.45,scale=f/(cz-sz);
  const [left,top]=project((nearest-2)*23+.36,6.62,sz);
  const width=9.28*scale,height=5.26*scale;
  sign.hidden=close<=0||left+width<0||left>w||(!aligned&&selected!==-1)||left<-.05*width||left+width>w+.05*width;
  if(!sign.hidden){
   if(shown!==nearest){
    shown=nearest;sign.href=ports[shown].href;
    heading.textContent=findings[shown][0];body.textContent=findings[shown][1];
   }
   at(sign,left,top);sign.style.width=width+'px';sign.style.height=height+'px';
   sign.style.fontSize=width/20+'px';sign.style.opacity=close;
   sign.style.pointerEvents=close>.7?'auto':'none';
   if(focusSign&&close>.9){focusSign=false;sign.focus({preventScroll:true});}
  }
 }
 return {frame,next,expand(on){if(on&&z===1&&x===0)steer(0,1.46);else if(!on&&z>1)steer(x,1);},shift:()=>last?last[10]/480:0};
};
})();
