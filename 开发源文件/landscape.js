'use strict';
// All coordinates are authored on a pixel grid. Seeded brush strokes stay still across frames.
const {sin,cos,PI,abs,pow,round,floor,sqrt,min,max,atan2}=Math, clamp=(x,a=0,b=1)=>max(a,min(x,b)),tau=2*PI;
let key=13;
function rand(){key=(Math.imul(1664525,key)+1013904223)>>>0;return key/4294967296}
const R=(a,b)=>a+rand()*(b-a),I=(a,b)=>floor(R(a,b+1)),pick=a=>a[floor(rand()*a.length)];
const gaussian=()=>rand()+rand()+rand()+rand()-2;
function sheet(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;const p=c.getContext('2d');p.imageSmoothingEnabled=false;return p;
}
function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))}
function dot(c,x,y,col,s=1){rect(c,x,y,s,s,col)}
function ramp(c,y,h,colors){const g=c.createLinearGradient(0,y,0,y+h);colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g}
function glow(c,x,y,rx,ry,col){
 c.save();c.translate(round(x),round(y));c.scale(rx,ry);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');rect(c,-1,-1,2,2,g);c.restore()
}
function line(c,x,y,u,v,col,w=1){
 let n=max(1,Math.ceil(max(abs(u-x),abs(v-y))));for(let i=0;i<=n;i++)dot(c,x+(u-x)*i/n-w/2+.5,y+(v-y)*i/n-w/2+.5,col,w)
}
function path(c,pts,col,w=1){for(let i=2;i<pts.length;i+=2)line(c,pts[i-2],pts[i-1],pts[i],pts[i+1],col,w)}
function poly(c,a,col){
 let ys=a.filter((_,i)=>i%2),y0=max(0,Math.ceil(min(...ys))),y1=min(c.canvas.height,Math.ceil(max(...ys)));
 for(let y=y0;y<y1;y++){let hits=[];for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
  let v=a[i+1],u=a[j+1];if((v>y)!=(u>y))hits.push(round(a[i]+(y-v)*(a[j]-a[i])/(u-v)))}
 hits.sort((a,b)=>a-b);for(let i=0;i<hits.length;i+=2)rect(c,hits[i],y,hits[i+1]-hits[i],1,col)}
}
function oval(c,x,y,w,h,col){for(let i=-floor(h);i<=h;i++){let t=round(w*sqrt(max(0,1-i*i/(h*h))));rect(c,x-t,y+i,t*2+1,1,col)}}
function diamond(c,x,y,r,col){for(let j=-r;j<=r;j++)rect(c,x-r+abs(j),y+j,2*(r-abs(j))+1,1,col)}
function gleam(c,x,y,r,col){rect(c,x-r,y,r*2+1,1,col);rect(c,x,y-r-1,1,2*r+3,col);if(r>2)diamond(c,x,y,2,col)}
function skyArt(){
 key=32;const c=sheet(1440,860);c.translate(240,160);
 rect(c,-240,-160,1440,860,ramp(c,-60,420,['#111733','#121935','#1d2951','#434270','#a56680','#fbb272','#413252']));
 glow(c,490,218,310,130,'#ffab6366');
 // A broad diagonal drift of ultramarine and violet stardust
 for(let j=0;j<4600;j++){let x=R(110,920),y=310-x*.46+17*sin(x*.02)+gaussian()*45;
  if(j<300)glow(c,x,y,I(10,38),I(5,24),pick(['#738bff14','#ae77fa10','#44baff12']));
  else dot(c,x,y,pick(['#94d5ff2b','#fff3d732','#94a9ff3c','#e5aaff2c']))}
 for(let j=0;j<1250;j++){let x=I(-220,1200),y=I(-80,237),s=rand();if(y<97&&x<251)continue;
 if(s>.967){glow(c,x,y,6,6,'#ffc58e50');gleam(c,x,y,1,'#ffe3a1')}else dot(c,x,y,pick(['#fff6df95','#9ec7ff87','#ffc082b0','#d6d3ff55','#dfd7e83f']))}
 // wind-blown tiers of evening cloud, with bands of rim light
 for(let i=0;i<40;i++){const sign=i%2?1:-1,x=480+sign*R(120,530),y=I(107,237),w=I(35,173);
 const top=y<160?'#56507e':'#965a79',base=y<160?'#363862':'#724d71';
 c.globalAlpha=R(.35,.78);
 for(let j=0;j<14;j++){let cx=x+gaussian()*w*.33,cy=y-I(0,7),rw=R(.07,.3)*w;oval(c,cx,cy,rw,I(1,6),base);rect(c,cx-rw,cy+2,rw*1.8,1,top)}
 rect(c,x-w*.55,y+4,w,1,y<160?'#796296':'#ffa475');rect(c,x-w*.72,y+7,w*.47,1,'#fda37a')
 }c.globalAlpha=1;
 let f=c.createLinearGradient(0,204,0,352);['#10173300','#22204455','#171832ec','#0c1229'].forEach((s,i)=>f.addColorStop(i/3,s));rect(c,-240,204,1440,496,f);
 glow(c,480,365,530,205,'#5a38585c');glow(c,480,467,440,44,'#241933b0');
 // darken ends so the silk is visibly suspended
 for(const x of [-90,1050])glow(c,x,244,395,252,'#080f26ee');
 for(let i=0;i<270;i++)dot(c,R(-30,1010),R(320,518),pick(['#d4ae713b','#ffe5984d','#97b5ff2e']));
 const fade=c.createLinearGradient(0,-160,0,-42);fade.addColorStop(0,'#0b1126');fade.addColorStop(1,'#0b112600');rect(c,-240,-160,1440,118,fade);
 for(let x of [-240,1200]){let a=x<0?1:-1;let edge=c.createLinearGradient(x,0,x+160*a,0);edge.addColorStop(0,'#0b1126');edge.addColorStop(1,'#0b112600');rect(c,x,-160,160*a,860,edge)}
 return c
}
function curve(pts,x){for(let i=2;i<pts.length;i+=2)if(x<=pts[i])return pts[i-1]+(pts[i+1]-pts[i-1])*(x-pts[i-2])/(pts[i]-pts[i-2]);return pts.at(-1)}
function cloth(){
 key=83;const c=sheet(800,460);
 rect(c,0,0,800,460,'#8f4647');
 for(let rot=0;rot<2;rot++){
 c.save();if(rot){c.translate(800,460);c.rotate(PI)}
 rect(c,0,0,800,54,'#8e3541');
 for(let x=0;x<800;x+=40){
 diamond(c,x,23,21,'#af5942');diamond(c,x,23,19,'#f2b65e');diamond(c,x,23,17,'#614461');diamond(c,x,23,12,'#c15c3e');diamond(c,x,23,8,'#ffcf73');diamond(c,x,23,4,'#84303c');
 for(let a of [-1,1]){path(c,[x+10,23,x+5,23,x+5,23+a*4,x,23+a*9,x-5,23+a*4,x-5,23,x-10,23],'#ffcb62',2);diamond(c,x+20,23+a*9,4,'#ed9754');diamond(c,x+20,23+a*9,2,'#4f364c')}
 }
 for(let y of [1,4,41,45,52])rect(c,0,y,800,2,'#ffbe67');
 for(let x=0;x<800;x+=6)rect(c,x,47,3,4,'#de9043');
 c.restore()}
 for(let x of [0,774]){rect(c,x,0,26,460,'#a94a40');for(let y=0;y<=460;y+=32){diamond(c,x+13,y,12,'#f0ac5d');diamond(c,x+13,y,9,'#64304a');diamond(c,x+13,y,4,'#ec864b')}
 for(let dx of [1,4,21,24])rect(c,x+dx,0,1,460,'#ffda79')}
 for(let i=0;i<31000;i++)rect(c,I(0,799),I(0,459),1,3,pick(['#fff7a627','#60254033']));
 return c
}
function rollArt(){
 const c=sheet(460,64);rect(c,0,0,460,64,'#a64539');
 for(let x=0;x<460;x+=18)for(let y=0;y<64;y+=16){diamond(c,x,y,8,'#ec954d');diamond(c,x,y,6,'#a34232');diamond(c,x,y,3,'#ffd573')}
 for(let x of [0,3,14,18,23,436,441,445,456,459])rect(c,x,0,2,64,'#ffe697');
 for(let i=0;i<64;i++)rect(c,0,i,460,1,'rgba(40,9,41,'+(.25+.25*cos(i/64*tau))+')');
 return c
}
