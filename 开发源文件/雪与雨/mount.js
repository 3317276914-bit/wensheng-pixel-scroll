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
 if(id==='织坊'||id==='侧墙')return stageX(x,510);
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
