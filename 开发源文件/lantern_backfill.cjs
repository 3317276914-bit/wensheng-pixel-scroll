'use strict';
// 各景片的背面。只在编译时按原物体的朝向延续砖石、瓦垄、窗棂和树冠。
const clip=x=>Math.max(0,Math.min(1,x));
const mod=(x,m)=>x-m*Math.floor(x/m);
const noise=(x,y)=>mod(Math.sin(x*19.319+y*73.209)*15138.364,1);
const tone=(rgb,v)=>[rgb[0]+v,rgb[1]+v*.81,rgb[2]+v*.64];
function stone(r,g,b,center,x,y) {
  // 亮度和色度分开。灯下依然留出高光层次，亮面不会被压到同一个色值。
  const l=.27*r+.6*g+.13*b, t=clip((l-78)/158), p=t*(center?.27:1);
  const k=1-.75*p, h=l-p*(l-82)*.41+(noise(x,y)-.5)*4;
  return [h+(r-l)*k+28*p,h+(g-l)*k-9*p,h+(b-l)*k-27*p+2];
}
function timber(o,x,y){
  const v=noise(x,y)*5+Math.sin(.35*x+.14*Math.sin(y*.35))*2;
  const beam=(u,w,co=1)=>{
    const d=mod(u,w);
    return tone(d<2?[32,14,23]:d<4?[117,54,29]:d<5?[170,89,51]:
      d>w-3?[47,23,28]:[77,35,25],v+co*Math.sin(u*.42)*3);
  };
  if(o.name==='theatre'){
    const h=mod(y-456,59);
    if(h<9)return tone(h<2?[137,72,41]:h<7?[74,32,29]:[37,16,23],v);
    return beam(x-690,31).map(n=>n*.78+6);
  }
  if(o.name==='screen')return tone([45,35,54],Math.sin(x*.03)*3+v*1.3+17*clip((y-520)/61));
  if(o.name==='stage'&&y>598){
    const f=mod(x-807,32), t=mod(y-600,21);
    return tone(t<2||t>19?[137,68,31]:Math.abs(f-16)*.6+Math.abs(t-10)<8?[164,87,36]:[55,40,41],v);
  }
  if(o.zone==='桥楼'&&y>338){
    const u=mod(x,28);
    return tone(mod(y-345,24)<4?[87,35,23]:u<4||u>24?[57,22,24]:u%6<2?[125,51,21]:[242,148,43],v);
  }
  if(['west','wShop2','wShop3','east','eShop2','eShop3'].includes(o.name)){
    const west=o.zone==='西街', near=o.name==='east'||o.name==='west';
    const f=west?x-256:1476-x;
    const a=near?1:o.name.endsWith('2')?.71:.49;
    const d=near?(west?515:485):o.name.endsWith('2')?549:577;
    const u=f/a;
    const h=(y-d-.29*f*(near?1:.28))/a;
    if(h<-77){
      const k=mod(u-h*.76,11);
      return tone(k<1?[140,144,175]:k<4?[70,67,90]:k<7?[39,38,65]:[25,24,42],v);
    }
    if(h<-58)return tone(h<-74?[214,121,51]:[46,22,21],v);
    if(h<-15||h>40&&h<124){
      const m=mod(u,41);
      if(m<8)return beam(m,9);
      if(m<12||m>38||mod(h+3,26)<2)return tone([69,28,19],v);
      if(mod(m-10,8)<1.65||mod(h+5,13)<1.5)return tone([131,56,22],v);
      return tone(h<0?[247,149,52]:[253,187,77],v+Math.sin(h*.07)*14);
    }
    if(h>124)return beam(u,27);
    const h2=mod(h+12,11);
    return tone(h2<1.5?[126,62,38]:h2<4?[55,21,21]:[39,17,25],v);
  }
  if(o.name==='silkCase'||o.name==='fruitCase'||o.name==='eBoxFar')return beam(x,17);
  if(o.name==='pillarE'||o.name==='pillarW')return beam(x-4,20);
}
// 交叠的山体各有自己的完整下缘。沿山脊画出一排排有体积的林冠，在山脚隐入夜雾。
const ridges={
  westRidge:[[389,463],[460,420],[493,415],[569,426],[621,421],[684,470]],
  farBank:[[1019,322],[1097,282],[1203,229],[1275,249],[1344,288],[1380,334]],
  pineSlope:[[924,369],[968,327],[1020,309],[1090,288],[1135,268],[1198,249],[1255,256],[1320,294],[1379,354]],
  pineBank:[[1060,409],[1116,361],[1162,331],[1222,337],[1271,328],[1348,308],[1400,377]]
};
function hill(profile,x){
  for(let i=1;i<profile.length;i++){
    if(x<=profile[i][0]){
      const [p,h]=profile[i-1],[q,k]=profile[i];
      return h+(k-h)*(x-p)/(q-p);
    }
  }
  return profile.at(-1)[1];
}
function hillside(o,surface,x0,y0,src){
  const {width:w,height:h,data:out}=surface;
  const original=Buffer.from(out);
  out.fill(0);
  const flower=o.zone==='花林', [l,t,r,b]=o.bounds;
  const profile=ridges[o.name]||[[l-8,t+30],[(l+r)*.5,t+10],[r+6,t+28]];
  const left=profile[0][0],right=profile.at(-1)[0];
  let seed=4161+o.name.split('').reduce((s,ch)=>s*7+ch.charCodeAt(0),0);
  const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const maxY=flower?b+7:Math.min(b+45,y0+h-3);
  function dab(cx,cy,rx,ry,bright){
    const j0=Math.max(0,Math.floor(cy-y0-ry)),i0=Math.max(0,Math.floor(cx-x0-rx));
    const j1=Math.min(h,Math.ceil(cy-y0+ry)),i1=Math.min(w,Math.ceil(cx-x0+rx));
    for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
      const dx=(i+x0-cx)/rx,dy=(j+y0-cy)/ry,rad=dx*dx+dy*dy;
      if(rad>1)continue;
      const p=(j*w+i)*4;
      const edge=clip((1-rad)*9);
      let q=clip((-dy*.85-dx*.25-.06+noise(i,j)*.12)*bright);
      if(flower){
        out[p]=89+q*161;out[p+1]=37+q*106;out[p+2]=68+q*95;
      }else{
        out[p]=14+q*29;out[p+1]=24+q*34;out[p+2]=54+q*45;
      }
      out[p+3]=Math.max(out[p+3],roundAlpha(edge));
    }
  }
  for(let row=0;row<(flower?11:16);row++){
    for(let x=left;x<right;x+=2.5+rnd()*(flower?3:7)){
      const y=hill(profile,x)+row*(flower?5:9)+rnd()*4;
      if(y>maxY+6)continue;
      const size=flower?6+rnd()*5:11+rnd()*10;
      const brightness=(.52+rnd()*.6)*Math.exp(-row*.15);
      dab(x,y,size,size*.71,brightness*.52);
      for(let k=0;k<(flower?12:6);k++)dab(x+(rnd()-.5)*size*1.5,y+(rnd()-.5)*size,size*(.18+rnd()*.17),size*.25,brightness);
    }
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=j*w+i,p=k*4,y=j+y0,x=i+x0;
    const a=original[p],g=original[p+1],b=original[p+2];
    const visible=original[p+3]&&src[k]===k&&o.name!=='westRidge'&&o.name!=='farBank';
    const keep=flower?a>82&&b>g*1.04&&b>a*.56:a<63&&g>a-4&&b>a+16&&b>g+8&&b<133;
    if(visible&&keep){
      original.copy(out,p,p,p+4);
    }else if(out[p+3]){
      if(!flower&&y<hill(profile,x)-4&&o.name!=='farBank')out[p+3]*=clip((y+15-hill(profile,x))/11);
      if(flower&&y<t+14&&out[p]>132&&noise(x>>1,y>>1)>.70) {
        out[p]=249;out[p+1]=144;out[p+2]=166;
      }
      const opacity=clip((maxY-y)/(flower?11:40))*clip(Math.min(x-left+9,right-x+9)/(flower?12:29));
      out[p+3]=Math.round(out[p+3]*opacity);
    }
  }
}
function roundAlpha(a){return Math.round(255*clip(a));}
module.exports={stone,timber,hillside};
