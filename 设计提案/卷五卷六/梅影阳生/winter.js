// 溪风过岸。只在根部和叶丛之间减弱摆幅，叶尖上的白雪和下方叶片共用关节。
const isSnowPlant=id=>['南天竹','红果','细苇','芦叶'].includes(id);
function snowPlant(id,x,y){
 const edge=smooth((Math.min(x,W-x)-218+(y-400)*.358)/22);
 const root=(i,w)=>[0,i,edge*smooth(w)];
 if(id==='细苇')return root(J.rush,Math.min((659-y)/33,(x-1231)/16,(1316-x)/27));
 if(id==='芦叶')return root(J.sedge,Math.min((663-y)/36,(x-360)/19));
 const west=id==='红果';
 const side=west?smooth((x-1323)/46):smooth((328-x)/64);
 // 竹梢至果枝的交界在叶根，不能穿过积雪的上缘。
 if(y<619){
  const top=west?J.rBamboo:J.lBamboo;
  return root(top,Math.min((619-y)/42,side))
 }
 const bottom=west?J.fruit:J.berries;
 return root(bottom,Math.min((y-619)/25,(706-y)/34,side))
}
let snowStart,fetchAt,berryHeld;
function resetWinter(){
 snowStart=[-50,-50];fetchAt=-50;berryHeld=false
}
function bankJump(i){
 const d=time-snowStart[i];
 return d>=0&&d<2?sin(d*13)*exp(-d*2.47):0
}
function swayBanks(T){
 const a=bankJump(0),b=bankJump(1);
 joint(J.lBamboo,209,619,.047*windWave(T)+.05*squall+.135*a);
 joint(J.rBamboo,1460,619,.045*windWave(T-.59)+.047*gustAt(T-.54)-.135*b);
 joint(J.berries,212,698,.048*breeze+.12*a);
 joint(J.fruit,1430,698,.047*windWave(T-.69)+.06*gustAt(T-.57)-.118*b);
 joint(J.rush,1271,654,.107*windWave(T-.29)+.123*squall-.163*b);
 joint(J.sedge,385,665,.081*windWave(T-.46)+.09*squall+.126*a)
}
function shakeSnow(k){
 const feeding=k==='pinecone';
 if(feeding){
  if(!quiet&&time-fetchAt<3.5)return;
  fetchAt=time;berryHeld=quiet?!berryHeld:true;
  announce(quiet?'松鼠探头，红果藏冬':'松鼠踏雪，衔来一颗朱果',3.6);
  note(784,.02,.043,.57,.58);note(1175,.16,.032,.64,.62)
 }else announce('风穿雪竹，两岸簌簌');
 if(quiet)return;
 const wait=feeding?.56:0;
 snowStart[+feeding]=time+wait;snowStart[+!feeding]=time+wait+.64;
 for(let j=0;j<2;j++)rustle(2130+j*620,1.14,.12-j*.046,wait+.64*j,(j===+feeding?-.65:.65));
 if(feeding)rustle(810,.41,.098,2.31,.52)
}
function shedSnow(){
 if(quiet)return;
 for(let s=0;s<2;s++){
  const d=time-snowStart[s];
  if(d<0||d>2.06)continue;
  const roots=s?[[1453,479],[1400,523],[1445,562],[1486,576],[1384,541]]:[[209,476],[191,534],[236,519],[166,549],[227,541]];
  for(let i=0;i<48;i++){
   const u=(d-.43*rng(i+212))*(.77+.28*rng(i+24));
   if(u<=0||u>=1)continue;
   const [x,y]=roots[i%roots.length];
   const drift=(s?-1:1)*u*(17+rng(i)*64)+sin(7*u+i)*9;
   const px=x+drift+41*(rng(73+i)-.5),py=y+(692-y)*u*u;
   const a=smooth(u*9)*(1-smooth((u-.64)/.31));
   dot(px,py,2+i%4,.85*a,i%3?'#effaff':'#a7d7ff');
   if(i%5===0)glow(px,py,9+10*u,.21*a,'#bed8ff')
  }
 }
}
// 岩上松鼠由尾巴、后腿、胸腹和头四部分拼成。像素轮廓按原画坐标朝向竹丛。
const fur={k:'#321d34',d:'#662335',b:'#a63b28',r:'#d4602c',o:'#f78b3f',y:'#ffbf6b',w:'#fff1c6',s:'#edaa7b',e:'#150f26'};
function pelt(rows){
 return sprite(Math.max(...rows.map(r=>r.length)),rows.length,g=>{
  rows.forEach((row,y)=>[...row].forEach((v,x)=>{
   if(fur[v]){g.fillStyle=fur[v];g.fillRect(x,y,1,1)}
  }))
 })
}
const brushTail=pelt([
 '    kkkkk','  kkoyyyokk',' koyooooorok','koyorrrrrrok','kyorrrbbbrrok',
 'korrbbdddbrok','korbbdk kdbok','krrbdk   kwsk','krrbdk    kwk','krrbbdk    k',
 'korrbbk','korrbbdk',' korrrbbkk',' koyorrbbdk','  koyorrbbdkk','   ksoorrbbddk','    kkbrrrbbdk','      kkddddk','        kkkk']);
