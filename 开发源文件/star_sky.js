'use strict';
// 卷一背景按屏幕中心定位。画卷俯仰时天际线不跟着卷杆转，宽屏与竖屏连续延伸星野。
function createStarSky(pieces,stars){
  const names={
    sky:'天色 · 靛青与暮紫',afterglow:'天色 · 山口余晖',nebula:'星汉 · 星云与暗隙',
    // 银沙是从原画提取的高光，由纹理表登记。
    field:'星汉 · 疏星',cirrus:'流云 · 高空薄绡',roseCloud:'流云 · 暮霞金边',
    lowCloud:'流云 · 远岫云脚',baseShadow:'卷外 · 环境光与落影'
  };
  const ids=['sky','afterglow','nebula','galaxy','field','cirrus','roseCloud','lowCloud','baseShadow'];
  const rgb=(a,b,t)=>'rgb('+a.map((u,i)=>round(u+(b[i]-u)*t)).join(',')+')';
  const gradient=(c,x,y,w,h,a,b,t=0)=>{
    c.save();c.translate(x,y);c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    const tone=rgb(a,b,t);
    g.addColorStop(0,tone);g.addColorStop(1,tone.slice(0,-1).replace('rgb(','rgba(')+',0)');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  };
  function glow(c,x,y,w,h,a,b,t,alpha){
    c.save();c.globalAlpha*=alpha;gradient(c,x,y,w,h,a,b,t);c.restore();
  }
  function base(c,v,night){
    const g=c.createLinearGradient(0,-180,0,595);
    for(const [y,d,n] of [
      [-180,[4,9,26],[3,7,20]],[-48,[5,13,39],[4,10,31]],[31,[7,20,54],[6,15,43]],
      [85,[16,33,77],[11,25,61]],[132,[38,48,94],[19,37,79]],
      [172,[71,56,93],[30,53,99]],[197,[98,64,90],[42,63,109]],
      [218,[78,55,85],[34,49,91]],[262,[30,31,61],[15,28,59]],
      [323,[12,21,49],[8,17,42]],[406,[7,15,38],[5,12,33]],
      [470,[13,21,48],[9,18,43]],[595,[6,11,31],[4,9,26]]
    ])g.addColorStop((y+180)/775,rgb(d,n,night));
    c.fillStyle=g;c.fillRect(v.l,v.t,v.w,v.h);
    const tall=smooth((-v.t-75)/345);
    if(tall){
      glow(c,315,v.t*.58,820,-v.t*.58,[27,45,97],[25,46,109],night,.49*tall);
      glow(c,733,484-v.t*.31,784,86-v.t*.55,[28,37,87],[17,35,88],night,.41*tall);
    }
  }
  function sunset(c,n){
    glow(c,462,200,597,109,[226,108,100],[66,90,151],n,.63);
    glow(c,462,200,375,72,[255,151,94],[110,153,208],n,.83);
    glow(c,461,204,195,53,[255,196,123],[146,188,229],n,.95);
    glow(c,461,204,91,32,[255,241,156],[207,223,250],n,.97);
    glow(c,461,204,52,9,[255,247,197],[213,225,252],n,.88);
  }
  const rng=createRng(314197);
  const hash=Float32Array.from({length:256*256},()=>rng.rand());
  function noise(x,y){
    let i=floor(x),j=floor(y);
    const a=i&255,b=(i+1)&255,u=(j&255)<<8,v=((j+1)&255)<<8;
    x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y);
    return (hash[u+a]*(1-x)+hash[u+b]*x)*(1-y)+(hash[v+a]*(1-x)+hash[v+b]*x)*y;
  }
  // 断续的双股星河，堆叠蓝紫尘团。细小星尘随局部密度聚散，留出暗沟与五星周围的空处。
  let dust;
  function cloudsOfStars(){
    const w=1280,h=460,c=sheet(w,h),pixels=c.createImageData(w,h),data=pixels.data;
    const rr=createRng(920145);
    for(let i=0;i<w;i++){
      const x=i-110;
      const cy=244-.302*x+sin(x*.009)*6;
      const a=smooth((x-104)/209)*smooth((1153-x)/250);
      if(!a)continue;
      const band=48+14*sin(x/56)+8*sin(x/17);
      for(let j=max(0,floor(cy)+61);j<min(h,cy+350);j++){
        const y=j-205;
        const u=x-y*.43, v=y-cy;
        const bend=v+31*(noise(u/116,v/67)-.5)+8*(noise(u/39,v/27)-.5);
        const lane=abs(bend+13*sin(u*.023+1));
        const fog=1.12*noise(u/99,v/46)+.72*noise(u/41,v/27)+.53*noise(u/18,v/15)
           +.29*noise(u/9,v/6)+.19*noise(u/3,v/2)+.12*rr.rand();
        const core=clamp(1.16-abs(bend)/band),ramp=clamp(1-abs(bend)/(band+53));
        const rift=.28+.72*smooth((lane-1)/12);
        const strength=a*ramp*rift*smooth((205-y)/65)*smooth(j/45)*(1-.45*smooth((x-737)/160));
        if(strength<=0)continue;
        const d=strength*(max(0,fog-1.05)*(.19+.59*core)+.072*ramp);
        const pink=noise(u/128,56+v/29);
        const k=4*(j*w+i);
        const dot=rr.rand()<d*.35?rr.rand()**2:0;
        data[k]=59+87*pink+81*d+dot*93;
        data[k+1]=114+30*pink+72*d+dot*92;
        data[k+2]=220+24*pink+30*d+dot*49;
        data[k+3]=min(238,192*d+146*dot);
      }
    }
    c.putImageData(pixels,0,0);
    return c.canvas;
  }
  let starSheet;
  function makeStars(v){
    const scale=v.w*v.h<1100000?1.5:1;
    const c=sheet(v.w*scale,v.h*scale),hot=[];
    const tones=['#e4eaff','#f9c88a','#96caff','#879eec','#c5cbff','#ffdca5','#90adff'];
    // 分区播种，改变窗口只改变外围可见范围，五星附近的小星位置不变。
    for(let i=floor(v.l/200);i<(v.l+v.w)/200;i++)for(let j=floor(v.t/200);j<(v.t+v.h)/200;j++){
      const pr=createRng((i+23)*31541+(j+31)*752839+357);
      for(let k=0;k<185;k++){
        const x=pr.I(0,199)+i*200,y=pr.I(0,199)+j*200;
        const stamp=pr.rand(),index=pr.I(0,tones.length-1);
        const pick=pr.rand(),phase=pr.R(0,6.28);
        if(x<v.l||x>=v.l+v.w||y<v.t||y>=v.t+v.h)continue;
        const lower=smooth((y-246)/85);
        const hole=stars.some(([sx,sy])=>hypot(x-sx,y-sy)<21);
        const side=smooth((abs(x-480)-309)/150);
        const horizon=smooth((y-110)/85)*(1-smooth((y-241)/87));
        const quiet=1-.68*smooth((y-428)/54)*(1-smooth((y-519)/71))*(1-smooth((abs(x-480)-65)/160));
        const controls=1-.85*(1-smooth((y-v.t-49)/22))*
          (1-smooth((min(x-v.l-266,v.w+v.l-x-151))/64));
        const veil=(1-.87*horizon)*(hole?.22:1)*(1-.38*lower)*quiet*controls;
        const strength=(.1+.76*stamp**3)*veil;
        const xx=round((x-v.l)*scale),yy=round((y-v.t)*scale);
        const beacon=stamp>.959&&pick>.48&&controls>.64&&!hole&&(y<145||y>260||side>.6);
        const col=tones[index];
        if(beacon){
          const warm=index===1||index===5;
          const r=pick>.92?2:1;
          const tint=warm?[255,176,95]:[97,154,255];
          glow(c,xx,yy,5*scale,5*scale,tint,tint,0,strength*.37);
          c.globalAlpha=strength*.68;
          if(pick>.72)gleam(c,xx,yy,r,col);
          c.globalAlpha=1;
        }
        c.globalAlpha=strength;dot(c,xx,yy,col,stamp>.945&&pick>.8?2:1);
        c.globalAlpha=1;
        if(pick>.92||beacon)hot.push({x,y,col,a:veil*(.33+stamp*.42),phase,beacon});
      }
    }
    return {w:v.w,h:v.h,canvas:c.canvas,hot};
  }
  function field(c,v,t,night,still){
    if(!starSheet||starSheet.w!==v.w||starSheet.h!==v.h)starSheet=makeStars(v);
    c.save();c.globalAlpha*=.86+.14*night;
    c.drawImage(starSheet.canvas,v.l,v.t,v.w,v.h);
    if(!still)for(const s of starSheet.hot){
      const glint=sin(s.phase+t*(.91+.18*s.phase))+.35*sin(2.1*t+s.x);
      if(glint<.53)continue;
      c.globalAlpha=clamp((glint-.53)*s.a);
      dot(c,s.x,s.y,s.col);
      if(s.beacon&&glint>1.09){c.globalAlpha*=.37;gleam(c,s.x,s.y,1,s.col)}
    }
    c.restore();
  }
  // 横云按高、中、低三种速度经过。轮廓采用成团的积云与断开的窄带，霞光只落在下沿和薄处。
  const banks={
    cirrus:{speed:1.36,y:78,h:102,
      day:['#172752','#3f447b','#746498','#ae7799','#eb958d'],
      dark:['#101e48','#253e77','#405991','#607db0','#99acdc'],
      clumps:[[-6,118,128,12],[103,133,91,6],[206,124,81,8],[293,148,49,4],[439,154,52,3],
        [734,112,104,8],[824,103,86,12],[936,129,108,6],[1094,116,123,13],[1240,144,93,8]]},
    roseCloud:{speed:2.85,y:114,h:102,
      day:['#292851','#574068','#995872','#dc7d78','#ffb780'],
      dark:['#11244e','#233965','#43578a','#6175a3','#95b0d3'],
      clumps:[[-17,153,107,18],[96,165,148,12],[204,157,61,8],[258,176,96,7],[393,181,33,3],
        [537,172,75,5],[698,158,70,8],[829,144,89,11],[950,165,135,18],[1085,149,138,12],[1230,165,92,10]]},
    lowCloud:{speed:4.55,y:161,h:114,
      day:['#201f45','#3b2e54','#67405d','#aa5a69','#f48c72'],
      dark:['#0c1b3e','#182b53','#2c4276','#485c8c','#6788b3'],
      clumps:[[-20,219,155,26],[92,201,124,12],[199,187,95,7],[318,203,91,6],
        [660,196,79,9],[778,210,94,11],[928,196,135,17],[1034,221,130,19],[1200,201,130,10]]}
  };
  const cycle=1320;
  function cloudSheet(key,dark){
    const layer=banks[key],c=sheet(cycle,layer.h),p=dark?layer.dark:layer.day;
    const dice=createRng(layer.y*7159),{R,I,rand}=dice;
    function stroke(x,y,w,h,ink,a){
      x=(round(x)%cycle+cycle)%cycle;
      c.globalAlpha=clamp(a);c.fillStyle=p[ink];
      c.fillRect(x,y,w,h);
      if(x+w>=cycle)c.fillRect(x-cycle,y,w,h);
    }
    for(const [cx,cy,r,h] of layer.clumps){
      const y=cy-layer.y;
      const wisps=key==='cirrus', low=key==='lowCloud';
      const alpha=wisps?.52:low?.79:.71;
      const lobes=Array.from({length:10},(_,j)=>{
        const xx=R(-.8,.8)*r;
        return [xx,R(.14,.49)*r,h*R(.37,1.12)*(1-.63*abs(xx/r))];
      });
      const skyline=[],base=[];
      for(let j=-r;j<r;j++){
        let top=0;
        for(const [u,radius,z] of lobes)top=max(top,z*sqrt(max(0,1-((j-u)/radius)**2)));
        const k=smooth((r-abs(j))/(.48*r));
        const shore=noise((cx+j)/19,cy/4)+noise((cx+j)/4.3,cy/3)*.45;
        skyline.push(round(-top*k-.6*h*k*shore));
        base.push(round((.08+.42*noise((cx+j)/29,cy/3))*h*k));
      }
      for(let u=0;u<2*r;u++){
        const x=cx-r+u,z=skyline[u],b=base[u];
        const weight=smooth(min(u,2*r-u)/(.53*r));
        if(b-z<1||weight<.02)continue;
        const t=alpha*weight;
        stroke(x,y+z,1,b-z,0,t*.84);
        stroke(x,y+z+1,1,round((b-z)*.5),1,t*.51);
        const warm=noise(x/26,cy/9)*.87+noise(x/5,cy/3)*.4;
        if(warm>.41)stroke(x,y+b-2,1,2,2,(warm-.25)*t);
        if(warm>.62)stroke(x,y+b-1,1,1,warm>.9?4:3,(warm-.38)*t);
      }
      for(let i=0;i<round(r*.48);i++){
        const u=I(0,2*r-1),x=cx-r+u,b=base[u],z=skyline[u];
        const center=1-abs(u-r)/r;
        const width=I(5,round(r*.69));
        const dy=I(z-3,b+4),sun=dy>=b-1;
        const ink=sun?(rand()<.34?4:3):rand()<.38?0:dy>z*.35?2:1;
        const a=alpha*(.26+.74*center)*R(.22,.98);
        stroke(x-width*.73,y+dy,width,1,ink,a);
        if(i%4===0)stroke(x-width*.85,y+dy+1,round(width*.6),1,ink,a*.47);
      }
      for(let j=0;j<6;j++){
        const width=I(8,round(r*.75)),x=cx+I(-r,r)-width*.85;
        const v=y+I(3,6+round(h*.64));
        stroke(x,v,width,1,3,R(.06,.32));
        stroke(x+I(2,11),v,round(width*R(.22,.68)),1,4,R(.16,.45));
      }
    }
    return c.canvas;
  }
  // 透光区以两座雪峰之间的鞍部为中心，云经过山口前先变薄。
  // 在独立云片上减透明度，保留底下的余晖、星河和地平线。
  let windowOfLight,cloudMix;
  function openingMask(){
    const q=sheet(496,204);
    q.translate(248,102);q.scale(248,102);
    const g=q.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'#000');g.addColorStop(.48,'#000');
    g.addColorStop(.62,'rgba(0,0,0,.82)');g.addColorStop(.82,'rgba(0,0,0,.28)');
    g.addColorStop(1,'transparent');
    q.fillStyle=g;q.fillRect(-1,-1,2,2);
    return q.canvas;
  }
  function flow(c,key,v,t,night){
    const bank=banks[key];
    bank.morn??=cloudSheet(key,false);
    if(night>.001)bank.night??=cloudSheet(key,true);
    windowOfLight??=openingMask();
    const width=Math.ceil(v.w);
    if(!cloudMix||cloudMix.canvas.width!==width)cloudMix=sheet(width,114);
    const q=cloudMix;
    q.clearRect(0,0,width,bank.h);
    const d=-((t*bank.speed+.65*sin(.18*t))%cycle);
    q.save();
    for(let x=d+floor((v.l-d)/cycle)*cycle;x<v.l+v.w;x+=cycle){
      if(night<.999){q.globalAlpha=1-night;q.drawImage(bank.morn,x-v.l,0)}
      if(night>.001){q.globalAlpha=night;q.drawImage(bank.night,x-v.l,0)}
    }
    q.globalAlpha=1;q.globalCompositeOperation='destination-out';
    q.drawImage(windowOfLight,v.sx-v.l-248,v.sy-bank.y-102);
    q.restore();
    c.drawImage(q.canvas,0,0,width,bank.h,v.l,bank.y,width,bank.h);
  }
  // 薄雾覆在远滩上，由沙洲和高坡遮住近缘。固定雾底沿松林和岸线起伏，
  // 只让内部的浓淡和横向雾丝向西流动，避免整团雾移走后重新露出接缝。
  let mist;
  function makeMist(){
    const left=116,top=215,w=728,h=70,period=1024;
    const q=sheet(w,h),img=q.createImageData(w,h);
    const shape=new Float32Array(w*h),sun=new Float32Array(w),drift=new Float32Array(period*h);
    const ridge=[[116,256],[225,258],[340,263],[433,260],[486,256],[553,260],
      [609,254],[687,242],[741,246],[810,254],[844,255]];
    for(let i=0,k=1;i<w;i++){
      const x=left+i;
      if(x>ridge[k][0])k++;
      const [u,a]=ridge[k-1],[v,b]=ridge[k];
      const y=a+(b-a)*smooth((x-u)/(v-u))+2.6*(noise(x/23,19)-.5);
      const light=Math.exp(-(((x-464)/117)**2));
      const edge=smooth(i/65)*smooth((w-i-1)/62)*(1-.17*smooth((x-530)/134));
      sun[i]=light;
      for(let j=0;j<h;j++){
        const z=top+j-y;
        const body=smooth(1-abs(z)/(z<0?18+13*noise(x/62,1):14));
        const upper=smooth(1-abs(z+11-6*noise(x/58,4))/12);
        const gap=smooth((j+1)/8)*smooth((h-j-1)/7);
        shape[j*w+i]=edge*gap*(.36*body+.116*upper)*(1-.34*light);
      }
    }
    // 预制一条可首尾相接的密度图。低频山岚里穿插短而薄的像素笔触。
    for(let j=0;j<h;j++){
      const density=x=>{
        const bend=j+3.2*noise(x/65,3+j/18)+1.1*noise(x/17,54+j/4);
        return .61*noise(x/63,bend/7)+.32*noise(x/27,bend/2.3)+.22*noise(x/13,j*1.4);
      };
      for(let i=0;i<period;i++){
        const t=smooth(i/96);
        drift[j*period+i]=t*density(i)+(t<1?(1-t)*density(i+period):0);
      }
    }
    return {left,top,w,h,period,q,img,shape,sun,drift};
  }
  function shoreMist(c,t,night,opening,wind){
    if(opening<=.19)return;
    const f=mist??=makeMist();
    const {left,top,w,h,period,q,img,shape,sun,drift}=f;
    const step=floor(t*24);
    if(f.step!==step||f.night!==night){
      f.step=step;f.night=night;
      const data=img.data,mask=period-1;
      const d=step*.39+1.8*sin(t*.59),base=floor(d),frac=d-base;
      const fast=floor(d*1.61),f2=d*1.61-fast;
      for(let i=0;i<w;i++){
        const glow=sun[i],warm=glow*(1-night);
        const breath=wind?wind.gust(left+i,.53):0;
        const shade=1-.09*breath;
        for(let j=0;j<h;j++){
          const index=j*w+i;
          if(!shape[index])continue;
          const col=i+base,row=j*period;
          const a=drift[row+(col&mask)]*(1-frac)+drift[row+((col+1)&mask)]*frac;
          const b=drift[row+((i+fast+342)&mask)]*(1-f2)+drift[row+((i+fast+343)&mask)]*f2;
          const haze=clamp((.02+1.84*a+.53*b)*shape[index]*shade,0,.56);
          const p=index*4;
          data[p]=157+84*warm-49*night+32*glow*night+23*a;
          data[p+1]=159+29*warm-17*night+23*glow*night+18*a;
          data[p+2]=205-40*warm+14*glow*night+16*a;
          data[p+3]=round(255*haze);
        }
      }
      q.putImageData(img,0,0);
    }
    c.save();c.globalAlpha*=smooth((opening-.19)/.38);
    c.drawImage(q.canvas,left,top);c.restore();
  }
  function shadow(c,n,opening){
    glow(c,480,435,477,50,[2,3,18],[1,4,18],n,.91);
    glow(c,480,432,438,17,[1,3,14],[1,2,12],n,.85*opening);
    glow(c,202,442,144,9,[213,105,48],[182,107,62],n,.10*opening);
    glow(c,740,442,145,9,[213,105,48],[182,107,62],n,.10*opening);
  }
  function paint(c,x,y,night=0,t=0,still=true,opening=1,only,lights,sx=461,sy=204){
    const v={l:480-x,t:-y,w:2*x,h:540+2*y,sx,sy};
    c.save();c.translate(-v.l,-v.t);
    for(const id of only?[only]:ids){
      if(id==='sky')base(c,v,night);
      else if(id==='afterglow'){
        c.save();c.translate(sx-461,sy-204);sunset(c,night);c.restore();
      }
      else if(id==='nebula'){
        dust??=cloudsOfStars();
        c.save();c.globalAlpha=.64+.36*night;c.drawImage(dust,-110,-205);
        // 高屏在卷外留下较淡的尘团，避开顶部题名、中下方点星进度与底部按钮。
        if(v.t< -110){
          const a=smooth((-v.t-110)/420);
          c.save();c.globalAlpha*=.46*a;
          c.translate(464,v.t*.51);c.rotate(.74);c.scale(1.18,1.39);c.drawImage(dust,-640,-234);
          c.restore();
          c.save();c.globalAlpha*=.23*a;
          c.translate(742,506-v.t*.30);c.scale(1.48,.86);c.drawImage(dust,-630,-256);
          c.restore();
        }
        if(lights)for(let i=0;i<lights.length;i++){
          const u=stars[i][0]+(i-2)*32,w=244-.302*u;
          if(lights[i])glow(c,u,w,92,32,[97,123,248],[106,156,255],night,.24*lights[i]);
        }
        c.restore();
      }
      else if(id==='galaxy'){
        const p=pieces.galaxy;
        c.save();c.globalAlpha=.86+.14*night;c.drawImage(p.day,...p.box);c.restore();
      }
      else if(id==='field')field(c,v,t,night,still);
      else if(id==='baseShadow')shadow(c,night,opening);
      else flow(c,id,v,t,night);
    }
    c.restore();
  }
  return {names,ids,paint,shoreMist};
}
