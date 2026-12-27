'use strict';
// 卷四戏台。以下尺寸是 704 × 396 中的格数，幕、台板、台唇和台阶各有自己的深度。
// 台板由后墙脚一路向前伸，转动视角时前沿跟台唇，后沿跟锦屏。
const LA_STAGE={
  x:371, back:229, front:251, rearHalf:52, frontHalf:75, rearD:-1.35, frontD:-.60,
  track:-.828, hem:242, wait:.24, duration:2.28
};
// u 在 [-1,1]，v 由后台的 0 到台唇的 1。演出物件的脚点和台板透视共用这套坐标。
function laStageFoot(u,v){
  const a=LA_STAGE,k=LA_GRID,w=a.rearHalf+(a.frontHalf-a.rearHalf)*v;
  return {x:(a.x+u*w)/k,y:(a.back+v*(a.front-a.back))/k,
    d:a.rearD+(a.frontD-a.rearD)*v,scale:w/a.frontHalf};
}
function laStageObjects(original){
  const a=LA_STAGE, list=[],index=new Map(original.map(p=>[p.name,p]));
  const part=(name,title,z,extra={})=>({name,title,z,phase:0,zone:'戏台纵深',stagePart:true,...extra});
  const move=(name,u,v)=>{
    const p=index.get(name),offset=([x,y,...rest])=>[x+u,y+v,...rest];
    return {...p,z:p.z+v,move:[u,v],contact:offset(p.contact),light:p.light?offset(p.light):undefined};
  };
  for(const p of original){
    switch(p.name){
      case 'screen':
        list.push(part('innerWall','后台 · 暗木衬壁',a.rearD-.015),
          {...p,title:'后台 · 牡丹锦屏',z:a.rearD,place:[319,194,104,37]},
          part('wingW','左厢 · 侧壁',-1.076,{side:-1}),
          part('wingE','右厢 · 侧壁',-1.076,{side:1}));
        break;
      case 'stage':
        list.push(part('boards','戏台 · 木质演区',a.frontD,{deck:true}),
          part('stageShade','戏台 · 幕脚投影',a.frontD,{deck:true}),
          {...index.get('pendantW'),z:-1.22},{...index.get('pendantE'),z:-1.22},
          // 后续表演层接在这里，脚点用 laStageFoot，台唇、台阶与大幕从前方遮挡。
          part('stage','前台 · 朱漆台唇',a.frontD));
        break;
      case 'steps':
        list.push({...move('steps',0,19),title:'前台 · 青石台阶',place:[333,251,76,14]});
        break;
      case 'drapeW':
        list.push(part('curtainW','左扇 · 团花开合大幕',a.track,{side:-1,curtain:true,zone:'帷幕'}),
          part('curtainE','右扇 · 团花开合大幕',a.track,{side:1,curtain:true,zone:'帷幕'}),
          {...p,title:'左侧束幔',z:-.796});
        break;
      case 'drapeE':list.push({...p,title:'右侧束幔',z:-.796});break;
      case 'pendantW':case 'pendantE':break;
      case 'planterW':case 'planterE':list.push(move(p.name,p.name.endsWith('W')?-9:9,14));break;
      case 'floorW':case 'floorE':list.push(move(p.name,p.name.endsWith('W')?-13:13,19));break;
      default:list.push(p);
    }
  }
  return list;
}
function makeLanternStage(){
  const a=LA_STAGE,k=LA_GRID;
  const palette=hexes=>hexes.split(' ').map(hex=>'#'+hex);
  const wood=palette('1a1429 291930 3c2033 532437 6e303e 873c3d a44e3d c56343 d77546 e58c4e f3a958 fbc271 ffdb8b fff1bc');
  const metal=palette('432033 783037 a34d38 c8773d e39446 fcbc5f ffde84 fff6b4');
  const red=palette('230f24 381128 4a132b 60132b 77152b 90182b a81c2c ba252d ce2c2d e13d32 ef5338 f56b43 ff8951');
  const center=a.x, cache=new Map();
  function create(x,y,w,h,paint){
    const c=sheet(w,h);c.imageSmoothingEnabled=false;
    c.save();c.translate(-x,-y);paint(c);c.restore();
    return {lit:c.canvas,box:[x/k,y/k,w/k,h/k]};
  }
  const line=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  function sideWing(c,side){
    // 由内向外推开的侧厢。檐口、暗格、地脚线分别朝向同一个消失点。
    for(let u=0;u<26;u++){
      const x=center+side*(48+u)-(side===-1?1:0);
      const top=198-floor(u*.32),bottom=229+floor(u*.89);
      line(c,x,top,1,bottom-top+1,wood[u%6===2?2:1]);
      for(let v of [2,5,22,24,bottom-top-4,bottom-top-2]){
        line(c,x,top+v,1,1,wood[v===22?2:4]);
      }
      if(u===0||u===1||u===3||u===11||u===12||u===19||u===22)
        line(c,x,top,1,bottom-top+1,wood[u===1||u===12?6:u===0?0:3]);
      if(u>4&&u<11&&u%3!==2){
        for(let v=8;v<21;v+=4)line(c,x,top+v,1,3,wood[4+((u+v)%3)]);
      }
    }
  }
  // 画板缝时用台板深度反推横向坐标，近处的木板更宽。暖光集中于表演区，边缘留暗。
  function boards(c){
    const r=createRng(21471);
    for(let y=a.back-1;y<=a.front+1;y++){
      const t=clamp((y-a.back)/(a.front-a.back)),w=round(laStageFoot(1,t).scale*a.frontHalf);
      for(let x=-w;x<w;x++){
        const u=(x+.5)/w, v=(y-a.back+1);
        const plank=(u+1)*7.5;
        const grain=.51*sin(5.72*floor(plank)+v*.19)+.25*sin(12.4*plank-v*.1);
        const seam=plank-floor(plank);
        const joints=(v+floor(plank)*7)%15;
        const pool=4.4*max(0,1-u*u*1.19-(t-.56)**2*2.85);
        let l=4.1+2*t+pool+grain+r.R(-.26,.26);
        if(seam<.07)l-=2.5;else if(seam<.2)l+=.64;
        if(!joints)l-=1.18;
        if(v<3)l-=1.4;
        line(c,x+center,y,1,1,wood[clamp(round(l),1,12)]);
      }
    }
    for(let i=0;i<3;i++)line(c,center-54-i,a.back-2+i,108+2*i,1,wood[[7,2,4][i]]);
  }
  function apron(c){
    for(let x=-75;x<75;x++){
      const hot=3*max(0,1-abs(x)/76);
      for(let i=0;i<10;i++){
        let l=[10,8,5,3,2,2,2,2,4,1][i]+hot*(i<4?1:.36);
        if(abs(x)>72)l-=2;
        line(c,center+x,a.front+i,1,1,wood[clamp(round(l),0,13)]);
      }
    }
    for(const side of [-1,1]){
      const base=side===-1?302:409;
      line(c,base,254,31,5,'#361d30');
      line(c,base+1,255,29,3,'#254051');
      for(let x=1;x<30;x++){
        const d=abs((x+1)%6-3),y=d===3?1:d;
        line(c,base+x,255+y,1,1,metal[x%3?3:5]);
        if(d===0)line(c,base+x,257,1,1,metal[4]);
      }
      for(const s of [0,30])line(c,base+s,254,1,5,wood[7]);
    }
  }
  function material(p){
    switch(p.name){
      case 'innerWall':return create(299,191,144,53,c=>{
        line(c,299,191,144,53,'#1a1328');
        line(c,316,197,110,35,'#422034');
        line(c,318,199,106,31,'#22203a');
      });
      case 'wingW':case 'wingE':return create(p.side<0?297:419,189,26,63,c=>sideWing(c,p.side));
      case 'boards':return create(295,227,152,26,boards);
      case 'stage':return create(296,251,150,10,apron);
      case 'stageShade':return create(296,229,150,22,()=>{});
      case 'curtainW':case 'curtainE':return create(p.side<0?center-69:center,191,69,54,()=>{});
    }
    throw Error('缺少戏台部件 '+p.name);
  }
  // 同一朵八瓣团花绣在两扇幕的合缝处，分开后花纹随布褶一起收向台柱。
  // 将金线预织在展开的布面上，拉幕时从布料坐标取样，饰纹不会浮在空中。
  const stitches=new Int8Array(69*54).fill(-1);
  function stitch(x,y,n){
    if(x>=0&&x<69&&y>=0&&y<54)stitches[y*69+x]=n;
  }
  for(let j=0;j<47;j++)for(let i=0;i<69;i++){
    const x=i+.5,y=j-28,r=hypot(x,y),theta=atan2(y,x);
    const f=cos(8*theta);
    if(r<2.45)stitch(i,j,6);
    else if(r<=6.25+1.21*f&&f>-.54)stitch(i,j,r>5+.72*f?5:3);
    else if(abs(r-9.0-.86*f)<.55)stitch(i,j,4);
    else if(abs(r-11.2)<.55)stitch(i,j,3);
    if(i>13&&i<33){
      const sy=round(30+2.1*sin((i-14)*.35));
      if(j===sy)stitch(i,j,3);
      if([17,24,29].includes(i)&&abs(j-sy)===1)stitch(i,j,4);
    }
    // 下摆的回纹和小菱花对齐，中缝以一道暗金滚边收口。
    const d=abs((i+2)%10-5)+abs(j-43);
    if((d===2&&j>=41)||d===0)stitch(i,j,d===0?5:3);
    if([15,25,34].includes(j)&&i>15&&i<56&&(i+(j===25?0:6))%12===0)stitch(i,j,2);
  }
  for(const [x,y] of [[15,26],[24,33],[35,27],[46,22],[49,31]]){
    for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
      const m=abs(i)+abs(j);
      if(m===0||m===2)stitch(x+i,y+j,m===0?5:3);
    }
  }
  const curve=(t,yn,side)=>{
    // 牵绳在帘腰，帘腰先动，布脚与上沿稍后跟上，最后在两侧略作回落。
    const lag=.11*abs(yn-.55)*2+(side<0?0:.018);
    const u=clamp((t-lag)/(1-lag)),s=smooth(u);
    const shape=58.5-11.2*pow(abs(yn-.55)/.55,1.56)+.85*sin(yn*6.2);
    return shape*s+1.36*sin(u*PI*2.8)*sin(u*PI)*yn;
  };
  // 幕布每个像素仍按原织纹着色，一帧只向画布提交一次。
  const colors=new Map([...red,...metal].map(col=>[col,parseColor(col).slice(0,3)]));
  const buffers=new Map();
  function curtain(data,side,t,light){
    const pleats=[.45,.92,.57,.78,.63,.94,.38,.66,.48,.88,.62,.33];
    for(let j=0;j<54;j++){
      const yn=clamp(j/50),gap=curve(t,yn,side),left=round(gap),width=69-gap;
      const squeeze=gap/58,hemPull=curve(t,1,side)/54;
      for(let x=left;x<69;x++){
        const u=clamp((x+.5-gap)/width),fabric=68*u;
        const phase=fabric*.602+(1-yn)*.49*sin(fabric*.21+yn*1.4)+
          1.02*squeeze*sin(yn*5+u*3.2)+.08*side;
        const f=cos(phase),shine=max(0,sin(phase+.34));
        const hem=round(a.hem-191-.63*f-hemPull*(1.2+1.8*(1-u))+1.22*sin(PI*t)*sin(u*7.2-yn));
        const edge=hem-j;
        if(edge<0)continue;
        const v=clamp(round(j*51/hem),0,53);
        const embroidery=stitches[v*69+round(fabric)];
        const amp=pleats[floor(fabric/6.4)];
        const gather=smooth((yn-.73)*4.2)*.67;
        const heat=(.61+.39*light)*(.61+.39*smooth((j-5)/14))*(1-.23*gather);
        const lobes=(5.58+2.63*f+1.55*shine*shine+amp*1.1+.36*cos(fabric*.97-yn*3.2)+
          1.04*sin(PI*u)-.8*squeeze)*heat;
        let col=red[clamp(round(lobes),0,12)];
        if(embroidery>=0){
          const n=embroidery+round((lobes-7)*.47);
          col=metal[clamp(n,0,7)];
        }
        if(edge===0)col=red[1];
        if(edge===1||edge===3)col=metal[clamp(round(.67*lobes),1,7)];
        if(x===left)col=side<0?red[1]:red[3];
        if(x===left+1&&gap>0.65)col=metal[clamp(round(heat*6),2,6)];
        if(gap<=.65&&x===1&&j>8&&embroidery<0)col=red[round(9*heat)];
        const i=4*(j*69+(side===-1?68-x:x)),rgb=colors.get(col);
        data[i]=rgb[0];data[i+1]=rgb[1];data[i+2]=rgb[2];data[i+3]=255;
      }
    }
  }
  function shadow(data,t){
    for(let y=0;y<a.front-a.back;y++){
      const n=y/(a.front-a.back),w=round(52+n*23);
      const gap=curve(t,1,-1);
      for(let x=-w;x<w;x++){
        const d=abs(x+.5);
        const wing=.59*smooth((d-w+20)/20);
        const dim=smooth((d-gap+4)/10)*(1-smooth((y-12)/6))*(1-smooth(t)*.71);
        const seam=smooth((d-gap+7)/10)*max(0,1-abs(y-13)/3);
        const i=4*(y*150+x+75);
        data[i]=21;data[i+1]=12;data[i+2]=36;
        data[i+3]=round(255*clamp(.13*(1-n)+wing+.55*dim+.24*seam,0,.87));
      }
    }
  }
  function animate(c,p,progress,mix){
    // 同一动画格可以直接复用。每次更新只碰一扇幕或一块投影自己的局部画布。
    const frame=round(progress*144),light=p.curtain?round(mix*18):0,key=frame*19+light;
    if(cache.get(p.name)!==key){
      const b=p.lit.getContext('2d');
      if(!buffers.has(p.name))buffers.set(p.name,b.createImageData(p.lit.width,p.lit.height));
      const img=buffers.get(p.name);
      img.data.fill(0);
      if(p.curtain)curtain(img.data,p.side,frame/144,light/18);
      else shadow(img.data,frame/144);
      b.putImageData(img,0,0);
      cache.set(p.name,key);
    }
    c.drawImage(p.lit,...p.box);
  }
  return {material,animate};
}