const haunch=pelt(['    kkkk','  kkorrbk',' koyorrrbk','korrrrbrbk','krrbbrrrbk','krbbdrrbdk','krbbdddbdk',' kbbddbbrrkk','  kdddbrrrookk','   kkkkkkkkkkk']);
const chest=pelt(['     kkkk','    kroyyk','   krrbywwk','  korrywwwk',' korrrywwwk','korrrooywwk','krrbbrroyswk','krrdbbrrrddk','krrrddbywwk','kbbddbywwsk',' kbbdyswsk','  kkkkkkk']);
const faceFur=pelt(['  k     k',' krk   krk',' korsk kbdk',' korykkrrbk',' korrrorrrk',' korrrrooyrk','korrroykeerk','korrrooweeook','krrroyyyyyoosk',' krrywwwswwwek',' kbywwwwswwsk','  kbswwwssk','   kkkkkkk']);
function squirrel(T){
 const ageNut=time-fetchAt,trip=quiet?5:ageNut;
 const to=smooth((trip-.19)/.49),back=smooth((trip-1.82)/.56);
 const out=to-back,hop=sin(PI*out),landing=bellCurve((trip-.69)/.096)+bellCurve((trip-2.39)/.107);
 const face=trip>.08&&trip<1.69?1:-1;
 const x=1321+81*out,y=620+6*out;
 const eat=quiet?0:smooth((trip-2.5)/.25)*(1-smooth((trip-4.18)/.56));
 const nibble=eat*(.5+.5*cos(T*19)),sniff=quiet?0:bellCurve((T%5.4-2.38)/.37);
 c.save();c.globalAlpha=.44*(1-.73*hop);c.fillStyle='#374172';
 c.beginPath();c.ellipse(x,y+1,23,4.5,0,0,PI*2);c.fill();
 c.globalAlpha=1;c.imageSmoothingEnabled=false;
 c.translate(Math.round(x),Math.round(y-51*hop));c.scale(face*2.35,2.35);
 c.save();c.translate(-4,-3);c.rotate(.12+.14*sin(T*2.7)+.26*sniff-.45*hop);
 c.drawImage(brushTail,-13,-18);c.restore();
 c.drawImage(haunch,-9,-10);
 c.save();c.rotate(.42*hop+.15*sniff+.21*landing);
 c.translate(0,.44*sin(T*3.4)+1.54*landing+.54*nibble);c.drawImage(chest,-6,-14);
 c.save();c.translate(3,-13+1.45*sniff+.75*nibble);c.rotate(.19*sniff-.15*hop+.09*sin(T*2.2));
 c.drawImage(faceFur,-6,-10);
 if(!quiet&&T%3.77>3.62){c.fillStyle=fur.o;c.fillRect(1,-4,3,2);c.fillStyle=fur.k;c.fillRect(1,-3,3,1)}
 c.restore();
 if(berryHeld&&(quiet||trip>1.32&&trip<4.67)){
  c.fillStyle='#8f1737';c.fillRect(5,-12,4,4);
  c.fillStyle='#f82838';c.fillRect(5,-12,3,3);
  c.fillStyle='#ffe2a1';c.fillRect(6,-12,1,1)
 }
 c.restore();c.restore()
}

