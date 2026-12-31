'use strict';
const silk=/*silk*/[], $=id=>document.getElementById(id),cv=host?.canvas||$('view'),W=1672,H=941;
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
