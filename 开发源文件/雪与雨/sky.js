// 天幕是卷外的独立画面。只跟时辰和天气变化，不参与卷面的旋转、折起或透视。
const skyScreen=layer(),skyG=skyScreen.getContext('2d',{alpha:false});
skyScreen.setAttribute('aria-hidden','true');
skyScreen.hidden=true;skyScreen.dataset.seasonSky='';
skyScreen.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
cv.before(skyScreen);
let skies=[],skyKey='';
function makeSky(image,day){
 const sky=layer(),g=sky.getContext('2d'),colors=rain?
  (day?['#031c30','#015068','#d3976d','#245268','#0c2939','#081822']:['#091827','#1b4059','#6393ad','#22445a','#0d2332','#071422']):
  (day?['#112045','#393963','#955777','#ffbf8f','#524773','#0d172c']:['#101d41','#18284f','#3b4c83','#cd9cae','#395480','#09162b']);
 const grad=g.createLinearGradient(0,0,0,H),stops=rain?[0,.2,.34,.42,.57,.79]:[0,.18,.316,.43,.536,.74];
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
 if(rain){
  // 只取柳梢和塔尖以上的雨云，前景转动时不会留下第二道轮廓。
  inset(0,0,939,113,-123,-37,1888,280,.12,.24);
 }else{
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
  const base=(rain?293:363)+i*49;
  const hill=g.createLinearGradient(0,base-74,0,base+160);
  hill.addColorStop(0,rain?['#28516b','#1b465b','#102f45','#0e2435'][i]:['#514e83','#363c6c','#212e58','#14243f'][i]);
  hill.addColorStop(1,colors[5]);g.fillStyle=hill;
  g.globalAlpha=.5+i*.14;g.beginPath();g.moveTo(0,H);
  let noise=0;
  for(let x=0;x<=W+3;x+=3){
   noise=noise*.89+(rnd()-.5)*(rain?7:4);
   const ridge=sin(x*.012+i*2.2)*22+cos(x*.021+i)*8+sin(x*.047)*3+noise;
   const y=base+ridge+Math.max(0,1-Math.abs(x-826)/500)*(rain?74:124);
   g.lineTo(x,y);
  }
  g.lineTo(W,H);g.fill()
 }
 g.globalAlpha=1;
 // 原画远处的色彩、峰脊与云雾作为独立背景层保留，不随卷台一起旋转。
 // 卷五是真实远山，卷六保留雨雾和城楼后的树林；羽化到两侧和地平线。
 if(!rain){
  // 太阳固定在天幕上，前方的雪岭与云鹤在另一片上独立转动。
  // 俯仰时，雪岭与卷后地平线之间仍留一层远雾。
  inset(661,415,191,44,202,stageY(379),1268,stageY(463)-stageY(379),.16,.23);
  inset(508,326,628,87,232,stageY(326),1140,stageY(413)-stageY(326),.18,.14);
  inset(563,324,455,80,558,stageY(324),460,stageY(404)-stageY(324),.13,.12);
 }else{
  inset(464,104,251,97,232,stageY(31),1186,stageY(236)-stageY(31),.28,.30);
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
 if(!rain&&!day){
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
 const key=[w,h,Math.round(mix*72),Math.round(flash*25),Math.floor(idleTime()*24)].join('/');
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
 softClouds(g,idleTime(),rain);
 if(!rain)snowFall(g,idleTime(),mix,false);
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