// 对岸的几户人家随山脚一起转动。烟、灯与屋顶在近松和越岭的鹤群后方。
const hamlet=[[626,469,.74],[665,465,1],[702,469,.66],[888,466,.78],[929,463,1.03],[968,468,.72]];
const cottageLight=j=>quiet?+lit:smooth((lamp-.118*j)/.39);
function farBank(g,T,t){
 g.save();g.imageSmoothingEnabled=false;
 // 松林的根部压在雪线上。中心留出破晓的光路。
 g.save();
 for(let j=0;j<118;j++){
  const x=536+j*4.5,y=473-5*sin(j*.15)-2*rng(j+60);
  const h=(8+rng(j+15)*23)*smooth((Math.abs(x-800)-31)/114);
  g.globalAlpha=.43+.38*rng(j+111);
  for(let k=0;k<5&&h>2;k++){
   const a=1+k*1.26;
   g.fillStyle=t<.62?'#455580':'#635576';g.fillRect(x-a,y-h+k*h*.18,a*2,h*.31);
   g.fillStyle=t<.62?'#bbcbed':'#ebd3db';g.fillRect(x-a,y-h+k*h*.18,a,1.6)
  }
 }
 g.restore();
 for(const [j,[x,y,s]] of hamlet.entries()){
  const v=cottageLight(j);
  const warm=(.13+.87*v)*(.96+.04*cos(4*T+j))*(1-.68*t);
  g.save();g.translate(x,y);g.scale(s,s);
  if(j===1||j===4){
   for(let i=0;i<13;i++){
    const u=(i/13+T*.23+.04*j)%1;
    g.globalAlpha=.19*(1-u);
    g.drawImage(mistBand,-37+22*u*u+6*sin(T*.86+5*u)-28*u,-35-42*u,52+57*u,11+15*u)
   }
   g.globalAlpha=1
  }
  const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  rect(-13,-26,5,13,'#424472');rect(-14,-27,7,3,'#b3bde0');
  rect(-18,-14,36,15,'#41446b');rect(-18,-4,36,5,'#575c87');
  rect(-12,-12,24,9,'#252f61');
  for(let i=0;i<6;i++){
   const a=11+2*i;
   rect(-a,-22+2*i,a*2,3,'#283558');
   rect(-a,-23+2*i,a*2,2,i<3?'#d6d6ed':'#9faacf')
  }
  rect(-24,-15,5,3,'#bfc4e2');rect(19,-15,5,3,'#bfc4e2');
  rect(-23,-12,46,2,'#313259');rect(-11,-9,23,6,'#714565');
  g.globalAlpha=warm;
  for(let i=-2;i<=2;i++)rect(5*i-1.5,-9,3,6,i%2?'#ff965d':'#ffe2a6');
  const f=g.createRadialGradient(0,-6,0,0,-6,29);
  f.addColorStop(0,'#fff5bace');f.addColorStop(.31,'#ff9c4c87');f.addColorStop(1,'#ff693300');
  rect(-29,-35,58,58,f);g.restore()
 }
 for(let i=0;i<3;i++){
  const x=527+i*196+22*sin(T*.44+i);
  g.globalAlpha=.56;g.drawImage(mistBand,x-44,450,290,32);
 }
 g.restore()
}
function winterLife(t,T){
 c.save();
 for(const [j,[x,y,s]] of hamlet.entries()){
  for(let i=0;i<9;i++){
   const p=i/9,k=i*7+j;
   const a=cottageLight(j)*(1-.64*t)*(.6+.3*sin(T*2.9+k))*(1-p);
   const w=(6+9*rng(k))*s;
   c.globalAlpha=a;c.fillStyle=i%2?'#ffe9ad':'#ffb674';
   c.fillRect(x-w*.5+sin(T*1.8+k)*4,503+i*4,w,2)
  }
 }
 shedSnow();squirrel(T);c.restore()
}

