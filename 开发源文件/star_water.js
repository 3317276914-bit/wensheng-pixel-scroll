'use strict';
// 卷一 · 星湖。先在湖面原稿坐标求波，再按卷面投影，避免转动时波纹留在屏幕上。
// 水层在岸坡和人物之前合成。两种渲染模式共用相同的水色、浪头与倒影位移。
function createStarLake(pieces,wind){
  let surface;
  function makeSurface(){
    const {day,dark,box}=pieces.water;
    const W=day.width,H=day.height;
    const pixels=m=>m.getContext('2d').getImageData(0,0,W,H).data;
    const dusk=pixels(day),night=pixels(dark);
    const c=sheet(W,H),image=c.createImageData(W,H);
    const dx=new Int8Array(W*H),dy=new Int8Array(W*H);
    const spans=[],pressure=new Float32Array(W),gold=new Float32Array(W);
    // 每行仅更新有水的区段。折射采样若越过岸线，就退回原位置。
    for(let j=0;j<H;j++){
      let i=0;
      const row=[];
      while(i<W){
        while(i<W&&!dusk[4*(j*W+i)+3])i++;
        const a=i;
        while(i<W&&dusk[4*(j*W+i)+3])i++;
        if(i>a)row.push(a,i);
      }
      spans.push(row);
    }
    for(let i=0;i<W;i++){
      const x=box[0]+.52*i;
      gold[i]=Math.exp(-(((x-468)/52)**2))+.62*Math.exp(-(((x-577)/33)**2))
        +.41*Math.exp(-(((x-378)/26)**2));
    }
    // 几组不同波长的斜浪相交。纵向用透视压缩后的距离，细波和长浪各自传播。
    // 把 sin(kx + kz + wt) 拆成列、行两次查表，帧内不逐像素做三角运算。
    const components=[
      [.082, .57,2.58,1.84],[.139,-.88,3.58,.59],
      [.213,1.65,5.16,4.29],[.329,-1.54,6.90,.24],[.462,2.57,8.22,3.19]
    ].map(([kx,kz,speed,seed])=>{
      const a=new Float32Array(W),b=new Float32Array(W),z=new Float32Array(H);
      for(let i=0;i<W;i++){
        const x=i*.52,phase=kx*x+seed+.58*sin(.05*x+seed*4)+.25*cos(.113*x+seed)+.65*sin(.021*x+seed);
        a[i]=sin(phase);b[i]=cos(phase);
      }
      for(let j=0;j<H;j++){
        const v=131*Math.log(1+j*.0076);
        z[j]=v*kz+.71*sin(.125*v+seed*5)+.48*sin(.47*v+seed)+.16*sin(2.89*v+seed);
      }
      return {a,b,z,speed};
    });
    const n=new Float32Array(10);
    return {W,H,dusk,night,c,box,image,spans,pressure,gold,components,n,dx,dy};
  }
  function shade(f,t,blue,strength){
    const {W,H,dusk,night,image,spans,pressure,gold,box,components,n,dx,dy}=f;
    const pixels=image.data,[a,b,d,e,g]=components;
    // 风前的细浪一直存在。浪带稍晚于岸上的草木，风弱后还留一段余浪。
    for(let i=0;i<W;i++){
      const x=box[0]+i*.52;
      pressure[i]=strength*(.47+.39*wind.drag(x,.19)+.39*wind.gust(x,.31)+.18*wind.gust(x,1.6));
    }
    for(let j=0;j<H;j++){
      const span=spans[j];
      if(!span.length)continue;
      const v=j/H,rise=smooth(j/35),size=(.27+.89*v)*rise;
      for(let k=0;k<components.length;k++){
        const term=components[k],phi=term.z[j]+t*term.speed;
        n[2*k]=cos(phi);n[2*k+1]=sin(phi);
      }
      const row=j*W;
      for(let k=0;k<span.length;k+=2){
        // 两个相邻原画像素组成一片水光。保留原始纹理的细节，波形用整数阶梯描绘。
        const last=span[k+1];
        for(let i=span[k];i<last;i+=2){
          const A=pressure[i]*size;
          const w0=a.a[i]*n[0]+a.b[i]*n[1],w1=b.a[i]*n[2]+b.b[i]*n[3];
          const w2=d.a[i]*n[4]+d.b[i]*n[5],w3=e.a[i]*n[6]+e.b[i]*n[7],w4=g.a[i]*n[8]+g.b[i]*n[9];
          const slope=.56*w0+.44*w1+.32*w2+.22*w3+.15*w4;
          const height=.49*w0-.42*w1+.34*w2-.19*w3+.14*w4;
          const u=round(A*(9.8*slope+2.1*w3)),v=round(A*(5.3*height+.84*w4));
          const offset=u+v*W;
          const valid=i+u>=0&&i+u+1<W&&j+v>=0&&j+v<H;
          // 迎光面有窄而断续的亮边，背风侧压出深蓝。暮光只在雪峰和谷口的倒影中偏暖。
          const face=.16*round(5*(slope+.24*w2-.12*w1));
          const crest=max(0,1.26*height+.31*w3+.16*w4-.84);
          const glint=min(.85,A*(crest*crest*1.22+max(0,face-.64)*.21));
          const value=1+A*(.15*face-.071*height);
          const cool=1-gold[i]*(1-blue);
          const R=glint*(252-124*cool)+face*6*A;
          const G=glint*(204+15*cool)+face*11*A;
          const B=glint*(119+133*cool)+face*15*A;
          const dark=(1-glint*.82)*value,dayFactor=(1-blue)*dark,nightFactor=blue*dark;
          for(let l=i;l<min(i+2,last);l++){
            const pos=row+l,jj=pos*4,src=valid&&dusk[jj+4*offset+3]?jj+4*offset:jj;
            dx[pos]=u;dy[pos]=v;
            pixels[jj]=dayFactor*dusk[src]+nightFactor*night[src]+R;
            pixels[jj+1]=dayFactor*dusk[src+1]+nightFactor*night[src+1]+G;
            pixels[jj+2]=dayFactor*dusk[src+2]+nightFactor*night[src+2]+B;
            pixels[jj+3]=dusk[jj+3];
          }
        }
      }
    }
    f.c.putImageData(image,0,0);
  }
  // 细浪前沿的亮刃和暗腹成组向西行进，近处短浪清楚，远处只见断笔。
  const rng=createRng(35716);
  const caps=Array.from({length:255},()=>{
    const v=rng.rand(),size=.48+.91*v;
    return {x:rng.R(0,673),y:275+v*119,phase:rng.R(0,tau),rate:rng.R(1.12,2.72),
      length:rng.R(5,20)*size,speed:rng.R(19,40)*size,size};
  });
  function whitecaps(f,t,blue){
    const {c,box,pressure,gold}=f;
    c.save();c.globalCompositeOperation='source-atop';
    for(const r of caps){
      const z=r.phase+t*r.rate;
      const px=830-((r.x+r.speed*t)%673),py=r.y+1.45*sin(z*.68);
      const x=round((px-box[0])/.52),y=round((py-box[1])/.548);
      if(x<0||x>=f.W||y<0||y>=f.H)continue;
      const wave=pressure[x],a=clamp(.47+.47*sin(z)+.18*cos(z*2.4+r.phase));
      const weight=a*wave;
      if(weight<.08)continue;
      const length=round(r.length*(.68+.52*a+.49*wave)),lip=round(length*.35);
      const warm=gold[x]*(1-blue);
      const col=warm>.52?'#ffe09e':warm>.22?'#fcdec9':blue>.62?'#92d2fe':'#99dbff';
      c.globalAlpha=clamp(weight*.57);
      rect(c,x-lip,y+1,length,1+round(r.size),'#081e46');
      rect(c,x+length-lip,y+1,lip,1,'#0b2750');
      c.globalAlpha=clamp(weight*.49);
      rect(c,x-lip,y,length,1,col);
      rect(c,x-lip-4,y+1,lip,1,col);
      c.globalAlpha=clamp(weight*.85);
      rect(c,x,y-1,lip+1,1,col);
      if(weight>.45){
        c.globalAlpha=clamp((weight-.42)*.91);
        rect(c,x+2,y-1,round(lip*.58)+1,1,warm>.26?'#fff4bf':'#ddfaff');
        rect(c,x-6,y-3,3,1,col);
        rect(c,x-1-lip,y+3,lip,1,col);
        rect(c,x+length-lip+3,y,4,1,col);
      }
    }
    c.restore();
  }
  // 五道星影与同位置的山影采用同一斜率，最亮的星心只做小幅浮动。
  function reflection(x,y){
    if(!surface||!surface.live)return [0,0];
    const {box,W,H,dx,dy}=surface;
    const i=round((x-box[0])/.52),j=round((y-box[1])/.548);
    if(i<0||i>=W||j<0||j>=H)return [0,0];
    const index=j*W+i;
    return [-.48*dx[index],-.33*dy[index]];
  }
  function draw(c,t,blue,opening,quiet){
    const f=surface??=makeSurface();
    const strength=smooth((opening-.3)/.47);
    f.live=!quiet&&strength>0;
    const step=quiet?0:floor(t*36);
    if(f.step!==step||f.blue!==blue||f.strength!==strength){
      f.step=step;f.blue=blue;f.strength=strength;
      shade(f,t,blue,strength);
      whitecaps(f,t,blue);
    }
    c.drawImage(f.c.canvas,...f.box);
  }
  return {draw,reflection};
}
