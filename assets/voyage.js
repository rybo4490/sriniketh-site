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
  float a=3.14159265-motion.x;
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

 P=p;N=n;tint=paint;pattern=tex;
 p.y*=mirror;
 vec2 v=p.xz-eye.xz;
 float d=dot(v,vec2(sin(motion.x),-cos(motion.x)));
 p.x=eye.x+dot(v,vec2(cos(motion.x),sin(motion.x)));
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
 vec3 l=normalize(vec3(.57,.82,.54));
 float sun=max(dot(l,n),0.);
 vec3 rgb=tint*(vec3(.56,.61,.7)+sun*vec3(.63,.58,.48));
 rgb*=mix(vec3(1),vec3(.29,.42,.63),night);
 rgb+=tint*vec3(.34,.073,.005)*light.z*sun;
 rgb*=.73+.27*smoothstep(-.15,1.8,P.y);
 if(m==1.||m==8.){
  float needle=fract(sin(dot(floor(P*23.),vec3(12.9898,78.233,45.231)))*6532.);
  float shade=.94+.14*needle+.039*sin(P.x*1.74+P.y+P.z*2.+2.*sin(P.x+P.z));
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
  if(mirror<0. && m<15. && distance(eye,P)<39.){
   vec3 paper=vec3(.97,.874,.669);
   if(uv.y>.28&&uv.y<.72&&fract(uv.y*10.)<.32&&uv.x>.05&&uv.x<.93)paper*=.59;
   if(uv.y>.78&&uv.y<.92&&uv.x>.05&&uv.x<.44)paper=vec3(.11,.28,.26);
   rgb=mix(rgb,paper,1.-smoothstep(.09,.26,motion.z));
  }
 }
 vec3 haze=mix(vec3(.63,.76,.79),vec3(.104,.18,.288),night);
 float fog=1.-exp(-max(0.,distance(eye,P)-31.)*.012);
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
 if(d>220.)discard;
 gl_FragDepth=.5+.5*(1.0005-.30/d);
 float a=motion.x;mat2 basis=mat2(cos(a),sin(a),-sin(a),cos(a));
 vec2 p=eye.xz+basis*vec2((uv.x-.5)*lens.x/lens.z,-1.)*d;
 vec2 q=transpose(basis)*(p-boat.xz)/boat.w;
 float r=length(q);
 vec2 flow=vec2(.008,-.016)*t;
 vec2 n=ripple(p*vec2(.022,.035)+flow)*.28+
        ripple(p*vec2(.060,.085)-flow.yx)*.205+
        ripple(p*vec2(.19,.24)+flow*2.)*.112;
 float ring=sin(13.*r-5.*t)*exp(-.65*abs(r-1.1));
 float trail=(abs(q.x)-1.-.5*q.y);
 float wake=exp(-abs(trail)*3.-abs(q.y)*.32)*smoothstep(0.,1.,q.y)*motion.y;
 n+=vec2(.025,.034)*sin(dot(p,vec2(1.35,4.7))+t*1.9+sin(p.x*2.21+t));
 n=transpose(basis)*n;
 n+=q/(.3+r)*(.19*ring+.4*wake);
 vec3 normal=normalize(vec3(n.x,1.,n.y));
 vec3 v=normalize(vec3((.5-uv.x)*lens.x/lens.z,eye.y/d,1.));
 float fres=pow(1.-clamp(dot(v,normal),0.,1.),3.);
 vec2 duv=vec2(n.x*.042,n.y*.155)*min(1.,y*4.);
 vec4 ref=texture(image,vec2(uv.x,max(.003,uv.y+duv.y))+vec2(duv.x,0.));
 vec3 sky=mix(vec3(.37,.66,.78),vec3(.78,.84,.83),fres);
 sky=mix(sky,vec3(.067,.136,.228)+fres*.15,night);
 sky+=vec3(.32,.08,-.035)*light.z;
 vec3 base=mix(vec3(.022,.265,.29),vec3(.014,.092,.128),night);
 base+=vec3(.01,.097,.068)*(1.-smoothstep(.1,.45,abs(length(p)-77.)*.025))*(.88-night*.66);
 vec3 col=mix(base,mix(sky,ref.rgb,ref.a),.32+.59*fres);
 vec3 ray=reflect(-v,normal);
 float shine=max(0.,dot(ray,normalize(vec3((light.w-.5)*lens.x/lens.z,.32,-1.))))*(1.-smoothstep(.6,1.,abs(light.w-.5)));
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

