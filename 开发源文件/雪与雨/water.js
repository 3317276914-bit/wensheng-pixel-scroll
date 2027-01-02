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
