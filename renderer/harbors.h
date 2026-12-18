// Five independent quays. World coordinates in metres at four texels per metre.
struct Port {
 int bay;
 float night;
 float day;
 C color(C a){return a*(.98f-night*.7f)+C{1,5,11}*night;}
 void dot(float x,float y,C c){pixel(bay*480+240+int(4*x),310-int(4*y),c);}
 void line(float x,float y,float a,float b,C c,float w=.35f){
   int n=int(w*4);
   for(int i=-n/2;i<=n/2;i++){
    int X=bay*480+240,Y=310;
    stroke(X+x*4+i,Y-y*4,X+a*4+i,Y-b*4,c);
    stroke(X+x*4,Y-y*4+i,X+a*4,Y-b*4+i,c);
   }
 }
 void slab(float x,float y,float w,float h,C c,float grain=.10f){
  for(int j=0;j<int(h*4);j++){
   float band=.9f+.1f*(1-j/(h*4))+.025f*rnd();
   for(int i=0;i<int(w*4);i++)dot(x+i*.25f,y+j*.25f,c*(band+(rnd()-.5f)*grain));
  }
 }
 void disk(float x,float y,float w,float h,C c){
  for(int j=-int(h*4);j<int(h*4);j++){
   float k=w*__builtin_sqrtf(1-j*j/(16*h*h));
   line(x-k,y+j*.25f,x+k,y+j*.25f,c,.15f);
  }
 }
 C bulb(){return blend({203,193,154},{255,202,115},night)*(.88f+.23f*rnd());}
 void window(float x,float y,float w,float h){
  slab(x-.28f,y-.35f,w+.56f,h+.7f,color({41,36,34}));
  C glass=rnd()<.31f+night*.51f?bulb():color({72,104,118});
  slab(x,y,w,h,glass);slab(x,y-.2f,w,.35f,color({190,170,144}));
  if(w>=2){line(x+w*.5f,y,x+w*.5f,y+h,color({59,61,58}),.16f);line(x,y+h*.65f,x+w,y+h*.65f,color({44,48,47}),.16f);}
 }
 void block(float x,float y,int col,int stories,C c){
  float w=col*5,h=stories*6+2;
  slab(x,y,w,h,color(c));slab(x+w,y,4,h,color(c*.60f));
  for(int k=0;k<stories;k++)for(int j=0;j<col;j++)window(x+1.42f+5*j,y+2+6*k,2.2f,3.2f);
  slab(x-1,y+h-.5f,w+6,1.25f,color({46,52,55}));
  slab(x-1,y+h+.75f,w+6,.55f,color(c*1.35f));
 }
 void roof(float x,float y,float w,float h,C c){
  for(int i=0;i<h*4;i++){
   float k=w*.5f*(1-i/(4*h));
   line(x-k,y+i*.25f,x+k,y+i*.25f,color(c)*(.88f+rnd()*.2f),.15f);
  }
  line(x-w*.5f,y,x,y+h,color({201,183,154}),.55f);
  line(x,y+h,x+w*.5f,y,color({188,166,142}),.48f);
 }
 void paint(int index,float light){
  bay=index;night=light;day=1-night;
  C steel=color({78,84,85}),iron=color({41,47,46}),brick={160,85,61},stone={209,196,165};
  for(int i=0;i<640;i++){
   float x=(rnd()-.5f)*107;
   disk(x,rnd()*2.7f,1+rnd()*1.9f,.7f+rnd(),iron*(.55f+rnd()*.8f));
  }
  slab(-45,1,90,3,color({117,107,91}),.27f);slab(-46,4,92,.55f,color(stone));
  if(index==0){
   // Broadcast studio with a riveted, striped lattice mast and transmitter.
   block(-34,4,6,2,brick);block(1,4,5,1,stone);
   roof(-17,18,35,4,{78,71,65});
   for(int n=0;n<9;n++){
    float y=12+n*5,a=5.2f-n*.47f,b=a-.47f;
    C c=n%2?color({182,62,39}):color({231,223,204});
    for(int j=-1;j<=1;j+=2){line(14+j*a,y,14+j*b,y+5,c,.94f);line(14+j*a,y,14-j*b,y+5,c,.33f);}
    line(14-a,y,14+a,y,c,.4f);
   }
   line(14,57,14,66,steel,.75f);line(11,60,17,60,iron);
   disk(14,66,1,1,{255,86,49});line(14,54,-10,23,steel,.16f);line(14,54,39,4,steel,.16f);
   slab(-26,23,2,6,iron);slab(-28,27,7,1,steel);
  }else if(index==1){
   // Football stands, playing surface, roof trusses and banks of floodlights.
   disk(0,20,44,9,iron);slab(-42,10,84,9,steel);
   for(int i=0;i<11;i++)disk(0,22,43-i*1.28f,8-i*.47f,color(i%3==0?C{162,79,52}:stone));
   disk(0,20,29,3,color({69,132,87}));
   for(int j=-24;j<=24;j+=6)line(j,18,j+1,22,color(stone),.25f);
   for(int i=-39;i<=39;i+=3){
    float edge=i*i*.004f;slab(i,4+edge,2.4f,11+edge*.45f,color(stone)*(.65f+.37f*rnd()));
    window(i+.4f,5.5f+edge,1.42f,5.4f);
   }
   int lights[4]={-36,-22,22,36};for(int j:lights){
    int h=43-(absf(j)<30?6:0);line(j,21,j,h,steel,1);
    slab(j-4,h-2,8,4,iron);
    for(int n=-3;n<=3;n+=2)for(int m=-1;m<=1;m+=2)disk(j+n,h+m,.78f,.68f,blend({243,240,222},{255,239,180},night));
   }
  }else if(index==2){
   // Classical courthouse and lantern.
   block(-36,4,13,2,stone);block(-17,4,6,4,stone);
   slab(-12,26,24,8,iron);disk(0,34,12,10,color({81,116,109}));
   for(int i=-9;i<=9;i+=3)line(i,35,i*.45f,42,color({132,151,127}),.54f);
   slab(-13,33,26,1,color(stone));slab(-2.3f,43,4.6f,5,color(stone));
   window(-.8f,44,1.65f,3);roof(0,48,7,3,{63,87,84});line(0,51,0,55,steel);
   for(int i=-15;i<=15;i+=6){slab(i-1.35f,6,2.7f,16,color(stone));slab(i-2,21,4,1,color(stone));slab(i-2,6,4,1,color(stone));}
   slab(-20,22,40,2,color(stone));roof(0,24,41,8,{161,141,109});disk(0,27,1.5f,1.5f,iron);
   for(int i=0;i<4;i++)slab(-20+i,3+i,40-i*2,1,color(stone)*(.72f+i*.08f));
  }else if(index==3){
   // Lakeside pavilion, closely spaced copper roofs and café terrace.
   for(int j=-1;j<=1;j+=2){
    block(j*15-13,4,5,3,{188,139,103});roof(j*15,24,31,13,{111,52,52});
    disk(j*15,30,2.2f,2.2f,bulb());slab(j*15-12,12,25,1,iron);
    for(int k=-9;k<=9;k+=6)slab(j*15+k,4,.74f,8,color(stone));
   }
   for(int i=-40;i<=40;i++){
    float y=10+i*i*.006f;dot(i,y,iron);
    if(i%3==0)disk(i,y-.44f,.57f,.57f,{255,207,137});
   }
   for(int j=-1;j<=1;j+=2){line(j*40,4,j*40,22,steel,.8f);roof(j*34,9,14,4,{175,83,61});}
  }else{
   // Hospital with a glass curtain wall, entrance and rooftop medical sign.
   block(-32,4,12,2,stone);block(-24,17,7,3,{189,187,171});
   for(int j=0;j<5;j++){
    slab(4+j*3,5,2.7f,36,color({73,110,126})*(1.0f-.054f*j));
    for(int n=0;n<6;n++)line(4+j*3,n*6+5,7+j*3,n*6+5,steel,.3f);
   }
   slab(3,41,17,1.5f,iron);slab(-21,37,8,4,steel);slab(-14,4,24,4,iron);
   slab(-17,8,30,1.5f,color(stone));slab(-6,36,10,10,color({229,225,202}));
   C sign=blend({164,46,38},{255,105,76},night);slab(-2.25f,37,2.5f,8,sign);slab(-5,39.75f,8,2.5f,sign);
  }
  for(int j=-40;j<=40;j+=10){line(j,1,j,6,iron,.6f);disk(j,6,.6f,.6f,bulb());}
  for(int j=0;j<26;j++){
   float y=.5f-j*.31f,x=-3+j*.5f;
   slab(x-4,y,8,.28f,color({152,117,83})*(.8f+rnd()*.45f));
   if(j%5==0)for(int n=-1;n<=1;n+=2)slab(x+n*4,y-1,1,2.3f,iron);
  }
  slab(3,-8,18,1.7f,color({141,110,69}));line(21,-8,21,-2,iron,.63f);disk(21,-2,1,1,{255,203,110});
 }
};