window.createVoyage=async ({band,ports,bar,tools,cv,expanded,dragging,reduce,redraw,fail})=>{
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
 if(!gl)return null;
 const file=await fetch('assets/lake.wasm?v=51');
 if(!file.ok)throw Error('Missing C++ scene');
 const {instance}=await WebAssembly.instantiate(await file.arrayBuffer(),{env:{sinf:Math.sin,cosf:Math.cos,atan2f:Math.atan2}});
 const wasm=instance.exports,render=renderer(gl,wasm);
 canvas.className='lake-world';canvas.setAttribute('aria-hidden','true');
 band.appendChild(canvas);band.classList.add('sailing-world');band.tabIndex=0;
 const events=new AbortController();
 function on(node,event,fn,opts={}){node.addEventListener(event,fn,{...opts,signal:events.signal});}
 function add(tag,cls,text,parent=band){
  const a=document.createElement(tag);a.className=cls;a.textContent=text;parent.appendChild(a);return a;
 }
 const duck=add('span','pilot','Ducky');
 const expandButton=tools.lastElementChild;
 function setExpand(text){expandButton.setAttribute('aria-label',text);expandButton.textContent=text;expandButton.title=text;}
 setExpand(expanded()?'Exit river':'Explore river');
 const help=add('span','piloting','Drag to steer  ·  Select a project to visit');
 const back=add('button','offshore','Start',tools);tools.prepend(back);
 const chooser=add('select','routes','',tools);tools.prepend(chooser);
 chooser.setAttribute('aria-label','Choose a project');
 add('option','','Projects',chooser).value='';
 ports.forEach((p,i)=>add('option','',findings[i][0],chooser).value=i);
 const sign=add('a','finding','',bar);
 const heading=add('strong','','',sign),body=add('span','','',sign);
 add('b','','Paper overview  ↗',sign);sign.hidden=true;
 const compass=add('button','river-compass','');
 const needle=add('span','','▲',compass);
 compass.title='Turn around';compass.setAttribute('aria-label','Turn around');
 const held=new Set();
 let manualApproach=false,reverse=0;
 let swipe=0,paddle=0,last,pan=null,block=false,focusSign=false,shown=-1,selected=-1;
 function visit(i,focus=false){
  manualApproach=false;reverse=0;held.clear();swipe=paddle=0;selected=i;focusSign=focus;
  chooser.value=i<0?'':String(i);wasm.go(i);
  if(!expanded()&&band.getBoundingClientRect().top<-2)band.scrollIntoView({block:'start',behavior:reduce?'instant':'smooth'});
  redraw();
 }
 function next(d){visit(selected<0?(d>0?0:4):(selected+d+5)%5);}
 on(back,'click',()=>visit(-1));
 on(chooser,'change',()=>{if(chooser.value!==''){visit(Number(chooser.value));expandButton.focus({preventScroll:true});}});
 on(compass,'click',()=>{reverse=Math.PI;redraw();});
 on(band,'pointerdown',e=>{
  if(!last||dragging()||e.button!==0||e.target.closest('button,select,.finding,.wx-pick'))return;
  if(e.target===cv)band.focus({preventScroll:true});
  block=false;pan={x:e.clientX,y:e.clientY,id:e.pointerId};
 });
 on(band,'pointermove',e=>{
  if(!pan||pan.id!==e.pointerId||dragging())return;
  const dx=e.clientX-pan.x,dy=e.clientY-pan.y;
  if(!block&&Math.hypot(dx,dy)<5)return;
  block=true;band.setPointerCapture(e.pointerId);
  pan.x=e.clientX;pan.y=e.clientY;
  swipe-=dx*Math.PI*1.74/band.clientWidth;paddle-=dy*62/band.clientHeight;
  if(reduce)redraw();
 });
 function release(){pan=null;setTimeout(()=>block=false,100);}
 on(band,'pointercancel',release);
 on(band,'pointerup',e=>{
  if(!pan||pan.id!==e.pointerId)return;
  if(!block&&e.target===cv){
   const box=band.getBoundingClientRect();
   if((e.clientY-box.top)/box.height>.34){
    swipe+=Math.atan((e.clientX-box.left-box.width*.5)/last[3]);paddle+=5;redraw();
   }
  }
  release();
 });
 on(band,'wheel',e=>{
  if(!expanded()||e.ctrlKey)return;
  e.preventDefault();swipe+=e.deltaX*.003;paddle-=e.deltaY*.035;
  if(reduce)redraw();
 },{passive:false});
 on(document,'keydown',e=>{
  if((!expanded()&&!band.contains(e.target))||e.altKey||e.ctrlKey||e.metaKey||e.target===chooser)return;
  const k=e.key.toLowerCase();
  if(k==='home'){e.preventDefault();visit(-1);return;}
  if(['arrowup','arrowdown','arrowleft','arrowright','a','d','s','w'].includes(k)){
   e.preventDefault();
   if(!held.has(k)){
    if(['a','arrowleft'].includes(k))swipe-=.067;
    if(['d','arrowright'].includes(k))swipe+=.067;
    if(['w','arrowup'].includes(k))paddle+=.48;
    if(['s','arrowdown'].includes(k))paddle-=.48;
   }
   held.add(k);if(reduce)redraw();
  }
 });
 on(document,'keyup',e=>held.delete(e.key.toLowerCase()));
 on(window,'blur',()=>{pan=null;held.clear();});
 ports.forEach((o,i)=>{
  o.node.setAttribute('role','button');o.node.setAttribute('aria-label','Sail to '+o.t);
  on(o.node,'keydown',e=>{if(e.key===' '){e.preventDefault();visit(i,true);}});
  on(o.node,'click',e=>{
   if(e.metaKey||e.ctrlKey)return;
   e.preventDefault();if(!block)visit(i,e.detail===0);
  });
 });
 function dispose(){
  events.abort();band.classList.remove('sailing-world','at-shore');
  [duck,help,back,sign,canvas,chooser,compass].forEach(n=>n.remove());
  for(const o of ports){o.node.removeAttribute('role');o.node.setAttribute('aria-label',o.t);o.node.removeAttribute('style');o.node.hidden=false;}
  setExpand(expanded()?'Exit lake':'Explore lake');fail();
 }
 on(canvas,'webglcontextlost',dispose);
 const key=(a,b)=>+(held.has(a)||held.has(b));
 function frame(w,h,t,dt,night,dusk,sun){
  if(!w||!h)return;
  const turn=key('d','arrowright')-key('a','arrowleft'),gas=key('w','arrowup')-key('s','arrowdown');
  if(reverse>0){
   if(turn||gas||swipe||paddle)reverse=0;
   const step=reduce?reverse:Math.min(reverse,dt*4.5,dt*reverse*9+.005);
   swipe+=step;reverse-=step;
  }
  if(turn||gas||swipe||paddle){manualApproach=gas>0||paddle>0;selected=-1;chooser.value='';focusSign=false;}
  const s=new Float32Array(wasm.memory.buffer,wasm.step(dt,w,h,+reduce,+expanded(),turn,gas,swipe,paddle),36);
  swipe=paddle=0;last=s;
  try{render(s,w,h,reduce?0:t,night,dusk,sun);}catch(e){console.warn(e);dispose();return;}
  const [cx,cy,cz,f,hz,bx,bz,size,yaw,zoom]=s;
  needle.style.transform='rotate('+(-yaw)+'rad)';
  duck.style.top=Math.round(h*s[11]+6)+'px';
  back.hidden=s[10]===-1;
  const instruction=expanded()?'W / S to move  ·  A / D to turn  ·  Drag to steer':'Drag to steer  ·  Select a project to visit';
  if(help.textContent!==instruction)help.textContent=instruction;
  help.hidden=zoom>.55;
  band.classList.toggle('at-shore',zoom>.65);
  const fx=s[13],fz=s[14];
  let visible=false,prev=[];
  ports.forEach((o,i)=>{
   const j=16+i*4,x=s[j],z=s[j+1],nx=s[j+2],nz=s[j+3],a=o.node;
   const dx=x-cx,dz=z-cz,d=fx*dx+fz*dz;
   const front=-dx*nx-dz*nz;
   const px=w*.5+(-fz*dx+fx*dz)*f/d;
   const py=h*hz+cy*f/d;
   const atDock=selected===i&&zoom>.76;
   a.hidden=atDock||front<2||d<2||d>88||px<0||px>w||zoom>.67;
   if(!a.hidden){
    const top=h*hz+(cy-[12.6,8,7,7.5,7.5][i])*f/d;
    const y=Math.max(expanded()?40:w<600?119:90,top-40);
    if(prev.some(other=>Math.abs(other-px)<108)){a.hidden=true;return;}
    prev.push(px);
    const width=clamp(17*f/d,94,w*.37);
    if(top<y+20||i===0)a.classList.add('low-label');else a.classList.remove('low-label');
    a.style.transform='translate3d('+(clamp(px,53,w-53)-width/2)+'px,'+y+'px,0)';
    a.style.width=width+'px';a.style.height=Math.max(40,py-y+18)+'px';
    a.style.pointerEvents='auto';a.classList.toggle('sailing',i===selected);
   }
   if(s[10]===-2&&!pan&&!turn&&!gas&&front>0&&Math.hypot(dx,dz)<s[15]+13&&Math.abs(px-w/2)<w*.21&&(-fx*nx-fz*nz)>.58){
    if(!held.size&&s[12]<.08&&manualApproach){
     manualApproach=false;requestAnimationFrame(()=>{if(selected<0&&!held.size&&!pan)visit(i);});
    }
   }
   if(!atDock)return;
   // The clickable sign shares the physical board's four projected corners.
   const xx=dx+nx*1.45+nz*.36,zz=dz+nz*1.45-nx*.36;
   const depth=fx*xx+fz*zz,skew=fx*nz-fz*nx;
   if(depth<1||front<0||-fx*nx-fz*nz<.82)return;
   const left=w*.5+(-fz*xx+fx*zz)*f/depth,top=h*hz+(cy-6.62)*f/depth;
   const scale=f/depth;
   if(shown!==i){
    shown=i;sign.href=o.href;
    heading.textContent=findings[i][0];body.textContent=findings[i][1];
   }
   visible=true;sign.hidden=false;
   sign.style.transformOrigin='0 0';
   sign.style.transform='matrix3d('+[-fx*nx-fz*nz+w*.5*skew/f,h*hz*skew/f,0,skew/f,0,1,0,0,0,0,1,0,left,top,0,1].join(',')+')';
   sign.style.width=9.28*scale+'px';sign.style.height=5.26*scale+'px';
   sign.style.fontSize=9.28*scale/20+'px';sign.style.opacity=clamp((zoom-.76)/.21,0,1);
   sign.style.pointerEvents=zoom>.91?'auto':'none';
   if(focusSign&&zoom>.97){focusSign=false;sign.focus({preventScroll:true});}
  });
  sign.hidden=!visible;
 }
 return {frame,next,expand(){held.clear();},busy:()=>!!(pan||held.size||swipe||paddle||manualApproach&&last?.[12]>.07),
  heading:()=>last?Math.atan2(Math.sin(last[8]-1.56),Math.cos(last[8]-1.56)):0,
  shift:()=>last?((last[8]-1.56)/Math.PI+.199+64)%2:.199};
};
})();
