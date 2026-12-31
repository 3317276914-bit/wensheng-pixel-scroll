'use strict';
const silk=/*silk*/[], $=id=>document.getElementById(id),cv=$('view'),W=1672,H=941;
const layer=()=>Object.assign(document.createElement('canvas'),{width:W,height:H}), fx=layer(), c=fx.getContext('2d');
const gl=cv.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true}),flat=gl?null:cv.getContext('2d');
const names=['踏雪寻梅','锦城听雨'], clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=t=>(t=clamp(t),t*t*(3-2*t)),{sin,cos,PI,hypot,exp}=Math;
const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches;
let rain=false,pics=[],ready=false,loadId=0,theta=0,target=0,time=0,age=-1,done=false,events=[],drag=null,hints=0,gesture=0,active=0,phase=0;
let lamp=1,lit=true,gust=0,weather=0,dye=-1,flash=0,carry=0;
const VS=`#version 300 es
in vec3 point;
out vec2 uv;
uniform float angle;
uniform float mode;
void main(){
 uv=point.xy;
 // Reconstruct camera coordinates at the ground contact. Camera pitches towards the silk.
 float horizon=mix(-1230.,-1890.,mode),f=2400.;
 float pitch=atan((470.5-horizon)/f),cp=cos(pitch),sp=sin(pitch);
 vec2 pos=uv*vec2(1672.,941.)-vec2(836.,470.5);
 float base=point.z-470.5;
 float Y=sin(pitch)*f+96.*cp;
 float z=Y/(sp+cp*base/f);
 float d=(base-pos.y)*z/f;
 z-=d*sp/max(.4,cp-pos.y*sp/f);
 vec3 V=vec3(pos*z/f,z);
 float a=V.x,b=cp*(V.z-f)-sp*(V.y-96.);
 float shift=b*(cos(angle)-1.)+a*sin(angle);
 V.x=a*cos(angle)-b*sin(angle);
 V.y-=shift*sp; V.z+=shift*cp;
 gl_Position=vec4(V.xy*vec2(f/836.,-f/470.5),0.,V.z);
 // Mirror the finished snow projection, keeping the art and effects in one coordinate system.
 if(mode<.5)gl_Position.x=-gl_Position.x;
}`;
const FS=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 outColor;
uniform sampler2D a,b,fx;
uniform vec2 landing;
uniform vec3 ink;
uniform float mode,t,clockTime,lamp,weather,flash,carry,stone,well,wet,strokeX,strokeY;
float disk(vec2 p,vec2 center,vec2 size){return 1.-smoothstep(.5,1.,length((p-center)/size));}
float sat(float x){return clamp(x,0.,1.);}
float noise(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
void main(){
 vec2 p=uv*vec2(1672.,941.);
 float x=p.x,y=p.y,edge=min(x,1672.-x);
 vec3 first=texture(a,uv).rgb,second=texture(b,uv).rgb;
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
  float home=.482+.238*nearGate+.024*sin(uv.y*21.+x*.02);
  delay=mix(home,lane,river);
  span=.17;
  if(water>.002){
    vec2 dr=(p-vec2(strokeX,strokeY))*vec2(1.,4.4);
    float radial=length(dr)-wet*215.;
    float kick=1.95*exp(-abs(radial)*.016)*sin(radial*.16)*(1.-sat(wet/1.63));
    float swell=(.47+.37*weather+.22*well)*sin(y*.55+clockTime*3.9+.45*sin(x*.204))+.24*sin(2.1*y+clockTime*2.2);
    vec2 duv=vec2(.00071*swell,.00074*swell+.0023*kick)*water;
    first=texture(a,uv+duv).rgb;second=texture(b,uv+duv).rgb;
    second+=.1*abs(kick)*vec3(.98,.8,.44);
    first+=.13*abs(kick)*vec3(.7,.87,1.);
  }
 }
 float k=smoothstep(delay,delay+span,t+.018*(n-.5));
 if(t>=.999)k=1.;
 if(t<=0.)k=0.;
 vec3 col=mix(first,second,k);
 float h=sin(81.*uv.x+sin(y*.51)+clockTime*2.1)+sin(71.*uv.y+x*.18-clockTime*2.8);
 col+=vec3(1.,.86,.63)*water*(.046*h*max(0.,col.r+col.b-.65)+.13*(1.-abs(2.*k-1.))*n);

 if(mode<.5){
   float room=disk(p,vec2(1375.,295.),vec2(124.,78.));
   float bulb=smoothstep(.15,.49,col.r-.52*col.b);
   col=mix(col,col*vec3(.24,.34,.54),room*bulb*(1.-lamp));
   if(carry>0.){
    float erased=disk(p,vec2(707.,610.),vec2(36.,37.));
    vec3 shallow=mix(texture(a,uv+vec2(-.041,.001)).rgb,texture(b,uv+vec2(-.041,.001)).rgb,k);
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
 vec4 light=texture(fx,uv);
 col=mix(col,light.rgb,light.a);
 // Continuous navy margin outside the two rods. Never apply effects across the brocade strip.
 float vign=smoothstep(0.,114.,edge)*smoothstep(0.,mode>.5?95.:119.,y)*(1.-smoothstep(784.,932.,y));
 if(mode>.5){vign*=1.-smoothstep(786.,902.,y);}
 if(mode<.5){
  vign*=1.-.65*(1.-smoothstep(15.,136.,y))*(1.-smoothstep(468.,745.,x));float edgeCut=(1.-smoothstep(326.,399.,y))+(smoothstep(326.,399.,y)*smoothstep(161.-(y-405.)*.38,177.-(y-405.)*.38,edge));
  vign*=edgeCut;
 }
 outColor=vec4(mix(vec3(.012,.047,.125),col,vign),1.);
}`;
let program,mesh,count,tex=[];
function init(){
 const G=gl; program=G.createProgram();
 for(const [typ,src] of [[G.VERTEX_SHADER,VS],[G.FRAGMENT_SHADER,FS]]){
  const s=G.createShader(typ);G.shaderSource(s,src);G.compileShader(s);if(!G.getShaderParameter(s,G.COMPILE_STATUS))throw Error(G.getShaderInfoLog(s));G.attachShader(program,s);
 }
 G.linkProgram(program);if(!G.getProgramParameter(program,G.LINK_STATUS))throw Error(G.getProgramInfoLog(program));G.useProgram(program);
 mesh=G.createBuffer();G.bindBuffer(G.ARRAY_BUFFER,mesh);let attr=G.getAttribLocation(program,'point');G.enableVertexAttribArray(attr);G.vertexAttribPointer(attr,3,G.FLOAT,false,0,0);
 for(const [i,n] of ['a','b','fx'].entries()){
  const t=G.createTexture();tex.push(t);G.activeTexture(G.TEXTURE0+i);G.bindTexture(G.TEXTURE_2D,t);
  for(const k of [G.TEXTURE_MIN_FILTER,G.TEXTURE_MAG_FILTER])G.texParameteri(G.TEXTURE_2D,k,G.LINEAR);
  for(const k of [G.TEXTURE_WRAP_S,G.TEXTURE_WRAP_T])G.texParameteri(G.TEXTURE_2D,k,G.CLAMP_TO_EDGE);
  G.uniform1i(G.getUniformLocation(program,n),i);
 }
 G.clearColor(.012,.047,.125,1);
}
if(gl)init();
function depth(x,y){
 // Ground-contact rows for the buildings, trees and figures. The entire foreground is coplanar.
 let z=Math.max(y,rain?412:410);
 function stand(cx,rx,top,foot,fade=65){
  let k=smooth((rx+fade-Math.abs(x-cx))/fade)*smooth((y-top+218)/218)*smooth((foot+18-y)/36);
  z+=(foot-z)*k;
 }
 if(rain){
  stand(626,126,104,454,137);
  stand(346,119,115,577,127);stand(1280,216,43,552,185);
  stand(914,124,265,613,174);stand(1359,99,438,674,114);
 }else{
  stand(474,258,54,547,143);stand(849,100,125,520,118);stand(339,87,324,563);
  stand(1350,125,95,471,145);stand(1126,105,473,668,70);
 }
 let edge=Math.min(x,W-x),side=rain?233-(y-370)*.26:225-(y-410)*.39;
 return y+(z-y)*smooth((edge-side)/112)*(1-smooth((y-672)/32));
}
function makeMesh(){
 const vertices=[],nx=176,ny=100;
 function vert(i,j){const u=i/nx,v=j/ny;vertices.push(u,v,depth(u*W,v*H))}
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  vert(i,j);vert(i+1,j);vert(i,j+1);vert(i+1,j);vert(i+1,j+1);vert(i,j+1);
 }
 count=vertices.length/3;gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
}
function upload(i,src){const G=gl;G.activeTexture(G.TEXTURE0+i);G.bindTexture(G.TEXTURE_2D,tex[i]);G.texImage2D(G.TEXTURE_2D,0,G.RGBA,G.RGBA,G.UNSIGNED_BYTE,src)}
const loc={};
function render(t){
 if(gl){
  gl.clear(gl.COLOR_BUFFER_BIT);upload(2,fx);
  for(const [n,v] of Object.entries({angle:theta,mode:+rain,lamp,weather,flash,stone,well,wet,strokeX,strokeY,carry,t,clockTime:quiet?0:time}))gl.uniform1f(loc[n]??=gl.getUniformLocation(program,n),v);
  gl.uniform3fv(loc.ink??=gl.getUniformLocation(program,"ink"),reflectedInk);
  gl.uniform2f(loc.landing??=gl.getUniformLocation(program,"landing"),bud[0],bud[1]);
  gl.drawArrays(gl.TRIANGLES,0,count);
 }else{
  flat.setTransform(rain?1:-1,0,0,1,rain?0:W,0);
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
 }
}
