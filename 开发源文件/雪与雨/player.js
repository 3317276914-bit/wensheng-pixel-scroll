// 由 开发源文件/build.cjs 生成，请在原始分层与手势脚本中修改。
// 合订页只取画卷和手势。标题、展卷、锦谱、存图和研习由 world.js 统一管理。
function createSeasonPlayer(host) {
  'use strict';
  const art = {"踏雪寻梅":["雪与雨/画面/踏雪寻梅·开卷.webp","雪与雨/画面/踏雪寻梅·成锦.webp"],"锦城听雨":["雪与雨/画面/烟雨锦江.webp","雪与雨/画面/倚窗人.webp","雪与雨/画面/菊纹风铎.webp","雪与雨/画面/秋菊瓶.webp","雪与雨/画面/三色丝轴.webp"]};
  // 关节的局部旋转与父级相乘。脚底、树根和石头固定在卷面，檐下的挂件有自己的摆长。
const J={base:0,back:1,neck:2,rider:3,face:4,pole:5,cage:6,ear:7,tail:8,
 plum:9,tip:10,blossom:11,twig:12,pine:13,spruce:14,lBamboo:15,rBamboo:16,
 berries:17,fruit:18,reed:19,rush:20,sedge:21};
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
 if(rain)return;
 const start=time-ramTap,click=start<2.7?sin(start*4.7)*exp(-1.9*start):0;
 // 羊嗅雪、侧耳，眼睛与鼻息跟着头的转轴。骑者的重心跟随羊背，手和笼子再依次接在身体上。
 const sniff=bellCurve(((T+.73)%7.7-2.42)/.69);
 const follow=bellCurve(((T+.73)%7.7-3.38)/.38);
 const call=time-runAt;
 nod=.96*sniff+.32*follow+.92*click+.34*bellCurve((call+.24)/.17)-.46*bellCurve((call-.19)/.31);
 breath=sin(T*2.39)+.18*cos(T*4.78);
 joint(J.back,1126,646,.008*sin(1.5*T)-nod*.022,.72*sin(2.3*T),-2.35*breath+2.4*nod);
 joint(J.neck,1081,577,-.256*nod+.028*cos(2.67*T)+.049*sin(1.45*T),0,0,J.back);
 const lift=.5+.5*sin(T*1.23-.25),glance=bellCurve(((T+.32)%8.8-4.75)/1.46);
 joint(J.rider,1147,552,-.061*sin(1.64*T)+.032*nod-.062*glance+.087*bellCurve((call-.14)/.47),0,-.76*cos(2.67*T),J.back);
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
 swayBanks(T);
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
  case '南天竹':case '红果':case '细苇':case '芦叶':return snowPlant(id,x,y);
  case '雪坡':return base(J.reed,Math.min((975-x)/42,(700-y)/39));
  default:return [0,0,0];
 }
}
function skinSize(id){
 return id==='骑羊太子'?4:isSnowPlant(id)?6:
 ['梅枝','低枝','亭后松','小松','雪坡'].includes(id)?16:0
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
 const jointId=id==='梅枝'?J.plum:bone;
 if(!jointId)return;
 const [u,v]=posed(jointId,x,y),s=joints[jointId*4+1];
 flat.translate(uprightX(u,v,id),stageY(v));
 flat.rotate(s);flat.translate(-uprightX(x,y,id),-stageY(y));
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
uniform float angle,elevation,rise,approach;
 uniform highp int plane;
 uniform vec3 nutPin;
void main(){
 uv=coord;
 // 相机的中心在绢面中间。卷面按同一平面旋转，所有景片绕自己的足线折起。
 const float sa=.36,ca=.9329523;
 vec2 p=coord*vec2(1672.,941.);
 vec4 bone=mix(joints[int(bones.x)],joints[int(bones.y)],bones.z);
 vec2 motion=moveBy(bone,p)*vec2(.873,.94);
 float side=point.x-836.+motion.x,floorY=point.z-617.;
 float pinY=point.y;
 if(plane==6){
   side=nutPin.x-836.+(p.x-72.)*.89;
   floorY=nutPin.z-617.;
   pinY=nutPin.y+(p.y-72.)*.94;
 }
 float depth=floorY/sa;
 float height=(floorY+617.-pinY-motion.y)/ca;
 float yaw=angle*1.37;
 float xx=side*cos(yaw)+depth*sin(yaw);
 float zz=depth*cos(yaw)-side*sin(yaw);
 float pitch=asin(sa)+elevation*1.4;
 float yy=617.+zz*sin(pitch)-height*cos(pitch)-angle*angle*1150.-max(elevation,0.)*335.;
 // 展开时同一接缝只投影一次；先铺地面，再升起卷面以上的部分。
 yy+=(1.-rise)*min(0.,yy-556.)*(-.81);
 float zoom=1.+approach*(.82+.18*clamp((floorY+176.)/259.,0.,1.));
 xx=-xx*zoom;yy=(yy-453.)*zoom+453.;
 gl_Position=vec4(xx/836.,1.-yy/470.5,0.,1.);
}`;
const FS=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 outColor;
uniform sampler2D a,b,fx,cuts,frameTex,propTex,nutTex;
uniform highp int plane;
uniform float reveal;
uniform vec4 box;
uniform vec2 landing;
uniform float t,clockTime,lamp;
float disk(vec2 p,vec2 center,vec2 size){return 1.-smoothstep(.5,1.,length((p-center)/size));}
float sat(float x){return clamp(x,0.,1.);}
float noise(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
void main(){
 if(plane==0){outColor=texture(frameTex,uv);return;}
 if(plane==6){outColor=texture(nutTex,uv*vec2(1672.,941.)/144.);outColor.a*=reveal;return;}
 if(plane==3){outColor=texture(propTex,uv);outColor.a*=reveal;return;}
 if(plane==2){outColor=texture(fx,uv);outColor.a*=reveal;return;}
 vec4 mask=vec4(1.);
 vec2 src=uv*vec2(1672.,941.);
 if(plane==1)mask=texture(cuts,(src-box.xy)/box.zw);
 else if(plane==5){
  float y=src.y;
  float band=285.;
  float u=abs(2.*fract((src.x-417.)/(2.*band))-1.);
  float sx=554.+u*121.;
  vec2 st=vec2(sx,clamp(y,489.,641.))/vec2(1672.,941.);
  vec3 col=mix(texture(a,st).rgb,texture(b,st).rgb,smoothstep(.42,.9,t));
  float edge=min(src.x,1672.-src.x);
  float inset=218.-(y-400.)*.358;
  float fade=smoothstep(inset+1.,inset+5.,edge)*smoothstep(469.,483.,y);
  col*=vec3(.74,.885,1.);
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
 {
  float along=length((p-landing)*vec2(1.,1.23));
  float tree=.142+.286*min(1.24,along/789.)+.014*sin(y*.066+x*.017);
  float sky=.545+.15*length((p-vec2(842.,372.))*vec2(1.,1.2))/950.;
  float crown=(1.-smoothstep(1000.,1150.,x))*(1.-smoothstep(292.,360.,y))+(1.-smoothstep(410.,548.,x))*smoothstep(292.,360.,y);
  delay=mix(sky,tree,sat(crown));
  span=.139;
  water=smoothstep(480.,526.,y)*(1.-smoothstep(638.,703.,y))*smoothstep(385.,580.,x)*(1.-smoothstep(958.,1016.,x));
  delay=mix(delay,.684+.11*sat((y-480.)/200.)+.022*fract(y*.125),water);
 }
 float k=smoothstep(delay,delay+span,t+.018*(n-.5));
 if(t>=.999)k=1.;
 if(t<=0.)k=0.;
 vec3 col=mix(first,second,k);
 float h=sin(81.*sampleUV.x+sin(y*.51)+clockTime*2.1)+sin(71.*sampleUV.y+x*.18-clockTime*2.8);
 col+=vec3(1.,.86,.63)*water*(.046*h*max(0.,col.r+col.b-.65)+.13*(1.-abs(2.*k-1.))*n);

 {
   float room=disk(p,vec2(1375.,295.),vec2(124.,78.));
   float bulb=smoothstep(.15,.49,col.r-.52*col.b);
   col=mix(col,col*vec3(.24,.34,.54),room*bulb*(1.-lamp));
   col+=room*bulb*lamp*vec3(.064,.035,.004)*(sin(4.3*clockTime)+.63*cos(7.1*clockTime));
   // 晨曦只掠过有雪的像素，高光与枝叶共用物体坐标。
   float snow=smoothstep(.52,.9,first.g)*smoothstep(.01,.12,first.b-first.r);
   float wave=abs(x-836.)*.00042+max(0.,y-347.)*.00032;
   float light=1.-smoothstep(0.,.16,abs(t-.53-wave));
   col+=vec3(.25,.12,.025)*snow*(light+.28*k);
   col.b-=.089*snow*light;
   float cold=(1.-k)*smoothstep(.1,.8,col.b);
   col*=mix(vec3(1.),vec3(.84,.945,1.08),cold);
   float day=disk(p,vec2(843.,368.),vec2(270.,153.));
   col+=k*day*vec3(.052,.03,.007);
 }
 if(plane==1){
   float shade=disk(p,vec2(1138.,670.),vec2(113.,11.))*.27;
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
 for(const [i,n] of ['a','b','fx','cuts','frameTex','propTex','nutTex'].entries()){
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
   if(plane===1&&isSnowPlant(id))row=surfaceFoot(x,y);else if(plane===1&&foot>=590){
    const edge=Math.min(x,W-x);
    row+=(y-row)*(1-smooth((edge-168)/188))*smooth((y-405)/64)
   }
   if(plane===0)vertices.push(x,y,y,x/W,y/H);
   else vertices.push(uprightX(x,y,cards[index]?.id),stageY(y),stageY(row),x/W,y/H)
   if(step)vertices.push(...skin(id,x,y));else vertices.push(0,0,0)
  }
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   v(i,j);v(i+1,j);v(i,j+1);v(i+1,j);v(i+1,j+1);v(i,j+1)
  }
  passes.push({plane,start,count:vertices.length/8-start,index});
 }
 add(0,[0,350,W,833],null);
 add(5,[0,421,W,713],null);
 cards.forEach(({box,foot,id},i)=>{
  add(1,box,foot,i);
  if(id==='雪石')add(6,[0,0,144,144],null);
  if(id==='松涛')add(3,[293,128,1230,512],474)
 });
 add(2,[0,0,W,714],null);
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
 if(rain)return;
 if(gl){
  gl.clear(gl.COLOR_BUFFER_BIT);upload(2,fx);
  for(const [n,v] of Object.entries({angle:theta,elevation:pitchView,approach:solsticeLens(),lamp,t,clockTime:quiet?0:time}))gl.uniform1f(loc[n]??=gl.getUniformLocation(program,n),v);
  gl.uniform2f(loc.landing??=gl.getUniformLocation(program,"landing"),bud[0],bud[1]);
  gl.uniform4fv(loc.joints??=gl.getUniformLocation(program,'joints[0]'),joints);
  upload(5,craneLayer);
  if(nutPose){
   upload(6,nutTile);
   const {x,y,foot}=nutPose;
   gl.uniform3f(loc.nutPin??=gl.getUniformLocation(program,'nutPin'),uprightX(x,y),stageY(y),stageY(foot))
  }
  gl.activeTexture(gl.TEXTURE3);
  const k=smooth((unfold-.04)/.92);
  for(const {plane,start,count,index} of passes){
   if(plane===6&&!nutPose)continue;
   if(index>=0){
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
 const zoom=1+solsticeLens();
 flat.save();flat.translate(836,453+164*zoom);flat.scale(-zoom,zoom);
 function place(foot){
  const ground=foot===null;
  const z=ground?0:(stageY(foot)-617)/.36;
  flat.save();
  flat.transform(cos(yaw),-sin(yaw)*(.36+lean),ground?sin(yaw)/.36:0,ground?1+lean/.36:1,
    z*sin(yaw),z*lean-1150*theta*theta-335*Math.max(0,pitchView));
  flat.translate(-836,-617)
 }
 place(null);flat.drawImage(mount,0,0);flat.restore();
 for(const {box:[l,a,r,b],sprites,foot,id,terrace,pose} of cards){
  if(!terrace)place(isSnowPlant(id)?null:foot);
  if(skinSize(id)&&!terrace&&!pose)flatMotion(id,l,a,r,b);
  const movingPart=pose?.(t);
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
  if(id==='雪石'&&nutPose){
   const {x,y,foot}=nutPose;
   place(foot);flat.imageSmoothingEnabled=false;
   flat.drawImage(nutTile,uprightX(x,y)-72*.89,stageY(y)-72*.94,144*.89,144*.94);flat.restore()
  }
  if(id==='松涛'){
   place(474);flat.drawImage(craneLayer,uprightX(0,392),stageY(0),W-2*uprightX(0,392),H*heightScale());flat.restore()
  }
 }
 place(null);
 const x=uprightX(0,485);
 flat.drawImage(fx,x,stageY(0),W-2*x,stageY(H)-stageY(0));
 flat.restore();flat.restore()
}

// 两卷沿用《浣花春晓》的八件实绘装裱。图版、平放和转动共用一对端点。
const borders=/*brocade*/STREAM_PIECES,trim={},mount=layer();
const trimReady=Promise.all(Object.entries(borders).filter(([,s])=>s.kind==='border').map(async ([key,s])=>{
 const im=new Image();
 im.src=s.png.endsWith('.png')?s.png:'data:image/png;base64,'+s.png;
 await im.decode();trim[key]={...s,im};
}));
// 卷六的近景以打开的窗台为基准。远端和窗外城景共享同一条视线。
const front=755,frontHalf=701;
const heightScale=()=>rain?1:.94;
const stageY=y=>(rain?0:73)+y*heightScale();
const widthAt=y=>rain?1:.873+.045*clamp((y-469)/244);
const stageX=(x,y)=>836+(x-836)*widthAt(y);
function uprightX(x,y,id){
 const dx=x-836;
 const outer=smooth((Math.abs(dx)-438)/191);
 const floor=.873+.045*clamp((y-419)/294);
 return stageX(x,y)+dx*outer*(floor-widthAt(y));
}
const back=()=>stageY(rain?564:419),rearHalf=()=>rain?622:572;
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
 lining.addColorStop(0,'#424d7500');
 lining.addColorStop(.19,'#424d7500');lining.addColorStop(.31,'#424d75');
 lining.addColorStop(1,rain?'#0e2931':'#212c50');
 g.fillStyle=lining;g.beginPath();g.moveTo(836-a,far);
 g.lineTo(836+a,far);g.lineTo(836+z,front);g.lineTo(836-z,front);
 g.closePath();g.fill();
 // 装裱只绘一次。远近景之后不会再叠加前沿或轴杆。
 snowShelf(g,far,a,z);
 frameOnSilk(g,836,far,front,a,z,1,0);
 if(gl&&!rain)upload(4,mount);
}

// 天幕是卷外的独立画面。只跟时辰和天气变化，不参与卷面的旋转、折起或透视。
const skyScreen=layer(),skyG=skyScreen.getContext('2d',{alpha:false});
skyScreen.setAttribute('aria-hidden','true');
skyScreen.hidden=true;skyScreen.dataset.seasonSky='';
skyScreen.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
cv.before(skyScreen);
let skies=[],skyKey='';
function makeSky(image,day){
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
  inset(507,324,630,98,397,stageY(324),860,stageY(422)-stageY(324),.14,.12);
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
 return pixelPaint(sky,true);
}
function paintSky(t){
 if(rain){paintTown(t,idleTime());return}
 if(!skies.length)return;
 const mix=smooth((t-.52)/.34);
 const aspect=host?cv.parentElement.clientWidth/Math.max(1,cv.parentElement.clientHeight):W/H;
 const w=Math.min(3200,Math.max(W,Math.round(H*aspect))),h=Math.min(3800,Math.max(H,Math.round(W/aspect)));
 const key=[w,h,Math.round(theta*190),Math.round(pitchView*100),Math.round(mix*72),Math.round(t*128),Math.floor(idleTime()*30)].join('/');
 if(skyKey===key)return;
 skyKey=key;
 if(skyScreen.width!==w)skyScreen.width=w;
 if(skyScreen.height!==h)skyScreen.height=h;
 const g=skyG,top=Math.floor((h-H)*.5);
 g.save();
 if(h>H){
  const v=g.createLinearGradient(0,0,0,h);v.addColorStop(0,'#081426');v.addColorStop(1,'#09162b');g.fillStyle=v;g.fillRect(0,0,w,h)
 }
 g.translate(w,0);g.scale(-1,1);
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
 dawnSky(g,idleTime(),t);
 paintSnowRidges(g,mix);
 softClouds(g,idleTime());snowFall(g,idleTime(),mix,false)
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
 g.imageSmoothingEnabled=rain;g.drawImage(cv,0,0,W,H);g.drawImage(veil,0,0,W,H);return out
}

// 每片共用原画坐标；foot 是落地横线，未指定时为随深度变化的平面。
const craneLayer=layer(),cranes=craneLayer.getContext('2d');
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
 const [left,actor,right]=snowDetails;
 const parts=[];
 function piece(id,foot,outline,extra={}){
  parts.push({id,foot,outline,...extra})
 }
 {
  piece('松涛',474,'M492 477L556 458L639 453L735 457L809 467L915 453L994 451L1093 461L1117 478Z');
  piece('冰湖',null,'M213 461L624 475L1071 475L1467 445L1567 713H105Z');
  piece('远汀',474,'M391 467L507 447L560 460L598 485L637 505L576 513L418 496Z');
  piece('亭后松',terraceFoot,'M1135 274L1201 214L1223 161L1306 138L1358 164L1388 106L1469 92L1607 146L1643 319L1560 342L1516 378L1223 331L1185 294L1135 295Z',{key:'pine'});
  piece('栈道',null,'M944 504L1043 467L1095 430L1156 366L1169 357L1183 352L1194 353L1203 357L1215 355L1236 348L1248 351L1264 347L1280 346L1315 351L1378 339L1449 350L1492 354L1524 389L1465 404L1457 415L1498 526L1295 526L1188 505Z',{terrace:true});
  piece('小松',444,'M1037 414L1071 387L1118 372L1152 409L1119 447L1084 431L1043 429Z');
  piece('暖亭',terraceFoot,'M1230 219L1253 214L1303 193L1351 167L1351 150L1369 148L1376 177L1421 195L1481 223L1499 213L1478 252L1462 259L1462 363L1270 363L1273 259L1246 248Z',{terrace:true});
  piece('雪阶',null,'M1351 357L1425 357L1431 382L1456 401L1435 428L1392 464L1318 492L1245 498L1292 458L1331 447L1369 405Z',{terrace:true});
  piece('梅岸',null,'M171 456L259 466L369 466L441 490L481 519L510 558L471 574L385 586L148 621Z');
  piece('梅干',534,'M227 424L254 389L313 363L336 311L388 286L424 296L430 336L409 356L404 388L351 445L387 489L449 506L389 551L251 533Z');
  piece('梅枝',534,'M98 240L235 189L300 96L475 68L579 12L882 46L1115 178L1107 322L920 351L718 305L587 317L449 358L380 371L302 370L206 386L114 367Z',{key:'plum'});
  piece('低枝',535,'M330 457L428 392L510 382L539 462L377 490Z',{key:'twig'});
  piece('梅根积雪',563,'M218 452L264 481L348 503L402 486L457 505L496 534L513 570L423 566L384 583L271 565L225 542Z');
  piece('雪坡',null,'M756 713L839 680L914 676L973 648L1081 650L1224 639L1295 614L1373 643L1430 713Z');
  piece('骑羊太子',actor.foot,actor.outline,{pad:3});
  piece('雪石',697,'M115 669L267 631L374 672L480 628L529 653L566 691L622 713H105Z');
  piece('南天竹',left.foot,'M98 714L177 489L187 477L195 476L202 480L209 472L220 467L230 467L235 472L220 474L210 482L211 488L223 487L234 490L230 494L217 495L204 504L198 522L211 524L220 522L230 518L244 517L255 521L260 527L242 524L236 526L251 532L263 544L270 557L267 561L254 546L237 538L242 547L245 562L241 560L222 537L228 555L228 571L221 575L230 574L252 574L281 567L315 582L368 616L402 714Z');
  piece('红果',right.foot,'M1250 714L1307 671L1351 643L1373 633L1373 612L1379 606L1396 610L1413 596L1427 577L1391 594L1397 580L1414 559L1405 540L1401 569L1399 582L1394 577L1396 549L1387 547L1376 558L1373 588L1370 585L1371 551L1352 568L1341 586L1340 578L1346 565L1363 543L1343 547L1326 558L1328 551L1354 533L1368 530L1380 526L1359 525L1361 517L1390 506L1418 510L1436 456L1493 460L1570 714Z');
  piece('细苇',658,'M1232 664L1234 622L1254 603L1278 590L1293 594L1296 615L1289 634L1279 664Z');
  piece('芦叶',667,'M361 667L365 620L402 599L459 601L463 647L413 674Z');
 }
 return parts;
}

const snowDetails=[
  {foot:705,box:[99,555,412,714],outline:'M98 714L141 595L188 607L210 578L241 567L270 575L310 582L354 612L365 661L402 713Z'},
  {foot:671,box:[1002,420,1278,686],outline:'M1011 545L1023 533Q1031 502 1074 509L1087 503L1101 498L1124 493L1131 478L1123 470L1122 449L1132 441L1138 430L1156 433L1168 444L1162 468L1180 461L1187 449L1200 455L1218 446L1238 443L1249 452L1268 446L1266 457L1248 463L1230 463L1215 470L1217 477L1230 485L1230 527L1189 527L1190 484L1202 476L1204 470L1164 485L1178 535L1198 545L1209 557L1208 566Q1238 586 1210 633L1210 678L1190 678L1194 647L1184 638L1166 671L1152 669L1167 637L1110 632L1102 648L1099 678L1082 678L1086 641L1080 669L1062 669L1070 634Q1030 607 1032 564L1014 561Z M1083 517L1096 511L1108 531L1098 539Z'},
  {foot:707,box:[1240,573,1572,714],outline:'M1250 712L1270 660L1292 632L1334 614L1372 617L1408 587L1464 583L1523 597L1570 712Z'}
 ];

// 叶隙、细枝和松针保留透明度，两个时辰各取自己的轮廓。
function foliage(key,x,y,data,p,day){
 const r=data[p],g=data[p+1],b=data[p+2];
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
 return y<397||edge>Math.max(105,218-(y-400)*.358);
}
function prepareLayers(){
 skyKey='';skyScreen.hidden=!!host;
 for(const f of fields)if(gl&&f)gl.deleteTexture(f.tex);
 fields=[];cards=[];
 if(rain){skies=[];prepareCity(...pics);return}
 makeMount();skies=pics.map((image,i)=>makeSky(image,i===1));cards=cutList();
 const g=layer().getContext('2d',{willReadFrequently:true});
 const images=pics.map(im=>{g.drawImage(im,0,0);return g.getImageData(0,0,W,H).data});
 const ids=new Uint8Array(W*H);
 for(const [n,part] of cards.entries()){
  const coords=part.outline.match(/-?\d+/g).map(Number),xs=coords.filter((_,i)=>!(i%2)),ys=coords.filter((_,i)=>i%2);
  const l=Math.max(0,Math.min(...xs)-45),r=Math.min(W,Math.max(...xs)+45),t=Math.max(0,Math.min(...ys)-22),b=Math.min(713,Math.max(...ys)+23);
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
   if(part.id==='栈道')a*=smooth((x-955)/96);
   if(part.id==='松涛')a*=smooth((y-454)/16)*smooth((x-510)/68);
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
  if(part.key){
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
 pics=pics.map(pic=>pixelPaint(pic));
 pics.forEach((image,i)=>{g.drawImage(image,0,0);images[i]=g.getImageData(0,0,W,H).data});
 makeIceMirror();makeSnowRidges();
 const grid=new Float32Array(depthCols*depthRows);
 const supports=[
   [450,233,485,280,534],[1400,235,265,210,terraceFoot],[1140,560,160,128,671],
   [240,625,154,100,705],[1430,634,155,99,707]
 ];
 for(let gy=0;gy<depthRows;gy++)for(let gx=0;gx<depthCols;gx++){
  const x=Math.min(W-1,gx*depthStep),y=Math.min(713,gy*depthStep);
  let value=Math.max(y,374);
  for(const [cx,cy,rx,ry,foot] of supports){
   const d=Math.hypot((x-cx)/rx,(y-cy)/ry);
   const weight=1-smooth((d-.62)/.83);
   value+=(foot-value)*weight;
  }
  grid[gy*depthCols+gx]=value;
 }
 depthGrid=grid;
 for(const [n,part] of cards.entries()){
  const [l,t,r,b]=part.box,w=r-l,h=b-t,m=part.pixels;
  // RG 存日夜轮廓，BA 记录被近景遮挡时向周围借景的横纵距离。
  // 冰面、石路等在人物身后应当连续，近物移开时补出同一行的水色和纹理。
  const bed=['冰湖','雪坡','栈道'].includes(part.id);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=(t+y)*W+l+x,p=4*(y*w+x);
   if(ids[k]<=n+1||!(m[p]||m[p+1]))continue;
   // 同一片台基上的接缝保留原画重叠区，避免插值透出后面的天空。
   if(part.terrace&&cards[ids[k]-1].terrace)continue;
   if(part.id==='梅岸'&&cards[ids[k]-1].id==='南天竹'&&t+y<581){
    const u=l+x,v=t+y;
    const top=v<516;
    m[p+2]=128+Math.max(0,(top?224:272)-u);
    m[p+3]=128+(top?451-v:0);
    continue
   }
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
   if(part.id==='骑羊太子'||isSnowPlant(part.id)){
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
 const corner=smooth((y-405)/57)*(1-smooth((edge-192)/166));
 return depth+(y-depth)*Math.max(anchor,corner);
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
 c.save();c.translate(x,y);c.rotate(a);c.scale(s,s*(.26+.74*Math.abs(cos(1.26*a))));
 c.beginPath();c.moveTo(6,0);c.bezierCurveTo(1,-6,-7,-4,-5,0);c.bezierCurveTo(-8,4,2,5,6,0);
 c.fillStyle='#ac233f';c.fill();c.fillStyle='#fa4053';
 c.beginPath();c.moveTo(6,0);c.bezierCurveTo(1,-5,-7,-3,-5,0);c.quadraticCurveTo(-1,2,6,0);c.fill();
 c.strokeStyle='#ffbb89';c.lineWidth=.95;c.beginPath();c.moveTo(-4,-1);c.quadraticCurveTo(-3,-3,1,-1.6);c.stroke();c.restore()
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
 if(!carried&&(age<0||age>duration5+.31||quiet))return;
 let p=carried?[drag.px,drag.py]:flight(age/duration5,launch);
 let u=carried?.25:clamp(age/duration5),shine=carried?1:1-smooth((age-duration5+.12)/.38);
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
const iceBank=[[350,586],[511,562],[590,497],[907,496],[1007,539],[1004,635],
 [799,704],[580,700],[462,637]];
const iceOutline=new Path2D();
for(const [x,y] of iceBank)iceOutline.lineTo(x,y);
iceOutline.closePath();
function iceArea(){c.clip(iceOutline)}
// 冰面水纹按 1:0.26 的椭圆投影。用同一条岸线限制波纹半径，近岸的光圈自然收口。
function rippleRoom(x,y){
 let room=150;
 for(let i=0;i<iceBank.length;i++){
  const [ax,ay]=iceBank[i],[bx,by]=iceBank[(i+1)%iceBank.length];
  const dx=bx-ax,dy=(by-ay)/.26,px=x-ax,py=(y-ay)/.26;
  const v=clamp((px*dx+py*dy)/(dx*dx+dy*dy));
  room=Math.min(room,hypot(px-v*dx,py-v*dy))
 }
 return Math.max(0,room-2)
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
function snowFX(t,T){
 snowScape(T,t);winterLife(t,T);
 solsticeFX(t,T);
 if(lit)glow(1374,286,66,.085+.02*cos(T*2));
 if(!gl&&!lit){c.globalAlpha=.67;c.fillStyle='#151f42';c.fillRect(1328,254,84,91)}
 for(let e of events){
  let {kind,x,y,at}=e;const d=time-at;if(kind==='puff')[x,y]=posed(J.neck,1016,554);if(d<0)continue;
  if(kind==='branch'||kind==='powder'){
   for(let i=0;i<37;i++){
    const u=(d-rng(i+3)*.43)*(.31+.18*rng(i+8));
    if(u<0||u>1)continue;
    const px=x+156*(rng(i)-.5)+u*(50+208*rng(i+64))+51*sin(u*7+i)*u,py=y+u*(.38+.53*u)*(561-y+135*rng(i+60));
    c.globalAlpha=sin(PI*u);
    if(kind==='branch')petal(px,py,u*10+i,.72+rng(i+12)*.92);
    else c.drawImage(flakes[i%3+1],px-12,py-12,24,24)
   }
  }else if(kind==='puff'){
   for(let i=1;i<22;i++){
    const u=(d-i*.018)/1.25;
    if(u<0||u>1)continue;
    glow(x-112*u+8*cos(i),y-24*u-28*u*u+14*sin(i)*u,5+24*u,.15*sin(PI*u),'#e4f6ff')
   }
  }else if(kind==='lantern'){
   for(let i=0;i<8;i++)glow(1374-i*2+8*cos(i),358+i*13,17,clamp(1-4*Math.abs(d-i*.1)))
  }else if(kind==='chime')glow(x,y,37,clamp(.51*exp(-3*d)*(1+cos(9*d))));
 }
 drawWinterBird();drawPlumFlight()
}

// 色阶沿用锦面常见的青、绀、朱、金。保留角色原始关节和剪影，用固定格点着色。
const pixelInk=[
 '071227 0c1c35 102644 173355 1e4264 2b5877 40738a 6691a1 91b3bd b8d4d4 d9ebde fffbe0',
 '0b142d 131f3e 1c2a50 243864 314976 425d8d 5474a5 7092bf 94aed5 b6cdea d6e6f3 eff7f4',
 '141835 222647 353258 444273 565487 6e689d 8881b0 9d98c3 b1afd8 d2d2e5 e7e2ef fffcf3',
 '271534 3e2241 56304c 72405d 895977 a36c84 bc8294 d3979f ebb8b3 f8cec0 ffe5ca',
 '220f26 400f2b 641735 8a1a37 a8233a c82b40 e04047 f15755 fc7665 ff9b7d ffb999 ffd0a9',
 '241529 3a2132 552833 753336 934538 af5838 cc703e e98e48 fab154 ffd371 ffea96 fff9c3',
 '24192c 372632 4b3339 694447 885957 a67464 be9276 d5b092 e8c9a8 f9dfb7 fff3ce',
 '0c1a2b 112d38 17404a 245658 33716a 509280 76b29a 97ceb2 badac6'
].join(' ').split(' ').map(s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)));
const inkTable=new Int16Array(32768).fill(-1);
function inkColor(r,g,b){
 const id=(clamp(r,0,255)>>3)*1024+(clamp(g,0,255)>>3)*32+(clamp(b,0,255)>>3);
 if(inkTable[id]<0){
  const R=(id>>10)*8+4,G=((id>>5)&31)*8+4,B=(id&31)*8+4;
  let best=1e9;
  for(let j=0;j<pixelInk.length;j++){
   const a=pixelInk[j],err=(R-a[0])**2+1.34*(G-a[1])**2+.84*(B-a[2])**2;
   if(err<best){best=err;inkTable[id]=j}
  }
 }
 return pixelInk[inkTable[id]]
}
function pixelPaint(image,sky=false){
 const w=sky?576:720,h=Math.round(H*w/W);
 const tile=sprite(w,h,g=>{g.imageSmoothingQuality='high';g.drawImage(image,0,0,w,h)});
 const g=tile.getContext('2d'),f=g.getImageData(0,0,w,h),p=f.data,raw=p.slice();
 const weave=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
 // 以相邻格的亮度差加强轮廓。天空用更细的交错色阶保留暮色过渡。
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=4*(x+y*w),m=4*w;
  const r=raw[k],v=raw[k+1],b=raw[k+2];
  const edge=x*y&&x<w-1&&y<h-1?v-(raw[k-3]+raw[k+5]+raw[k+1-m]+raw[k+1+m])*.25:0;
  const d=(weave[(y%4)*4+x%4]-7.5)*(sky?.94:.77)*(.36+.64*smooth(v/58));
  const lift=d+clamp(edge*(sky?.22:.69),-24,26);
  const color=inkColor(r+lift,v+lift,b+lift);
  const a=sky?.47:.84;
  for(let i=0;i<3;i++)p[k+i]=raw[k+i]*(1-a)+color[i]*a
 }
 g.putImageData(f,0,0);
 return sprite(W,H,q=>{q.imageSmoothingEnabled=false;q.drawImage(tile,0,0,W,H)})
}
function pixelStage(){
 // 场景按像素绘制，交互坐标、按钮与图版使用完整分辨率。
 const w=rain?W:768,h=rain?H:432;
 for(const canvas of [cv,veil]){
  canvas.width=w;canvas.height=h;canvas.style.imageRendering=rain?'':'pixelated'
 }
 skyScreen.style.imageRendering=rain?'':'pixelated';
 if(gl)gl.viewport(0,0,w,h);
 if(flat)flat.setTransform(w/W,0,0,h/H,0,0);
 airG.setTransform(w/W,0,0,h/H,0,0);
 stillAirKey=''
}

// 冰面映出临水的梅树。太子与白羊站在近岸积雪上。
let iceMirror=[],iceMatte;
const reflected=sprite(720,250,()=>{}).getContext('2d');
function makeIceMirror(){
 // 岸边十几格逐渐变浅，避免反光在斜岸上被切成直线。
 iceMatte=sprite(720,250,q=>{
  q.translate(-320,-474);q.filter='blur(11px)';q.fill(iceOutline);
  q.filter='none';q.globalCompositeOperation='destination-out';q.strokeStyle='#000';
  q.lineWidth=22;q.filter='blur(8px)';q.stroke(iceOutline)
 });
 iceMirror=pics.map((pic,i)=>sprite(W,548,g=>{
  for(const part of cards){
   if(!['梅干','梅枝','低枝'].includes(part.id))continue;
   const [l,t,r,b]=part.box,w=r-l,h=b-t;
   const stamp=sprite(w,h,q=>{
    const m=q.createImageData(w,h);
    for(let j=0;j<m.data.length;j+=4)m.data[j+3]=part.pixels[j+i];
    q.putImageData(m,0,0);q.globalCompositeOperation='source-in';
    q.drawImage(pic,-l,-t)
   });
   g.drawImage(stamp,l,t)
  }
 }))
}
function wave(x,y,duration,ageAt,extent){
 const q=ageAt/duration;
 if(q<0||q>1)return;
 const r=extent*(1-(1-q)**2);
 ring(x,y,r,.79*sin(PI*q),'#ffdf93',.235);
 ring(x,y,r*.94,.35*sin(PI*q),'#fffcd4',.235)
}
function lakeBloom(t,T){
 const u=story5(),touch=done?time-ramTap:100;
 const pulse=quiet?0:bellCurve((u-3.21)/1.13)+bellCurve((touch-1.12)/.86);
 const progress=quiet?t:smooth((u-1.38)/2.49);
 const stage=c;c=reflected;
 c.save();c.clearRect(0,0,720,250);c.translate(-320,-474);
 // 与梅根连在一起的倒枝。每一行来自同一树冠，在水面上随波纹折射。
 const origin=544,span=.345;
 const wobble=posed(J.plum,795,231)[1]-231;
 for(let row=0;row<155;row+=2){
  const v=row/154,y=origin+row;
  const shift=(1+v*5)*(sin(y*1.25+T*3.12)+.48*sin(y*.362-T*2.34));
  const sy=508-row/span+wobble*v+3*v*sin(T*3.11+y*.83);
  const fade=smooth((y-545)/29)*(1-smooth((y-653)/44));
  const day=smooth((progress-v*.46)/.54);
  const opacity=fade*(.42+.14*day+.28*pulse);
  for(let i=0;i<2;i++){
   c.globalAlpha=opacity*(i?day:1-day);
   if(c.globalAlpha>.004)c.drawImage(iceMirror[i],232,sy,904,2/span,286+shift,y,904,2.15)
  }
 }
 if(u>0||touch<4){
  const beat=touch<4?touch:u-1.32;
  // 光从冰梅的位置传入倒影，再沿枝杈分开。再次轻抚白羊可从岸边唤出回波。
  const ox=touch<4?973:ice[0],oy=touch<4?618:ice[1];
  if(!quiet){
   for(let k=0;k<3;k++)wave(ox,oy,2.67,beat-k*.21,342-21*k);
   for(const [i,[a,b,r]] of bloomPositions.entries()){
    const x=a+54,y=origin+(508-b)*span;
    const q=(beat-hypot(x-ox,2*(y-oy))*.0038)/1.6;
    if(q<=0||q>=1)continue;
    const k=sin(PI*q),R=r*(.76+.42*k);
    burnish(x,y,2.5*R,1.2*R,.54*k,'#ff803b');
    c.save();c.translate(x+2*sin(T*3+i),y);c.scale(1,.48);
    icePlum(0,0,R,.18*i+.24*q,k);
    c.restore();
    if(i%3===0)wave(x,y,1,q,46)
   }
  }
 }
 c.globalAlpha=1;c.globalCompositeOperation='destination-in';
 c.drawImage(iceMatte,320,474);c.restore();
 c=stage;c.save();iceArea();c.globalAlpha=1;c.drawImage(reflected.canvas,320,474);c.restore()
}
function waterNotes(){
 if(quiet||age<0)return;
 const ageAt=story5()-1.31;
 const delays=[.27,.69,1.12,1.46,1.82,2.33];
 while(waterBeat<delays.length&&ageAt>=delays[waterBeat]){
  const i=waterBeat++,pan=sin(i*2.7)*.41;
  tone(870+i*92,0,.053,.24,pan,1270+i*80,.018);
  note([659,784,988,1175,1318,1568][i],.047,.032,1.38,pan)
 }
}
let waterBeat=0;

// 保留金笼放鸟、点鸟唤回。成锦后喜鹊还能依次踏过三处花枝。
const roosts=[[930,286],[638,162],[284,215]],firstPerch=[762,197],palm=[1096,489];
let birdPath;
function clearRoute(){
 birdPath={to:null,visited:new Set(),queue:[],point:firstPerch,land:-60,final:null,home:false}
}
function tapBough(x,y){
 if(!done||!birdOut||birdPath.final!==null)return false;
 const a=roosts.map(([u,v])=>hypot(x-u,y-v)),i=a.indexOf(Math.min(...a));
 if(a[i]>144)return false;
 const s=birdPath;
 if(s.visited.has(i)||s.queue.includes(i)||s.to===i)return false;
 s.queue.push(i);note([1046,1318,1568][i],0,.06,.78,(836-x)/680);
 announce('喜鹊点梅，听一枝雪落');
 return true
}
function onBranch(i){
 const s=birdPath; s.to=i;s.from=s.point;s.depart=time;
 s.dest=i<0?palm:[roosts[i][0]-12,roosts[i][1]-23];
 s.span=quiet?0:i<0?1.62:.38+Math.abs(s.dest[0]-s.from[0])*.00095;
 if(!quiet)rustle(1200,.43,.071,0,.21)
}
function moveBird(){
 const s=birdPath;
 if(!done||!birdOut||time-birdAt<2.55||s.home)return;
 if(s.to===null){
  if(s.final!==null){if(quiet||time-s.final>1.38)onBranch(-1)}
  else if(s.queue.length&&(quiet||time-s.land>.14))onBranch(s.queue.shift())
 }
 if(s.to===null||time-s.depart<s.span)return;
 const i=s.to;s.point=s.dest;s.to=null;s.land=time;
 if(i<0){s.home=true;twitter(-.35);announce('喜上眉梢，轻点金笼唤它归来',3);return}
 s.visited.add(i);shakeAt=time;
 const [x,y]=roosts[i];pulse('powder',x,y);
 const pan=(836-x)/690;
 note([523,659,784][i],0,.123,2.2,pan);twitter(pan,.11);
 if(s.visited.size===3){
  s.final=time;announce('一枝春动，群鹊来朝',3.2);
  if(!quiet){twitter(.58,.84);twitter(-.49,1.75);[294,440,587,784,1175].forEach((n,j)=>note(n,.28+j*.21,.072,2.6))}
 }else announce(s.visited.size===1?'还有两枝梅在等它':'再唤醒一枝梅')
}
function perchedPosition(){
 const s=birdPath;
 if(s.to===null)return s.home?posed(J.rider,...palm):s.point;
 const v=clamp((time-s.depart)/Math.max(.001,s.span)),u=smooth(v);
 return [s.from[0]+u*(s.dest[0]-s.from[0]),s.from[1]+u*(s.dest[1]-s.from[1])-sin(v*PI)*(s.to<0?53:69)]
}
function showRoute(){
 const s=birdPath;
 if(!done||!birdOut)return;
 if(s.final===null)roosts.forEach(([x,y],i)=>{
  if(s.visited.has(i))return;
  const glowUp=.64+.31*sin(idleTime()*3.4+i);
  burnish(x,y,58,48,glowUp*.71,'#ff9133');
  spark(x,y,6+3*glowUp,glowUp)
 });
 if(s.final!==null&&!quiet){
  for(let j=0;j<10;j++){
   const v=(time-s.final-.136*j)/(2.35+.54*rng(j+31));
   if(v<=0||v>=1)continue;
   const wave=sin(v*PI),x=306+1084*v+108*sin(PI*2*v+j);
   const y=215+wave*(j%3===0?252:133)+66*sin(j+v*PI*2)-88*v;
   c.save();c.globalAlpha=smooth(v/.15)*(1-smooth((v-.82)/.18));
   winterBird(x,y,.32+wave*(j%3===0?1.14:.47),1,.53*cos(v*PI),sin(time*22+4*j));c.restore()
  }
 }
}
function drawWinterBird(){
 moveBird();showRoute();
 if(!birdOut&&time-birdAt>2.55)return;
 let [x,y,u]=birdPosition();
 const s=birdPath;
 const perched=u===1&&birdOut;
 if(perched)[x,y]=perchedPosition();
 else if(!birdOut&&s){
  const f=1-smooth(u);
  x+=(s.point[0]-firstPerch[0])*f;y+=(s.point[1]-firstPerch[1])*f
 }
 const rest=perched&&s.to===null;
 const dir=perched?(s.home||s.to===-1?1:s.to===null?1:Math.sign(s.dest[0]-s.from[0])||1):birdOut?-1:1;
 c.globalAlpha=1;
 const lean=rest?.06*sin(idleTime()*3.2):perched?-.17:(-.28+.68*cos(PI*(birdOut?u:1-u)))*(birdOut?1:-1);
 winterBird(x,y,s.home?1.06:1.35-.22*sin(PI*u),dir,lean,sin(2*PI*5.2*time),rest)
}

// 溪风过岸。只在根部和叶丛之间减弱摆幅，叶尖上的白雪和下方叶片共用关节。
const isSnowPlant=id=>['南天竹','红果','细苇','芦叶'].includes(id);
function snowPlant(id,x,y){
 const edge=smooth((Math.min(x,W-x)-218+(y-400)*.358)/22);
 const root=(i,w)=>[0,i,edge*smooth(w)];
 if(id==='细苇')return root(J.rush,Math.min((659-y)/33,(x-1231)/16,(1316-x)/27));
 if(id==='芦叶')return root(J.sedge,Math.min((663-y)/36,(x-360)/19));
 const west=id==='红果';
 const side=west?smooth((x-1323)/46):smooth((328-x)/64);
 // 竹梢至果枝的交界在叶根，不能穿过积雪的上缘。
 if(!west&&y<619)return root(J.lBamboo,(578-y)/29);
 if(y<619){
  const top=west?J.rBamboo:J.lBamboo;
  return root(top,Math.min((619-y)/42,side))
 }
 const bottom=west?J.fruit:J.berries;
 return root(bottom,Math.min((y-619)/25,(706-y)/34,side))
}
let snowStart;
function resetWinter(){
 snowStart=[-50,-50];onPlum=false;journeyAt=-50;nutPose=null
}
function bankJump(i){
 const d=time-snowStart[i];
 return d>=0&&d<2?sin(d*13)*exp(-d*2.47):0
}
function swayBanks(T){
 const a=bankJump(0),b=bankJump(1);
 joint(J.lBamboo,209,619,.047*windWave(T)+.05*squall+.135*a);
 joint(J.rBamboo,1460,619,.045*windWave(T-.59)+.047*gustAt(T-.54)-.135*b);
 joint(J.berries,212,698,.048*breeze+.12*a);
 joint(J.fruit,1430,698,.047*windWave(T-.69)+.06*gustAt(T-.57)-.118*b);
 joint(J.rush,1271,654,.107*windWave(T-.29)+.123*squall-.163*b);
 joint(J.sedge,385,665,.081*windWave(T-.46)+.09*squall+.126*a)
}
function shakeSnow(k){
 if(k==='pinecone'){sendSquirrel();return}
 announce('风穿雪竹，两岸簌簌');
 if(quiet)return;
 snowStart[0]=time;snowStart[1]=time+.64;
 rustle(2130,1.14,.12,0,-.65);rustle(2750,1.14,.074,.64,.65)
}
function shedSnow(){
 if(quiet)return;
 for(let s=0;s<2;s++){
  const d=time-snowStart[s];
  if(d<0||d>2.06)continue;
  const roots=s?[[1453,479],[1400,523],[1445,562],[1486,576],[1384,541]]:[[209,476],[191,534],[236,519],[166,549],[227,541]];
  for(let i=0;i<48;i++){
   const u=(d-.43*rng(i+212))*(.77+.28*rng(i+24));
   if(u<=0||u>=1)continue;
   const [x,y]=roots[i%roots.length];
   const drift=(s?-1:1)*u*(17+rng(i)*64)+sin(7*u+i)*9;
   const px=x+drift+41*(rng(73+i)-.5),py=y+(692-y)*u*u;
   const a=smooth(u*9)*(1-smooth((u-.64)/.31));
   dot(px,py,2+i%4,.85*a,i%3?'#effaff':'#a7d7ff');
   if(i%5===0)glow(px,py,9+10*u,.21*a,'#bed8ff')
  }
 }
}
// 岩上松鼠由尾巴、后腿、胸腹和头四部分拼成。像素轮廓按原画坐标朝向竹丛。
const fur={k:'#321d34',d:'#662335',b:'#a63b28',r:'#d4602c',o:'#f78b3f',y:'#ffbf6b',w:'#fff1c6',s:'#edaa7b',e:'#150f26'};
function pelt(rows){
 return sprite(Math.max(...rows.map(r=>r.length)),rows.length,g=>{
  rows.forEach((row,y)=>[...row].forEach((v,x)=>{
   if(fur[v]){g.fillStyle=fur[v];g.fillRect(x,y,1,1)}
  }))
 })
}
const brushTail=pelt([
 '    kkkkk','  kkoyyyokk',' koyooooorok','koyorrrrrrok','kyorrrbbbrrok',
 'korrbbdddbrok','korbbdk kdbok','krrbdk   kwsk','krrbdk    kwk','krrbbdk    k',
 'korrbbk','korrbbdk',' korrrbbkk',' koyorrbbdk','  koyorrbbdkk','   ksoorrbbddk','    kkbrrrbbdk','      kkddddk','        kkkk']);
const haunch=pelt(['    kkkk','  kkorrbk',' koyorrrbk','korrrrbrbk','krrbbrrrbk','krbbdrrbdk','krbbdddbdk',' kbbddbbrrkk','  kdddbrrrookk','   kkkkkkkkkkk']);
const chest=pelt(['     kkkk','    kroyyk','   krrbywwk','  korrywwwk',' korrrywwwk','korrrooywwk','krrbbrroyswk','krrdbbrrrddk','krrrddbywwk','kbbddbywwsk',' kbbdyswsk','  kkkkkkk']);
const faceFur=pelt(['  k     k',' krk   krk',' korsk kbdk',' korykkrrbk',' korrrorrrk',' korrrrooyrk','korrroykeerk','korrrooweeook','krrroyyyyyoosk',' krrywwwswwwek',' kbywwwwswwsk','  kbswwwssk','   kkkkkkk']);
// 对岸的几户人家随山脚一起转动。烟、灯与屋顶在近松和越岭的鹤群后方。
const hamlet=[[626,469,.74],[665,465,1],[702,469,.66],[888,466,.78],[929,463,1.03],[968,468,.72]];
const cottageLight=j=>quiet?+lit:smooth((lamp-.118*j)/.39);
function farBank(g,T,t){
 g.save();g.imageSmoothingEnabled=false;
 // 松林的根部压在雪线上。中心留出破晓的光路。
 g.save();
 for(let j=0;j<118;j++){
  const x=536+j*4.5,y=473-5*sin(j*.15)-2*rng(j+60);
  const h=(8+rng(j+15)*23)*smooth((Math.abs(x-800)-31)/114);
  g.globalAlpha=.43+.38*rng(j+111);
  for(let k=0;k<5&&h>2;k++){
   const a=1+k*1.26;
   g.fillStyle=t<.62?'#455580':'#635576';g.fillRect(x-a,y-h+k*h*.18,a*2,h*.31);
   g.fillStyle=t<.62?'#bbcbed':'#ebd3db';g.fillRect(x-a,y-h+k*h*.18,a,1.6)
  }
 }
 g.restore();
 for(const [j,[x,y,s]] of hamlet.entries()){
  const v=cottageLight(j);
  const warm=(.13+.87*v)*(.96+.04*cos(4*T+j))*(1-.68*t);
  g.save();g.translate(x,y);g.scale(s,s);
  if(j===1||j===4){
   for(let i=0;i<13;i++){
    const u=(i/13+T*.23+.04*j)%1;
    g.globalAlpha=.19*(1-u);
    g.drawImage(mistBand,-37+22*u*u+6*sin(T*.86+5*u)-28*u,-35-42*u,52+57*u,11+15*u)
   }
   g.globalAlpha=1
  }
  const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  rect(-13,-26,5,13,'#424472');rect(-14,-27,7,3,'#b3bde0');
  rect(-18,-14,36,15,'#41446b');rect(-18,-4,36,5,'#575c87');
  rect(-12,-12,24,9,'#252f61');
  for(let i=0;i<6;i++){
   const a=11+2*i;
   rect(-a,-22+2*i,a*2,3,'#283558');
   rect(-a,-23+2*i,a*2,2,i<3?'#d6d6ed':'#9faacf')
  }
  rect(-24,-15,5,3,'#bfc4e2');rect(19,-15,5,3,'#bfc4e2');
  rect(-23,-12,46,2,'#313259');rect(-11,-9,23,6,'#714565');
  g.globalAlpha=warm;
  for(let i=-2;i<=2;i++)rect(5*i-1.5,-9,3,6,i%2?'#ff965d':'#ffe2a6');
  const f=g.createRadialGradient(0,-6,0,0,-6,29);
  f.addColorStop(0,'#fff5bace');f.addColorStop(.31,'#ff9c4c87');f.addColorStop(1,'#ff693300');
  rect(-29,-35,58,58,f);g.restore()
 }
 for(let i=0;i<3;i++){
  const x=527+i*196+22*sin(T*.44+i);
  g.globalAlpha=.56;g.drawImage(mistBand,x-44,450,290,32);
 }
 g.restore()
}
function winterLife(t,T){
 c.save();
 for(const [j,[x,y,s]] of hamlet.entries()){
  for(let i=0;i<9;i++){
   const p=i/9,k=i*7+j;
   const a=cottageLight(j)*(1-.64*t)*(.6+.3*sin(T*2.9+k))*(1-p);
   const w=(6+9*rng(k))*s;
   c.globalAlpha=a;c.fillStyle=i%2?'#ffe9ad':'#ffb674';
   c.fillRect(x-w*.5+sin(T*1.8+k)*4,503+i*4,w,2)
  }
 }
 shedSnow();squirrel(T);c.restore()
}

// 山脚截止于远岸上方，最后几行只延展雾色，不取水纹或冰面。
// 雪峰固定在高空，低岭只缓慢横移。水面和立起的岸景仍按原透视矩阵转动。
let snowRidges=[];
function makeSnowRidges(){
 snowRidges=pics.map((pic,day)=>sprite(1024,155,g=>{
  g.imageSmoothingEnabled=false;
  g.drawImage(pic,535,399,493,62,0,0,1024,61);
  const fog=g.createLinearGradient(0,48,0,155);
  fog.addColorStop(0,day?'#d5b7d500':'#9eace000');
  fog.addColorStop(.2,day?'#d5b7d5':'#9eace0');
  fog.addColorStop(1,day?'#635781':'#3f5587');
  g.fillStyle=fog;g.fillRect(0,48,1024,107);
  g.globalCompositeOperation='destination-in';
  for(const [x,y,edge] of [[1024,0,.21],[0,155,.14]]){
   const f=g.createLinearGradient(0,0,x,y);
   f.addColorStop(0,'#0000');f.addColorStop(edge,'#000');
   f.addColorStop(1-edge,'#000');f.addColorStop(1,'#0000');
   g.fillStyle=f;g.fillRect(0,0,1024,155)
  }
 }))
}
function paintSnowRidges(g,mix){
 if(!snowRidges.length)return;
 const x=324-Math.round(theta*190),y=Math.round(stageY(399)-pitchView*100);
 g.save();g.drawImage(snowRidges[0],x,y);
 if(mix>0){g.globalAlpha=mix;g.drawImage(snowRidges[1],x,y)}
 g.restore()
}

// 两端在大角度时会露出树根后的滩石。按卷面的端点限宽，卷杆最后压边。
function snowShelf(g,far,a,z){
 const w=184,h=151;
 for(const side of [-1,1]){
  const stones=sprite(w,h,q=>{
   const ledge=(x,y,r,high,j)=>{
    for(let k=-r;k<=r;k+=2){
     const f=Math.sqrt(1-(k/r)**2),crag=rng(k+j*7);
     const top=Math.round(y-high*f+1.45*sin(.27*k)+crag*3);
     q.fillStyle=['#25325a','#26375e','#2f4269','#1f3055'][Math.floor(4*crag)];
     q.fillRect(x+k,top,2,h-top);
     q.fillStyle='#4d6b96';q.fillRect(x+k,top,2,5+crag*high*.46);
     q.fillStyle='#91a7cb';q.fillRect(x+k,top,2,3+5*f+2*crag);
     q.fillStyle='#c8daf4';q.fillRect(x+k,top,2,2+4*f);
     if(k<0&&crag>.5){q.fillStyle='#edf6ff';q.fillRect(x+k,top,2,3)}
    }
   };
   for(const [i,p] of [[25,53,33,22],[73,69,42,37],[115,84,34,23],[155,103,34,18],
    [27,96,35,33],[72,106,28,19],[118,135,47,24],[20,146,44,30]].entries())ledge(...p,i);
   q.globalCompositeOperation='destination-in';
   const fade=q.createLinearGradient(0,0,0,h);
   fade.addColorStop(0,'#000');fade.addColorStop(.71,'#000');fade.addColorStop(1,'#0000');
   q.fillStyle=fade;q.fillRect(0,0,w,h)
  });
  g.save();g.imageSmoothingEnabled=false;
  g.transform(-side,0,side*(z-a)/(front-far),1,836+side*a,far);
  g.drawImage(stones,0,0);g.restore()
 }
}

// 松鼠只在竹叶完全遮住它时换岸。相机转动时固定到脚下雪石或梅干的深度。
const nutTile=sprite(144,144,()=>{}),nutG=nutTile.getContext('2d');
const journeyTime=5.35;
let nutPose=null,onPlum=false,journeyAt=-50;
function sendSquirrel(){
 if(time-journeyAt<journeyTime)return;
 onPlum=!onPlum;
 journeyAt=time-(quiet?journeyTime:0);
 hover='';updateAccess();
 announce(onPlum?'竹影一动，松鼠上梅梢':'松鼠下树，钻回雪竹',quiet?2:journeyTime);
 if(quiet)return;
 const leave=onPlum?.49:journeyTime-2.19,enter=onPlum?1.53:journeyTime-.79;
 snowStart[+onPlum]=time+leave;snowStart[+!onPlum]=time+enter;
 const side=onPlum?1:-1;
 rustle(2020,.83,.13,leave,.67*side);
 rustle(2640,.86,.12,enter,-.67*side);
 for(const [j,at] of [2.39,3.13,3.83,4.51].entries()){
  rustle(920+j*80,.2,.067,onPlum?at:journeyTime-at,-.52)
 }
 note(onPlum?987:659,journeyTime-.22,.046,1.21,-.41*side)
}
function squirrelSite(s){
 const x=nutPose?.x??(onPlum?415:1321),y=nutPose?.y??(onPlum?261:620);
 return [s[0],s[1],x,y-20,s[4],s[5],s[6]]
}
function atSquirrel(x,y){
 return nutPose&&hypot(x-nutPose.x,y-nutPose.y+20)<42
}
// 路线按原画的树根、弯干与枝杈落点绘制。每一段先蹬足，再收爪。
const climbRoute=[
 [1.53,206,614],[1.99,233,532],[2.22,252,526],[2.56,292,503],
 [2.94,304,460],[3.21,336,436],[3.62,383,409],[3.94,386,372],
 [4.27,367,344],[4.59,378,307],[5.02,415,261]
];
function nutPath(u){
 const dir=onPlum?1:-1;
 if(u<.95){
  const q=clamp((u-.12)/.74),launch=smooth(q),hop=sin(PI*q);
  return {x:1321+107*launch,y:622+52*launch-33*hop,foot:620+48*launch,
   facing:q>0?dir:-1,hop,pounce:bellCurve((u-.11)/.08),climb:0}
 }
 if(u<climbRoute[0][0])return null;
 const [px,py]=posed(J.plum,415,261);
 if(u>=5.02)return {x:px,y:py,foot:534,facing:1,climb:0,hop:0,pounce:bellCurve((u-5.07)/.081)};
 const i=climbRoute.findIndex(p=>p[0]>u),[a,x0,y0]=climbRoute[i-1],[b,x1,y1]=climbRoute[i];
 const f=(u-a)/(b-a),q=.28*f+.72*smooth(f),leap=sin(PI*f),fall=1-smooth((u-2.53)/.43);
 const x=x0+(x1-x0)*q+(px-415)*smooth((u-4.6)/.42);
 const y=y0+(y1-y0)*q-(i===3?13:3)*leap+(py-261)*smooth((u-4.6)/.42);
 const climb=smooth((u-2.24)/.42)*(1-smooth((u-4.65)/.37));
 // 相邻两段共享拐点处的朝向，转过树干的弯处时头尾不跳帧。
 const angle=j=>Math.atan2(climbRoute[j][2]-climbRoute[j-1][2],climbRoute[j][1]-climbRoute[j-1][1]);
 const center=angle(i),before=i>1?angle(i-1):center,after=i+1<climbRoute.length?angle(i+1):center;
 const slope=center+.5*(before-center)*(1-smooth(f*2))+.5*(after-center)*smooth(2*f-1);
 return {x,y,foot:534+28*fall,facing:dir,hop:leap,pounce:0,climb,slope}
}
function drawClimber(g,T,p){
 const reach=p.hop,run=sin(T*18),dir=p.facing;
 // 在树皮上四足交替抓握，尾部反向跟随躯干的倾角。
 g.rotate(p.slope+(dir<0?PI:0));
 g.scale(2.2,2.2*dir);g.translate(0,-3);
 g.save();g.translate(-6,0);g.rotate(-.97+.22*reach+.09*sin(T*6));
 g.drawImage(brushTail,-13,-18);g.restore();
 for(const i of [-1,1]){
  g.fillStyle=fur.d;g.fillRect(-8+2*run*i,4*i-2,5,4);
  g.fillStyle=fur.y;g.fillRect(4+3*reach-i*run,4*i-1,5,3)
 }
 g.drawImage(haunch,-11,-5);
 g.save();g.rotate(PI/2);g.drawImage(chest,-6,-7-3*reach);g.restore();
 g.save();g.translate(8+3*reach,0);g.rotate(.21*run);g.drawImage(faceFur,-5,-8);g.restore()
}
function squirrel(T){
 const elapsed=clamp(time-journeyAt,0,journeyTime);
 const u=onPlum?elapsed:journeyTime-elapsed;
 const p=nutPose=nutPath(u);
 if(!p)return;
 const g=nutG;
 g.clearRect(0,0,144,144);g.save();g.imageSmoothingEnabled=false;
 g.translate(72,72);
 const {facing,hop,pounce,climb}=p;
 // 蹬上树干时从后足过渡到四爪之间的支点。
 g.translate(0,climb>.55?-18*(1-smooth((climb-.55)/.45)):0);
 if(climb>.55){drawClimber(g,T,p);g.restore();return}
 const sniff=quiet?0:bellCurve((T%5.4-2.38)/.37);
 const eating=onPlum&&u>=5&&time-journeyAt<journeyTime+1.85;
 g.globalAlpha=.39*(1-.87*hop);g.fillStyle='#374172';
 g.beginPath();g.ellipse(0,1,21,4,0,0,PI*2);g.fill();
 g.globalAlpha=1;g.scale(facing*2.35,2.35);
 g.save();g.translate(-4,-3);g.rotate(.12+.14*sin(T*2.7)+.26*sniff-.46*hop);
 g.drawImage(brushTail,-13,-18);g.restore();
 g.drawImage(haunch,-9,-10);
 g.save();g.rotate(.42*hop+.15*sniff+.21*pounce-.31*climb);
 g.translate(0,.44*sin(T*3.4)+1.54*pounce);g.drawImage(chest,-6,-14);
 g.save();g.translate(3,-13+1.45*sniff+(eating?.61*sin(T*19):0));g.rotate(.19*sniff-.15*hop+.09*sin(T*2.2));
 g.drawImage(faceFur,-6,-10);
 if(!quiet&&T%3.77>3.62){g.fillStyle=fur.o;g.fillRect(1,-4,3,2);g.fillStyle=fur.k;g.fillRect(1,-3,3,1)}
 g.restore();
 if(onPlum&&(u>1.5&&u<2.55||eating)){
  g.fillStyle='#8f1737';g.fillRect(5,-12,4,4);
  g.fillStyle='#f82838';g.fillRect(5,-12,3,3);
  g.fillStyle='#ffe2a1';g.fillRect(6,-12,1,1)
 }
 g.restore();g.restore()
}

const sunriseLength=7.06;
let runAt=-40,score5=0,solarPattern;
const story5=()=>age<0?-1:age<duration5?1.05*age/duration5:age-duration5+1.05;
function solsticeLens(){
 if(quiet||rain||age<0||done)return 0;
 const u=story5();
 return .036*smooth(u/1.08)*(1-smooth((u-1.08)/.51))-.007*bellCurve((u-1.64)/.23)+.022*bellCurve((u-3.83)/.91)
}
function beginSolstice(){
 runAt=time+duration5+.96;score5=waterBeat=0;clearRoute();
 if(quiet)return;
 tone(261.63,.01,.132,2.2,0,523.25,.28);
 rustle(1850,.99,.116,.12,-.18);
}
const solsticeScore=[
 [1.05,130.81,.199,5],[1.09,523,.101,3.8],[1.2,783.99,.052,2.8],
 [1.39,987.77,.053,2.3],[1.64,1318.51,.045,2.4],[1.9,1568,.041,2.2],
 [2.13,196,.094,3.2],[2.37,392,.093,2.1],[2.73,493.88,.112,2.2],
 [3.07,587.33,.087,2.2],[3.43,783.99,.076,2.61],[3.7,880,.072,2.91],
 [3.99,146.83,.166,4.51],[4.18,293.66,.118,4.5],[4.25,440,.072,4.15],[4.47,659.25,.05,3.45],
 [4.97,1174.66,.053,3.88],[5.36,392,.12,4],[5.6,523,.09,4.1],[5.91,784,.06,4.2],[6.17,1046,.047,4.05]
];
function solsticeSounds(){
 if(rain||quiet||age<0)return;
 const u=story5();
 while(score5<solsticeScore.length&&solsticeScore[score5][0]<=u){
  const [at,hz,vol,len]=solsticeScore[score5++];
  note(hz,0,vol,len,.62*sin(.88*at-.51));
  if(score5===1){rustle(158,2.48,.34);rustle(2600,1.43,.134,0,-.55)}
  if(score5===13){
   rustle(183,4.2,.39);rustle(1235,2.37,.126,.13);
   tone(196,.02,.23,4.9,.12,392,.67);tone(392,.02,.077,3.89,.17,784,.66)
  }
 }
 waterNotes()
}
function braid(g,x,y,r,a=0,col='#bd6121',stroke=1.23){
 g.save();g.translate(x,y);g.rotate(a);g.beginPath();
 for(let i=0;i<33;i++){
  const q=i/32,s=r*(1-q*.95),u=q*2.82*PI;
  g.lineTo(s*cos(u),s*sin(u))
 }
 g.strokeStyle=col;g.lineWidth=stroke;g.stroke();g.restore()
}
function burnish(x,y,rx,ry,alpha,heat='#ffc044'){
 if(alpha<.004||rx<=0||ry<=0)return;
 c.save();c.translate(x,y);c.scale(1,ry/rx);c.globalCompositeOperation='screen';
 glow(0,0,rx,alpha,heat);c.restore()
}
function makeSolarPattern(){
 return sprite(840,840,g=>{
  g.translate(420,420);g.lineCap='round';g.lineJoin='round';
  const trace=(w,col,alpha)=>{g.globalAlpha=alpha;g.strokeStyle=col;g.lineWidth=w;g.stroke()};
  for(const [r,w,a] of [[107,4,.91],[120,2,.88],[125,1,.93],[238,1.6,.79],[246,2.8,.82],[318,1.2,.54]]){
   g.beginPath();g.arc(0,0,r,0,PI*2);trace(w,'#ffdd77',a)
  }
  for(let i=0;i<165;i++){
   g.rotate(2*PI/165);const f=i%33-16,n=cos(f*PI/16.5);
   g.beginPath();g.moveTo(0,-129);
   g.lineTo(0,-(196+34*n+11*cos(f*.553)));
   trace(i%3?1.24:2.3,i%4?'#ffc04c':'#fffab7',.42);
   g.beginPath();g.moveTo(0,-254);
   g.lineTo(0,-(281+(i%3===0?51:34)*rng(i+6)));
   trace(1.66,'#ffec93',.62);
   if(i%3===0){
    g.beginPath();g.arc(0,-243,i%11?3.74:6.77,0,2*PI);
    g.globalAlpha=.98;g.fillStyle='#fffbd2';g.fill()
   }
  }
  for(let i=0;i<5;i++){
   g.rotate(2*PI/5);
   g.beginPath();g.moveTo(0,-108);g.bezierCurveTo(-233,-168,-154,-387,0,-337);
   g.bezierCurveTo(154,-387,233,-168,0,-108);
   trace(4.2,'#ffc451',.86);trace(1.6,'#fffed5',.97);
   for(let dir of [1,-1]){
    g.save();g.scale(dir,1);
    g.beginPath();g.moveTo(0,-128);g.bezierCurveTo(193,-193,125,-357,0,-323);
    trace(1.7,'#ffe18a',.91);
    g.globalAlpha=.89;braid(g,52,-287,27,-1.3,'#fff3b0',2.5);
    g.beginPath();g.moveTo(109,-144);g.quadraticCurveTo(164,-180,178,-238);
    g.quadraticCurveTo(130,-235,109,-144);trace(2.78,'#ffdc65',.91);
    g.restore()
   }
   g.beginPath();g.moveTo(0,-272);g.quadraticCurveTo(-28,-309,0,-376);g.quadraticCurveTo(28,-309,0,-272);
   trace(2.1,'#fff7aa',.93);
   g.beginPath();g.arc(0,-387,4,0,2*PI);g.fillStyle='#ffeda1';g.fill()
  }
 })
}

function dawnSky(g,T,t){
 if(t<.15)return;
 const f=quiet?1:story5(),climb=smooth((t-.35)/.4);
 const surge=quiet?0:bellCurve((f-4.51)/.82);
 const glowUp=quiet?.43:surge+.42*smooth((t-.49)/.22);
 const anchorX=844,anchorY=421;
 if(!solarPattern)solarPattern=makeSolarPattern();
 // 光轮在岭后升起，山脊和前景另外照明。朝阳永远不会盖住骑羊人与树干。
 g.save();
 const ridge=new Path2D('M0 0H1672V360L1445 386L1290 394L1188 392L1153 371L1109 407L1064 379L1025 409L989 393L938 413L903 405L877 427L843 439L807 421L750 413L690 399L674 414L619 395L549 411L460 395L329 385L130 371L0 384Z');
 g.clip(ridge);
 const v=g.createRadialGradient(anchorX,anchorY,33,anchorX,anchorY,738);
 v.addColorStop(0,'#fff5acfd');v.addColorStop(.12,'#ffcd72dc');v.addColorStop(.35,'#ff7a4b78');v.addColorStop(.66,'#db186e48');v.addColorStop(1,'#601a7400');
 g.globalCompositeOperation='screen';g.fillStyle=v;g.globalAlpha=clamp(glowUp);
 g.fillRect(40,0,1600,535);
 g.translate(anchorX,anchorY+94*(1-climb));
 const intensity=.57*climb+.39*surge;
 for(let i=0;i<102;i++){
  const a=PI*(1.024+i*.94/102)+.0052*sin(T*.56+i*3.1),width=(i%4?.003:.009)+.036*rng(i+22);
  const radius=(271+635*rng(i+35))*(.46+.65*climb+.21*surge);
  g.save();g.rotate(a);
  const shine=g.createLinearGradient(0,0,radius,0);
  shine.addColorStop(0,'#fffbd2');shine.addColorStop(.26,'#ffd16797');shine.addColorStop(.71,'#ff98603a');shine.addColorStop(1,'#ff847500');
  g.globalAlpha=clamp(.128*intensity+.195*surge)*(.47+.48*rng(i+74))*(.88+.1*cos(i+T*1.96));
  g.fillStyle=shine;g.beginPath();g.moveTo(0,0);g.lineTo(radius,-radius*width*.52);g.lineTo(radius,radius*width*.52);g.fill();g.restore()
 }
 if(intensity>.002){
  g.save();g.rotate((1-climb)*-.63+.011*sin(T*.25));
  const r=60+144*climb+103*surge;
  g.globalAlpha=clamp(intensity);g.drawImage(solarPattern,-r,-r,2*r,2*r);g.restore()
 }
 g.restore();
 // 暖光沿雪岭升高，向左右消退；日出时有一线折射落在湖面。
 g.save();g.globalCompositeOperation='screen';
 g.translate(anchorX,anchorY+6);g.scale(1,.128);
 const q=g.createRadialGradient(0,0,1,0,0,603);
 q.addColorStop(0,'#ffffe1');q.addColorStop(.19,'#ffdd77af');q.addColorStop(1,'#ff793300');
 g.fillStyle=q;g.globalAlpha=clamp((.1*climb+surge*.59));g.fillRect(-644,-644,1288,1288);
 g.restore()
}
function giltStroke(stem,start,lifetime,size,tip=false){
 if(start<0||start>lifetime*1.32)return;
 const pass=start/lifetime;
 c.save();c.lineCap='round';c.lineJoin='round';
 const n=(stem.length-1);
 for(let j=1;j<=n;j++){
  const u=(j-1)/n,v=j/n;
  if(pass<u)break;
  const a=stem[j-1],b=stem[j],k=clamp((pass-u)/(v-u));
  const px=a[0]+(b[0]-a[0])*k,py=a[1]+(b[1]-a[1])*k;
  const light=clamp(1-(pass-v)*1.41)*smooth((1.32-pass)/.41);
  inkLine([a,[px,py]],size*3.11,'#ff6c14',.42*light);
  inkLine([a,[px,py]],size,'#ffeb79',.84*light);
  inkLine([[a[0],a[1]-1],[px,py-1]],size*.42,'#fffdea',light);
  if(k<1||j===n&&tip){
   glow(px,py,size*8,light*.53,'#ffdb43');spark(px,py,size*1.9,light)
  }
 }
 c.restore()
}
const bloomPositions=[
 [930,286,33],[991,264,18],[1042,297,10],[853,267,27],[827,236,19],[906,198,18],
 [815,156,29],[771,130,20],[704,200,29],[638,162,26],[589,116,26],[576,158,21],
 [534,188,30],[476,148,25],[428,126,19],[371,170,26],[339,196,26],[284,215,27],
 [208,285,20],[159,306,13],[441,449,19],[399,422,12],[478,432,15],[496,290,17]
];
function bloomingCrown(u){
 if(u<-.015||u>3.2||quiet)return;
 const [bx,by]=bud;
 const pulse=bellCurve((u-.227)/.264);
 if(u>0&&u<1.21){
  const s=1-exp(-u*5),r=41+124*s;
  burnish(bx,by,r,r,pulse*.94);
  if(!solarPattern)solarPattern=makeSolarPattern();
  c.save();c.globalCompositeOperation='screen';c.translate(bx,by);
  c.rotate(.72*s-.62);c.globalAlpha=(1-smooth((u-.34)/.84))*.88;
  c.drawImage(solarPattern,-r,-r,2*r,2*r);c.restore();
  icePlum(bx,by,23+14*pulse,.92*pulse)
 }
 const root=[...paths5[site5],[390,319],[386,354],[374,395],[349,432],[309,471],[331,520]];
 giltStroke(root,u,1.56,3.4);
 const routes=[
  [[565,273],[523,255],[472,224],[424,214],[391,200],[336,209],[281,204],[235,190]],
  [[666,247],[652,212],[626,164],[663,139],[705,114]],
  [[413,308],[375,273],[310,284],[274,320],[216,320],[170,293]],
  [[764,267],[773,238],[816,212],[859,204],[916,187],[971,203]],
  [[346,434],[376,450],[402,465],[452,450],[505,415]]
 ];
 for(const item of routes){
  const d=hypot(item[0][0]-bx,item[0][1]-by);
  giltStroke(item,u-d*.00181,.92,2.12,true)
 }
 // 每一朵从原枝上的花心展开。接近镜头时先展开外轮，再露出金蕊。
 for(const [i,[x,y,r]] of bloomPositions.entries()){
  const delay=hypot((x-bx)*.96,(y-by)*1.23)*.00258;
  const p=(u-delay)/.94;
  if(p<=0||p>=1)continue;
  const s=smooth(p/.48),a=1-smooth((p-.49)/.51),tilt=sin(i*3.7);
  const f=s*(1+.19*sin(p*6));
  burnish(x,y,2.57*r,2.34*r,.61*sin(p*PI),'#ff9128');
  icePlum(x,y,(r+7)*f,tilt*(1.31-s),a);
  for(let j=0;j<5;j++){
   const k=j*.4*PI+i;
   spark(x+cos(k)*s*r*1.16,y+sin(k)*s*r*1.16,2.1+2*(j%2),a*s*.9)
  }
 }
}
function dawnPetals(g,T,t){
 if(quiet||t<.12||t>=1&&story5()>8.9)return;
 const u=story5();
 g.save();
 for(let i=0;i<213;i++){
  const [sx,sy]=bloomPositions[i%bloomPositions.length];
  const d=hypot(sx-bud[0],sy-bud[1]);
  const start=1.19+.0022*d+.54*rng(i+13)+1.38*Math.pow(rng(i+26),3);
  const depth=1.13+1.07*rng(i+2),near=rng(i+81)>.9;
  const stage=(u-start)/(3.52+1.047*rng(i)*depth);
  if(stage<0||stage>1)continue;
  // 先掠过枝梢，再顺风从画卷内侧越过镜头。重瓣比小瓣下坠更快。
  const x=stageX(sx,sy)+stage*(381+579*rng(i+5))+
   158*sin(1.66*PI*stage+i*.77)*stage+105*sin(PI*stage)*cos(i*3.71+3*stage);
  const y=stageY(sy)+stage*stage*(440+342*rng(i+142))-157*sin(PI*stage)*rng(i+35)+51*sin(i+stage*10)*stage;
  const a=smooth(stage/.08)*smooth((1-stage)/.22)*smooth((747-y)/105)*smooth((y-21)/96)*smooth(Math.min(x,W-x)/124);
  if(a<.01)continue;
  g.save();g.translate(x,y);g.rotate(1.75*sin(7.67*stage+i)+stage*(13+i%8));
  const r=(near?7.85:3.15)*depth*(.45+1.21*stage);
  g.scale(r,r*(.17+.83*Math.abs(cos(10*stage+i*2.32))));
  g.fillStyle=i%5?'#b8113c':'#ed6b34';g.globalAlpha=a*(near?.86:.96);
  g.beginPath();g.moveTo(1,0);g.bezierCurveTo(.05,-1.37,-1.73,-.51,-.86,-.07);g.bezierCurveTo(-1.43,.71,.21,.85,1,0);g.fill();
  g.fillStyle=i%5?'#fe5365':'#ffc575';g.beginPath();
  g.moveTo(.88,-.07);g.quadraticCurveTo(-.54,-.85,-1,-.28);g.quadraticCurveTo(-.26,.23,.88,-.07);g.fill();
  g.fillStyle='#ffd19b';g.fillRect(-.79,-.49,.45,.15);g.restore()
 }
 g.restore()
}

function iceEmbroidery(t,T){
 if(t<.55)return;
 const woven=smooth((t-.55)/.39),rush=quiet?0:bellCurve((story5()-4.98)/.58);
 c.save();iceArea();
 burnish(807,577,359,88,.32*rush);
 const f=1-smooth((t-.85)/.15)*.26,dip=quiet?0:2.15*sin(T*1.53);
 // 冰下的折枝按左右交替的方向生长，光纹跟随远近改变枝条和花朵的尺度。
 for(let i=0;i<3;i++){
  const p=clamp((woven-.118*i)*1.32);if(!p)continue;
  const center=725+55*(i%2),half=232+21*i,y=534+i*64;
  let old=null;
  for(let j=0;j<=124*p;j++){
   const u=j/124,flow=Math.abs(u*2-1),alpha=smooth((p-u)*16)*smooth((1-flow)*5)*f;
   const lobe=sin(PI*4*u+i),x=center+(u*2-1)*half*(i===1?-1:1);
   const v=y+16*lobe+5*sin(PI*8*u)+dip+.66*cos(j*3.7+T*3.47);
   if(old){
    inkLine([old,[x,v]],2.78,'#ad4823',.53*alpha);
    inkLine([[old[0],old[1]-1.1],[x,v-1.1]],1.31,'#fff2a0',.94*alpha)
   }
   old=[x,v];
   if(j%25===11){
    const r=12+4.47*i+3.46*cos(i+12*u);
    c.save();c.translate(x,v-5);c.scale(1,.58);icePlum(0,0,r,.61*i,.92*alpha);c.restore();
    if(alpha>.41)spark(x,v-6,4,.42*alpha*(.68+.32*cos(3.38*T+j)))
   }else if(j%6===1){
    c.save();c.translate(x,v);c.rotate(.51*Math.sign(cos(j*4+i)));
    c.globalAlpha=.88*alpha;c.fillStyle=j%2?'#ffe57c':'#f1c55a';c.beginPath();c.ellipse(0,-1,6.8,1.78,0,0,PI*2);c.fill();c.restore()
   }
  }
 }
 for(let i=0;i<87;i++){
  const p=rng(i+292),x=831+((i%7)-3)*23*p+15*sin(i*7.2+T*1.27);
  const a=(.53+.33*sin(i+4*T))*woven;
  dot(x,500+p*169,1+rng(i+36)*3,a,'#ffffc8')
 }
 c.restore()
}
function solsticeFX(t,T){
 lakeBloom(t,T);
 if(age<0)return;
 iceEmbroidery(t,T);
 drawFrost(traces);
 if(quiet)return;
 const p=story5();
 bloomingCrown(p-1.05);

 // 余晖从山口沿冰湖推向镜头。保留近岸和骑者的暗部，不做整屏闪白。
 if(p>3.26&&p<6.21){
  const f=bellCurve((p-4.66)/.62);
  burnish(845,371,377,107,f*.48,'#ffab36');
  burnish(842,377,249,68,f*.44,'#ffdc87');
  burnish(842,505+92*smooth((p-4.2)/1.26),73,82,f*.52,'#ffe792');
  for(let i=0;i<33;i++){
   const q=(p-3.26)/2.95-rng(i+52)*.52;
   if(q<0||q>.53)continue;
   const a=q/.53,x=838+(rng(i+77)-.5)*(366+572*a),y=508-126*a-204*rng(i)*sin(a*PI);
   spark(x,y,6*(1-a),sin(PI*a)*.82)
  }
 }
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
 const g=cranes;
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
 // 一队白鹤从亭后飞越山口，和常驻双鹤共用远景层，在梅枝的空隙间显露。
 for(const e of events){
  if(e.kind!=='flock')continue;
  g.save();
  for(let j=0;j<7;j++){
   const u=(time-e.at-.22*j)/4.36;
   if(u<=0||u>=1)continue;
   const mt=sin(PI*u),bank=cos(PI*u),pair=j%2===1;
   const x=1174-824*u,y=426-74*u-(pair?129:77)*mt-9*j+5*sin(j+u*PI*3);
   const scale=(.32+.354*mt)*(1-.041*j);
   const flap=sin(12.53*T+2.32*j+.4*sin(T*1.73));
   const beat=.31+flap*(.48+.54*bank*bank);
   g.globalAlpha=.94*smooth(u/.14)*smooth((1-u)/.19);
   bird({x,y,scale,beat,heading:-.94,lean:.085+.28*bank+.034*flap})
  }
  g.restore()
 }
 farBank(g,T,sceneTime());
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
 if(rain){windowScene(airG,t,idleTime());stillAirKey="";return}
 // 减少动态时固定同一层雪雨，仍响应换卷、染色、风向和雨势的主动操作。
 const key=quiet?[t].join('/'):'';
 if(key&&key===stillAirKey)return;
 stillAirKey=key;
 const T=idleTime(),g=airG;
 g.clearRect(0,0,W,H);g.save();
 g.translate(W,0);g.scale(-1,1);snowFall(g,T,t,true);dawnPetals(g,T,t)
 g.restore()
}
// 每一层按固定雨滴落速积分。近景掠过镜前，近雨在木窗与人物后方，远雨在城内形成轻雾。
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
   if(depth===2&&(x<496||x>1320)&&y<105)continue;
   const len=p.len*(1+.39*weather)*clamp((height-y)/48);
   g.moveTo(x,y);g.lineTo(x+len*wind,y+len)
  }
  g.stroke()
 }
 g.restore()
}

// 卷六。屋脊、拱桥、堤岸和水面使用一张连续的锦江地形。以 1804 × 872 为城内坐标，
// 远山以上不随转动移动。向下按离观察者的距离增加视差，没有单独拼接的前街。
const townW=1804,townH=872,ox=16,oy=77,sx=.945,sy=.864;
const townX=x=>ox+sx*x,townY=y=>oy+sy*y;
const riverPath=new Path2D('M777 556 Q782 449 864 449 Q949 451 958 553 L1038 560L1084 572L1086 594L1144 611L1217 689L1221 718L1271 754L1341 763L1505 871H327L321 746L405 702L458 685L464 659L528 666L578 640L628 593L704 557Z M1018 418L1095 398L1143 397L1157 403L1200 403L1162 426L1127 443L1082 467Z');
const moon=[1189,66],arcSpots=[[725,429],[796,397],[861,392],[923,401],[991,428]];
const tower=[[550,110],[550,143],[550,177],[550,211]];
const bankLights=[
 [235,582,52],[313,775,26],[415,443,39],[467,528,49],[516,515,22],[550,507,41],[593,469,23],
 [456,373,23],[728,377,31],[755,378,28],[987,385,26],[1080,307,23],[1159,507,27],
 [1190,528,42],[1221,469,27],[1248,550,19],[1277,581,36],[1356,515,31],[1411,484,18],
 [1586,314,52],[1564,254,30],[1604,614,33],[1645,641,58],[1505,813,48],[1118,369,26],
 [754,289,16],[397,247,15],[909,306,10],[1126,296,15],[1257,276,19],[773,207,32]
];
let townBase,townLight,townSurface,lanternGlow,townFade,banks,cityHand,cityBell,cityVase;
function prepareCity(city,person,brass,flowers,spools){
 // 独立的 CPU 透视投影同时服务 WebGL 与无加速环境。先清空前一卷留下的颜色。
 if(gl)gl.clear(gl.COLOR_BUFFER_BIT);else flat.clearRect(0,0,W,H);
 const resizeForStage=(source,w)=>sprite(w,Math.round(w*source.height/source.width),(g,a,b)=>{
  g.imageSmoothingQuality='high';g.drawImage(source,0,0,a,b)
 });
 cityHand=resizeForStage(person,568);cityBell=resizeForStage(brass,245);cityVase=resizeForStage(flowers,342);
 townSurface=sprite(townW,townH,()=>{}).getContext('2d',{alpha:false});
 townBase=sprite(townW,townH,g=>g.drawImage(city,0,0));
 townLight=sprite(townW,townH,g=>g.drawImage(city,0,0));
 lanternGlow=sprite(96,96,g=>{
  const light=g.createRadialGradient(48,48,1,48,48,48);
  light.addColorStop(0,'#fffbd7');light.addColorStop(.13,'#ffbf5cb9');
  light.addColorStop(.47,'#ff8d2e46');light.addColorStop(1,'#ffa23700');
  g.fillStyle=light;g.fillRect(0,0,96,96)
 });
 // 彩经与白经从河心分带。日常的湿瓦偏青，钟声传过时才显出暖色的檐边。
 const cold=townBase.getContext('2d'),warm=townLight.getContext('2d');
 const q=cold.getImageData(0,0,townW,townH),p=warm.getImageData(0,0,townW,townH),d=q.data,e=p.data;
 for(let y=0,j=0;y<townH;y++){
  const sky=1-smooth((y-69)/275),haze=bellCurve((y-236)/96);
  for(let x=0;x<townW;x++,j+=4){
   const r=d[j],g=d[j+1],b=d[j+2];
   const lamp=smooth((r-.84*b-26)/87),silence=(.37+.27*sin(x*.036+y*.004))*lamp;
   const edge=(x<320||x>1484)?smooth((320-Math.min(x,townW-x))/309):0;
   const shade=(1-.35*edge);
   d[j]=(r*(.78-silence)+4*haze)*shade;d[j+1]=(g*(.86-silence*.85)+4*haze)*shade;
   d[j+2]=(b*(.948-.36*silence)+8*haze)*shade;
   const warmth=sky*smooth((g-31)/174),shine=smooth((g-80)/120);
   e[j]=(r*1.13+lamp*44+warmth*62+16*haze+shine*5)*shade;
   e[j+1]=(g*1.04+lamp*32+warmth*27+5*haze)*shade;
   e[j+2]=(b*.955+lamp*7-warmth*13+5*haze)*shade
  }
 }
 cold.putImageData(q,0,0);warm.putImageData(p,0,0);
 const moonlight=warm.createRadialGradient(...moon,10,...moon,435);
 moonlight.addColorStop(0,'#fff9ca78');moonlight.addColorStop(.44,'#ffad7038');moonlight.addColorStop(1,'#ffa76900');
 warm.fillStyle=moonlight;warm.fillRect(680,0,1000,458);
 // 这些光色贴合窗洞和屋脊，船只、行人和水波仍单独绘制。
 banks=bankLights.map(([x,y,r])=>[x,y,r,hypot((x-865)*.8,(y-479)*1.32)]);
 townFade=sprite(W,H,g=>{
  const sides=g.createLinearGradient(0,0,W,0);
  for(const [u,k] of [[0,1],[.042,.96],[.148,.43],[.25,0],[.76,0],[.878,.54],[.962,.965],[1,1]])sides.addColorStop(u,'rgba(5,17,32,'+k+')');
  g.fillStyle=sides;g.fillRect(0,0,W,H);
  const fade=g.createLinearGradient(0,0,0,H);
  for(const [u,k] of [[0,1],[.056,1],[.083,.73],[.112,.14],[.136,.045],[.264,0],[.62,0],[.707,.17],[.767,.79],[.812,1],[1,1]])fade.addColorStop(u,'rgba(5,17,32,'+k+')');
  g.fillStyle=fade;g.fillRect(0,0,W,H);
  const dark=g.createLinearGradient(0,0,0,H);
  dark.addColorStop(0,'#05112000');dark.addColorStop(.48,'#05112000');dark.addColorStop(.77,'#051120fb');dark.addColorStop(1,'#051120');
  for(const x of [0,W]){
   g.save();g.translate(x,0);g.scale(x?-1:1,1);
   g.beginPath();g.moveTo(0,0);g.lineTo(202,0);g.lineTo(286,515);g.lineTo(126,758);g.lineTo(0,792);g.closePath();
   g.fillStyle=dark;g.fill();g.restore()
  }
 });
 prepareWindow(spools);prepareBrocade()
}
function lampSpot(g,x,y,r,a){
 if(a<.005)return;
 g.save();g.globalCompositeOperation='screen';g.globalAlpha=clamp(a);
 g.drawImage(lanternGlow,x-r,y-r,2*r,2*r);g.restore()
}
// 钟声穿城，先过拱桥，再照亮近处水阁，最后传到高塔与月下的山岭。
function illuminate(g,T,t){
 g.drawImage(townBase,0,0);
 if(t>.065){
  const u=smooth((t-.065)/.728),r=12+1164*u;
  if(u>=.997)g.drawImage(townLight,0,0);
  else{
   g.save();g.beginPath();g.arc(861,471,r,0,2*PI);g.clip();g.globalAlpha=.78+.22*smooth(u*6);
   g.drawImage(townLight,0,0);
   const f=g.createRadialGradient(861,471,0,861,471,r);
   f.addColorStop(0,'#ffa65300');f.addColorStop(.86,'#ffa65300');f.addColorStop(.96,'#ffcb6a1c');f.addColorStop(1,'#ffdd9b00');
   g.fillStyle=f;g.fillRect(0,0,townW,townH);g.restore()
  }
 }
 if(weather>.001){
  g.fillStyle='rgba(9,30,57,'+weather*.27+')';g.fillRect(0,0,townW,townH)
 }
 const wave=smooth((t-.065)/.728)*1164;
 for(const [i,[x,y,r,delay]] of banks.entries()){
  const pulse=quiet?0:bellCurve((delay-wave)/79)*smooth(t*8);
  const stir=bellCurve((time-streetAt-.14-i*.035)/.24);
  const strength=clamp(.18+.082*sin(T*2.7+i*11)+.56*smooth((wave-delay)/109)+.81*pulse+stir);
  lampSpot(g,x,y,r*(1.17+1.32*pulse+stir),lamp*strength)
 }
 if(lamp<.996){
  const dim=g.createLinearGradient(0,282,0,680);
  dim.addColorStop(0,'#01112600');dim.addColorStop(.62,'#0516378f');dim.addColorStop(1,'#061d3300');
  g.save();g.globalAlpha=1-lamp;g.fillStyle=dim;g.fillRect(0,0,1804,686);g.restore()
 }
 for(const [i,[x,y]] of tower.entries()){
  let k=quiet?0:bellCurve((age-2.67+.16*i)/.27)+bellCurve((time-stormAt-.14*i)/.23);
  lampSpot(g,x,y,42+k*57,.31+.1*sin(2*T+i*1.33)+.4*t+.58*k)
 }
}
function cloudPass(g,T,t){
 softClouds(g,T,true);
 g.save();
 const moonPhase=moonGlow();
 g.globalCompositeOperation='screen';
 const light=g.createRadialGradient(...moon,9,...moon,142+188*moonPhase);
 light.addColorStop(0,'#fffecdba');light.addColorStop(.24,'#ffe9ad48');light.addColorStop(1,'#76f6ff00');
 g.globalAlpha=.32+.25*t+.76*moonPhase;
 g.fillStyle=light;g.fillRect(814,0,728,448);
 g.globalCompositeOperation='source-over';
 for(let i=0;i<6;i++){
  g.globalAlpha=(.3+.07*sin(.73*T+i))*(i<2?1-.95*moonPhase:1);
  const x= [760,1060,215,1040,-22,558][i]+sin(.17*T+i*2.26)*182+(i===0?-215:i===1?194:0)*moonPhase;
  const y=[-9,11,143,212,238,249][i];
  g.drawImage(mistBand,x,y,720+i*37,105+i*3)
 }
 if(flash>.001){
  g.globalCompositeOperation='screen';g.globalAlpha=flash;
  const f=g.createRadialGradient(560,80,5,560,80,866);
  f.addColorStop(0,'#c6e1ff');f.addColorStop(1,'#619eff00');
  g.fillStyle=f;g.fillRect(0,0,1580,812)
 }
 g.restore()
}
function bridgeDeck(x){
 const a=Math.min(1,Math.abs(x-855)/190);
 return 400+Math.pow(a,1.57)*74
}
function crossing(g,T,j){
 const dir=j%2?1:-1,u=(T*(.039+.007*rng(j))+[.23,.59,.04,.74][j])%1;
 const x=665+394*(dir>0?u:1-u),step=sin(T*8.8+j*14),y=bridgeDeck(x);
 g.save();g.translate(x,y-Math.abs(step)*.54);
 g.globalAlpha=smooth(u*13)*smooth((1-u)*13);
 const k=.52+.09*rng(j+88);g.scale(dir*k,k);
 const line=(col,w,x0,y0,x1,y1)=>{
  g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()
 };
 for(const h of [-1,1])line('#172536',3,h*2,-15,h*step*6,0);
 g.fillStyle='#162534';g.fillRect(-4,-28,8,9);
 g.fillStyle='#edbb97';g.fillRect(2,-26,3,4);
 g.fillStyle=['#1a444b','#a95028','#2e5477','#1f3340'][j];
 g.beginPath();g.moveTo(-4,-20);g.lineTo(4,-21);g.lineTo(10,-5);g.lineTo(-8,-5);g.fill();
 line('#f4c698',1,5,-35,5,-12);line('#102238',3,0,-19,5,-14);
 const color=['#f6b150','#bf1328','#e3e1bf','#a41d2a'][j];
 g.translate(4,-29);g.rotate(.094+.047*step);
 g.fillStyle='#192c47';g.beginPath();g.ellipse(0,1,19,3.2,0,0,2*PI);g.fill();
 g.fillStyle=color;g.beginPath();g.moveTo(-19,0);g.quadraticCurveTo(0,-22,19,0);g.fill();
 line('#fff2ac',1,-12,-5,0,-10);line('#462234',2,0,-10,0,-14);g.restore()
}
function lanternBridge(g,T,t){
 for(let j=0;j<4;j++)crossing(g,T,j);
 const shine=smooth((t-.14)/.32);
 for(const [i,[x,y]] of arcSpots.entries()){
  const q=Math.max(bellCurve((time-rainNotes[i])/.44),quiet?0:bellCurve((age-.8-i*.147)/.24));
  lampSpot(g,x,y,(i%4===0?41:20)+82*q,.34+.13*sin(T*3.47+i)+.53*shine+.8*q);
  if(i%4!==0){
   g.save();g.globalAlpha=clamp(.42+q+shine*.5);
   g.fillStyle='#ffcc69';g.fillRect(x-3,y-3,6,6);g.fillStyle='#fff8c6';g.fillRect(x-1,y-2,3,4);g.restore()
  }
 }
 if(shine>0||well>0){
  g.save();g.globalCompositeOperation='screen';g.lineWidth=1.7;
  for(let i=0;i<57;i++){
   const x=656+7*i,wake=quiet?0:bellCurve((x-651-413*(time-echoAt))*.025);
   g.globalAlpha=clamp(.4*shine+.8*wake);g.strokeStyle='#ffbc58';
   g.beginPath();g.moveTo(x,bridgeDeck(x)+18);g.lineTo(x+7,bridgeDeck(x+7)+18);g.stroke()
  }
  g.restore()
 }
}

// 仅在桥洞、河道内采样被风与雨折动的光。用原画的水色，岸边石墙和船身始终清晰。
function currentFlow(g,T,t){
 const mix=smooth((t-.13)/.55);
 g.save();g.clip(riverPath);
 const river=t>.53?townLight:townBase;
 g.globalAlpha=.71;
 for(let y=405;y<801;y+=3){
  const v=clamp((y-421)/334),a=T*2.14-y*.28,wx=.67*sin(y*.756+T*3.82)+1.09*sin(a)+.8*cos(y*.182+T*1.09);
  const k=(1+.9*weather)*(.24+.76*v),width=320+v*734;
  g.drawImage(river,866-width*.5+wx*k,y+(.98*sin(a)+.44*cos(y*.6-T*2.75))*k,width,3,866-width*.5,y,width,3)
 }
 g.globalCompositeOperation='screen';
 for(let i=0;i<225;i++){
  const u=rng(i+137),y=414+345*u,x=[496,585,676,743,788,876,958,1006,1071,1125,1172][i%11]+42*u*(rng(i+4)-.5)+7*sin(i+T*3.2);
  const a=sin(T*(1.3+rng(i))+.035*y+5*i);
  g.fillStyle=i%5===2?'#95fff0':'#ffcb68';g.globalAlpha=(.19+.13*a+.2*mix)*(.46+.5*rng(i));
  g.fillRect(Math.round(x),Math.round(y),2+Math.round((a+1)*10*u),1+i%2)
 }
 const moonlight=moonGlow();
 if(moonlight>.02){
  g.globalAlpha=.26*moonlight;
  for(let i=0;i<119;i++){
   const y=412+i*3,x=1111-i*1.42+8*sin(i*1.4+T*3.9),d=6+(.8+sin(T*3.77+i*.6)*.5)*i*.65;
   g.fillStyle=i%3?'#c9fbff':'#fff8c2';g.fillRect(x-d,y,2*d,2)
  }
 }
 g.restore()
}
function waterPatter(g,T,t){
 g.save();g.clip(riverPath);
 const count=quiet?22:124+Math.floor(84*weather),clk=quiet?.37:rainClock;
 g.lineWidth=1.2;
 for(let j=0;j<4;j++){
  g.beginPath();g.globalAlpha=(.11+.067*j)*(1+weather*.58);g.strokeStyle=j===2||j===3&&t>.3?dropsWarm:dropsCool;
  for(let i=j;i<count;i+=4){
   const x=421+886*rng(i+3023),y=409+346*rng(i+9);
   const z=.21+.85*smooth((y-369)/371),p=(clk*(.82+.79*rng(i))+rng(i+522))%1;
   if(p>.82)continue;
   const s=(1+14*p)*z;
   g.moveTo(x+s,y);g.ellipse(x,y,s,s*(.17+.08*z),0,.01,PI*(2-.58*p));
   if(p<.18){g.moveTo(x-1,y);g.lineTo(x-1.8,y-4.6*z);g.lineTo(x,y);g.lineTo(x+2,y-3*z)}
  }
  g.stroke()
 }
 for(const e of events){
  if(e.kind!=='tone')continue;
  const u=(time-e.at)/1.48;if(u<0||u>1)continue;
  const x=e.x,y=e.y,light=colors[e.i%3];
  for(let h=0;h<3;h++){
   const size=12+u*132-h*12;if(size<=0)continue;
   g.beginPath();g.ellipse(x,y,size,size*.214,0,0,2*PI);
   g.strokeStyle=h?light:'#fffbe2';g.lineWidth=2.35-h*.53;g.globalAlpha=.96*(1-u);g.stroke()
  }
  for(let i=0;i<9;i++){
   const k=clamp(u*2.7-rng(i)*.14);
   g.globalAlpha=1-k;g.fillStyle='#ffedac';
   g.fillRect(x+k*87*(rng(i+3)-.5),y-155*k*(1-k)*rng(i+20),2,2+4*(1-k))
  }
 }
 g.restore()
}
function sail(T,j){
 // 近船从月桥下转向左前方，沿对角线变大。岸边的三艘系泊船保留在系缆处。
 const p=(T*(j?.035:.043)+(j?.72:.39))%1;
 const u=j?1-p:p;
 const x=j?896+203*u:817-183*u+21*sin(u*5.1),y=493+249*u;
 return {x,y:y+1.6*sin(T*1.93+j),dir:-1,k:.28+.69*u,a:smooth(p*12)*smooth((1-p)*8)}
}

function skiff(g,T,j){
 const {x,y,dir,k,a}=sail(T,j),stroke=sin(2.3*T+j*4);
 g.save();
 g.clip(riverPath);g.translate(x,y);g.scale(k*dir,k);
 g.transform(.88,j?-.17:.165,0,1,0,0);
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

// 雨水沿瓦面交接处下落。近处可见一滴的伸长和断开，远处只保留成片的细线。
function roofDrips(g,T){
 const eaves=[[409,501,562,476,592],[1138,479,1251,510,572],[343,365,451,397,463],[468,410,598,449,500]];
 g.save();g.lineWidth=1.08;
 for(const [x1,y1,x2,y2,bottom] of eaves){
  g.beginPath();
  for(let j=0;j<29;j++){
   const f=rng(j+x1),u=((quiet?.44:rainClock)*(.97+.74*rng(j))+rng(j+y1))%1;
   const x=x1+f*(x2-x1),y=y1+f*(y2-y1),s=Math.max(0,u-.32)/.68,d=s*s*(bottom-y);
   g.moveTo(x+d*rainSlope(T)*.36,y+d);g.lineTo(x+d*rainSlope(T)*.36,y+d+(s>0?4+6*s:u*9))
  }
  g.strokeStyle='#b1d5e8';g.globalAlpha=.37+.22*weather;g.stroke()
 }
 g.restore()
}
function willowTips(g,T){
 g.save();g.lineJoin='round';g.lineCap='round';g.lineWidth=2;
 for(const [x,y,w,h] of [[322,502,103,128],[644,372,115,99],[1149,444,69,91],[1403,555,128,144],[1021,339,62,54],[1277,365,87,66]]){
  for(let i=0;i<27;i++){
   const u=rng(i+x),X=x+(u-.51)*w,Y=y+Math.abs(u-.5)*h*.57-9;
   const k=h*(.46+.57*rng(i+32)),d=(.63*rng(i+4)+.4)*k*(.034*sin(T*1.71+u*3+x)-.058*breeze-.159*gust-.045);
   g.strokeStyle=['#c3dc73','#5bae80','#103a37','#94cb79'][i%4];g.globalAlpha=[.38,.5,.67,.34][i%4];
   g.beginPath();g.moveTo(X,Y);
   g.bezierCurveTo(X+2,Y+k*.44,X+d*.41,Y+.83*k,X+d,Y+k);g.stroke();
   for(let j=1;j<7;j++){
    const v=.45+.088*j;
    g.fillStyle=g.strokeStyle;g.fillRect(X+d*v*v+1.1*sin(j+i),Y+k*v,1.5,2.5+j%3)
   }
  }
 }
 g.restore()
}
// 整个城景按相同的非线性景深转动。山与月留在原处，桥与穿桥的船坐标完全相连。
const townDepth=y=>smooth((y-113)/649);
function townLoc(x,y){
 const d=townDepth((y-oy)/sy),roll=sin(theta*1.34);
 return [x+theta*(-390*d+436*d*d),y-pitchView*285*d-roll*(x-836)*.174*d]
}
function cityProjection(g,image){
 if(!theta&&!pitchView){g.drawImage(image,ox,oy,townW*sx,townH*sy);return}
 // 按连续深度将河道和房屋一起投影。分带的上下边在共享坐标中计算，没有水岸的水平断缝。
 const step=6;
 for(let y=0;y<townH-1;y+=step){
  const y2=Math.min(y+step,townH),h=y2-y,Y=townY(y),bottom=townY(y2);
  const [x0,y0]=townLoc(ox,Y),[xr,yr]=townLoc(townX(townW),Y),[xb,yb]=townLoc(ox,bottom);
  g.save();g.transform((xr-x0)/townW,(yr-y0)/townW,(xb-x0)/h,(yb-y0)/h,x0,y0);
  g.drawImage(image,0,y,townW,h+.8,0,0,townW,h+.8);g.restore()
 }
}
const cityLayers=[
 illuminate,cloudPass,currentFlow,showBrocade,willowTips,lanternBridge,
 waterPatter,(g,T)=>skiff(g,T,1),(g,T)=>skiff(g,T,0),chrysLamps,
 roofDrips,(g,T,t)=>sheets(g,T,0,t)
];
function paintTown(t,T){
 if(!townSurface)return;
 const aspect=host?cv.parentElement.clientWidth/Math.max(1,cv.parentElement.clientHeight):W/H;
 const w=Math.min(3200,Math.max(W,Math.round(H*aspect))),h=Math.min(3800,Math.max(H,Math.round(W/aspect)));
 const key=[w,h,Math.round(t*135),Math.floor(T*32),Math.floor(theta*1555),Math.floor(pitchView*1693),
   Math.floor(weather*30),Math.floor(lamp*64),Math.floor(gust*60),Math.floor(moonGlow()*53),
   dye,quiet&&Math.round(time*15),rainNotes.join('/'),riverLamps.length,pathLight].join('|');
 if(key===skyKey)return;skyKey=key;
 if(skyScreen.width!==w)skyScreen.width=w;
 if(skyScreen.height!==h)skyScreen.height=h;
 const g=skyG;
 g.fillStyle='#051120';g.fillRect(0,0,w,h);
 g.save();g.translate(Math.floor((w-W)/2),Math.floor((h-H)/2));
 g.beginPath();g.rect(0,0,W,H);g.clip();
 const urban=townSurface;
 for(const paint of cityLayers){urban.save();paint(urban,T,t);urban.restore()}
 g.save();g.translate(0,oy);g.scale(1,-1);g.drawImage(townBase,0,0,townW,19,ox,-.6,townW*sx,oy+1);g.restore();
 cityProjection(g,urban.canvas);
 g.drawImage(townFade,0,0);
 g.restore()
}

// 楼窗都落在卷内同一块木台上。窗棂以铰链为轴开启，花瓶压住锦边，
// 人物的手腕靠着槛面。落雨只在敞开的窗外。
let woodenWing,windowFoot,windowDeck,lintel,threadTray;
const paneLayers=[silkBase,lattice,windBell,windowSill,silkThreads,vaseFlowers,watcher];
const bellAnchor=[364,130],ladyLeft=1128,ladyBase=742,ladyHeight=315;
const threads=[485,553,621];
function strokeWood(g,pts,w,col){
 g.lineWidth=w;g.strokeStyle=col;g.beginPath();for(const a of pts)g.lineTo(...a);g.stroke()
}
function grain(g,x,y,w,h,horizontal=false){
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);
 if(horizontal){g.transform(0,1,1,0,0,0);[w,h]=[h,w]}
 const f=g.createLinearGradient(0,0,w,0);
 for(const [p,col] of [[0,'#170e1e'],[.05,'#58302b'],[.12,'#8c442d'],[.23,'#673024'],[.41,'#371923'],[.61,'#2b1621'],[.78,'#4a1c1f'],[.87,'#793427'],[.943,'#c67a40'],[.968,'#f4b766'],[1,'#351728']])f.addColorStop(p,col);
 g.fillStyle=f;g.fillRect(0,0,w,h);
 for(let i=0;i<Math.ceil(h*w/142);i++){
  g.fillStyle=i%4?'#180e1876':'#ffbc662c';
  const ry=Math.floor(rng(i+37)*h),rx=Math.floor(rng(i+71)*w);
  g.fillRect(rx,ry,1+Number(i%12===0),Math.round(rng(i+44)*103)+6)
 }
 g.restore()
}
function gilded(g,pts,thick){
 for(const [r,k,y] of [[thick+3,'#0b101d',2],[thick+1,'#2d1219',0],[thick-1,'#813826',0],[1.4,'#dc9c56',-.5]]){
  strokeWood(g,pts.map(([x,v])=>[x,v+y]),r,k)
 }
}
function makeWing(){
 return sprite(160,620,g=>{
  g.fillStyle='#160f20a3';g.fillRect(2,4,153,613);
  g.lineJoin='round';
  // 冰裂纹格心，两头为回纹木裙。暗边和内沿受光分开画。
  for(const [x,w] of [[1,21],[136,24],[29,7],[120,7]])grain(g,x,0,w,620);
  for(const [y,h] of [[0,27],[74,11],[540,13],[594,26]])grain(g,0,y,160,h,true);
  for(const y of [40,568]){
   for(let x=23;x<130;x+=37){
    gilded(g,[[x,y+18],[x,y],[x+28,y],[x+28,y+20],[x+9,y+20],[x+9,y+8],[x+18,y+8]],4)
   }
  }
  const rail=(pts,w)=>gilded(g,pts,w);
  for(const v of [95,248,401]){
   const half=v+65;
   for(let s of [1,-1]){
    const h=n=>80+n*s;
    rail([[h(46),v],[h(16),v],[h(16),v+20],[h(34),v+20],[h(34),v+8]],4);
    rail([[h(46),half],[80,half-46],[h(-46),half],[80,half+46],[h(46),half]],5);
    rail([[80,half],[h(28),half-28]],4);
    rail([[h(41),v+140],[h(13),v+140],[h(13),v+116],[h(35),v+116],[h(35),v+128]],4)
   }
   rail([[80,v-9],[80,half-44]],4);rail([[80,half+44],[80,v+148]],4);
   rail([[52,half+28],[80,half],[108,half+28]],4);
   g.fillStyle='#e2aa57';g.fillRect(75,half-5,10,10);
   g.fillStyle='#6c3022';g.fillRect(77,half-3,6,6)
  }
  for(const y of [89,496]){
   g.fillStyle='#251822';g.fillRect(1,y,24,36);
   grain(g,0,y,19,31);g.fillStyle='#d39858';g.fillRect(1,y+6,18,2);g.fillRect(1,y+24,18,2)
  }
  const shade=g.createLinearGradient(0,0,0,620);
  shade.addColorStop(0,'#06152be5');shade.addColorStop(.3,'#03122b3c');shade.addColorStop(.86,'#030a1c39');shade.addColorStop(1,'#54221524');
  g.fillStyle=shade;g.fillRect(0,0,160,620)
 })
}
function makeLintel(){
 return sprite(260,173,g=>{
  g.beginPath();g.moveTo(5,5);g.lineTo(250,5);g.lineTo(250,19);
  g.bezierCurveTo(106,26,81,49,42,148);g.lineTo(6,168);g.closePath();
  g.fillStyle='#200f1cbd';g.fill();
  grain(g,7,3,238,15,true);grain(g,219,0,20,27);grain(g,18,17,176,12,true);
  gilded(g,[[21,163],[49,129],[49,107],[83,107],[83,70],[117,70],[117,44],[159,44],[159,32],[215,32],[223,16]],7);
  gilded(g,[[26,121],[30,86],[65,86],[65,55],[98,55],[98,33],[136,33]],5);
  for(const [x,y,r] of [[43,55,21],[131,26,9],[25,110,7]]){
   g.save();g.translate(x,y);
   for(let i=0;i<8;i++){
    g.rotate(PI/4);
    g.beginPath();g.ellipse(0,-r*.625,r*.182,r*.42,0,0,PI*2);g.fillStyle='#763a2b';g.fill();g.lineWidth=1.48;g.strokeStyle='#e4ab61';g.stroke()
   }
   g.fillStyle='#efa854';g.fillRect(-3,-3,6,6);g.restore()
  }
 })
}
function prepareWindow(spools){
 woodenWing=makeWing();lintel=makeLintel();
 windowFoot=sprite(W,H,g=>{
  // 压在窗槛下的暗木沿，左右收进卷杆，转动时也不露出底色。
  g.fillStyle='#241522';g.beginPath();g.moveTo(180,643);g.lineTo(1492,643);g.lineTo(1535,743);g.lineTo(137,743);g.closePath();g.fill();
  frameOnSilk(g,836,back(),front,rearHalf(),frontHalf,1,0);
 });
 windowDeck=sprite(W,117,g=>{
  // 槛面上的木纹线汇向城河的消失点。面板在画轴上面，底部仍留出锦边。
  g.beginPath();g.moveTo(238,12);g.lineTo(1434,12);g.lineTo(1493,87);g.lineTo(1493,99);g.lineTo(179,99);g.lineTo(179,87);g.closePath();g.clip();
  const top=g.createLinearGradient(0,13,0,97);
  for(const [v,color] of [[0,'#dda360'],[.023,'#743424'],[.065,'#391d23'],[.094,'#c86a36'],[.15,'#693022'],[.44,'#311726'],[.48,'#ffe3a2'],[.51,'#431927'],[.74,'#271422'],[.9,'#140e1c'],[1,'#662823']])top.addColorStop(v,color);
  g.fillStyle=top;g.fillRect(140,0,1402,110);
  const shine=g.createLinearGradient(216,0,1456,0);
  for(const [v,c] of [[0,'#130f20cc'],[.19,'#ffa64567'],[.27,'#ffaa4308'],[.59,'#6895ac47'],[.77,'#f99c3539'],[1,'#140d22de']])shine.addColorStop(v,c);
  g.fillStyle=shine;g.fillRect(169,13,1334,40);
  for(let i=0;i<1400;i++){
   g.fillStyle=i%5?'#2d101e5e':'#ffc4714c';
   g.fillRect(155+1322*rng(i+77),15+35*rng(i+111),rng(i+117)*88,1)
  }
  grain(g,149,54,1380,11,true);grain(g,149,89,1380,9,true);
  for(let x=100;x<1512;x+=44){
   strokeWood(g,[[x,84],[x,69],[x+32,69],[x+32,83],[x+9,83],[x+9,74],[x+22,74],[x+22,79]],1.34,'#a96337');
   g.fillStyle='#d49751';g.fillRect(x+36,74,3,3)
  }
 });
 threadTray=threads.map((x,i)=>makeSilk(spools,i));
}
function galleryPlane(g,foot,floor=false){
 const yaw=theta*1.37,pitch=Math.asin(.36)+pitchView*1.4;
 const co=cos(yaw),si=sin(yaw),sa=sin(pitch),ca=cos(pitch);
 const z=(foot-617)/.36,cy=617+co*z*sa-1150*theta*theta-335*Math.max(pitchView,0);
 g.save();g.translate(836+si*z,cy);
 g.transform(co,-si*sa,floor?si/.36:0,floor?co*sa/.36:ca/.9329523,0,0);
 g.translate(-836,-foot)
}
function silkBase(g){
 galleryPlane(g,617,true);g.drawImage(windowFoot,0,0);g.restore()
}
const openPane=t=>smooth((t-.04)/.43);
function lattice(g,T,t){
 const opening=openPane(t);
 for(const side of [-1,1]){
  const left=side===-1,x=left?213:1459;
  galleryPlane(g,681);g.translate(x,675);g.scale(-side,1);
  const w=117-43*opening+(left?-1:1)*sin(theta*1.37)*125;
  const foreshorten=.095+.044*opening;
  // 横档与袍袖后方的窗柱独立，远边上抬，向窗内敞开。
  g.save();g.transform(w/160,-foreshorten*431/160,0,1,0,0);
  for(let i=0;i<40;i++){
   const k=i/40,h=573*(1-foreshorten*k);
   g.drawImage(woodenWing,4*i,0,4,620,4*i,-h,4.9,h)
  }
  g.restore();
  g.drawImage(lintel,-3,-573,left?209:188,left?148:133);
  g.restore()
 }
}
function windowSill(g,T){
 galleryPlane(g,684,true);g.drawImage(windowDeck,0,643);g.restore()
}
function vaseFlowers(g,T,t){
 galleryPlane(g,685);
 g.save();g.translate(339,682);g.scale(1,.21);g.fillStyle='#150e21b3';
 g.beginPath();g.ellipse(5,0,71,38,0,0,2*PI);g.fill();g.restore();
 g.translate(339,679);g.rotate(-.008*breeze-.015*gust);
 g.drawImage(cityVase,-83,-182,182,182);
 lampSpot(g,11,-128,84,.105+.41*bellCurve((time-bloomAt-.2)/.55));
 g.restore()
}

// 铜铎与流苏串联成两节摆。上端固定在雀替，手指松开后保留切线方向的速度。
const bell={angle:0,v:0,cord:0,omega:0,pull:0,hit:-20};
const bellPoint=()=>[bellAnchor[0]-sin(bell.angle)*116,bellAnchor[1]+cos(bell.angle)*116+bell.pull];
function windBell(g,T,t){
 galleryPlane(g,681);
 const [x,y]=bellPoint(),left=time-bell.hit;
 const shine=quiet?.46:.52+.13*sin(3*T);
 if(!done||left<2)lampSpot(g,x,y,93,age<0?shine:.5*bellCurve(left/.53));
 g.translate(...bellAnchor);g.rotate(bell.angle);
 g.fillStyle='#ce4a26';g.fillRect(-1.6,-13,3.4,18+bell.pull);
 g.translate(0,bell.pull);
 const h=273,w=h*cityBell.width/cityBell.height,split=Math.round(cityBell.height*.615),pin=h*split/cityBell.height;
 g.drawImage(cityBell,0,0,cityBell.width,split,-w/2,0,w,pin);
 g.translate(0,pin-1);g.rotate(bell.cord);
 g.drawImage(cityBell,0,split,cityBell.width,cityBell.height-split,-w/2,0,w,h-pin);
 g.restore()
}
// 手腕始终贴在槛上。肩膀呼吸，颈部在听见铜铎或放灯时独立侧向水面。
function watcher(g,T,t){
 galleryPlane(g,729);
 const h=ladyHeight,w=h*cityHand.width/cityHand.height,top=ladyBase-h;
 const lean=quiet?0:bellCurve((time-releaseAt-1)/.88)+bellCurve((age-1.23)/.91);
 const breath=quiet?0:sin(T*1.83+.217);
 const light=.18+.21*t+.34*lean;
 lampSpot(g,ladyLeft+82,top+109,132,light);
 const bow=(y)=>{
  const f=1-smooth((y-88)/105),chest=1-smooth((y-177)/70);
  return [chest*(1.23*breath+1.34*sin(T*1.06)-2.1*lean)-f*(5.2*lean+.78*sin(T*1.47)),
   chest*(-1.74*breath+1.56*lean)+f*(2.1*lean-.96*sin(T*1.37))]
 };
 const limb=(y,end)=>{
  const [dx,dy]=bow(y),[ex,ey]=bow(end);
  const dh=end-y;
  g.save();g.transform(1,0,(ex-dx)/dh,1+(ey-dy)/dh,ladyLeft+dx,top+y+dy);
  g.drawImage(cityHand,0,y*cityHand.height/h,cityHand.width,(dh+.57)*cityHand.height/h,0,0,w,dh+.57);
  g.restore()
 };
 limb(0,88);for(let y=88;y<248;y+=8)limb(y,y+8);limb(248,h);
 const [dx,dy]=bow(54);
 lampSpot(g,ladyLeft+w*.755+dx,top+dy+48,19,light+.08*cos(T*4));
 // 金钗末梢的坠珠轻轻迟滞于头部。
 g.translate(ladyLeft+w*.692+dx,top+dy+57);
 g.rotate(.052*sin(T*2.81)-.036*breeze-.12*lean);
 strokeWood(g,[[0,0],[-1,24]],.96,'#f3b445');g.fillStyle='#ffe9a2';g.fillRect(-2,22,3,6);
 g.restore()
}
function makeSilk(spools,i){
 const width=spools.width/3;
 return sprite(156,156,g=>{
  g.imageSmoothingQuality='high';g.drawImage(spools,width*i,0,width,spools.height,0,0,156,156);
  // 清除窄缝中图集的半透明底色，不影响木轴内的反光。
  const pix=g.getImageData(0,0,156,156),d=pix.data;
  for(let j=3;j<d.length;j+=4)d[j]=255*smooth((d[j]-69)/129);
  g.putImageData(pix,0,0)
 })
}
function silkThreads(g,T,t){
 galleryPlane(g,683);
 for(let j=0;j<3;j++){
  const x=threads[j],chosen=j===dye,dy=(chosen?4:0)+4*bellCurve((time-boltAt-.21)/.24)*(j===boltIndex);
  if(chosen)lampSpot(g,x,646,64,.67);
  const v=j===0?0:j===1?6:1;
  g.fillStyle='#1a0f1cd4';g.beginPath();g.ellipse(x+5,672+v,35,7,0,0,2*PI);g.fill();
  g.drawImage(threadTray[j],x-36,603+v-dy,72,72);
  g.beginPath();g.moveTo(x+20,658-dy);g.bezierCurveTo(x+35,669,x+19,689,x+56,685);
  g.bezierCurveTo(x+73,684,x+81,698,x+106,690);
  g.strokeStyle=colors[j];g.lineWidth=chosen?2:1.16;g.globalAlpha=chosen?.99:.67;g.stroke();g.globalAlpha=1;
 }
 g.restore()
}
function windowScene(g,t,T){
 g.clearRect(0,0,W,H);g.save();
 const rise=host?smooth((unfold-.05)/.91):1;
 g.save();g.beginPath();g.rect(75,75,W-150,645);g.clip();
 sheets(g,T,1,t);sheets(g,T,2,t);g.restore();
 // 展卷时木栏从绢边升起。室外城景始终可见，人物和花器前后分开。
 if(rise<1){
  g.translate(836,709);g.scale(.935+.065*rise,.18+.82*rise);g.translate(-836,-709);
  g.globalAlpha=smooth(rise*2.7)
 }
 for(const draw of paneLayers)draw(g,T,t);
 if(rise>.96)g.drawImage(fx,0,0);
 g.restore()
}

// 五音分别落在五个石栏望柱上。桥上拨雨、江上划水、风铎重奏共用一份节奏。
const colors=['#ff8393','#ffe7aa','#7bffdf'],tones=['宫','商','角','徵','羽'];
const rainNotes=new Float64Array(5),riverLamps=[];
let echoAt=-20,well=0,boltAt=-20,boltIndex=0,bloomAt=-20,streetAt=-20,releaseAt=-20;
let moonAt=-20,pathLight=false,dropsCool='#b6e3fe',dropsWarm='#ffecaa';
let threadWash,previousDye=-1,flowerSilk,waterLily;
function rainReset(){
 rainNotes.fill(-30);boltAt=echoAt=bloomAt=moonAt=streetAt=releaseAt=-30;
 rainClock=well=0;pathLight=false;previousDye=-1;riverLamps.length=0;
 dropsCool='#b6e3fe';dropsWarm='#fff1c6';
 Object.assign(bell,{angle:0,v:0,cord:0,omega:0,pull:0,hit:-20})
}
function moonGlow(){
 return pathLight?smooth((time-moonAt)/.98):1-smooth((time-moonAt)/.98)
}
function initiateBell(flick=0){
 bell.hit=time;bell.v=quiet?0:flick||-1.62;bell.omega=quiet?0:.38;
 tone(329.63,0,.126,4.8,-.48);tone(660.7,0,.071,3.4,-.49);
 tone(989.44,.006,.055,4.3,-.6);tone(1672.4,.012,.029,1.1,-.63);
 rustle(4630,.57,.062,0,-.56);
}
function moveBell(d,dx,dy){
 d.v=clamp((dx-(d.last||0))/42,-2.8,2.8);
 d.last=dx;bell.angle=-.69*Math.tanh(dx/106);bell.pull=29*Math.tanh(dy/72);
 bell.cord=-.22*Math.tanh(dx/65);bell.omega=bell.v=0
}
function stormTick(dt){
 if(!rain)return;
 well=smooth((time-echoAt)/.24)*(1-smooth((time-echoAt-.27)/1.18));
 if(drag?.key==='bell')return;
 bell.pull*=exp(-dt*9);
 const wind=quiet?0:-.029*breeze-.063*gust+.014*sin(time*2.13);
 const n=Math.ceil(90*dt)||1,step=dt/n;
 for(let i=0;i<n;i++){
  const acc=(wind-bell.angle)*25-bell.v*1.74;
  bell.v+=acc*step;bell.angle+=bell.v*step;
  bell.omega+=(-1.42*acc-76*bell.cord-3.64*bell.omega-.26*breeze)*step;
  bell.cord+=bell.omega*step
 }
}
function playBridge(i,remember=true){
 const [x,y]=arcSpots[i];
 pulse('tone',x,567+.57*Math.abs(x-864),{i},quiet?0:.19);
 rainNotes[i]=time;droplet(i);if(remember)keep(i,'bridge')
}
function playRiver(i,remember=true,x=townX(626+115*i),y=townY(627)){
 pulse('tone',(x-ox)/sx,(y-oy)/sy,{i});rainNotes[i]=time;
 slateNote(i);if(remember)keep(i,'river')
}
function replay(){
 let delta=.21;queue=[];echoAt=time;
 const phrase=historyNotes.length?historyNotes:[0,2,3,4,2,1,0].map(i=>({i,delay:.318,instrument:'bridge'}));
 phrase.forEach(({i,delay,instrument},j)=>{
  if(j)delta+=delay;
  queue.push({i,at:time+delta,instrument})
 });
 announce(historyNotes.length?'江上回音　·　'+phrase.map(q=>tones[q.i]).join(' '):'沿着拱桥划一曲，再拨铜铎重听',delta+.57)
}
function chooseDye(x){
 const i=clamp(Math.round((x-threads[0])/68),0,2);
 boltAt=time;boltIndex=i;previousDye=dye;dye=dye===i?-1:i;
 dropsCool=['#ffc9ce','#ececfd','#adf9fb'][dye]||'#b6e3fe';
 dropsWarm=colors[dye]||'#fff1c6';
 note([440,554.37,659.25][dye]||330);rustle(1900,.75,.032);
 announce(['玫红入江，映一川胭脂','素色入江，映一川月白','墨翠入江，映一川碧玉'][dye]||'江水还原，雨色如初')
}
function floatLight(solo=true){
 releaseAt=time;
 if(riverLamps.length>=16)riverLamps.shift();
 const index=riverLamps.length;
 riverLamps.push({at:time,side:solo?1:-1,i:index,color:dye});
 note(solo?554.37:659.25,.1,.067,2.4,.33);
 note(880,.48,.039,1.67,-.12)
}
function townAction(k,x,y){
 if(k==='bell'){
  if(age<0)return begin();
  initiateBell();replay();return
 }
 switch(k){
  case 'windows':
   lit=!lit;streetAt=time;note(lit?493.88:293.66,.02,.066,2,-.45);
   announce(lit?'临水人家，次第掌灯':'一街灯息，雨声更近');break;
  case 'silk':chooseDye(x);break;
  case 'watch':
   floatLight();announce('一盏菊灯，顺水过桥');break;
  case 'moon':
   pathLight=!pathLight;moonAt=time;
   note(pathLight?880:587);tone(440,.26,.071,3.91,.31);
   announce(pathLight?'云开一隙，月色落进江心':'云影轻合，月藏山后');break;
  case 'wind':
   windOn=!windOn;rustle(1030,1.9,.124,0,.64);
   announce(windOn?'柳风起，雨脚斜':'风定，檐雨垂直');break;
  case 'chrys':
   bloomAt=time;floatLight(false);
   [659,880,1108].forEach((n,i)=>note(n,i*.24,.052,2,-.54));
   announce('窗前秋菊，江上浮花');break;
  case 'spire':
   stormAt=time-stormAt<7?-30:time;
   if(stormAt>=0){rustle(118,2.9,.44,.19,.16);rustle(79,3.9,.36,.64);rustle(4600,6.2,.095,.08)}
   announce(stormAt<0?'雨势渐收':'塔后远雷，急雨入城');break
 }
 label()
}
// 四幅织物纹理共享相同的经纬位置，换色只改变彩经。水面透视在逐行取样时加入。
function prepareBrocade(){
 const base=[['#852141','#e35765','#fff6d5','#135852','#099b88','#f7d99f','#8b132d'],['#6a0f35','#bd1844','#ffd69d','#af1b37','#fe4575','#fff6bb','#681841'],['#81789a','#fff6cc','#f7d899','#d69161','#ede6ff','#fffdeb','#898b92'],['#103249','#089374','#b5f6cf','#22675b','#119593','#ebfbdc','#163c4c']];
 threadWash=base.map(list=>sprite(780,10,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,w,0);
  list.forEach((color,i)=>grad.addColorStop(i/(list.length-1),color));
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  for(let i=0;i<w;i+=2){
   const prop=Math.pow(.5+.5*cos(i*PI/65),7);
   g.fillStyle=rng(i+93)<prop?'#fffbd8bf':'#0212264c';g.fillRect(i,0,1,10)
  }
 }));
 flowerSilk=sprite(254,254,(g,w,h)=>{
  g.translate(127,127);g.lineJoin='round';
  for(let j=0;j<5;j++){
   let n=[24,18,13,10,8][j];
   for(let i=0;i<n;i++){
    const r=(115-21*j)*(1+.094*cos(7.6*i+j)+.034*sin(5*i)),width=.086*r+.46;
    g.rotate(2*PI/n);
    g.beginPath();g.moveTo(-1,0);
    g.bezierCurveTo(-width*1.27,-.38*r,-width*1.54,-r,-1,-r);
    g.bezierCurveTo(.84*width,-1.14*r,1.36*width,-.43*r,1,0);
    g.fillStyle=['#fdc0729e','#fbdf94ba','#fff1b9e6','#fff9d6','#f6ca82'][j];g.fill();
    g.lineWidth=1.61;g.strokeStyle='#fff7cd';g.stroke();
    g.beginPath();g.moveTo(0,-4);g.quadraticCurveTo(-width*.7,-r*.44,1,-r*.94);
    g.lineWidth=2.97;g.strokeStyle='#9e421ecb';g.stroke()
   }
  }
  g.beginPath();g.arc(0,0,12,0,2*PI);g.fillStyle='#ff8e22';g.fill();
  for(let i=0;i<20;i++){
   g.fillStyle='#fff9b6';g.fillRect(9*cos(i*2.4)*i/20,9*sin(i*2.4)*i/20,3,3)
  }
 });
 waterLily=sprite(132,98,g=>{
  g.translate(66,73);
  for(let j=0;j<2;j++){
   for(let i=-3;i<=3;i++){
    g.save();g.rotate(i*(j?.46:.32));g.translate(0,j?-17:-20);
    g.fillStyle=j?'#ffa232':'#9f3314';g.beginPath();g.ellipse(0,-4,9,j?15:21,0,0,2*PI);g.fill();
    g.lineWidth=1.53;g.strokeStyle='#ffeb96';g.stroke();g.restore()
   }
  }
  g.fillStyle='#f8c361';g.fillRect(-22,-11,44,5);
  g.fillStyle='#fff4ab';g.beginPath();g.ellipse(0,-35,8,13,-.09,0,2*PI);g.fill();
  g.fillStyle='#fffbeb';g.beginPath();g.ellipse(0,-31,6,7,0,0,2*PI);g.fill()
 })
}

function showBrocade(g,T,t){
 const ripple=smooth((t-.206)/.54),bathe=smooth((t-.15)/.59);
 const swatch=quiet?1:clamp((time-boltAt)/1.35);
 const breezeOff=T*2.84;
 if(bathe===0&&swatch===1&&dye<0)return;
 g.save();g.clip(riverPath);
 // 从桥洞向窗下织来。雨纹、菊瓣和灯影共享河流的近大远小。
 for(let y=419;y<771;y+=3){
  const z=clamp((y-442)/295),yarn=clamp((y-461)/276);
  const woven=smooth((ripple*1.26-.91*yarn)/.28)*.86*bathe;
  const u=smooth((swatch*1.34-.82*(1-z))/.42);
  const spread=146+z*683+z*z*180;
  const x=860+14*sin(8.42*z+T*.51)+sin(y*.51+breezeOff+sin(y*.07))*5.47;
  const shade=(.6+.4*z)*(.84+.13*cos(y*.56+T*1.91)+.1*sin(y*.81));
  for(const [idx,k] of [[previousDye,1-u],[dye,u]]){
   if(k<.01||idx<0&&woven<.01)continue;
   g.globalAlpha=k*shade*(woven+(idx<0?0:.48*(1-woven)));
   g.drawImage(threadWash[idx+1],x-spread/2,y,spread,3.4)
  }
 }
 g.save();g.globalCompositeOperation='screen';
 if(ripple>0&&ripple<1){
  const y0=449+ripple*285;
  lampSpot(g,859,y0,116,.7*sin(PI*ripple));
  for(let i=-112;i<=112;i++){
   const u=i/112,y=y0-62*u*u+3*sin(i*3.1);
   const x=860+(.5+1.5*ripple)*196*u;
   const len=(14+31*rng(i+45))*sin(PI*ripple);
   g.strokeStyle=(dye<0?colors[(i+114)%3]:colors[dye]);g.globalAlpha=.54*clamp(2-2*Math.abs(u));
   g.lineWidth=1.31;g.beginPath();g.moveTo(x,y);g.lineTo(x-44*u,y-len);g.stroke()
  }
 }
 const blooms=[[879,512,33],[804,553,47],[955,577,62],[710,609,56],[855,636,85],[1067,654,63],[621,682,73],[1172,708,52]];
 g.globalCompositeOperation='source-over';
 for(const [i,[x,y,r]] of blooms.entries()){
  const before=quiet?0:bellCurve((time-bloomAt-.32*i-.5)/1.15);
  const f=Math.max(before,smooth((t-.35-i*.052)/.22));
  if(f<=.001)continue;
  const s=r*(.27+.73*f);
  g.save();g.translate(x+3*sin(T*1.46+i),y+1.43*cos(T*2.16+i));g.scale(1,.36+.11*r/113);
  g.rotate(i*1.72+.033*sin(1.43*T+i));g.globalAlpha=f*(.81+.082*sin(T*1.37+i));
  g.drawImage(flowerSilk,-s,-s,2*s,2*s);
  g.restore()
 }
 g.restore();g.restore()
}
function chrysLamps(g,T,t){
 g.save();g.clip(riverPath);
 function one(u,side,i,opacity,selected){
  const x=862+side*(31+u*(142+94*rng(i+9))+19*sin(u*5.16+i));
  const y=484+278*u+1.52*sin(T*2.7+i),k=.18+.47*u,a=opacity*smooth(u*15)*smooth((1-u)*8);
  if(a<.006)return;
  g.save();g.translate(x,y);g.scale(k,k);
  g.fillStyle=colors[selected]||'#ffcc77';
  for(let j=0;j<19;j++){
   g.globalAlpha=a*(1-j/19)*.8;const d=14+10*cos(T*3.3+j*2.23);
   g.fillRect(-d/2+4*sin(j+T*3.19),j*2.1,d,2.1)
  }
  g.globalAlpha=a;g.rotate(.058*sin(2*T+i));g.drawImage(waterLily,-66,-73);
  lampSpot(g,0,-27,75,a*(.86+.14*sin(T*5+i)));g.restore()
 }
 if(t>.55)for(let i=0;i<12;i++){
  const z=quiet?1:smooth((t-.55-i*.017)/.15);
  const u=quiet?.071+i*.06:((age-3.1)*.085+.067*i+rng(i)*.035)%1;
  one(u,i%2?1:-1,i,z,dye)
 }
 for(const {at,i,side,color} of riverLamps){
  const u=(time-at)/9.8;
  if(u>=0&&u<1)one(quiet?.64:1-u,side,i,.96,color)
 }
 g.restore()
}

// Interaction targets use original coordinates, independent of the displayed pixel ratio.
const snowSites=[
 ['ice','冰梅',707,603,86,59,'轻点红梅，让它飞回枝头'],
 ['branch','梅枝',588,174,400,148,'拂过梅枝，抖落积雪'],
 ['pinecone','松鼠',1321,599,50,45,'轻点松鼠，看它穿过雪竹爬上梅树'],
 ['snowleaf','雪竹',224,563,75,98,'轻拂竹叶，听风穿过雪岸'],
 ['house','暖亭',1376,279,139,106,'轻点暖亭，收放灯火'],
 ['cage','金笼',1211,501,66,66,'轻点金笼，放鸟归梅'],
 ['ram','白羊',1087,577,100,80,'轻抚白羊，看呼气凝霜'],
 ['birds','云鹤',931,414,104,53,'轻唤远鹤，结伴越过雪山'],
 ['frost','冰纹',668,581,298,94,'在冰面上划一笔，画出梅枝']
], rainSites=[
 ['bell','风铎',364,248,79,151,'轻拨左窗风铎，听雨声点亮两岸'],
 ['silk','彩经',553,655,110,52,'点一枚线轴，换江中的锦色'],
 ['bridge','桥灯',825,422,207,59,'沿石桥划过五盏灯，奏一段檐雨'],
 ['moon','云月',1138,139,76,55,'轻点月亮，拨开云雾'],
 ['spire','远塔',536,221,75,115,'点远塔，唤一阵急雨'],
 ['wind','垂柳',617,419,60,87,'轻拂柳梢，改变风向'],
 ['windows','人家',472,531,121,86,'轻点水阁，明灭临江窗灯'],
 ['chrys','白菊',332,581,105,103,'轻触白菊，让菊纹开进江中'],
 ['watch','倚窗人',1248,577,126,151,'轻点倚窗人，送一盏菊灯过桥'],
 ['river','江声',845,599,247,70,'横划江面，奏一段五音']
];
const dialog=document.querySelector('dialog');
let sites=[],traces=[],launch=ice,birdAt=-20,birdOut=false,historyNotes=[],queue=[],stormAt=-30,windOn=false,spin=1,rainClock=0,feedback='',expires=0,hover='',seen=new Set(),lastCode='',lastTap=-10;
const isOpen=k=>k!=='frost'||done;
function currentSites(){
 return sites.filter(s=>isOpen(s[0])&&!(s[0]==='ice'&&done)).map(s=>{
  if(s[0]==='pinecone')return squirrelSite(s);
  if(s[0]==='bell')return [s[0],s[1],...bellPoint(),s[4],s[5],s[6]];
  if(s[0]==='cage'){
   const [x,y]=posed(J.cage,1211,501);return [s[0],s[1],x,y,51,47,s[6]]
  }
  if(s[0]!=='birds')return s;
  const a=cranePath(0,idleTime()),b=cranePath(1,idleTime());
  return [s[0],s[1],(a.x+b.x)/2,(a.y+b.y)/2,62,41,s[6]]
 })
}
function guidance(k){
 if(k==='ram'&&done&&!quiet)return '再抚白羊，唤醒一湖梅影';
 if(k==='branch'&&done&&birdOut&&birdPath.final===null)return '轻点三处梅花，引鹊落枝';
 if(k==='branch'&&done)return '轻拂梅枝，落一阵花雨';
 if(k==='cage'&&birdOut)return '轻唤枝上小鸟，飞回金笼';
 if(k==='bell'&&done)return historyNotes.length?'再拨风铎，听刚才的旋律':'再拨风铎，听两岸相和';
 if(k==='pinecone'&&onPlum)return '再点松鼠，唤它回到左岸';
 if(k==='watch')return '轻点倚窗人，送一盏菊灯过桥';
 if(k==='wind'&&windOn)return '再拂柳梢，让斜雨归直';
 if(k==='spire'&&time-stormAt<7)return '再点远塔，让雨势渐缓';
 return sites.find(s=>s[0]===k)?.[6]
}
function announce(msg,duration=2){
 feedback=msg;expires=time+duration;label()
}
function label(){
 const cues=rain?['轻拨左窗风铎，听雨声点亮两岸','一声铎响，雨过石桥','万家灯火，次第照江','彩经如雨，白菊浮江','划过石桥奏曲，再拨风铎重听']:['轻点冰上红梅，看它飞回枝头','一梅归枝，满树将醒','枝上梅开，冰下成锦','冬至阳生，曙光满山',birdPath.home&&birdOut?'轻点金笼唤回喜鹊，或在冰上画梅':birdOut?'轻点三处梅花，或在冰上画梅':'在冰上画梅，或轻点金笼放鸟'];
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
 runAt=-40;score5=waterBeat=0;clearRoute();
 age=-1;phase=0;done=false;events=[];traces=[];queue=[];historyNotes=[];drag=null;
 target=theta=pitchGoal=pitchView=gesture=active=hints=weather=flash=gust=expires=0;
 resetWinter();time=last=0;ramTap=shakeAt=birdAt=stormAt=-30;lit=true;lamp=spin=1;dye=-1;birdOut=windOn=false;hover=feedback='';seen.clear();hush();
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
 pixelStage();pics=rain?pair:pair.map(openMountainPass);
 prepareLayers();if(gl&&!rain){makeMesh();pics.forEach((p,i)=>upload(i,p))}
 ready=true;effects(0);render(0);
}
function begin(start=ice){
 if(!ready||age>=0)return;
 if(host)host.hideHints();
 launch=start;age=gesture=hints=expires=0;phase=1;hover='';label();note(rain?659:523);updateAccess();
 if(rain){awakenStreet();seen.add('bell');queue=[];initiateBell(bell.v);if(!quiet)for(let i=0;i<5;i++)queue.push({i,at:time+.73+.161*i,instrument:'bridge'})}
 else {pulse('chime',706,602);note(1046,.21,.054);duration5=clamp(hypot(bud[0]-start[0],bud[1]-start[1])/365,.16,1.05);if(!quiet)note(1318,duration5);beginSolstice()}
}
function nextPhase(i){
 phase=i;if(i===4){done=true;host?.collect();hover='';updateAccess();note(587.33);note(rain?880:1046,.17)}
 label();
 if(quiet||i===4)return;
 if(i===2){if(rain){echoAt=time;rustle(1120,2.6,.077,.052,-.47)}note(rain?493.88:659);if(!rain){shakeAt=time}}
 if(i===3){if(rain){echoAt=time;rustle(2330,1.5,.059)}note(rain?392:784);if(!rain){twitter(.23,.54);pulse('flock',935,415)}}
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
 if(rain)return townAction(k,x,y);
 switch(k){
  case 'pinecone':case 'snowleaf':shakeSnow(k);break;
  case 'house':
   lit=!lit;note(lit?493.88:293.66,.02,.066,2,.6);
   if(!rain&&lit)pulse('lantern',1374,286);
   announce(lit?'雪亭掌灯':'静候月色入亭');break;
  case 'cage':
   if(time-birdAt<2.55)break;
   if(!birdOut)clearRoute();else birdPath.point=perchedPosition();
   birdAt=time-(quiet?2.6:0);birdOut=!birdOut;pulse('chime',1211,500);
   twitter(birdOut?.55:-.2);twitter(birdOut?-.1:.57,quiet?.55:2.34);
   announce(birdOut?(done?'点三处发光的梅花，引鹊落枝':'小鸟归枝，轻触它可唤回'):'金笼又闻啼声',2.65);break;
  case 'birds':
   events=events.filter(e=>e.kind!=='flock');
   pulse('flock',931,414);tone(763,0,.043,.99,.3,525,.19);tone(647,.51,.036,.84,-.35,517,.12);
   announce('一行白鹤越过雪岭');break;
  case 'ram':
   ramTap=time;pulse('puff',1016,554);rustle(810,.92,.16,0,.3);note(1174.66,.36,.033,1.31,.35);
   if(done&&!quiet){runAt=time+.37;announce('风过雪岸，梅影满湖',3)}else announce('白羊轻嗅，呵气成霜');break;
  case 'branch':
   if(tapBough(x,y))break;
   shakeAt=time;pulse(done?'branch':'powder',clamp(x,286,966),clamp(y,120,302));
   rustle(done?3150:1930,1.26,.11,0,-.44);if(done){note(880);note(659,.15)}
   announce(done?'梅香落雪':'积雪簌簌，枝上露红');break;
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
 const roof=key==='bridge',i=clamp(Math.floor(roof?(x-669)/62:(x-624)/88),0,4);
 if(!force&&active===i)return;
 let a=force?i:active+Math.sign(i-active);queue=[];seen.add(key);
 for(;;){
  if(roof)playBridge(a);else playRiver(a,true,a===i?x:undefined,y);
  if(a===i)break;a+=Math.sign(i-a)
 }
 active=i;announce(tones[i]+'　·　再拨风铎重听',1.35)
}
function atSite(x,y){
 if(!rain&&age>=0&&!done)return '';
 if(hints){for(const [key,,cx,cy] of currentSites()){const [tx,ty]=guideText(key,cx,cy);if(Math.abs(x-tx)<48&&Math.abs(y-ty)<28)return key}}
 if(!rain){
  if(!done&&age<0&&hypot(x-931,y-288)<47)return 'ice';
  if(birdOut&&time-birdAt>=2.55){const [u,v]=perchedPosition();if(hypot(x-u,y-v)<34)return 'cage'}
  if(atSquirrel(x,y))return 'pinecone';
  if(craneDistance(x,y)<49)return 'birds';
 }
 if(!rain&&done&&x>396&&x<989&&y>=517&&y<697)return 'frost';

 if(rain){
  if(x>=450&&x<=657&&y>594&&y<706)return 'silk';
  if(x>657&&x<1018&&Math.abs(y-townY(bridgeDeck((x-ox)/sx)))<48)return 'bridge';
  if(x>609&&x<1098&&y>536&&y<655&&x>679-(y-542)*1.05)return 'river';
  if(x>1054&&x<1140&&y>421&&y<539)return 'wind';
  if(x>1110&&x<1376&&y>519&&y<740)return 'watch';
 }
 for(const [k,,cx,cy,rx,ry] of currentSites()){
  if(k==='frost'||k==='river'||k==='bridge'||k==='silk')continue;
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
 if(key==='river'||key==='bridge')strike(key,x,y,true);
 if(key==='frost')paintFrost(x,y,true);
 if(key==='ice'){resetPlum();announce('松手，梅花就会自己飞回枝头',2)}
 if(key==='bell'){bell.v=0;announce(done?'松手，让江上再响起刚才的曲子':'松手，一声风铎唤醒锦江')}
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
 }else if(k==='bell'){
  moveBell(d,dx,dy);
 }else if(k==='river'||k==='bridge')strike(k,x,y);
 else if(k==='frost')paintFrost(x,y);
 else if((k==='wind'||k==='branch'||k==='snowleaf')&&d.move>28){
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
 if(cancel){if(k==='ice')resetPlum();if(k==='bell')bell.v=0;expires=0;label();return}
 if(d.fired||k==='river'||k==='bridge'||k==='frost')return;
 if(k==='ice'){if(d.move>18&&d.y>493)begin([d.px,d.py]);else begin();return}
 if(k==='bell')bell.v=clamp((d.v||0)*-.5-bell.angle*1.9,-2.6,2.6);
 if(k&&(d.move<32||k==='bell'||k==='silk'))extra(k,k==='silk'?pos(e)[0]:d.x,d.y);
 else if(!k&&d.move<12&&!done&&age<0)announce(rain?'拨一拨左窗的风铎，或点「探景」':'试试冰上的红梅，或点「探景」')
}
cv.onpointerup=e=>finish(e,false);cv.onpointercancel=cv.onlostpointercapture=e=>finish(e,true);
cv.onpointerleave=()=>{hover='';if(!drag)label()};
function keyboardAction(s){
 const [k,,x,y]=s;
 if(k==='bridge'||k==='river'){strike(k,x,y,true);return}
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
 if(!done)begin();else if(rain){awakenStreet();initiateBell();replay()}else keyboardAction(snowSites[6])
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
 ps[1].textContent=rain?'彩经与白经宽窄相间，像密密疏疏的雨脚。轻拨风铎，让锦江两岸渐次亮灯。点窗台上的线轴换色，沿石桥或江面划出五音，再拨风铎重听最近十二音。':'冬至过后，白昼渐长。借羊与阳的谐音，骑羊太子寄托着冬至阳生的祝愿。送落梅回枝，细看骑羊纹如何顺着枝干织成。冰上可以画梅，金笼里的小鸟也能在枝头和笼间往返。';
 dialog.showModal()
};
}
function guideText(k,x,y){
 let dy=cv.clientWidth<570?45:33,dx=0;
 if(k==='cage'){dx=49;dy=34}
 if(k==='ram')dy=-42;if(k==='pinecone')dy=57;
 if(k==='river')dy=-48;
 if(k==='silk')dy=56;if(k==='watch')dx=-35;
 if(k==='bell')dx=74;if(k==='bridge')dy=60;if(k==='moon')dy=-58;
 return [x+dx,y-dy]
}
function drawGuide(){
 if(!ready||age>=0&&!done&&!rain)return;
 c.save();c.textAlign='center';c.textBaseline='middle';
 let tiny=cv.clientWidth<570;
 for(const s of currentSites()){
  const [k,title,x,y]=s,over=hover===k,main=(k==='ice'||k==='bell')&&!done;
  if(main&&rain&&!hints&&age<0){spark(x+32,y-21,7,.68+.25*sin(3*idleTime()));continue}if(main&&rain&&!hints)continue;
  if(main&&!hints&&!over&&!drag){spark(x,y-6,7+1.4*sin(idleTime()*3),.57);continue}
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
 if(rain){c.rect(112,42,1448,729)}
 else{c.moveTo(225,34);c.lineTo(1447,34);c.lineTo(1447,415);c.lineTo(1555,709);c.lineTo(117,709);c.lineTo(225,415)}
 c.closePath();c.clip();
 events=events.filter(e=>time-e.at<(e.kind==='flock'?6.1:4.5));
 traces=traces.filter(e=>time-e.at<7.2);
 if(!rain)snowFX(t,idleTime());
 c.globalAlpha=1;if(guides&&!drag)drawGuide();c.restore()
}
const sceneTime=()=>age<0?0:quiet?1:clamp(rain?age/5.42:story5()/sunriseLength);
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
 if(age>=0)age+=dt;stormTick(dt);solsticeSounds();
 if(expires>0&&time>expires){expires=0;label()}
 while(queue.length&&queue[0].at<=time){
  const q=queue.shift();if(q.instrument==='bridge')playBridge(q.i,false);else playRiver(q.i,false);
 }
 const t=sceneTime();
 if(age>=0){let desired=t>=1?4:t>=(rain?.62:.541)?3:t>=(rain?.3:1.05/sunriseLength)?2:1;while(phase<desired)nextPhase(phase+1)}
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
      const [x,y] = (rain ? [[485,654],[1280,609],[317,565],[1428,455]]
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
      if(rain&&id==='season-bell'){const [x,y]=bellPoint();return [x*960/W,y*540/H,0]}
      if(rain||!(id==='season-pinecone'||id==='season-birds'||id==='season-cage'))return;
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
      return {ready,phase,completed:done,layerCount:rain?cityLayers.length+paneLayers.length:cards.length,activated:[phase>=1,phase>=2,phase>=3],
        sites:[...seen],dye,lit,birdOut,strokes:traces.length,notes:historyNotes.map(q=>q.i),
        angle:bell.angle,droplets:riverLamps.length,site5,
        run:false,returning:false,perches:birdPath.visited.size,perched:birdPath.home,tilt:theta,pitch:pitchView};
    }
  };
}
