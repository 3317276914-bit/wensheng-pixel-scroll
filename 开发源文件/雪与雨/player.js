// 由 开发源文件/build.cjs 生成，请在原始分层与手势脚本中修改。
// 合订页只取画卷和手势。标题、展卷、锦谱、存图和研习由 world.js 统一管理。
function createSeasonPlayer(host) {
  'use strict';
  const art = {"踏雪寻梅":["雪与雨/画面/踏雪寻梅·开卷.png","雪与雨/画面/踏雪寻梅·成锦.png"],"锦城听雨":["雪与雨/画面/锦城听雨·开卷.png","雪与雨/画面/锦城听雨·成锦.png"]};
  'use strict';
const silk=[SNOW_PHOTO, RAIN_PHOTO], $=id=>document.getElementById(id),cv=host?.canvas||$('view'),W=1672,H=941;
const layer=()=>Object.assign(document.createElement('canvas'),{width:W,height:H}), fx=layer();
let c=fx.getContext('2d');
const gl=cv.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true}),flat=gl?null:cv.getContext('2d');
const names=['踏雪寻梅','锦城听雨'], clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=t=>(t=clamp(t),t*t*(3-2*t)),{sin,cos,PI,hypot,exp}=Math;
const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches;
let rain=false,pics=[],ready=false,loadId=0,theta=0,target=0,pitchView=0,pitchGoal=0,time=0,age=-1,done=false,events=[],drag=null,hints=0,gesture=0,active=0,phase=0;
let lamp=1,lit=true,gust=0,weather=0,dye=-1,flash=0,carry=0;
const VS=`#version 300 es
in vec3 point;
out vec2 uv;
uniform float angle, elevation, rise;
uniform vec2 layoutScale;
uniform float mode;
void main(){
 uv=point.xy;
 // Reconstruct camera coordinates at the ground contact. Camera pitches towards the silk.
 float horizon=mix(-1230.,-1890.,mode),f=2400.;
 float pitch=atan((470.5-horizon)/f),cp=cos(pitch),sp=sin(pitch);
 vec2 pos=uv*vec2(1672.,941.)-vec2(836.,470.5);
 float base=point.z-470.5;
 // Raise upright pieces around their own ground contacts. Flat silk never lifts.
 // At zero yaw the layers share one continuous fold, including the parasol handle.
 pos.y=mix(240.+(pos.y-240.)*.48,pos.y,rise);
 float Y=sin(pitch)*f+96.*cp;
 float z=Y/(sp+cp*base/f);
 float d=(base-pos.y)*z/f;
 z-=d*sp/max(.4,cp-pos.y*sp/f);
 vec3 V=vec3(pos*z/f,z);
 float a=V.x,b=cp*(V.z-f)-sp*(V.y-96.);
 float shift=b*(cos(angle)-1.)+a*sin(angle);
 V.x=a*cos(angle)-b*sin(angle);
 V.y-=shift*sp; V.z+=shift*cp;
 // Pitch about the same focus on the ground, leaving space for the controls.
 vec2 pivot=vec2(96.,f);
 V.yz=pivot+mat2(cos(elevation),sin(elevation),-sin(elevation),cos(elevation))*(V.yz-pivot);
 V.x*=layoutScale.x;
 V.y+=layoutScale.y*V.z/f;
 gl_Position=vec4(V.xy*vec2(f/836.,-f/470.5),0.,V.z);
 // Mirror the finished snow projection, keeping the art and effects in one coordinate system.
 if(mode<.5)gl_Position.x=-gl_Position.x;
}`;
const FS=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 outColor;
uniform sampler2D a,b,fx,cuts,frameTex,propTex;
uniform int plane;
uniform float reveal,angle,elevation;
uniform vec2 landing;
uniform vec3 ink;
uniform float mode,t,clockTime,lamp,weather,flash,carry,stone,well,wet,strokeX,strokeY;
float disk(vec2 p,vec2 center,vec2 size){return 1.-smoothstep(.5,1.,length((p-center)/size));}
float sat(float x){return clamp(x,0.,1.);}
float noise(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
void main(){
 if(plane==0){outColor=texture(frameTex,uv);return;}
 if(plane==3){outColor=texture(propTex,uv);outColor.a*=reveal;return;}
 vec4 mask=texture(cuts,uv);
 float alpha=mask.g*reveal;
 if(plane==2)alpha*=mask.r;
 if(alpha<.002)discard;
 // Fill the small regions behind moving pieces before drawing their silhouettes.
 vec2 sampleUV=uv;
 bool turned=max(abs(angle),abs(elevation))>.00005;
 if(plane==1 && turned && mask.r>.02){
  vec2 offset=texelFetch(cuts,ivec2(uv*vec2(1672.,941.)),0).ba*255.-128.;
  sampleUV+=offset/vec2(1672.,941.);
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
   if(carry>0.){
    float erased=disk(p,vec2(707.,610.),vec2(36.,37.));
    vec3 shallow=mix(texture(a,sampleUV+vec2(-.041,.001)).rgb,texture(b,sampleUV+vec2(-.041,.001)).rgb,k);
    col=mix(col,shallow,erased*carry);
   }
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
   col*=.32+.68*smoothstep(37.,169.,y);
   float outside=(1.-smoothstep(0.,23.,edge-184.+(y-359.)*.26))*smoothstep(292.,367.,y);
   col=mix(col,first,outside);
 }
 if(plane==1 && (turned||mask.r<.01)){
   float shade=mode>.5 ? disk(p,vec2(924.,617.),vec2(85.,10.))*.34 + disk(p,vec2(372.,592.),vec2(47.,9.))*.28
                       : disk(p,vec2(1138.,670.),vec2(113.,11.))*.20;
   col*=1.-shade;
 }
 vec4 light=texture(fx,sampleUV);
 col=mix(col,light.rgb,light.a);
 float vign=smoothstep(0.,114.,edge)*smoothstep(0.,mode>.5?95.:119.,y);
 if(mode<.5)vign*=1.-.65*(1.-smoothstep(15.,136.,y))*(1.-smoothstep(468.,745.,x));
 // Fade only the distant sky into the museum. The inside edge stays opaque.
 float stop=mode>.5 ? (x<836.?346.:342.) : 389.;
 float side=smoothstep(154.,245.,edge);
 float dusk=1.-smoothstep(stop-111.,stop,y);
 float maskSky=mix(dusk,1.,side);
 if(mode<.5){
   // Preserve the contours of the snow and plum, feather the sky in between.
   float tree=x<836.?smoothstep(196.,241.,edge):smoothstep(135.,198.,edge);
   maskSky=mix(maskSky,tree,smoothstep(306.,stop,y));
 }else{
   float detail=x<836.?smoothstep(-.01,.075,col.g-col.b):smoothstep(.01,.13,col.r-col.b);
   maskSky=max(maskSky,detail);
 }
 vign*=mix(maskSky,1.,smoothstep(stop,stop+49.,y)*smoothstep(162.,212.,edge)+smoothstep(427.,475.,y)*(1.-smoothstep(162.,212.,edge)));
 outColor=vec4(mix(vec3(.012,.047,.125),col,vign),alpha);
}`;
let program,mesh,passes=[],tex=[],unfold=1;
function init(){
 const G=gl; program=G.createProgram();
 for(const [typ,src] of [[G.VERTEX_SHADER,VS],[G.FRAGMENT_SHADER,FS]]){
  const s=G.createShader(typ);G.shaderSource(s,src);G.compileShader(s);if(!G.getShaderParameter(s,G.COMPILE_STATUS))throw Error(G.getShaderInfoLog(s));G.attachShader(program,s);
 }
 G.linkProgram(program);if(!G.getProgramParameter(program,G.LINK_STATUS))throw Error(G.getProgramInfoLog(program));G.useProgram(program);
 mesh=G.createBuffer();G.bindBuffer(G.ARRAY_BUFFER,mesh);let attr=G.getAttribLocation(program,'point');G.enableVertexAttribArray(attr);G.vertexAttribPointer(attr,3,G.FLOAT,false,0,0);
 for(const [i,n] of ['a','b','fx','cuts','frameTex','propTex'].entries()){
  const t=G.createTexture();tex.push(t);G.activeTexture(G.TEXTURE0+i);G.bindTexture(G.TEXTURE_2D,t);
  for(const k of [G.TEXTURE_MIN_FILTER,G.TEXTURE_MAG_FILTER])G.texParameteri(G.TEXTURE_2D,k,G.LINEAR);
  for(const k of [G.TEXTURE_WRAP_S,G.TEXTURE_WRAP_T])G.texParameteri(G.TEXTURE_2D,k,G.CLAMP_TO_EDGE);
  G.uniform1i(G.getUniformLocation(program,n),i);
 }
 G.enable(G.BLEND);G.blendFunc(G.SRC_ALPHA,G.ONE_MINUS_SRC_ALPHA);
 G.clearColor(.012,.047,.125,1);
}
if(gl)init();
function depth(x,y){
 // The skyline, buildings and tree trunks stand on separate contact rows.
 // The sediment at their feet merges continuously with the level water plane.
 let z=Math.max(y,rain?402:424);
 function stand(cx,rx,foot,fade=80){
  const weight=smooth((rx+fade-Math.abs(x-cx))/fade)*smooth((foot+18-y)/36);
  z+=(foot-z)*weight;
 }
 if(rain){
  stand(625,126,461,108);stand(326,139,546,116);
  stand(1300,280,532,132);
 }else{
  stand(508,286,551,150);stand(885,120,533,100);
  stand(1363,207,463,149);
 }
 // The brocade and the surface share the same vertices at the front edge.
 return y+(z-y)*(1-smooth((y-650)/52));
}
function makeMesh(){
 const vertices=[];
 passes=[];
 function add(plane,[l,t,r,b],nx,ny,contact){
  const start=vertices.length/3;
  function v(i,j){
   const x=l+(r-l)*i/nx,y=t+(b-t)*j/ny;
   vertices.push(x/W,y/H,contact(x,y))
  }
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   v(i,j);v(i+1,j);v(i,j+1);v(i+1,j);v(i+1,j+1);v(i,j+1)
  }
  passes.push({plane,start,count:vertices.length/3-start});
 }
 add(0,[0,330,W,790],92,42,(_,y)=>y);
 add(1,[0,0,W,714],130,78,depth);
 for(const {box,foot} of cards)add(2,box,12,12,()=>foot);
 if(rain)add(3,[655,124,1100,391],20,12,()=>616);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
}
function upload(i,src){const G=gl;G.activeTexture(G.TEXTURE0+i);G.bindTexture(G.TEXTURE_2D,tex[i]);G.texImage2D(G.TEXTURE_2D,0,G.RGBA,G.RGBA,G.UNSIGNED_BYTE,src)}
const loc={};
function render(t){
 if(gl){
  gl.clear(gl.COLOR_BUFFER_BIT);upload(2,fx);
  for(const [n,v] of Object.entries({angle:theta,elevation:pitchView,mode:+rain,lamp,weather,flash,stone,well,wet,strokeX,strokeY,carry,t,clockTime:quiet?0:time}))gl.uniform1f(loc[n]??=gl.getUniformLocation(program,n),v);
  gl.uniform3fv(loc.ink??=gl.getUniformLocation(program,"ink"),reflectedInk);
  gl.uniform2f(loc.landing??=gl.getUniformLocation(program,"landing"),bud[0],bud[1]);
  gl.uniform2f(loc.layoutScale??=gl.getUniformLocation(program,'layoutScale'),stageScale,stageDrop-130*Math.abs(theta));
  if(rain)upload(5,parasolLayer);
  for(const {plane,start,count} of passes){
   if(plane===2&&Math.max(Math.abs(theta),Math.abs(pitchView))<=.00005)continue;
   const k=smooth((unfold-.03)/.95);
   gl.uniform1i(loc.plane??=gl.getUniformLocation(program,'plane'),plane);
   gl.uniform1f(loc.rise??=gl.getUniformLocation(program,'rise'),plane===0?1:sin(k*PI*.5));
   gl.uniform1f(loc.reveal??=gl.getUniformLocation(program,'reveal'),plane===0?1:smooth(k*3.1));
   gl.drawArrays(gl.TRIANGLES,start,count)
  }
 }else{
  flat.save();flat.fillStyle='#030c20';flat.fillRect(0,0,W,H);
  flat.translate(836,stageDrop-130*Math.abs(theta));flat.scale(rain?stageScale:-stageScale,1);
  flat.transform(1,-.66*theta,theta*.78,1+pitchView*.9,-836-theta*440,theta*552-pitchView*480);
  flat.drawImage(mount,0,0);
  flat.clip(terrainPath);
  flat.drawImage(pics[0],0,0,W,H);
  if(t>0){
   if(t>=1)flat.drawImage(pics[1],0,0,W,H);
   else for(let i=0;i<32;i++){
    const v=i/32;
    flat.globalAlpha=smooth((t-.12-(rain?1-v:v)*.55)/.31);
    if(rain)flat.drawImage(pics[1],0,i*29,1672,29,0,i*29,1672,29);
    else flat.drawImage(pics[1],i*52,0,52,941,i*52,0,52,941);
   }
  }
  flat.globalAlpha=1;flat.drawImage(fx,0,0);
  if(rain)flat.drawImage(parasolLayer,0,0);
  flat.restore();
 }
}

// 原画以 1672 × 941 为坐标。装裱、地表、近岸、角色、伞各自投影。
// 与前四卷一致，卷杆在地表以下。装裱只在换卷时取样一次，不会跟着花木摇动。
const stageScale=.953,stageDrop=22;
const stageX=x=>836+(x-836)*stageScale, stageY=y=>y+stageDrop;
const mount=layer(), parasolLayer=layer(), umbrella=parasolLayer.getContext('2d');
let terrainPath, cards;
function makeMount(){
 const g=mount.getContext('2d'),src=pics[0],inner=rain?710:713,front=rain?730:737;
 g.clearRect(0,0,W,H);
 // 锦面延伸到景物下方，转到侧面也不能露出深色裂缝。
 g.fillStyle=rain?'#0f2b30':'#241d36';
 g.fill(new Path2D('M242 408H1430L1572 731H100Z'));
 for(const flip of [false,true]){
  g.save();
  if(flip)g.setTransform(-1,0,0,1,W,0);
  const rear=rain?362:408,top=rain?200:198,end=rain?97:73;
  // 从原图取出锦杆，后端向卷心收进，前端仍和轴头相接。
  const skew=(rain?46:30)/(front-rear);
  g.transform(1,0,-skew,1,front*skew,0);
  const path=new Path2D();
  const half=rain?21:11;
  path.moveTo(top-half,rear+8);path.bezierCurveTo(top-half+2,rear-12,top+half,rear-12,top+half,rear+8);
  path.lineTo(end+(rain?24:16),front);path.lineTo(end-(rain?24:16),front);path.closePath();
  g.clip(path);
  if(flip)g.transform(-1,0,0,1,W,0);
  g.drawImage(src,0,0);g.restore();
 }
 const bottom=rain?749:765;
 g.save();g.beginPath();g.rect(rain?98:73,inner,W-2*(rain?98:73),bottom-inner);
 for(const x of [rain?98:74,rain?1573:1597]){
  g.moveTo(x+26,front);g.ellipse(x,front-2,26,30,0,0,PI*2);
  g.rect(x-21,front-24,42,21)
 }
 g.clip();g.drawImage(src,0,0);
 // 最里面的金边藏在前岸下，与水面相接。
 g.restore();
 g.drawImage(src,130,inner,W-260,2,130,inner-5,W-260,7);
}
function prepareLayers(){
 makeMount();
 // 原画中靠前的两杆不再随景物取样。岸、树根与屋角可盖过后方的轴头。
 terrainPath=new Path2D(rain?
 'M0 0H1672V351L1526 351L1511 342L1506 347L1471 349L1452 354L1446 370L1539 710H133L226 370L220 350L204 349L170 352L162 380L140 402H0Z':
 'M0 0H1672V397L1551 398L1536 391L1511 387L1481 397L1467 397L1458 413L1567 713H105L214 413L201 395L167 394L136 410H0Z');
 // 角色的落脚线取羊蹄和裙摆。近岸单独沿岸沿翻起。
 cards=rain?[
  {foot:672,box:[1170,435,1550,710],outline:'M1188 634L1203 611L1206 594L1227 577L1249 573L1266 535L1284 523L1306 514L1314 488L1338 471L1365 474L1375 451L1399 450L1411 470L1428 479L1449 469L1464 477L1465 501L1491 520L1550 710H1374L1334 689L1267 671L1274 644L1232 643Z'},
  {foot:616,box:[848,335,1010,626],outline:'M879 361L879 410L886 425L894 409L908 392L907 388L900 385L895 368L901 355L922 347L935 348L950 358L942 366L936 369L938 378L960 411L962 421L949 408L932 385L925 390L934 405L963 530L985 576L1000 596L989 612L965 620L931 620L890 618L861 611L880 523L867 523Q854 515 858 470Q860 439 870 428L869 415L874 412L874 361Z'},
  {foot:593,box:[300,427,432,605],outline:'M308 473L341 462L356 453L354 444L365 434L377 443L376 451L398 463L425 474L420 489L398 492L399 525L408 528L406 541L391 544L403 587L348 600L345 580L352 544L330 541L330 526L337 524L337 490L313 490Z'}
 ]:[
  {foot:705,box:[99,555,412,714],outline:'M98 714L141 595L188 607L210 578L241 567L270 575L310 582L354 612L365 661L402 713Z'},
  {foot:671,box:[1002,420,1278,686],outline:'M1011 545L1023 533Q1031 502 1074 509L1087 503L1101 498L1124 493L1131 478L1123 470L1122 449L1132 441L1138 430L1156 433L1168 444L1162 468L1180 461L1187 449L1200 455L1218 446L1238 443L1249 452L1268 446L1266 457L1248 463L1230 463L1215 470L1217 477L1230 485L1230 527L1189 527L1190 484L1202 476L1204 470L1164 485L1178 535L1198 545L1209 557L1208 566Q1238 586 1210 633L1210 678L1190 678L1194 647L1184 638L1166 671L1152 669L1167 637L1110 632L1102 648L1099 678L1082 678L1086 641L1080 669L1062 669L1070 634Q1030 607 1032 564L1014 561Z M1083 517L1096 511L1108 531L1098 539Z'},
  {foot:707,box:[1240,573,1572,714],outline:'M1250 712L1270 660L1292 632L1334 614L1372 617L1408 587L1464 583L1523 597L1570 712Z'}
 ];
 if(!gl)return;
 const g=layer().getContext('2d',{willReadFrequently:true});
 g.clearRect(0,0,W,H);g.fillStyle='#fff';g.fill(terrainPath);
 const cut=g.getImageData(0,0,W,H).data;
 g.clearRect(0,0,W,H);
 g.lineWidth=5;g.strokeStyle='#fff';g.lineJoin='round';
 for(const obj of cards){
  const path=new Path2D(obj.outline);
  g.fill(path,'evenodd');g.stroke(path)
 }
 const silhouettes=g.getImageData(0,0,W,H).data;
 // R 记录立片轮廓，G 记录卷面内缘。BA 存放被遮挡处的补景偏移，
 // 从相邻的非角色像素反取，不会留下双影。两端图共用一份偏移。
 const map=new Uint8Array(W*H*4);
 for(let j=0;j<map.length;j+=4){map[j]=silhouettes[j+3];map[j+1]=cut[j+3];map[j+2]=map[j+3]=128}
 for(const {box:[l,t,r,b]} of cards){
  for(let y=t;y<b;y++)for(let x=l;x<r;x++){
   const i=(y*W+x)*4;
   if(!map[i])continue;
   for(let d=1;d<60;d++){
    let dir=0;
    if(!map[i-d*4]&&map[i-d*4+1])dir=-1;
    else if(!map[i+d*4]&&map[i+d*4+1])dir=1;
    if(dir){map[i+2]=128+dir*(d+Math.min(5,d));break}
    if(!map[i-d*W*4]){map[i+3]=128-d-3;break}
    if(!map[i+d*W*4]&&map[i+d*W*4+1]){map[i+3]=128+d+3;break}
   }
  }
 }
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,tex[3]);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,map);
 upload(4,mount);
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
 return [x+(bud[0]-x)*s-97*lift*sin(PI*s),y+(bud[1]-y)*s-71*lift*sin(PI*s)]
}
function drawPlumFlight(){
 const carried=drag?.key==='ice'&&drag.move>7&&!drag.fired;
 if(!carried&&(age<0||age>1.36||quiet))return;
 let p=carried?[drag.px,drag.py]:flight(age/duration5,launch);
 let u=carried?.25:clamp(age/duration5),shine=carried?1:1-smooth((age-.93)/.38);
 if(!carried){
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
 plum(...p,23+7*sin(u*PI),u*3+time*.46,shine);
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
 for(let i=0;i<146;i++){
  let u=(rng(i+7)+T*(.045+.084*rng(i)))%1;
  dot(254+1147*rng(i+29)+21*sin(6*u+i),55+640*u,1+i%4,sin(u*PI)*(.73-t*.53),'#eef6ff');
 }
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
 if(!quiet&&age>3.39&&age<4.72){
  const a=smooth((age-3.39)/1.33);
  const x=901-194*a+42*sin(8*a),y=282+320*a;
  c.save();c.translate(x,y);c.scale(1,.83+.17*sin(a*11));glow(0,0,26,.38);plum(0,0,16+.8*sin(15*a),a*5,1-smooth((a-.87)/.13));c.restore()
 }
 if(!gl&&!lit){c.globalAlpha=.67;c.fillStyle='#151f42';c.fillRect(1328,254,84,91)}
 for(let e of events){
  const {kind,x,y,at}=e,d=time-at;if(d<0)continue;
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

// Project a ribbed paper surface into the actor layer. The point where the hand grips the shaft stays fixed.
const cap={x:877,y:281,r:160,angle:.03,omega:0,lean:-.073,turn:0,tilt:0,bounce:0,impulse:0,free:false};
const canopy=document.createElement('canvas');canopy.width=328;canopy.height=180;
const paint=canopy.getContext('2d'),frame=paint.createImageData(328,180);
const beads=[],pools=[];
let fabricMap,floralMap,afterTone=0,haloAt=-20;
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
 const px=frame.data;px.fill(0);
 const petalMix=smooth((t-.045)/.24),tinted=dye>=0||dyeAt!==null;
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
  let a=angle+i*PI/10, k=(time*(.55+rng(i))+.12*i)%1;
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
 cap.lean+=(-.075+cap.turn+.038*gust-cap.lean)*spring;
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
let stone=1,pathLight=true,well=0,echoAt=-10,wet=2,strokeX=820,strokeY=644,firstRun=0;
const ends=[489,612,729,837,1045];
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
const eaveY=x=>308-(x-1025)*.148;
function stormTick(dt){
 if(!rain)return;
 moveCap(dt);
 wet=Math.min(2,wet+dt);
 stone+=(Number(pathLight)-stone)*(1-exp(-dt*6));
 well=smooth((time-echoAt)/.24)*(1-smooth((time-echoAt-.27)/1.18));
}
function rainReset(){
 dyeAt=null;previousPigment.fill(0);pigment.fill(0);tintWater();
 stone=1;pathLight=true;wet=2;well=0;echoAt=haloAt=-20;beads.length=pools.length=0;
 Object.assign(cap,{angle:.03,omega:0,lean:-.075,turn:0,tilt:0,bounce:0,impulse:0,y:281})
}
function playRoof(i,remember=true){
 const x=tiles[i],y=eaveY(x),col=colors[dye<0?1:dye];
 pulse('drop',x,y,{floor:541+.13*(x-990),col,i});
 droplet(i);if(remember)keep(i,'roof');
}
function playRoad(i,remember=true,x=480+i*182,y=673){
 x=clamp(x,453,1209);y=clamp(y,626,694);
 wet=0;strokeX=x;strokeY=y;
 pulse('pool',x,y,{i});slateNote(i);if(remember)keep(i,'street')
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
 const i=x<1272?1:x<1350?2:0;
 startWash(i);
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
 const clr=dropsEave,drift=gust*176;
 for(let i=1;i<420+weather*355;i++){
  const u=(rng(i+79)+rainClock*(.54+.62*rng(i+81)))%1;
  const y=46+u*644,x=135+rng(i)*1420-u*drift;
  if(Math.abs(x-878)<141&&y>283&&y<610&&i%8)continue;
  const opacity=(.102+.27*rng(i+50)+weather*.178)*sin(PI*u)*smooth((y-46)/87);
  const h=5+15*rng(i+18)+t*5+weather*9;
  const warm=t>rng(i+9);
  const col=i%5===0?'#fffcea':rng(i+7)<.59?(warm?dropsWarm:dropsCool):(warm?'#ffdf97':'#bbeaff');
  if(gust>.04)inkLine([[x,y],[x-h*gust*.28,y+h]],i%2+1,col,opacity);
  else {c.globalAlpha=clamp(opacity);c.fillStyle=col;c.fillRect(x,y,1+(i%7===1),h)}
 }
 for(let i=0;i<18+weather*15;i++){
  const u=(rng(i+4)+T*(.56+.62*rng(i)))%1,y=492+205*rng(i+10),x=650+(y-482)*.6+(rng(i+15)-.5)*(y-358)*2.52;
  if(x>846&&x<1011&&y<625||x<480||x>1180)continue;
  ring(x,y,2+u*33,.61*(1-u),t>.7?'#ffe0aa':'#caffff')
 }
 for(let i=0;i<31;i++){
  const x=1004+i*14,y=eaveY(x),u=(T*(.74+.57*rng(i+3))+rng(i+386))%1;
  const k=u*u;dot(x-22*gust*k,y+209*k,i%3?2:3,.84*sin(PI*u),clr||'#deffff')
 }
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
 if(t>.46){
  for(let j=0;j<91;j++){
   const a=rng(j+80)*PI*2,d=(t-.46-rng(j)*.071)*3;
   if(d<=0||d>1)continue;
   const x=617+877*d*cos(a),y=404+343*d*sin(a);
   if(x>720&&x<1016&&y>211&&y<615)continue;
   if(j%4===0)spark(x,y,5,sin(d*PI));else dot(x,y,3,sin(d*PI));
  }
 }
}
function rainFX(t,T){
 if(dyeAt!==null){updateWash();tintWater()}
 paintRain(t,T);wave(t,T);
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
  if(!lit){c.globalAlpha=.52;c.fillStyle='#122445';c.fillRect(1076,197,230,56)}
  if(!pathLight){c.globalAlpha=.87;c.fillStyle='#151f42';c.fillRect(341,493,57,36)}
 }
 if(hover==='roof'||drag?.key==='roof'){
  c.font='600 20px "Songti SC",serif';c.textAlign='center';
  tiles.forEach((x,i)=>{if(hints||drag&&active===i)return;c.save();c.globalAlpha=.88;c.fillStyle='#ffefc9';c.shadowColor='#1e0f0c';c.shadowBlur=8;
   c.fillText(tones[i],x,eaveY(x)-17);c.restore()})
 }
 if(pathLight)glow(367,511,63,.13+.049*sin(4.1*T));
 glow(614,422,85,t*.31+well*.45);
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
 drawCanopy(t);
 c=background;flyWater()
}

// Interaction targets use original coordinates, independent of the displayed pixel ratio.
const snowSites=[
 ['ice','冰梅',707,603,86,59,'拾起冰梅，送回枝头'],
 ['branch','梅枝',588,174,400,148,'拂过梅枝，抖落积雪'],
 ['house','暖亭',1376,279,139,106,'轻点暖亭，收放灯火'],
 ['cage','金笼',1211,501,66,66,'轻点金笼，放鸟归梅'],
 ['ram','白羊',1087,577,100,80,'轻抚白羊，看呼气凝霜'],
 ['birds','云鹤',931,414,104,53,'轻唤远鹤，结伴越过雪山'],
 ['frost','冰纹',668,581,298,94,'在冰面上划一笔，画出梅枝']
], rainSites=[
 ['parasol','朱伞',876,278,173,99,'按住朱伞左右转动，松手甩开雨珠'],
 ['silk','彩锦',1318,371,140,113,'选一匹锦，给伞和雨丝染色'],
 ['roof','檐滴',1175,285,204,36,'沿檐滑动，奏一串雨音'],
 ['gate','回音',611,405,76,86,'点拱门，听巷中的回音'],
 ['spire','远塔',749,175,63,75,'点远塔，唤一阵急雨'],
 ['wind','垂柳',347,246,212,134,'轻拂柳梢，改变风向'],
 ['shop','窗灯',1197,199,182,67,'点亮或熄灭织坊的窗灯'],
 ['chrys','白菊',1353,533,130,70,'轻触白菊，让花开进倒影'],
 ['lantern','石灯',368,511,80,85,'点亮或熄灭石灯'],
 ['street','五音',712,641,365,54,'横划积水，奏一段五音']
];
const dialog=document.querySelector('dialog');
let sites=[],traces=[],launch=ice,birdAt=-20,birdOut=false,historyNotes=[],queue=[],stormAt=-30,windOn=false,spin=1,rainClock=0,feedback='',expires=0,hover='',seen=new Set(),lastCode='',lastTap=-10;
const isOpen=k=>k!=='frost'||done;
function currentSites(){return sites.filter(s=>isOpen(s[0])&&!(s[0]==='ice'&&done))}
function guidance(k){
 if(k==='branch'&&done)return '轻拂梅枝，落一阵花雨';
 if(k==='cage'&&birdOut)return '轻唤枝上小鸟，飞回金笼';
 if(k==='parasol'&&done)return '左右转伞，用力一拨甩出雨珠';
 if(k==='gate'&&historyNotes.length)return '轻点拱门，回放刚才的旋律';
 if(k==='wind'&&windOn)return '再拂柳梢，让斜雨归直';
 if(k==='spire'&&time-stormAt<7)return '再点远塔，让雨势渐缓';
 return sites.find(s=>s[0]===k)?.[6]
}
function announce(msg,duration=2){
 feedback=msg;expires=time+duration;label()
}
function label(){
 const cues=rain?['转动朱伞，松手让雨落成锦','伞沿飞雨，落地成珠','彩经随雨，白纬穿巷','秋菊入水，满城织锦','沿檐作曲，轻点拱门听回音']:['把冰上的落梅送回枝头','落梅归枝，雪落无声','金丝沿枝，万蕊迎春','冬至阳生，雪岭初明','在冰面画梅，轻点金笼放鸟'];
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
 target=theta=pitchGoal=pitchView=gesture=active=hints=carry=weather=flash=gust=expires=0;
 birdAt=stormAt=-30;lit=true;lamp=spin=1;dye=-1;birdOut=windOn=false;hover=feedback='';seen.clear();hush();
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
 pics=pair;prepareLayers();if(gl){makeMesh();pics.forEach((p,i)=>upload(i,p))}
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
 if(i===2){if(rain){wet=0;strokeX=874;strokeY=667}note(rain?493.88:659);if(!rain){pulse('powder',bud[0],bud[1]);pulse('branch',clamp(bud[0]+88,270,914),bud[1],{},.38)}}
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
   lit=!lit;note(lit?493.88:293.66,.02,.066,2,.6);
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
   pulse('puff',1016,554);rustle(810,.92,.16,0,.3);note(1174.66,.36,.033,1.31,.35);
   announce('白羊轻嗅，呵气成霜');break;
  case 'branch':
   pulse(done?'branch':'powder',clamp(x,286,966),clamp(y,120,302));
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
 active=i;announce(tones[i]+'　·　点拱门重听',1.35)
}
function atSite(x,y){
 if(!rain&&age>=0&&!done)return '';
 if(hints){for(const [key,,cx,cy] of currentSites()){const [tx,ty]=guideText(key,cx,cy);if(Math.abs(x-tx)<48&&Math.abs(y-ty)<28)return key}}
 if(!rain&&birdOut&&hypot(x-762,y-192)<45)return 'cage';
 if(!rain&&done&&x>396&&x<989&&y>=517&&y<697)return 'frost';

 if(rain){
  if(x>=984&&x<=1460&&Math.abs(y-eaveY(x))<33)return 'roof';
  if(x>1199&&x<1436&&y>301&&y<472)return 'silk';
  if(x>1001&&x<1513&&y>111&&y<250)return 'shop';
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
 return [836+((rain?x:W-x)-836)/stageScale,y-stageDrop]
}
cv.onpointerdown=e=>{
 if(!ready||drag||e.button!==0||!e.isPrimary)return;
 const [x,y]=pos(e),key=atSite(x,y);listen();awakenStreet();
 hover='';expires=0;
 drag={x,y,id:e.pointerId,key,move:0,px:x,py:y,fired:false,stamp:performance.now()};
 cv.setPointerCapture(e.pointerId);
 if(key==='street'||key==='roof')strike(key,x,y,true);
 if(key==='frost')paintFrost(x,y,true);
 if(key==='ice'){resetPlum();announce('移向一处花苞，松手让梅花归枝',5)}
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
  holdPlum(d,x,y);
 }else if(k==='parasol'){
  shakeParasol(dx,dy);
 }else if(k==='street'||k==='roof')strike(k,x,y);
 else if(k==='frost')paintFrost(x,y);
 else if((k==='wind'||k==='branch')&&d.move>28){
  extra(k,d.x,d.y);d.fired=true
 }else if(!k){
  target=clamp(dx/370,-1,1)*.057;
  pitchGoal=clamp(dy/245,-1,1)*.024;
 }
}
function finish(e,cancel){
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag,k=d.key;
 drag=null;target=pitchGoal=gesture=0;
 if(cancel){if(k==='ice')resetPlum();if(k==='parasol')cap.omega=0;expires=0;label();return}
 if(d.fired||k==='street'||k==='roof'||k==='frost')return;
 if(k==='ice'&&d.move>7){begin([d.px,d.py]);return}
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
 ps[1].textContent=rain?'彩经与白经宽窄相间，像密密疏疏的雨脚。横拨朱伞，石板路上渐渐映出原锦里的玫红、墨翠、绛红和白菊。沿屋檐或路面划出五音，点拱门重听最近十二音。':'冬至过后，白昼渐长。借羊与阳的谐音，骑羊太子寄托着冬至阳生的祝愿。送落梅回枝，细看骑羊纹如何顺着枝干织成。冰上可以画梅，金笼里的小鸟也能在枝头和笼间往返。';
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
 c.clearRect(0,0,W,H);c.save();c.beginPath();
 // These paths lie just inside the upper edges of the physical rollers.
 if(rain){c.moveTo(155,63);c.lineTo(1517,63);c.lineTo(1440,356);c.lineTo(1533,708);c.lineTo(139,708);c.lineTo(232,356)}
 else{c.moveTo(225,34);c.lineTo(1447,34);c.lineTo(1447,415);c.lineTo(1555,709);c.lineTo(117,709);c.lineTo(225,415)}
 c.closePath();c.clip();
 events=events.filter(e=>time-e.at<(e.kind==='flock'?6.1:4.5));
 traces=traces.filter(e=>time-e.at<7.2);
 if(rain)rainFX(t,quiet?0:time);else snowFX(t,quiet?0:time);
 c.globalAlpha=1;if(guides&&!drag)drawGuide();c.restore()
}
let last=0;
function tick(ts){
 if(!host)requestAnimationFrame(tick);
 if(!ready||document.hidden||dialog?.open){last=ts;return}
 if(!drag&&ts-last<(quiet?60:16))return;
 const dt=clamp((ts-last)/1000,0,.12);time+=dt;last=ts;
 theta+=(target-theta)*(1-exp(-dt*12));
 pitchView+=(pitchGoal-pitchView)*(1-exp(-dt*12));
 lamp+=(Number(lit)-lamp)*(1-exp(-dt*5));gust+=(Number(windOn)-gust)*(1-exp(-dt*3));
 const storm=time-stormAt;
 weather=smooth(storm*1.5)*(1-smooth((storm-4.4)/2.6));
 flash=quiet?0:exp(-Math.pow((storm-.5)*5,2))*.53;
 if(!quiet)rainClock+=dt*(1+weather*.49);
 if(mist&&rain)mist.g.gain.setTargetAtTime(.049+.031*weather+.016*gust-.019*well,audio.currentTime,.2);
 if(age>=0)age+=dt;stormTick(dt);
 carry=rain?0:age<0?(drag?.key==='ice'&&drag.move>7?1:0):smooth(age*6)*(1-smooth((age-4.43)/.28));
 if(expires>0&&time>expires){expires=0;label()}
 while(queue.length&&queue[0].at<=time){
  const q=queue.shift();if(q.instrument==='roof')playRoof(q.i,false);else playRoad(q.i,false);
 }
 const t=age<0?0:quiet?1:clamp(age/(rain?4.35:5.25));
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
    cv.hidden = true;
    selectedHue = -1;
  }
  function present(progress, interactive, studying) {
    const visible = ready && progress > .001;
    cv.hidden = !visible;
    if (!visible) return;
    unfold = progress;
    const k = smooth(progress/.24);
    cv.style.opacity = k;
    cv.style.pointerEvents = interactive ? 'auto' : 'none';
    if (!interactive || studying) drawStill(studying);
  }
  function drawStill(studying=false) {
    const t = age < 0 ? 0 : quiet ? 1 : clamp(age/(rain?4.35:5.25));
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
    return currentSites().map(([id,,x,y]) => [id,guidance(id),stageX(rain?x:W-x)*960/W,stageY(y)*540/H,0,42]);
  }
  return {
    load(id,enabled) {
      stop();
      // 某些浏览器禁止 file: 页面将邻近 PNG 上传为纹理。只有双击分文件入口时，
      // 通过同仓库的离线合订页打开指定卷，开发服务器仍读取独立原画。
      if (location.protocol === 'file:' && art[names[0]][0].startsWith('雪与雨/画面/')) {
        location.replace('../纹生·星汉长明.html' + location.search + '#v' + id);
        return;
      }
      music = enabled;
      select(id).catch(e => host.error(e));
    },
    stop, center, reset, present, pins, label,
    get moving(){return Math.max(Math.abs(theta),Math.abs(pitchView))>.002},
    highlight(i){selectedHue=i},
    setSound(on){music=on;if(!on)hush();else if(rain)awakenStreet()},
    pause(){center();hush()},
    tick(now){tick(now)},
    capture(){center();drawStill();return cv},
    activate(id){const s=currentSites().find(s=>s[0]===id);if(s)keyboardAction(s)},
    get ready(){return ready},
    get state(){
      return {ready,phase,completed:done,activated:[phase>=1,phase>=2,phase>=3],
        sites:[...seen],dye,lit,birdOut,strokes:traces.length,notes:historyNotes.map(q=>q.i),
        angle:cap.angle,droplets:beads.length,site5,tilt:theta,pitch:pitchView};
    }
  };
}