// 山脚截止于远岸上方，最后几行只延展雾色，不取水纹或冰面。
// 雪峰固定在高空，低岭只缓慢横移。水面和立起的岸景仍按原透视矩阵转动。
let snowRidges=[];
function makeSnowRidges(){
 snowRidges=pics.map((pic,day)=>sprite(1024,155,g=>{
  g.imageSmoothingEnabled=false;
  g.drawImage(pic,535,399,493,62,0,0,1024,61);
  const fog=g.createLinearGradient(0,48,0,155);
  fog.addColorStop(0,day?'#d5b7d500':'#9eace000');
  fog.addColorStop(.2,day?'#d5b7d5':'#9eace0');
  fog.addColorStop(1,day?'#635781':'#3f5587');
  g.fillStyle=fog;g.fillRect(0,48,1024,107);
  g.globalCompositeOperation='destination-in';
  for(const [x,y,edge] of [[1024,0,.21],[0,155,.14]]){
   const f=g.createLinearGradient(0,0,x,y);
   f.addColorStop(0,'#0000');f.addColorStop(edge,'#000');
   f.addColorStop(1-edge,'#000');f.addColorStop(1,'#0000');
   g.fillStyle=f;g.fillRect(0,0,1024,155)
  }
 }))
}
function paintSnowRidges(g,mix){
 if(!snowRidges.length)return;
 const x=324-Math.round(theta*190),y=Math.round(stageY(399)-pitchView*100);
 g.save();g.drawImage(snowRidges[0],x,y);
 if(mix>0){g.globalAlpha=mix;g.drawImage(snowRidges[1],x,y)}
 g.restore()
}

// 两端在大角度时会露出树根后的滩石。按卷面的端点限宽，卷杆最后压边。
function snowShelf(g,far,a,z){
 const w=184,h=151;
 for(const side of [-1,1]){
  const stones=sprite(w,h,q=>{
   const ledge=(x,y,r,high,j)=>{
    for(let k=-r;k<=r;k+=2){
     const f=Math.sqrt(1-(k/r)**2),crag=rng(k+j*7);
     const top=Math.round(y-high*f+1.45*sin(.27*k)+crag*3);
     q.fillStyle=['#25325a','#26375e','#2f4269','#1f3055'][Math.floor(4*crag)];
     q.fillRect(x+k,top,2,h-top);
     q.fillStyle='#4d6b96';q.fillRect(x+k,top,2,5+crag*high*.46);
     q.fillStyle='#91a7cb';q.fillRect(x+k,top,2,3+5*f+2*crag);
     q.fillStyle='#c8daf4';q.fillRect(x+k,top,2,2+4*f);
     if(k<0&&crag>.5){q.fillStyle='#edf6ff';q.fillRect(x+k,top,2,3)}
    }
   };
   for(const [i,p] of [[25,53,33,22],[73,69,42,37],[115,84,34,23],[155,103,34,18],
    [27,96,35,33],[72,106,28,19],[118,135,47,24],[20,146,44,30]].entries())ledge(...p,i);
   q.globalCompositeOperation='destination-in';
   const fade=q.createLinearGradient(0,0,0,h);
   fade.addColorStop(0,'#000');fade.addColorStop(.71,'#000');fade.addColorStop(1,'#0000');
   q.fillStyle=fade;q.fillRect(0,0,w,h)
  });
  g.save();g.imageSmoothingEnabled=false;
  g.transform(-side,0,side*(z-a)/(front-far),1,836+side*a,far);
  g.drawImage(stones,0,0);g.restore()
 }
}
