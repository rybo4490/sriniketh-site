// Static indexed-by-range scenery and a moving survey robot. Right handed, metres, Y up.
using U=unsigned;
extern "C" float sinf(float),cosf(float),atan2f(float,float);
float sqrtf0(float x){return __builtin_sqrtf(x);}
float clamp(float v,float a,float b){return v<a?a:v>b?b:v;}
float mix(float a,float b,float t){return a+(b-a)*t;}
static U seed=11831;
float ran(){seed=1664525u*seed+1013904223u;return (seed>>8)*(1.f/16777216);}
struct V{
 float x,y,z;
 V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}
 V operator*(float f)const{return{x*f,y*f,z*f};}
};
V norm(V a){float l=sqrtf0(a.x*a.x+a.y*a.y+a.z*a.z);return a*(1/(l+.000001f));}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
struct Vertex{V p,n;float r,g,b,mat,u,v;};
static Vertex mesh[740000];
static int count,robot;
static float fac=1;
constexpr float PI=3.14159265f;
static V offset;
void vert(V p,V n,U c,float mat,float u=0,float v=0){
 if(count>=740000)__builtin_trap();
 mesh[count++]={p+offset,n,fac*((c>>16)&255)/255,fac*((c>>8)&255)/255,fac*(c&255)/255,mat,u,v};
}
void tri(V a,V b,V c,U color,float m=0){
 V n=norm(cross(b-a,c-a));vert(a,n,color,m);vert(b,n,color,m);vert(c,n,color,m);
}
void quad(V a,V b,V c,V d,U col,float mat=0){
 V n=norm(cross(b-a,c-a));
 vert(a,n,col,mat,0,0);vert(b,n,col,mat,1,0);vert(c,n,col,mat,1,1);
 vert(a,n,col,mat,0,0);vert(c,n,col,mat,1,1);vert(d,n,col,mat,0,1);
}
void box(float x,float y,float z,float w,float h,float d,U col,float m=0){
 float l=x-w/2,r=x+w/2,b=y,t=y+h,a=z-d/2,f=z+d/2;
 V A{l,b,f},B{r,b,f},C{r,t,f},D{l,t,f},E{l,b,a},F{r,b,a},G{r,t,a},H{l,t,a};
 quad(A,B,C,D,col,m);quad(B,F,G,C,col,m);quad(F,E,H,G,col,m);
 quad(E,A,D,H,col,m);quad(D,C,G,H,col,m);quad(A,E,F,B,col,m);
}
void beam(V a,V b,float w,U c,float m=0){
 V dir=norm(b-a),u=norm(cross(dir,dir.y*dir.y>.9f?V{1,0,0}:V{0,1,0}))*(w/2),v=cross(dir,u);
 for(int k=0;k<4;k++){
  quad(a+u-v,a+u+v,b+u+v,b+u-v,c,m);V t=u;u=v;v=t*-1;
 }
}
void oval(V p,V r,U col,float mat=0,int steps=12,int rings=7){
 V prev[40],nn[40];
 for(int j=0;j<=rings;j++){
  float a=PI*(float(j)/rings-.5f),h=sinf(a),w=cosf(a);V lp{},ln{},op{},on{};
  for(int k=0;k<=steps;k++){
   float t=2*PI*k/steps,x=w*cosf(t),z=w*sinf(t);
   V pt=p+V{x*r.x,h*r.y,z*r.z},n=norm({x/r.x,h/r.y,z/r.z});
   if(j&&k){
    vert(op,on,col,mat);vert(lp,ln,col,mat);vert(pt,n,col,mat);
    vert(op,on,col,mat);vert(pt,n,col,mat);vert(prev[k],nn[k],col,mat);
   }
   op=prev[k];on=nn[k];prev[k]=lp=pt;nn[k]=ln=n;
  }
 }
}
void fir(float x,float y,float z,float h){
 U colors[]={0x123935,0x204d41,0x315e51,0x193f35,0x2e5041};
 U col=colors[int(5*ran())];float rot=ran()*6;
 float tint=.7f+ran()*.48f;
 for(int layer=0;layer<4;layer++){
  float base=y+h*(.05f+.186f*layer),rad=h*(.21f-.036f*layer);
  V top{x,base+h*.397f,z},last{};
  for(int i=0;i<=7;i++){
   float a=i*2*PI/7+rot,t=rad*(.72f+ran()*.48f);
   V p{x+t*cosf(a),base-h*.092f*ran(),z+t*sinf(a)};
   fac=tint*(.86f+.2f*ran())*(.76f+.115f*layer);if(i)tri(top,p,last,col,1);last=p;
  }
 }
 fac=1;
}
constexpr U slate=0x293739, bronze=0xad7940,gold=0xf2b454,cream=0xe5d1ab,red=0xb63b30,glass=0x3c737d,wood=0x865331;
void house(float x,float z,float w,float h,float d,U walls,U roof){
 box(x,.14f,z,w,h,d,walls,2);float t=h+.16f,l=x-w*.55f,r=x+w*.55f,b=z-d*.57f,f=z+d*.57f;
 float ridge=t+w*.245f;
 quad({l,t,f},{x,ridge,f},{x,ridge,b},{l,t,b},roof,3);
 quad({x,ridge,f},{r,t,f},{r,t,b},{x,ridge,b},roof,3);
 tri({l,t,f},{r,t,f},{x,ridge,f},walls,2);
 for(int i=0;i<3;i++){
  float xx=x+(i-1)*w*.302f;
  box(xx,.4f,z+d*.5f,w*.16f,h*.62f,.06f,slate);
  box(xx,.53f,z+d*.5f+.04f,w*.118f,h*.49f,.04f,gold,4);
 }
}
void dock(float x,float z,float length,float width){
 int n=int(length/.26f);
 for(int i=0;i<n;i++){
  fac=.79f+ran()*.25f;box(x,.36f,z+.26f*i,width,.13f,.249f,0xb68454,2);
 }
 fac=1;
 for(int j=-1;j<=1;j+=2)for(float f=0;f<length;f+=1.65f){
  box(x+j*width*.46f,-.35f,z+f,.18f,1.17f,.18f,wood,2);box(x+j*width*.46f,.8f,z+f,.19f,.08f,.19f,cream);
 }
}
void lamp(float x,float z,float h){
 box(x,.28f,z,.08f,h,.08f,slate);box(x,h+.26f,z,.32f,.44f,.32f,0xffd884,5);box(x,h+.7f,z,.46f,.11f,.46f,slate);
}
void rect(float x,float y,float z,float w,float h,float tex){
 quad({x-w/2,y,z},{x+w/2,y,z},{x+w/2,y+h,z},{x-w/2,y+h,z},0xffffff,tex);
}
float coast(int i){return i==0?4:i==1?-2:i==2?0:i==3?-3:3;}
void port(int i){
 float cx=(i-2)*23,sz=coast(i);offset={cx,0,sz};
 box(0,-1,-6,20,1.52f,12,0x645948,2);box(0,.49f,-6,20,.15f,12,0x829057,1);
 for(int j=0;j<43;j++){
  float x=ran()*21-10.5f;
  oval({x,.12f,.05f+ran()*.41f},{.36f+ran()*.64f,.25f+ran()*.42f,.48f},j%2?0x776e5b:0x484e4b,1,6,4);
 }
 dock(-2,-.25f,5.6f,2.52f);dock(5,.11f,2.4f,9.6f);
 for(int n=0;n<2;n++){
  float x=1.45f+7.1f*n;
  box(x,.4f,1.1f,.24f,6.35f,.26f,slate,2);
  beam({x,.47f,-.55f},{x,3.72f,1.02f},.17f,bronze);
  lamp(-3.25f+n*2.5f,4.68f,1.96f);
 }
 box(5,1.18f,1.25f,9.68f,5.66f,.27f,0x392d20,2);
 box(5,1.26f,1.4f,9.50f,5.48f,.065f,bronze,3);
 rect(5,1.36f,1.45f,9.28f,5.26f,10+i);
 for(int j=-1;j<=1;j++){
  beam({5+j*3.f,6.8f,1.18f},{5+j*3.f,7.06f,1.9f},.08f,slate);
  box(5+j*3.f,6.90f,1.94f,.68f,.16f,.34f,slate);
  box(5+j*3.f,6.86f,1.95f,.54f,.07f,.23f,gold,5);
 }
 offset.x-=5;
 if(i==0){
  // Broadcast station, striped truss and a 1970s CRT.
  house(0,-3.5f,8,3.3f,5,0xa05238,slate);
  for(int j=0;j<9;j++){
   float y=1.2f*j+.45f,a=1.04f-j*.09f,b=a-.09f;
   for(int s=-1;s<=1;s+=2){
    beam({-3+s*a,y,-.4f},{-3+s*b,y+1.2f,-.4f},.135f,j%2?cream:red);
    beam({-3+s*a,y,-.4f},{-3-s*b,y+1.2f,-.4f},.064f,cream);
   }
  }
  box(-3,11.1f,-.4f,.08f,1.05f,.08f,slate);oval({-3,12.22f,-.4f},{.14f,.14f,.14f},0xff4235,5);
  box(1,.78f,-.48f,5.9f,4.12f,1.8f,0x7f452c,2);box(1,.97f,.46f,5.56f,3.75f,.08f,slate);
  rect(.52f,1.15f,.525f,4.23f,3.34f,20);
  for(int k=0;k<2;k++)oval({3.21f,3.98f-k*.81f,.55f},{.31f,.31f,.18f},bronze,3);
  for(int k=0;k<6;k++)box(3.22f,1.33f+k*.18f,.535f,.66f,.07f,.026f,bronze);
  for(int s=-1;s<=1;s+=2)beam({1,4.9f,-.45f},{1+s*1.8f,6.48f,-.4f},.042f,slate);
 }else if(i==1){
  // Stadium bowl, lit scoreboards, turf and four floodlight gantries.
  for(int j=0;j<36;j++){
   float a=2*PI*j/36,b=2*PI*(j+1)/36;
   V u{cosf(a),0,sinf(a)},v{cosf(b),0,sinf(b)},o{0,0,-5.4f};
   float h=3.38f-1.62f*u.z,k=3.38f-1.62f*v.z;
   quad(o+u*4.86f,o+v*4.86f,o+v*5.43f+V{0,k,0},o+u*5.43f+V{0,h,0},j%3==0?cream:0x853d35,2);
   quad(o+u*5.43f+V{0,h,0},o+v*5.43f+V{0,k,0},o+v*3.6f+V{0,1.2f,0},o+u*3.6f+V{0,1.2f,0},j%2?0xd28d50:0x31676a,2);
   beam(o+v*5.43f+V{0,k,0},o+u*5.43f+V{0,h,0},.12f,cream);
  }
  box(0,1,-5,5.6f,.3f,5.6f,0x489852);for(int x=-2;x<=2;x++)box(x,1.3f,-5,.06f,.02f,5.4f,cream);
  for(int j=-1;j<=1;j+=2)for(int k=0;k<2;k++){
   float x=j*(3.6f+k*.66f),z=-8+k*5;
   box(x,.5f,z,.15f,7.2f,.15f,slate);box(x,7.58f,z,1.72f,.98f,.25f,slate);
   for(int a=-2;a<=2;a++)for(int b=0;b<2;b++)box(x+a*.32f,7.7f+b*.4f,z+.16f,.25f,.27f,.12f,0xfff5d8,5);
  }
  box(0,2.9f,-6,5.76f,2.87f,.27f,slate);rect(0,3,-5.84f,5.5f,2.62f,21);
 }else if(i==2){
  // Verification gate, checkpoint kiosk and striped barrier.
  house(-3,-3.3f,3,3.4f,4,0xddd5ba,0x604f42);
  for(int s=-1;s<=1;s+=2)box(s*3,.46f,-2,.38f,6.88f,.42f,slate,3);
  box(0,6.75f,-2,7.8f,.48f,2,0x833637);
  box(0,3.48f,-1.41f,5.4f,3.22f,.34f,slate);
  rect(0,3.6f,-1.21f,5.14f,2.98f,22);
  for(int j=0;j<15;j++)box(-2.4f+j*.42f,1.67f,-.32f,.42f,.29f,.24f,j%2?cream:red);
  box(-2.6f,.42f,-.31f,.68f,1.58f,.65f,slate);box(-2.6f,2,-.31f,.42f,.26f,.42f,0xff5e32,5);
  for(int s=-1;s<=1;s+=2)for(int j=0;j<7;j++)box(3.44f*s,.5f,-.5f-j,.08f,1.83f,.09f,bronze);
 }else if(i==3||i==4){
  for(int j=-1;j<=1;j+=2)house(j*2.26f,-5.5f,4.6f,3.41f,4.3f,i==3?0xc87f60:0xeee5cf,i==3?0x844145:0x29646b);
  for(int j=0;j<(i==3?2:1);j++){
   float x=i==3?-1.86f+3.72f*j:0,w=i==3?3.53f:4.5f;
   box(x,.72f,-1.1f,w,6.52f,.56f,0x142129,3);
   rect(x,1.01f,-.80f,w-.32f,5.93f,i==3?23+j:25);
   box(x,6.73f,-.76f,.74f,.14f,.08f,0x111818);
  }
  if(i==4){
   box(3.35f,4,-4,1.02f,2.97f,.45f,0x219589,5);
   box(3.35f,5,-4,2.95f,.96f,.46f,0x219589,5);
  }
 }
 offset={};
}
// Conifer ridges, irregular littoral margins and small moorings.
void woods(){
 for(int j=0;j<3;j++){
  V prev{};
  for(int i=-92;i<=92;i++){
   float x=1.6f*i,h=(.6f+.34f*sinf(i*.16f+j*3)+.24f*cosf(i*.39f)+ran()*.17f)*(2.5f+3.1f*j);
   V p{x,h,-16-16*j+ran()*3};
   if(i>-92)quad({prev.x,-3,prev.z},{x,-3,p.z},p,prev,0x335342,1);
   for(int k=0;k<3;k++)fir(x+ran(),h-1,p.z+ran()*2,1.8f+ran()*4);
   prev=p;
  }
 }
}
// Wing roots, elbows and tips have distinct weights in the vertex pass.
void flock(){
 for(int i=0;i<8;i++){
  V p{-20+i*2.8f,15.6f+ran()*2,-9+ran()*3};
  for(int side=-1;side<=1;side+=2){
   V u{side*.64f,.25f,.18f},v{side*.53f,-.1f,-.15f},n{0,0,1};
   auto feather=[&](V q,float w){vert(p+q,n,0x212e33,7,w,float(i));};
   feather({},0);feather(u,1);feather(u+V{0,-.20f,0},1);
   feather({},0);feather(u+V{0,-.20f,0},1);feather({0,-.076f,0},0);
   feather(u,1);feather(u+v,2);feather(u+V{0,-.20f,0},1);
  }
 }
}
void bank(float x,float z){
 oval({x,-.6f,z},{9,2.4f,13},0x515646,1,16,7);
 for(int i=0;i<39;i++){
  float dx=ran()*12-6,dz=ran()*16-8;
  fir(x+dx,.3f,z+dz,3+ran()*8);
  float a=i*2*PI/39;
  oval({x+8*cosf(a),0,z+12*sinf(a)},{1.12f,.3f+ran(),1.6f},i%2?0x636257:0x454e48,1,7,4);
 }
}
void sailboat(float x,float z){
 int first=count;offset={x,0,z};
 oval({0,.15f,0},{2.5f,.42f,.88f},cream,3);
 oval({0,.075f,0},{2.51f,.29f,.9f},0x8e4129,3);
 box(0,.45f,0,.07f,5.75f,.07f,wood);
 tri({-.1f,6,0},{-.1f,.95f,0},{-2.32f,.95f,.15f},0xfaebc7);
 tri({.12f,5.32f,0},{2.1f,.84f,.1f},{.12f,.91f,0},0xd2834a);
 tri({0,6,0},{0,6.35f,0},{.82f,6.18f,0},red);offset={};
 for(int j=first;j<count;j++){mesh[j].u=x;mesh[j].v=z;mesh[j].mat=6;}

}
void shoal(float x,float z,int s){
 int begin=count;
 offset={x,0,z};
 for(int j=0;j<22;j++){
  float xx=ran()*5*s,zz=ran()*4;
  oval({xx,-.16f,zz},{.43f+ran(),.32f+ran()*.66f,.34f+ran()},j%3?0x6b6555:0x443e35,1,7,4);
 }
 for(int k=0;k<24;k++){
  float xx=ran()*6.6f*s-1.6f*s,zz=ran()*4;
  for(int j=0;j<10;j++){
   float h=.25f+ran()*1.25f;
   V b{xx+ran()*.46f,0,zz+ran()*.5f};
   tri(b,b+V{.08f,0,0},b+V{ran()*.61f-.3f,h,.13f},j%2?0x838244:0xb5964a,1);
   if(j==0)beam(b+V{0,h*.76f,0},b+V{.03f,h+.19f,0},.073f,0x7c4927);
  }
 }
 for(int j=begin;j<count;j++)mesh[j].mat=8;
 offset={};
}
void beacon(){
 offset={-61,0,13};
 oval({0,.28f,0},{5.5f,1.36f,5.8f},0x626352,1);
 for(int j=0;j<7;j++){
  float b=j*1.53f+1.5f,r=2.22f-.145f*j;
  for(int k=0;k<18;k++){
   float a=k*2*PI/18,c=(k+1)*2*PI/18;
   V u{cosf(a),0,sinf(a)},v{cosf(c),0,sinf(c)},lo{0,b,0},hi{0,b+1.53f,0};
   quad(lo+u*r,lo+v*r,hi+v*(r-.145f),hi+u*(r-.145f),j%3==1?red:cream,2);
  }
  if(j%2==0)box(0,b+.24f,r-.05f,.42f,.83f,.105f,slate);
 }
 box(0,12.18f,0,3.62f,.31f,3.62f,slate);
 box(0,12.49f,0,2.05f,1.83f,2.05f,0xffc764,5);
 for(int i=-1;i<2;i++)box(i,12.46f,1.06f,.106f,1.93f,.1f,slate);
 box(0,14.32f,0,2.83f,.26f,2.83f,slate);
 oval({0,14.52f,0},{1.45f,.88f,1.45f},red,3);
 box(0,15.37f,0,.091f,1.29f,.09f,slate);offset={};
}
void duck(){
 constexpr U shell=0xffce43,rim=0x172635,visor=0x09202c,light=0x80ffff;
 oval({0,.24f,-.12f},{1,.68f,1.28f},rim,3,32,16);
 oval({0,.36f,-.12f},{1.01f,.63f,1.28f},shell,3,36,16);
 oval({0,.85f,.11f},{.58f,.19f,.57f},rim,3,28,10);
 oval({0,1.47f,.14f},{.92f,.79f,.85f},shell,3,36,20);
 oval({0,1.52f,.62f},{.87f,.53f,.54f},0xa96924,3,36,20);
 oval({0,1.52f,.65f},{.85f,.5f,.54f},visor,3,36,20);
 for(int s=-1;s<=1;s+=2){
  oval({s*.35f,1.56f,1.137f},{.091f,.181f,.054f},light,5,16,9);
  oval({s*.88f,1.49f,.09f},{.14f,.29f,.28f},rim,3);
  oval({s*.98f,1.49f,.09f},{.075f,.2f,.2f},0xccdfe2,3);
  oval({s*.92f,.38f,-.12f},{.31f,.39f,.86f},0x394b50,3,24,12);
  oval({s*.98f,.44f,-.08f},{.266f,.33f,.8f},shell,3,24,12);
  for(int k=0;k<3;k++)box(s*(.87f+.057f*k),.29f,.65f-k*.06f,.033f,.18f,.055f,rim);
 }
 oval({0,1.028f,1.058f},{.49f,.138f,.45f},0xc95a18,3,26,10);
 oval({0,1.087f,1.081f},{.53f,.084f,.464f},0x633020,3,26,10);
 oval({0,1.145f,1.081f},{.545f,.137f,.49f},0xff8722,3,26,10);
 beam({-.45f,2,0},{-.65f,2.64f,0},.05f,rim,3);
 oval({-.65f,2.64f,0},{.117f,.117f,.117f},0xff4933,5);
 box(0,.32f,1.135f,.49f,.15f,.064f,rim);
 for(int i=-1;i<=1;i++)box(.13f*i,.36f,1.177f,.078f,.066f,.02f,light,5);
}
static float out[16],x,z,dx,dz,turn=1;
extern "C" {
Vertex *init(){
 count=0;seed=11831;offset={};woods();flock();
 for(int i=0;i<5;i++){
  port(i);
  for(int k=0;k<29;k++)fir((i-2)*23+ran()*19-9.5f,.51f,coast(i)-8.6f-ran()*3,2+ran()*6.7f);
 }
 for(int s=-1;s<=1;s+=2){
  for(int k=0;k<4;k++)bank(s*(64+k*3),k*17-4);
  sailboat(s*53,17);sailboat(s*34,6);
  shoal(22*s,53,s);shoal(39*s,32,s);
  for(int k=0;k<3;k++){
   float x=s*(15+k*11),z=22-k*3;
   oval({x,.05f,z},{.33f,.42f,.33f},0xa83b23,3,9,5);
   box(x,.29f,z,.14f,.48f,.14f,cream);box(x,.74f,z,.16f,.11f,.16f,gold,5);
  }
 }
 beacon();robot=count;duck();return mesh;
}
int split(){return robot;}
int total(){return count;}
float *step(float dt,float target,float distance,float w,float h,int snap,int full){
 // Track the boat in world space. Pull back in transit between separated docks.
 float travel=snap?0:clamp(__builtin_fabsf(target-x)/28,0,1);
 float wanted=distance+(1-distance)*travel*.67f;
 if(snap){x=target;z=distance;dx=dz=0;}
 for(int j=0;j<8;j++){
  float t=dt/8;
  dx+=((target-x)*33-11.4f*dx)*t;dz+=((wanted-z)*37-12.3f*dz)*t;
  x+=dx*t;z+=dz*t;
 }
 z=clamp(z,0,1.56f);int i=int(clamp(x/23+2.5f,0,4));
 float side=clamp((x-(i-2)*23)/11.5f,-1,1);
 float sz=mix(coast(i),4,side*side);
 float approach=clamp(z,0,1);
 float wide=clamp((w/h-.94f)*2.4f,0,1);
 float f=__builtin_fmaxf(w*.72f,h*.84f);
 float anchor=mix(.79f,.807f,wide);
 float horizon=mix(mix(.49f,.39f,wide),mix(.37f,.34f,wide),approach);
 // Fit the whole result board below the overlaid header and above the boat.
 float margin=full?.105f:clamp((w<600?118.f:84.f)/h,.148f,.29f);
 float minDepth=1.45f+((anchor-horizon)*5.35f+6.62f*f/h)/(anchor-margin);
 float nearScale=__builtin_fminf(w/mix(11.2f,22.f,wide),f/minDepth);
 float farScale=__builtin_fminf(__builtin_fmaxf(w/126,__builtin_fminf(w/68,8.f)),h/27);
 float cx=x+mix(5,0,wide)*(1-approach),cz=mix(sz+f/nearScale,f/farScale,approach)+(z-approach)*69;
 float bz=mix(sz+6.8f,cz*.53f,approach);

 float cy=(anchor-horizon)*h*(cz-bz)/f;
 float size=clamp(h*.162f,48,mix(76,112,wide))*(cz-bz)/(f*2.7f);
 out[0]=cx;out[1]=cy;out[2]=cz;out[3]=f;out[4]=horizon;out[5]=cx+clamp(dx*.025f,-2.2f,2.2f);
 out[6]=bz;out[7]=size;if(dx>1)turn=1;else if(dx<-1)turn=-1;
 float a=clamp(dx*.028f,-1.15f,1.15f);
 out[8]=mix(a,turn<0?-2.46f:2.05f,clamp(-dz*.92f,0,1));
 out[9]=z;out[10]=x;out[11]=anchor;out[12]=clamp(__builtin_fabsf(dz)+__builtin_fabsf(dx)*.08f,0,1);
 return out;
}
}
