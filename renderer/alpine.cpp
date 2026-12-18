// CPU rasterizer for the website. Four independently composited layers.
// No libc, WebGL, network, or scene assets required.
using U=unsigned;
static U image[2688*960];
static int W,H;
static float maxf(float a,float b){return a>b?a:b;}
static float absf(float a){return __builtin_fabsf(a);}
static float sat(float a){return a<0?0:a>1?1:a;}
static float mix(float a,float b,float f){return a+(b-a)*f;}
static float ease(float a,float b,float x){float t=sat((x-a)/(b-a));return t*t*(3-2*t);}
struct C {
 float r,g,b;
 C operator+(C o)const{return {r+o.r,g+o.g,b+o.b};}
 C operator*(float f)const{return {r*f,g*f,b*f};}
};
static C blend(C a,C b,float f){return a*(1-f)+b*f;}
static U pack(C a,float alpha=1){
 return U(sat(a.r/255)*255)|(U(sat(a.g/255)*255)<<8)|(U(sat(a.b/255)*255)<<16)|(U(sat(alpha)*255)<<24);
}
static U hash(U n){
 n^=n>>16;n*=0x7feb352d;n^=n>>15;n*=0x846ca68b;n^=n>>16;return n;
}
static float rand1(U n){return (hash(n)>>8)*(1.f/16777216);}
static U seed;
static float rnd(){return rand1(seed++);}
static float noise(float x,float y){
 int a=int(__builtin_floorf(x)),b=int(__builtin_floorf(y));float u=x-a,v=y-b;
 u*=u*(3-2*u);v*=v*(3-2*v);U p=U(a)+U(b)*17713u;
 return mix(mix(rand1(p),rand1(p+1),u),mix(rand1(p+17713),rand1(p+17714),u),v);
}
static float fbm(float x,float y,int oct=6,float fall=.53f){
 float n=0,w=.5f;
 for(int j=0;j<oct;j++){n+=(noise(x,y)-.5f)*w;float nx=1.68f*x+1.16f*y+28;y=1.68f*y-1.16f*x-19;x=nx;w*=fall;}
 return n;
}
static void pixel(int x,int y,C c){if(U(x)<U(W)&&U(y)<U(H))image[y*W+x]=pack(c);}
static void stroke(float x0,float y0,float x1,float y1,C c){
 int steps=int(maxf(absf(x0-x1),absf(y0-y1)))+1;
 for(int i=0;i<=steps;i++){float f=float(i)/steps;pixel(int(mix(x0,x1,f)),int(mix(y0,y1,f)),c);}
}
static void fir(float x,float y,float h,C col,float light){
 float tilt=(rnd()-.5f)*h*.09f,spread=.09f+rnd()*.11f;
 stroke(x,y,x+tilt,y-h,col*.78f);
 for(float z=.05f;z<.98f;z+=.85f/h){
  float r=spread*h*(z+0.09f),u=x+tilt*(1-z),v=y-h*(1-z);
  for(int side=-1;side<=1;side+=2){
   float l=r*(.18f+rnd()*.84f),end=u+side*l;
   C b=col*((.65f+.49f*rnd())*(side==1?light:1));
   stroke(u,v,end,v+l*.42f,b);
   if(h>26)for(int k=0;k<l*.72f;k++){
    float f=rnd();stroke(u+side*l*f,v+l*f*.42f,u+side*(l*f+1.3f),v+l*f*.42f-l*.17f*rnd(),b*(.72f+rnd()*.5f));
   }
  }
 }
}
static float profile[2688];
static void hills(int L,float night,float dusk,float cloud,float snow,float lightX){
 // Successive slabs of an eroded ridgeline. Each slab occludes those behind it.
 float ambient=1-.36f*cloud;float dir=lightX<.5f?-1:1;
 C fog=blend(blend({196,211,214},{251,172,121},dusk*.85f),{42,56,82},night);
 for(int x=0;x<W;x++){
  float u=float(x)/W,xx=(x-W*.5f)/H;
  float left=sat(1-absf(u-.244f)*4.2f),right=sat(1-absf(u-.755f)*5.8f);
  float edge=absf(u-.5f)*2;
  float scale=L==0?1:L==1?.73f:.48f;
  float peak=L==0?.235f*left+.175f*right+.05f*edge:L==1?.15f*edge+.055f*right:.15f*edge*edge;
  float f=fbm(xx*3.6f+L*7.9f,9+L*27,10,.57f);
  float silhouette=(L==0?.56f:L==1?.675f:.74f)-peak+scale*f*.255f;
  profile[x]=silhouette;
 }
 for(int x=0;x<W;x++){
  float u=float(x)/W,xx=(x-W*.5f)/H,y0=profile[x];
  float sunlight=ease(.47f,0,absf(lightX-u));
  int stop=int(.79f*H);
  for(int y=int(y0*H);y<stop;y++){
   if(y<0)continue;
   float v=float(y)/H;
   float grain=rnd()-.5f;
   float crest=mix(.244f,.755f,ease(.4f,.6f,u));
   float t=(u-crest)*W/H;
   float rockX=xx-(v-.30f)*mix(-.54f,.53f,ease(-.14f,.14f,t));
   float f=fbm(rockX*15+L*12,v*5,6,.54f);
   float cliff=fbm(rockX*55+f*4,v*12,5,.56f);
   float d=fbm(xx*29-v*14+f*2,v*9+9,5,.55f);
   float slope=ease(-.042f,.063f,(f+d*.35f+cliff*.46f+sat(t*5+.5f)*.17f-.085f)*dir+grain*.028f);

   float snowmask=ease(.015f,.095f,.482f-v+f*.29f+cliff*.19f-absf(d)*.17f+grain*.026f+snow*.28f);
   C rock=blend(C{46,65,86},blend({145,148,139},{221,151,98},dusk),slope*(1-cloud*.65f));
   C ice=blend({137,163,192},blend({255,249,230},{255,191,136},dusk),slope);
   C land=blend(rock,ice,snowmask)*(.96f+cliff*.23f);
   float p=fbm(xx*5+v*4,L*15+v*3,4);
   if(L>0){
    land=blend({20,45,52},{85,111,99},sat(p*1.6f+.43f+grain*.36f+d*.48f));
    if(L==2)land=land*.66f;
    land=blend(land,ice,snow*.29f);
   }
   land=blend(land,land*.16f+C{5,11,22},night);
   float haze=L==0?.15f+ease(.42f,.74f,v)*.77f:L==1?.21f+ease(.55f,.76f,v+p*.1f)*.42f:.045f+ease(.62f,.78f,v+p*.18f)*.17f;
   haze+=sunlight*.15f*(1-night)+.05f*cloud;
   pixel(x,y,blend(land,fog,sat(haze))*(ambient*(1+grain*.063f)));
  }
 }
 if(L==2)for(int i=0;i<W*2;i++){
  int x=int(rnd()*W);float q=absf(float(x)/W-.5f)*2;
  float h=H*(.004f+rnd()*.014f)*(1+q*q*2);
  fir(x,profile[x]*H+H*rnd()*.044f,h,blend({28,53,56},{7,16,23},night)*(.72f+.6f*rnd()),1.08f);
 }
}
static void clouds(float day,float dusk,float overcast){
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  float u=float(x)/W,v=float(y)/H;
  float a=fbm(5*u,6*v,7,.57f),b=fbm(12*u+.64f*a,17*v+1.2f*a,6,.55f);
  float mist=ease(.10f,.28f,v)*ease(.92f,.64f,v);
  float mass=a+.42f*b-.09f+overcast*.42f;
  float strength=ease(-.10f,.19f,mass)*(.42f+.46f*overcast);
  C bright=blend({252,251,242},{255,183,125},dusk),slate=blend({113,136,157},{62,76,91},overcast);
  C cloud=blend(bright,slate,sat(mass*1.48f+.64f*b+overcast*.26f));
  image[y*W+x]=pack(blend({67,79,104},cloud,day),strength*mix(mist,1,overcast*.78f)*(.4f+.6f*day));
 }
}
#include "harbors.h"
extern "C" U* render(int w,int h,int layer,float night,float dusk,float cloud,float snow,float sx){
 if(w<1||h<1||w>2688||h>960)return nullptr;
 W=w;H=h;seed=18493;
 if(layer==0)clouds(1-night,dusk,cloud);
 if(layer==1){
  for(int i=0;i<W*H;i++)image[i]=0;
  for(int j=0;j<3;j++)hills(j,night,dusk,cloud,snow,sx);
  C bank=blend({15,37,39},{4,10,16},night);
  for(int x=0;x<W;x++){
   float f=(noise(x*.012f,4)+.52f*noise(x*.08f,9));
   for(int y=int((.766f-.016f*f)*H);y<int(.78f*H);y++)pixel(x,y,bank*(.68f+rnd()*.8f));
   if(rnd()<.37f)fir(x,H*.769f,H*(.007f+rnd()*.054f)*f,bank*(.8f+.72f*rnd()),1.12f);
  }
 }
 if(layer==2){
  for(int i=0;i<W*H;i++)image[i]=0;
  for(int j=0;j<2;j++)for(int i=0;i<W/4;i++){
   float a=rnd();a=a*a;float x=j?W-W*a*.145f:W*a*.127f;
   float z=(1-a)*(1-a),h=(.026f+.365f*z)*(.26f+.82f*rnd())*H;
   fir(x,H*1.06f,h,blend({10,28,29},{3,8,12},night)*(.48f+.84f*rnd()),1.27f);
  }
 }
 if(layer==3)for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  float t=.48f+.16f*(rnd()-.5f)+.15f*fbm(x*.007f,y*.011f)+.035f*noise(x*.04f,y*2);
  image[y*W+x]=pack(C{255,255,255}*t);
 }
 if(layer==4){
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){
   float u=float(x)/W*2-1,v=float(y)/H*2-1,r2=u*u+v*v;
   float albedo=fbm(u*3+10,v*3+15,8,.54f);
   float mare=ease(-.06f,.01f,albedo);
   float rock=.72f+mare*.23f+fbm(u*24,v*24,5)*.27f;
   float limb=.74f+.26f*__builtin_sqrtf(maxf(0,1-r2));
   image[y*W+x]=pack(C{255,251,232}*(rock*limb),ease(1,.986f,r2));
  }
 }
 if(layer==5){
  for(int i=0;i<W*H;i++)image[i]=0;
  Port port;
  for(int i=0;i<5;i++)port.paint(i,night);
 }
 return image;
}
