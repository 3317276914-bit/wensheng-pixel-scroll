'use strict';
// 卷四 · 云中流锦。开幕释放两道不同景深的锦光，花纹附着于经纬，显影沿织面移动。
// 原生画格 704 × 396，控制点依次为 x、y、深度、半幅、翻转角。两段轨迹都在淡出区域外继续。
function laFlyingBrocade(){
  const period=24,fps=60,SS=2,ACROSS=10;
  // 两幅流锦共用台口中轴。将旧画稿的交汇点移到戏台上方，树冠照常遮住朱锦的西段。
  const shiftX=LA_STAGE.x-435;
  const paths=[
    {tone:2,flower:4,box:[101,-110,468,266],offset:1.3,points:[
      [124,-34,0,17,71],[170,-41,-4,24,51],[209,-29,-5,32,29],[247,-6,-2,32,14],
      [279,24,2,30,-4],[309,51,8,25,-24],[343,64,12,21,-55],
      [373,62,16,18,-99],[405,46,10,18,-149],[442,32,3,16,-176],
      [476,32,-3,15,-204],[509,49,-4,13,-238],[549,64,-3,13,-280]]},
    {tone:1,flower:4,box:[296,-120,420,296],offset:3.1,points:[
      [696,-42,2,18,9],[657,-36,1,23,18],[616,-26,1,23,43],[577,-8,0,25,35],
      [548,24,-5,24,6],[522,51,0,21,-22],[493,61,4,18,-71],[466,59,7,15,-123],
      [435,45,4,14,-147],[399,36,0,13,-165],[358,40,-5,12,-208],[322,57,-7,13,-257]]}
  ];
  // 将烟光、暗纱、织面、游丝和金屑都保留为可单选的透明层，霄灯从前后两幅锦之间经过。
  const items=[
    ['mistJade','月白 · 青雾',1,'mist',-.08],
    ['veilJade','缥色 · 轻纱',1,'veil',-.12],
    ['silkJade','孔雀青 · 金线卷草',1,'cloth',-.18],
    ['glintJade','青锦 · 游丝',1,'glint',-.20],
    ['mistPeony','霞色 · 绛雾',0,'mist',-.27],
    ['veilPeony','胭脂 · 回风轻纱',0,'veil',-.34],
    ['silkPeony','朱砂 · 缠枝宝相花',0,'cloth',-.41],
    ['glintPeony','朱锦 · 游丝',0,'glint',-.45],
    ['silkMotes','流光 · 散金',0,'dust',-.49]
  ].map(([name,title,index,part,d])=>({name,title,index,part,d,zone:'云中流锦',flyingSilk:true}));
  const U=144,V=48,M=4,TW=U*M,TH=V*M;
  // 以灰阶记录提花线的明度。翘边、绞线和反面的颜色由光照另算。
  function jacquard(tone){
    const c=sheet(TW,TH);
    c.scale(M,M);c.translate(0,V/2);
    c.lineCap='round';c.lineJoin='round';
    const ink=a=>'rgb('+a+','+a+','+a+')';
    const path=(p,fill,edge,w=1)=>{
      const q=new Path2D(p);
      if(fill){c.fillStyle=ink(fill);c.fill(q);}
      if(edge){c.lineWidth=w;c.strokeStyle=ink(edge);c.stroke(q);}
    };
    const disk=(x,y,r,a)=>{c.fillStyle=ink(a);c.beginPath();c.arc(x,y,r,0,tau);c.fill();};
    function leaf(x,y,angle,size,wide=1){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size*wide);
      path('M0 0Q3 -5 12 -2Q8 1 6 2Q3 3 0 0',175,229,.47);
      path('M0 0Q5 -1.2 9 -1.5',0,65,.70);c.restore();
    }
    function bud(x,y,r){
      c.save();c.translate(x,y);c.scale(r,r);
      for(let i=0;i<5;i++){
        c.rotate(tau/5);path('M-.42 -.35C-1.05 -1.6 -.85 -3.2 0 -3.35Q1.5 -2.65 .42 -.35Z',202,248,.42);
      }
      disk(0,0,1.4,86);disk(0,0,.85,255);c.restore();
    }
    function peony(x,y,r,angle){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(r/16,r/16);
      for(let i=0;i<8;i++){
        c.rotate(tau/8);
        path('M0 -4Q-7 -6 -5.6 -12Q-4.3 -12.2 -3.1 -14.3Q-2 -17 0 -16Q2.7 -17 3.6 -14.2Q4.6 -12.2 5.5 -12Q6.1 -6.8 0 -4Z',78,248,1.12);
        path('M0 -5Q-4.1 -9.4 -3.9 -11.1L0 -14.7L4 -11Q3.6 -7.3 0 -5Z',211);
        path('M0 -6L-.14 -13',0,128,.8);
      }
      c.rotate(PI/8);
      for(let i=0;i<8;i++){
        c.rotate(tau/8);
        path('M0 -2C-5 -5 -3.2 -9.8 0 -10.5Q5.6 -7.5 0 -2Z',249,90,1.1);
        path('M0 -3Q-1.35 -7 0 -8.3Q1.3 -7 0 -3Z',173);
      }
      disk(0,0,4.5,104);disk(0,0,3.3,242);disk(0,0,1.8,102);disk(0,0,.85,255);
      c.restore();
    }
    function vines(){
      // 两段枝蔓以花心相接，正反面共享花位，卷草沿经线生长。
      path('M8 0C26 -2 26 -18 44 -12C54 -9 54 2 46 3C39 4 38 -5 43 -4',0,222,1.35);
      path('M24 -7C34 -12 30 14 54 10Q66 8 72 0',0,194,1.38);
      path('M9 3Q19 5 20 10C23 18 31 17 34 11',0,161,1.2);
      path('M48 -10Q60 -18 73 -6',0,172,1.2);
      leaf(24,-7,-1.42,.85);leaf(28,-9,-.96,.8);leaf(32,3,.3,.95);
      leaf(34,6,1.19,1);leaf(38,8,.81,1.08);leaf(51,0,-.42,.92);
      leaf(54,10,.31,.76);leaf(53,10,.96,.84);leaf(53,-12,-.65,.79);
      leaf(17,6,.2,.73);leaf(22,13,3.17,.7);leaf(62,-11,.42,.7);
      bud(43,-4,1.12);disk(32,12,1.25,236);disk(58,2,1,213);disk(27,6,1.05,229);
      for(let j=0;j<3;j++)disk(12+j*2.4,-12+.55*j,.71,219);
    }
    for(const x of [0,U]){
      c.save();c.translate(x,0);if(x)c.scale(-1,-1);
      vines();
      if(tone===2)peony(0,0,16,.16);
      else{
        for(let j=0;j<2;j++){
          c.rotate(PI);
          path('M-11 5C-1 2 -8 -14 4 -14C17 -14 13 2 5 0C0 -1 3 -9 7 -5',0,235,2.2);
          leaf(7,-12,.18,1.12);leaf(-3,-6,-2.26,.94);leaf(-6,-2,3.29,.88);
        }
      }
      c.restore();
    }
    peony(72,0,tone===1?10:8.9,.5);
    for(const sign of [-1,1]){
      c.save();c.scale(1,sign);
      line(0,18.4,U,.64,153);line(0,21.1,U,1.05,218);line(0,22.75,U,1.25,251);
      for(let i=-4;i<U;i+=6)path('M'+i+' 20l2 -1.1 2 1.1 -2 1.1Z',193);
      c.restore();
    }
    function line(x,y,w,h,v){c.fillStyle=ink(v);c.fillRect(x,y,w,h);}
    const pix=c.getImageData(0,0,TW,TH).data;
    const map=new Uint8Array(TW*TH);
    for(let i=0;i<map.length;i++)map[i]=pix[4*i]*pix[4*i+3]/255;
    return map;
  }
  // 两种丝线各有明面和里色。先计算色阶，逐格织入纹样时只作查表。
  function dyes(tone){
    const silk=[
      ['101d43 183d64 166483 1198a0 36bcb5 8ce9cf e0ffdf','201b4d 213369 275a87 528ba6 7fadc4 aeddd1 eaffdb'],
      ['410f34 721439 9e1238 cd2438 f54740 ff8460 ffd994','301535 66143b 992044 c63849 fa6b55 ff9367 ffe4a3']
    ][tone-1];
    function ramp(s){
      const a=s.split(' ').map(x=>parseColor('#'+x));
      return Array.from({length:64},(_,i)=>{
        const p=clamp(i/63)*(a.length-1),n=min(a.length-2,floor(p)),f=p-n;
        return [0,1,2].map(ch=>round(a[n][ch]*(1-f)+a[n+1][ch]*f));
      });
    }
    const table=new Uint32Array(2*64*32);
    const gold=ramp(tone===1?'976037 c58347 e4924d ffc674 ffea9a fff5c5 fffff5':
      '902735 cc542d f98b36 ffb95a ffe28b fff4bd fffff0');
    for(let back=0;back<2;back++){
      const yarn=ramp(silk[back]);
      for(let i=0;i<64;i++)for(let j=0;j<32;j++){
        const a=j/31,shade=gold[clamp(round(i*.63+26*a-6*back+2),0,63)],base=yarn[i];
        const mix=min(1,a*(back ? .82 : 1.15));
        const r=round(base[0]+(shade[0]-base[0])*mix);
        const g=round(base[1]+(shade[1]-base[1])*mix);
        const b=round(base[2]+(shade[2]-base[2])*mix);
        table[(back<<11)+(i<<5)+j]=(255<<24)|(b<<16)|(g<<8)|r;
      }
    }
    return table;
  }

  function spine(p){
    const nodes=p.points,n=nodes.length-1,strips=[];
    let dist=0,warp=0,origin=0,last=null;
    for(let i=0;i<n;i++){
      const a=nodes[max(i-1,0)],b=nodes[i],c=nodes[i+1],d=nodes[min(n,i+2)];
      const steps=Math.ceil(hypot(c[0]-b[0],c[1]-b[1])/3.6);
      for(let j=0;j<steps+(i===n-1?1:0);j++){
        const f=j/steps,s=f*f;
        const [x,y,z,w,ang]=b.map((v,h)=>v+.5*((c[h]-a[h])*f+
          (2*a[h]-5*v+4*c[h]-d[h])*s+(3*(v-c[h])+d[h]-a[h])*s*f));
        if(last){
          const ds=hypot(x-last.x,y-last.y,z-last.z);
          dist+=ds;warp+=ds*V/max(24,w+last.w);
        }
        if(i===p.flower&&!j)origin=warp;
        last={x,y,z,w,ang:ang*PI/180,dist,warp};strips.push(last);
      }
    }
    for(const q of strips){
      q.u=(q.warp-origin+U*6)*M;
      q.s=q.dist/dist;
    }
    return strips;
  }

  function loom(p){
    const strips=spine(p),n=strips.length,blue=p.tone===1;
    const grid=strips.map(()=>Array.from({length:ACROSS+1},()=>new Float64Array(10)));
    const atlas=jacquard(p.tone),palette=dyes(p.tone);
    const [ox,oy,w,h]=p.box,W=w*SS,H=h*SS;
    let firstRow=0;
    const c=sheet(W,H),img=c.createImageData(W,H),rgba=new Uint32Array(img.data.buffer);
    const zbuf=new Float32Array(W*H);
    let prior=NaN,pose=-1,material=-1,clock=0;
    const rng=createRng(blue?71382:32165);
    const motes=Array.from({length:blue?94:144},()=>({
      u:rng.R(0,1),delay:rng.R(0,tau),depth:rng.R(-1,1),v:rng.R(-1.15,1.15),
      speed:1+floor(rng.R(0,3)),bright:rng.R(.12,1),size:rng.R(.45,1.12),
      sway:rng.R(-14,14)
    }));
    // 中线、翻面与显影分别传播。以开幕拉完的时刻为零，无论何时点亮最后一灯，第一道光都掠过花心。
    function shape(t,curtain){
      const open=smooth(curtain),arrival=1-open;
      const sweep=sin(PI*curtain);
      for(const q of strips){
        const s=q.s,f=(blue?4:3)*t-(blue?10:11.7)*(s-.39)+p.offset;
        const g=2*t-6.4*(s-.34)+(blue?-1.35:0);
        const strength=.66+.34*sin(PI*s);
        q.cx=q.x+strength*(8.1*sin(f)+6.7*sin(g-.46))+(blue?1:-1)*arrival*39;
        q.cy=q.y+strength*((blue?8.4:10.5)*cos(f-.38)+5.5*sin(g+.6)+1.57*sin(5*t-16*s))-
          arrival*(blue?14:23)+sweep*5.2*cos(9*s);
        q.cz=q.z+8.0*cos(f+.34)+2.3*sin(g);
        q.roll=q.ang+.38*sin(f+.45)+.19*sin(g+.37)+.27*sweep*sin(8*s);
        q.light=6*t-17.4*s+p.offset+.37*sin(g-.2);
        // 朱锦由西向东明灭，青锦迟一拍从云后浮出。显影的前缘会散进夜色。
        const phase=2*t-5.63*(s-.385)-(blue?1.37:.15)+.24*sin(f+.1);
        const pulse=.5+.5*cos(phase);
        const gate=smooth((curtain*1.45-s*.78-(blue ? .08 : 0))/.66);
        const ends=smooth((s-.055)/.246)*smooth((.94-s)/.395);
        q.power=ends*gate;
        q.full=smooth((pulse-.19)/.70);
        q.rush=phase;
        q.breath=sin(4*t-13*s+p.offset);
        q.ink=q.power*(.15+.85*q.full);
        q.sheen=q.power*(.24+.76*smooth((.5+.5*cos(phase+.69)-.085)/.84));
        // 背纱与织面有不同的波长。翻折时两道轮廓交叠，隔着薄纱仍能看见霄灯。
        q.gx=q.cx+(blue?1:-1)*(6+9*cos(2*t-7*s))+.57*q.w*sin(g);
        q.gy=q.cy+(blue?-1:1)*(7+q.w*.82*sin(g+.7)+8*cos(f-.56));
        q.gw=q.w*(.40+.13*sin(f))*cos(q.roll+.77+.21*sin(g));
      }
      for(let i=0;i<n;i++){
        const q=strips[i],a=strips[max(0,i-1)],b=strips[min(n-1,i+1)];
        const dx=b.cx-a.cx,dy=b.cy-a.cy,dz=b.cz-a.cz;
        const len=max(.001,hypot(dx,dy)),len3=hypot(len,dz);
        const ux=dx/len,uy=dy/len,pitch=dz/len3,face=len/len3;
        q.nx=-uy;q.ny=ux;
        for(let j=0;j<=ACROSS;j++){
          const v=j*2/ACROSS-1,edge=abs(v),fold=q.roll+.19*v+.055*sin(q.light+v*2.3);
          const cr=cos(fold),sr=sin(fold);
          const bow=(1-v*v)*q.w*(.14+.072*sin(q.light*.5+v));
          const x=q.w*v*cr-bow*sr,z=q.w*v*sr+bow*cr;
          const pt=grid[i][j];
          const px=q.cx-uy*x-ux*pitch*z,py=q.cy+ux*x-uy*pitch*z;
          pt[0]=(px-ox)*SS;pt[1]=(py-oy)*SS;
          pt[2]=q.cz+z*face;pt[3]=q.u;pt[4]=v;
          const spec=max(0,cos(q.light+v*.94-2.25*fold));
          const rib=sin(v*7.6+.97*sin(q.light*.5)+1.41*fold);
          const glitter=max(0,cos(q.rush+.72+.64*v+q.breath*.32));
          const warm=.081*sin(1.4*fold+q.light*.5)+.047*v;
          pt[5]=.302+warm+.235*spec**5+.11*edge+.18*abs(sr)+.11*sin(fold*3+1.8*v)+.07*rib+.09*glitter;
          pt[6]=cr*face;pt[7]=q.w*abs(cr);
          const distance=hypot(px+shiftX-428,py-92);
          const sky=smooth((distance-17)/24)*smooth((py+80)/53);
          const safe=1-smooth((48-py)/28)*max(smooth((262-px)/55),smooth((px-548)/46));
          const haze=smooth((cos(q.rush+.57*v+.20*rib)+.73)/1.53);
          const flare=.12+.88*max(0,cos(q.rush+.61+v*.42));
          pt[8]=q.power*sky*safe*(.018+.94*haze**1.42)*(.82+.14*spec+.08*rib+.06*edge)*(blue ? .91 : 1);
          pt[9]=q.power*sky*safe*(.11+.74*haze+.31*flare);
        }
      }
    }
    // 两倍采样的小型深度缓冲只覆盖本幅锦缎。几何发生自遮挡时按前后关系取色。
    function triangle(a,b,d){
      const ax=a[0],ay=a[1],bx=b[0]-ax,by=b[1]-ay,cx=d[0]-ax,cy=d[1]-ay;
      const det=bx*cy-cx*by;
      if(abs(det)<1e-6)return;
      const lowX=max(0,floor(min(ax,b[0],d[0]))),highX=min(W-1,floor(max(ax,b[0],d[0])));
      const lowY=max(firstRow,floor(min(ay,b[1],d[1]))),highY=min(H-1,floor(max(ay,b[1],d[1])));
      const du=cy/det,dv=-by/det;
      for(let y=lowY;y<=highY;y++){
        const py=y+.5-ay;
        let j=(lowX+.5-ax)*du-py*cx/det,k=(lowX+.5-ax)*dv+py*bx/det;
        for(let x=lowX,idx=y*W+x;x<=highX;x++,idx++,j+=du,k+=dv){
          const i=1-j-k;
          if(j<-.00001||k<-.00001||i<-.00001)continue;
          const z=i*a[2]+j*b[2]+k*d[2];
          if(z<zbuf[idx])continue;
          zbuf[idx]=z;
          const u=i*a[3]+j*b[3]+k*d[3],v=i*a[4]+j*b[4]+k*d[4];
          let light=i*a[5]+j*b[5]+k*d[5];
          const front=i*a[6]+j*b[6]+k*d[6],half=i*a[7]+j*b[7]+k*d[7];
          const edge=(1-abs(v))*half;
          const tx=floor(u)%TW,ty=clamp(floor((v+1)*TH*.5),0,TH-1);
          const thread=atlas[ty*TW+tx];
          const solid=i*a[8]+j*b[8]+k*d[8];
          const bright=i*a[9]+j*b[9]+k*d[9];
          const weave=(ty*17+tx*5+(ty>>2)*13+(tx>>1)*7)&31;
          let gold=thread/255;
          light+=.035*(weave/16-1)+.012*((ty&3)-1.5);
          if(edge<.76){
            gold=max(gold,edge<.45 ? .99 : .79);
            light+=.18+.13*light;
          }else if(edge<1.10&&half>6)light-=.14;
          if(half<5&&edge>.83)gold*=.57;
          const l=clamp(round(light*63),0,63),g=clamp(round(gold*31),0,31);
          const col=palette[(front<0?2048:0)+(l<<5)+g];
          const a0=solid+gold*(bright-solid)+.09*bright*max(0,light-.42);
          const alpha=clamp(a0*(.95+.09*weave/31));
          rgba[idx]=(col&0xffffff)|(round(255*alpha)<<24);
        }
      }
    }
    function prepare(time,progress){
      const step=round(time*fps)%(fps*period),poseId=round(progress*240);
      if(step===prior&&poseId===pose)return;
      prior=step;pose=poseId;material=-1;
      clock=tau*step/(fps*period);
      shape(clock,pose/240);
    }
    function cloth(out){
      // 仅略过屏幕上边缘之外的行。竖屏和收卷时上缘会移动，不能把横屏裁口烘焙进去。
      const tr=out.getTransform(),start=clamp(floor((-tr.f/max(.01,tr.d)-oy-2)*SS),0,H-1);
      if(start!==firstRow){material=-1;firstRow=start;}
      if(material<0){
        rgba.fill(0,firstRow*W);zbuf.fill(-1000,firstRow*W);
        for(let i=1;i<n;i++){
          if(!strips[i-1].power&&!strips[i].power)continue;
          const a=grid[i-1],b=grid[i];
          for(let j=0;j<ACROSS;j++){
            triangle(a[j],b[j],a[j+1]);triangle(b[j],b[j+1],a[j+1]);
          }
        }
        c.putImageData(img,0,0,0,firstRow,W,H-firstRow);
        material=1;
      }
      out.drawImage(c.canvas,0,firstRow,W,H-firstRow,ox,oy+firstRow/SS,w,h-firstRow/SS);
    }
    // 光只落在有织物的局部。不改动月轮、群山或星图的底色。
    function halo(rgb){
      const k=sheet(80,80),g=k.createRadialGradient(40,40,0,40,40,40);
      for(const [t,a] of [[0,1],[.18,.8],[.48,.31],[.75,.08],[1,0]]){
        g.addColorStop(t,'rgba('+rgb+','+a+')');
      }
      k.fillStyle=g;k.fillRect(0,0,80,80);return k.canvas;
    }
    const fog=halo(blue?'39,186,211':'222,46,74'),gold=halo(blue?'182,245,255':'255,152,66');
    function mist(out){
      const alpha=out.globalAlpha;
      out.globalCompositeOperation='screen';
      for(let i=1;i<n;i+=4){
        const q=strips[i],r=q.w*1.64+12;
        const a=q.power*(.038+.076*q.full);
        out.globalAlpha=alpha*a;
        out.drawImage(fog,q.cx-r,q.cy-r,r*2,r*2);
        out.globalAlpha=alpha*q.sheen*.115;
        const k=r*.63;
        out.drawImage(gold,q.gx-k,q.gy-k,2*k,2*k);
      }
    }
    // 沿各段经线调节透明度，背纱和金丝可以先于花纹显出、稍后才散尽。
    function wash(out,rgb,amount,phase){
      const g=out.createLinearGradient(strips[0].cx,0,strips[n-1].cx,0);
      const f=(x,i)=>{
        const q=strips[i],strength=phase?(.63*q.sheen+.37*q.ink):(.74*q.ink+.26*q.sheen);
        const signal=.73+.27*cos(q.light*.5+phase);
        g.addColorStop(x,'rgba('+rgb+','+clamp(strength*signal*amount)+')');
      };
      const span=strips[n-1].cx-strips[0].cx;
      f(0,0);
      for(let i=4;i<n-1;i+=4)f(clamp((strips[i].cx-strips[0].cx)/span),i);
      f(1,n-1);
      return g;
    }
    function veil(out){
      const body=wash(out,blue?'41,172,193':'225,48,64',.43,0);
      const edge=wash(out,blue?'162,244,208':'255,165,89',.75,.4);
      const light=wash(out,blue?'86,218,212':'255,103,87',.32,1.9);
      function trace(v,reverse){
        for(let j=0;j<n;j++){
          const q=strips[reverse?n-1-j:j],a=v*q.gw;
          const x=q.gx+a*q.nx,y=q.gy+a*q.ny;
          if(j||reverse)out.lineTo(x,y);else out.moveTo(x,y);
        }
      }
      function ribbon(v,w,ink){
        out.beginPath();trace(v,false);trace(w,true);out.closePath();
        out.fillStyle=ink;out.fill();
      }
      ribbon(-1,1,body);
      out.globalCompositeOperation='screen';
      ribbon(.49,.95,light);ribbon(-.95,-.76,light);
      for(const v of [-1,-.82,.52,.91,1]){
        out.beginPath();trace(v,false);
        out.lineWidth=v===1 ? .86 : .47;out.strokeStyle=v===1?edge:light;out.stroke();
      }
    }
    function glint(out){
      const alpha=out.globalAlpha;
      out.globalCompositeOperation='screen';
      const tint=blue?'156,246,231':'255,154,72';
      const light=blue?'255,233,158':'255,217,139';
      const washA=wash(out,tint,.65,.2),washB=wash(out,light,.79,1.47);
      // 细金丝在绢面和外轮廓间穿行，金边消散以后只剩几笔带色的游丝。
      for(const [j,v] of [-1,1,-1,1,1].entries()){
        out.beginPath();
        for(let i=0;i<n;i++){
          const q=strips[i],g=grid[i][v<0?0:ACROSS];
          const f=4*clock-12*q.s+j*.93;
          const a=v*(j<2?1.16+1.15*sin(f):j===4?15.8*sin(f-.56):5.65+7.4*sin(f));
          const x=g[0]/SS+ox+q.nx*a;
          const y=g[1]/SS+oy+q.ny*a+(j===4?6.7*cos(2*clock-9*q.s):0);
          if(i)out.lineTo(x,y);else out.moveTo(x,y);
        }
        out.globalAlpha=alpha*(j<2 ? .76 : j===4 ? .39 : .55);
        out.strokeStyle=j%2?washA:washB;out.lineWidth=j===1?1.2:.59;out.stroke();
      }
      // 两束逐渐散焦的高光沿不同折面行进，尖部不留硬截面。
      for(let j=0;j<2;j++){
        const v=j?0:ACROSS;
        for(let i=1;i<n;i+=2){
          const q=strips[i],g=grid[i][v];
          const focus=max(0,cos(5*clock-15*q.s+1.13*j+p.offset));
          const hot=q.sheen*focus**8;
          if(hot<.006)continue;
          const x=g[0]/SS+ox,y=g[1]/SS+oy,r=6+hot*6;
          out.globalAlpha=alpha*hot*.37;out.drawImage(gold,x-r,y-r,r*2,r*2);
          if(hot>.22){
            out.fillStyle=blue?'#ebfff6':'#ffedc0';out.globalAlpha=alpha*hot;
            out.fillRect(x-.67,y-.62,1.55,1.22);
          }
        }
      }
    }
    function dust(out){
      out.globalCompositeOperation='screen';
      const alpha=out.globalAlpha;
      for(const m of motes){
        const u=m.u+m.speed*clock/tau,life=u-floor(u);
        const t=life*(n-1),i=min(n-2,floor(t)),mix=t-i;
        const q=strips[i],b=strips[i+1];
        const a=m.delay+4*clock;
        const v=m.v+.17*sin(2*clock+m.delay);
        const v0=q.w*v*cos(q.roll),v1=b.w*v*cos(b.roll);
        const drift=(.1+.9*life)*(.7+.3*cos(a));
        const x=(q.cx+q.nx*v0)*(1-mix)+(b.cx+b.nx*v1)*mix+drift*m.depth*19;
        const y=(q.cy+q.ny*v0)*(1-mix)+(b.cy+b.ny*v1)*mix+drift*(m.sway-19)+2.8*sin(a);
        const fade=(.17+.83*max(0,cos(a))**2)*q.power*(.36+.72*sin(q.rush+.9)**2);
        const light=clamp(fade*m.bright);
        if(light<.022||y>123)continue;
        out.globalAlpha=alpha*light;
        out.fillStyle=blue?(m.v>0?'#ffda8c':'#a4e8ff'):(m.v>0?'#ffe79e':'#ff9064');
        out.fillRect(x,y,m.size,m.size);
        if(light>.55){out.globalAlpha=alpha*light*.52;out.drawImage(gold,x-3,y-3,6,6);}
      }
    }
    return {prepare,mist,veil,cloth,glint,dust};
  }
  const looms=paths.map(loom);
  function draw(c,p,seconds,point,opening,curtain){
    if(curtain<=0||opening<=.79)return;
    const [cx,cy]=point(480,0,p.d);
    c.save();c.translate(cx-480,cy);c.scale(1/LA_GRID,1/LA_GRID);c.translate(shiftX,0);
    c.imageSmoothingEnabled=true;
    c.globalAlpha*=smooth((opening-.79)/.21);
    if(p.part==='dust'){
      for(const loom of looms){
        loom.prepare(seconds,curtain);
        c.save();loom.dust(c);c.restore();
      }
    }else{
      const loom=looms[p.index];
      loom.prepare(seconds,curtain);loom[p.part](c);
    }
    c.restore();
  }
  function stack(planes){
    const list=planes.slice();
    const place=(id,group)=>{
      const index=list.findIndex(o=>o.name===id);
      if(index<0)throw Error('卷四云锦缺少定位层 '+id);
      list.splice(index,0,...group);
    };
    place('xiao13',items.slice(0,4));
    place('peachW1',items.slice(4));
    return list;
  }
  return {items,draw,stack,period,spans:paths.length};
}

