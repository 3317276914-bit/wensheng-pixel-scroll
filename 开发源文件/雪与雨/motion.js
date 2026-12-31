// 关节的局部旋转与父级相乘。脚底、树根和石头固定在卷面，檐下的挂件有自己的摆长。
const J={base:0,back:1,neck:2,rider:3,face:4,pole:5,cage:6,ear:7,tail:8,
 plum:9,tip:10,blossom:11,twig:12,pine:13,spruce:14,lBamboo:15,rBamboo:16,
 berries:17,fruit:18,reed:19,willow:20,wisp:21,willowR:22,lotus:23,
 chrys:24,hem:25,ribbon:26,awning:27,shoulder:28,tress:29,lamp:30,flag:31};
const joints=new Float32Array(4*Object.keys(J).length);
let breeze=0,squall=0,nod=0,breath=0,ramTap=-30,shakeAt=-30;
function joint(i,x,y,angle,dx=0,dy=0,parent=0){
 const a=cos(angle),b=sin(angle),u=x-x*a+y*b+dx,v=y-x*b-y*a+dy;
 const k=4*parent,pa=1+joints[k],pb=joints[k+1];
 joints[4*i]=pa*a-pb*b-1;joints[4*i+1]=pb*a+pa*b;
 joints[4*i+2]=pa*u-pb*v+joints[k+2];joints[4*i+3]=pb*u+pa*v+joints[k+3];
}
function posed(i,x,y){
 const k=i*4;
 return [(1+joints[k])*x-joints[k+1]*y+joints[k+2],joints[k+1]*x+(1+joints[k])*y+joints[k+3]]
}
// 一阵风先压弯迎风的叶尖，再越过冰湖。阵风之间留出静止的间隔。
const windWave=T=>sin(1.26*T+.21)+.36*sin(2.8*T+.3)+.21*cos(4.12*T);
const bellCurve=x=>exp(-x*x);
const gustAt=T=>Math.pow(.5+.5*sin(T*.93-.49+.35*sin(.34*T)),5);
const idleTime=()=>quiet?0:time;
function poseScene(T){
 if(quiet){joints.fill(0);breeze=squall=nod=breath=0;return}
 squall=gustAt(T);
 breeze=.62*windWave(T)+1.38*squall;
 if(rain){poseStreet(T);return}
 const start=time-ramTap,click=start<2.7?sin(start*4.7)*exp(-1.9*start):0;
 // 羊嗅雪、侧耳，眼睛与鼻息跟着头的转轴。骑者的重心跟随羊背，手和笼子再依次接在身体上。
 const sniff=bellCurve(((T+.73)%7.7-2.42)/.69);
 const follow=bellCurve(((T+.73)%7.7-3.38)/.38);
 nod=.96*sniff+.32*follow+.92*click;
 breath=sin(T*2.39)+.18*cos(T*4.78);
 joint(J.back,1126,646,.008*sin(1.5*T)-nod*.022,.72*sin(2.3*T),-2.35*breath+2.4*nod);
 joint(J.neck,1081,577,-.256*nod+.028*cos(2.67*T)+.049*sin(1.45*T),0,0,J.back);
 const lift=.5+.5*sin(T*1.23-.25),glance=bellCurve(((T+.32)%8.8-4.75)/1.46);
 joint(J.rider,1147,552,-.061*sin(1.64*T)+.032*nod-.062*glance,0,-.76*cos(2.67*T),J.back);
 joint(J.face,1141,478,.115*glance-.096*nod+.062*sin(2.61*T),0,-.86*lift,J.rider);
 joint(J.pole,1107,505,-.06*cos(T*2.28)+.037*lift,0,0,J.rider);
 joint(J.cage,1210,467,.11*sin(T*2.61+.6)+.097*breeze+.035*sin(T*4.55),0,0,J.pole);
 joint(J.ear,1042,539,.28*sin(T*17)*bellCurve((T%3.83-1.17)/.29),0,0,J.neck);
 joint(J.tail,1194,562,.17*sin(T*13)*bellCurve((T%5.5-3.93)/.56),0,0,J.back);
 const shake=time-shakeAt,shiver=shake>=0?exp(-2.3*shake)*sin(shake*15):0;
 // 主枝有重量，末梢比主干多摆一拍。积雪滑动时，花枝会略向上回弹。
 joint(J.plum,385,329,.0031*breeze+.009*shiver);
 joint(J.tip,549,249,.019*windWave(T-.37)+.024*squall-.068*shiver,0,0,J.plum);
 joint(J.blossom,628,232,.0052*windWave(T-.61)+.01*squall+.025*shiver,0,0,J.plum);
 joint(J.twig,387,463,.045*breeze+.036*shiver);
 joint(J.pine,1373,337,.019*windWave(T-.72)+.011*squall);
 joint(J.spruce,1112,434,.042*breeze);
 joint(J.lBamboo,201,613,.069*windWave(T)+.083*squall);
 joint(J.rBamboo,1460,617,.068*windWave(T-.59)+.082*gustAt(T-.54));
 joint(J.berries,214,691,.061*breeze);
 joint(J.fruit,1430,696,.059*windWave(T-.69)+.08*gustAt(T-.57));
 joint(J.reed,913,702,.121*windWave(T-.39)+.093*squall)
}
// 每个顶点至多由两根骨骼控制。在颈肩、脚踝和枝杈的接缝上平滑过渡。
function skin(id,x,y){
 const solo=i=>[i,i,0],mix=(i,j,w)=>[i,j,smooth(w)],base=(i,w)=>mix(0,i,w);
 switch(id){
  case '骑羊太子':{
   if(y>617)return base(J.back,(669-y)/52);
   if(x<1090&&y>477||x<1101&&y>524){
    if(y>527&&y<551&&x>1040&&x<1060)return mix(J.neck,J.ear,Math.min((1059-x)/7,(x-1040)/5,(551-y)/8,(y-527)/9));
    return mix(J.back,J.neck,Math.min((1101-x)/24,(604-y)/40));
   }
   if(x>1185&&y>563)return mix(J.back,J.tail,(x-1199)/23);
   if(x>1185&&y<538)return y>466?mix(J.pole,J.cage,(y-466)/12):solo(J.pole);
   if(x>1161&&y<490)return mix(J.rider,J.pole,(x-1161)/19);
   if(y<486&&x<1166)return mix(J.rider,J.face,(485-y)/15);
   if(x<1124&&y<521)return mix(J.rider,J.pole,(1124-x)/15);
   return mix(J.back,J.rider,(563-y)/43);
  }
  case '梅枝':
   if(x>678&&y>173)return mix(J.plum,J.blossom,Math.min((x-678)/157,(y-173)/65));
   if(y<232)return mix(J.plum,J.tip,(231-y)/135);
   return base(J.plum,(367-y)/73);
  case '低枝':return base(J.twig,(x-390)/54);
  case '亭后松':return base(J.pine,(322-y)/109);
  case '小松':return base(J.spruce,(438-y)/55);
  case '左竹':return base(J.lBamboo,(598-y)/94);
  case '右竹':return base(J.rBamboo,(589-y)/78);
  case '南天竹':return base(J.berries,Math.min((694-y)/67,(325-x)/84));
  case '红果':return base(J.fruit,Math.min((696-y)/77,(x-1332)/47));
  case '雪坡':return base(J.reed,Math.min((975-x)/42,(700-y)/39));
  default:return rain?streetSkin(id,x,y):[0,0,0];
 }
}
function skinSize(id){
 return id==='骑羊太子'||id==='持伞人'?4:
 ['柳梢','梅枝','低枝','亭后松','小松','左竹','右竹','南天竹','红果','雪坡','灯前荷叶','菊花','织坊'].includes(id)?16:0
}

