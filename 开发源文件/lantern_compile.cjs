'use strict';
// 将实景贴图按物体轮廓编译为相互独立的透明精灵。只在改分层时需要 pngjs。
// node lantern_compile.cjs && node build.cjs。离线游戏不读取原始整图，也不依赖第三方模块。
const fs=require('node:fs'),path=require('node:path');
const {PNG}=require('pngjs');
const objects=require('./lantern_objects.cjs')();
const {timber,hillside,stone}=require('./lantern_backfill.cjs');
const {width:W,height:H,data:tex}=PNG.sync.read(fs.readFileSync(path.join(__dirname,'灯火丰年·戏台原画.png')));
if(W!==1670||H!==942)throw new Error('灯市原画需要同步更新各物体的坐标');
const owner=new Uint16Array(W*H), byId=[null,...objects], seen=new Set();
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v)),round=Math.round;
function keep(o,x,y){
  const i=(y*W+x)*4,r=tex[i],g=tex[i+1],b=tex[i+2];
  const sky=b>g+9 && b>r+10 && b<90 && g<55;
  if(o.name==='grain'&&((x>1520&&y<=641)||(x<1478&&y<663)))return false;
  if(o.name==='tree'&&y<405&&x<164&&r<b*.8)return false;
  if(o.name==='tree'&&y>612&&x<138)return false;
  if(o.name==='tree'&&y>=552&&y<612&&x>=265&&r<88&&b>r*.72)return false;
  if(o.name==='crown'&&r>200&&b>195&&g>200&&y<105&&x>528)return false;
  if(o.name==='bough'&&y>=331&&r<67)return false;
  if(o.name==='crown'&&r<69&&y>280&&x<208)return false;
  if(o.name==='pineBank'&&y>317) {
    // 暖灯和电线所在的天空留给悬索，不把一圈旧灯晕置入山体。
    const edge=329-((x-1183)/190)**2*18;
    if(y>edge || r>g+12)return false;
  }
  if(o.name==='pineSlope'&&y>305&&r>g+20)return false;
  if(o.name==='farBank'&&r>g+22)return false;
  if(o.name==='westRidge'&&(r>g+10||b<g+12))return false;
  if(o.zone==='桥楼'&&y>347&&x>900&&r>g&&b>g*1.12)return false;
  if(o.zone==='花林'&&(b<r*.55||r<=g*1.05||b<=g*1.02))return false;
  if(o.name==='west'&&y<405&&sky)return false;
  if(o.name==='east'&&sky&&(x>1600||y<337||x>1432&&y<347))return false;
  if(o.name==='eShop2'&&y<425&&sky)return false;
  if(o.name==='canopyLight'&&y>390&&x>315)return false;
  if(o.name==='garden'&&y>=679&&x<115+(720-y)*.38)return false;
  switch(o.edge){
    case 'filament':return r>65&&r>b*.96&&g>30;
    case 'bright':return r>55&&r>b*.93||r>38&&r>b*1.23;
    case 'metal':return !sky;
    case 'gold':return r>b+70&&g>b+34;
    case 'cloud':return r>22&&g>29&&b>47&&b>r+13&&b>g+9;
    case 'blossom':return r>45 && (r>b*.68||r>95);
    case 'banner':return (y<572||r>86)&&!sky;
    case 'leaf':return r>b*.74 && (r>16||b<17);
    case 'tree':return (y>407&&x>=164) || r>b*.74||b<25;
    case 'shrub':return !sky||x>=130&&y>=685;
    case 'brightRim':return r>85&&g>22;
    case 'petals':return !sky || b<40;
    case 'grain':return y>=720||r>90&&r>b*1.15;
    default:return true;
  }
}
function trace(o,id) {
  if(seen.has(o.name))throw Error('重复图层 '+o.name);
  seen.add(o.name);
  const xs=o.poly.filter((_,i)=>!(i%2)),ys=o.poly.filter((_,i)=>i%2);
  if(xs.length!==ys.length||xs.length<3)throw Error(o.name);
  const top=Math.min(...ys),bottom=Math.max(...ys);
  o.bounds=[Math.min(...xs),top,Math.max(...xs),bottom];
  const mask=new Uint8Array((o.bounds[2]-o.bounds[0])*(bottom-top));
  o.stencil=mask;
  for(let y=top;y<bottom;y++) {
    const v=y+.5,cuts=[];
    for(let k=0,j=xs.length-1;k<xs.length;j=k++)if((ys[k]>v)!==(ys[j]>v))
      cuts.push(round(xs[j]+(v-ys[j])*(xs[k]-xs[j])/(ys[k]-ys[j])));
    cuts.sort((a,b)=>a-b);
    for(let k=0;k<cuts.length;k+=2)for(let x=cuts[k];x<cuts[k+1];x++){
      mask[(y-top)*(o.bounds[2]-o.bounds[0])+x-o.bounds[0]]=1;
      if(keep(o,x,y))owner[y*W+x]=id;
    }
  }
}
objects.forEach((o,i)=>trace(o,i+1));
// 背面的店铺、屋檐和山体只往前景遮挡区域延展。沿轮廓向内取邻近纹理，
// 每个像素只从本物体取样，不能把灯罩、字、流苏或货柜粘进下层。
function support(o,id,x0,y0,w,h,pad){
  const [left,top,right,bottom]=o.bounds;
  const sealed=!!(o.zone==='远山'||o.zone==='花林'||
    ['桥楼','西街','东街','戏楼木构','帷幕','廊桥','东街铺前','西街铺前','山寺','台前陈设'].includes(o.zone));
  const idx=new Int32Array(w*h).fill(-1),q=new Int32Array(w*h);
  let head=0,tail=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=y*w+x;
    if(owner[(y+y0)*W+x+x0]===id){idx[k]=k;q[tail++]=k;}
  }
  if(!tail)throw Error('图层被完全挡住 '+o.name);
  let front=tail;
  const visit=(k,from)=>{
    if(idx[k]!==-1)return;
    const x=k%w,y=(k/w)|0,other=owner[(y+y0)*W+x+x0];
    if(other<=id || (byId[other].ground&&!o.ground))return;
    const u=x0+x,v=y0+y;
    if(u<left||v<top||u>=right||v>=bottom||!o.stencil[(v-top)*(right-left)+u-left])return;
    idx[k]=idx[from];q[tail++]=k;
  };
  for(let step=0;step<(pad&&sealed?512:pad)&&head<tail;step++) {
    while(head<front){
      const k=q[head++],x=k%w;
      if(x>0)visit(k-1,k);if(x<w-1)visit(k+1,k);
      if(k>=w)visit(k-w,k);if(k<w*(h-1))visit(k+w,k);
    }
    front=tail;
  }
  return idx;
}
// 台阶以下只接受同一铺地平面上的石材。亮度压回粗糙石面的范围，保留砖缝及近灯暖色。
const leftEdge=[[603,633],[632,633],[642,615],[657,576],[668,537],[684,509],[703,460],[726,477],[741,413],[759,308],[784,284],[789,284]];
const rightEdge=[[603,1136],[634,1136],[648,1162],[663,1205],[682,1236],[703,1290],[722,1315],[742,1388],[761,1420],[781,1526],[789,1569]];
function lineAt(points,y) {
  for(let j=1;j<points.length;j++){
    const [v,u]=points[j-1],[b,a]=points[j];
    if(y<=b)return round(u+(a-u)*(y-v)/(b-v));
  }
  return points.at(-1)[1];
}
const floorRows=Array.from({length:H},(_,y)=>[lineAt(leftEdge,y),lineAt(rightEdge,y)]);
// 卷面先铺平再翻起两侧街铺。沿同一排砖缝取样，避开铺脚、台阶与花盆的暗影。
function paving(x,y,id){
  const [lo,hi]=floorRows[y];
  const dist=Math.min(x-lo,hi-x);
  const clean=dist>=0&&y>=636&&owner[y*W+x]===id;
  if(clean&&dist>38)return [y*W+x,1];
  const v=y>=636?y:637+((y-603)%24);
  // 取街心团窠两侧的整排青砖，以镜像接缝向左右店铺下面延伸。
  const left=x<885;
  const col=left?651:994, span=122;
  const u=col+span-Math.abs((x+span*12-col)%(2*span)-span);
  return [v*W+u,clean?clamp((dist-8)/30):0];
}
function sprite(o,id){
  const pad=o.zone==='远山'?54:o.zone==='花林'?21:o.name==='bough'?18:o.fill??5;
  let [l,t,r,b]=o.bounds;
  const x0=clamp(l-pad,0,W),y0=clamp(t-pad,0,H),w=clamp(r+pad,0,W)-x0,h=clamp(b+pad,0,H)-y0;
  const surface=new PNG({width:w,height:h});
  const out=surface.data,isFloor=o.name==='ground',isCenter=o.name==='roundel';
  const src=support(o,id,x0,y0,w,h,pad);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=j*w+i, p=k*4,x=x0+i,y=y0+j;
    let sample,original=1;
    if(isFloor)[sample,original]=paving(x,y,id);
    else{
      const a=src[k];
      if(a===-1)continue;
      let sx=a%w,sy=(a/w)|0;
      if(k!==a){
        const X=sx+round((sx-i)*.25),Y=sy+round((sy-j)*.2);
        if(X>=0&&X<w&&Y>=0&&Y<h&&src[Y*w+X]===Y*w+X){sx=X;sy=Y;}
      }
      sample=(y0+sy)*W+x0+sx;
    }
    let R=tex[sample*4],G=tex[sample*4+1],B=tex[sample*4+2],A=255;
    if(isFloor&&original<1){
      const i=(y*W+x)*4;
      const l=(.24*R+.60*G+.16*B);
      // 铺下是背光的青砖，保留原砖纹理，但不把灯影重复铺满两边。
      const n=73+.58*(l-100)-Math.max(0,l-155)*.30;
      R=(n+16)*(1-original)+tex[i]*original;
      G=(n-6)*(1-original)+tex[i+1]*original;
      B=(n+1)*(1-original)+tex[i+2]*original;
    }
    if(isFloor||isCenter)[R,G,B]=stone(R,G,B,isCenter,x,y);
    if(!isFloor && src[k]!==k){
      const colour=timber(o,x,y);
      if(colour)[R,G,B]=colour;
    }
    if(o.name==='pineBank')A=round(255*clamp((329-((x-1183)/190)**2*18-y)/15));
    if(o.name==='cloudWest'&&y>240)A=round(255*clamp((258-y)/11));
    if(o.edge==='cloud')A=round(clamp((R-23)/46)*A);
    if(o.edge==='leaf')A=round(255*clamp((R-.77*B)/8));
    if(o.edge==='blossom')A=round(255*clamp((R-B*.68)/24));
    if(o.edge==='filament')A=round(255*clamp((R-58)/70));
    if(o.edge==='grain'&&y<720)A=round(255*clamp((R-76)/65));
    if(o.word!==undefined){
      const dx=x-o.light[0],dy=y-o.light[1],rad=Math.hypot(dx,dy);
      // 单独保存灯纸；文字取自游戏的独立点阵字模。
      const a=clamp((18-rad)/3);
      R+=a*(255-R);G+=a*(243-.077*rad*rad+1.8*Math.sin(dx*1.6)-G);B+=a*(156-.31*rad*rad+5*Math.cos(dx*.8)-B);
    }
    out[p]=clamp(round(R),0,255);out[p+1]=clamp(round(G),0,255);
    out[p+2]=clamp(round(B),0,255);out[p+3]=A;
  }
  if(o.zone==='远山'||o.zone==='花林')hillside(o,surface,x0,y0,src);
  const {bounds,stencil,poly,edge,fill,...spec}=o;
  const data=PNG.sync.write(surface).toString('base64');
  return {...spec,x0,y0,w,h,src:'data:image/png;base64,'+data};
}
const rendered=objects.map((s,i)=>sprite(s,i+1));
const source='// 由 lantern_compile.cjs 生成。每行是一个独立物体的局部透明贴图。\nconst LANTERN_OBJECTS = [\n'+rendered.map(o=>JSON.stringify(o)).join(',\n')+'\n];\n';
fs.writeFileSync(path.join(__dirname,'lantern_market.js'),source);
console.log(rendered.length+' layers, '+rendered.filter(i=>i.light).length+' lights, '+Buffer.byteLength(source)+' bytes');

