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

void port(int i){
 offset={};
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
 offset={};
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
 constexpr U shell=0x3ab3f5,rim=0x172635,visor=0x09202c,light=0x80ffff;
 oval({0,.24f,-.12f},{1,.68f,1.28f},rim,3,32,16);
 oval({0,.36f,-.12f},{1.01f,.63f,1.28f},shell,3,36,16);
 oval({0,.85f,.11f},{.58f,.19f,.57f},rim,3,28,10);
 oval({0,1.47f,.14f},{.92f,.79f,.85f},shell,3,36,20);
 // Binocular lenses and orange paddle wheels on a blue shell.
 for(int s=-1;s<=1;s+=2){
  oval({s*.42f,1.56f,.79f},{.48f,.49f,.43f},rim,3,20,12);
  oval({s*.42f,1.56f,.96f},{.38f,.38f,.31f},visor,3,20,12);
  oval({s*.42f,1.56f,1.26f},{.095f,.16f,.044f},light,5);
  oval({s*1.06f,.21f,-.24f},{.185f,.51f,.59f},0xff7914,3,20,14);
  oval({s*1.2f,.21f,-.24f},{.08f,.28f,.32f},rim,3);
  oval({s*.88f,1.49f,.09f},{.14f,.29f,.28f},rim,3);
  oval({s*.98f,1.49f,.09f},{.075f,.2f,.2f},0xccdfe2,3);
  oval({s*.86f,.44f,-.12f},{.31f,.39f,.86f},0x394b50,3,24,12);
  oval({s*.92f,.51f,-.08f},{.266f,.33f,.8f},shell,3,24,12);
  for(int k=0;k<3;k++)box(s*(.87f+.057f*k),.29f,.65f-k*.06f,.033f,.18f,.055f,rim);
 }
 oval({0,1.028f,1.058f},{.49f,.138f,.45f},0xc95a18,3,26,10);
 oval({0,1.087f,1.081f},{.53f,.084f,.464f},0x633020,3,26,10);
 oval({0,1.145f,1.081f},{.545f,.137f,.49f},0xff8722,3,26,10);
 beam({-.45f,2,0},{-.65f,2.64f,0},.05f,rim,3);
 oval({-.65f,2.64f,0},{.117f,.117f,.117f},0xff4933,5);
 box(0,.32f,1.135f,.49f,.15f,.064f,rim);
 for(int i=-1;i<=1;i++)box(.13f*i,.36f,1.177f,.078f,.066f,.02f,light,5);

 // Backpack, instrument panel, radio and segmented battery gauge seen from astern.
 box(0,.14f,-1.09f,1.2f,.93f,.41f,0x112d42,3);
 box(0,.23f,-1.29f,1.02f,.77f,.14f,0x237bb9,3);
 box(0,.39f,-1.37f,.76f,.34f,.04f,0x102732);
 for(int i=0;i<4;i++)box(-.248f+.165f*i,.46f,-1.405f,.12f,.18f,.04f,i?0x43f6e2:0xff8c27,5);
 for(int s=-1;s<=1;s+=2){
  box(s*.515f,.33f,-1.35f,.086f,.65f,.062f,0xa1d6ed,3);
  box(.63f*s,.29f,-1.07f,.134f,.38f,.23f,0xf07526,3);
 }
 for(int i=-2;i<=2;i++)box(i*.11f,1.42f,-.704f+.015f*i*i,.051f,.18f,.027f,0x084d79);
}
// The centreline winds around an island. Polar coordinates make one continuous
// navigable loop, while boat motion and the chase camera use Cartesian metres.
constexpr float tau=PI*2;
float wrap(float a){return atan2f(sinf(a),cosf(a));}
float mid(float a){return 75-5*cosf(3*a)+2*sinf(5*a);}
float width(float a){return 18+1.6f*cosf(4*a);}
V radial(float a){return {sinf(a),0,cosf(a)};}
V river(float a,float across){return radial(a)*(mid(a)+across);}
float sites[]={.42f,.69f,2.44f,3.78f,5.56f};
float side(int i){return i%2?-1.f:1.f;}
V landing(int i){float a=sites[i];return river(a,side(i)*(width(a)-1.8f));}
V front(int i){return radial(sites[i]+(i==1?-.79f:i==0?.37f:0))*(-side(i));}
V right(V n){return {n.z,0,-n.x};}
void orient(int from,V center,V n){
 V u=right(n);
 auto rotate=[&](V a){return u*a.x+n*a.z+V{0,a.y,0};};
 for(int j=from;j<count;j++){
  Vertex &v=mesh[j];v.p=center+rotate(v.p);v.n=rotate(v.n);
 }
}
void crossing(float a){
 int start=count;
 for(int k=-1;k<=1;k+=2){
  for(int i=-1;i<=1;i+=2){
   float x=i*15.f,z=k*1.8f;
   box(x,-2,z,1.1f,15,1.05f,0x683729,2);
   box(x,12.9f,z,1.36f,.49f,1.36f,cream);
   box(x,-1,z,1.65f,5,1.7f,0x6d6960,1);
   beam({x,12.96f,z},{i*22.f,6.22f,z},.125f,slate);
  }
  for(int i=-15;i<15;i++){
   float y=8.15f+i*i*.021f,z=k*1.8f;
   beam({float(i),y,z},{i+1.f,8.15f+(i+1)*(i+1)*.021f,z},.117f,slate);
   box(i,6.42f,z,.061f,y-6.42f,.065f,slate);
  }
  box(0,6.3f,k*1.8f,48,.36f,.28f,0xab5330);
  box(0,7.18f,k*1.8f,48,.12f,.18f,wood);
 }
 box(0,6.15f,0,48,.18f,3.6f,wood);
 orient(start,river(a,0),right(radial(a)));
}
void valley(){
 constexpr int N=260;
 for(int k=-1;k<=1;k+=2){
  V prev[5];
  for(int j=0;j<=N;j++){
   float a=j*tau/N;
   bool pier=false;
   for(int i=0;i<5;i++)if(k==side(i)&&__builtin_fabsf(wrap(a-sites[i]))<.207f)pier=true;
   V edge=river(a,k*(width(a)+.46f*sinf(37*a)));
   V normal=radial(a)*float(k);
   V layer[]={edge+V{0,-1.2f,0},edge+V{0,.29f+.15f*cosf(a*31),0},
    edge+normal*4+V{0,pier?.4f:1.8f+1.1f*sinf(12*a),0},
    edge+normal*14+V{0,pier?1.5f:5+2.3f*sinf(18*a),0},
    edge+normal*34+V{0,7+3*sinf(8*a)+2*sinf(22*a),0}};
   for(int l=0;l<5;l++){
    if(j&&l)quad(prev[l-1],prev[l],layer[l],layer[l-1],l==1?0x675d4a:l==2?0x838251:l==3?0x445f3e:0x29483b,1);
   }
   for(int l=0;l<5;l++)prev[l]=layer[l];
   if(!pier){
    oval(edge,{1.15f+ran(),.2f+ran()*.64f,1.4f},j%2?0x786e5c:0x504f49,1,6,3);
    if(j%8==0){int start=count;offset={};house(0,-7,4,3+ran()*2,5,j%3?0xd6be90:0xb35738,slate);orient(start,edge,normal*-1);}
    else fir(layer[2].x,layer[2].y-.66f,layer[2].z,2+ran()*6);
   }
   for(int l=0;l<3;l++){
    float d=ran(),h=2.2f+ran()*6;V p=layer[3]*(1-d)+layer[4]*d;
    fir(p.x+ran(),p.y-1,p.z+ran(),h);
   }
  }
 }
 for(int i=0;i<5;i++){
  int start=count;port(i);orient(start,landing(i),front(i));
 }
 for(float a=.12f;a<tau;a+=.47f){
  int k=sinf(8*a)>0?1:-1;bool safe=true;
  for(int i=0;i<5;i++)if(__builtin_fabsf(wrap(sites[i]-a))<.24f&&k==side(i))safe=false;
  if(!safe)continue;
  int start=count;shoal(0,0,k);orient(start,river(a,k*(width(a)-1.5f)),radial(a)*float(-k));
 }
 for(float a=1.22f;a<tau;a+=1.38f){V p=river(a,11);sailboat(p.x,p.z);}
 int start=count;beacon();orient(start,river(1.19f,18),radial(1.19f)*-1);
 crossing(1.46f);crossing(4.86f);flock();
}
static float out[48],yaw,thrust,elapsed,duration,fromA,arc,fromR,fromYaw,fromZoom,zoom;
static V boat;
static int route;
constexpr float launch=1.56f;
extern "C" {
Vertex *init(){
 count=0;seed=11831;offset={};valley();robot=count;duck();
 boat=river(0,0);yaw=launch;route=-1;thrust=zoom=0;elapsed=duration=1;fromYaw=launch;
 for(int i=0;i<5;i++){
  V b=landing(i),n=front(i);
  out[16+4*i]=b.x;out[17+4*i]=b.z;out[18+4*i]=n.x;out[19+4*i]=n.z;
 }
 return mesh;
}
int split(){return robot;}
int total(){return count;}
void go(int i){
 route=i;fromA=atan2f(boat.x,boat.z);fromR=sqrtf0(boat.x*boat.x+boat.z*boat.z)-mid(fromA);
 fromYaw=yaw;fromZoom=zoom;elapsed=0;
 arc=wrap((i<0?0:sites[i])-fromA);
 duration=1.55f+__builtin_fabsf(arc)*1.22f;
}
float *step(float dt,float w,float h,int snap,int full,float turn,float advance,float swipe,float paddle){
 float wide=clamp((w/h-.91f)*2.45f,0,1);
 float f=__builtin_fmaxf(w*.58f,h*.735f);
 float anchor=mix(.786f,.797f,wide);
 float margin=full?.128f:clamp((w<600?119.f:84.f)/h,.15f,.29f);
 float nearH=.445f;
 float scale=__builtin_fminf(w/mix(10.55f,21.7f,wide),h*(nearH+(anchor-nearH)*.49f-margin)/6.62f);
 float depth=f/scale;
 float follow=depth*.49f,berth=1.45f+depth-follow;
 float offsetX=(1-wide)*5;
 if(turn||advance||swipe||paddle)route=-2;
 if(route!=-2){
  elapsed=snap?duration:clamp(elapsed+dt,0,duration);
  float t=elapsed/duration,u=t*t*(3-2*t),a=fromA+arc*u;
  float fade=clamp((t-.53f)*2.13f,0,1);fade=fade*fade*(3-2*fade);
  float first=clamp(t*3,0,1);first=first*first*(3-2*first);
  V target=river(0,0);float heading=launch;
  if(route>=0){
   V n=front(route);
   target=landing(route)+n*berth+right(n)*offsetX;
   heading=atan2f(-n.x,n.z);
  }
  float path=a+(arc>=0?PI/2:-PI/2);
  float cruise=clamp(__builtin_fabsf(arc)*1.6f,0,1);
  float turnIn=wrap(fromA+(arc>=0?PI/2:-PI/2)-fromYaw);
  float course=turnIn+arc*u;
  float turnOut=wrap(heading-fromYaw-turnIn-arc);
  float delta=course*first+turnOut*fade;
  yaw=fromYaw+(cruise>.5f?delta:wrap(heading-fromYaw)*u);
  float near= mix(u,fade,cruise);
  V pathPos=river(a,fromR*(1-first));
  boat=pathPos*(1-near)+target*near;
  zoom=mix(fromZoom,0,first)+(route<0?0:near);
  thrust=sinf(PI*t);
 }else{
  zoom=snap?0:mix(zoom,0,clamp(dt*5,0,1));
  yaw=wrap(yaw+turn*dt*1.82f+swipe);
  thrust=mix(thrust,advance,clamp(dt*8,0,1));
  V v{sinf(yaw),0,-cosf(yaw)};
  boat=boat+v*(thrust*dt*16+paddle);
  float a=atan2f(boat.x,boat.z),l=sqrtf0(boat.x*boat.x+boat.z*boat.z);
  float limit=width(a)-5;
  for(int i=0;i<5;i++)if(__builtin_fabsf(wrap(a-sites[i]))<.23f&&(l-mid(a))*side(i)>0)limit=width(a)-9;
  boat=river(a,clamp(l-mid(a),-limit,limit));
  for(int i=0;i<5;i++){
   V p=boat-landing(i),n=front(i);
   float x=p.x*n.z-p.z*n.x,z=p.x*n.x+p.z*n.z;
   if(__builtin_fabsf(x)<10.6f&&z<6.5f&&z>-9)boat=boat+n*(6.5f-z);
  }
 }
 V v{sinf(yaw),0,-cosf(yaw)};
 float dist=mix(10.5f,follow,zoom),hz=mix(.365f,nearH,zoom);
 V eye=boat-v*dist;
 // Retract the camera at the water's edge instead of clipping through the bank.
 for(int k=0;k<12;k++){
  float a=atan2f(eye.x,eye.z),r=sqrtf0(eye.x*eye.x+eye.z*eye.z);
  bool clear=__builtin_fabsf(r-mid(a))<width(a)-2;
  if(route==-2)for(int i=0;i<5;i++){
   V p=eye-landing(i),n=front(i);
   if(__builtin_fabsf(p.x*n.z-p.z*n.x)<11 && p.x*n.x+p.z*n.z<3 && p.x*n.x+p.z*n.z>-12)clear=false;
  }
  if(clear)break;
  dist*=.85f;eye=boat-v*dist;
 }
 out[0]=eye.x;out[1]=(anchor-hz)*h*dist/f;out[2]=eye.z;
 out[3]=f;out[4]=hz;out[5]=boat.x;out[6]=boat.z;
 out[7]=clamp(h*.185f,48,mix(85,138,wide))*dist/(f*2.68f);
 out[8]=yaw;out[9]=zoom;out[10]=route;out[11]=anchor;out[12]=__builtin_fabsf(thrust);
 out[13]=v.x;out[14]=v.z;out[15]=dist;
 return out;
}
}
