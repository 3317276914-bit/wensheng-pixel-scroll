'use strict';
// 风从右岸传来。所有景物用同一时钟和位置（960 格画面），根系、旗结和灯环留在各自的折片上。
function createStarWind(pieces,X,Y){
  const period=29.6,beats=[[5.25,1,1.08],[14.7,.81,1.22],[24.65,.94,.92]];
  const delay=x=>(795-x)/182;
  const wrap=(t,n)=>t-n*floor(t/n);
  let clock=0,night=0,active=0,stamp=0;
  const frames={},rigs={};
  function update(t,blue,opening,quiet){
    clock=t;night=blue;active=quiet?0:smooth((opening-.41)/.54);
    stamp++;
  }
  function gust(x,lag=0){
    if(!active)return 0;
    const now=clock-delay(x)-lag;
    let gain=0;
    for(const [beat,scale,w] of beats){
      const t=(wrap(now-beat+4,period)-4)/w;
      if(t< -1.4||t>3.9)continue;
      gain+=scale*(smooth((t+1.4)/1.4)*(1-smooth(t/2.02))
        +.31*smooth((t-1.2)/.9)*(1-smooth((t-2.1)/1.8)));
    }
    return gain*active;
  }
  // 细风始终可见，长阵风过后有一个较轻的回摆。较重的枝条和灯比叶尖慢半拍。
  function drag(x,lag=0){
    const z=clock-delay(x)-lag;
    return active*(.30+.10*sin(z*1.93)+.059*sin(z*3.41+1.5)+.026*sin(z*7.38))
      +.835*gust(x,lag)-.096*gust(x,lag+1.18);
  }
  function sound(){
    const right=gust(744),mid=gust(497),left=gust(188);
    return {gain:.73*max(right,left,mid)+.09*(right+left+mid),pan:.27*(right-left)};
  }
  function state(){
    return {time:clock,active,east:gust(755),lake:gust(480),west:gust(171),tower:drag(716),traveller:drag(323),...sound()};
  }
  // 旗梢和朱巾按布料长度逐节推进，前一段的末端就是后一段的起点。
  // 波峰沿绸面向自由端行进，两缕末梢各有重量。明、暗面在翻卷时交替，绘制在原画像素格上。
  const silkDay=['#47132a','#72132a','#8f202c','#b72728','#ce3529','#e34a2c','#ec6835','#ff9a53','#ffcc75'];
  const silkNight=['#39132c','#5d142e','#7a1c2b','#a2212d','#bc2a28','#d5402d','#ec5e32','#ff904e','#ffcc7d'];
  const silk=Array.from({length:6},(_,i)=>silkDay.map((rgb,j)=>{
    const a=parseColor(rgb),b=parseColor(silkNight[j]);
    return 'rgb('+a.slice(0,3).map((v,k)=>round(v+(b[k]-v)*i/5)).join(',')+')';
  }));
  function cloth(id){
    const flag=id==='flag', [x,y]=pieces[id].spec.foot;
    const f=frames[id]??={c:sheet(flag?75:122,flag?56:82),x:x-(flag?69:109),y:y-(flag?27:26)};
    if(f.stamp===stamp)return f;
    f.stamp=stamp;
    const c=f.c;c.clearRect(0,0,c.canvas.width,c.canvas.height);
    const wx=X(x),rate=flag?8.52:6.19,phase=clock*rate+.68*sin(clock*2.8);
    const colors=silk[round(night*5)];
    const stripe=(length,offset,fork)=>{
      let u=x-f.x, v=y-f.y+offset;
      for(let i=0;i<length;i++){
        const a=i/length;
        const wave=phase-(flag?10:8.8)*a+fork*.55;
        const pull=drag(wx-i*.52,.19*a);
        const fold=sin(wave)+.37*sin(1.78*wave+.5);
        const hang=flag ? .085-.17*pull+.095*fork : .054+.85*Math.exp(-a*5)-.268*pull+.25*fork;
        const angle=hang+.19*cos(a*7+fork)+(.19+.31*pull)*sin(wave)+a*.17*cos(a*13-2.1*clock);
        const bend=clamp(angle,-.97,1.07);
        u-=cos(bend);v+=sin(bend);
        const xx=round(u),yy=round(v);
        const tail=smooth((a-.53)/.4);
        const width=flag?(fork?4.0:6.65)-(fork?2.65:5)*tail:fork?3.3-1.85*tail:4.65-3*tail;
        const spin=.87+.145*cos(wave-.62)+.09*sin(13*a+phase);
        const half=max(.65,width*spin*(1-.78*smooth((a-.9)/.1)));
        const middle=yy+round((flag?1.72:1.2)*fold*a);
        const top=round(middle-half),bottom=round(middle+half);
        // 明暗褶脊穿过布面，窄的金线只在迎光的翻边上出现。
        for(let j=top;j<=bottom;j++){
          const z=(j-top)/(bottom-top||1);
          const bright=sin(wave*1.32+z*.95)+.36*cos(3*wave+3.8*z+.32);
          const pleat=sin(12*z+2*a+1.2*sin(wave+z));
          const yarn=((i*13+(j-middle)*31)&7)<3?.29:-.21;
          let band=round(4.1-1.28*z+1.04*bright+pleat*.93-.73*fork+yarn);
          if(j===top)band=round(5+1.35*bright-.85*fork);
          if(j===bottom)band=bright>0?2:1;
          if(half>2.1&&j===top+1&&bright>.32)band=7;
          if(half>3.2&&z>.46&&z<.6&&bright>.61)band=6;
          dot(c,xx,j,colors[clamp(band,0,7)]);
        }
        if(flag&&a<.14&&i%4===1)dot(c,xx,top+2,colors[8]);
      }
    };
    stripe(flag?51:67,flag?2:3,1);
    stripe(flag?57:100,flag?-1:0,0);
    // 固定结与绲边。贴颈的朱巾留在人的青袍景片上。
    if(flag){
      rect(c,x-f.x-2,y-f.y-6,3,14,colors[3]);
      for(const q of [-6,5])rect(c,x-f.x-3,y-f.y+q,5,1,colors[8]);
    }else{
      path(c,[x-f.x+7,y-f.y-4,x-f.x-1,y-f.y-1,x-f.x-9,y-f.y+6],colors[1],4);
      path(c,[x-f.x+7,y-f.y-6,x-f.x,y-f.y-4,x-f.x-9,y-f.y+3],colors[4],2);
      path(c,[x-f.x+6,y-f.y-6,x-f.x,y-f.y-5,x-f.x-5,y-f.y-1],colors[6]);
    }
    return f;
  }
  function ribbon(c,id){
    const f=cloth(id);
    c.drawImage(f.c.canvas,X(f.x),Y(f.y),.52*f.c.canvas.width,.548*f.c.canvas.height);
  }
  // 以原稿像素为单位。草穗分根，树叶按各自枝叉分簇，衣摆保留脚面与鞋底。
  // 每一片只绕生长点弯转，所有材质保持原画的像素比例；阴面与水面遮罩也共用这些关节。
  const clumps={
    reedLake:[[720,692,.4],[738,702,1.4],[752,698,2.6]],
    reedFront:[[954,722,.1],[965,723,.78],[977,714,1.3]],
    reedPath:[[433,657,.2],[448,662,1.1]],
    reedTurn:[[355,617,.2],[369,620,1.6]],
    reedWest:[[231,623,1.4],[245,626,2.3]],
    tuftEast:[[1508,724,.2],[1521,726,1.5]],tuftWest:[[245,720,1.2],[262,720,2.1]],
    reedFar:[[1203,530,1.3]]
  };
  const branches={
    // 叶团中心与尺寸，枝叉坐标，响应系数
    crown:[[169,350,43,32,216,393,1],[289,312,63,34,274,364,.95],[392,352,68,28,328,378,1.16]],
    east:[[282,435,48,39,278,474,.77],[352,418,61,34,331,477,1],[447,412,49,31,404,451,1.03],[481,460,57,29,419,461,1.15]],
    low:[[105,531,57,43,154,539,.9],[177,497,49,36,186,534,.88]],
    west:[[96,447,49,33,144,455,1.07],[140,407,58,32,174,449,.91],[197,402,28,36,197,438,1]],
    willow:[[1285,570,45,33,1337,583,1],[1364,529,70,37,1368,572,.95],[1461,555,58,46,1400,580,1.2]]
  };
  // 每个分支只在装载时切分一次，透明空隙始终露出它后方的真实景片。
  function prepare(id){
    const p=pieces[id],s=p.spec;
    const grass=clumps[id],tree=branches[id],small=s.kind==='tree';
    if(!grass&&!tree&&!small&&id!=='walker')return;
    const part=grass||tree||[small?[s.foot[0],s.foot[1]-4,.65]:[527,644,1]];
    const owners=new Uint8Array(s.w*s.h),plane=p.day.getContext('2d').getImageData(0,0,s.w,s.h).data;
    const bounds=Array.from({length:part.length+1},()=>[s.w,s.h,-1,-1]);
    for(let j=0,n=0;j<s.h;j++)for(let i=0;i<s.w;i++,n++){
      const k=n*4;if(!plane[k+3])continue;
      const x=i+s.x,y=j+s.y,r=plane[k],g=plane[k+1],b=plane[k+2];
      let owner=0;
      if(grass){
        const split=id==='reedLake'?[720,745]:id==='reedFront'?[951,967]:[s.foot[0]];
        const n=split.filter(u=>x>u).length;
        const m=min(part.length-1,n);
        if(y<part[m][1]-3&&r>g&&r>b*1.14)owner=1+m;
      }else if(small){
        if(y<s.foot[1]-5)owner=1;
      }else if(tree){
        let d=1;
        if(r>105&&r>b*1.18&&g>43){
          for(let m=0;m<part.length;m++){
            const [cx,cy,w,h]=part[m];
            const dist=((x-cx)/w)**2+((y-cy)/h)**2;
            if(dist<d){d=dist;owner=m+1}
          }
        }
      }else if(id==='walker'&&y>=644&&y<685&&(y<682||x<515||x>549||b>r*.83))owner=1;
      owners[n]=owner;
      const box=bounds[owner];
      box[0]=min(box[0],i);box[1]=min(box[1],j);box[2]=max(box[2],i);box[3]=max(box[3],j);
    }
    const images=[p.day,p.dark].map(im=>im.getContext('2d').getImageData(0,0,s.w,s.h).data);
    rigs[id]=bounds.map(([l,t,r,b],m)=>{
      if(l>r)return null;
      const w=r-l+1,h=b-t+1;
      const paint=images.map(buf=>{
        const c=sheet(w,h),img=c.createImageData(w,h);
        const pixels=new Uint32Array(img.data.buffer),from=new Uint32Array(buf.buffer);
        for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
          const u=(j+t)*s.w+i+l;if(owners[u]===m)pixels[k]=from[u];
        }
        c.putImageData(img,0,0);return c.canvas;
      });
      const [ax,ay,scale]=m?(tree?part[m-1].slice(4):part[m-1]):[0,0,0];
      return {paint,ax:X(ax),ay:Y(ay),n:m,scale,small,tree,grass,box:[X(l+s.x),Y(t+s.y),w*.52,h*.548]};
    }).filter(Boolean);
  }
  const bendOf=(id,p)=>{
    const {ax,scale,n}=p;
    const lag=p.tree?.19:p.small?.13:p.grass?.02:.12;
    const pressure=drag(ax,lag),flutter=sin(clock*6.05+ax*.125+scale+n*.74)+.41*sin(clock*9.1+n*1.72);
    if(p.grass)return -(.154*drag(ax,.034*scale)+(.017+.02*pressure)*flutter*active);
    if(id==='walker')return .088*pressure+.008*flutter*active;
    if(p.small)return -.06*pressure-.009*flutter*active;
    return -(.042*pressure+.009*flutter*active)*scale;
  };
  function joint(c,id,mask){
    for(const p of rigs[id]){
      if(p.n){
        c.save();c.translate(p.ax,p.ay);c.rotate(bendOf(id,p));c.translate(-p.ax,-p.ay);
      }
      if(mask||night<.999)c.drawImage(p.paint[0],...p.box);
      if(!mask&&night>.001){
        const a=c.globalAlpha;c.globalAlpha=a*night;c.drawImage(p.paint[1],...p.box);c.globalAlpha=a;
      }
      if(p.n)c.restore();
    }
  }
  // 岩台前的长芦苇跨过两级斜岸。每一根有自己的生长点、弧长与穗重。
  // 下方坐标相对原稿的 (1081,600)，末端在阵风中受压，保持连续的茎秆。
  const reeds=[
    [118,54,115,7,-.44,9],[120,53,128,14,.12,8],[124,52,135,24,.42,7],
    [130,51,144,32,.47,4],[99,66,100,36,.02,0],[95,69,81,32,-.82,9],
    [86,77,60,21,-1.38,15],[80,79,51,31,-1.03,9],[74,82,23,26,-1.82,17],
    [69,80,26,37,-1.65,12],[63,85,28,44,-1.2,11],[61,87,9,48,-1.91,16],
    [59,88,16,57,-1.74,9],[57,89,37,55,-.98,7]
  ];
  const straw=['#472637','#6c392b','#9e542a','#cd8031','#e8a349','#ffd177','#ffe5a0','#fff4c7'];
  const duskStraw=['#322137','#51313d','#7a4632','#a9642d','#d48c3d','#efa952','#ffc574','#ffe09c'];
  function reedCluster(c){
    const p=frames.rush??={c:sheet(184,110)};
    if(p.stamp!==stamp){
      p.stamp=stamp;
      const q=p.c;q.clearRect(0,0,184,110);
      const colors=night>.42?duskStraw:straw;
      for(let i=0;i<reeds.length;i++){
        const [x0,y0,tx,ty,lean,head]=reeds[i],wx=X(1081+x0);
        const z=clock*4.24+i*.53;
        const push=.275*drag(wx,i*.017)+.044*sin(z)+.017*sin(z*1.82+i);
        let lastX=x0+28,lastY=y0;
        line(q,lastX-2,lastY+1,lastX+1,lastY,colors[1],2);
        for(let a=0;a<=48;a++){
          const u=a/48,arc=sin(u*PI),bend=push*u**1.22;
          const dx=(tx-x0)*u-lean*5.3*arc,dy=(ty-y0)*u-7*arc;
          const x=round(x0+28+dx*cos(bend)+dy*sin(bend));
          const y=round(y0+dy*cos(bend)-dx*sin(bend));
          line(q,lastX,lastY,x,y,colors[u<.27?1:u<.65?2:3],u<.35?2:1);
          if(a%7!==0)line(q,lastX-1,lastY,x-1,y,colors[u<.34?3:u<.77?4:5]);
          if(a>48-head){
            const back=(48-a)/head,w=sin(back*PI)**.83;
            const d=round((2.9+(i%3)*.4)*w);
            const splinter=sin(a*4.342+i)*.55;
            const xt=round(x-(.4+splinter)*d),yt=round(y+d*(1.1+.51*splinter));
            line(q,x,y,xt,yt,colors[3+(i+a)%2]);
            if(d>0)line(q,x-1,y-1,xt-1,yt-2,colors[6]);
            if(a%3!==1)dot(q,x,y-1,colors[7]);
          }
          lastX=x;lastY=y;
        }
      }
      for(let i=0;i<21;i++){
        const x=57+i*1.52,y=88-(x-57)*.51,dir=sin(i*2.3)*11;
        const d=9+8*(1+cos(i*2.6)),press=drag(638,.14)*d*.28;
        path(q,[x+28,y,x+28+dir*.31,y-.69*d,x+28+dir-press,y-d],colors[1+i%3],1.5);
        if(i%3===2)line(q,x+28+dir*.31,y-.69*d,x+28+dir-press,y-d,colors[4]);
      }
      for(let i=0;i<10;i++){
        const x=112+2.4*i,y=51+(136-x)*.14,dx=sin(i*5.13)*6-3*drag(674),dy=3+10*abs(cos(i*3.7));
        line(q,x+28,y,x+28+dx,y-dy,colors[2+i%3],1.4);
      }
    }
    c.drawImage(p.c.canvas,X(1081-28),Y(600),.52*184,.548*110);
  }
  function animate(c,id,mask=false){
    if(!active)return false;
    if(id==='reedBright'){reedCluster(c);return true}
    if(id==='flag'||id==='scarf'){ribbon(c,id);return true}
    if(rigs[id]){joint(c,id,mask);return true}
    return false;
  }
  const lampAngle=()=>.112*drag(X(564),.36)+active*.026*sin(4.37*clock+.27*sin(clock*2.1));
  const tailAngle=()=>.29*drag(X(660),.18)+active*.067*sin(3.2*clock);
  function lampPoint(){
    const a=lampAngle(),d=.548*22;
    return [X(564)-sin(a)*d,Y(626)+cos(a)*d];
  }
  // 鬃毛、马尾末端由独立的细绺组成，随颈部点头，不移动马蹄。
  function hairs(c,tail){
    if(!active)return;
    const x=tail?667:594,y=tail?668:581,force=drag(X(x),.12);
    c.save();c.translate(X(x),Y(y));c.scale(.52,.548);
    for(let i=0;i<(tail?6:9);i++){
      const a=i*.69+clock*5.1;
      const u=tail?i-5:i*1.25,v=tail?-6+i*.43:i*.94;
      const length=tail?12-i*.62:6+2*sin(i);
      const dx=-length*(tail?.29:.92)*force+sin(a)*(1+force);
      const dy=tail?length:-1.8-3.9*force+sin(a);
      path(c,[u,v,u+dx*.41+1,v+dy*.6,u+dx,v+dy],i%3?night>.4?'#3d2235':'#502839':'#ac5e3e');
      if(!tail&&i%3===1)dot(c,u+dx*.6,v+dy*.61,'#ec9a54');
    }
    c.restore();
  }
  const random=createRng(7306);
  // 落叶诞生于枝头，随风旋转，背面深赭。主动摇树和环境阵风各自计时。
  const seeds=[[171,178],[210,198],[109,227],[229,242],[142,187],[109,279],[244,236],
    [747,284],[770,295],[727,311],[788,312],[754,287]];
  const foliage=seeds.map(([x,y],i)=>({x,y,p:i*1.536,start:random.R(-.28,1.93),dur:random.R(2.38,4.04),speed:random.R(.76,1.34)}));
  const pollen=Array.from({length:31},()=>({x:random.R(195,862),y:random.R(284,388),p:random.R(0,6.28),d:random.R(2.2,4.1)}));
  function leaf(c,x,y,p,a,scale,color){
    c.save();c.translate(round(x*2)/2,round(y*2)/2);c.rotate(p+a*7.7);
    const width=scale*(.36+.66*abs(cos(p+13*a)));
    c.scale(.58*scale,width*.54);
    path(c,[-4,0,-2,-1,1,-1,3,0,1,1,-2,1,-4,0],'#994623');
    rect(c,-2,-1,5,2,cos(p+13*a)>.07?color:'#c86a26');
    rect(c,0,-1,2,1,'#ffe294');dot(c,3,0,'#ed922f');c.restore();
  }
  function fall(c,west,click,clockNow){
    if(!active)return;
    c.save();
    for(const f of foliage){
      if((f.x<480)!==west)continue;
      for(const [peak,strength] of beats){
        const a=wrap(clock-delay(f.x)-peak-f.start,period)/f.dur;
        if(a>=1)continue;
        const arc=sin(a*PI),s=f.speed*strength;
        const x=f.x-(85*a+30*arc)*s+9*(sin(10*a+f.p)-sin(f.p))*arc;
        const y=f.y+((west?380:358)-f.y)*a**1.41-9*arc+sin(f.p+a*16)*arc*6;
        c.globalAlpha=active*smooth(a/.085)*smooth((1-a)/.19);
        leaf(c,x,y,f.p,a,.74+f.speed*.28,'#f8b53f');
      }
    }
    if(west)for(const f of click){
      const a=(clockNow-f.start)/f.d;
      if(a<=0||a>=1)continue;
      const x=f.x-(56+24*sin(f.p)+48*gust(f.x,a*f.d))*a+sin(a*11+f.p)*11;
      const y=f.y+(369+5*sin(f.p)-f.y)*a;
      c.globalAlpha=active*smooth((1-a)/.12);
      leaf(c,x,y,f.p,a,.86,f.col);
    }
    c.restore();
  }
  function motes(c){
    if(!active)return;
    c.save();
    for(const f of pollen){
      const z=wrap(clock/f.d+f.p,1),x=f.x-127*z,y=f.y-15*sin(PI*z)+2*sin(z*6+f.p);
      c.globalAlpha=sin(z*PI)**2*(.135*active+.69*gust(x));
      if(c.globalAlpha>.05)rect(c,x,y,1+floor(2*gust(x)),1,f.p<3?'#ffe5a3':'#eca658');
    }
    c.restore();
  }
  return {update,prepare,animate,drag,gust,fall,motes,hairs,tailAngle,lampAngle,lampPoint,state,sound};
}
