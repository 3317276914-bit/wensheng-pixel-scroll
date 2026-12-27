'use strict';
// 谢幕后山城的两重花火。坐标是天幕原生的 704 × 396 像素，时间从双狮收势算起。
// 每一发取自己的相对时间，沿同一条带阻力的抛物线采样余烬。切出、恢复、导出时无需补算粒子。
function laFireworks(skies){
  const sw=LA_PIXEL_WIDTH,sh=172,tau=2*Math.PI;
  const palettes=[
    ['#fff3b2','#ffd06a','#ff8b32','#c33b21'], // 金柳
    ['#fff0ca','#ffab98','#fa5056','#a62755'], // 石榴
    ['#f1ffee','#92f0e5','#52c7ce','#5266ad'], // 青瓷
    ['#fff4dc','#ffd2aa','#f6899c','#b6437e']  // 海棠
  ];
  const make=(name,title,firework)=>({name,title,zone:'天幕',firework,left:0,top:0,
    x:0,y:0,w:sw/LA_GRID,h:sh/LA_GRID,lit:sheet(sw,sh).canvas});
  const far=make('firefliesFar','远山花火 · 小朵流星',1);
  const near=make('firefliesNear','远山花火 · 金柳与重瓣',2);
  skies.splice(skies.findIndex(p=>p.name==='halo'),0,far,near);
  const rng=createRng(19781229),R=(a,b)=>rng.R(a,b);
  const period=24;
  // 起时、爆心、半径、花色、花式。两翼轮流亮起，中间留出月轮和舞台屋脊。
  const score=[
    [.00,580,61,43,0,1],[.43,376,90,28,1,0],[1.45,637,88,17,3,0],
    [2.62,107,41,27,0,2],[3.68,536,86,19,2,0],[4.12,624,50,34,1,1],
    [5.61,348,81,34,3,2],[6.28,382,98,15,0,0],[7.73,571,72,35,0,2],
    [8.56,615,97,18,1,0],[9.15,103,47,22,1,0],[10.40,365,53,39,0,1],
    [11.43,304,94,17,2,0],[12.18,602,63,41,3,2],[13.23,546,91,17,0,0],
    [14.55,270,66,32,1,2],[15.25,343,82,22,0,0],[16.54,627,63,33,2,0],
    [17.38,570,86,25,0,1],[18.48,365,79,31,1,0],[19.23,223,39,19,3,0],
    [20.40,580,50,37,0,2],[21.06,632,86,21,1,0],[22.42,307,80,27,0,1],
    [23.28,369,91,17,3,0]
  ];
  const events=score.map(([at,x,y,r,tone,kind])=>{
    const small=r<26,rise=small?.56:.76,life=kind===1?2.14:small?1.23:1.76;
    const sparks=[],offset=R(0,tau),drift=R(-4,4),launch=R(-17,17);
    const n=small?22:kind===1?46:40;
    for(let i=0;i<n+(small?10:23);i++){
      const core=i>=n,theta=offset+tau*(i+R(-.19,.19))/(core?small?10:23:n);
      const reach=r*(core?R(.32,.62):R(.83,1.08));
      sparks.push({x:Math.cos(theta)*reach,y:Math.sin(theta)*reach*R(.83,1),
        delay:R(0,.038),life:life*R(.69,1.07)*(core?.79:1),
        tail:R(.085,.2)*(kind===1?1.61:1),fall:R(.78,1.25)*(kind===1?11:7),
        phase:R(0,tau),flicker:R(17,34),core,lit:i%3===0});
    }
    return {at,x,y,r,tone,kind,small,rise,life,sparks,drift,launch};
  });
  const curves=palettes.map(colors=>{
    const ctx=sheet(96,96),g=ctx.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,colors[1]+'cd');g.addColorStop(.14,colors[2]+'79');
    g.addColorStop(.47,colors[2]+'31');g.addColorStop(1,colors[3]+'00');
    ctx.fillStyle=g;ctx.fillRect(0,0,96,96);return ctx.canvas;
  });
  function draw(c,o,age){
    const {x,y,r,small,rise,tone,kind,launch,drift}=o,col=palettes[tone];
    const t=age-rise;
    const dot=(u,v,ink,a)=>{
      if(a<.035)return;
      c.globalAlpha=Math.min(1,a);c.fillStyle=ink;c.fillRect(Math.round(u),Math.round(v),1,1);
    };
    function halo(u,v,size,a,k=tone){
      if(a<.025)return;
      c.globalAlpha=Math.min(1,a);c.drawImage(curves[k],Math.round(u)-size,Math.round(v)-size,size*2,size*2);
    }
    if(t<.24){
      for(let i=0;i<15;i++){
        const u=(age-i*.016)/rise;
        if(u<0||u>1)continue;
        const a=(1-i/15)*Math.min(1,u*5),v=(1-u);
        const cx=x+v*launch+Math.sin(i*2.3+o.x)*i*.061,cy=y+(148-y)*v*(1-.59*u)+i*.21;
        if(!i)halo(cx,cy,6,.86,0);
        dot(cx,cy,i<2?'#fff4b1':i<7?'#ffba55':'#f66b38',a);
      }
    }
    if(t<0)return;
    const flash=Math.exp(-t*7);
    halo(x,y,Math.round(r*1.62),.47*flash+.31*Math.max(0,1-t/o.life));
    halo(x,y,Math.round(4+.52*r),flash);
    const drag=v=>1-Math.exp(-2.65*v);
    for(const p of o.sparks){
      const q=t-p.delay,f=q/p.life;
      if(q<0||f>=1)continue;
      const shimmer=.5+.5*Math.sin(q*p.flicker+p.phase);
      const strength=Math.min(1,3.5*(1-f))*(1-(.15+.6*f)*shimmer)*(small?.84:1);
      const trail=Math.min(q,p.tail*(1.38+.58*f)),count=small?6:kind===1?12:9;
      const hot=p.core&&kind===2?palettes[0]:col;
      for(let i=count;i>=0;i--){
        const w=i/count,a=q-trail*w,k=drag(a);
        const u=x+p.x*k+a*drift,v=y+p.y*k+p.fall*a*a;
        if(i===0&&p.lit&&!small)halo(u,v,4,.52*strength);
        const ink=i===0?(f<.34||p.lit?hot[0]:hot[1]):w<.35?hot[1]:w<.73?hot[2]:hot[3];
        dot(u,v,ink,strength*(1-w*.92)*(i===0?1:.9));
      }
    }
    dot(x,y,'#ffeb9d',flash);
  }
  const cache=new Map();
  function paint(ctx,p,seconds){
    const frame=Math.floor(seconds*40);
    if(cache.get(p.name)!==frame){
      const c=p.lit.getContext('2d');
      c.clearRect(0,0,sw,sh);c.save();c.globalCompositeOperation='lighter';
      for(const o of events){
        if(o.small!==(p===far))continue;
        const dt=frame/40-o.at;
        if(dt<0)continue;
        const age=dt%period;
        if(age<o.rise+o.life*1.07)draw(c,o,age);
      }
      c.restore();cache.set(p.name,frame);
    }
    ctx.save();ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha*=p===far?.79:.97;ctx.drawImage(p.lit,0,0);ctx.restore();
  }
  return {paint,period};
}
