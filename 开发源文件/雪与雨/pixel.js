// 色阶沿用锦面常见的青、绀、朱、金。保留角色原始关节和剪影，用固定格点着色。
const pixelInk=[
 '071227 0c1c35 102644 173355 1e4264 2b5877 40738a 6691a1 91b3bd b8d4d4 d9ebde fffbe0',
 '0b142d 131f3e 1c2a50 243864 314976 425d8d 5474a5 7092bf 94aed5 b6cdea d6e6f3 eff7f4',
 '141835 222647 353258 444273 565487 6e689d 8881b0 9d98c3 b1afd8 d2d2e5 e7e2ef fffcf3',
 '271534 3e2241 56304c 72405d 895977 a36c84 bc8294 d3979f ebb8b3 f8cec0 ffe5ca',
 '220f26 400f2b 641735 8a1a37 a8233a c82b40 e04047 f15755 fc7665 ff9b7d ffb999 ffd0a9',
 '241529 3a2132 552833 753336 934538 af5838 cc703e e98e48 fab154 ffd371 ffea96 fff9c3',
 '24192c 372632 4b3339 694447 885957 a67464 be9276 d5b092 e8c9a8 f9dfb7 fff3ce',
 '0c1a2b 112d38 17404a 245658 33716a 509280 76b29a 97ceb2 badac6'
].join(' ').split(' ').map(s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)));
const inkTable=new Int16Array(32768).fill(-1);
function inkColor(r,g,b){
 const id=(clamp(r,0,255)>>3)*1024+(clamp(g,0,255)>>3)*32+(clamp(b,0,255)>>3);
 if(inkTable[id]<0){
  const R=(id>>10)*8+4,G=((id>>5)&31)*8+4,B=(id&31)*8+4;
  let best=1e9;
  for(let j=0;j<pixelInk.length;j++){
   const a=pixelInk[j],err=(R-a[0])**2+1.34*(G-a[1])**2+.84*(B-a[2])**2;
   if(err<best){best=err;inkTable[id]=j}
  }
 }
 return pixelInk[inkTable[id]]
}
function pixelPaint(image,sky=false){
 const w=sky?576:720,h=Math.round(H*w/W);
 const tile=sprite(w,h,g=>{g.imageSmoothingQuality='high';g.drawImage(image,0,0,w,h)});
 const g=tile.getContext('2d'),f=g.getImageData(0,0,w,h),p=f.data,raw=p.slice();
 const weave=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
 // 以相邻格的亮度差加强轮廓。天空用更细的交错色阶保留暮色过渡。
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=4*(x+y*w),m=4*w;
  const r=raw[k],v=raw[k+1],b=raw[k+2];
  const edge=x*y&&x<w-1&&y<h-1?v-(raw[k-3]+raw[k+5]+raw[k+1-m]+raw[k+1+m])*.25:0;
  const d=(weave[(y%4)*4+x%4]-7.5)*(sky?.94:.77)*(.36+.64*smooth(v/58));
  const lift=d+clamp(edge*(sky?.22:.69),-24,26);
  const color=inkColor(r+lift,v+lift,b+lift);
  const a=sky?.47:.84;
  for(let i=0;i<3;i++)p[k+i]=raw[k+i]*(1-a)+color[i]*a
 }
 g.putImageData(f,0,0);
 return sprite(W,H,q=>{q.imageSmoothingEnabled=false;q.drawImage(tile,0,0,W,H)})
}
function pixelStage(){
 // 场景按像素绘制，交互坐标、按钮与图版使用完整分辨率。
 const w=rain?W:768,h=rain?H:432;
 for(const canvas of [cv,veil]){
  canvas.width=w;canvas.height=h;canvas.style.imageRendering=rain?'':'pixelated'
 }
 skyScreen.style.imageRendering=rain?'':'pixelated';
 if(gl)gl.viewport(0,0,w,h);
 if(flat)flat.setTransform(w/W,0,0,h/H,0,0);
 airG.setTransform(w/W,0,0,h/H,0,0);
 stillAirKey=''
}
