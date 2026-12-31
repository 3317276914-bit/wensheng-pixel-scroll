'use strict';
const silk=/*silk*/[], $=id=>document.getElementById(id),cv=host?.canvas||$('view'),W=1672,H=941;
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
