'use strict';
// 卷一装裱。展开阶段只改变两杆的间距，放平阶段用同一对端点决定锦面、织边与卷杆的投影。
function createStarScroll(pieces) {
  const back=257,front=429,rearHalf=357,frontHalf=415;
  const rest={curBackY:back,curFrontY:front,curTopW:rearHalf,curBotW:frontHalf,
    fullTopW:rearHalf,fullBotW:frontHalf,lay:1,unroll:1};
  const mix=(a,b,t)=>a+(b-a)*t;
  const ids=['hem','rodL','finialL','capL','rodR','finialR','capR'];
  const ramp=(a,b)=>.5*(1-Math.cos(Math.PI*clamp(a/b)));
  function onPlane(c,point,g,paint){
    const {curBackY:t,curFrontY:b,lay}=g;
    const [l,h]=point(480,t,-lay),[r,k]=point(480,b,lay),[v,w]=point(580,b,lay);
    const basis=[(v-r)/100,(w-k)/100,(r-l)/(b-t),(k-h)/(b-t)];
    c.save();c.transform(...basis,l,h);
    c.translate(-480,-t);paint(c,basis);c.restore();
  }
  // 金色菱纹从同一根织带裁出。展开时仅露出中间一段，花纹个数随露出的布幅增加。
  function band(c,x,y,w,h,flip=false){
    const im=pieces.hem.day;
    c.save();c.translate(x,flip?y+h:y);
    if(flip)c.scale(1,-1);
    c.drawImage(im,0,0,w,h);c.restore();
  }
  function path(c,t,b,a,z){
    c.beginPath();c.moveTo(480-a,t);c.lineTo(480+a,t);c.lineTo(480+z,b);
    c.lineTo(480-z,b);c.closePath();
  }
  function projectPicture(c,img,g,top,bot){
    // 原锦内框始终只读 (24,36) 起的 552 × 336，四周的旧红边从不进入新装裱。
    const {lay,fullTopW:a,fullBotW:b,curBackY:t,curFrontY:z}=g;
    const inset=mix(24,12,lay);
    if(lay<=.0001){
      c.imageSmoothingEnabled=false;
      c.drawImage(img,24,36,552,336,204,102,552,336);
      return;
    }
    // 同一段纹理的两端按所在行的实际卷宽投影。共用累积行界，斜转时不漏横缝。
    const n=Math.max(1,Math.round(1.5*(bot-top)));
    c.save();c.beginPath();c.rect(0,top,960,bot-top);c.clip();
    c.imageSmoothingEnabled=true;
    for(let j=0;j<n;j++){
      const y=mix(top,bot,j/n),half=mix(a,b,(y-t)/(z-t))-inset;
      c.drawImage(img,24,36+j*336/n,552,336/n,480-half,y,half*2,(bot-top)/n+.82);
    }
    c.restore();
  }
  function backCloth(c,point,g,img,opening,seconds,study){
    // 图版随卷面放平。山湖铺开后底布由景物覆盖，锦边和轴头仍由同一个函数绘制。
    if(opening>=.31)return;
    onPlane(c,point,g,q=>{
      const {curBackY:t,curFrontY:b,curTopW:a,curBotW:z,lay}=g;
      const innerTop=t+mix(36,13,lay),innerBottom=b-mix(36,24.67,lay);
      path(q,t,b,a,z);q.clip();
      q.imageSmoothingEnabled=true;
      q.globalAlpha*=1-ramp(Math.max(0,opening-.105),.205);
      q.fillStyle='#101936';q.fillRect(0,t,960,b-t);
      q.save();
      projectPicture(q,img,g,innerTop,innerBottom+lay);
      q.restore();
      const width=mix(24,12,lay);
      for(const side of [-1,1]){
        q.save();
        // 两侧镶边沿同一条斜线排列，内缘压着图版的两条细金线。
        const k=side*(z-a)/(b-t);
        q.transform(k,1,-side,0,480+side*a,t);
        const im=pieces.hem.day;
        q.drawImage(im,105,0,1310,im.height,0,0,b-t,width+.65);
        q.restore();
      }
      band(q,480-g.fullTopW-5,t,2*g.fullTopW+10,innerTop-t+.25,true);
      // 光扫只穿过锦面，控制两侧卷杆的亮度由各自的金属纹理负责。
      const u=(seconds-.60)/1.55;
      if(u>0&&u<1&&lay<.35&&study<.05){
        const sx=480-a+u*(a*2+120)-60;
        const grad=q.createLinearGradient(sx-56,t,sx+56,b);
        grad.addColorStop(0,'rgba(255,232,168,0)');
        grad.addColorStop(.5,'rgba(255,236,176,'+(.16*Math.sin(u*Math.PI)*(1-lay/.35))+')');
        grad.addColorStop(1,'rgba(255,232,168,0)');
        q.fillStyle=grad;q.fillRect(480-a+24,innerTop,Math.max(0,2*a-48),innerBottom-innerTop);
      }
    });
  }
  function face(c,g,id,basis=[1,0,0,1]){
    const {curBackY:t,curFrontY:b,curTopW:a,curBotW:z,lay}=g;
    const h=mix(36,24.67,lay),drop=7.65*lay;
    const visible=k=>!id||id===k;
    const [xx,xy,yx,yy]=basis,det=xx*yy-yx*xy;
    c.imageSmoothingEnabled=true;
    if(visible('hem')){
      c.save();
      c.beginPath();c.rect(480-z-.2,b-h-.17,2*z+.4,h+drop+.45);c.clip();
      band(c,480-g.fullBotW,b-h-.17,2*g.fullBotW,h+drop+.2);
      c.restore();
    }
    for(const side of [-1,1]){
      const suffix=side<0?'L':'R';
      // 杆身直接用原画的像素，映射两端的中心线，不单独替换已放平的杆。
      const head=pieces['finial'+suffix].spec.foot,foot=pieces['cap'+suffix].spec.foot;
      const [hx,hy]=head,[fx,fy]=foot;
      const dx=side*(z-a);
      const sx=480+side*a,sy=t+lay*(1+.548*hy-back),ex=480+side*z,ey=b+lay*(1+.548*fy-front);
      if(visible('rod'+suffix)){
        const {spec:s,day}=pieces['rod'+suffix];
        const width=mix(.47,.52,lay);
        // 只拉伸杆上的连纹。下端金箍随圆头移动，避免竖卷时被二次拉长。
        const endRow=746, dyArm=(ey-sy)-(fy-endRow)*mix(.39,.54,lay), syArm=endRow-hy;
        const k=(dx*dyArm/(ey-sy))/syArm-width*(fx-hx)/(fy-hy);
        c.save();
        c.transform(width,0,k,dyArm/syArm,sx,sy);
        c.drawImage(day,0,0,s.w,endRow-s.y,s.x-hx,s.y-hy,s.w,endRow-s.y);
        c.restore();
      }
      // 近端花头绕自身圆心转动，横展时与竖杆同轴。远端留在金箍里。
      for(const [k,x,y,u,v,size] of [['finial',sx,sy,hx,hy,mix(.535,.52,lay)],['cap',ex,ey,fx,fy,mix(.406,.532,lay)]]){
        if(!visible(k+suffix))continue;
        const {spec:s,day}=pieces[k+suffix];
        c.save();c.translate(x,y);
        // 铜箍与花头是圆形构件。圆心随锦面平移，轮廓仅随投影后的杆轴旋转。
        c.transform(yy/det,-xy/det,-yx/det,xx/det,0,0);
        const shaft=Math.atan2(xx*dx+yx*(ey-sy),xy*dx+yy*(ey-sy));
        c.rotate(Math.atan2(fx-hx,fy-hy)-shaft);
        c.scale(size,size);c.drawImage(day,s.x-u,s.y-v);c.restore();
      }
    }
  }
  // 导出定位点采用装裱端点，与杆的长度、斜度、箍头旋角无关。
  function anchor(id){
    if(id==='hem')return [480,front+(7.65-24.67)/2];
    const side=id.endsWith('L')?-1:1;
    const half=id.startsWith('finial')?rearHalf:frontHalf;
    return [480+side*half,1+.548*StarPieces[id].foot[1]];
  }
  const over=(c,point,g)=>onPlane(c,point,g,(q,basis)=>face(q,g,null,basis));
  function proof(c,id){c.save();face(c,rest,id);c.restore()}
  return {back,front,rearHalf,frontHalf,ids,rest,anchor,backCloth,over,proof};
}
