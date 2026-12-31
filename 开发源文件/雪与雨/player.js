// 由 开发源文件/build.cjs 生成，请在原始分层与手势脚本中修改。
// 合订页只取画卷和手势。标题、展卷、锦谱、存图和研习由 world.js 统一管理。
function createSeasonPlayer(host) {
  'use strict';
  const art = {"踏雪寻梅":["雪与雨/画面/踏雪寻梅·开卷.webp","雪与雨/画面/踏雪寻梅·成锦.webp"],"锦城听雨":["雪与雨/画面/锦城听雨·开卷.webp","雪与雨/画面/锦城听雨·成锦.webp","雪与雨/画面/锦江远城.webp","雪与雨/画面/雨檐织坊.webp"]};
  // 关节的局部旋转与父级相乘。脚底、树根和石头固定在卷面，檐下的挂件有自己的摆长。
const J={base:0,back:1,neck:2,rider:3,face:4,pole:5,cage:6,ear:7,tail:8,
 plum:9,tip:10,blossom:11,twig:12,pine:13,spruce:14,lBamboo:15,rBamboo:16,
 berries:17,fruit:18,reed:19,willow:20,wisp:21,willowR:22,lotus:23,
 chrys:24,hem:25,ribbon:26,awning:27,shoulder:28,tress:29,lamp:30,flag:31};
const joints=new Float32Array(4*Object.keys(J).length);
let breeze=0,squall=0,nod=0,breath=0,ramTap=-30,shakeAt=-30;
function joint(i,x,y,angle,dx=0,dy=0,parent=0){
 const a=cos(angle),b=sin(angle),u=x-x*a+y*b+dx,v=y-x*b-y*a+dy;
 const k=4*parent,pa=1+joints[k],pb=joints[k+1];
 joints[4*i]=pa*a-pb*b-1;joints[4*i+1]=pb*a+pa*b;
 joints[4*i+2]=pa*u-pb*v+joints[k+2];joints[4*i+3]=pb*u+pa*v+joints[k+3];
}
function posed(i,x,y){
 const k=i*4;
 return [(1+joints[k])*x-joints[k+1]*y+joints[k+2],joints[k+1]*x+(1+joints[k])*y+joints[k+3]]
}
// 一阵风先压弯迎风的叶尖，再越过冰湖。阵风之间留出静止的间隔。
const windWave=T=>sin(1.26*T+.21)+.36*sin(2.8*T+.3)+.21*cos(4.12*T);
const bellCurve=x=>exp(-x*x);
const gustAt=T=>Math.pow(.5+.5*sin(T*.93-.49+.35*sin(.34*T)),5);
const idleTime=()=>quiet?0:time;
function poseScene(T){
 if(quiet){joints.fill(0);breeze=squall=nod=breath=0;return}
 squall=gustAt(T);
 breeze=.62*windWave(T)+1.38*squall;
 if(rain){poseStreet(T);return}
 const start=time-ramTap,click=start<2.7?sin(start*4.7)*exp(-1.9*start):0;
 // 羊嗅雪、侧耳，眼睛与鼻息跟着头的转轴。骑者的重心跟随羊背，手和笼子再依次接在身体上。
 const sniff=bellCurve(((T+.73)%7.7-2.42)/.69);
 const follow=bellCurve(((T+.73)%7.7-3.38)/.38);
 nod=.96*sniff+.32*follow+.92*click;
 breath=sin(T*2.39)+.18*cos(T*4.78);
 joint(J.back,1126,646,.008*sin(1.5*T)-nod*.022,.72*sin(2.3*T),-2.35*breath+2.4*nod);
 joint(J.neck,1081,577,-.256*nod+.028*cos(2.67*T)+.049*sin(1.45*T),0,0,J.back);
 const lift=.5+.5*sin(T*1.23-.25),glance=bellCurve(((T+.32)%8.8-4.75)/1.46);
 joint(J.rider,1147,552,-.061*sin(1.64*T)+.032*nod-.062*glance,0,-.76*cos(2.67*T),J.back);
 joint(J.face,1141,478,.115*glance-.096*nod+.062*sin(2.61*T),0,-.86*lift,J.rider);
 joint(J.pole,1107,505,-.06*cos(T*2.28)+.037*lift,0,0,J.rider);
 joint(J.cage,1210,467,.11*sin(T*2.61+.6)+.097*breeze+.035*sin(T*4.55),0,0,J.pole);
 joint(J.ear,1042,539,.28*sin(T*17)*bellCurve((T%3.83-1.17)/.29),0,0,J.neck);
 joint(J.tail,1194,562,.17*sin(T*13)*bellCurve((T%5.5-3.93)/.56),0,0,J.back);
 const shake=time-shakeAt,shiver=shake>=0?exp(-2.3*shake)*sin(shake*15):0;
 // 主枝有重量，末梢比主干多摆一拍。积雪滑动时，花枝会略向上回弹。
 joint(J.plum,385,329,.0031*breeze+.009*shiver);
 joint(J.tip,549,249,.019*windWave(T-.37)+.024*squall-.068*shiver,0,0,J.plum);
 joint(J.blossom,628,232,.0052*windWave(T-.61)+.01*squall+.025*shiver,0,0,J.plum);
 joint(J.twig,387,463,.045*breeze+.036*shiver);
 joint(J.pine,1373,337,.019*windWave(T-.72)+.011*squall);
 joint(J.spruce,1112,434,.042*breeze);
 joint(J.lBamboo,201,613,.069*windWave(T)+.083*squall);
 joint(J.rBamboo,1460,617,.068*windWave(T-.59)+.082*gustAt(T-.54));
 joint(J.berries,214,691,.061*breeze);
 joint(J.fruit,1430,696,.059*windWave(T-.69)+.08*gustAt(T-.57));
 joint(J.reed,913,702,.121*windWave(T-.39)+.093*squall)
}
// 每个顶点至多由两根骨骼控制。在颈肩、脚踝和枝杈的接缝上平滑过渡。
function skin(id,x,y){
 const solo=i=>[i,i,0],mix=(i,j,w)=>[i,j,smooth(w)],base=(i,w)=>mix(0,i,w);
 switch(id){
  case '骑羊太子':{
   if(y>617)return base(J.back,(669-y)/52);
   if(x<1090&&y>477||x<1101&&y>524){
    if(y>527&&y<551&&x>1040&&x<1060)return mix(J.neck,J.ear,Math.min((1059-x)/7,(x-1040)/5,(551-y)/8,(y-527)/9));
    return mix(J.back,J.neck,Math.min((1101-x)/24,(604-y)/40));
   }
   if(x>1185&&y>563)return mix(J.back,J.tail,(x-1199)/23);
   if(x>1185&&y<538)return y>466?mix(J.pole,J.cage,(y-466)/12):solo(J.pole);
   if(x>1161&&y<490)return mix(J.rider,J.pole,(x-1161)/19);
   if(y<486&&x<1166)return mix(J.rider,J.face,(485-y)/15);
   if(x<1124&&y<521)return mix(J.rider,J.pole,(1124-x)/15);
   return mix(J.back,J.rider,(563-y)/43);
  }
  case '梅枝':
   if(x>678&&y>173)return mix(J.plum,J.blossom,Math.min((x-678)/157,(y-173)/65));
   if(y<232)return mix(J.plum,J.tip,(231-y)/135);
   return base(J.plum,(367-y)/73);
  case '低枝':return base(J.twig,(x-390)/54);
  case '亭后松':return base(J.pine,(322-y)/109);
  case '小松':return base(J.spruce,(438-y)/55);
  case '左竹':return base(J.lBamboo,(598-y)/94);
  case '右竹':return base(J.rBamboo,(589-y)/78);
  case '南天竹':return base(J.berries,Math.min((694-y)/67,(325-x)/84));
  case '红果':return base(J.fruit,Math.min((696-y)/77,(x-1332)/47));
  case '雪坡':return base(J.reed,Math.min((975-x)/42,(700-y)/39));
  default:return rain?streetSkin(id,x,y):[0,0,0];
 }
}
function skinSize(id){
 return id==='骑羊太子'||id==='持伞人'?4:
 ['柳梢','梅枝','低枝','亭后松','小松','左竹','右竹','南天竹','红果','雪坡','灯前荷叶','菊花','织坊'].includes(id)?16:0
}

// Canvas 2D 下对人物和压在卷边的小幅花木做逐像素反向投影，沿用同一套骨骼。
// 轮廓外保留活动余量，羊低头、笼子摆动时仍能命中原来的图素，蹄子不跟羊背平移。
function posedCanvas(id,box,tiles){
 const [l,a,r,b]=box,w=r-l,h=b-a,size=w*h;
 const bind=new Uint8Array(size*3),surface=sprite(w,h,()=>{}),ctx=surface.getContext('2d');
 const frames=tiles.map(s=>s.getContext('2d').getImageData(0,0,w,h).data);
 const [opening,finish]=frames,frame=ctx.createImageData(w,h);
 for(let y=0,j=0;y<h;y++)for(let x=0;x<w;x++,j+=3){
  const [p,q,k]=skin(id,l+x,a+y);
  bind[j]=p*4;bind[j+1]=q*4;bind[j+2]=Math.round(k*255)
 }
 return t=>{
  const out=frame.data;
  out.fill(0);
  for(let y=0,j=0,f=0;y<h;y++)for(let x=0;x<w;x++,j+=3,f+=4){
   const p=bind[j],q=bind[j+1],u=bind[j+2]/255,v=1-u;
   const dx=joints[p+2]*v+joints[q+2]*u,dy=joints[p+3]*v+joints[q+3]*u;
   const C=1+joints[p]*v+joints[q]*u,S=joints[p+1]*v+joints[q+1]*u;
   const X=x+l-dx,Y=y+a-dy,den=C*C+S*S;
   const sx=Math.round((C*X+S*Y)/den)-l,sy=Math.round((C*Y-S*X)/den)-a;
   if(sx<0||sx>=w||sy<0||sy>=h)continue;
   const k=4*(sy*w+sx);
   if(opening[k+3]+finish[k+3]===0)continue;
   for(let i=0;i<4;i++)out[f+i]=opening[k+i]*(1-t)+finish[k+i]*t
  }
  ctx.putImageData(frame,0,0);
  return surface
 }
}
// 简化投影也让树梢有独立的支点。
function flatMotion(id,l,a,r,b){
 const x=(l+r)/2,y=a+(b-a)*.31;
 const [i,j,w]=skin(id,x,y),bone=w>.45?j:i;
 const jointId=id==='梅枝'?J.plum:id==='柳梢'?J.willow:bone;
 if(!jointId)return;
 const [u,v]=posed(jointId,x,y),s=joints[jointId*4+1];
 flat.translate(uprightX(u,v,id),stageY(v));
 flat.rotate(s);flat.translate(-uprightX(x,y,id),-stageY(y));
}
function poseStreet(T){
 const breezeL=.71*windWave(T-.46)+squall,side=gust-.17;
 joint(J.willow,287,377,-.018*breeze-.047*side);
 joint(J.wisp,248,204,.076*breeze+.136*side,0,0,J.willow);
 joint(J.willowR,423,236,.082*breezeL+.119*side,0,0,J.willow);
 joint(J.lotus,286,682,-.046*breeze-.072*gust);
 joint(J.chrys,1390,601,-.044*breezeL-.052*gust);
 joint(J.shoulder,909,492,.011*cos(T*1.57),0,1.65*sin(1.62*T));
 joint(J.tress,922,390,.064*sin(T*1.58)+.032*sin(T*.77),0,0,J.shoulder);
 joint(J.ribbon,931,373,.18*breezeL+.14*gust,0,0,J.tress);
 joint(J.hem,932,436,-.029*windWave(T-.75)+.024*gust);
 joint(J.awning,1291,290,-.017*breezeL+.019*gust);
 joint(J.flag,1406,271,-.024*windWave(T-.92)+.024*gust);
 joint(J.lamp,1046,298,.057*breeze+.06*gust)
}
function streetSkin(id,x,y){
 const mix=(a,b,k)=>[a,b,smooth(k)],base=(i,k)=>mix(0,i,k);
 switch(id){
  case '柳梢':{
   const droop=(y-178-Math.abs(x-305)*.24)/124;
   if(x>342)return mix(J.willow,J.willowR,Math.min((x-342)/70,droop+.07));
   return mix(J.willow,J.wisp,Math.max((274-x)/95,Math.min((x-244)/80,droop)))
  }
  case '灯前荷叶':return base(J.lotus,Math.min((661-y)/100,(x-156)/67,(355-x)/62));
  case '菊花':return base(J.chrys,Math.min((592-y)/95,(1454-x)/57));
  case '持伞人':
   if(y<381&&x<941)return mix(J.shoulder,J.tress,(388-y)/14);
   if(x>934&&y<438)return mix(J.shoulder,J.ribbon,(x-934)/15);
   if(y<492)return base(J.shoulder,Math.min((x-879)/26,(492-y)/48));
   if(x>936)return base(J.hem,Math.min((x-936)/35,(613-y)/34,(y-490)/47));
   break;
  case '织坊':
   if(x>1228&&x<1436)return base(x>1356?J.flag:J.awning,Math.min((y-297)/147,(522-y)/28,(1438-x)/25,(x-1228)/23));
   if(x<1100)return base(J.lamp,Math.min((y-285)/28,(389-y)/37,(x-1020)/26,(1100-x)/20));
 }
 return [0,0,0]
}

'use strict';
const silk=[SNOW_PHOTO, RAIN_PHOTO], $=id=>document.getElementById(id),cv=host?.canvas||$('view'),W=1672,H=941;
const layer=()=>Object.assign(document.createElement('canvas'),{width:W,height:H}), fx=layer();
let c=fx.getContext('2d');
const gl=cv.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true}),flat=gl?null:cv.getContext('2d');
const names=['踏雪寻梅','锦城听雨'], clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=t=>(t=clamp(t),t*t*(3-2*t)),{sin,cos,PI,hypot,exp}=Math;
// 默认遵循设备设置，带 motion=on 的动态预览可显式选择完整动作。
const motionMode=new URLSearchParams(location.search).get('motion');
const quiet=motionMode==='off'||(motionMode!=='on'&&matchMedia('(prefers-reduced-motion:reduce)').matches);
let rain=false,pics=[],ready=false,loadId=0,theta=0,target=0,pitchView=0,pitchGoal=0,time=0,age=-1,done=false,events=[],drag=null,hints=0,gesture=0,active=0,phase=0;
let lamp=1,lit=true,gust=0,weather=0,dye=-1,flash=0;
const VS=`#version 300 es
in vec3 point;
in vec2 coord;
in vec3 bones;
uniform vec4 joints[${Object.keys(J).length}];
vec2 moveBy(vec4 joint,vec2 p){return mat2(joint.x,joint.y,-joint.y,joint.x)*p+joint.zw;}
out vec2 uv;
uniform float angle,elevation,rise,mode;
void main(){
 uv=coord;
 // 相机的中心在绢面中间。卷面按同一平面旋转，所有景片绕自己的足线折起。
 const float sa=.36,ca=.9329523;
 vec2 p=coord*vec2(1672.,941.);
 vec4 bone=mix(joints[int(bones.x)],joints[int(bones.y)],bones.z);
 vec2 motion=moveBy(bone,p)*(mode>.5?vec2(.796,.825):vec2(.873,.94));
 float side=point.x-836.+motion.x,floorY=point.z-617.;
 float depth=floorY/sa;
 float height=(point.z-point.y-motion.y)/ca;
 float yaw=angle*1.37;
 float xx=side*cos(yaw)+depth*sin(yaw);
 float zz=depth*cos(yaw)-side*sin(yaw);
 float pitch=asin(sa)+elevation*1.4;
 float yy=617.+zz*sin(pitch)-height*cos(pitch)-angle*angle*1150.-max(elevation,0.)*335.;
 // 展开时同一接缝只投影一次；先铺地面，再升起卷面以上的部分。
 yy+=(1.-rise)*min(0.,yy-556.)*(-.81);
 if(mode<.5)xx=-xx;
 gl_Position=vec4(xx/836.,1.-yy/470.5,0.,1.);
}`;
const FS=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 outColor;
uniform sampler2D a,b,fx,cuts,frameTex,propTex,shopTex,quayTex;
uniform int plane;
uniform float reveal;
uniform vec4 box;
uniform vec2 landing;
uniform vec3 ink;
uniform float mode,t,clockTime,lamp,weather,flash,stone,well,wet,strokeX,strokeY;
float disk(vec2 p,vec2 center,vec2 size){return 1.-smoothstep(.5,1.,length((p-center)/size));}
float sat(float x){return clamp(x,0.,1.);}
float noise(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
void main(){
 if(plane==0){outColor=texture(frameTex,uv);return;}
 if(plane==3){outColor=texture(propTex,uv);outColor.a*=reveal;return;}
 if(plane==2){outColor=texture(fx,uv);outColor.a*=reveal;return;}
 vec4 mask=vec4(1.);
 vec2 src=uv*vec2(1672.,941.);
 if(plane==7){
  vec4 dock=texture(quayTex,vec2(uv.x,(src.y-375.)/124.));
  dock.rgb*=vec3(1.+.21*t,.98+.21*t,1.+.08*t);
  dock.rgb+=vec3(.22,.115,.00)*well*disk(src,vec2(656.,429.),vec2(200.,86.));
  outColor=vec4(dock.rgb,dock.a*reveal);return;
 }
 if(plane==6){
  // 低檐织坊有独立的轮廓、屋瓦和灯影。染后的金线只沿瓦口和承重木构走。
  vec2 st=(src-vec2(970.,78.))/vec2(539.,510.);
  vec4 shop=texture(shopTex,st);
  if(shop.a<.01)discard;
  float x=src.x,y=src.y;
  float silk=smoothstep(1213.,1237.,x)*(1.-smoothstep(1421.,1434.,x))*smoothstep(255.,285.,y);
  float roof=1.-smoothstep(270.,294.,y+(x-977.)*.177);
  float amber=smoothstep(.08,.43,shop.r-shop.b*.62);
  float litRoom=(1.-silk*.85)*amber;
  float weave=smoothstep(.48,.90,t);
  vec3 col=shop.rgb*vec3(.87,.94,1.04);
  col+=vec3(.15,.064,.008)*litRoom*lamp*(.77+.22*sin(3.71*clockTime)+.18*cos(clockTime*5.2));
  col*=1.-(1.-lamp)*litRoom*vec3(.83,.72,.49);
  float gleam=smoothstep(.031,.21,length(fwidth(col)));
  col+=vec3(.38,.23,.047)*weave*gleam*(.08+.47*roof+.24*silk);
  col+=vec3(.055,.12,.14)*roof*(.5+.36*sin(y*.056+x*.061+clockTime*1.71))*shop.b;
  col+=flash*vec3(.14,.22,.29);
  outColor=vec4(col,shop.a*reveal);return;
 }
 if(plane==1)mask=texture(cuts,(src-box.xy)/box.zw);
 else if(plane==4){
  // 远岭从山口向两侧延伸，补足花木、院墙后的景深。
  float x=src.x,y=src.y;
  {
   float sun=smoothstep(.58,.87,t);
   vec2 q=vec2(836.+(x-836.)*.86,y);
   if(q.x>1023.)q.x=2046.-q.x;
   if(q.x<537.)q.x=1074.-q.x;
   vec2 st=vec2(q.x,clamp(q.y,338.,481.))/vec2(1672.,941.);
   vec3 col=mix(texture(a,st).rgb*vec3(.84,.945,1.08),texture(b,st).rgb,sun);
   float fade=smoothstep(389.,406.,y)*smoothstep(174.,265.,min(x,1672.-x))*(1.-smoothstep(481.,499.,y));
   fade*=smoothstep(160.,230.,min(x,1672.-x)+(433.-y)*1.4);
   outColor=vec4(col,fade*reveal);return;
  }
 }else if(plane==5){
  float y=src.y;
  float band=mode>.5 ? 232.:285.;
  float u=abs(2.*fract((src.x-417.)/(2.*band))-1.);
  float sx=mode>.5?688.+u*127.:554.+u*121.;
  vec2 st=vec2(sx,clamp(y,mode>.5?486.:489.,mode>.5?704.:641.))/vec2(1672.,941.);
  vec3 col=mix(texture(a,st).rgb,texture(b,st).rgb,smoothstep(.42,.9,t));
  float edge=min(src.x,1672.-src.x);
  float inset=mode>.5?228.-(y-358.)*.272:218.-(y-400.)*.358;
  float fade=smoothstep(inset+1.,inset+5.,edge)*smoothstep(mode>.5?449.:469.,mode>.5?468.:483.,y);
  if(mode<.5)col*=vec3(.74,.885,1.);
  outColor=vec4(col,fade*reveal);return;
 }
 if(max(mask.r,mask.g)<.005)discard;
 vec2 sampleUV=uv;
 if(plane==1){
  ivec2 pixel=clamp(ivec2(src-box.xy),ivec2(0),ivec2(box.zw)-1);
  vec2 shift=texelFetch(cuts,pixel,0).ba*255.-128.;
  sampleUV+=shift/vec2(1672.,941.);
 }
 vec2 p=sampleUV*vec2(1672.,941.);
 float x=p.x,y=p.y,edge=min(x,1672.-x);
 vec3 first=texture(a,sampleUV).rgb,second=texture(b,sampleUV).rgb;
 float n=noise(floor(p*0.5)),g=0.,delay=0.,span=.24;
 float water=0.;
 if(mode<.5){
  float along=length((p-landing)*vec2(1.,1.23));
  float tree=.181+.321*min(1.24,along/789.)+.014*sin(y*.066+x*.017);
  float sky=.545+.15*length((p-vec2(842.,372.))*vec2(1.,1.2))/950.;
  float crown=(1.-smoothstep(1000.,1150.,x))*(1.-smoothstep(292.,360.,y))+(1.-smoothstep(410.,548.,x))*smoothstep(292.,360.,y);
  delay=mix(sky,tree,sat(crown));
  span=.16;
  water=smoothstep(480.,526.,y)*(1.-smoothstep(638.,703.,y))*smoothstep(385.,580.,x)*(1.-smoothstep(958.,1016.,x));
  delay=mix(delay,.684+.11*sat((y-480.)/200.)+.022*fract(y*.125),water);
 }else{

  float user=1.-smoothstep(40.,72.,abs(x-920.));
  float spread=sat((y-438.)/270.);
  float river=smoothstep(424.,488.,y)*smoothstep(410.-spread*102.,525.-spread*67.,x)*(1.-smoothstep(706.+spread*529.,793.+spread*577.,x));
  water=river*(1.-smoothstep(690.,708.,y))*(1.-user*(1.-smoothstep(600.,628.,y)));
  float lane=.176+.32*(1.-spread)+.11*abs(x-720.)/610.+.038*fract(x*.235);
  float nearGate=sat(length((p-vec2(620.,417.))*vec2(1.,1.4))/853.);
  float home=.482+.238*nearGate+.024*sin(sampleUV.y*21.+x*.02);
  delay=mix(home,lane,river);
  span=.17;
  if(water>.002){
    vec2 dr=(p-vec2(strokeX,strokeY))*vec2(1.,4.4);
    float radial=length(dr)-wet*215.;
    float kick=1.95*exp(-abs(radial)*.016)*sin(radial*.16)*(1.-sat(wet/1.63));
    float swell=(.47+.37*weather+.22*well)*sin(y*.55+clockTime*3.9+.45*sin(x*.204))+.24*sin(2.1*y+clockTime*2.2);
    vec2 duv=vec2(.00071*swell,.00074*swell+.0023*kick)*water;
    first=texture(a,sampleUV+duv).rgb;second=texture(b,sampleUV+duv).rgb;
    second+=.1*abs(kick)*vec3(.98,.8,.44);
    first+=.13*abs(kick)*vec3(.7,.87,1.);
  }
 }
 float k=smoothstep(delay,delay+span,t+.018*(n-.5));
 if(t>=.999)k=1.;
 if(t<=0.)k=0.;
 vec3 col=mix(first,second,k);
 float h=sin(81.*sampleUV.x+sin(y*.51)+clockTime*2.1)+sin(71.*sampleUV.y+x*.18-clockTime*2.8);
 col+=vec3(1.,.86,.63)*water*(.046*h*max(0.,col.r+col.b-.65)+.13*(1.-abs(2.*k-1.))*n);

 if(mode<.5){
   float room=disk(p,vec2(1375.,295.),vec2(124.,78.));
   float bulb=smoothstep(.15,.49,col.r-.52*col.b);
   col=mix(col,col*vec3(.24,.34,.54),room*bulb*(1.-lamp));
   col+=room*bulb*lamp*vec3(.064,.035,.004)*(sin(4.3*clockTime)+.63*cos(7.1*clockTime));
   float cold=(1.-k)*smoothstep(.1,.8,col.b);
   col*=mix(vec3(1.),vec3(.84,.945,1.08),cold);
   float day=disk(p,vec2(843.,368.),vec2(270.,153.));
   col+=k*day*vec3(.052,.03,.007);
 }else{
   float town=disk(p,vec2(800.,363.),vec2(850.,501.));
   col*=mix(vec3(1.),vec3(.72,.944,1.076),smoothstep(.0,.19,col.b-col.r*.74)*town);
   float lampzone=disk(p,vec2(1266.,244.),vec2(343.,272.))*(1.-.73*disk(p,vec2(1314.,410.),vec2(147.,159.)));
   col*=1.-(1.-lamp)*lampzone*smoothstep(.095,.36,col.r-col.b*.48)*vec3(.865,.797,.58);
   col*=1.-(1.-stone)*disk(p,vec2(365.,509.),vec2(77.,62.))*smoothstep(.14,.46,col.r-col.b*.4)*vec3(.91,.83,.65);
   col*=1.-(1.-lamp)*water*disk(p,vec2(1097.,618.),vec2(217.,110.))*vec3(.45,.36,.24);
   float shine=disk(p,vec2(614.,405.),vec2(138.,134.));
   col+=well*(shine*vec3(.43,.32,.14)+water*disk(p,vec2(671.,503.),vec2(121.,206.))*vec3(.29,.2,.08));
   if(water>0.){
     float ripples=sin(y*.45+.8*sin(x*.064)+clockTime*2.1)+.45*sin(y*1.1-x*.023+clockTime);
     float pool=disk(p,vec2(874.+ripples*16.,675.),vec2(229.,72.));
     col+=ink*water*(.027+pool*(.127+.052*ripples+.059*n));
   }
   col+=town*vec3(.27,.36,.46)*flash*(1.-smoothstep(509.,695.,y));
   col+=vec3(1.,.81,.44)*water*(1.-smoothstep(.0,.096,abs((t-delay)-.063)))*(.158+.148*n);

   float outside=(1.-smoothstep(0.,23.,edge-184.+(y-359.)*.26))*smoothstep(292.,367.,y);
   col=mix(col,first,outside);
 }
 if(plane==1){
   float shade=mode>.5 ? disk(p,vec2(924.,617.),vec2(85.,10.))*.42 + disk(p,vec2(372.,592.),vec2(47.,9.))*.28
                       : disk(p,vec2(1138.,670.),vec2(113.,11.))*.27;
   col*=1.-shade;
 }
 outColor=vec4(col,mix(mask.r,mask.g,k)*reveal);
}`;
let program,mesh,passes=[],tex=[],unfold=1;
function init(){
 const G=gl; program=G.createProgram();
 for(const [typ,src] of [[G.VERTEX_SHADER,VS],[G.FRAGMENT_SHADER,FS]]){
  const s=G.createShader(typ);G.shaderSource(s,src);G.compileShader(s);if(!G.getShaderParameter(s,G.COMPILE_STATUS))throw Error(G.getShaderInfoLog(s));G.attachShader(program,s);
 }
 G.linkProgram(program);if(!G.getProgramParameter(program,G.LINK_STATUS))throw Error(G.getProgramInfoLog(program));G.useProgram(program);
 mesh=G.createBuffer();G.bindBuffer(G.ARRAY_BUFFER,mesh);
 for(const [name,n,off] of [['point',3,0],['coord',2,12],['bones',3,20]]){
  const attr=G.getAttribLocation(program,name);G.enableVertexAttribArray(attr);G.vertexAttribPointer(attr,n,G.FLOAT,false,32,off);
 }
 for(const [i,n] of ['a','b','fx','cuts','frameTex','propTex','shopTex','quayTex'].entries()){
  const t=G.createTexture();tex.push(t);G.activeTexture(G.TEXTURE0+i);G.bindTexture(G.TEXTURE_2D,t);
  for(const k of [G.TEXTURE_MIN_FILTER,G.TEXTURE_MAG_FILTER])G.texParameteri(G.TEXTURE_2D,k,G.LINEAR);
  for(const k of [G.TEXTURE_WRAP_S,G.TEXTURE_WRAP_T])G.texParameteri(G.TEXTURE_2D,k,G.CLAMP_TO_EDGE);
  G.uniform1i(G.getUniformLocation(program,n),i);
 }
 G.enable(G.BLEND);G.blendFuncSeparate(G.SRC_ALPHA,G.ONE_MINUS_SRC_ALPHA,G.ONE,G.ONE_MINUS_SRC_ALPHA);
 G.clearColor(0,0,0,0);
}
if(gl)init();
function makeMesh(){
 const vertices=[];passes=[];
 function add(plane,box,foot,index=-1){
  const start=vertices.length/8,[l,t,r,b]=box,id=cards[index]?.id,step=skinSize(id);
  const nx=plane===0?1:Math.max(1,Math.ceil((r-l)/(step||(plane===2||foot>=590?depthStep:56)))),ny=plane===0?1:Math.ceil((b-t)/(step||depthStep));
  function v(i,j){
   const x=l+(r-l)*i/nx,y=t+(b-t)*j/ny;
   let row=plane===2?surfaceFoot(x,y):cards[index]?.terrace?terraceDepth(y):foot??y;
   // 低矮的竹石压在卷边，向中心过渡到直立景片。避免大角度下伸出卷外。
   if(plane===1&&foot>=590){
    const edge=Math.min(x,W-x);
    row+=(y-row)*(1-smooth((edge-168)/188))*smooth((y-405)/64)
   }
   if(plane===0)vertices.push(x,y,y,x/W,y/H);
   else vertices.push(uprightX(x,y,plane===3?'伞':cards[index]?.id),stageY(y),stageY(row),x/W,y/H)
   if(step)vertices.push(...skin(id,x,y));else vertices.push(0,0,0)
  }
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   v(i,j);v(i+1,j);v(i,j+1);v(i+1,j);v(i+1,j+1);v(i,j+1)
  }
  passes.push({plane,start,count:vertices.length/8-start,index});
 }
 add(0,[0,350,W,833],null);
 if(!rain)add(4,[0,202,W,506],383);
 if(!rain)add(3,[460,270,1230,512],409);
 add(5,[0,421,W,rain?710:713],null);
 cards.forEach(({box,foot,id},i)=>{
  if(id==='织坊')add(7,[236,375,1238,499],459);
  add(id==='织坊'?6:1,box,foot,i)
 });
 add(2,[0,0,W,714],null);
 if(rain)add(3,[632,104,1116,401],616);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
}
const textureSizes=[];
function upload(i,src){
 const G=gl;G.activeTexture(G.TEXTURE0+i);G.bindTexture(G.TEXTURE_2D,tex[i]);
 const w=src.naturalWidth||src.width,h=src.naturalHeight||src.height;
 if(textureSizes[i]?.[0]===w&&textureSizes[i]?.[1]===h)G.texSubImage2D(G.TEXTURE_2D,0,0,0,G.RGBA,G.UNSIGNED_BYTE,src);
 else {G.texImage2D(G.TEXTURE_2D,0,G.RGBA,G.RGBA,G.UNSIGNED_BYTE,src);textureSizes[i]=[w,h]}
}
const loc={};
function render(t){
 paintSky(t);paintAir(t);
 if(gl){
  gl.clear(gl.COLOR_BUFFER_BIT);upload(2,fx);
  for(const [n,v] of Object.entries({angle:theta,elevation:pitchView,mode:+rain,lamp,weather,flash,stone,well,wet,strokeX,strokeY,t,clockTime:quiet?0:time}))gl.uniform1f(loc[n]??=gl.getUniformLocation(program,n),v);
  gl.uniform3fv(loc.ink??=gl.getUniformLocation(program,"ink"),reflectedInk);
  gl.uniform2f(loc.landing??=gl.getUniformLocation(program,"landing"),bud[0],bud[1]);
  gl.uniform4fv(loc.joints??=gl.getUniformLocation(program,'joints[0]'),joints);
  upload(5,parasolLayer);
  gl.activeTexture(gl.TEXTURE3);
  const k=smooth((unfold-.04)/.92);
  for(const {plane,start,count,index} of passes){
   if(index>=0&&plane!==6){
    const {tex,box:[l,top,r,b]}=fields[index];
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.uniform4f(loc.box??=gl.getUniformLocation(program,'box'),l,top,r-l,b-top)
   }
   gl.uniform1i(loc.plane??=gl.getUniformLocation(program,'plane'),plane);
   gl.uniform1f(loc.rise??=gl.getUniformLocation(program,'rise'),plane===0?1:k);
   gl.uniform1f(loc.reveal??=gl.getUniformLocation(program,'reveal'),plane===0?1:plane===2?smooth((unfold-.8)*5):smooth(k*4.));
   gl.drawArrays(gl.TRIANGLES,start,count)
  }
 }else{
  drawFlat(t)
 }
}
// 无 WebGL2 时继续使用同一张天幕和逐片轮廓。每张景片绕自己的落脚线转动。
function drawFlat(t){
 const yaw=theta*1.37,lean=pitchView*1.4;
 flat.clearRect(0,0,W,H);
 flat.save();flat.translate(836,617);flat.scale(rain?1:-1,1);
 function place(foot){
  const ground=foot===null;
  const z=ground?0:(stageY(foot)-617)/.36;
  flat.save();
  flat.transform(cos(yaw),-sin(yaw)*(.36+lean),ground?sin(yaw)/.36:0,ground?1+lean/.36:1,
    z*sin(yaw),z*lean-1150*theta*theta-335*Math.max(0,pitchView));
  flat.translate(-836,-617)
 }
 place(null);flat.drawImage(mount,0,0);flat.restore();
 const art=pics[t>.67?1:0];
 place(383);
 // 远景顶部羽化到天幕，取景避开前排人物和塔尖。
 function haze(x,y,w,h,left,width){
  const pad=16;
  for(let i=0;i<pad;i+=4){
   flat.globalAlpha=smooth(i/pad);
   flat.drawImage(art,x,y+i,w,4,left,stageY(y+i),width,4*heightScale()+.4)
  }
  flat.globalAlpha=1;
  flat.drawImage(art,x,y+pad,w,h-pad,left,stageY(y+pad),width,(h-pad)*heightScale())
 }
 if(!rain){
  haze(530,391,493,90,313,1046);
  flat.drawImage(parasolLayer,uprightX(0,392),stageY(0),W-2*uprightX(0,392),H*heightScale())
 }
 flat.restore();
 for(const {box:[l,a,r,b],sprites,foot,id,terrace,pose} of cards){
  if(id==='织坊'){
   place(459);const x=uprightX(0,435);
   flat.drawImage(quay,x,stageY(375),W-2*x,124*heightScale());flat.restore()
  }
  if(!terrace)place(foot);
  if(skinSize(id)&&!terrace&&!pose)flatMotion(id,l,a,r,b);
  const movingPart=pose?.(t);
  if(id==='织坊'){
   const x=uprightX(l,a,id);
   flat.drawImage(cityShop,x,stageY(a),uprightX(r,a,id)-x,(b-a)*heightScale());
   flat.restore();continue
  }
  const h=foot==null?5:b>440?10:b-a;
  for(let y=a;y<b;y+=h){
   const row=Math.min(h,b-y),mid=y+row/2;
   if(terrace)place(terraceDepth(mid));
   const x=uprightX(l,mid,id),w=uprightX(r,mid,id)-x;
   if(movingPart){
    flat.drawImage(movingPart,0,y-a,r-l,row,x,stageY(y),w,heightScale()*row+.53);continue
   }
   for(const i of [0,1]){
    if(i===1&&t===0||i===0&&t===1)continue;
    flat.globalAlpha=i?t:1;
    flat.drawImage(sprites[i],0,y-a,r-l,row,x,stageY(y),w,stageY(row)-stageY(0)+(terrace?1.1:.6))
   }
   if(terrace)flat.restore()
  }
  if(!terrace)flat.restore()
 }
 for(const img of rain?[fx,parasolLayer]:[fx]){
  const cap=img===parasolLayer;
  place(cap?616:null);
  const x=uprightX(0,cap?576:485);
  flat.drawImage(img,x,stageY(0),W-2*x,stageY(H)-stageY(0));
  flat.restore()
 }
 flat.restore()
}

// 两卷沿用《浣花春晓》的八件实绘装裱。图版、平放和转动共用一对端点。
const borders=/*brocade*/STREAM_PIECES,trim={},mount=layer();
const trimReady=Promise.all(Object.entries(borders).filter(([,s])=>s.kind==='border').map(async ([key,s])=>{
 const im=new Image();
 im.src=s.png.endsWith('.png')?s.png:'data:image/png;base64,'+s.png;
 await im.decode();trim[key]={...s,im};
}));
// 卷六压低视线，缩短地面在画面上的纵深。屋檐、树冠不跟随地面斜切。
const front=755,frontHalf=701;
const heightScale=()=>rain?.825:.94;
const stageY=y=>(rain?156:73)+y*heightScale();
const widthAt=y=>rain?.796+.159*clamp((y-510)/200):.873+.045*clamp((y-469)/244);
const stageX=(x,y)=>836+(x-836)*widthAt(y);
function uprightX(x,y,id){
 if(id==='石灯')return stageX(x,550);
 if(id==='持伞人'||id==='伞')return stageX(x,576);
 if(id==='织坊')return stageX(x,510);
 const dx=x-836;
 const outer=smooth((Math.abs(dx)-438)/191);
 const floor=rain?.796+.159*clamp((y-440)/270):.873+.045*clamp((y-419)/294);
 return stageX(x,y)+dx*outer*(floor-widthAt(y));
}
const back=()=>stageY(rain?440:419),rearHalf=()=>rain?523:572;
function frameOnSilk(g,mid,rear,near,a,z,lay,rearAlpha=1){
 if(!trim.capR||!trim.hemBot||!trim.finialR)return;
 g.save();g.translate(mid,0);g.imageSmoothingEnabled=false;
 const height=near-rear,hh=27+lay*11,top=trim.hemTop;
 if(rearAlpha>0){
  g.save();g.globalAlpha*=rearAlpha;
  g.drawImage(top.im,-a,rear-10,2*a,21);g.restore()
 }
 g.drawImage(trim.hemBot.im,-z+5,near-18,2*z-10,hh);
 for(const side of [-1,1]){
  const suffix=side<0?'L':'R',rod=trim['rod'+suffix],finial=trim['finial'+suffix],cap=trim['cap'+suffix];
  if(!rod||!finial||!cap)continue;
  const [hx,hy]=finial.foot,[ex,ey]=cap.foot;
  const sx=.74+.17*lay,sy=(height+10*lay)/(ey-hy);
  const shear=(side*(z-a)-(ex-hx)*sx)/(ey-hy);
  g.save();
  g.transform(sx,0,shear,sy,side*a,rear-7*lay);
  // 框出杆体，屏蔽原景片最外圈残留的杂色。
  const path=new Path2D();path.moveTo(-22,0);path.lineTo(22,0);
  path.lineTo(ex-hx+29,ey-hy-7);path.lineTo(ex-hx-29,ey-hy-7);
  path.closePath();g.clip(path);
  g.drawImage(rod.im,rod.x-hx,rod.y-hy,2*rod.w,2*rod.h);
  g.restore();
  const angle=Math.atan2(ex-hx,ey-hy)-Math.atan2(side*(z-a),height);
  for(const [p,u,v,b,y,r] of [[finial,hx,hy,a,rear-7*lay,.67+.12*lay],[cap,ex,ey,z,near+3*lay,.65+.19*lay]]){
   g.save();g.translate(side*b,y);g.rotate(angle);g.scale(r,r);
   g.beginPath();g.ellipse(0,0,p===finial?27:55,p===finial?38:51,0,0,2*PI);g.clip();
   g.drawImage(p.im,p.x-u,p.y-v,p.w*2,p.h*2);
   g.restore();
  }
 }
 g.restore();
}
function makeMount(){
 const g=mount.getContext('2d'),far=back(),a=rearHalf(),z=frontHalf;
 g.clearRect(0,0,W,H);
 // 两侧压一线绢底。旋转时竹叶与石阶错开也能看到承托它们的绢面。
 const lining=g.createLinearGradient(0,far,0,front);
 lining.addColorStop(0,rain?'#1e3c4b':'#424d75');
 lining.addColorStop(1,rain?'#0e2931':'#212c50');
 g.fillStyle=lining;g.beginPath();g.moveTo(836-a,far);
 g.lineTo(836+a,far);g.lineTo(836+z,front);g.lineTo(836-z,front);
 g.closePath();g.fill();
 // 装裱只绘一次。远近景之后不会再叠加前沿或轴杆。
 frameOnSilk(g,836,far,front,a,z,1,0);
 if(gl)upload(4,mount);
}

// 天幕是卷外的独立画面。只跟时辰和天气变化，不参与卷面的旋转、折起或透视。
const skyScreen=layer(),skyG=skyScreen.getContext('2d',{alpha:false});
skyScreen.setAttribute('aria-hidden','true');
skyScreen.hidden=true;skyScreen.dataset.seasonSky='';
skyScreen.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
cv.before(skyScreen);
let skies=[],skyKey='';
function makeSky(image,day){
 if(rain)return citySky(day);
 const sky=layer(),g=sky.getContext('2d'),colors=(day?['#112045','#393963','#955777','#ffbf8f','#524773','#0d172c']:['#101d41','#18284f','#3b4c83','#cd9cae','#395480','#09162b']);
 const grad=g.createLinearGradient(0,0,0,H),stops=[0,.18,.316,.43,.536,.74];
 colors.forEach((v,i)=>grad.addColorStop(stops[i],v));
 g.fillStyle=grad;g.fillRect(0,0,W,H);
 // 从没有檐角、花木的天空取云层，扩展到卷外。山口、月牙和朝阳另保留原画位置。
 function inset(x,y,w,h,dx,dy,dw,dh,mx,my){
  const tile=document.createElement('canvas');tile.width=dw;tile.height=dh;
  const q=tile.getContext('2d');
  q.drawImage(image,x,y,w,h,0,0,dw,dh);
  q.globalCompositeOperation='destination-in';
  for(const [a,b,pad] of [[dw,0,mx],[0,dh,my]]){
   const f=q.createLinearGradient(0,0,a,b);
   f.addColorStop(0,'#0000');f.addColorStop(pad,'#000');f.addColorStop(1-pad,'#000');f.addColorStop(1,'#0000');
   q.fillStyle=f;q.fillRect(0,0,dw,dh)
  }
  g.drawImage(tile,dx,dy);
 }
 {
  // 云霞避开原画中的亭檐和梅梢，保留弯月完整的亮边与光晕。
  inset(990,149,155,65,119,205,603,114,.25,.24);
  inset(974,150,175,68,730,162,666,143,.23,.26);
  if(!day)inset(1077,39,141,131,1085,75,146,136,.24,.21);
  else{
   const light=g.createRadialGradient(835,345,9,835,345,225);
   light.addColorStop(0,'#ffed9f');light.addColorStop(.35,'#ffbd6177');light.addColorStop(1,'#ff956000');
   g.fillStyle=light;g.fillRect(600,96,470,476)
  }
 }
 // 多道薄雾远岭一直延伸至画卷左右留白，山影比台上的建筑更远。
 let seed=9381;
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<4;i++){
  const base=363+i*49;
  const hill=g.createLinearGradient(0,base-74,0,base+160);
  hill.addColorStop(0,['#514e83','#363c6c','#212e58','#14243f'][i]);
  hill.addColorStop(1,colors[5]);g.fillStyle=hill;
  g.globalAlpha=.5+i*.14;g.beginPath();g.moveTo(0,H);
  let noise=0;
  for(let x=0;x<=W+3;x+=3){
   noise=noise*.89+(rnd()-.5)*4;
   const ridge=sin(x*.012+i*2.2)*22+cos(x*.021+i)*8+sin(x*.047)*3+noise;
   const y=base+ridge+Math.max(0,1-Math.abs(x-826)/500)*124;
   g.lineTo(x,y);
  }
  g.lineTo(W,H);g.fill()
 }
 g.globalAlpha=1;
 // 原画远处的色彩、峰脊与云雾作为独立背景层保留，不随卷台一起旋转。
 {
  // 太阳固定在天幕上，前方的雪岭与云鹤在另一片上独立转动。
  // 俯仰时，雪岭与卷后地平线之间仍留一层远雾。
  inset(661,415,191,44,202,stageY(379),1268,stageY(463)-stageY(379),.16,.23);
  inset(508,326,628,87,232,stageY(326),1140,stageY(413)-stageY(326),.18,.14);
  inset(563,324,455,80,558,stageY(324),460,stageY(404)-stageY(324),.13,.12);
 }
 // 前几卷的画台有环境留白和柔和接触阴影；不要用平直的纯色底板衔接背景。
 const pool=g.createRadialGradient(836,758,85,836,758,590);
 pool.addColorStop(0,'#00050d88');pool.addColorStop(.48,'#00050d54');pool.addColorStop(1,'#00050d00');
 g.save();g.translate(0,758);g.scale(1,.30);g.translate(0,-758);
 g.fillStyle=pool;g.fillRect(0,120,W,1280);g.restore();
 const wash=g.createLinearGradient(0,393,0,694);
 wash.addColorStop(0,colors[5]+'00');wash.addColorStop(1,colors[5]);
 g.fillStyle=wash;g.fillRect(0,393,W,H-393);
 const night=g.createLinearGradient(0,0,W,0);
 night.addColorStop(0,'#040e21aa');night.addColorStop(.33,'#040e2100');night.addColorStop(.69,'#040e2100');night.addColorStop(1,'#040e21a1');
 g.fillStyle=night;g.fillRect(0,0,W,H);
 if(!day){
  for(let i=0;i<135;i++){
   let x=rnd()*W,y=rnd()*332,s=rnd()<.09?2:1;
   g.fillStyle='rgba(237,248,255,'+(.19+.72*rnd())+')';g.fillRect(x,y,s,s);
   if(s===2){g.globalAlpha=.5;g.fillRect(x-3,y,8,1);g.fillRect(x,y-3,1,8);g.globalAlpha=1}
  }
 }
 return sky;
}
function paintSky(t){
 if(!skies.length)return;
 const mix=smooth((t-(rain?.36:.52))/(rain?.49:.34));
 const aspect=host?cv.parentElement.clientWidth/Math.max(1,cv.parentElement.clientHeight):W/H;
 const w=Math.min(3200,Math.max(W,Math.round(H*aspect))),h=Math.min(3800,Math.max(H,Math.round(W/aspect)));
 const key=[w,h,Math.round(mix*72),Math.round(flash*25),Math.floor(idleTime()*30),rain?Math.round(theta*268):0,rain?Math.round(pitchView*116):0].join('/');
 if(skyKey===key)return;
 skyKey=key;
 if(skyScreen.width!==w)skyScreen.width=w;
 if(skyScreen.height!==h)skyScreen.height=h;
 const g=skyG,top=Math.floor((h-H)*.5);
 g.save();
 if(h>H){
  const v=g.createLinearGradient(0,0,0,h);v.addColorStop(0,'#081426');v.addColorStop(1,rain?'#071422':'#09162b');g.fillStyle=v;g.fillRect(0,0,w,h)
 }
 if(!rain){g.translate(w,0);g.scale(-1,1)}
 // 宽屏两侧仅延伸边缘的云色，月牙和远峰保持与 16∶9 画面一致的位置和比例。
 const left=Math.floor((w-W)*.5);
 function paint(img){
  if(w>W){
   g.save();g.translate(w,0);g.scale(-1,1);
   const band=Math.min(224,left+1);
   g.drawImage(img,0,0,band,H,left+W-1,top,left+1,H);
   g.drawImage(img,W-band,0,band,H,0,top,left+1,H);
   g.restore()
  }
  g.drawImage(img,left,top,W,H);
 }
 paint(skies[0]);
 if(mix>0){g.globalAlpha=mix;paint(skies[1]);g.globalAlpha=1}
 g.save();g.translate(left,top);
 if(rain)cityLife(g,idleTime(),mix);
 else {softClouds(g,idleTime());snowFall(g,idleTime(),mix,false)}
 g.restore();
 if(top>0){
  const f=g.createLinearGradient(0,top,0,top+85);
  f.addColorStop(0,'#081426');f.addColorStop(1,'#08142600');g.fillStyle=f;g.fillRect(0,top-1,w,88);
 }
 if(flash>.003){g.fillStyle='rgba(150,192,255,'+flash*.43+')';g.fillRect(0,0,w,h)}
 g.restore()
}
function composite(){
 const out=layer(),g=out.getContext('2d');
 g.drawImage(skyScreen,Math.floor((skyScreen.width-W)/2),Math.floor((skyScreen.height-H)/2),W,H,0,0,W,H);
 g.drawImage(cv,0,0);g.drawImage(veil,0,0);return out
}

// 每片共用原画坐标；foot 是落地横线，未指定时为随深度变化的平面。
const parasolLayer=layer(),umbrella=parasolLayer.getContext('2d');
let cards=[],fields=[],depthGrid=null;
const depthStep=16, depthCols=Math.ceil(W/depthStep)+1, depthRows=Math.ceil(714/depthStep)+1;
// 亭柱、台基、阶顶共用落脚线。下方雪阶沿山坡向冰湖连续展开。
const terraceFoot=420, terraceTop=366;
function terraceDepth(y){
 // 台面水平，随后沿二次曲线下坡，在坡脚与地面相切。
 const span=2*(terraceFoot-terraceTop);
 const along=Math.max(0,y-terraceTop);
 return along>=span?y:terraceFoot+along*along/(2*span)
}
function cutList(){
 const [left,actor,right]=rain?rainDetails:snowDetails;
 const parts=[];
 function piece(id,foot,outline,extra={}){
  parts.push({id,foot,outline,...extra})
 }
 if(rain){
  // 河面、桥、城楼及船行由独立的卷后景绘制。近岸只保留石街、植物、持伞人。
  piece('水巷',null,'M219 472L472 475L628 479L967 472L1023 482L1498 542L1540 710H132Z');
  piece('织坊',530,'M970 78H1509V588H970Z',{building:true});
  piece('石阶',null,'M971 525L1022 519L1033 505L1130 498L1422 517L1517 629L1215 595L1052 571L973 556Z');
  piece('花盆',545,'M966 464L1001 438L1025 436L1056 466L1073 451L1088 432L1113 433L1143 449L1125 506L1071 504L1067 544L1000 541L995 508Z');
  piece('苔岸',null,'M218 466L253 441L272 412L294 398L352 416L390 420L419 446L488 453L527 469L543 491L495 504L451 543L503 579L545 631L452 668L393 682L303 693L277 710L133 710Z');
  piece('柳梢',537,'M100 270L209 111L373 105L577 229L580 420L414 446L286 379L227 361L183 346L154 402L105 405Z',{key:'willow'});
  piece('柳干',537,'M191 480L235 443L256 418L249 377L226 355L228 331L254 289L278 263L258 316L248 345L269 373L325 324L358 317L331 351L288 392L295 413L259 461L267 492L339 543L312 576L194 519Z');
  piece('石灯',right.foot,right.outline);
  piece('灯前荷叶',681,'M183 524L239 530L282 556L354 607L443 630L410 680L281 710H133Z');
  piece('持伞人',actor.foot,actor.outline,{pad:3});
  piece('菊花',left.foot,left.outline);
  piece('青石',699,'M1239 641L1283 610L1338 596L1369 619L1392 654L1477 620L1522 627L1540 710H1362L1330 682L1259 663Z');
 }else{
  piece('松涛',390,'M512 459L540 427L580 435L681 422L771 458L812 465L848 453L915 463L997 438L1054 427L1076 484L526 481Z');
  piece('冰湖',null,'M213 461L624 475L1071 475L1467 445L1567 713H105Z');
  piece('远汀',474,'M391 467L507 447L560 460L598 485L637 505L576 513L418 496Z');
  piece('亭后松',terraceFoot,'M1135 274L1201 214L1223 161L1306 138L1358 164L1388 106L1469 92L1607 146L1643 319L1560 342L1516 378L1223 331L1185 294L1135 295Z',{key:'pine'});
  piece('栈道',null,'M944 504L1043 467L1095 430L1156 366L1169 357L1183 352L1194 353L1203 357L1215 355L1236 348L1248 351L1264 347L1280 346L1315 351L1378 339L1449 350L1492 354L1524 389L1465 404L1457 415L1498 526L1295 526L1188 505Z',{terrace:true});
  piece('小松',444,'M1037 414L1071 387L1118 372L1152 409L1119 447L1084 431L1043 429Z');
  piece('暖亭',terraceFoot,'M1230 219L1253 214L1303 193L1351 167L1351 150L1369 148L1376 177L1421 195L1481 223L1499 213L1478 252L1462 259L1462 363L1270 363L1273 259L1246 248Z',{terrace:true});
  piece('雪阶',null,'M1351 357L1425 357L1431 382L1456 401L1435 428L1392 464L1318 492L1245 498L1292 458L1331 447L1369 405Z',{terrace:true});
  piece('梅岸',null,'M199 467L259 466L369 466L441 490L481 519L510 558L471 574L385 586L148 621Z');
  piece('梅干',534,'M227 424L254 389L313 363L336 311L388 286L424 296L430 336L409 356L404 388L351 445L387 489L449 506L389 551L251 533Z');
  piece('梅枝',534,'M98 240L235 189L300 96L475 68L579 12L882 46L1115 178L1107 322L920 351L718 305L587 317L449 358L380 371L302 370L206 386L114 367Z',{key:'plum'});
  piece('低枝',535,'M330 457L428 392L510 382L539 462L377 490Z',{key:'twig'});
  piece('梅根积雪',563,'M218 452L264 481L348 503L402 486L457 505L496 534L513 570L423 566L384 583L271 565L225 542Z');
  piece('雪坡',null,'M756 713L839 680L914 676L973 648L1081 650L1224 639L1295 614L1373 643L1430 713Z');
  piece('左竹',613,'M184 514L191 488L208 473L232 467L248 483L233 480L221 475L241 491L248 512L262 535L288 546L304 584L322 616L300 645L131 646Z');
  piece('右竹',606,'M1324 553L1360 506L1411 498L1451 457L1492 483L1551 649L1384 639Z');
  piece('骑羊太子',actor.foot,actor.outline,{pad:3});
  piece('雪石',697,'M115 669L267 631L374 672L480 628L529 653L566 691L622 713H105Z');
  piece('南天竹',left.foot,left.outline);
  piece('红果',right.foot,right.outline);
 }
 return parts;
}

const rainDetails=[
  {foot:672,box:[1170,435,1550,710],outline:'M1188 634L1203 611L1206 594L1227 577L1249 573L1266 535L1284 523L1306 514L1314 488L1338 471L1365 474L1375 451L1399 450L1411 470L1428 479L1449 469L1464 477L1465 501L1491 520L1550 710H1374L1334 689L1267 671L1274 644L1232 643Z'},
  {foot:616,box:[848,335,1010,626],outline:'M879 361L879 410L886 425L894 409L908 392L907 388L900 385L895 368L901 355L922 347L935 348L950 358L942 366L936 369L938 378L960 411L962 421L949 408L932 385L925 390L934 405L963 530L985 576L1000 596L989 612L965 620L931 620L890 618L861 611L880 523L867 523Q854 515 858 470Q860 439 870 428L869 415L874 412L874 361Z'},
  {foot:593,box:[300,427,432,605],outline:'M308 473L341 462L356 453L354 444L365 434L377 443L376 451L398 463L425 474L420 489L398 492L399 525L408 528L406 541L391 544L403 587L348 600L345 580L352 544L330 541L330 526L337 524L337 490L313 490Z'}
 ];
const snowDetails=[
  {foot:705,box:[99,555,412,714],outline:'M98 714L141 595L188 607L210 578L241 567L270 575L310 582L354 612L365 661L402 713Z'},
  {foot:671,box:[1002,420,1278,686],outline:'M1011 545L1023 533Q1031 502 1074 509L1087 503L1101 498L1124 493L1131 478L1123 470L1122 449L1132 441L1138 430L1156 433L1168 444L1162 468L1180 461L1187 449L1200 455L1218 446L1238 443L1249 452L1268 446L1266 457L1248 463L1230 463L1215 470L1217 477L1230 485L1230 527L1189 527L1190 484L1202 476L1204 470L1164 485L1178 535L1198 545L1209 557L1208 566Q1238 586 1210 633L1210 678L1190 678L1194 647L1184 638L1166 671L1152 669L1167 637L1110 632L1102 648L1099 678L1082 678L1086 641L1080 669L1062 669L1070 634Q1030 607 1032 564L1014 561Z M1083 517L1096 511L1108 531L1098 539Z'},
  {foot:707,box:[1240,573,1572,714],outline:'M1250 712L1270 660L1292 632L1334 614L1372 617L1408 587L1464 583L1523 597L1570 712Z'}
 ];

// 叶隙、细枝和松针保留透明度，两个时辰各取自己的轮廓。
function foliage(key,x,y,data,p,day){
 const r=data[p],g=data[p+1],b=data[p+2];
 if(key==='willow'){
  if(y>342&&x<224||y>309&&x>531||y>368&&x>466)return 0;
  if(x>404&&y>288){
   if(g<r+3&&r>105||b>g+15)return 0;
   return smooth((g-b-2)/30)*smooth((g-r+17)/20);
  }
  const leaf=Math.min(g-b*.88,r-b*.76);
  return Math.max(smooth((leaf+9)/18),smooth((r-b+9)/26)*smooth((70-g)/30));
 }
 const warm=smooth((r-g+2)/25)*smooth((r-b+8)/31);
 if(key==='twig')return Math.max(warm,1-smooth((g-50)/42),smooth((g-179)/42));
 const snow=smooth((g-(y<160?99:151))/43)*smooth((b-153)/50)*smooth((r-g+43)/33);
 const bark=(1-smooth((b-r-8)/40))*(1-smooth((g-52)/51));
 if(key==='pine'){
  const need=smooth((y-102)/54);
  return Math.max(snow,smooth((g-67)/44)*smooth((b-113)/27)*smooth((r-g+35)/23),Math.min(1,smooth((55-(b-r))/16)*(1-smooth((g-71)/47))*need),
    smooth((g-61)/41)*(1-smooth((b-r-22)/48))*(1-smooth((r-g-7)/26)));
 }
 if(x>1008&&y>303)return 0;
 if(y>295&&x>482&&x<745&&r>70&&b>g&&r<g+40)return 0;
 const bloom=day?Math.max(smooth((r-g-42)/24),smooth((r-b-41)/52)*smooth((r-g-14)/38)):warm;
 // 破晓时暖云与花瓣同为红色。排除枝条下的淡紫云气，保留雪、金纹和花心。
 if(day&&x>427&&y>175&&r>120&&g>69&&b>83&&r-g<107&&g-b<41&&r-b<130&&b<207){
  return smooth((r-g-73)/34)
 }
 const dark=smooth((r-b+21)/24)*(1-smooth((g-83)/63));
 const bright=(day?smooth((g-155)/58)*smooth((b-174)/55):snow);
 const gold=day?smooth((r-137)/64)*smooth((g-b-41)/39):0;
 return Math.max(bloom,dark,bark,bright,gold);
}
function inside(x,y){
 const edge=Math.min(x,W-x);
 if(rain)return y<348||y<404&&x<166||edge>Math.max(132,229-(y-358)*.272);
 return y<397||edge>Math.max(105,218-(y-400)*.358);
}
function prepareLayers(){
 makeMount();skyKey='';skies=pics.map((image,i)=>makeSky(image,i===1));
 skyScreen.hidden=!!host;
 cards=cutList();
 for(const f of fields)if(gl&&f)gl.deleteTexture(f.tex);
 fields=[];
 const g=layer().getContext('2d',{willReadFrequently:true});
 const images=pics.map(im=>{g.drawImage(im,0,0);return g.getImageData(0,0,W,H).data});
 const ids=new Uint8Array(W*H);
 for(const [n,part] of cards.entries()){
  if(part.building){part.box=[970,78,1509,588];continue}
  const coords=part.outline.match(/-?\d+/g).map(Number),xs=coords.filter((_,i)=>!(i%2)),ys=coords.filter((_,i)=>i%2);
  const l=Math.max(0,Math.min(...xs)-45),r=Math.min(W,Math.max(...xs)+45),t=Math.max(0,Math.min(...ys)-22),b=Math.min(rain?710:713,Math.max(...ys)+23);
  const w=r-l,h=b-t;
  part.box=[l,t,r,b];const path=new Path2D(part.outline);
  g.clearRect(0,0,W,H);g.lineJoin='round';g.lineWidth=part.pad||2;
  g.fill(path,'evenodd');g.stroke(path);
  const m=g.getImageData(l,t,w,h).data;
  for(let y=t;y<b;y++)for(let x=l;x<r;x++){
   const k=y*W+x,p=4*((y-t)*w+x-l);
   let a=m[p+3];
   m[p+2]=m[p+3]=128;
   if(!a||!inside(x,y))continue;
   if(part.id==='水巷')a*=smooth((y-478)/16);
   if(part.id==='柳干'&&x<269&&y>403&&y<462){
    const j=k*4;a*=1-smooth((images[0][j+2]-images[0][j]-12)/36)*smooth((images[0][j+1]-53)/68);
   }
   if(part.id==='石阶')a*=smooth((y-(493+.066*(x-1050)))/8);
   if(part.id==='左竹'||part.id==='右竹'){
    const shade=images[0][4*k+2]-images[0][4*k];
    if(y<537)a*=1-smooth((shade-67)/19)*smooth((540-y)/45)
   }
   if(part.id==='栈道')a*=smooth((x-955)/96);
   if(part.id==='松涛')a*=smooth((y-420)/39)*smooth((x-532)/60);
   if(part.id==='梅枝'&&x>1008&&y<220)a*=smooth((y-207)/13);
   if(part.id==='小松'&&y<401)a*=smooth((y-379)/22);
   if(part.key==='pine'){
    const j=k*4,r0=images[0][j],g0=images[0][j+1],b0=images[0][j+2],r1=images[1][j];
    // 松针两幕不移，天光却会变暖。用两帧共同判断松针之间的透空。
    if(r0>53&&g0<170&&b0>r0+25&&r1>r0+16)a*=smooth((73-r0)/20);
    if(x<1262&&y>287)a*=1-smooth((y-285)/36);
   }
   if(part.key==='plum'&&x>479&&y>244){
    const p0=k*4;
    let lo=255,hi=0;
    for(let v=-4;v<=4;v+=2)for(let u=-4;u<=4;u+=2){
     const val=images[0][p0+4*(u+W*v)+1];lo=Math.min(lo,val);hi=Math.max(hi,val)
    }
    if(y>278&&x>500)a*=smooth((hi-lo-8)/46);
    if(images[0][p0+1]>107&&images[0][p0+2]<232&&images[0][p0+1]<202)a*=smooth((hi-lo-20)/72);
   }
   m[p]=part.key?a*foliage(part.key,x,y,images[0],4*k,false):a;
   m[p+1]=part.key?a*foliage(part.key,x,y,images[1],4*k,true):a;

  }
  if(!rain&&part.key){
   // 日出时天空也变成金色，不能被识别成梅花/金纹。以夜景树冠轮廓的
   // 小范围膨胀限制白天蒙版，只给实际绽开的花瓣预留空间。
   const neigh=new Uint8Array(w*h);
   for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){
    let maxA=0;
    for(let dx=-12;dx<=12;dx+=3){const nx=xx+dx;if(nx>=0&&nx<w)maxA=Math.max(maxA,m[(yy*w+nx)*4]);}
    neigh[yy*w+xx]=maxA;
   }
   for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){
    let maxA=0;
    for(let dy=-12;dy<=12;dy+=3){const ny=yy+dy;if(ny>=0&&ny<h)maxA=Math.max(maxA,neigh[ny*w+xx]);}
    const i=4*(yy*w+xx);
    m[i+1]=Math.min(m[i+1],maxA);
   }
  }
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){
   const i=4*(yy*w+xx);
   if(Math.max(m[i],m[i+1])>101)ids[(yy+t)*W+l+xx]=n+1
  }
  part.pixels=m;
 }

 // 雨丝、雪花与落梅在各自的景深之间平滑过渡，贴近屋面、花枝时与它们同步。
 const grid=new Float32Array(depthCols*depthRows);
 const supports=rain?[
   [300,265,260,240,537],[803,89,90,119,324],[606,279,170,104,380],
   [1260,267,347,217,530],[922,477,94,154,616],[365,520,77,93,593]
 ]:[
   [450,233,485,280,534],[1400,235,265,210,terraceFoot],[1140,560,160,128,671],
   [240,625,154,100,705],[1430,634,155,99,707]
 ];
 for(let gy=0;gy<depthRows;gy++)for(let gx=0;gx<depthCols;gx++){
  const x=Math.min(W-1,gx*depthStep),y=Math.min(713,gy*depthStep);
  let value=Math.max(y,rain?350:374);
  for(const [cx,cy,rx,ry,foot] of supports){
   const d=Math.hypot((x-cx)/rx,(y-cy)/ry);
   const weight=1-smooth((d-.62)/.83);
   value+=(foot-value)*weight;
  }
  grid[gy*depthCols+gx]=value;
 }
 depthGrid=grid;
 for(const [n,part] of cards.entries()){
  if(part.building){fields.push(null);continue}
  const [l,t,r,b]=part.box,w=r-l,h=b-t,m=part.pixels;
  // RG 存日夜轮廓，BA 记录被近景遮挡时向周围借景的横纵距离。
  // 冰面、石路等在人物身后应当连续，近物移开时补出同一行的水色和纹理。
  const bed=['冰湖','水巷','雪坡','栈道','石阶'].includes(part.id);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=(t+y)*W+l+x,p=4*(y*w+x);
   if(ids[k]<=n+1||!(m[p]||m[p+1]))continue;
   // 同一片台基上的接缝保留原画重叠区，避免插值透出后面的天空。
   if(part.terrace&&cards[ids[k]-1].terrace)continue;
   if(bed){
    let dx=0;
    for(let d=1;d<=64;d++){
     if(x-d>=0&&ids[k-d]===n+1){dx=-d;break}
     if(x+d<w&&ids[k+d]===n+1){dx=d;break}
    }
    if(dx){
     const step=Math.sign(dx),pad=4+Math.min(31,Math.abs(dx));
     for(let j=0;j<pad&&ids[k+dx+step]===n+1;j++)dx+=step;
     m[p+2]=128+dx;
     continue
    }
   }
   m[p]=m[p+1]=0
  }
  if(!gl){
   part.sprites=images.map((data,frame)=>{
    const tile=document.createElement('canvas');tile.width=w;tile.height=h;
    const q=tile.getContext('2d'),out=q.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const i=(x+w*y)*4,p=((t+y+m[i+3]-128)*W+l+x+m[i+2]-128)*4;
     out.data[i]=data[p];out.data[i+1]=data[p+1];out.data[i+2]=data[p+2];out.data[i+3]=m[i+frame]
    }
    q.putImageData(out,0,0);return tile
   });
   if(['骑羊太子','持伞人','南天竹','红果','灯前荷叶','菊花'].includes(part.id)){
    part.pose=posedCanvas(part.id,part.box,part.sprites);
    delete part.sprites
   }
   delete part.pixels;continue
  }
  const tex=gl.createTexture();
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,tex);
  for(const k of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(m.buffer));
  fields.push({tex,box:part.box});delete part.pixels
 }
}

function surfaceFoot(x,y){
 const gx=clamp(x/depthStep,0,depthCols-1.001),gy=clamp(y/depthStep,0,depthRows-1.001);
 const ix=Math.floor(gx),iy=Math.floor(gy),u=gx-ix,v=gy-iy,k=ix+iy*depthCols;
 const a=depthGrid[k]*(1-u)+depthGrid[k+1]*u,b=depthGrid[k+depthCols]*(1-u)+depthGrid[k+depthCols+1]*u;
 const depth=a*(1-v)+b*v;
 // 贴着绢面和卷杆的水花、雪点沿画卷的平面转动。
 const edge=Math.min(x,W-x),anchor=smooth((y-651)/63)*smooth((edge-100)/70);
 return depth+(y-depth)*anchor;
}

let audio,noiseSample,bus,music=true;
function listen(){
 if(!music||!window.AudioContext)return false;
 if(!audio){
  audio=new AudioContext();
  noiseSample=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
  let samples=noiseSample.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
 }
 if(!bus){bus=audio.createGain();bus.gain.value=.7;bus.connect(audio.destination)}
 if(audio.state==='suspended')audio.resume();
 return true;
}
function hush(){
 endStreet();
 if(!bus)return;
 bus.gain.setTargetAtTime(.00001,audio.currentTime,.009);
 const old=bus;bus=null;setTimeout(()=>old.disconnect(),80);
}
function connect(src,at,duration,strength,pan=0,attack=.013){
 let a=audio.createGain();a.gain.setValueAtTime(.00001,at);
 a.gain.exponentialRampToValueAtTime(strength,at+attack);
 a.gain.exponentialRampToValueAtTime(.00001,at+duration);
 const p=audio.createStereoPanner();p.pan.value=clamp(rain?pan:-pan,-1,1);
 src.connect(a);a.connect(p);p.connect(bus)
}
function tone(freq,delay=0,amp=.075,len=1.9,pan=0,end=freq,attack=.013){
 if(!listen())return;
 const at=audio.currentTime+delay,o=audio.createOscillator();
 o.frequency.setValueAtTime(freq,at);o.frequency.exponentialRampToValueAtTime(end,at+len*.53);
 connect(o,at,len,amp,pan,attack);o.start(at);o.stop(at+len+.01)
}
function note(f,delay=0,amp=.088,len=2.4,pan=0){
 tone(f,delay,amp,len,pan);
 tone(f*2.004,delay,amp*.28,len*.55,pan);
 tone(f*3.987,delay,amp*.105,len*.31,pan)
}
function rustle(freq,length,level,delay=0,pan=0){
 if(!listen())return;
 let n=audio.createBufferSource(),f=audio.createBiquadFilter(),at=audio.currentTime+delay;
 n.buffer=noiseSample;n.loop=true;f.type='bandpass';f.frequency.value=freq;f.Q.value=.68;
 n.connect(f);connect(f,at,length,level,pan,length*.15);n.start(at);n.stop(at+length+.01)
}
function twitter(pan,offset=0){
 for(let [d,f,end,len] of [[0,1700,2370,.145],[.13,2170,1350,.18],[.38,1530,2580,.17],[.48,2310,1910,.18]])tone(f,offset+d,.044,len,pan,end,.036)
}
function droplet(i,delay=0){
 const pan=i*.31-.62,f=[293.66,329.63,369.99,440,493.88][i];
 tone(1.32*f,delay,.088,.109,pan,f*3.01,.008);
 note(f,delay,.094,1.4,pan);tone(f*2,delay+.09,.014,1.2,pan)
}
if(!host)$('sound').onclick=()=>{
 music=!music;$('sound').setAttribute('aria-pressed',music);
 if(!music)hush();else{awakenStreet();note(587);note(880,.15)}
};
// Separate the deep resonance of the wet street from the bright, almost glassy roof drips.
function slateNote(i){
 const n=[293.66,329.63,369.99,440,493.88][i]*.5,p=-.48+i*.21;
 tone(n,0,.158,1.65,p,n,.014);
 tone(n*2,0,.076,.96,p);
 tone(n*2.91,0,.035,.42,p);
 tone(n*1.84,.01,.066,.138,p,n*3.38,.005);
 rustle(830,.32,.065,.009,p)
}
let mist=null;
function awakenStreet(){
 if(!rain||!music||mist||!listen())return;
 const g=audio.createGain();g.gain.setValueAtTime(.0001,audio.currentTime);g.gain.setTargetAtTime(.047,audio.currentTime,.68);g.connect(bus);
 const loops=[];
 for(const [rate,fq,pan] of [[.872,780,-.57],[1.247,2250,.63],[.58,5080,-.06]]){
  const n=audio.createBufferSource(),f=audio.createBiquadFilter(),s=audio.createStereoPanner();s.pan.value=pan;
  n.buffer=noiseSample;n.loop=true;n.playbackRate.value=rate;
  f.type='bandpass';f.frequency.value=fq;f.Q.value=1.1;n.connect(f);f.connect(s);s.connect(g);n.start(0);loops.push(n)
 }
 mist={g,loops}
}
function endStreet(){
 if(mist){const m=mist;mist=null;
  m.g.gain.setTargetAtTime(.00001,audio.currentTime,.016);
  m.loops.forEach(n=>n.stop(audio.currentTime+.13))
 }
}

const rng=i=>{let r=sin(523.74*i+11)*36292;return r-Math.floor(r)};
function glow(x,y,r,o,color='#ffc456'){
 if(o<=0||r<=0)return;
 c.globalAlpha=clamp(o);let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#fffce6');g.addColorStop(.28,color);g.addColorStop(1,color+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=1
}
function dot(x,y,s,o,col='#fff7da'){
 c.globalAlpha=clamp(o);c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),s,s)
}
function spark(x,y,r,o){
 glow(x,y,r*3,o*.55);c.fillStyle='#fff8c9';c.globalAlpha=clamp(o);c.fillRect(x-r,y-1,2*r,2);c.fillRect(x-1,y-r,2,r*2)
}
function ring(x,y,r,o,col='#fff3b8',aspect=.18){
 c.lineWidth=1.65;c.globalAlpha=clamp(o);c.strokeStyle=col;c.beginPath();c.ellipse(x,y,r,r*aspect,0,0,2*PI);c.stroke()
}
function petal(x,y,a,s){
 c.save();c.translate(x,y);c.rotate(a);c.scale(s,.6*s);c.fillStyle='#ac233f';c.fillRect(-4,-3,9,6);c.fillStyle='#fa4053';c.fillRect(-3,-4,6,6);c.fillStyle='#ffac85';c.fillRect(-2,-4,3,2);c.restore()
}
function pulse(kind,x,y,data={},delay=0){
 events.push({kind,x,y,at:time+delay,...data});
 if(events.length>100)events.shift()
}
function inkLine(points,w,col,alpha=1){
 c.globalAlpha=clamp(alpha);c.beginPath();c.lineWidth=w;c.strokeStyle=col;
 points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()
}
function plum(x,y,r,turn,opacity=1){
 if(r<.3)return;
 c.save();c.translate(x,y);c.rotate(turn);c.globalAlpha=opacity;
 for(let i=0;i<5;i++){
  c.rotate(PI*.4);c.fillStyle='#b82c36';c.beginPath();c.ellipse(0,-r*.54,r*.38,r*.49,0,0,PI*2);c.fill();
  let g=c.createLinearGradient(0,-r,0,0);g.addColorStop(0,'#ffd8ab');g.addColorStop(.15,'#fc7054');g.addColorStop(.53,'#e03736');g.addColorStop(1,'#831635');
  c.fillStyle=g;c.beginPath();c.ellipse(-r*.03,-r*.57,r*.341,r*.427,.14,0,PI*2);c.fill();
 }
 for(let i=0;i<10;i++){
  c.rotate(PI*.2);inkLine([[0,0],[0,-r*.31]],Math.max(.65,r*.033),'#ffc055',opacity);
  c.fillStyle='#fff8bb';c.fillRect(-r*.04,-r*.38,r*.08,r*.08)
 }
 c.restore()
}
// A red plum travels to its parent branch. The last part of the trajectory follows a curved stem.
const targets5=[[931,288],[690,198],[492,161],[309,201]];
const paths5=[
 [[931,288],[861,281],[756,267],[674,244],[561,274],[487,315],[412,292]],
 [[690,198],[629,224],[592,208],[555,246],[527,263],[488,309],[412,292]],
 [[492,161],[477,193],[435,202],[414,221],[409,247],[392,284],[412,292]],
 [[309,201],[343,202],[384,204],[414,221],[409,247],[392,284],[412,292]]
];
const ice=[707,603];
let bud=targets5[0],site5=0,tail5=[],duration5=1.05;
function resetPlum(){site5=0;bud=targets5[0];duration5=1.05;tail5=[]}
function holdPlum(d,x,y){
 d.px=clamp(x,242,1320);d.py=clamp(y,91,674);
 let nearest=0,best=Infinity;
 for(let i=0;i<4;i++){
  const [u,v]=targets5[i],dist=hypot(u-d.px,v-d.py);
  if(dist<best){best=dist;nearest=i}
 }
 if(d.py<428&&site5!==nearest){
  site5=nearest;bud=targets5[site5];note([1046,880,784,659][site5],0,.032,.8);
 }
 tail5.push([d.px,d.py,time]);if(tail5.length>35)tail5.shift();
}
function flight(u,source=ice){
 const [x,y]=source,s=smooth(u),lift=Math.min(1,hypot(bud[0]-x,bud[1]-y)/355);
 return [x+(bud[0]-x)*s-lift*(91*sin(PI*s)+47*sin(2*PI*s)),y+(bud[1]-y)*s-46*lift*sin(PI*s)]
}
function icePlum(x,y,r,turn,opacity=1){
 if(!plumArt)return plum(x,y,r,turn,opacity);
 c.save();c.translate(x,y);c.rotate(turn);c.globalAlpha=opacity;
 c.drawImage(plumArt,-r*1.15,-r*1.11,r*2.3,r*2.26);
 c.restore()
}
function drawPlumFlight(){
 const carried=drag?.key==='ice'&&drag.move>18&&drag.y>493&&!drag.fired;
 if(age<0&&!carried){
  const u=idleTime(),h=.54+.46*sin(u*2.75);
  glow(...ice,39+10*h,.32+.14*h,'#ffab68');
  c.save();c.translate(707,619);c.scale(1,-.36);icePlum(0,0,19,.16*sin(1.24*u),.36);c.restore();
  for(let j=0;j<2;j++){
   let v=(u*.55+j*.5)%1;
   ring(707,612,19+v*33,.38*sin(v*PI),'#ffe5a6',.174)
  }
  icePlum(707,602-2*h,21.6+.92*h,.16*sin(1.24*u));
  return
 }
 if(!carried&&(age<0||age>1.36||quiet))return;
 let p=carried?[drag.px,drag.py]:flight(age/duration5,launch);
 let u=carried?.25:clamp(age/duration5),shine=carried?1:1-smooth((age-.93)/.38);
 if(!carried){
  if(age<.88){
   const lift=smooth(age/.88);
   for(let i=0;i<3;i++)ring(707,608,19+lift*(110-20*i),.78*(1-lift),['#fff4a8','#ffd686','#ffd6bd'][i],.22)
  }
  c.save();c.lineCap='round';
  // 花后紧跟两股金丝，前端收在花萼，末端逐渐变细消隐。
  for(let k of [-1,1]){
   let last=null;
   for(let j=0;j<=27;j++){
    const a=u-.011*j;if(a<0)break;
    let [x,y]=flight(a,launch),q=j/27;
    const pt=[x+k*sin(q*PI)*13*cos(a*26),y+q*11+k*sin(q*PI)*8*sin(a*26)];
    if(last)inkLine([last,pt],(2.5-2.27*q),k<0?'#fff4b6':'#ff9567',shine*(1-q)*.94);
    last=pt
   }
  }
  c.restore();
  for(let i=1;i<=24;i++){
   const a=u-.01*i;if(a<=0)continue;let [x,y]=flight(a,launch);
   if(i%5===0)glow(x,y,8,.34*(1-i/24)*shine);
   dot(x+8*sin(62*a),y+3*cos(a*38),3,(1-i/24)*shine);
  }
 }else{
  targets5.forEach(([x,y],i)=>{
   const selected=i===site5;
   glow(x,y,selected?56:25,selected?.56:.19);
   spark(x,y,selected?10:4,selected?.96:.72)
  });
  for(let [x,y,at] of tail5){
   let dt=(time-at)*2.5;
   if(dt>=1)continue;
   glow(x+14*dt*sin(x),y+19*dt,10*(1-dt),.44*(1-dt),'#ffba89');
   dot(x,y+14*dt,2,1-dt)
  }
 }
 glow(...p,49,.49*shine);
 icePlum(...p,23+10*sin(u*PI),u*4.31+time*.46,shine);
 if(!carried&&u>=1){
  const k=clamp((age-duration5)/.77);
  for(let i=0;i<20;i++){
   let a=i*2.4,r=(27+58*rng(i))*k,px=p[0]+r*cos(a),py=p[1]+r*sin(a)+36*k*k;
   c.globalAlpha=(1-k)*.96;
   if(i%3)petal(px,py,a+3*k,1.19);else spark(px,py,4,1-k)
  }
 }
}
function iceArea(){
 c.beginPath();c.moveTo(350,586);c.lineTo(511,562);c.lineTo(590,497);c.lineTo(907,496);c.lineTo(1007,539);c.lineTo(1004,635);c.lineTo(799,704);c.lineTo(580,700);c.lineTo(462,637);c.closePath();c.clip()
}

function iceBranch(line,alpha){
 const p=line.path;
 if(p.length<2)return;
 c.save();c.lineCap='round';c.lineJoin='round';
 for(let j=1;j<p.length;j++){
  let [x,y]=p[j-1],[u,v]=p[j],m=1-j/p.length;
  const dx=u-x,dy=v-y,r=Math.min(5,hypot(dx,dy)*.18),sway=sin(j*2.1)*r;
  const twig=[[x,y],[x+.41*dx+sway,y+.41*dy+sway],[u,v]];
  inkLine(twig,1.4+3.1*m,'#422244',alpha*.83);
  inkLine(twig.map(([a,b])=>[a,b-1.4]),.8+1.15*m,'#ffd77e',alpha);
 }
 c.restore()
}
function drawFrost(lines){
 c.save();iceArea();
 for(const line of lines){
  let alpha=1-smooth((time-line.at-5)/2.2);
  if(!alpha)continue;
  iceBranch(line,alpha);
  line.buds.forEach(([x,y,at,i])=>{
   let u=smooth((time-at)/.39);
   const dx=i%2?11:-11,dy=-8-8*rng(i+6);
   const ty=y+dy*u,tx=x+dx*u;
   inkLine([[x,y],[tx,ty+5*u],[tx,ty]],2.3,'#692439',alpha);
   inkLine([[x,y],[tx,ty+5*u],[tx,ty]],1.15,'#ffdd85',alpha);
   c.save();c.translate(x,y);c.rotate(.7*i);
   c.fillStyle='#ffd478';c.beginPath();c.ellipse(0,5*u,2*u,6*u,-.42,0,2*PI);c.fill();c.restore();
   if(i%2===0)plum(x-8*u,y+9*u,5*u,-i,alpha);
   if(u<1)glow(x,y,20,(1-u)*alpha);
   plum(x+dx*u,y+dy*u,(9+6*rng(i))*u,i*.78,alpha)
  })
 }
 c.restore()
}
function winterBird(x,y,scale,sw,tilt,beat,rest=0){
 c.save();c.translate(x,y);c.rotate(tilt);c.scale(sw*scale,scale);
 const poly=(pts,fill)=>{c.beginPath();for(const [u,v] of pts)c.lineTo(u,v);c.closePath();c.fillStyle=fill;c.fill()};
 const oval=(l,t,w,h,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(l,t,w,h,0,0,2*PI);c.fill()};
 const wing=(back)=>{
  const tip=(back?1.4:.92)*beat;
  poly([[3,-1],[-3,-tip*15-3],[-23,-tip*24-2],[-18,-tip*16],[-23,-tip*16],[-14,-tip*7],[-10,0]],back?'#2a3755':'#1a2c4c');
  if(!back){
   poly([[0,-2],[-4,-tip*12-2],[-13,-tip*17],[-10,-tip*7]],'#508ab4');
   poly([[0,-1],[-8,-3-tip*7],[-11,-tip*7],[-7,0]],'#e2f6f5');
  }
 };
 if(!rest)wing(true);
 poly([[-2,0],[-35,6],[-32,9],[-20,8],[-33,13],[-20,11],[-3,4]],'#19314b');
 oval(-2,0,12,6,'#233953');oval(1,2,8,4,'#fff0d9');
 if(rest){poly([[5,-4],[-4,-6],[-17,2],[-4,1]],'#184f73');oval(-5,-2,5,2,'#92d1db')}
 else wing(false);
 oval(8,-4,6.7,6.7,'#18243a');poly([[13,-5],[20,-3],[13,-2]],'#d69646');oval(10,-5,1.2,1.2,'#fff4ce');
 if(rest){inkLine([[-2,4],[-1,9],[3,9]],1.2,'#332a36');inkLine([[4,4],[6,9],[9,9]],1.2,'#332a36')}
 c.restore()
}
function birdPosition(){
 const u=clamp((time-birdAt)/2.55);
 const v=birdOut?u:1-u;
 return [1209-447*v-85*sin(v*PI*2),492-295*v-150*sin(v*PI),u]
}
function flyingBird(){
 if(!birdOut&&time-birdAt>2.55)return;
 const [x,y,u]=birdPosition();
 if(u===1&&!birdOut)return;
 const rest=u===1;
 c.globalAlpha=1;
 winterBird(x,y,1.35-.22*sin(PI*u),rest||!birdOut?1:-1,rest?0:(-.28+.68*cos(PI*(birdOut?u:1-u)))*(birdOut?1:-1),sin(2*PI*5.2*time),rest)
}
function showFlock(d){
 for(let j=0;j<7;j++){
  let t=(d-.24*j)/4.25;if(t<=0||t>=1)continue;
  let x=1098-811*t+20*j,y=432-(189+13*j)*sin(2.11*t)-42*t+22*cos(j*3.55),s=.36+.64*sin(PI*t);
  c.save();c.translate(x,y);c.scale(-s,s);c.globalAlpha=clamp(Math.min(t,1-t)*9);
  const wing=sin(2*PI*t*(4+j*.15)+j);
  for(let side of [-1,1]){
   c.fillStyle=side===1?'#faf3df':'#a8b4d0';
   c.beginPath();c.moveTo(-6,0);c.quadraticCurveTo(7,-13*wing,-20*side,-26*wing-3);c.lineTo(-18*side,-18*wing);c.lineTo(-9,3);c.fill();
   inkLine([[-20*side,-25*wing-2],[-22*side,-22*wing],[-18*side,-17*wing]],2.5,'#41405c',c.globalAlpha);
  }
  inkLine([[-29,3],[-7,1]],1.3,'#353554',c.globalAlpha);
  inkLine([[-12,1],[5,0],[13,-3],[18,-3]],3.5,'#f9e8d8',c.globalAlpha);
  inkLine([[13,-3],[23,-4]],1.5,'#492f46',c.globalAlpha);
  c.restore()
 }
}
function snowFX(t,T){
 snowScape(T,t);
 drawFrost(traces);
 if(!quiet&&age>1&&age<3.78){
  let f=(age-1)/2.78;
  const way=[...paths5[site5],[365,335],[330,415],[288,452],[322,506]];
  for(let j=0;j<33;j++){
   let u=(f*1.2-j/135)*10;if(u<0||u>=10)continue;
   let i=Math.floor(u),[x,y]=way[i],[x1,y1]=way[i+1],v=u-i;
   let px=x+(x1-x)*v,py=y+(y1-y)*v;
   if(j===0)spark(px,py,9,1);
   else if(j%5===0)glow(px,py,16,.42*(1-j/33));
   dot(px,py,3,1-j/33)
  }
  for(let i=0;i<62;i++){
   let x=251+768*rng(i+71),y=109+212*rng(i+5),a=1-Math.abs(f-Math.abs(x-bud[0])/835)/.13;
   if(a>0)spark(x,y,4,a)
  }
 }
 if(!quiet)glow(845,371,161,.36*sin(smooth((t-.58)/.38)*PI));
 if(lit)glow(1374,286,66,.085+.02*cos(T*2));
 if(!gl&&!lit){c.globalAlpha=.67;c.fillStyle='#151f42';c.fillRect(1328,254,84,91)}
 for(let e of events){
  let {kind,x,y,at}=e;const d=time-at;if(kind==='puff')[x,y]=posed(J.neck,1016,554);if(d<0)continue;
  if(kind==='branch'||kind==='powder'){
   for(let i=0;i<54;i++){
    const u=(d-rng(i+3)*.43)*(.31+.18*rng(i+8));
    if(u<0||u>1)continue;
    const px=x+161*(rng(i)-.5)+u*105+41*sin(u*5+i),py=y+u*(681-y);
    c.globalAlpha=sin(PI*u);
    if(kind==='branch')petal(px,py,u*10+i,.72+rng(i+12)*.92);
    else dot(px,py,2+Math.round(5*rng(i)),sin(PI*u),'#fffaff')
   }
  }else if(kind==='puff'){
   for(let i=1;i<22;i++){
    const u=(d-i*.018)/1.25;
    if(u<0||u>1)continue;
    glow(x-112*u+8*cos(i),y-24*u-28*u*u+14*sin(i)*u,5+24*u,.15*sin(PI*u),'#e4f6ff')
   }
  }else if(kind==='flock')showFlock(d);
  else if(kind==='lantern'){
   for(let i=0;i<8;i++)glow(1374-i*2+8*cos(i),358+i*13,17,clamp(1-4*Math.abs(d-i*.1)))
  }else if(kind==='chime')glow(x,y,37,clamp(.51*exp(-3*d)*(1+cos(9*d))));
 }
 flyingBird();drawPlumFlight()
}

// 山口只有一副底景，双鹤在可单独遮挡的中景飞行。冰梅由前景绘制，起飞后只剩冰纹。
let plumArt;
function openMountainPass(image,i){
 if(i===0){
  // 让冰上和枝头是同一朵梅。只保留花萼范围内的花瓣和花心。
  plumArt=sprite(58,57,g=>{
   g.beginPath();
   g.moveTo(19,19);g.bezierCurveTo(7,-3,44,-3,40,19);
   g.bezierCurveTo(59,5,62,36,44,36);g.bezierCurveTo(58,53,29,59,28,41);
   g.bezierCurveTo(19,58,-1,46,11,33);g.bezierCurveTo(-7,24,11,6,19,19);g.fill();
   g.globalCompositeOperation='source-in';g.drawImage(image,901,261,58,57,0,0,58,57);
   // 枝条从花瓣边缘经过，保留朱红花瓣，不随冰梅一起带走棕色枝条。
   const tile=g.getImageData(0,0,58,57),p=tile.data;
   for(let k=0;k<p.length;k+=4)p[k+3]*=smooth((p[k]-94)/62);
   g.putImageData(tile,0,0)
  })
 }
 const plate=layer(),g=plate.getContext('2d');
 g.drawImage(image,0,0);
 function feather(x,y,w,h,dx,dy){
  const chip=Object.assign(document.createElement('canvas'),{width:w,height:h}),q=chip.getContext('2d');
  q.drawImage(image,x+dx,y+dy,w,h,0,0,w,h);
  q.globalCompositeOperation='destination-in';
  q.scale(1,h/w);const halo=q.createRadialGradient(w/2,w/2,.31*w,w/2,w/2,.5*w);
  halo.addColorStop(0,'#000');halo.addColorStop(1,'#0000');
  q.fillStyle=halo;q.fillRect(0,0,w,w);g.drawImage(chip,x,y)
 }
 feather(868,398,77,58,-88,1);
 feather(916,382,71,58,63,0);
 feather(657,565,102,94,-58,0);
 return plate
}
function cranePath(j,T){
 // 斜椭圆投影的长轴沿山谷，转向时缩短身体投影。快扇两次，接一段滑翔。
 const a=.92+T*.398+j*.24,u=sin(a),v=cos(a);
 const scale=.79+.142*u-j*.068,flap=sin(8.57*T+j*2.43+.7*sin(T*.87));
 const effort=.28+.72*smooth((sin(1.71*T+j*.78)+.54)*1.4);
 const beat=.36+.9*flap*effort;
 const x=838+201*v+8*sin(2*a+j),y=389+29*u+14*v-16*j+4*sin(2.18*T+j)-3*beat;
 return {x,y,beat,scale,heading:-u,lean:-.16*v+.046*flap}
}
function craneDistance(x,y){
 let best=Infinity;
 for(let j=0;j<2;j++){
  const p=cranePath(j,idleTime());best=Math.min(best,hypot(x-p.x,y-p.y))
 }
 return best
}
function drawCranes(T){
 const g=umbrella;
 g.clearRect(0,0,W,H);
 function bird({x,y,beat,scale,heading,lean}){
  g.save();g.translate(x,y);g.rotate(lean);g.scale(heading<0?-scale:scale,scale);
  const turn=.23+.77*Math.abs(heading);
  const poly=(points,col)=>{
   g.fillStyle=col;g.beginPath();for(const p of points)g.lineTo(...p);g.closePath();g.fill()
  };
  const line=(pts,w,col)=>{
   g.beginPath();g.lineWidth=w;g.strokeStyle=col;for(const p of pts)g.lineTo(...p);g.stroke()
  };
  function wing(side){
   const far=side<0,reach=side*(1-turn)*28,fold=far?.81:1;
   const tip=fold*beat*23,elbow=-9*turn+reach*.45,outer=-21*turn+reach;
   const hy=-6.3-tip*.47;
   poly([[5*turn,-1],[elbow,hy],[outer-6,-tip-4],[outer+2,-tip*.72-1],[elbow-3,hy+6],[-8*turn,2]],far?'#7286ab':'#f7eee0');
   poly([[elbow-1,hy+2],[outer-9,-tip-4],[outer-6,-tip],[outer-8,-tip],[outer-3,-tip+2],[outer-4,-tip+4],[elbow-3,hy+7]],far?'#344972':'#1f3758');
   line([[elbow+7,hy+4],[elbow-1,hy],[outer-6,-tip-4]],1.25,'#f7f1ee');
  }
  g.lineCap='round';g.lineJoin='round';
  wing(-1);
  for(const d of [-1,1])line([[-7*turn,1],[-22*turn,d+4],[-30*turn-1,d*1.7+4]],1.55,'#2d3f60');
  g.scale(turn,1);
  poly([[-18,3],[-9,-3],[1,-4],[10,-2],[16,-4],[11,1],[1,4],[-8,4]],'#405583');
  poly([[-16,1],[-8,-3],[3,-4],[10,-2],[6,1],[-6,2]],'#fff4df');
  line([[6,0],[12,-1],[20,-6],[24,-6]],3.1,'#262e47');
  line([[7,-1],[14,-3],[20,-7],[23,-7]],1.38,'#fff3df');
  line([[23,-6],[31,-6]],1.27,'#6b3944');
  g.fillStyle='#e74836';g.fillRect(20,-9,4,2);
  g.scale(1/turn,1);wing(1);g.restore()
 }
 bird(cranePath(1,T));bird(cranePath(0,T))
}
function frostBreath(T){
 if(quiet)return;
 const [snoutX,snoutY]=posed(J.neck,1015,555);
 const [eyeX,eyeY]=posed(J.neck,1034,539);
 const [faceX,faceY]=posed(J.face,1129,464);
 // 眨眼和羊鼻处的雾气跟随关节，不随手势在雪地上飘移。
 const blink=(x,y,size,offset)=>{
  const d=T+offset;
  if(d%4.71>.15&&Math.abs(d%8.6-2.6)>.065)return;
  inkLine([[x-size,y],[x+size,y]],size*1.6,'#edb887');
  inkLine([[x-size,y-.7],[x,y+.5],[x+size,y-.6]],1.23,'#482735')
 };
 blink(eyeX,eyeY,3,1.27);blink(faceX,faceY,2.1,2.13);
 for(let j=0;j<2;j++){
  const at=j?(T+2.2)%4.37:(T+.34)%3.77;
  if(at>1.97)continue;
  for(let i=0;i<10;i++){
   const q=(at-i*.052)/1.36;
   if(q<=0||q>1)continue;
   const size=j?.56:1,tx=j?faceX-4:snoutX,ty=j?faceY+6:snoutY;
   const x=tx-size*(9+76*q+q*11*sin(i*.8))+breeze*q*15;
   const y=ty+size*(2-33*q*q+11*q*cos(i*2.4));
   glow(x,y,size*(4+24*q),(.085+.038*cos(i))*sin(PI*q),'#d6eeff')
  }
 }
}
function snowScape(T,t){
 drawCranes(T);
 frostBreath(T);
 const [lampX,lampY]=posed(J.cage,1210,501);
 glow(lampX,lampY,28,.16+.08*sin(T*2.61));
 if(!birdOut&&time-birdAt>2.55){
  // 一只小雀栖在笼内，格栅覆在前方。
  c.save();c.translate(lampX,lampY+6);c.rotate(joints[J.cage*4+1]);
  c.globalAlpha=.94;winterBird(0,0,.36+.012*cos(T*5),-1,.13*sin(T*3.34),0,1);
  for(let i=-2;i<=2;i++)inkLine([[i*6,-12],[i*6,11]],1.3,'#edb446',.86);
  c.restore()
 }
 if(quiet)return;
 // 天光在冰裂纹上游移，风扫过树梢时才簌簌落雪。
 for(let i=0;i<68;i++){
  const u=(rng(i+810)+T*(.24+.13*rng(i)))%1;
  const v=rng(i+411),x=730+156*(rng(i+31)-.52)+44*t+76*(v-.5),y=490+96*v;
  const a=sin(PI*u);
  c.globalAlpha=.42*a*a;c.fillStyle=t>.66?'#ffeca4':'#ffeae1';
  c.fillRect(x,y,2+Math.round(15*rng(i+4)),1+i%2)
 }
 for(let i=0;i<83;i++){
  const start=rng(i+11)*1.27,s=(T+5.96-start)%6.76,u=s/(2.37+.62*rng(i));
  if(u<0||u>1)continue;
  const [x,y]=[[323,153],[475,201],[610,128],[816,197],[944,238],[1327,177],[1467,148]][i%7];
  const dx=90*(rng(i+93)-.5)+78*u+23*sin(u*4+i)*u;
  const dy=u*(126+153*u);
  const a=sin(PI*Math.pow(u,.67));
  if(t>.35&&i%4===0){c.globalAlpha=a;petal(x+dx,y+dy,i+u*9,.92)}
  else dot(x+dx,y+dy,1+i%4,a*.85,'#f3fbff')
 }
}

// 后景雪在亭与梅枝后，近景雪用独立透明画布覆盖前景，过绢边渐隐，不进入底部操作区。
const veil=layer(),airG=veil.getContext('2d');
veil.dataset.seasonAir='';veil.setAttribute('aria-hidden','true');veil.hidden=true;
veil.style.cssText='pointer-events:none;position:absolute;'+(host?
 'left:50%;top:50%;transform:translate(-50%,-50%);width:min(100%,177.77778dvh);height:auto;aspect-ratio:16/9':
 'inset:0;width:100%;height:100%');
cv.after(veil);
function sprite(w,h,paint){
 const v=Object.assign(document.createElement('canvas'),{width:w,height:h});
 paint(v.getContext('2d'),w,h);return v
}
const flakes=[0,1,2,3].map(i=>sprite(32,32,(g)=>{
 const radius=[2,4,6,11][i],b=g.createRadialGradient(16,16,0,16,16,radius);
 b.addColorStop(0,'#ffffff');b.addColorStop(.24,'#f5fcffd5');b.addColorStop(.59,'#e0efff2b');b.addColorStop(1,'#c4e3ff00');
 g.fillStyle=b;g.fillRect(0,0,32,32);
 if(i!==3){
  const r=i+1;g.fillStyle='#fbffff';g.fillRect(16-r,15,2*r,2);g.fillRect(15,16-r,2,2*r)
 }
}));
const mistBand=sprite(640,114,(g,w,h)=>{
 for(let i=0;i<102;i++){
  const x=77+rng(i+22)*(w-154),y=51+23*sin(x*.018)+rng(i+4)*31,r=19+rng(i)*68;
  g.save();g.translate(x,y);g.scale(1,.22+rng(i+16)*.17);
  const b=g.createRadialGradient(0,0,0,0,0,r);
  b.addColorStop(0,'#d1eaff50');b.addColorStop(1,'#b2d3ff00');g.fillStyle=b;g.fillRect(-r,-r,r*2,r*2);g.restore()
 }
});
function softClouds(g,T,storm=false){
 g.save();
 for(let i=0;i<7;i++){
  const rate=storm?16+i*2:7+i,space=W+1300;
  const x=(i*405+388+rate*T)%space-1000;
  const y=storm?84+57*(i%5):116+48*(i%6);
  g.globalAlpha=(storm?.135:.15)+.062*sin(i+T*.56);
  g.drawImage(mistBand,x,y,storm?1072:812,storm?162:88);
 }
 g.restore()
}
const drift=Array.from({length:586},(_,i)=>{
 const depth=i<302?0:i<472?1:i<560?2:3;
 return {x:rng(i+79)*(W+64),y:rng(i+630)*739,k:rng(i+498)*6.28,speed:[41,74,116,171][depth]*(.75+.67*rng(i+1222)),
  arc:[7,12,19,26][depth]*(.8+rng(i+191)),opacity:[.55,.86,.94,.78][depth]*(.6+.39*rng(i+83)),depth}
});
function snowFall(g,T,t,near){
 // 横风对所有雪花有共同的积分位移。每片雪另有不同的迎风面积、翻滚和落速。
 const start=near?302:0,end=near?drift.length:302,air=T*17-18*cos(1.26*T)-9*cos(.93*T-.49);
 g.save();
 for(let i=start;i<end;i++){
  const {x,y,k,speed,arc,opacity,depth}=drift[i];
  const u=(y+speed*T)%739;
  const side=air*(.46+depth*.47)+arc*(sin(T*1.39+k)+.53*sin(T*2.38+k*3));
  const a=(x+side+W+64)%(W+64)-32,b=u+5*sin(k*3+T*2.04);
  const fade=smooth((b-19)/90)*smooth(((near?735:592)-b)/111)*smooth(Math.min(a,W-a)/166);
  const alpha=opacity*fade*(.83+.17*sin(T*2.43+k))*(1-t*.66)*(depth===3?.69:1);
  if(alpha<.04)continue;
  g.globalAlpha=alpha;
  if(!depth){g.fillStyle='#eaf7ff';g.fillRect(Math.round(a),Math.round(b),1+(i%2),2)}
  else g.drawImage(flakes[depth-(i%3===0?1:0)],Math.round(a)-16,Math.round(b)-16)
 }
 g.restore()
}
let stillAirKey='';
function paintAir(t){
 veil.hidden=cv.hidden;
 if(veil.hidden)return;
 // 减少动态时固定同一层雪雨，仍响应换卷、染色、风向和雨势的主动操作。
 const key=quiet?[+rain,t,dye,dropsCool,dropsWarm,Math.round(gust*50),Math.round(weather*50)].join('/'):'';
 if(key&&key===stillAirKey)return;
 stillAirKey=key;
 const T=idleTime(),g=airG;
 g.clearRect(0,0,W,H);g.save();
 if(rain)nearRain(g,T,t);
 else {g.translate(W,0);g.scale(-1,1);snowFall(g,T,t,true)}
 g.restore()
}
// 每一层按固定雨滴落速积分。近景掠过镜前，中景受伞和檐口遮挡，远雨在城内形成轻雾。
const rainField=Array.from({length:1824},(_,i)=>{
 const d=i<1056?0:i<1584?1:2;
 return {x:rng(i+713)*1910-143,y:rng(i+131)*792,
  speed:[446,672,971][d]*(.78+.58*rng(i+15)),len:[10,19,38][d]*(.57+.79*rng(i+2001))}
});
function rainSlope(T){
 return -.126-.047*sin(T*.91)-.037*sin(T*2.23)-.28*gust+.018*breeze
}
function sheets(g,T,depth,t){
 const [first,last]=[[0,1056],[1056,1584],[1584,1824]][depth];
 const wind=rainSlope(T),height=[555,705,734][depth];
 const clock=quiet?0:depth===0?T:rainClock;
 g.save();
 for(let j=0;j<6;j++){
  g.lineWidth=[.86,1.44,1.68][depth]*(j%2?.8:1.09);
  g.strokeStyle=t>.32&&j%3===0?dropsWarm||'#ffe8a4':j===5?'#ffffff':dropsCool||'#bde9ff';
  g.globalAlpha=[.23,.39,.37][depth]*(.57+.11*j)*(1+.58*weather);
  g.beginPath();
  for(let i=first+j;i<last;i+=6){
   const p=rainField[i],y=(p.y+p.speed*clock)%(height+65)-65;
   const x=p.x+(y-height*.37)*wind+11*sin(T*.64+i);
   if(x<1||x>W||depth!==0&&(x<48||x>W-48))continue;
   if(!depth&&(y>508&&i%3||y<63&&(x<576||x>1318)))continue;
   if(depth===1&&(x>723&&x<1028&&y>262&&y<607||x>994&&x<1478&&y>eaveY(x)&&y<505))continue;
   if(depth===2&&(x<496||x>1320)&&y<105)continue;
   const len=p.len*(1+.39*weather)*clamp((height-y)/48);
   g.moveTo(x,y);g.lineTo(x+len*wind,y+len)
  }
  g.stroke()
 }
 g.restore()
}
function nearRain(g,T,t){sheets(g,T,2,t)}

// 远城、石桥和锦江处在卷台之后；落在卷内的石街、织坊、柳树和人物各有自己的落脚线。
let riverside,cityShop,bridgeArt,riverArt,lanternGlow,quay,riverStrip;
// 河面、灯影、两艘船、拱桥行人、远雨和云雾独立更新，共用开场与展开后的镜头。
const cityLayers=[
 (g,T)=>softClouds(g,T,true),riverFlow,panelLights,
 (g,T)=>skiff(g,T,1),drawBridge,(g,T)=>skiff(g,T,0),(g,T,mix)=>sheets(g,T,0,mix)
];
const bank={left:294,top:42,scale:.72};
const cityX=x=>bank.left+x*bank.scale,cityY=y=>bank.top+y*bank.scale;
function prepareCity(city,shop){
 riverside=city;cityShop=shop;
 quay=buildQuay();
 if(gl){upload(6,cityShop);upload(7,quay)}
 lanternGlow=sprite(96,96,g=>{
  const light=g.createRadialGradient(48,48,1,48,48,48);
  light.addColorStop(0,'#fff9bb');light.addColorStop(.12,'#ffcd68c7');
  light.addColorStop(.41,'#ff9a3656');light.addColorStop(1,'#ffa33900');
  g.fillStyle=light;g.fillRect(0,0,96,96)
 });
 // 挖出三个桥洞，另留两侧石岸。船有沿桥前行及穿洞两条水路。
 bridgeArt=sprite(934,230,g=>{
  g.translate(0,-350);
  const edge=new Path2D('M57 509L105 497L218 461L332 414L435 389L495 389L562 390L672 421L802 455L899 490L934 492V568H0V505Z M184 570V549C186 474 307 475 325 550V570Z M370 570V549C384 400 591 401 630 549V570Z M688 570V553C693 491 790 480 807 551V570Z');
  // 夜航灯与桥柱保留在轮廓上方。
  g.save();g.clip(edge,'evenodd');g.drawImage(city,0,0);g.restore();
  for(const [x,y] of bridgeLights)g.drawImage(city,x-7,y-8,14,36,x-7,y-8,14,36);
  const sides=g.createLinearGradient(0,0,926,0);
  sides.addColorStop(0,'#0000');sides.addColorStop(.14,'#000');sides.addColorStop(.86,'#000');sides.addColorStop(1,'#0000');
  g.globalCompositeOperation='destination-in';g.fillStyle=sides;g.fillRect(0,350,934,230)
 });
 riverStrip=sprite(W,117,()=>{}).getContext('2d');
 riverArt=sprite(2172,157,g=>g.drawImage(city,0,567,2172,157,0,0,2172,157));
}
const bridgeLights=[[164,456],[338,411],[447,380],[562,384],[673,422],[802,459]];
function citySky(day){
 const sky=layer(),g=sky.getContext('2d');
 g.fillStyle=day?'#051728':'#071829';g.fillRect(0,0,W,H);
 const roof=sprite(W,593,q=>{
  const {left,top,scale}=bank;
  // 远城延伸至画幅两端。用暗处的鳞瓦衔接画卷外的留白，而不复制标志性的城楼与高塔。
  q.drawImage(riverside,1616,0,556,724,-33,top-4,413,529);
  const shore=sprite(2172,724,s=>{
   s.drawImage(riverside,0,0);
   // 桥背后的沿河店铺比桥面略暗，透过桥洞仍可见成排的窗灯。
   s.save();
   const fill=new Path2D('M69 481L259 404L377 351L601 353L814 423L935 472L929 570H63Z');
   s.clip(fill);
   s.drawImage(riverside,864,292,1121,274,60,341,889,226);
   s.fillStyle='#3654767d';s.fillRect(20,322,943,248);s.restore();
   s.globalCompositeOperation='destination-in';
   const fade=s.createLinearGradient(0,0,102,0);fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
   s.fillStyle=fade;s.fillRect(0,0,2172,724)
  });
  q.drawImage(shore,left,top,2172*scale,724*scale);
  q.globalCompositeOperation='destination-in';
  const f=q.createLinearGradient(0,top-4,0,top+724*scale);
  f.addColorStop(0,'#0000');f.addColorStop(.15,'#000');f.addColorStop(.83,'#000');f.addColorStop(.99,'#0000');
  q.fillStyle=f;q.fillRect(0,0,W,593);
 });
 g.drawImage(roof,0,0);
 const fog=g.createLinearGradient(0,10,0,565);
 for(const [v,col] of (day?[[0,'#0414248c'],[.32,'#11757546'],[.50,'#df86512c'],[.71,'#4c535c1e'],[1,'#071925e8']]:
  [[0,'#0617338a'],[.35,'#1a465733'],[.58,'#6fa7b929'],[.78,'#13345020'],[1,'#071425c9']]))fog.addColorStop(v,col);
 g.fillStyle=fog;g.fillRect(0,0,W,575);
 // 一盏盏窗灯沿河铺开。转伞后雨幕变成金线，天光从高塔后透过。
 if(day){
  const sun=g.createRadialGradient(781,247,18,781,247,478);
  sun.addColorStop(0,'#ffe7ae60');sun.addColorStop(.38,'#f1a46647');sun.addColorStop(1,'#ff8f6500');
  g.globalCompositeOperation='screen';g.fillStyle=sun;g.fillRect(170,0,1310,471);
  g.globalCompositeOperation='source-over';
  const p=g.getImageData(0,0,W,565),d=p.data;
  for(let i=0;i<d.length;i+=4){
   const hi=smooth((d[i]-d[i+2]*.81-12)/69);
   d[i]=d[i]*.91+hi*46;d[i+1]=d[i+1]*1.01+hi*23;d[i+2]=d[i+2]*.94+hi*6
  }
  g.putImageData(p,0,0)
 }
 const hem=g.createLinearGradient(0,0,W,0);
 for(const [pos,col] of [[0,'#041020db'],[.15,'#05152889'],[.29,'#07132110'],[.55,'#07132104'],[.83,'#07132243'],[1,'#030d21de']])hem.addColorStop(pos,col);
 g.fillStyle=hem;g.fillRect(0,0,W,H);
 const base=g.createLinearGradient(0,405,0,572);
 base.addColorStop(0,'#06152500');base.addColorStop(1,'#061525');g.fillStyle=base;g.fillRect(0,405,W,H);
 return sky
}
function lampSpot(g,x,y,r,a){
 if(a<.005)return;
 g.save();g.globalCompositeOperation='screen';g.globalAlpha=clamp(a);
 g.drawImage(lanternGlow,x-r,y-r,2*r,2*r);g.restore()
}
function bridgeDeck(x){
 return 403+Math.pow(Math.min(1,Math.abs(x-488)/396),1.68)*95
}
function crossing(g,T,j){
 const dir=j%2?1:-1,u=(T*(.043+.009*rng(j))+[.17,.29,.43,.84,.68][j])%1;
 const x=149+681*(dir>0?u:1-u),step=sin(T*8.93+j*14),y=bridgeDeck(x);
 g.save();g.translate(x,y-Math.abs(step)*1.22);
 g.globalAlpha=smooth(u*18)*smooth((1-u)*18);
 const k=.96+.22*rng(j+84);g.scale(dir*k,k);
 function line(col,w,x0,y0,x1,y1){
  g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()
 }
 for(let h of [-1,1])line('#182635',3,h*2,-15,h*step*6,0);
 g.fillStyle='#10223c';g.fillRect(-4,-28,8,9);
 g.fillStyle='#e3ad75';g.fillRect(2,-26,3,4);
 g.fillStyle=['#1a444b','#9f4127','#346987','#192b43','#975a36'][j];
 g.beginPath();g.moveTo(-4,-20);g.lineTo(4,-21);g.lineTo(10,-5);g.lineTo(-8,-5);g.fill();
 line('#f5c698',1,5,-35,5,-14);line('#242338',3,0,-19,5,-14);
 const color=['#edac5e','#aa2731','#c9d2c0','#e0a768','#9c2234'][j];
 g.translate(4,-29);g.rotate(.09+.047*step);
 g.fillStyle='#1a2d44';g.beginPath();g.ellipse(0,1,18,3,0,0,2*PI);g.fill();
 g.fillStyle=color;g.beginPath();g.moveTo(-18,0);g.quadraticCurveTo(0,-21,18,0);g.fill();
 line('#fff1b9',1,-12,-4,0,-10);line('#492733',2,0,-10,0,-13);g.restore()
}
function drawBridge(g,T,mix){
 g.save();
 // 石桥比城墙更近。卷台转动时保持塔与天空固定，仅桥面和江上人物发生少量视差。
 g.translate(bank.left-theta*268,bank.top-pitchView*116);
 g.scale(bank.scale,bank.scale);
 for(let j=0;j<5;j++)crossing(g,T,j);
 g.drawImage(bridgeArt,0,350);
 if(mix>0||well>0){
  g.save();g.globalCompositeOperation='screen';
  for(let j=0;j<26;j++){
   const x=185+23*j;
   const q=Math.max(.32*mix,.86*well*bellCurve((j/25-(time-echoAt)*.89)*5));
   g.strokeStyle='#ffc869';g.globalAlpha=q;g.lineWidth=1.96;
   g.beginPath();g.moveTo(x,bridgeDeck(x)+9);g.lineTo(x+22,bridgeDeck(x+22)+9);g.stroke()
  }
  g.restore()
 }
 for(const [i,[x,y]] of bridgeLights.entries()){
  // 五音与五盏桥灯逐一对应，檐下、石街和拱桥回放共用同一组落点。
  const note=i&&!quiet?exp(-3.1*Math.max(0,time-rainNotes[i-1])):0;
  const passing=quiet?0:bellCurve((age-2.02-i*.158)/.24);
  const litUp=Math.max(note,passing);
  lampSpot(g,x,y,29+litUp*68,.38+.17*sin(T*4+i)+.32*mix+.64*litUp);
  if(litUp>.03||mix>.1){
   g.save();g.globalCompositeOperation='screen';
   const amp=.18*mix+.82*litUp;
   g.fillStyle='#ffdc88';g.globalAlpha=amp;
   g.fillRect(x-2,y-7,4,15);
   for(let j=0;j<19;j++){
    const v=j/18,dx=sin(2.6*j+i+T*4.77)*(2+v*8);
    g.globalAlpha=amp*(1-v)*(.56+.29*sin(4*j+T*5.3));
    g.fillRect(x+dx-6,571+v*68,12+4*cos(j*.87+T*2.5),1.9)
   }
   g.restore()
  }
 }
 g.restore()
}
function cityLife(g,T,mix){
 if(weather>.01){
  g.save();g.fillStyle='#001937';g.globalAlpha=.37*weather;
  g.fillRect(0,0,W,511);g.restore()
 }
 for(const draw of cityLayers)draw(g,T,mix);
}

function riverFlow(target,T,mix){
 // 每一排波纹按离岸距离获得不同的波长、相位和反光。江水在城下，石阶倒影在卷上。
 const g=riverStrip;
 g.clearRect(0,0,W,117);g.save();
 const x=bank.left,y=0,scale=bank.scale;
 for(let row=0;row<112;row+=2){
  const v=row/112;
  const a=sin(row*.42-T*2.46)+.82*sin(1.56*row+T*4.52);
  g.globalAlpha=(1-smooth((row-82)/27))*(.65+.28*mix);
  g.drawImage(riverArt,0,Math.min(154,row/scale+a*v+2),2172,3,x+a*(1+3*v),y+row,2172*scale,2.4)
 }
 for(let j=0;j<150;j++){
  const u=rng(j+679),v=rng(j+191);
  const glow=.48+.42*sin(T*(1.31+u*2.91)+j*4.6);
  const px=364+u*958+8*sin(T*.76+v*14),py=y+v*86;
  g.fillStyle=j%4===0?'#ffe9ae':'#96dbf3';
  g.globalAlpha=(.18+.1*mix)*glow;g.fillRect(px,py,1+v*(5+12*rng(j+8)),1.36);
 }
 // 水面两端和远城一起隐入夜色，画卷后方不出现横截面。
 g.globalCompositeOperation='destination-in';g.globalAlpha=1;
 const wall=g.createLinearGradient(0,0,W,0);
 wall.addColorStop(.18,'#0000');wall.addColorStop(.32,'#000');wall.addColorStop(.63,'#000');wall.addColorStop(.88,'#0000');
 g.fillStyle=wall;g.fillRect(0,0,W,117);
 g.restore();target.drawImage(g.canvas,0,cityY(567))
}
const riverWindows=[[738,187,49],[741,230,48],[741,278,55],[741,319,49],[1500,291,54],
 [1529,230,41],[1436,465,57],[1074,474,36],[1152,479,44],[932,343,22],[537,319,11],
 [286,359,17],[253,293,22],[1724,398,22],[1107,372,37],[1118,404,31],[1291,443,41]];
function panelLights(g,T,mix){
 for(const [i,[x,y,r]] of riverWindows.entries()){
  const window=sin(.76*T+i*3.86)+.52*sin(1.67*T+2.7*i);
  const wake=quiet?0:bellCurve((age-2.57-.0007*Math.abs(x-630)-(330-y)*.0025)/.35);
  const key=clamp(.34+.19*window+.31*mix)+.86*wake;
  lampSpot(g,cityX(x),cityY(y),r,key*.52)
 }
 g.save();
 g.globalAlpha=.2+.12*sin(.522*T);
 g.drawImage(mistBand,209+67*sin(T*.28),288,640,87);
 g.restore()
}
function sail(T,j){
 const speed=j?.036:.029;
 const p=(T*speed+(j?.742:.291))%1;
 const x=j?1150-875*p:268+p*1080;
 const y=cityY(577)+(j?4:39)+2.1*sin(T*2.08+j);
 return {x,y,dir:j?-1:1,k:j?.54:.91,a:smooth(p*8)*smooth((1-p)*8)}
}
function skiff(g,T,j){
 const {x,y,dir,k,a}=sail(T,j),stroke=sin(2.3*T+j*4);
 g.save();
 g.translate(x,y);g.scale(k*dir,k);
 const line=(x,y,u,v,w,col)=>{
  g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
 };
 g.globalAlpha=a;
 // 水线、船灯的破碎倒影和桨叶溅起的水波。
 for(let i=0;i<23;i++){
  const h=i*.98,dx=4*sin(i*5.3+T*4.7),len=13+11*sin(i*1.52+T*4.23);
  g.globalAlpha=a*(1-i/23)*(.49+.28*sin(i+T));
  g.fillStyle=i%3?'#ffb85c':'#ffdc95';g.fillRect(24+dx-len*.5,h,len,1.11);
  g.fillStyle='#8ad4f6';g.fillRect(-74-i*2+10*dx,h*.31,5+i,1)
 }
 g.globalAlpha=a;g.rotate(.019*sin(2.36*T));
 const hull=new Path2D('M-72 -14 Q-16 -6 39 -13L70 -23L52 -5Q23 1 -49 0Z');
 g.fillStyle='#122235';g.fill(hull);
 line(-68,-13,40,-12,2.3,'#b96731');line(40,-12,69,-22,2,'#e08a42');
 line(-48,-3,51,-6,1.45,'#635344');
 // 竹篷采用带弧度的分节篾片，舱下保留暖色灯光。
 g.beginPath();g.moveTo(-32,-13);g.quadraticCurveTo(-32,-42,-16,-42);g.lineTo(9,-42);g.quadraticCurveTo(24,-42,27,-13);g.closePath();
 const shade=g.createLinearGradient(0,-42,0,-14);
 shade.addColorStop(0,'#d89448');shade.addColorStop(.15,'#75442b');shade.addColorStop(.32,'#ab6530');shade.addColorStop(1,'#281d21');
 g.fillStyle=shade;g.fill();
 for(let i=-24;i<13;i+=7){
  g.beginPath();g.moveTo(i+8,-41);g.quadraticCurveTo(i-1,-39,i,-13);
  g.lineWidth=1.55;g.strokeStyle='#422c29';g.stroke();
  line(i+4,-39,i+10,-41,1.23,'#d69851')
 }
 g.fillStyle='#35262a';g.beginPath();g.ellipse(18,-25,9.7,14,0,0,PI*2);g.fill();
 line(34,-13,31,-49,2,'#532c23');line(30,-49,42,-49,2,'#b08752');
 const lamp=40+2.5*sin(T*2.87);
 line(41,-49,lamp,-43,1.3,'#4d2325');g.fillStyle='#ff601e';g.fillRect(lamp-4,-43,8,13);
 g.fillStyle='#fff2a7';g.fillRect(lamp-3,-41,6,9);lampSpot(g,lamp,-36,28,a*.9);
 // 船夫随桨前倾，桨尾描出一圈水痕。
 g.globalAlpha=a;
 const shoulder=-47+stroke*4,handle=shoulder-7+5*stroke;
 line(-48,-13,shoulder,-32,8,'#152535');line(-47,-14,-52,-21,3,'#825333');
 line(shoulder,-32,handle,-26,4,'#8e5937');
 g.fillStyle='#171c28';g.fillRect(shoulder-3,-38,7,8);
 g.fillStyle='#ab6e37';g.beginPath();g.moveTo(shoulder-11,-37);g.lineTo(shoulder,-45);g.lineTo(shoulder+11,-37);g.fill();
 line(shoulder-10,-37,shoulder+10,-37,1.5,'#dda45f');
 line(handle+5,-33,-71-11*stroke,3+stroke*2,2.1,'#9e6b38');
 g.globalAlpha=.6*a;g.beginPath();g.strokeStyle='#d7effa';g.lineWidth=1;
 g.ellipse(-73-11*stroke,2,9+stroke*4,2.3,0,0,PI*2);g.stroke();
 g.restore()
}

// 石街临水的一侧是低石矶，中央留出下船的踏步。檐雨与积水在这条线上分开。
function buildQuay(){
 return sprite(W,124,g=>{
  g.translate(0,-375);
  const line=(x,y,x1,y1,w,color)=>{
   g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.strokeStyle=color;g.lineWidth=w;g.stroke()
  };
  const quad=(pts,col)=>{
   g.fillStyle=col;g.beginPath();for(const point of pts)g.lineTo(...point);g.fill()
  };
  function pillar(x,y){
   const grad=g.createLinearGradient(x-9,y,x+9,y);
   for(const [a,col] of [[0,'#233e50'],[.13,'#568598'],[.28,'#29455d'],[.78,'#192c39'],[.88,'#416175'],[1,'#1c394e']])grad.addColorStop(a,col);
   g.fillStyle=grad;g.fillRect(x-8,y-43,16,45);
   for(const [dy,w,h] of [[-42,20,6],[-7,21,6],[-2,25,4]]){
    g.fillStyle=grad;g.fillRect(x-w/2,y+dy,w,h);
    g.fillStyle='#75a6b6';g.fillRect(x-w/2,y+dy,w,1.32);
    g.fillStyle='#102835';g.fillRect(x-w/2,y+dy+h,w,1.31)
   }
   quad([[x-11,y-43],[x-4,y-50],[x+5,y-50],[x+11,y-43]],'#436276');
   line(x-9,y-44,x-4,y-50,1.5,'#99d7e4');line(x-4,y-50,x+6,y-50,1.5,'#75adbf')
  }
  // 街面是前方石材，远景反光从石矶的上沿到背后自然延伸。
  for(let i=0;i<3;i++){
   const y=436+i*10;
   g.fillStyle=i%2?'#193446':'#224859';g.fillRect(539-i*22,y,283+i*48,18);
   line(539-i*22,y,822+i*25,y,2.2,'#5c97aa');
   line(539-i*22,y+6,822+i*25,y+6,3,'#102433');
   for(let j=0;j<92;j++){
    g.fillStyle=j%4===0?'#d6b18177':'#77b0c663';g.fillRect(557+rng(i+j+120)*243,y+1+4*rng(j+267),1+8*rng(j+392),1)
   }
  }
  for(const [a,b] of [[260,555],[792,1210]]){
   const n=Math.ceil((b-a)/71);
   for(let i=0;i<n;i++){
    const x=a+i*(b-a)/n,w=(b-a)/n;
    const cap='#38586e',y=432+(rng(i+59)-.5)*2;
    g.fillStyle=i%2?'#1a3144':'#142b3c';g.fillRect(x,y+11,w,24);
    quad([[x+2,y],[x+w-3,y],[x+w+1,y+14],[x-3,y+14]],cap);
    line(x+2,y,x+w-3,y,1.7,'#6790a2');
    line(x,y+14,x+w-3,y+14,2,'#91c9db');
    line(x+5,y+17,x+w,y+17,2,'#375664');
    for(let j=0;j<47;j++){
     const u=rng(j+73+i*9),v=rng(j+i+168);
     g.fillStyle=v<.47?'#a1dfeb54':'#09233266';
     g.fillRect(x+3+u*(w-8),y+2+v*25,2+12*rng(j),1.15)
    }
   }
   g.beginPath();g.moveTo(a+15,408);g.quadraticCurveTo((a+b)/2,453,b-17,408);
   g.lineWidth=3.4;g.strokeStyle='#101e2b';g.stroke();g.lineWidth=1;g.strokeStyle='#8abcc4';g.stroke();
   pillar(a+16,440);pillar(b-18,440)
  }
  // 湿石和街面的交界。
  const blend=g.createLinearGradient(0,457,0,489);blend.addColorStop(0,'#1f394b');blend.addColorStop(1,'#1f394b00');
  g.fillStyle=blend;g.fillRect(269,457,865,33);
  for(let i=0;i<3;i++){
   const y=459+8*i;line(337,y,1133,y,1.1,'#76adc566');
   for(let j=0;j<63;j++){
    g.fillStyle=j%3?'#a1e5ff69':'#f5d19447';
    g.fillRect(355+731*rng(j+167+i*30),y+5*rng(j+130),4+19*rng(j+402),1)
   }
  }
 })
}

// Project a ribbed paper surface into the actor layer. The point where the hand grips the shaft stays fixed.
const cap={x:877,y:281,r:160,angle:.03,omega:0,lean:-.073,turn:0,tilt:0,bounce:0,impulse:0,free:false};
const canopy=document.createElement('canvas');canopy.width=328;canopy.height=180;
const paint=canopy.getContext('2d'),frame=paint.createImageData(328,180);
const beads=[],pools=[];
let fabricMap,floralMap,afterTone=0,haloAt=-20,canopyKey="";
// A dye front follows the paper, even if the visitor turns the parasol mid-wash.
const absorption=new Uint8Array(768*768);
const pigment=new Float32Array(256*4),previousPigment=pigment.slice();
let dyeAt=null;
function startWash(i){
 previousPigment.set(pigment);
 dyeAt=time;
 dye=dye===i?-1:i
}
function updateWash(){
 if(dyeAt===null)return;
 const elapsed=quiet?2:time-dyeAt;
 for(let band=0;band<256;band++){
  const j=band*4,k=smooth((elapsed-.64*band/255)/.29);
  for(let i=0;i<3;i++){
   pigment[j+i]=previousPigment[j+i]*(1-k)+(i===dye?k:0)
  }
  // Soft wet paper highlight, confined to the transition between the pigments.
  pigment[j+3]=previousPigment[j+3]*(1-k)+k*(1-k)*.54;
 }
 if(elapsed>=.94)dyeAt=null
}
function makePaper(){
 let disk=document.createElement('canvas');disk.width=disk.height=768;
 let g=disk.getContext('2d',{willReadFrequently:true});g.translate(384,384);
 const ribs=36,tau=2*PI,w=tau/ribs;
 const ring=(r,line,col)=>{g.strokeStyle=col;g.lineWidth=line;g.beginPath();g.arc(0,0,r,0,tau);g.stroke()};
 const ray=(a,b,weight,col)=>{g.lineWidth=weight;g.strokeStyle=col;g.beginPath();g.moveTo(a,0);g.lineTo(b,0);g.stroke()};
 g.fillStyle='#ec2516';g.fillRect(-384,-384,768,768);
 for(let i=0;i<ribs;i++){
  let z=g.createLinearGradient(0,0,0,67);
  const v=i%3;
  z.addColorStop(0,'#941326');z.addColorStop(.13,'#df231c');z.addColorStop(.6,['#f7381d','#f93d1e','#e93317'][v]);z.addColorStop(.9,'#e62211');z.addColorStop(1,'#bc1324');
  g.beginPath();g.moveTo(0,0);g.arc(0,0,384,0,w);g.closePath();g.fillStyle=z;g.fill();
  g.rotate(w);
 }
 for(const [r,d,col] of [[365,20,'#b51724'],[374,5,'#fbcd77'],[357,3,'#fcab4f'],[350,2,'#f68035'],[86,13,'#aa1421'],[79,3,'#ffc564'],[93,3,'#ffbb61'],[48,17,'#8c2322'],[60,3,'#f9be62'],[39,6,'#ffd991']])ring(r,d,col);
 for(let i=0;i<ribs;i++){
  ray(0,381,5,'#7e1621');g.rotate(.008);ray(27,382,2.9,'#ffbd69');
  g.rotate(w/2-.008);ray(60,376,1.4,'#ff8f4677');
  g.fillStyle='#fdd178';g.beginPath();g.ellipse(366,0,4,10,0,0,tau);g.fill();
  g.rotate(w/2)
 }
 let pix=g.getImageData(0,0,768,768);fabricMap=pix.data;
 for(let i=0;i<pix.data.length;i+=4){
  const pixel=i>>2,x=pixel%768-383.5,y=(pixel/768|0)-383.5;
  const a=Math.atan2(y,x),radius=Math.sqrt(x*x+y*y)/381;
  let r=(rng(i+32)-.5)*25;
  const alongFold=1-.052*cos(ribs*a)-.024*sin(7*a+radius*3)-.016*cos(4*a);
  absorption[pixel]=Math.round(255*clamp(radius*alongFold*.94+r*.0008));
  for(let j=0;j<3;j++)pix.data[i+j]+=r
 }
 g.clearRect(-384,-384,768,768);
 function blossom(x,y,r,n){
  g.save();g.translate(x,y);g.rotate(n);
  for(let h=0;h<3;h++){
   let num=20-h*4;
   for(let i=0;i<num;i++){
    let len=r*(1-h*.245)*(.76+rng(n+i+h)*.24),width=len*.13;
    g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-width,-len*.67,-2*width,-len*1.1,width*.4,-len);
    g.bezierCurveTo(1.8*width,-len*.98,0,-len*.62,0,0);
    g.fillStyle=['#ffcf88','#ffe4a0','#fff0cb'][h];g.fill();
    g.strokeStyle='#af5129';g.lineWidth=.9;g.stroke();g.rotate(tau/num)
   }
  }
  g.fillStyle='#ffe497';g.beginPath();g.arc(0,0,r*.18,0,tau);g.fill();g.restore()
 }
 for(let i=0;i<3;i++){
  g.save();g.rotate(i*tau/3+.77);
  g.strokeStyle='#ffce74';g.lineWidth=3.3;
  g.beginPath();g.moveTo(-174,-243);g.bezierCurveTo(-88,-87,-49,-328,167,-243);g.stroke();
  for(let k=0;k<11;k++){
   g.save();g.translate(-123+k*24,-221-32*sin((k-4)*.42));g.rotate(.35*sin(k)+.54);
   g.fillStyle='#ffde8d';g.beginPath();g.ellipse(0,0,7,19,.8*(k%2?1:-1),0,tau);g.fill();g.restore()
  }
  blossom(-109,-183,59,5);blossom(14,-244,91,8);blossom(121,-185,43,17);g.restore()
 }
 floralMap=g.getImageData(0,0,768,768).data;
}
function capPos(dx,dy){
 let a=cap.lean;
 return [877+dx*cos(a)-(dy+cap.y-362)*sin(a),362+dx*sin(a)+(dy+cap.y-362)*cos(a)]
}
function rim(a,r=1){
 return capPos(cap.r*r*cos(a),cap.r*r*(.387+cap.tilt)*sin(a))
}
function drawCanopy(t){
 if(!fabricMap)makePaper();
 const angle=cap.angle,R=cap.r,rad=.387+cap.tilt,height=.277,ca=cos(angle),sa=sin(angle);
 const px=frame.data;
 const petalMix=smooth((t-.045)/.24),tinted=dye>=0||dyeAt!==null;
 // 静止伞面不必每帧重新计算 59,040 条相机射线；旋转/染色时保持实时更新。
 const key=[Math.round(angle*150),Math.round(rad*1000),Math.round(petalMix*120),dye,+lit].join('/');
 if(dyeAt!==null||key!==canopyKey){
  canopyKey=dyeAt===null?key:"";px.fill(0);
  // For each camera ray find the visible intersection with the curved hood.
  for(let j=0;j<180;j++){
   const y=(j-96)/R;
   for(let i=3;i<325;i++){
    const x=(i-164)/R;
    let q=rad*rad+4*height*(y+height*(1-x*x));
    if(q<0)continue;
    const z=(Math.sqrt(q)-rad)/(2*height),rr=x*x+z*z;
    if(rr>1)continue;
    const u=x*ca+z*sa,v=z*ca-x*sa,f=((383.5+u*381|0)+(383.5+v*381|0)*768)*4;
    const id=(i+328*j)*4;
    const lampLight=lit?.19:.09;
    let shade=.897+x*lampLight-.14*z-.14*rr+.155*Math.cos(rr*2.3-1.93);
    const gloss=.9*Math.max(0,1-q*6)+.32*Math.max(0,1-10*((x-.57)*(x-.57)+(z+.32)*(z+.32)));
    let bloom=floralMap[f+3]/255*petalMix;
    let r=fabricMap[f],g=fabricMap[f+1],b=fabricMap[f+2];
    if(tinted&&r>g*2.05){
     const j=4*absorption[f>>2],rose=pigment[j],ivory=pigment[j+1],jade=pigment[j+2],wetEdge=pigment[j+3];
     g+=-.28*g*rose+(.72*r-.59*g)*ivory+(.58*r-.67*g)*jade+wetEdge*198;
     b+=.24*r*rose+(.49*r-.43*b)*ivory+(.5*r-.56*b)*jade+wetEdge*143;
     r=r*(1+.025*ivory-.925*jade)+wetEdge*235
    }
    px[id]=(r+(floralMap[f]-r)*bloom)*shade+gloss*242;
    px[id+1]=(g+(floralMap[f+1]-g)*bloom)*shade+gloss*209;
    px[id+2]=(b+(floralMap[f+2]-b)*bloom)*shade+gloss*183;
    px[id+3]=255;
   }
  }
  paint.putImageData(frame,0,0);
 }
 c.save();c.globalAlpha=1;c.translate(877,362);c.rotate(cap.lean);c.translate(0,cap.y-362);
 inkLine([[0,-48],[0,83-cap.bounce]],5,'#75381c');inkLine([[-1,-48],[-1,83-cap.bounce]],2,'#ffcf76');
 c.fillStyle='#702024';c.beginPath();c.ellipse(0,2,R,rad*R,0,0,2*PI);c.fill();
 c.drawImage(canopy,-164,-96);
 for(let i=0;i<36;i++){
  let a=angle+i*PI/18,x=cos(a)*R,y=sin(a)*rad*R;
  if(sin(a)>-.54){
   c.fillStyle='#813b26';c.fillRect(x-2,y-1,5,5);
   c.fillStyle='#fff1bb';c.fillRect(x-2,y-2,4,3)
  }
 }
 c.translate(0,-height*R);c.fillStyle='#95291e';c.fillRect(-4,-17,8,15);
 for(let [y,r,h,col] of [[0,14,6,'#7f2619'],[-3,13,4,'#ffcc65'],[-7,7,4,'#9d5026'],[-11,6,4,'#ffd581'],[-16,5,5,'#8f4825'],[-20,4,4,'#ffe6a3']]){
  c.fillStyle=col;c.beginPath();c.ellipse(0,y,r,h,0,0,2*PI);c.fill()
 }
 c.restore();
 for(let i=0;i<20;i++){
  let a=angle+i*PI/10, k=(idleTime()*(.55+rng(i))+.12*i)%1;
  if(sin(a)<-.2)continue;
  let [x,y]=rim(a);dot(x-1,y+2,2+k*2,.93,'#fff9df');
  if(k>.91)spark(x,y+4,3,.61)
 }
}
function shakeParasol(dx,dy){
 let dragAngle=dx*.018;
 const now=performance.now(),delta=Math.max(.008,(now-drag.stamp)*.001);
 const speed=(dragAngle-(drag.turn||0))/delta;
 cap.omega=.67*cap.omega+.33*clamp(speed,-19,19);cap.angle+=dragAngle-(drag.turn||0);
 drag.turn=dragAngle;drag.stamp=now;
 cap.turn=clamp(dx/740,-.146,.146);cap.tilt=clamp(dy*.00069,-.084,.067);
 if(Math.abs(dx)>3)spin=dx>0?1:-1;
 if(Math.abs(speed)>1.7&&now-(drag.shed||0)>54){sling(6,spin,clamp(Math.abs(speed)*.08,.22,.78));drag.shed=now}
}
function sling(count,dir,power){
 if(quiet)return;
 for(let i=0;i<count;i++){
  const j=i+beads.length*3+13,a=cap.angle+rng(j)*PI*2;
  let [x,y]=rim(a);
  const v=(196+224*rng(j+9))*power*dir,floor=622+77*rng(j+33);
  let vx=-sin(a)*v+cos(a)*(130+50*power),vy=(cos(a)*v*.43-107-117*rng(j+2))*power;
  beads.push({x,y,vx,vy,at:time+rng(j+3)*.126,floor,size:1+2.4*rng(j+21),i:j})
 }
 if(beads.length>290)beads.splice(0,beads.length-290)
}
function cast(){
 let rate=clamp(Math.abs(cap.omega)*.74+4.8,6.2,16.2);
 cap.omega=spin*rate;cap.impulse=-65;cap.turn=spin*.11;haloAt=time;
 sling(109,spin,.65+rate/34);
 rustle(3650,.8,.117,0,spin*.24)
}
function moveCap(dt){
 if(!rain)return;
 if(drag?.key!=='parasol'){
  cap.angle+=dt*cap.omega;cap.omega*=exp(-2.34*dt);cap.turn*=exp(-3.3*dt);cap.tilt*=exp(-4.2*dt)
 }
 const spring=(1-exp(-13*dt));
 cap.lean+=(-.075+cap.turn+.048*gust+(quiet?0:.023*sin(time*1.62)+.016*breeze)-cap.lean)*spring;
 cap.impulse+=(-125*cap.bounce-9*cap.impulse)*Math.min(dt,.045);
 cap.bounce+=cap.impulse*Math.min(dt,.045);
 cap.y=281+cap.bounce+(quiet?0:1.46*sin(1.56*time));
}
function flyWater(){
 for(let i=beads.length-1;i>=0;i--){
  let d=beads[i],u=time-d.at;if(u<0)continue;
  const x=d.x+d.vx*u,y=d.y+d.vy*u+630*u*u;
  if(y>d.floor||x<192||x>1490){
   if(x>485&&x<1232&&d.i%4===0)pools.push({x,y:d.floor,at:time,i:d.i});
   beads.splice(i,1);continue
  }
  let size=d.size+clamp(u*2)*.52;
  const bright=d.i%4===1;
  if(u<.16&&sin(d.i)<-.45)continue;
  if(x>850&&x<984&&y>349&&y<618&&d.i%3)continue;
  const col=bright?'#ffe6a5':'#bdf4ff';
  inkLine([[x-d.vx*.018,y-(d.vy+1260*u)*.017],[x,y]],size*.55,col,.82);
  dot(x,y,size,.94,'#fffae8');if(bright)glow(x,y,6,.46)
 }
 for(let j=pools.length-1;j>=0;j--){
  const e=pools[j],d=time-e.at;
  if(d>1){pools.splice(j,1);continue}
  ring(e.x,e.y,2+53*d,(1-d)*.81,'#ffebc0',.21);
  if(d<.27){dot(e.x-28*d,e.y-12*sin(d*10),3,.76);dot(e.x+46*d,e.y-9*sin(d*10),2,.77)}
 }
}

const colors=['#ff7183','#ffdfa9','#5afacc'],tones=['宫','商','角','徵','羽'],tiles=[1025,1117,1210,1312,1418];
let stone=1,pathLight=true,well=0,echoAt=-10,wet=2,strokeX=820,strokeY=644;
const rainNotes=new Float64Array(5);
let loomAt=-10, boltAt=-10, boltIndex=0;
const reflectedInk=new Float32Array(3);
let dropsCool, dropsWarm, dropsEave, reflectedStrength=0;
function tintWater(){
 // Only the outer pleats are reflected. Average them to soften the change in the rain.
 let rose=0,ivory=0,jade=0;
 for(let i=160*4;i<256*4;i+=4){
  rose+=pigment[i];ivory+=pigment[i+1];jade+=pigment[i+2]
 }
 rose/=96;ivory/=96;jade/=96;
 reflectedInk[0]=rose+.95*ivory+.04*jade;
 reflectedInk[1]=.13*rose+.91*ivory+.93*jade;
 reflectedInk[2]=.32*rose+.73*ivory+.79*jade;
 reflectedStrength=clamp(rose+ivory+jade);
 const plain=1-reflectedStrength;
 const tint=(r,g,b)=>'rgb('+Math.round(plain*r+255*rose+255*ivory+90*jade)+','+
  Math.round(plain*g+113*rose+223*ivory+250*jade)+','+
  Math.round(plain*b+131*rose+169*ivory+204*jade)+')';
 dropsCool=tint(187,234,255);dropsWarm=tint(255,223,151);dropsEave=tint(222,255,255)
}
const eaveY=x=>291-(x-977)*.177;
function stormTick(dt){
 if(!rain)return;
 moveCap(dt);
 wet=Math.min(2,wet+dt);
 stone+=(Number(pathLight)-stone)*(1-exp(-dt*6));
 well=smooth((time-echoAt)/.24)*(1-smooth((time-echoAt-.27)/1.18));
}
function rainReset(){
 rainNotes.fill(-10);loomAt=boltAt=-10;rainClock=0;
 dyeAt=null;previousPigment.fill(0);pigment.fill(0);tintWater();
 stone=1;pathLight=true;wet=2;well=0;echoAt=haloAt=-20;beads.length=pools.length=0;
 Object.assign(cap,{angle:.03,omega:0,lean:-.075,turn:0,tilt:0,bounce:0,impulse:0,y:281})
}
function playRoof(i,remember=true){
 const x=tiles[i],y=eaveY(x),col=colors[dye<0?1:dye];
 pulse('drop',x,y,{floor:541+.13*(x-990),col,i});
 rainNotes[i]=time;droplet(i);if(remember)keep(i,'roof');
}
function playRoad(i,remember=true,x=480+i*182,y=673){
 x=clamp(x,453,1209);y=clamp(y,626,694);
 wet=0;strokeX=x;strokeY=y;
 rainNotes[i]=time;pulse('pool',x,y,{i});slateNote(i);if(remember)keep(i,'street')
}
function replay(){
 let delta=.21;queue=[];echoAt=time;
 const phrase=historyNotes.length?historyNotes:[0,2,3,4,2,1,0].map(i=>({i,delay:.3,instrument:'roof'}));
 phrase.forEach(({i,delay,instrument},j)=>{
  if(j)delta+=delay;
  queue.push({i,at:time+delta,instrument})
 });
 announce(historyNotes.length?'雨巷回声　·　'+phrase.map(q=>tones[q.i]).join(' '):'听一段檐雨，再沿屋檐划出自己的旋律',delta+.53)
}
function chooseDye(x){
 const i=x<1292?1:x<1358?2:0;
 boltAt=time;boltIndex=i;startWash(i);
 note([440,554.37,659.25][dye]||330);rustle(1900,.75,.032);
 announce(['玫红洇开，水映胭脂','素白洇开，雨丝如银','墨翠洇开，碧影入水'][dye]||'朱伞如初')
}
function chrys(x,y,r,u,aspect=1){
 const a=clamp((1-u)*4);if(a<=0||u<0)return;
 c.save();c.translate(x,y);c.scale(1,aspect);
 glow(0,0,r*1.14,.26*a,'#ffd484');
 for(let j=0;j<3;j++) {
  let n=16-3*j,s=smooth((u-.05*j)/.26)*r*(1-.245*j);
  if(s<.01)continue;
  for(let i=0;i<n;i++){
   c.rotate(2*PI/n);
   let len=s*(.87+.13*cos(i*30+j));
   c.beginPath();c.moveTo(0,0);
   c.bezierCurveTo(-.17*s,-len*.27,-.17*s,-len,.03*s,-len);
   c.quadraticCurveTo(.195*s,-len*.83,0,0);
   c.fillStyle=['#f4cc83','#fff0be','#fff9d7'][j];c.globalAlpha=a*(.57+.18*j);c.fill();
   inkLine([[0,0],[-.039*s,-len*.51],[.016*s,-len*.89]],.9,'#a45a26',a*.67)
  }
 }
 glow(0,0,8,a);c.restore()
}
function paintRain(t,T){
 const clr=dropsEave;
 sheets(c,T,1,t);
 rainPavement(T,t);eaveFalls(T,t);canopyRunoff(T,t);
 for(let i=0;i<5;i++){
  const x=tiles[i],y=eaveY(x),u=.5+.45*cos(i+T*3);
  const hot=hover==='roof'||drag?.key==='roof';
  const a=hot?.93:.47;
  glow(x,y,hot?19:8,a);
  inkLine([[x,y-4],[x,y+u*17]],2.1,clr||'#d9f5fb',a);
  c.globalAlpha=a;c.fillStyle=clr||'#dbffff';c.beginPath();c.ellipse(x,y+u*17,hot?5:2,hot?8:4,0,0,2*PI);c.fill()
 }
}
function wave(t,T){
 if(quiet||t<.15||t>.87)return;
 for(let j=0;j<160;j++){
  const offset=j/159,k=(t-.178-rng(21+j)*.022-Math.abs(offset-.52)*.068)/.314;
  if(k<0||k>1.0)continue;
  let y=709-k*258,x=608+(1-k)*(230+(offset-.5)*791)+k*(offset-.5)*172;
  if(x>850&&x<986&&y<616)continue;
  const col=colors[dye]||['#ff9395','#ffdfa2','#a6ffe1','#ffe2ad','#ff8181'][Math.floor(offset*4.99)];
  inkLine([[x,y],[x+(x-608)*.115,y+30]],1.25,col,.62*sin(PI*k));
  dot(x,y,2,1);if(j%8===0)spark(x,y,5,sin(PI*k))
 }
 // 从面前的锦面回到桥边，光只走过实际织物、石阶和檐口。
 if(t>.39&&t<.86){
  const f=smooth((t-.39)/.47),x=1468-491*f,y=eaveY(x);
  for(let j=0;j<6;j++){
   const u=x+j*10;
   inkLine([[u,eaveY(u)],[u+10,eaveY(u+10)]],2.15,'#ffda86',.86*(1-j/6)*sin(PI*f));
  }
  glow(x,y,39,.59*sin(PI*f));
 }
}
function threadShine(T){
 if(quiet)return;
 const u=(time-boltAt)/1.04;
 if(u>=0&&u<1){
  // 颜色沿选中的锦缎一寸寸向下洇，再映入灯下积水。
  const [l,r,y0,y1]=[[1361,1422,270,451],[1236,1289,285,494],[1297,1353,278,478]][boltIndex];
  const light=colors[boltIndex],p=smooth(u);
  c.save();c.beginPath();c.rect(l,y0,r-l,y1-y0);c.clip();
  c.globalCompositeOperation='screen';
  for(let j=0;j<18;j++){
   const x=l+(r-l)*j/18,y=y0+(y1-y0)*p+8*sin(j*.56+T*2.3);
   inkLine([[x,y-23],[x,y]],2.6,light,.18*sin(PI*u));
   inkLine([[x,y],[x,y+5]],2.7,'#fff5c4',.64*sin(PI*u))
  }
  c.restore();
  if(u>.29)glow(1144,646,77,.23*sin(PI*(u-.29)/.71),light)
 }
 if(!lit)return;
 // 织机明灭时梭子穿过经线；平时每隔一阵走一趟。
 const f=(T-loomAt+5.38)%6.5;
 const cycle=time-loomAt<1.2?time-loomAt:f;
 if(cycle<0||cycle>=1.17)return;
 const x=1074+51*(.5-.5*cos(2*PI*smooth(cycle/1.17))),y=385+1.9*sin(cycle*5.4);
 glow(x,y,11,.48);
 inkLine([[1070,y],[1129,y]],1,'#ffd69e',.69);
 inkLine([[x-5,y],[x,y-1],[x+5,y]],2.5,'#fcd67b',.98)
}
function rainFX(t,T){
 if(dyeAt!==null){updateWash();tintWater()}
 paintRain(t,T);wave(t,T);threadShine(T);
 if(!gl){
  if(reflectedStrength>0){
   c.save();c.translate(874,663);c.scale(1,.19);
   const sheen=c.createRadialGradient(0,0,42,0,0,224);
   sheen.addColorStop(0,dropsCool);sheen.addColorStop(1,'transparent');
   c.fillStyle=sheen;
   for(let y=-217;y<219;y+=13){
    c.globalAlpha=(.094+.038*sin(.09*y+T*2))*reflectedStrength;
    c.fillRect(-224,y,448,11)
   }
   c.restore()
  }
  if(!lit){c.globalAlpha=.6;c.fillStyle='#081b32';c.fillRect(1011,305,215,149)}
  if(!pathLight){c.globalAlpha=.87;c.fillStyle='#151f42';c.fillRect(341,493,57,36)}
 }
 if(hover==='roof'||drag?.key==='roof'){
  c.font='600 20px "Songti SC",serif';c.textAlign='center';
  tiles.forEach((x,i)=>{if(hints||drag&&active===i)return;c.save();c.globalAlpha=.88;c.fillStyle='#ffefc9';c.shadowColor='#1e0f0c';c.shadowBlur=8;
   c.fillText(tones[i],x,eaveY(x)-17);c.restore()})
 }
 if(pathLight)glow(367,511,63,.13+.049*sin(4.1*T));
 if(lit)glow(1045,329,55,.17+.087*cos(3.3*T));
 glow(607,310,85,t*.14+well*.49);
 if(gust>.05){
  for(let i=0;i<23;i++){
   let u=(rng(i)+T*(.35+rng(i)*.39))%1;
   c.save();c.translate(479-260*u+101*cos(i),234+323*u+62*sin(i));c.rotate(1.1+sin(7*u+i));c.scale(.62,1);
   c.fillStyle=i%3?'#8bc788':'#ffda68';c.globalAlpha=gust*sin(PI*u);c.beginPath();c.ellipse(0,0,3,11,0,0,PI*2);c.fill();c.restore()
  }
 }
 for(let e of events){
  const {kind,x,y,at}=e,d=time-at;if(d<0)continue;
  if(kind==='pool'&&d<1.34){
   let u=d/1.34;
   for(let j=0;j<3;j++)ring(x,y,(1-j*.21)*(5+102*u),.88*(1-u),j===1?'#f5fdff':colors[e.i%3],.205);
   glow(x,y,47,.65*exp(-6*d));for(let j=0;j<10;j++){
    let a=2*PI*j/10,py=y+sin(a)*8*d-160*d+452*d*d;
    if(py<y)dot(x+113*d*cos(a),py,2,1,'#f2ffff')
   }
   const rise=62*smooth(d*2);
   glow(x,y-rise,19,.44*sin(u*PI));
   c.globalAlpha=clamp(1-u);c.font='600 25px "Songti SC",serif';c.fillStyle='#fff1c9';c.textAlign='center';c.fillText(tones[e.i],x,y-rise);
  }else if(kind==='chrys'){
   chrys(x,y,e.size,d/3.6);
   chrys(759+(x-1361)*2.25,657+sin(14*x)*9,e.size*1.31,(d-.32)/3.8,.41)
  }else if(kind==='drop'&&d<1.6){
   const u=clamp(d/.55);
   if(u<1){
    let py=y+(e.floor-y)*u*u;
    inkLine([[x,y],[x,py]],2,e.col,.91-u*.88);glow(x,py,15,.72,e.col);dot(x-2,py,5,1)
   }else{let v=clamp((d-.55)/1.05);ring(x,e.floor,v*77,.9*(1-v),e.col,.28)}
   glow(x,y,54,.72*exp(-d*3),e.col);
   c.globalAlpha=clamp(1-d);c.font='bold 27px "Songti SC",serif';c.fillStyle='#fff5ce';c.textAlign='center';c.fillText(tones[e.i],x,y-15-30*u)
  }else if(kind==='lume'&&d<1.5){
   for(let i=0;i<5;i++)glow(487+39*i,544+28*i,35,clamp(1-3*Math.abs(d-i*.11)))
  }
 }
 const background=c;
 c=umbrella;c.clearRect(0,0,W,H);
 drawCanopy(t);capRain(T,t);
 c=background;flyWater()
}

// 街面积水。每个落点先有一滴短促的溅水，再有两道贴着街面散开的椭圆波。
function rainPavement(T,t){
 const amount=64+Math.floor(34*weather);
 for(let i=0;i<amount;i++){
  const u=(rng(i+136)+(1.03+.92*rng(i+64))*rainClock)%1;
  const y=481+220*rng(i+823),k=clamp((y-474)/203);
  const x=537-k*124+(434+352*k)*rng(i+374);
  if(x>858&&x<1005&&y<627||x>1008&&y<575||x<514&&y<535)continue;
  const radius=(3+u*(14+19*k))*(.56+.71*rng(i+12));
  const col=t>.36&&i%4===0?dropsWarm:dropsCool;
  ring(x,y,radius,(1-u)*(.47+.22*k),col,.166+.083*k);
  if(u>.2&&i%2===0)ring(x,y,radius*.61,.35*(1-u),'#f4ffff',.184);
  if(u<.24){
   const v=u/.24,s=sin(PI*v);
   dot(x-1,y-1,2+2*k,s*.9,'#ffffff');
   for(let d of [-1,1])inkLine([[x+d*v*6,y-2-s*(4+7*k)],[x+d*(v*6+1),y-s*(4+6*k)]],1.35,(i%2?col:'#ffefca'),1-v)
  }
 }
 if(quiet)return;
 // 伞下的人在街面留出干处，水滴落在裙摆两边，而非穿过人影。
 for(let i=0;i<11;i++){
  const x=520+57*i,u=(T*.78+rng(i+112))%1;
  const y=654+31*rng(i+54)+3*u;
  inkLine([[x-8*u,y],[x+12*u,y]],1.6,'#fffbeb',sin(PI*u)*.58);
 }
}
function eaveFalls(T,t){
 const color=t>.45?dropsWarm:dropsEave,wind=rainSlope(T);
 for(let i=0;i<32;i++){
  const x=989+14.05*i,y=eaveY(x)-3+2*sin(.53*i);
  const u=(rainClock*(.8+.73*rng(i+422))+rng(i+386))%1;
  const flow=i%6===0||i===3||i===22;
  const floor=515+(x-984)*.129;
  if(flow){
   // 瓦沟出水分成一段亮水线和数枚加速的水珠。
   const length=38+16*sin(T*4.33+i)+22*weather;
   inkLine([[x-1,y-7],[x,y+4],[x+wind*length*.22,y+length]],1.67,color,.51);
   inkLine([[x+2,y+5],[x+2+wind*length*.25,y+length*.78]],.92,'#c3eefa',.76);
   for(let j=0;j<4;j++){
    const f=(u+j*.25)%1,v=f*f*(floor-y);
    if(v<length-6)continue;
    const dx=wind*v*.38;
    inkLine([[x+dx,y+v-9-10*f],[x+dx-1,y+v]],1.7,color,.64*(1-smooth((f-.92)*12)))
   }
  }
  const speed=u*u,dy=(floor-y)*speed;
  const px=x+wind*dy*.45;
  if(u<.86)inkLine([[px,y+dy],[px+.5,y+dy+3+11*u]],1.47,color,.82*(1-u*.52));
  if(u>.85){
   const v=(u-.85)/.15;
   ring(x+wind*(floor-y)*.42,floor,3+v*18,.66*(1-v),color,.28)
  }
 }
}
function capRain(T,t){
 const shade=t>.48?dropsWarm:dropsEave;
 c.save();c.lineCap='round';
 // 半径和高度沿用纸伞的抛物面方程。水沿旋转中的同一根伞骨走到伞缘。
 for(let i=0;i<29;i++){
  const a=cap.angle+(i*13%36)*PI/18;
  const front=sin(a),f=(rainClock*(1+rng(i+64)*.87)+rng(i+321))%1;
  if(front<-.47)continue;
  function point(r){
   return capPos(cos(a)*cap.r*r,cap.r*(front*r*(.387+cap.tilt)-.277*(1-r*r)))
  }
  const start=.25+.52*rng(i+1);
  const p=point(start+(1-start)*f*f),q=point(start+(1-start)*Math.pow(Math.max(0,f-.12),2));
  if(f<.22){
   const v=f/.22;
   c.save();c.translate(...p);c.rotate(.28*cos(a));
   ring(0,0,1+v*9,.86*(1-v),shade,.32);
   for(let j of [-1,1])dot(j*6*v,-8*sin(v*PI),1.8,.87*(1-v));
   c.restore()
  }else{
   inkLine([q,p],1.09,shade,.54);
   dot(p[0]-1,p[1]-1,1.7+f,.97,'#f5ffff')
  }
 }
 c.restore()
}
function canopyRunoff(T,t){
 const shade=t>.45?dropsWarm:dropsEave;
 for(let i=0;i<23;i++){
  const k=(rainClock*(.91+.65*rng(i+124))+rng(i+41))%1;
  // 离开伞骨后水珠保持切向速度，同时受横风和重力影响。
  const a=(.045+.915*(i/22))*PI;
  const [x,y]=rim(a),v=k*k;
  const dx=clamp(-cap.omega*9*sin(a),-36,36)*k+rainSlope(T)*v*65+13*k*cos(a);
  const dy=303*v;
  if(x+dx>860&&x+dx<987&&dy>23)continue;
  if(k>.067&&k<.94){
   inkLine([[x+dx,y+dy],[x+dx-.66,y+dy+4+10*k]],i%4?1.58:2.4,shade,.83*(1-smooth((k-.68)*3.6)));
   if(i%3===0)dot(x+dx-1,y+dy+6+8*k,2,.78*(1-k),'#fbffff')
  }
 }
}

// Interaction targets use original coordinates, independent of the displayed pixel ratio.
const snowSites=[
 ['ice','冰梅',707,603,86,59,'轻点红梅，让它飞回枝头'],
 ['branch','梅枝',588,174,400,148,'拂过梅枝，抖落积雪'],
 ['house','暖亭',1376,279,139,106,'轻点暖亭，收放灯火'],
 ['cage','金笼',1211,501,66,66,'轻点金笼，放鸟归梅'],
 ['ram','白羊',1087,577,100,80,'轻抚白羊，看呼气凝霜'],
 ['birds','云鹤',931,414,104,53,'轻唤远鹤，结伴越过雪山'],
 ['frost','冰纹',668,581,298,94,'在冰面上划一笔，画出梅枝']
], rainSites=[
 ['parasol','朱伞',876,278,173,99,'按住朱伞左右转动，松手甩开雨珠'],
 ['silk','彩锦',1318,371,140,113,'选一匹锦，给伞和雨丝染色'],
 ['roof','檐滴',1181,257,216,31,'沿檐滑动，奏一串雨音'],
 ['gate','桥音',606,289,97,71,'点拱桥，听雨声过桥'],
 ['spire','远塔',803,54,72,108,'点远塔，唤一阵急雨'],
 ['wind','垂柳',347,246,212,134,'轻拂柳梢，改变风向'],
 ['shop','织坊',1111,365,92,81,'轻点织机，收放坊中灯火'],
 ['chrys','白菊',1353,533,130,70,'轻触白菊，让花开进倒影'],
 ['lantern','石灯',368,511,80,85,'点亮或熄灭石灯'],
 ['street','五音',712,641,365,54,'横划积水，奏一段五音']
];
const dialog=document.querySelector('dialog');
let sites=[],traces=[],launch=ice,birdAt=-20,birdOut=false,historyNotes=[],queue=[],stormAt=-30,windOn=false,spin=1,rainClock=0,feedback='',expires=0,hover='',seen=new Set(),lastCode='',lastTap=-10;
const isOpen=k=>k!=='frost'||done;
function currentSites(){
 return sites.filter(s=>isOpen(s[0])&&!(s[0]==='ice'&&done)).map(s=>{
  if(s[0]==='cage'){
   const [x,y]=posed(J.cage,1211,501);return [s[0],s[1],x,y,51,47,s[6]]
  }
  if(s[0]!=='birds')return s;
  const a=cranePath(0,idleTime()),b=cranePath(1,idleTime());
  return [s[0],s[1],(a.x+b.x)/2,(a.y+b.y)/2,62,41,s[6]]
 })
}
function guidance(k){
 if(k==='branch'&&done)return '轻拂梅枝，落一阵花雨';
 if(k==='cage'&&birdOut)return '轻唤枝上小鸟，飞回金笼';
 if(k==='parasol'&&done)return '左右转伞，用力一拨甩出雨珠';
 if(k==='gate'&&historyNotes.length)return '轻点拱桥，回放刚才的旋律';
 if(k==='wind'&&windOn)return '再拂柳梢，让斜雨归直';
 if(k==='spire'&&time-stormAt<7)return '再点远塔，让雨势渐缓';
 return sites.find(s=>s[0]===k)?.[6]
}
function announce(msg,duration=2){
 feedback=msg;expires=time+duration;label()
}
function label(){
 const cues=rain?['转动朱伞，松手让雨落成锦','伞沿飞雨，落地成珠','彩经随雨，白纬穿巷','秋菊入水，满城织锦','沿檐作曲，轻点拱桥听回音']:['轻点冰上红梅，看它飞回枝头','落梅归枝，雪落无声','金丝沿枝，万蕊迎春','冬至阳生，雪岭初明','在冰面画梅，轻点金笼放鸟'];
 let msg=cues[phase];
 if(phase===0||phase===4||rain&&expires>time){
  if(hints) msg='轻触标记探索画卷　·　'+seen.size+' / '+currentSites().length;
  if(hover&&guidance(hover))msg=guidance(hover);
  if(expires>time)msg=feedback;
 }
 if(host){host.status(msg,phase,seen.size);return}
 if(msg!==$('go').textContent)$('go').textContent=msg;
 document.querySelectorAll('.progress i').forEach((el,i)=>el.classList.toggle('on',phase>i));
 cv.setAttribute('aria-label',names[+rain]+' · '+msg);
 $('hint').setAttribute('aria-pressed',!!hints);
 $('hint').querySelector('span').textContent=hints?'收起':'探景';
 $('move').querySelector('span').textContent='拖动空处，换个角度';
}
function reset(){
 age=-1;phase=0;done=false;events=[];traces=[];queue=[];historyNotes=[];drag=null;
 target=theta=pitchGoal=pitchView=gesture=active=hints=weather=flash=gust=expires=0;
 time=last=0;ramTap=shakeAt=birdAt=stormAt=-30;lit=true;lamp=spin=1;dye=-1;birdOut=windOn=false;hover=feedback='';seen.clear();hush();
 rainReset();resetPlum();sites=rain?rainSites:snowSites;launch=ice;updateAccess();label()
}
async function select(volume){
 const id=++loadId;ready=false;rain=host?volume===6:location.hash!=='#v5';const title=names[+rain];
 if(!host){
 document.title='纹生 · '+title;$('chapter').textContent=title;$('number').textContent=rain?'卷六':'卷五';
 for(const n of [5,6])$('v'+n).setAttribute('aria-pressed',String(n===5+Number(rain)));
 }
 reset();let pair=await Promise.all(art[title].map(async src=>{let i=new Image();i.src=src;await i.decode();return i}));
 if(id!==loadId)return;
 await trimReady;if(id!==loadId)return;
 pics=rain?pair.slice(0,2):pair.map(openMountainPass);
 if(rain)prepareCity(pair[2],pair[3]);
 prepareLayers();if(gl){makeMesh();pics.forEach((p,i)=>upload(i,p))}
 ready=true;effects(0);render(0);
}
function begin(start=ice){
 if(!ready||age>=0)return;
 if(host)host.hideHints();
 launch=start;age=gesture=hints=expires=0;phase=1;hover='';label();note(rain?659:523);updateAccess();
 if(rain){awakenStreet();seen.add('parasol');cast();[0,2,4,3,1].forEach((b,i)=>droplet(b,.6+i*.106))}
 else {pulse('chime',706,602);note(1046,.21,.054);duration5=clamp(hypot(bud[0]-start[0],bud[1]-start[1])/365,.16,1.05);if(!quiet)note(1318,duration5)}
}
function nextPhase(i){
 phase=i;if(i===4){done=true;host?.collect();hover='';updateAccess();note(587.33);note(rain?880:1046,.17)}
 label();
 if(quiet||i===4)return;
 if(i===2){if(rain){wet=0;strokeX=874;strokeY=667}note(rain?493.88:659);if(!rain){shakeAt=time;pulse('powder',bud[0],bud[1]);pulse('branch',clamp(bud[0]+88,270,914),bud[1],{},.38)}}
 if(i===3){if(rain){echoAt=time;rustle(2330,1.5,.059)}note(rain?392:784);if(!rain){pulse('branch',372,193);twitter(.23,.54);pulse('flock',935,415)}}
}
function keep(i,instrument){
 const prev=historyNotes.at(-1),delay=prev?clamp(time-prev.at,.115,.68):0;
 historyNotes.push({i,delay,instrument,at:time});
 if(historyNotes.length>12)historyNotes.shift();
}
function extra(k,x,y){
 if(!ready||(!rain&&age>=0&&!done)||!k)return;
 seen.add(k);expires=0;
 if(k==='ice'){seen.delete('ice');begin();return}
 if(k==='parasol'){
  if(age<0)return begin();
  cast();note(783.99);announce('雨珠沿伞骨飞散');return
 }
 switch(k){
  case 'house':case 'shop':
   lit=!lit;if(rain)loomAt=time;note(lit?493.88:293.66,.02,.066,2,.6);
   if(!rain&&lit)pulse('lantern',1374,286);
   announce(rain?(lit?'窗灯映入雨巷':'一窗灯息，雨声更近'):(lit?'雪亭掌灯':'静候月色入亭'));break;
  case 'cage':
   if(time-birdAt<2.55)break;
   birdAt=time-(quiet?2.6:0);birdOut=!birdOut;pulse('chime',1211,500);
   twitter(birdOut?.55:-.2);twitter(birdOut?-.1:.57,quiet?.55:2.34);
   announce(birdOut?'小鸟归枝，轻触它可唤回':'金笼又闻啼声',2.65);break;
  case 'birds':
   events=events.filter(e=>e.kind!=='flock');
   pulse('flock',931,414);tone(763,0,.043,.99,.3,525,.19);tone(647,.51,.036,.84,-.35,517,.12);
   announce('一行白鹤越过雪岭');break;
  case 'ram':
   ramTap=time;pulse('puff',1016,554);rustle(810,.92,.16,0,.3);note(1174.66,.36,.033,1.31,.35);
   announce('白羊轻嗅，呵气成霜');break;
  case 'branch':
   shakeAt=time;pulse(done?'branch':'powder',clamp(x,286,966),clamp(y,120,302));
   rustle(done?3150:1930,1.26,.11,0,-.44);if(done){note(880);note(659,.15)}
   announce(done?'梅香落雪':'积雪簌簌，枝上露红');break;
  case 'lantern':pathLight=!pathLight;note(pathLight?392:293.66);if(pathLight)pulse('lume',366,510);announce(pathLight?'一盏石灯照亮青石路':'灯火藏入雨声');break;
  case 'silk':chooseDye(x);break;
  case 'gate':replay();break;
  case 'wind':
   windOn=!windOn;rustle(1030,1.9,.124,0,.64);announce(windOn?'柳风起，雨脚斜':'风定，檐雨垂直');break;
  case 'chrys':
   pulse('chrys',1284,535,{size:36});pulse('chrys',1351,496,{size:43},.19);pulse('chrys',1414,573,{size:49},.41);
   [659,880,1108].forEach((n,i)=>note(n,i*.24,.072,2,.43));announce('三朵秋菊，三重水影');break;
  case 'spire':
   stormAt=time-stormAt<7?-30:time;
   if(stormAt>=0){rustle(118,2.9,.44,.19,.16);rustle(79,3.9,.36,.64);rustle(4600,6.2,.095,.08)}
   announce(stormAt<0?'雨势渐收':'塔后远雷，急雨入巷');break;
 }
 label()
}
function paintFrost(x,y,newLine=false){
 x=clamp(x,418,993);y=clamp(y,521,681);
 let path=traces.at(-1);
 if(!path||newLine){
  traces.push(path={at:time,path:[],buds:[],distance:99});
  if(traces.length>10)traces.shift();
  seen.add('frost');announce('指尖留梅，数息后融入冰面',2.4)
 }
 let last=path.path.at(-1),dx=last?hypot(x-last[0],y-last[1]):0;
 if(last&&dx<3)return;
 if(last&&dx>23){const steps=Math.ceil(dx/16);for(let i=1;i<steps;i++)paintFrost(last[0]+(x-last[0])*i/steps,last[1]+(y-last[1])*i/steps);paintFrost(x,y);return}
 path.distance+=dx;path.path.push([x,y]);path.at=time;if(path.path.length>400)path.path.shift();
 if(path.distance>48&&path.buds.length<55){
  let i=path.buds.length;path.buds.push([x,y,time,i]);path.distance=0;
  if(i%3===0)note([1046,1318,1568,1760][i/3%4],0,.033,1.5,x/833-1)
 }
}
function strike(key,x,y,force=false){
 const roof=key==='roof',i=clamp(Math.floor(roof?(x-979)/97:(x-429)/157),0,4);
 if(!force&&active===i)return;
 let a=force?i:active+Math.sign(i-active);queue=[];seen.add(key);
 for(;;){
  if(roof)playRoof(a);else playRoad(a,true,a===i?x:undefined,y);
  if(a===i)break;a+=Math.sign(i-a)
 }
 active=i;announce(tones[i]+'　·　点拱桥重听',1.35)
}
function atSite(x,y){
 if(!rain&&age>=0&&!done)return '';
 if(hints){for(const [key,,cx,cy] of currentSites()){const [tx,ty]=guideText(key,cx,cy);if(Math.abs(x-tx)<48&&Math.abs(y-ty)<28)return key}}
 if(!rain){
  if(!done&&age<0&&hypot(x-931,y-288)<47)return 'ice';
  if(birdOut&&hypot(x-762,y-192)<45)return 'cage';
  if(craneDistance(x,y)<49)return 'birds';
 }
 if(!rain&&done&&x>396&&x<989&&y>=517&&y<697)return 'frost';

 if(rain){
  if(x>=977&&x<=1466&&Math.abs(y-eaveY(x))<26)return 'roof';
  if(x>1218&&x<1436&&y>268&&y<484)return 'silk';
  if(x>1041&&x<=1218&&y>294&&y<480)return 'shop';
  if(x>532&&x<704&&y>226&&y<371)return 'gate';
  if(x>430&&x<1220&&y>624&&y<708||x>489&&x<847&&y>498&&y<650)return 'street';
 }
 for(const [k,,cx,cy,rx,ry] of currentSites()){
  if(k==='frost'||k==='street'||k==='roof'||k==='silk')continue;
  if(hypot((x-cx)/rx,(y-cy)/ry)<=1)return k
 }

 if(!rain&&x>251&&x<1015&&y<316&&y>104)return 'branch';
 return ''
}
function pos(e){
 // Undo the phone rotation first, then map the mirrored snow scene back to its original art.
 const r=cv.getBoundingClientRect(),turned=isTurned();
 const x=turned?(e.clientY-r.top)*W/r.height:(e.clientX-r.left)*W/r.width;
 const y=turned?(r.right-e.clientX)*H/r.width:(e.clientY-r.top)*H/r.height;
 const v=(y-stageY(0))/heightScale();
 return [836+((rain?x:W-x)-836)/widthAt(v),v]
}
cv.onpointerdown=e=>{
 if(!ready||drag||e.button!==0||!e.isPrimary)return;
 const [x,y]=pos(e),key=atSite(x,y);listen();awakenStreet();
 hover='';expires=0;
 drag={x,y,id:e.pointerId,key,move:0,px:x,py:y,fired:false,stamp:performance.now()};
 cv.setPointerCapture(e.pointerId);
 if(key==='street'||key==='roof')strike(key,x,y,true);
 if(key==='frost')paintFrost(x,y,true);
 if(key==='ice'){resetPlum();announce('松手，梅花就会自己飞回枝头',2)}
 if(key==='parasol'){cap.omega=0;spin=1;announce('左右转伞，松手甩开雨珠')}
 label()
}
cv.onpointermove=e=>{
 if(!ready)return;
 let [x,y]=pos(e);
 if(!drag){
  let h=e.pointerType==='touch'?'':atSite(x,y);
  if(hover!==h){hover=h;label()}
  cv.style.cursor=h?'pointer':'grab';return
 }
 if(drag.id!==e.pointerId||drag.fired)return;
 const d=drag,k=d.key,dx=x-d.x,dy=y-d.y;d.move=Math.max(d.move,hypot(dx,dy));
 if(k==='ice'){
  if(d.move>18&&d.y>493)holdPlum(d,x,y);
 }else if(k==='parasol'){
  shakeParasol(dx,dy);
 }else if(k==='street'||k==='roof')strike(k,x,y);
 else if(k==='frost')paintFrost(x,y);
 else if((k==='wind'||k==='branch')&&d.move>28){
  extra(k,d.x,d.y);d.fired=true
 }else if(!k){
  target=Math.tanh(dx/285)*.073;
  pitchGoal=Math.tanh(dy/235)*.035;
 }
}
function finish(e,cancel){
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag,k=d.key;
 drag=null;target=pitchGoal=gesture=0;
 if(cancel){if(k==='ice')resetPlum();if(k==='parasol')cap.omega=0;expires=0;label();return}
 if(d.fired||k==='street'||k==='roof'||k==='frost')return;
 if(k==='ice'){if(d.move>18&&d.y>493)begin([d.px,d.py]);else begin();return}
 if(k&&(d.move<32||k==='parasol'||k==='silk'))extra(k,k==='silk'?pos(e)[0]:d.x,d.y);
 else if(!k&&d.move<12&&!done&&age<0)announce(rain?'拨动画中的红伞，或点「探景」':'试试冰上的红梅，或点「探景」')
}
cv.onpointerup=e=>finish(e,false);cv.onpointercancel=cv.onlostpointercapture=e=>finish(e,true);
cv.onpointerleave=()=>{hover='';if(!drag)label()};
function keyboardAction(s){
 const [k,,x,y]=s;
 if(k==='roof'||k==='street'){strike(k,x,y,true);return}
 if(k==='frost'){for(let i=0;i<6;i++)paintFrost(507+i*52,603+25*sin(i),!i);return}
 extra(k,x,y)
}
function updateAccess(){
 if(host){host.pins();return}
 const a=$('targets');a.replaceChildren();
 if(!rain&&!done&&age>=0)return;
 for(const s of currentSites()){
  const b=document.createElement('button');b.textContent=guidance(s[0]);b.onclick=()=>keyboardAction(s);
  b.onfocus=()=>{hover=s[0];label()};b.onblur=()=>{hover='';label()};a.appendChild(b)
 }
}
if(!host){
$('go').onclick=()=>{
 if(hover){let s=sites.find(q=>q[0]===hover);if(s)keyboardAction(s);return}
 if(!done)begin();else if(rain){awakenStreet();replay()}else keyboardAction(snowSites[6])
};
$('again').onclick=reset;
$('hint').onclick=()=>{hints=+!hints;hover='';expires=0;label()};
$('v5').onclick=()=>location.hash='v5';$('v6').onclick=()=>location.hash='v6';window.onhashchange=select;
cv.onkeydown=e=>{
 if(e.key===' '||e.key==='Enter'){e.preventDefault();$('go').click()}
 if(e.key==='r')reset();if(e.key==='h')$('hint').click()
};
$('origin').onclick=()=>{
 dialog.querySelector('h2').textContent=rain?'锦城听雨 · 雨丝锦':'踏雪寻梅 · 太子绵羊锦';
 const ps=dialog.querySelectorAll('p');
 ps[0].textContent=rain?'晚清三绝之雨丝锦　·　成都博物馆刊载':'明 · 太子绵羊锦（复制）　·　成都蜀锦织绣博物馆藏';
 dialog.querySelector('img').src=silk[+rain];
 ps[1].textContent=rain?'彩经与白经宽窄相间，像密密疏疏的雨脚。横拨朱伞，石板路上渐渐映出原锦里的玫红、墨翠、绛红和白菊。沿屋檐或路面划出五音，点拱桥重听最近十二音。':'冬至过后，白昼渐长。借羊与阳的谐音，骑羊太子寄托着冬至阳生的祝愿。送落梅回枝，细看骑羊纹如何顺着枝干织成。冰上可以画梅，金笼里的小鸟也能在枝头和笼间往返。';
 dialog.showModal()
};
}
function guideText(k,x,y){
 let dy=cv.clientWidth<570?45:33,dx=0;
 if(k==='cage'){dx=49;dy=34}
 if(k==='ram')dy=-42;
 if(k==='street')dy=37;
 if(k==='silk')dy=-49;
 if(k==='shop')dx=14;if(k==='parasol')dy=45;if(k==='roof'){dx=-41;dy=-43}if(k==='silk'){dy=-47}if(k==='gate')dy=43;
 return [x+dx,y-dy]
}
function drawGuide(){
 if(!ready||age>=0&&!done&&!rain)return;
 c.save();c.textAlign='center';c.textBaseline='middle';
 let tiny=cv.clientWidth<570;
 for(const s of currentSites()){
  const [k,title,x,y]=s,over=hover===k,main=(k==='ice'||k==='parasol')&&!done;
  if(main&&rain&&!hints&&age<0){spark(883,216,7,.68+.25*sin(3*time));continue}if(main&&rain&&!hints)continue;
  if(main&&!hints&&!over&&!drag){spark(x,y-6,7+1.4*sin(time*3),.57);continue}
  if(!hints&&!over)continue;
  if(over&&!hints){glow(x,y,27,.29);spark(x+7,y-10,4,.84);continue}
  const r=tiny?16:10;
  if(over)glow(x,y,29,.53);
  const col=seen.has(k)?'#b4e9d8':'#ffe6ad';
  c.save();c.translate(x,y);c.rotate(PI/4);c.lineWidth=2;
  c.fillStyle=seen.has(k)?'#144e49ec':'#53281de0';c.fillRect(-r,-r,r*2,r*2);
  c.strokeStyle=col;c.strokeRect(-r,-r,r*2,r*2);
  c.fillStyle=col;c.fillRect(-r*.4,-r*.4,r*.8,r*.8);c.restore();
  if(hints){
   let size=tiny?38:22;const [tx,ty]=guideText(k,x,y);
   c.save();c.translate(tx,ty);
   if(!rain)c.scale(-1,1); // Keep the labels readable after projecting the snow scene.
   c.font='600 '+size+'px "Songti SC",serif';c.shadowColor='#041023';c.shadowBlur=8;
   c.strokeStyle='#061224cb';c.lineWidth=6;c.lineJoin='round';c.strokeText(title,0,0);
   c.fillStyle=col;c.fillText(title,0,0);c.restore();
  }
 }
 c.restore()
}
function effects(t,guides=true){
 poseScene(idleTime());
 c.clearRect(0,0,W,H);c.save();c.beginPath();
 // These paths lie just inside the upper edges of the physical rollers.
 if(rain){c.moveTo(155,63);c.lineTo(1517,63);c.lineTo(1440,356);c.lineTo(1533,708);c.lineTo(139,708);c.lineTo(232,356)}
 else{c.moveTo(225,34);c.lineTo(1447,34);c.lineTo(1447,415);c.lineTo(1555,709);c.lineTo(117,709);c.lineTo(225,415)}
 c.closePath();c.clip();
 events=events.filter(e=>time-e.at<(e.kind==='flock'?6.1:4.5));
 traces=traces.filter(e=>time-e.at<7.2);
 if(rain)rainFX(t,idleTime());else snowFX(t,idleTime());
 c.globalAlpha=1;if(guides&&!drag)drawGuide();c.restore()
}
const sceneTime=()=>age<0?0:quiet?1:clamp(age/(rain?4.35:5.25));
let last=0;
function advanceSky(ts){
 if(!last||document.hidden){last=ts;return}
 const dt=clamp((ts-last)/1000,0,.12);
 time+=dt;if(rain&&!quiet)rainClock+=dt;
 last=ts
}
function tick(ts){
 if(!host)requestAnimationFrame(tick);
 if(!ready||document.hidden||dialog?.open){last=ts;return}
 if(quiet&&!drag&&ts-last<50)return;
 const dt=clamp((ts-last)/1000,0,.12);time+=dt;last=ts;
 const ease=1-exp(-dt*(drag?15:10));
 theta+=(target-theta)*ease;
 pitchView+=(pitchGoal-pitchView)*ease;
 if(!drag&&Math.abs(theta)<.00003)theta=0;
 if(!drag&&Math.abs(pitchView)<.00003)pitchView=0;
 lamp+=(Number(lit)-lamp)*(1-exp(-dt*5));gust+=(Number(windOn)-gust)*(1-exp(-dt*3));
 const storm=time-stormAt;
 weather=smooth(storm*1.5)*(1-smooth((storm-4.4)/2.6));
 flash=quiet?0:exp(-Math.pow((storm-.5)*5,2))*.53;
 if(!quiet&&rain)rainClock+=dt*(1+weather*.49);
 if(mist&&rain)mist.g.gain.setTargetAtTime(.049+.031*weather+.016*gust-.019*well,audio.currentTime,.2);
 if(age>=0)age+=dt;stormTick(dt);
 if(expires>0&&time>expires){expires=0;label()}
 while(queue.length&&queue[0].at<=time){
  const q=queue.shift();if(q.instrument==='roof')playRoof(q.i,false);else playRoad(q.i,false);
 }
 const t=sceneTime();
 if(age>=0){let desired=t>=1?4:t>=.62?3:t>=(rain?.3:.212)?2:1;while(phase<desired)nextPhase(phase+1)}
 effects(t);render(t)
}

const main=document.querySelector('main'),portrait=matchMedia('(max-aspect-ratio:1/1)');
function isTurned(){return portrait.matches&&main.classList.contains('turn')}
function fit(){
 if(!portrait.matches)main.classList.remove('turn');
 $('full').setAttribute('aria-label',portrait.matches?(isTurned()?'还原':'横屏'):document.fullscreenElement?'退出全屏':'全屏')
}
if(!host){
$('full').onclick=async()=>{
 if(portrait.matches){main.classList.toggle('turn');fit();return}
 try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}
 catch(e){announce('当前窗口未开放全屏，可用浏览器放大画面')}
}
document.addEventListener('fullscreenchange',fit);portrait.addEventListener('change',fit);fit();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){hush();drag=null;target=pitchGoal=0}});
if(!host){select();requestAnimationFrame(tick)}


  let selectedHue = -1;
  const revealEnd = .24;
  function center() {
    if (drag) finish({pointerId:drag.id}, true);
    target = theta = pitchGoal = pitchView = 0;
    hover = '';
  }
  function stop() {
    center();
    hush();
    ++loadId;
    ready = false;
    cv.hidden = skyScreen.hidden = veil.hidden = true;
    selectedHue = -1;
  }
  function present(progress, interactive, studying) {
    const visible = ready && progress > .001;
    unfold = progress;
    if(ready&&!interactive&&!studying)advanceSky(performance.now());
    cv.hidden = veil.hidden = !visible;
    // 观锦、放平、立景和收卷共用天幕。只有前面的景物参与淡入。
    skyScreen.hidden = !ready;
    if (ready && !visible) paintSky(sceneTime());
    if (!visible) return;
    const k = smooth(progress/revealEnd);
    cv.style.opacity = k;
    veil.style.opacity = smooth((progress-.12)/.44);
    cv.style.pointerEvents = interactive ? 'auto' : 'none';
    if (!interactive || studying) drawStill(studying);
  }
  function drawStill(studying=false) {
    const t = sceneTime();
    effects(t, false);
    if (studying && selectedHue >= 0) {
      const [x,y] = (rain ? [[1391,388],[1300,385],[1353,533],[1098,372]]
                             : [[1142,501],[1087,577],[1211,501],[826,414]])[selectedHue];
      c.save();glow(x,y,72,.45);c.strokeStyle='#ffecac';c.lineWidth=2;
      c.beginPath();c.arc(x,y,34,0,2*PI);c.stroke();c.restore();
    }
    render(t);
  }
  function pins() {
    return currentSites().map(([id,,x,y]) => [id,guidance(id),stageX(rain?x:W-x,y)*960/W,stageY(y)*540/H,0,42]);
  }
  return {
    load(id,enabled) {
      stop();
      // 某些浏览器禁止 file: 页面将相邻图片上传为纹理。只有双击分文件入口时，
      // 通过同仓库的离线合订页打开指定卷，开发服务器仍读取独立原画。
      if (location.protocol === 'file:' && art[names[0]][0].startsWith('雪与雨/画面/')) {
        location.replace('../纹生·星汉长明.html' + location.search + '#v' + id);
        return;
      }
      // 画台自成一个层叠上下文。两卷的天幕在原锦和立景的共同下层。
      skyScreen.style.zIndex='-1';
      skyScreen.style.opacity='1';
      music = enabled;
      select(id).catch(e => host.error(e));
    },
    stop, center, reset, present, pins, label,
    tracking(id) {
      if(rain||!(id==='season-birds'||id==='season-cage'))return;
      const site=currentSites().find(s=>id==='season-'+s[0]);
      if(site)return [stageX(W-site[2],site[3])*960/W,stageY(site[3])*540/H,0]
    },
    get coversPrint(){return ready && unfold>=revealEnd},
    get moving(){return Math.max(Math.abs(theta),Math.abs(pitchView))>.002},
    highlight(i){selectedHue=i},
    setSound(on){music=on;if(!on)hush();else if(rain)awakenStreet()},
    pause(){center();hush()},
    tick(now){tick(now)},
    capture(){center();drawStill();return composite()},
    geometry(){return {rear:back()*540/H,front:front*540/H,a:rearHalf()*960/W,z:frontHalf*960/W}},
    trim(c,x,y,g){
      if(!trim.capR)return false;
      c.save();c.translate(x,y);c.scale(960/W,540/H);
      frameOnSilk(c,0,g.curBackY*H/540,g.curFrontY*H/540,g.curTopW*W/960,g.curBotW*W/960,g.lay,rain?1-smooth(unfold/.14):1);
      c.restore();return true
    },
    activate(id){const s=currentSites().find(s=>s[0]===id);if(s)keyboardAction(s)},
    get ready(){return ready},
    get state(){
      return {ready,phase,completed:done,layerCount:cards.length+(rain?cityLayers.length:0),activated:[phase>=1,phase>=2,phase>=3],
        sites:[...seen],dye,lit,birdOut,strokes:traces.length,notes:historyNotes.map(q=>q.i),
        angle:cap.angle,droplets:beads.length,site5,tilt:theta,pitch:pitchView};
    }
  };
}
