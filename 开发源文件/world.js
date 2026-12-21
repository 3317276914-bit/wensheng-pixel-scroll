'use strict';
const $=s=>document.getElementById(s),view=$('scene'),screen=view.getContext('2d',{alpha:false});
let W,H,X,Y,kx,ky,then=performance.now(),t=0,yaw=0,tilt=0,aimX=0,aimY=0,hold=null,quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
let opening=quiet?1:0,epoch=0,portrait=null;
const sky=skyArt(),silk=cloth(),rod=rollArt(),ridges=[0,1,2,3].map(range);
const far=farBank(),lake=lakeArt(ridges),watchBank=bankPlate(),mid=shorePlate(),near=closeBank(),front=frontBank(),pathArt=trail();
const walkers=[0,1,2].map(pilgrim),horses=Array.from({length:6},(_,k)=>[-1,0,1].map(j=>packHorse(k,j)));
const flags=[0,1,2,3].map(pennant);
const lights=[[298,117,-.58],[375,84,-.58],[466,113,-.58],[556,72,-.58],[646,99,-.58]];
const lit=lights.map(()=>false),when=lights.map(()=>-100);
const effects={tree:-99,horse:-99,lake:-99,fire:-99};
let fire=false,finished=-99,hover='',pins=[],leafFall=[];
key=481;
const ripples=Array.from({length:238},()=>[I(289,741),I(291,409),R(.6,2),R(0,6),I(2,15)]);
const dust=Array.from({length:106},()=>[I(0,960),I(8,215),R(0,tau)]);
// Each card has only a pair of screen coordinates, a baseline and a parallax factor.
// All controls use the same 2D transform as the painted artwork.
let pan=0,pitch=0,slant=0,stretch=1;
function shift(d){return [-round(29*d*pan),round(10*d*pitch)]}
function point(x,y,d){
 const [dx,dy]=shift(d);
 return [X+round((x-480)*stretch)+dx,Y+round(y+dy+slant*(x-480))]
}
function onCard(d,baseline,draw,animated=true){
 const [dx,dy]=shift(d),u=animated?smooth((opening-.145*(d+1))/.71):1;
 if(u<.002)return;
 screen.save();
 screen.translate(X+dx,Y+dy+baseline);
 screen.transform(stretch,slant,0,u,0,0);
 screen.translate(-480,-baseline);
 screen.globalAlpha=clamp(u*2.8);
 draw(screen);
 screen.restore()
}
function hinge(c,d,foot,paint){
 onCard(d,foot,g=>{g.drawImage(c.canvas,0,0);if(paint)paint(g)})
}
const backY=257,frontY=429;
function atEdge(y,s){
 let v=(y-backY)/(frontY-backY),x=480+s*(306+v*108);return point(x,y,v*2-1)
}
function frame(){
 // A woven trapezoid painted in strips with two illustrated scroll ends.
 for(let y=backY;y<=frontY;y++){
 let v=(y-backY)/(frontY-backY),w=round(306+108*v);
 let [dx,dy]=shift(v*2-1),sy=round(y+dy);
 screen.setTransform(stretch,slant,0,1,X+dx,Y+sy);
 screen.drawImage(silk.canvas,0,min(459,floor(v*460)),800,1,-w,0,2*w,2);
 }
 screen.resetTransform();
 onCard(1,frontY,g=>{
 rect(g,66,430,828,4,'#71354b');rect(g,66,430,828,1,'#f6ac55');rect(g,66,434,828,1,'#aa5051')
 },false)
}
function edges(){
 for(let side of [-1,1]){
 let [ax,ay]=atEdge(backY,side),[bx,by]=atEdge(frontY,side);
 oval(screen,ax,ay-4,7,7,'#d17842');
 screen.save();
 let angle=atan2(by-ay,bx-ax),len=Math.hypot(by-ay,bx-ax);
 screen.translate(ax,ay-4);screen.rotate(angle);
 screen.drawImage(rod.canvas,0,-7,len,15);
 rect(screen,0,-6,len,1,'#ffc35c');rect(screen,0,5,len,1,'#92403b');rect(screen,0,0,len,1,'#ffda797f');
 screen.restore();
 [9,8,6,5,4,2].forEach((r,i)=>oval(screen,bx,by-3,r,r,['#91394a','#f7a752','#9d443a','#ffd477','#af5136','#ffcc67'][i]))
 }
}
const border=[[-30,0],[990,0],[990,199],[825,199],[781,262],[874,408],[86,408],[179,262],[135,199],[-30,199]];
function contours(){
 // The upper silhouette remains open to the sky. Only the ground is trimmed to the brocade.

 screen.beginPath();
 border.forEach(([x,y],i)=>{
 let d=clamp((y-backY)/172)*2-1;
 let [u,v]=point(x,y,d);screen[i?'lineTo':'moveTo'](u,v)});
 screen.closePath();screen.clip()
}
function night(c){
 c.drawImage(sky.canvas,X-720,Y-160);
 if(portrait)c.drawImage(portrait.canvas,0,0);
 for(let [x,y,p] of dust)if(sin(t*1.8+p)>.36)dot(c,X-480+x,Y+y,'#ffe0ab')
}
function stars(){
 for(let i=0;i<5;i++){
 let [x,y]=point(...lights[i]),s=lit[i],a=t-when[i],u=hover==='star'+i,b=.5+.5*sin(t*2+i*4);
 glow(screen,x,y,23,23,s?'#ffb243bc':'#ffd08150');
 if(s||u)glow(screen,x,y,42,42,'#ff9d495c');
 let r=(s?10:6)+(u?3:0)+round(b*2);
 if(a<1.1)for(let j=0;j<19;j++){let v=j*2.4;dot(screen,x+cos(v)*a*27,y+sin(v)*a*27,'#ffea97',a<.6?2:1)}
 diamond(screen,x,y,s?5:3,'#ffb65c');gleam(screen,x,y,r,'#ffdc87');diamond(screen,x,y,s?3:2,'#fffce2');
 for(let dx of [-1,1])for(let dy of [-1,1])dot(screen,x+dx*(r-1),y+dy*(r-1),'#ffc363');
 if(s){line(screen,x-4,y-4,x+4,y+4,'#ffe395');line(screen,x+4,y-4,x-4,y+4,'#ffe395');dot(screen,x,y,'#fff')}
 }
 if(t-finished<5){let a=t-finished;
 for(let i=0;i<34;i++){let j=a*1.4-i*.035;if(j>0&&j<1.75)rect(screen,X+246-j*274,Y+21+j*84,3,1,i<6?'#fffbd9':'#ffd58490')}}
}
function waterLight(c){
 for(let [x,y,r,p,w] of ripples){let q=sin(t*r+p);c.globalAlpha=.13+.12*q;rect(c,x+q*6,y,w,1,'#ffecbd')}c.globalAlpha=1;
 for(let i=0;i<5;i++)if(lit[i]){
 let x=485+(lights[i][0]-475)*.57,y=328+(i%2)*23,f=clamp(.25+(t-when[i])/.8);c.globalAlpha=f;
 glow(c,x,y,32,30,'#ffad5490');
 for(let j=0;j<19;j++){
 let u=sin(t*2.5+j*44+i),v=cos(j*91+i+sin(t*2));
 rect(c,x+v*8+u*3,y+j*1.4-13,2+8*abs(u),1,j%3?'#ffd789cd':'#fff6b9')}
 c.globalAlpha=1}
 let age=t-effects.lake;
 if(age<4)for(let j=0;j<4;j++){let a=age-j*.38;if(a<0)continue;c.globalAlpha=clamp(1-a/2.8);
 for(let i=0;i<125;i++){let f=i*tau/125;rect(c,492+cos(f)*a*29,358+sin(f)*a*10,3,1,'#b2ecff')}c.globalAlpha=1}
 if(age<1){let u=492-19+age*38,f=358-sin(age*PI)*19;oval(c,u,f,4,2,'#ffd47a');diamond(c,u-5,f,2,'#e96e30')}
}
function signal(c){
 paste(c,flags[round(1.5+sin(t*2)*1.48)],687,195,29,30);
 if(!fire)return;
 let x=646,y=246;
 glow(c,x+1,y+13,23,5,'#ff9a4c69');glow(c,x+23,y+2,14,13,'#ed813126');
 glow(c,x,y,17,11,'#ff8435b4');glow(c,x,y-1,6,6,'#ffb43cc6');
 for(let j=-3;j<=3;j++){
 let h=round(2+(3-abs(j))*1.1+sin(t*6+j)*1.2);
 rect(c,x+j,y-h,1,h,'#ff7c26');rect(c,x+j,y-h*.6,1,max(1,round(h*.6)),'#ffdc67')}
 for(let i=0;i<31;i++){
 let a=(i/31+t*.18)%1;if(a>(t-effects.fire)*.18)continue;
 let dx=-a*a*23+sin(a*10-t*1.4)*(1+a*2);
 c.globalAlpha=.42*(1-a);
 oval(c,x+dx,y-6-53*a,1.3+a*4,1.5+a*1.4,i%2?'#ffcf9f':'#fff2db')
 }c.globalAlpha=1
}
function company(c){
 const age=t-effects.horse;
 const nod=round(5*clamp(sin(clamp(age/2.4)*PI)*1.45));
 const rest=round(1+sin(t*1.7)),wind=round(1+sin(t*1.22));
 glow(c,316,336,52,32,'#ffad5c47');
 path(c,[313,349,318,345,319-round(nod*.4),330+nod],'#66394a');
 // Cast shadows point toward the viewer and fade into the trail.
 for(let [x,w] of [[303,8],[339,11]]){
 for(let j=0;j<19;j++)rect(c,x-w-j*.87,369+j,2*w-j*.41,1,'rgba(72,39,72,'+(.67-j*.033)+')');
 oval(c,x,369,w+1,2,'#623748ba')}
 paste(c,horses[nod][wind],340,370,51,56);
 paste(c,walkers[rest],303,369,43,50);
 glow(c,313,355,13,13,'#ff93255e');glow(c,313,369,14,3,'#ff9c3e73');
}
function boughs(c){
 let u=t-effects.tree;
 let dx=u<2?round(3*sin(u*12)*Math.exp(-u*1.8)):0;
 oval(c,198,366,42,5,'#502d4999');paste(c,oldTree,212+dx,368,199,179);
 for(let f of leafFall){let a=(t-f.start)/f.d;if(a<0||a>1)continue;let x=f.x+37*a+sin(a*11+f.p)*14,y=f.y*(1-a)+363*a;
 rect(c,x,y,3,2,f.col);dot(c,x+2,y-1,'#ffdc56')}
}
function draw(){
 pan=yaw/15;pitch=tilt/5;stretch=1-.018*pan*pan;slant=pan*.052;
 screen.resetTransform();rect(screen,0,0,W,H,'#0b1126');night(screen);frame();
 screen.save();contours();
 for(let i=0;i<4;i++)hinge(ridges[i],-.97+i*.145,277);
 onCard(-.6,260,c=>{
 glow(c,469,224,105,52,'#ff985441');
 for(let i=0;i<4;i++){let u=486+73*sin(t*.042)-i*10,b=181+abs(i-1)*4+3*sin(t*.6+i*.4),dy=round(2*cos(t*3.2+i*.8));path(c,[u-3,b-dy,u,b,u+3,b-dy],'#684763')}
 });
 hinge(far,-.36,289);
 hinge(lake,.04,408,waterLight);
 hinge(watchBank,-.21,312,signal);
 hinge(mid,.10,341);
 hinge(near,.46,399);
 hinge(front,.83,408);
 hinge(pathArt,.46,408);
 onCard(.75,400,c=>{
 for(let [x,y] of [[210,389],[268,390],[399,397],[552,389],[642,391],[733,382]]){
 for(let j=0;j<5;j++){let b=cos(t*1.3+j*5+x);if(b>-.3){let px=x+21*sin(x+j*73+t*.43),py=y-11-10*sin(j*50+t*.81+y);glow(c,px,py,5,5,'#ffc05b77');dot(c,px,py,'#ffdb6e',b>.85?2:1)}}}
 });
 screen.restore();edges();
 // The nearest paper cutout stands in front of the roll so its crown is never sliced.
 onCard(.46,369,c=>{boughs(c);company(c)});stars();updatePins()
}
let audioCtx,enabled=false,timer;
function bell(i,duration=1.8,vol=.055){
 if(!enabled||!audioCtx)return;const a=audioCtx,n=a.currentTime;
 for(let p of [1,2,3]){let o=a.createOscillator(),g=a.createGain();o.frequency.value=[293.66,329.63,369.99,440,493.88,587.33,659.25][i]*p;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(vol/(p*p),n+.024);g.gain.exponentialRampToValueAtTime(.00001,n+duration/p);o.connect(g).connect(a.destination);o.start();o.stop(n+duration)}
}
function toast(s){$('toast').textContent=s;$('toast').classList.add('on');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('on'),2300)}
function label(id,s,active){$(id).title=s;$(id).setAttribute('aria-label',s);if(active!==undefined)$(id).setAttribute('aria-pressed',active)}
$('sound').onclick=()=>{if(!audioCtx)audioCtx=new AudioContext();audioCtx.resume();enabled=!enabled;$('mute').style.display=enabled?'none':'';label('sound',enabled?'关闭声音':'开启声音',enabled);if(enabled)bell(3)};
$('hint').onclick=()=>{let active=$('targets').classList.toggle('show');label('hint',active?'收起互动提示':'显示互动提示',active);if(active)toast('轻触星辰，也可探访四处微光')};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('当前浏览器暂不支持全屏')}};
document.onfullscreenchange=()=>label('full',document.fullscreenElement?'退出全屏':'全屏');
function center(){hold=null;aimX=aimY=0}
$('reset').onclick=center;
function progress(){
 const count=lit.filter(Boolean).length;
 document.querySelectorAll('#beads i').forEach((e,i)=>e.classList.toggle('lit',lit[i]));
 $('status').textContent=count===5?'五星齐明，星河入锦':count?'已点亮 '+count+' / 5 颗星':'轻触星辰，点亮五星';
 $('again').hidden=!count;
}
function activate(id){
 opening=1;
 if(id.startsWith('star')){
 let i=+id.slice(-1);bell(i);if(lit[i])return;
 lit[i]=true;when[i]=t;pins[i].b.setAttribute('aria-pressed','true');progress();
 if(lit.every(Boolean)){finished=t;[0,2,3,5].forEach((a,j)=>setTimeout(()=>{if(lit.every(Boolean))bell(a)},260+j*210))}
 }else{
 effects[id]=t;
 if(id==='tree'){key=round(t*100);leafFall=Array.from({length:34},()=>({start:t+rand()*.9,d:R(2,3.8),x:R(150,263),y:R(219,281),p:R(0,7),col:pick(['#ffc854','#f58021','#c9511e'])}));bell(6)}
 if(id==='fire'){fire=!fire;$('fire').setAttribute('aria-pressed',fire);bell(fire?3:0)}
 if(id==='horse')bell(1,1,.035);
 if(id==='lake')bell(5,.8)
 }
}
$('again').onclick=()=>{center();leafFall=[];fire=false;$('fire').setAttribute('aria-pressed','false');for(let k in effects)effects[k]=-99;epoch=0;opening=quiet?1:0;lit.fill(false);finished=-99;pins.slice(0,5).forEach(p=>p.b.setAttribute('aria-pressed','false'));progress()};
function tip(p){hover=p.id;let b=$('bubble');b.textContent=p.title;b.style.left=p.b.style.left;b.style.top=(parseFloat(p.b.style.top)-p.b.offsetHeight/2-4)+'px';b.hidden=false}
function untip(){hover='';$('bubble').hidden=true}
function pin(id,title,loc,size){
 const b=document.createElement('button'),p={id,title,loc,b,size};b.className='target '+(id.startsWith('star')?'star':'secret');b.id=id;b.setAttribute('aria-label',title);if(id.startsWith('star'))b.setAttribute('aria-pressed','false');$('targets').append(b);
 b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!hold)tip(p)};b.onpointerleave=untip;b.onfocus=()=>{if(b.matches(':focus-visible'))tip(p)};b.onblur=untip;
 b.onclick=e=>{if(!e.detail)activate(id)};pins.push(p)
}
lights.forEach((p,i)=>pin('star'+i,'点亮第'+'一二三四五'[i]+'颗星',p,38));
pin('tree','轻摇胡杨',[205,258,.46],107);pin('horse','轻抚马儿',[340,343,.46],51);pin('fire','点燃或熄灭烽火',[646,246,-.21],47);pin('lake','轻触湖面',[492,358,.04],73);
function updatePins(){
 for(let p of pins){
 let [x,y]=point(...p.loc),s=p.b.style;
 s.left=round(x*kx)+'px';s.top=round(y*ky)+'px';
 const size=max(p.id.startsWith('star')?32:35,round(p.size*kx));s.width=s.height=size+'px';
 if(p.id==='fire'){
 const [tx,ty]=point(697,224,-.21);
 s.left=round((tx+x)*kx/2)+'px';s.top=round((ty+y)*ky/2)+'px';
 s.width=max(46,round((abs(tx-x)+54)*kx))+'px';s.height=max(40,round((abs(ty-y)+46)*ky))+'px'
 }
 if(hover===p.id)tip(p)}
}
const main=document.querySelector('main');
function start(e){opening=1;if(e.button!==0||!e.isPrimary||hold)return;
 hold={x:e.clientX,y:e.clientY,a:yaw,b:tilt,button:e.target.closest('.target'),moved:false,id:e.pointerId};
 e.currentTarget.setPointerCapture(e.pointerId);
}
function drag(e){
 if(hold&&e.pointerId===hold.id){
 let dx=e.clientX-hold.x,dy=e.clientY-hold.y;
 if(Math.hypot(dx,dy)>5)hold.moved=true;
 if(hold.moved){untip();aimX=clamp(hold.a-dx/(kx*13),-15,15);aimY=clamp(hold.b+dy/(ky*17),-5,5)}
 }else if(!quiet&&!hold&&e.pointerType==='mouse'&&!e.target.closest('button')){aimX=4*(e.clientX/innerWidth-.5);aimY=2*(e.clientY/innerHeight-.5)}
}
function end(e){
 if(!hold||e.pointerId!==hold.id)return;
 if(!hold.moved&&hold.button)activate(hold.button.id);center()
}
for(let node of [view,$('targets')]){node.addEventListener('pointerdown',start);node.addEventListener('pointerup',end);node.addEventListener('pointercancel',center)}
main.addEventListener('pointermove',drag);main.onpointerleave=()=>{if(!hold)center()};window.onblur=center;
window.addEventListener('keydown',e=>{if(e.key==='Escape'){center();untip()}});
function resize(){
 const vw=max(1,main.clientWidth),vh=max(1,main.clientHeight);
 const scale=min(vw/960,vh/540);
 W=max(960,round(vw/scale/2)*2);H=round(vh/scale/2)*2;
 X=W/2;Y=H/2-270;
 // Extra sky and flecks above and below the book on vertical displays
 if(H>860){const skyTop=Y-160;key=805;portrait=sheet(W,H);
 
 for(let i=0;i<1800;i++){let x=I(0,W),y=I(0,H);if(y>skyTop+200&&y<Y+458)continue;
 if(y<H*.056+30&&x<255)continue;
 const col=pick(['#c8c2ff55','#bce4ff99','#b1bcff3a','#ffcb7744']);
 if(i%60===0){glow(portrait,x,y,11,11,'#ffbf6445');gleam(portrait,x,y,2,col)}else dot(portrait,x,y,col,I(1,2))}}else portrait=null;
 kx=vw/W;ky=vh/H;
 view.width=W;view.height=H;screen.imageSmoothingEnabled=false;
 
 draw()
}
function loop(now){
 requestAnimationFrame(loop);
 if(!epoch)epoch=now;if(opening<1)opening=clamp((now-epoch)/1450);
 let elapsed=now-then;if(document.hidden||elapsed<30)return;
 let dt=min(.1,elapsed*.001);then=now;t+=dt;
 let f=1-Math.exp(-dt*(hold?15:6));yaw+=(aimX-yaw)*f;tilt+=(aimY-tilt)*f;
 if(abs(yaw-aimX)<.015)yaw=aimX;if(abs(tilt-aimY)<.015)tilt=aimY;
 draw()
}
$('save').onclick=()=>{
 opening=1;const a=yaw,b=tilt,prev=hover;hover='';yaw=tilt=0;draw();
 const c=sheet(1920,1080);c.drawImage(view,X-480,H/2-270,960,540,0,0,1920,1080);
 c.shadowColor='#070b1c';c.shadowBlur=10;c.fillStyle='#ffdfad';c.font='46px KaiTi,serif';c.fillText('卷一  ·  星汉长明',115,118);
 c.font='26px SimSun,serif';c.fillText('“五星出东方利中国”锦',108,169);
 c.textAlign='center';c.font='28px KaiTi,serif';c.fillText('湖心收星火，万里照归途。',960,1013);
 c.textAlign='right';c.font='32px KaiTi,serif';c.fillText('纹 生',1802,1013);
 const link=document.createElement('a');link.download='纹生·星汉长明.png';link.href=c.canvas.toDataURL('image/png');link.click();hover=prev;yaw=a;tilt=b;draw();toast('已生成画卷')
};
window.addEventListener('resize',resize);resize();requestAnimationFrame(loop);