// Canvas 2D 下对人物和压在卷边的小幅花木做逐像素反向投影，沿用同一套骨骼。
// 轮廓外保留活动余量，羊低头、笼子摆动时仍能命中原来的图素，蹄子不跟羊背平移。
function posedCanvas(id,box,tiles){
 const [l,a,r,b]=box,w=r-l,h=b-a,size=w*h;
 const bind=new Uint8Array(size*3),surface=sprite(w,h,()=>{}),ctx=surface.getContext('2d');
 const frames=tiles.map(s=>s.getContext('2d').getImageData(0,0,w,h).data);
 const [opening,finish]=frames,frame=ctx.createImageData(w,h);
 for(let y=0,j=0;y<h;y++)for(let x=0;x<w;x++,j+=3){
  const [p,q,k]=skin(id,l+x,a+y);
  bind[j]=p*4;bind[j+1]=q*4;bind[j+2]=Math.round(k*255)
 }
 return t=>{
  const out=frame.data;
  out.fill(0);
  for(let y=0,j=0,f=0;y<h;y++)for(let x=0;x<w;x++,j+=3,f+=4){
   const p=bind[j],q=bind[j+1],u=bind[j+2]/255,v=1-u;
   const dx=joints[p+2]*v+joints[q+2]*u,dy=joints[p+3]*v+joints[q+3]*u;
   const C=1+joints[p]*v+joints[q]*u,S=joints[p+1]*v+joints[q+1]*u;
   const X=x+l-dx,Y=y+a-dy,den=C*C+S*S;
   const sx=Math.round((C*X+S*Y)/den)-l,sy=Math.round((C*Y-S*X)/den)-a;
   if(sx<0||sx>=w||sy<0||sy>=h)continue;
   const k=4*(sy*w+sx);
   if(opening[k+3]+finish[k+3]===0)continue;
   for(let i=0;i<4;i++)out[f+i]=opening[k+i]*(1-t)+finish[k+i]*t
  }
  ctx.putImageData(frame,0,0);
  return surface
 }
}
// 简化投影也让树梢有独立的支点。
function flatMotion(id,l,a,r,b){
 const x=(l+r)/2,y=a+(b-a)*.31;
 const [i,j,w]=skin(id,x,y),bone=w>.45?j:i;
 const jointId=id==='梅枝'?J.plum:id==='柳梢'?J.willow:bone;
 if(!jointId)return;
 const [u,v]=posed(jointId,x,y),s=joints[jointId*4+1];
 flat.translate(uprightX(u,v,id),stageY(v));
 flat.rotate(s);flat.translate(-uprightX(x,y,id),-stageY(y));
}
function poseStreet(T){
 const breezeL=.71*windWave(T-.46)+squall,side=gust-.17;
 joint(J.willow,287,377,-.018*breeze-.047*side);
 joint(J.wisp,248,204,.076*breeze+.136*side,0,0,J.willow);
 joint(J.willowR,423,236,.082*breezeL+.119*side,0,0,J.willow);
 joint(J.lotus,286,682,-.046*breeze-.072*gust);
 joint(J.chrys,1390,601,-.044*breezeL-.052*gust);
 joint(J.shoulder,909,492,.011*cos(T*1.57),0,1.65*sin(1.62*T));
 joint(J.tress,922,390,.064*sin(T*1.58)+.032*sin(T*.77),0,0,J.shoulder);
 joint(J.ribbon,931,373,.18*breezeL+.14*gust,0,0,J.tress);
 joint(J.hem,932,436,-.029*windWave(T-.75)+.024*gust);
 joint(J.awning,1291,290,-.017*breezeL+.019*gust);
 joint(J.flag,1406,271,-.024*windWave(T-.92)+.024*gust);
 joint(J.lamp,1046,298,.057*breeze+.06*gust)
}
function streetSkin(id,x,y){
 const mix=(a,b,k)=>[a,b,smooth(k)],base=(i,k)=>mix(0,i,k);
 switch(id){
  case '柳梢':{
   const droop=(y-178-Math.abs(x-305)*.24)/124;
   if(x>342)return mix(J.willow,J.willowR,Math.min((x-342)/70,droop+.07));
   return mix(J.willow,J.wisp,Math.max((274-x)/95,Math.min((x-244)/80,droop)))
  }
  case '灯前荷叶':return base(J.lotus,Math.min((661-y)/100,(x-156)/67,(355-x)/62));
  case '菊花':return base(J.chrys,Math.min((592-y)/95,(1454-x)/57));
  case '持伞人':
   if(y<381&&x<941)return mix(J.shoulder,J.tress,(388-y)/14);
   if(x>934&&y<438)return mix(J.shoulder,J.ribbon,(x-934)/15);
   if(y<492)return base(J.shoulder,Math.min((x-879)/26,(492-y)/48));
   if(x>936)return base(J.hem,Math.min((x-936)/35,(613-y)/34,(y-490)/47));
   break;
  case '织坊':
   if(x>1228&&x<1436)return base(x>1356?J.flag:J.awning,Math.min((y-297)/147,(522-y)/28,(1438-x)/25,(x-1228)/23));
   if(x<1100)return base(J.lamp,Math.min((y-285)/28,(389-y)/37,(x-1020)/26,(1100-x)/20));
 }
 return [0,0,0]
}
