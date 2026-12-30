'use strict';
// 卷二 · 花树双禽。画卷在 960 × 540 的逻辑像素网格上展开。各画层使用独立的随机序列。
const GARDEN_VERSE = '花枝轻了又重，两只鸟隔着春风相认。';
const GARDEN_BACK = 257, GARDEN_FRONT = 429;
const gardenD = y => clamp(2 * (y - GARDEN_BACK) / (GARDEN_FRONT - GARDEN_BACK) - 1, -1, 1);
// The lady, clickable fan and study pointer share the same sprite origin.
const GARDEN_LADY = {x:304, y:266, fanX:69, fanY:28};
const TANG_WINDOW = { x:54, y:36, w:492, h:336, sourceW:740, sourceH:506 };

function gardenScroll() {
  // This trim belongs to the new scroll. The photo is kept whole inside the mat.
  const mount = sheet(600,408), silk = sheet(800,460);
  function trim(c, h, width) {
    const bg='#163942', mid='#2e6461', rim='#b67d3e', gold='#ecc276', light='#ffe3a0';
    rect(c,0,0,width,h,bg);
    for (const y of [1,3,h-4,h-2]) rect(c,0,y,width,1,y===3||y===h-4?rim:gold);
    const cy=round(h/2);
    for (let x=0;x<=width;x+=40) {
      for (const k of [-1,1]){
        for(let i=0;i<20;i++){
          const y=cy+round(k*sin(i*.157)*h*.24);
          rect(c,x+i*2-19,y,3,h===36?1:2,rim);
          if(i%3===0)dot(c,x+i*2-19,y+k*3,light);
        }
        oval(c,x+k*15,cy,3,2,mid);
        dot(c,x+k*14,cy,gold);
      }
      for(let i=0;i<8;i++){
        const a=i*PI/4;
        oval(c,x+cos(a)*6,cy+sin(a)*h*.137,2,h===36?2:3,i%2?rim:gold);
      }
      diamond(c,x,cy,5,'#843b38');
      diamond(c,x,cy,3,light);dot(c,x,cy,rim);
      diamond(c,x+20,cy,3,gold);diamond(c,x+20,cy,1,'#903738');
    }
  }
  for (const c of [mount,silk]){
    const w=c.canvas.width,h=c.canvas.height;
    rect(c,0,0,w,h,'#123543');
    const band=sheet(w,w===600?36:54);
    trim(band,band.canvas.height,w);
    c.drawImage(band.canvas,0,0);
    c.drawImage(band.canvas,0,h-band.canvas.height);
    const edge=w===600?54:26;
    for(const s of [-1,1]){
      const x=s<0?0:w-edge;
      for (let y=0;y<h;y+=24){
        const cx=x+edge/2;
        diamond(c,cx,y,11,'#32645e');diamond(c,cx,y,8,'#d09851');
        diamond(c,cx,y,6,'#642f33');diamond(c,cx,y,3,'#f1c87d');
        for(const i of [-1,1]) if(edge>26) diamond(c,cx+i*13,y+12,4,'#a78146');
      }
      for(const i of [1,3,edge-4,edge-2])rect(c,x+i,0,1,h,'#e3b267');
    }
    const r=createRng(67822);
    for(let i=0;i<15600;i++)rect(c,r.I(0,w),r.I(0,h),1,3,r.pick(['#ffd78a17','#1d12202b']));
  }
  const image=new Image();
  image.onload=()=>{
    const {x,y,w,h}=TANG_WINDOW;
    mount.imageSmoothingEnabled=true;
    mount.imageSmoothingQuality='high';
    mount.drawImage(image,x,y,w,h);
    mount.imageSmoothingEnabled=false;
  };
  image.src=TANG_PHOTO;
  return {silk,brocade2D:mount,image};
}

// 先按现桥原先的颜色绘制湖面取样底稿。两次绘制共用桥面、桥洞和两处落脚位置。
function paintGardenBridge(c) {
  const cx=541, bed=331, rx=112*.68, ry=37;
  const deck=x=>round(281+31*((x-cx)/112)**2);
  const stone=['#503e51','#654a56','#775561','#895f60','#a16e64','#b48069','#c69274','#dba97e','#efbf91','#ffdb9c','#ffeabb'];
  const tint=v=>stone[clamp(round(v),0,stone.length-1)];
  const r=createRng(43012);
  const seam=x=>abs(x-round(x));
  const arc=x=>abs(x-cx)<rx?round(bed-ry*sqrt(1-((x-cx)/rx)**2)):bed;
  function masonry(){
    // 拱圈的接缝沿半椭圆指向拱心，边墙则是横砌错缝。
    for(let x=415;x<=652;x++){
      const top=deck(x),end=arc(x),u=(x-cx)/rx;
      for(let y=top;y<end;y++){
        const v=(bed-y)/ry,radius=hypot(u,v),angle=atan2(u,v);
        const radial=(radius-1)*radius/hypot(u/rx,v/ry);
        const stoneNo=round(angle*25/PI);
        const weather=sin(stoneNo*71.8)*.68+r.R(-.36,.36);
        const light=1-abs(angle)*.42+cos(angle*2.3)*.39;
        let shade;
        if(radial<2.2)shade=.56+light+.38*weather;
        else if(radial<3.1)shade=3.7+light+.43*weather;
        else if(radial<8.2){
          const gap=(.5-seam(angle*25/PI))*8;
          shade=5.51+light+.65*weather;
          if(!stoneNo)shade+=.7;
          if(gap<.56)shade-=2.37;
          else if(gap<1.31)shade+=.88;
          if(radial<4.25)shade+=1.38;
        }else if(radial<9.3)shade=3.78+light+.28*weather;
        else {
          const row=floor((bed-1-y)/5),offset=(x+row*7)%14;
          shade=5.55+.51*sin(row*53+floor((x+row*7)/14)*4.6)+r.R(-.3,.38);
          if(y%5===0||offset===0)shade-=1.18;
          if(y%5===1&&offset!==0)shade+=.73;
        }
        if(y>318)shade-=(y-318)*.185;
        if(y>327)shade=max(2.43,shade-.36);
        dot(c,x,y,tint(shade));
      }
    }
    // 左右桥台只在岸上落脚，水线以断续的暖灰反光收边。
    for(const [l,h] of [[415,464],[618,652]]){
      for(let x=l;x<=h;x++){
        const y=max(deck(x)+5,323);
        if(y>328)continue;
        const joint=(x-l+3)%13===0;
        dot(c,x,y,tint(6.22+r.R(-.62,.5)));
        rect(c,x,y+1,1,328-y,tint((joint?2.62:4.1)+sin(floor((x-l+3)/13))*.41));
        dot(c,x,328,'#886168');
        dot(c,x,329,'#976c64');
        dot(c,x,330,((x+3)%11<4)?'#976f69ba':'#946c6ad2');
      }
      for(let x=l+2;x<h-3;x+=r.I(5,11)){
        const w=min(h-x,r.I(2,7));
        rect(c,x,329+r.I(0,1),w,1,r.pick(['#dc9776cd','#ffc782b0','#b58783cc']));
      }
    }
    // 石栏下檐。向阳的铺面和挑出的压顶之间留一行阴影。
    for(let x=415;x<=652;x++){
      const y=deck(x),joint=(x-2)%11===0;
      rect(c,x,y-2,1,2,joint?'#bc7760':'#e4ac72');
      dot(c,x,y-2,'#fdcc80');dot(c,x,y,'#ffdfa0');
      dot(c,x,y+1,tint(joint?6:8));
      dot(c,x,y+2,tint(joint?4.2:6.7));
      dot(c,x,y+3,'#84555a');
      dot(c,x,y+4,'#a46e5b');
    }
    // 券顶和两侧桥腹嵌浅浮雕。流云围着花心。
    function carving(x,y){
      const data=['...aha...','..ahaah..','.ahkccha.','ahcckccah','.ahcckha.','..aheha..','...aha...'];
      const inks={a:'#874e4b',h:'#d69351',c:'#ffdf92',e:'#f5b566',k:'#a44132'};
      data.forEach((row,j)=>[...row].forEach((k,i)=>{if(inks[k])dot(c,x+i-4,y+j-3,inks[k])}));
      for(const sign of [-1,1]){
        const pts=[[4,-1],[5,-2],[6,-2],[7,-1],[6,0],[8,0],[9,-1],[10,-1],[10,-2],[11,-2],[12,-2],[12,-1]];
        for(const [a,b]of pts){dot(c,x+a*sign,y+b+1,'#976254');dot(c,x+a*sign,y+b,'#f1b977')}
      }
    }
    carving(cx,288);
    for(const x of [451,631]){
      diamond(c,x,316,4,'#976452');diamond(c,x,315,3,'#e3ac77');
      for(const side of [-1,1]){
        rect(c,x+side*4,315,side*4,1,'#ffce8a');
        dot(c,x+side*7,314,'#e1ac77');dot(c,x+side*5,316,'#a36558');
      }
      for(const sign of [-1,1]){
        dot(c,x+sign*2,315,'#ffcf89');dot(c,x,315+sign*2,'#ffcf89');
      }
      diamond(c,x,315,1,'#ac674e');
    }
  }
  function balustrade(){
    const red='#be4031',maroon='#7e2c32',plum='#5b2e39',gold='#f6b454',honey='#ffe09a';
    // 两道朱漆横枋之间镂空。斜格的转折跟随每一小段的坡度。
    for(let x=cx-108;x<=cx+108;x++){
      const y=deck(x),dx=(x-cx+108)%18,j=abs(dx-9);
      rect(c,x,y-13,1,3,plum);
      dot(c,x,y-13,dx%6===3?'#ffe195':'#eb994b');
      dot(c,x,y-12,'#d84b31');
      rect(c,x,y-6,1,3,maroon);
      dot(c,x,y-6,'#ec914e');dot(c,x,y-5,red);
      if(j<=4){
        const t=round(j*.5);
        dot(c,x,y-11+t,'#ffbf61');dot(c,x,y-7-t,'#cf6a39');
        if(j===0)dot(c,x,y-9,'#ffda83');
      }else if(j<=6)rect(c,x,y-10,1,4,j===5?'#b34930':'#7a3438');
    }
    for(let x=422;x<433;x++){
      const y=deck(x),dip=round((433-x)*.36);
      rect(c,x,y-13+dip,1,3,maroon);
      dot(c,x,y-13+dip,'#eca056');dot(c,x,y-12+dip,red);
      if(x===423||x===428)rect(c,x,y-11+dip,2,9-dip,'#983434');
      dot(c,x,y-5,'#b44830');
    }
    for(let n=-6;n<=6;n++){
      const x=cx+18*n,y=deck(x),large=abs(n)===5;
      rect(c,x-2,y-15,5,13,plum);rect(c,x-1,y-14,3,12,red);
      rect(c,x-1,y-13,1,10,abs(n)>0&&n>0?'#f49047':'#d3593b');
      rect(c,x+1,y-13,1,10,maroon);
      for(const off of [-15,-5]){
        rect(c,x-3,y+off,7,2,off===-5?'#884745':maroon);
        rect(c,x-2,y+off,5,1,gold);
      }
      rect(c,x-2,y-3,5,2,'#c07d55');rect(c,x-3,y-2,7,1,'#fbca83');
      if(large)lamp(x,y-14);
      else{
        rect(c,x-2,y-16,5,2,'#a45939');
        rect(c,x-1,y-18,3,2,'#d77c3c');
        rect(c,x-2,y-17,5,1,'#f2ae4b');
        dot(c,x-1,y-17,honey);dot(c,x,y-18,'#ffdb81');
        dot(c,x,y-15,'#c26c31');dot(c,x,y-19,gold);
      }
    }
  }
  function lamp(x,y){
    // 桥头的一对小宫灯。比水榭的主灯暗一级。
    rect(c,x-3,y-10,7,10,'#762d35');
    rect(c,x-2,y-9,5,8,'#eb7539');rect(c,x-1,y-8,3,6,'#ffcc65');
    rect(c,x,y-8,1,5,'#ffef9c');
    for(const side of [-1,1])rect(c,x+side*3,y-8,1,8,'#ab502e');
    rect(c,x-4,y-2,9,2,'#7c3433');rect(c,x-3,y-2,7,1,'#f6aa4a');
    rect(c,x-4,y-11,9,3,'#543242');rect(c,x-3,y-9,7,1,'#df8442');
    for(let k=-5;k<=5;k++){
      const a=y-13+round(sqrt(abs(k))*1.3);
      rect(c,x+k,a,1,max(1,y-9-a),'#33414a');dot(c,x+k,a,'#7a7c69');
      if(abs(k)===5)dot(c,x+k,a-1,'#f8b753');
    }
    rect(c,x-1,y-14,3,2,'#b35832');dot(c,x,y-15,'#ffdc78');
    rect(c,x-5,y-10,11,1,'#423341');
    for(const s of [-1,1]){
      dot(c,x+s*4,y-11,'#73664c');
      dot(c,x+s*5,y-12,'#fcbe61');
      dot(c,x+s*6,y-12,'#ab7041');
      dot(c,x+s*5,y-11,'#48393d');
      dot(c,x+s*4,y-9,'#f6b65f');
      dot(c,x+s*2,y-4,'#d66426');
      dot(c,x+s*3,y-1,'#ffd77a');
    }
    rect(c,x-2,y-9,5,1,'#9e4331');
    pixelGlow(c,x,y-5,8,9,'#ffb74046',5,1.7);
  }
  masonry();
  balustrade();
  return {cx,bed,rx,ry,deck,arc};
}

// 卷二 · 跨河石拱桥。各部分都在原画的整数网格上绘制，后栏独立投影。
function finishGardenBridge(bridge,form){
  const {cx,bed,rx,ry,deck,arc}=form;
  const bx=408,by=244,parts={};
  function layer(id,d=.025){
    const c=sheet(256,92);
    c.translate(-bx,-by);
    parts[id]={canvas:c.canvas,x:bx,y:by,d,paint:g=>g.drawImage(c.canvas,bx,by)};
    return c;
  }
  const rear=layer('rear',-.045),body=layer('body'),relief=layer('relief');
  const road=layer('road'),rail=layer('rail'),pier=layer('pier'),lamp=layer('lamp');
  const rock=['#4a3b50','#594455','#694e5a','#7a565d','#8e6160','#a47065','#b7826c','#c89273','#d8a37c','#e8b688','#f3c892','#ffdc9f','#fff0bb'];
  const ink=k=>rock[clamp(round(k),0,rock.length-1)];
  const brass=['#783c32','#a15232','#c87735','#ec9a43','#ffc961','#ffe194','#fff3bf'];
  const gold=k=>brass[clamp(round(k),0,brass.length-1)];
  const r=createRng(270612);
  // 向阳的券石有一像素亮棱。内圈退入背光，临水处留暖灰的折光。
  for(let x=415;x<=652;x++){
    const top=deck(x),bottom=arc(x),u=(x-cx)/rx;
    for(let y=top;y<bottom;y++){
      const v=(bed-y)/ry,t=atan2(u,v),s=sin(t),k=cos(t);
      const offset=(hypot(u,v)-1)/hypot(s/rx,k/ry);
      const index=round(t*23/PI);
      const edge=(.5-abs(t*23/PI-index))*PI/23*hypot(rx*k,ry*s);
      const sun=.47*cos(t*2.2)+.4*k+.18*s;
      const grain=r.R(-.25,.25);
      const facet=.82*sin(abs(index)*7.45)+.23*cos(index*5.9);
      let shade;
      if(offset<1.33)shade=1.31+.61*cos(t*3)+grain;
      else if(offset<2.78)shade=3.16+sun+.54*facet;
      else if(offset<3.88)shade=8.73+sun+facet;
      else if(offset<9.65){
        shade=6.74+facet*.86+sun+grain;
        if(offset>8.46)shade-=.97;
        else if(offset<5.4)shade+=.64;
        if(edge<.52)shade-=3.02;
        else if(edge<1.33)shade+=1.31;
        else if((x*7+y*9)%53===0)shade-=.94;
      }else if(offset<10.7)shade=3.47+.52*sun;
      else if(offset<11.73)shade=8.1+sun;
      else{
        const row=floor((322-y)/5),cut=(x+row*7-2)%15,slab=floor((x+row*7-2)/15);
        const h=(322-y)%5;
        shade=6.36+.48*cos(slab*7.7+row*13.46)+grain+.23*sin(x*.53);
        if(h===0||!cut)shade-=1.58;
        if(h===4&&cut>1)shade+=.99;
        if(h===1&&cut<4)shade-=.63;
      }
      if(y>313)shade-=min(2,(y-313)*.12);
      dot(body,x,y,ink(shade));
    }
  }
  for(const [left,right]of [[415,464],[618,652]]){
    for(let x=left;x<=right;x++){
      const t=max(323,deck(x)+4),dx=x-left;
      const joint=(dx+4)%14===0;
      for(let y=t;y<bed;y++){
        const jitter=sin(floor((dx+4)/14)*2.1)*.47+r.R(-.28,.28);
        let k=[7.7,5.1,3.6,4.62,4.14,3.3,2.91,3.6][y-323];
        if(joint&&y<329)k-=2.05;
        if((dx+3)%14===0&&y>325)k+=1;
        dot(body,x,y,ink(k+jitter));
      }
      if(x===left+1||x===right-1)rect(body,x,325,1,4,'#90676a');
      if((x*5+7)%27<9)dot(body,x,329,'#ab7f75');
      dot(body,x,330,(x+3)%11<5?'#997470e6':'#765967da');
    }
    for(const [u,v,w] of [[3,329,5],[12,330,3],[20,328,4],[27,330,5],[39,329,6]]){
      if(left+u+w>right)continue;
      rect(body,left+u,v,w,1,v===330?'#d09177b8':'#bf8876');
      dot(body,left+u+1,v,'#e7b27e');
    }
  }
  function stamp(c,x,y,rows,colors){
    rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
      if(colors[ch])dot(c,x+i-floor(row.length/2),y+j-floor(rows.length/2),colors[ch]);
    }));
  }
  // 券顶的海棠花心与桥腹的折枝共用一套浅浮雕明暗。
  const carved={s:ink(3),a:ink(4),b:ink(6),c:ink(8),h:ink(10),i:ink(11),r:'#ba5937',g:gold(4),w:'#fff3bc'};
  stamp(relief,cx,288,[
    '..ahhhhhhhha..',
    '.abcaaihaacba.',
    '..bahhggihhab..',
    '...hgggighgh...',
    '...ahigwgiha...',
    '....bgrgrgb....',
    '....ahhihha....',
    '.....sbhbs.....',
    '......sas......'
  ],carved);
  for(const sign of [-1,1]){
    function leaf(x,y,knots,hi=10,lo=4){
      for(const [u,v] of knots)dot(relief,x+u*sign,y+v+1,ink(lo));
      for(const [u,v] of knots)dot(relief,x+u*sign,y+v,ink(hi));
    }
    leaf(cx,289,[[4,0],[5,0],[6,-1],[7,-2],[8,-2],[9,-1],[9,0],[8,0],[7,0],[10,-1],[11,-1],[12,-2],[13,-2],[14,-2],[15,-1],[16,-1]],10,4);
    const x=cx+sign*91,y=315;
    stamp(relief,x,y,[
      '....h....','...hah...','..hchch..','.hcgagch.','hcahwhach',
      '.sgbabgs.','..shghs..','...sas...','....s....'
    ],carved);
    const scroll=[[4,0],[5,-1],[6,-1],[7,-2],[8,-2],[9,-1],[9,0],[8,0],[10,-1],[11,-1],[12,0]];
    leaf(x,y,scroll,9,4);leaf(x,y,scroll.map(([u,v])=>[-u,v]),9,4);
  }
  // 桥面进深留给远栏。两端踏步沿原曲线收短，最后一级与岸上接石齐平。
  const tread=x=>{
    if(x<433)return deck(415+4*floor((x-415)/4))-2;
    if(x>636)return deck(652-4*floor((652-x)/4))-2;
    return deck(x)-2;
  };
  for(let x=415;x<=652;x++){
    const y=deck(x),step=tread(x),run=x<433||x>636;
    const joint=(x-cx+126)%12===0;
    const shine=.72*cos((x-543)*.034)+.28*sin(x*.29);
    const side=x<cx?1:-1;
    const next=run&&tread(x+side)<step;
    const start=run?step-(x<420||x>649?0:2):y-5;
    for(let q=start;q<=y+3;q++){
      const cut=q-y;
      let k=cut<=-4?6.2:cut===-3?7.6:cut===-2?9.6:cut===-1?8.2:cut===0?10.46:cut===1?8.4:cut===2?5.43:3.2;
      if(run&&q<=step+1)k=q===step?10.24:q<step?7.5:5.17;
      if(next&&q<=step+1)k-=2.1;
      if(joint&&!run&&cut<=1)k-=1.73;
      if((x+5)%12===0&&cut===1)k+=.89;
      dot(road,x,q,ink(k+shine+r.R(-.27,.25)));
    }
  }
  // 两端踏步的水平边，分别止于原接岸的 415 和 652 列。
  for(const side of [-1,1]){
    const runs=side<0?[[415,418,318],[419,422,315],[423,426,313],[427,430,310],[431,433,308]]
                     :[[636,639,302],[640,643,304],[644,647,306],[648,652,309]];
    for(const [l,h,y] of runs){
      for(let x=l;x<=h;x++){
        const inner=side<0?x===h:x===l;
        if(x!==415&&x!==652)dot(road,x,y-1,ink(inner?5:8));
        dot(road,x,y,ink(inner?8:11));
        dot(road,x,y+1,ink(inner?4:6));
        dot(road,x,y+2,ink(inner?3:4));
      }
    }
  }
  // 远栏在同一拱线后退一块板宽。省去正面的金饰，保留格孔透景。
  for(let x=433;x<=649;x++){
    const y=deck(x),h=round(18-1.6*(abs(x-cx)/111)**2);
    const j=(x-433+180)%18;
    rect(rear,x,y-h,1,2,'#773638');
    dot(rear,x,y-h,j===0?'#d19662':'#b5684c');
    dot(rear,x,y-h+1,'#843a38');
    rect(rear,x,y-8,1,5,'#69303b');
    dot(rear,x,y-8,'#a24d37');
    if(j===0||j===1||j===17){
      rect(rear,x,y-h-1,1,h-4,j?'#6c3336':'#af5239');
      dot(rear,x,y-h-1,'#b87642');
      if(!j)dot(rear,x,y-h-2,'#eba567');
    }
  }
  const deep='#512339',shade='#722535',red='#a73332',lacquer='#ce422b',fire='#ed6832';
  // 朱漆栏枋。纹样顺着每段栏杆的斜度走，开口处保留透空。
  for(let x=433;x<=649;x++){
    const y=deck(x),dx=(x-433)%18,j=abs(dx-9),h=round(15-1.07*(abs(x-cx)/110)**2);
    const upper=y-h;
    rect(rail,x,upper,1,4,deep);
    dot(rail,x,upper,gold(dx===6||dx===7?5:4));
    dot(rail,x,upper+1,dx%9===0?fire:lacquer);
    dot(rail,x,upper+2,red);
    rect(rail,x,y-6,1,4,deep);
    dot(rail,x,y-6,gold(3));dot(rail,x,y-5,lacquer);dot(rail,x,y-4,shade);
    const mid=y-9,carved=abs(floor((x-cx)/18)+.5)%2===.5;
    if(j<=5&&carved){
      const h=round(j*.48);
      dot(rail,x,mid-2+h,gold(j<3?4:3));
      dot(rail,x,mid+2-h,j<4?'#d0713c':'#bd472a');
      if(!j){dot(rail,x,mid-1,gold(3));dot(rail,x,mid,gold(5))}
    }else if(!carved){
      if(j===3)rect(rail,x,upper+4,1,y-6-upper-4,red);
      if(j===2)rect(rail,x,upper+4,1,y-6-upper-4,'#de6937');
      if(j<3)dot(rail,x,mid,j<1?gold(5):gold(3));
      if(!j){dot(rail,x,mid-1,gold(4));dot(rail,x,mid+1,gold(3))}
    }
    if(j===5)rect(rail,x,upper+4,1,2,red);
  }
  // 左端比右端多一级坡道，缩短最后一格的栏枋以让出踏步。
  for(let x=421;x<433;x++){
    const y=deck(x),h=14-round((433-x)*.38);
    rect(rail,x,y-h,1,4,shade);
    dot(rail,x,y-h,'#f2ae4a');dot(rail,x,y-h+1,lacquer);
    rect(rail,x,y-5,1,2,red);dot(rail,x,y-5,'#d57936');
    if(x===422||x===427)rect(rail,x,y-h+3,2,h-6,'#8a3032');
  }
  for(const x of [421,422,423]){
    rect(rail,x,304,1,11,x===422?'#d75331':'#7e3235');
    dot(rail,x,304,gold(4));dot(rail,x,313,gold(3));
  }
  dot(rail,422,303,gold(5));rect(rail,420,305,5,1,'#913634');
  const gild={d:deep,b:'#963b2f',s:'#9f592f',o:gold(2),g:gold(4),h:gold(5),i:gold(6),q:'#33424a',l:'#607070',r:lacquer,e:'#f58236',f:'#ffdd75'};
  for(let i=-6;i<=6;i++){
    const x=cx+i*18,y=deck(x);
    for(let j=-2;j<=2;j++){
      const face=i>0?-j:j;
      rect(pier,x+j,y-16,1,14,[deep,shade,red,lacquer,shade][face+2]);
      if(face===1)rect(pier,x+j,y-13,1,6,'#f47e3f');
      if(!face)rect(pier,x,y-9,1,3,'#c73e2e');
    }
    for(const base of [y-16,y-5]){
      rect(pier,x-3,base,7,2,shade);
      rect(pier,x-2,base,5,1,base===y-16?gold(3):gold(4));
      dot(pier,x+(i>0?-2:2),base,gold(6));
    }
    rect(pier,x-2,y-3,5,2,'#994c36');
    rect(pier,x-3,y-2,7,1,'#e5a25e');
    rect(pier,x-2,y-2,3,1,'#ffe49d');
    if(abs(i)!==5){
      stamp(pier,x,y-19,['...h...','..gih..','.oghgo.','soogoos','.sbobs.','bbbbbbb','.ohhgo.'],gild);
    }else{
      // 原灯位上保留两座小宫灯，暗檐与亮窗分色，光晕不越过栏脚。
      const a=y-15;
      stamp(lamp,x,a-7,[
        '......h......','.....ghg.....','.....oso.....','g...lqlql...g',
        '.olqqqlqqqlo.','..qlqqqqqlq..','.qqqqqqqqqqq.','..sogghhgos..',
        '...bghhhgb...','...boghgob...','...befifeb...','...befifeb...',
        '...befifeb...','...bogggob...','..boghhhgos..','..dbbbbbbbd..'
      ],gild);
      pixelGlow(lamp,x,a-4,8,9,'#ffb7404f',5,1.7);
    }
  }
  // 先合成固定的六部分，运行时只投影近侧和后栏。遮水轮廓沿用相同画布。
  bridge.clearRect(0,0,bridge.canvas.width,bridge.canvas.height);
  for(const piece of [parts.body,parts.relief,parts.road,parts.rail,parts.pier,parts.lamp])piece.paint(bridge);
  return parts;
}

// 卷二 · 右岸。按画卷原生像素绘制，台阶、桥板、鹿脚、柳根和水口各有落点。
function paintGardenEast(){
  const shoal=card(),apron=card(),landing=card(),walk=card(),slope=card();
  const warm=['#543e50','#694e5b','#815c60','#976966','#ac7b69','#c28d71','#d7a379','#ebbb86','#f5ce97','#ffe2ad','#fff0bf'];
  const stone=['#4c4051','#625262','#77616b','#906f70','#a88377','#bc9380','#d3ad90','#e6c19a','#f6d49f','#ffe4b3'];
  const leaf=['#23393b','#2e4840','#3c5841','#516843','#6e7945','#91904b','#b9a55d','#dac478'];
  const chalk=(p,k)=>p[clamp(round(k),0,p.length-1)];
  // 低矮的岸坎。每段沿自身的上沿和水线收口，明暗分面，水下只留短反光。
  function bank(c,r,top,base,breaks,light){
    for(let k=1;k<breaks.length;k++){
      const x0=breaks[k-1],x1=breaks[k],v=r.R(-.64,.57);
      const slope=r.I(-2,1);
      for(let x=x0;x<x1;x++){
        const y0=round(curve(top,x)),y1=max(y0+1,round(curve(base,x)));
        const u=(x-x0)/(x1-x0);
        for(let y=y0;y<=y1;y++){
          const t=(y-y0)/(y1-y0),joint=x-x0-round(t*slope);
          let c1=4.67+v+light-3.86*t+r.R(-.33,.31);
          if(t>.68)c1=1.28+v*.61+r.R(-.32,.52);
          if(t<.69-u*.42)c1+=.55;
          if(joint===0)c1-=1.87;
          if(joint===1&&t<.67)c1+=.76;
          if(y===y0)c1=(joint===0?3.4:6.4)+v+light+r.R(-.4,.42);
          if(y===y1)c1=1.74+v*.55+(u<.45?1.23:.32);
          dot(c,x,y,chalk(stone,c1));
        }
        if(x===x0+2||x+3===x1)rect(c,x,y1,2,1,r.pick(['#b68b79','#cb9877','#896b70']));
        if(x===x0+3&&x1-x0>7)rect(c,x-1,y1+1,r.I(2,5),1,'#e8b28498');
      }
    }
  }
  // 结构阴影用成片的像素，不给原有花木描黑边。
  function shade(c,x,y,w,h,shadow,soft){
    c.save();c.globalCompositeOperation='source-atop';
    oval(c,x,y,w,h,soft);oval(c,x,y-1,w*.82,max(1,h-1),shadow);
    c.restore();
  }
  function carpet(c,r,x0,x1,a,b,bias){
    for(let y=a;y<=b;y++){
      const start=round(curve(x0,y)),end=round(curve(x1,y));
      for(let x=start;x<=end;){
        const n=min(end-x+1,r.I(2,6));
        const s=sin(x*.099+y*.16)+.69*cos(y*.38-x*.12)+.42*sin(y*.19+x*.31);
        rect(c,x,y,n,1,chalk(leaf,bias+s*.72+r.R(-.45,.46)));
        if(n>3&&r.rand()<.21)dot(c,x+1,y,chalk(leaf,bias+s+1.6));
        x+=n;
      }
    }
  }
  // 桥下的远岸向榭基回折。顶部起伏藏进桥腹，避免横线截断水面。
  {
    const r=createRng(23941);
    const top=[555,307,563,306,573,307,578,306,584,310,592,311,602,316,613,318,634,321];
    const base=[555,309,563,311,571,311,575,314,584,315,594,319,602,323,613,327,620,327,634,327];
    carpet(shoal,r,[297,605,301,593,303,581,305,567,308,559,314,577,318,596,325,615],[297,883],297,325,1.5);
    bank(shoal,r,top,base,[555,563,571,580,588,600,608,618,634],-.26);
    for(let x=560;x<620;x+=r.I(1,4)){
      const y=round(curve(top,x))-1;
      rect(shoal,x,y-1,r.I(2,5),2,chalk(leaf,r.R(1,3)));
      if(r.rand()<.72)rect(shoal,x,y-1,r.I(1,3),1,chalk(leaf,r.R(3,6)));
    }
    // 低岸的背光坡面和折光，留出桥心下的金色水道。
    path(shoal,[554,308,561,307,566,308,571,308],'#c49777');
    path(shoal,[570,309,574,308,581,308,584,310],'#dfaf7b');
    path(shoal,[576,311,581,311,585,314,592,315],'#806164');
    for(const [x,y,w] of [[564,305,6],[583,307,7],[591,309,5],[600,314,6]]){
      rect(shoal,x-1,y,w,1,'#7a814c');rect(shoal,x,y-1,3,1,'#a09754');
      dot(shoal,x+1,y-1,'#d2b673');rect(shoal,x+3,y+1,3,1,'#3d5040');
    }
    // 榭下矮台基与台阶的投影叠接。亮面压窄，不抢窗上的灯光。
    rect(shoal,619,302,153,11,'#69505b');
    for(let y=303;y<=312;y++){
      for(let x=620;x<774;x++){
        const joint=(x+(y<=306?4:12))%16===0;
        let k=y===306?4.9:y<=305?1.45:y===307?2.3:y===312?1.1:3.4;
        if(joint)k-=1.3;
        dot(shoal,x,y,chalk(stone,k+.37*sin(x*.24)+r.R(-.34,.34)));
      }
    }
    shade(shoal,688,307,63,2,'#6637466e','#793c3e62');
    shade(shoal,613,319,34,5,'#31443890','#45463888');
  }
  // 榭前铺石。一列列石缝向台阶收拢，口沿用折角与双线压边。
  {
    const r=createRng(28747);
    const left=[310,641,314,637,318,636,323,646,324,651],right=[310,749,318,757,324,748];
    for(let y=310;y<=324;y++){
      const row=floor((y-310)/5);
      const scale=.83+(y-310)*.021;
      for(let x=round(curve(left,y));x<=round(curve(right,y));x++){
        const u=(x-692)/scale+(row%2?8:0)+160;
        const unit=floor(u/16),f=u-unit*16;
        const sun=1.06*cos((x-688)*.046)-.41*sin(x*.17+y*.32);
        const cast=y===315&&x>=660&&x<724?2.6:y===316&&x>=662&&x<=724?1.32:0;
        let lit=4.9+sun+.55*sin(unit*14.7+row*5.6)+r.R(-.36,.37)-cast;
        if(y%5===4||f<.92)lit-=1.84;
        else if(y%5===0||f<1.71)lit+=.83;
        if(y===310)lit=2.8;
        dot(apron,x,y,chalk(stone,lit));
      }
    }
    // 细边与卷沿同色，石坪中央嵌三枚浅金菱花。
    for(const y of [316,322])for(let x=657;x<=728;x++)
      dot(apron,x,y,(x%16===3)?'#9b7262':y===316?'#885a53':'#efbb7f');
    for(let x=660;x<=725;x++){
      const d=abs(x-692),edge=d>28;
      dot(apron,x,317,edge?'#b2866c':'#e5b07a');
      dot(apron,x,321,edge?'#9e745e':'#a87559');
    }
    for(const x of [673,692,711]){
      for(let v=-2;v<=2;v++){
        const w=7-abs(v)*3;
        rect(apron,x-w,319+v,w*2+1,1,v<1?'#8e5e4c':'#a27457');
        if(w>=2)rect(apron,x-w+2,319+v,2*w-3,1,v<1?'#ffdf9d':'#f0bc77');
      }
      rect(apron,x-2,319,5,1,'#a26a42');dot(apron,x,319,'#ffe7a6');
      dot(apron,x,318,'#c7844a');dot(apron,x,320,'#ab683d');
    }
    const nosing=[643,320,650,322,660,323,723,323,738,322,750,320];
    const foot=[643,325,653,327,660,328,724,328,737,327,750,324];
    bank(apron,r,nosing,foot,[643,651,661,675,689,705,721,736,750],.48);
    for(let x=644;x<750;x++){
      const y=round(curve(nosing,x));
      const joint=(x+8)%15===0;
      dot(apron,x,y-1,joint?'#a6775e':chalk(warm,6.32+.74*sin(x*.2)));
      dot(apron,x,y,joint?'#b69075':chalk(warm,7.87+.74*cos(x*.18)+r.R(-.46,.38)));
      dot(apron,x,y+1,chalk(stone,(joint?2.5:4.36)+.6*cos(x*.19)));
    }
    // 中部入径的一阶低踏步，比上层稍宽，脚下的阴影止于石板边。
    for(let y=325;y<=329;y++){
      const l=665-(y-325),h=716+(y-325);
      for(let x=l;x<=h;x++){
        const joint=(x+floor((y-325)*.29))%13===0;
        const v=[4.55,5.95,6.77,3.46,2.14][y-325]-(joint?2.12:0);
        dot(apron,x,y,chalk(stone,v+.63*cos(x*.28)+r.R(-.32,.33)));
      }
    }
    // 这一截横向桥接石与桥尾同移，下方石坪向内多铺一段以承接视差。
    for(let y=310;y<320;y++){
      const l=639+(y-310),h=671+round((y-310)*.66);
      for(let x=l;x<=h;x++){
        const seam=(x+floor((y-310)*.5))%10===0;
        let v=[5.9,8.24,7.74,6.93,6.4,4.63,6.95,4.48,3.91,2.63][y-310];
        dot(landing,x,y,chalk(stone,v+.63*sin(x*.35)+r.R(-.37,.23)-(seam?1.46:0)));
      }
    }
  }
  // 鹿经过的这段小径从平台向两边散开，临水一侧削低成几级暖灰石坎。
  {
    const r=createRng(83157);
    const start=[318,607,320,602,322,596,326,590,331,588,337,602,341,628,346,660,351,675];
    const mid=[580,332,624,333,654,332,688,335,720,337,746,334,778,330,795,330,813,333,850,338,890,338];
    const edge=[588,331,600,332,609,333,616,335,633,336,644,336,652,339,665,342,672,341,691,344];
    const water=[588,336,597,338,610,339,615,342,627,343,642,345,648,346,654,348,668,350,691,350];
    // 两侧土色和碎光。中段保持一整块明面，靠水处留出台阶厚度。
    for(let y=318;y<=351;y++){
      for(let x=round(curve(start,y));x<902;x++){
        const axis=curve(mid,x),d=y-axis;
        const border=8.1+1.13*sin(x*.23)+.88*sin(x*.094)+r.R(-1.31,1.12);
        const shade=1.05*cos(x*.135+y*.49)+.63*sin(x*.075-y*.66)+.58*sin(x*.49+y*.38);
        const light=.67*cos((x-690)*.043)+.26*sin(x*.32)+r.R(-.48,.5);
        let p,v;
        if(abs(d)>border+2){
          p=leaf;v=2.15+shade*.58+light;
        }else if(abs(d)>border){
          p=leaf;v=4.06+light+.6*shade;
        }else {
          p=warm;v=4.92+light+.68*shade-.12*abs(d);
          if(x>747||x<654)v-=.42;
          if(y<328&&x>652&&x<740)v-=1.25;
        }
        dot(walk,x,y,chalk(p,v));
      }
    }
    // 石板之间穿插浅土。迎光的左缘断续，背光面沿着地势走。
    function slab(x,y,w,h,tilt,k){
      const L=round(w*.5);
      for(let i=-L;i<=L;i++){
        const dx=i/L,cut=abs(dx)>.83?1:0;
        const ya=round(y+tilt*dx)+cut,yb=ya+h-cut*2;
        for(let j=ya;j<=yb;j++){
          const sh=j===yb?-1.95:j===ya?.95:i===-L?1.22:i===L?-1.56:0;
          const sun=sin(x*.066+i*.11+j*.32)+.6*cos(x*.31+i*.12);
          const shade=(x>738?.41:0)+(x<664?.53:0)+(y>=335?0:.4);
          const lit=k+sh+.62*sun+r.R(-.38,.35)-shade;
          dot(walk,x+i,j,chalk(y>=335&&x<734?warm:stone,lit));
        }
      }
    }
    for(const s of [
      [617,330,14,3,0,4.5],[632,330,12,4,0,5],[646,330,12,4,-.55,5.8],[661,329,14,4,0,5.4],
      [679,331,17,4,0,6.2],[698,331,16,4,.6,6.7],[717,331,16,4,.64,5.8],[735,329,15,4,-1,4.7],
      [640,335,16,3,0,5.4],[658,335,16,4,-.63,6.2],[674,336,13,4,.47,6.6],
      [692,337,18,4,0,6.6],[713,337,17,4,0,6.1],[731,335,14,4,-.84,5.5],
      [748,332,13,4,-.47,4.91],[770,331,14,3,-.7,4.17],[792,330,13,3,0,5.01],[814,332,14,3,1,4.7]
    ])slab(...s);
    bank(walk,r,edge,water,[588,595,608,617,626,639,650,660,676,691],-.08);
    // 贴水的压顶分成不等长的段，石缝里只留苔痕和倒映的亮线。
    for(const [x,y,w] of [[592,333,6],[605,334,6],[617,336,8],[631,337,7],[642,337,7],[652,340,5],[661,342,4]]){
      rect(walk,x,y+1,w,1,'#996f65');
      rect(walk,x+1,y,w,1,'#e2b17a');
      rect(walk,x+2,y,3,1,'#f5d599');
      rect(walk,x-1,y+2,3,1,'#70545c');
      if(x!==631)rect(walk,x-1,y-1,4,1,x%2?'#868145':'#677040');
    }
    for(const [x,y,w] of [[604,337,5],[624,340,6],[638,341,5],[650,345,6],[663,348,4]]){
      rect(walk,x,y,w,1,'#765458');rect(walk,x+2,y+2,w-1,1,'#b38a77');
      dot(walk,x+3,y+2,'#e9b27b');
    }
    for(let i=0;i<136;i++){
      const x=r.I(608,852),y=round(curve(mid,x)+r.R(-6,6));
      if(x<672&&y>=curve(edge,x))continue;
      rect(walk,x,y,r.I(1,3),1,r.pick(['#f8ce8791','#a56d594d','#82555a47','#ffe3a675']));
    }
    shade(walk,623,329,41,6,'#412e3f87','#66454863');
    for(const [x,y,w] of [[647,331,12],[667,333,4],[679,335,6],[723,331,8],[735,336,10],[792,329,7]]){
      rect(walk,x,y,w,1,'#8d59536b');rect(walk,x+1,y+1,round(w*.7),1,'#f4bc7c99');
    }
    shade(walk,750,324,39,5,'#362a3d78','#51283b36');
    // 柳荫碎影只在地面上，不改动树的造型与运动。
    for(let i=0;i<136;i++){
      const x=r.I(737,847),y=r.I(325,340);
      if(sin(x*.26-y*.31)+cos(x*.18+y*.22)<-.22)continue;
      rect(walk,x,y,r.I(2,8),r.I(1,2),r.pick(['#68444f75','#4b465267','#6c49514c']));
    }
  }
  // 柳根到水口的近坡。坡面、沟槽与苔色都画在地形上，前景沿用原有分组。
  {
    const r=createRng(58142);
    const edge=[341,668,348,661,355,657,362,646,367,649,373,663,379,674,390,697,408,727,417,745];
    const crown=[341,665,344,662,350,660,357,651,364,641,370,646,377,660,384,678,395,696,410,714];
    const top=[648,343,675,343,699,345,717,343,736,341,758,339,778,341,798,339,817,340,841,346,894,346];
    for(let y=338;y<=413;y++){
      for(let x=round(curve(crown,y));x<909;x++){
        const k=curve(top,x);
        if(y<k+round(.8*sin(x*.47)+r.R(-.62,.62)))continue;
        const dist=x-curve(edge,y),wet=x-curve(crown,y);
        const s=sin(x*.14+y*.45)+.69*cos((x+2*y)*.14)+.41*cos((x-y)*.7)+r.R(-.57,.58);
        const sun=1.1*cos((x-y)*.074)+.68*cos(x*.19-y*.14);
        let p=leaf,v=2.2+.58*s+.61*sun;
        if(y<k+5)v+=1.77-.27*(y-k);
        if(wet<1.4){p=stone;v=2.04+.87*s}
        else if(dist<3&&y<379){p=stone;v=3+s*.81+.64*sin(y*.5)}
        else if(dist<9)v+=1.19;
        dot(slope,x,y,chalk(p,v));
      }
    }
    // 切开水线前的土坡，露出三道向内收进的岩层，逐级减弱轮廓。
    const seam=(top,bottom,knots,light)=>{
      bank(slope,r,top,bottom,knots,light);
      for(let x=knots[0];x<knots.at(-1);x+=r.I(2,5)){
        const y=round(curve(top,x))-1;
        const k=r.I(1,5);
        rect(slope,x,y,k+1,1,chalk(leaf,r.I(2,4)));
        rect(slope,x+1,y-1,k,1,chalk(leaf,r.I(3,6)));
        if(k>2)dot(slope,x+2,y-2,'#e2c077');
      }
    };
    seam([654,348,661,345,669,345,678,348,683,349],
         [654,350,660,352,672,352,683,353],[654,659,670,677,683],.22);
    seam([645,358,651,355,657,354,665,357,674,354,683,355],
         [645,360,650,361,659,361,665,363,675,361,683,360],[645,652,659,665,675,683],-.11);
    seam([641,365,649,362,653,364,660,365,666,365,674,366],
         [641,367,645,370,655,371,663,372,674,370],[641,647,658,664,674],-.34);
    for(const [x,y,w] of [[656,348,7],[666,350,3],[648,357,4],[654,356,6],[648,366,5],[658,368,4]]){
      rect(slope,x,y,w,1,'#c8916e');rect(slope,x+1,y,2,1,'#efbf83');
      rect(slope,x+2,y+1,w-2,1,'#91675d');
    }
    for(let y=346;y<392;y+=r.I(2,4)){
      const x=round(curve(crown,y));
      rect(slope,x,y,r.I(1,4),1,r.pick(['#cf9777','#bd8977','#8f7274','#d7af85']));
      if(y%2)rect(slope,x-3,y+1,3,1,'#cf976e97');
      rect(slope,round(curve(edge,y))+3,y,r.I(2,4),1,chalk(leaf,r.R(4,6)));
    }
    for(let x=668;x<=855;x+=r.I(2,6)){
      const y=round(curve(top,x))+r.I(0,3);
      rect(slope,x,y,r.I(1,4),1,chalk(leaf,r.R(3.5,6.6)));
    }
    for(let i=0;i<280;i++){
      const x=r.I(664,839),y=r.I(346,388);
      if(x<=curve(edge,y)+7)continue;
      const n=r.I(1,4),k=round(2.5+1.4*sin(.21*x+.24*y)+r.R(-.77,1.06));
      rect(slope,x,y,n,1,chalk(leaf,k));if(k>3)dot(slope,x+1,y-1,chalk(leaf,k+1));
    }
    shade(slope,760,344,23,3,'#47323e78','#412e3c4b');
  }
  return {shoal,apron,landing,walk,slope};
}

// 右岸临水六角亭
function paintGardenPavilion(){
  const x0=596,y0=177,w=190,h=146;
  function tier(name,d,fixed=false){
    // 与踏步和灯笼对齐的正面沿用卷面画幅，维持裁边的采样方式。活动层只留局部画布。
    const left=fixed?0:x0,top=fixed?0:y0;
    const g=fixed?card():sheet(w,h);
    if(!fixed)g.translate(-left,-top);
    return {name,d,g,paint:(target,x=0,y=0)=>target.drawImage(g.canvas,left+x,top+y)};
  }
  const rear=tier('内梁、后柱与远栏',-.54);
  const middle=tier('攒尖顶、侧柱与纵深地板',-.39);
  const front=tier('前檐、明柱、宫灯与台阶',-.24,true);
  const cap=sheet(w,h);cap.translate(-x0,-y0);
  let c=cap;
  const r=createRng(672214),cx=691;
  const plum='#391e2e',deep='#4a2530',ox='#772e31',red='#ad4130',tangerine='#d76b38';
  const gold='#e5984f',ivory='#ffcd7a',luster='#ffdb91',brass='#b77142',jade='#24505a';
  const box=(x,y,w,h,k)=>rect(c,x,y,w,h,k),pix=(x,y,k)=>dot(c,x,y,k);
  const bar=(x,y,X,Y,k)=>line(c,x,y,X,Y,k);
  const stroke=(k,...a)=>path(c,a,k);
  const span=(x,X,y,k)=>box(min(x,X),y,abs(X-x)+1,1,k);
  const sides=[-1,1];
  const fade=(n,arr)=>arr[clamp(round(n),0,arr.length-1)];
  function canopy(){
    // 肩部从顶端滑入凹弧，瓦垄随屋面向两端渐开，滴水落在檐口。
    const slate=['#1f2437','#242f40','#273b4b','#314959','#455e68','#5a7880','#80928a','#aeab86'];
    const top=u=>195+30*(1-(1-u)**3)-10*u**6;
    const eave=u=>233-3*u*u-4*u**4-8*u**9;
    const turn=x=>eave(abs(x)/76);
    const center=40;
    for(let i=-76;i<=76;i++){
      const u=abs(i)/76,x=cx+i,a=round(eave(u)),b=round(top(u));
      const hip=195+(turn(center)-195)*(1-(1-min(1,abs(i)/center))**1.65);
      const variation=sin(i*.4)*.22+r.R(-.26,.26);
      for(let y=b;y<=a;y++){
        const f=(y-195)/38,front=y>=hip&&abs(i)<=center;
        const lit=front?2.1+.7*(i/center<-.32?1:.2):i<0?3.15:1.45;
        const stripe=sin(i*.74+f*1.72)*.24;
        const tile=lit+.46*cos(f*8)-.48*f+variation+stripe+(y%4===0?-.42:.16);
        pix(x,y,fade(tile,slate));
      }
      box(x,a,1,6,plum);
      pix(x,a,i%3===0?'#da9053':'#824539');
      pix(x,a+1,i%3===0?'#8e5335':'#4d2933');
      pix(x,a+3,i%3!==0?'#923931':'#5b272f');
      pix(x,a+4,i%3===0?gold:'#682332');
    }
    function seam(end,s){
      const begin=cx,endY=round(turn(end))-1;
      let ax=begin,ay=195;
      for(let j=1;j<=end;j++){
        const d=j/end,x=begin+s*j,y=round(195+(endY-195)*(1-(1-d)**1.65));
        bar(ax,ay+1,x,y+1,plum);
        bar(ax,ay,x,y,s<0?'#cc7d47':'#985638');
        bar(ax,ay-1,x,y-1,s<0?ivory:'#dc9a57');
        if(j%6===1)pix(x,y,s<0?'#fff0a9':'#edb867');
        ax=x;ay=y;
      }
    }
    for(const s of sides){
      // 斜面和正面各自排瓦。
      for(let i=4;i<76;i+=4){
        const side=i>center;
        const n=i/76;
        const y2=round(eave(n))-1,yy=195;
        let ax=cx,ay=yy;
        const start=side?200:197+round(i*.11);
        const tone0=side?(s<0?5:3.3):4.6;
        for(let y=196;y<=y2;y++){
          const t=(y-yy)/(y2-yy),a=side?1.94:1.39+.15*i/center;
          const offset=i*(1-(1-t)**(1/a));
          const x=cx+round(offset)*s;
          if(y>=start&&y>=top(offset/76)){
            const tone=tone0-.72*t+.48*sin(10*t+i*.27)+r.R(-.29,.29)+((y+round(i*.09))%6===1?.88:0);
            if((y+round(i*.09))%6===1&&y>=start+2){
              pix(x-s,y,fade(tone-1.8,slate));
              pix(x-2*s,y,fade(tone-2.2,slate));
            }
            if(y>start)bar(ax+s,ay,x+s,y,slate[1]);
            if(y>start)bar(ax,ay,x,y,fade(tone,slate));
          }
          ax=x;ay=y;
        }
      }
      for(let i=0;i<=76;i++){
        const x=cx+s*i,y=round(top(i/76));
        pix(x,y,s<0?gold:'#624143');
        pix(x,y-1,s<0?ivory:'#a66542');
        if(i%5===0)pix(x,y,s<0?'#ffe9a4':'#d68e51');
      }
      seam(40,s);
      for(const i of [40,76]){
        const x=cx+s*i,y=round(turn(i)),h=i>40?9:6;
        const outline=[x-s*10,y-1,x-s*5,y-2,x,y-4,x+s*3,y-h,x+s*3,y-h+4,x-s*1,y+1,x-s*7,y+3];
        poly(c,outline,'#302134');
        stroke('#713635',x-s*8,y,x-s*3,y-1,x+s*2,y-5);
        stroke(s<0?luster:gold,x-s*9,y-1,x-s*4,y-2,x+s,y-5,x+s*3,y-h);
        pix(x+s*3,y-h-1,ivory);
        pix(x,y-1,brass);
        if(i===76){
          const b=x-s*4;
          box(b,y+4,1,6,deep);
          diamond(c,b,y+10,2,ox);pix(b,y+10,ivory);pix(b-1,y+11,gold);pix(b,y+13,tangerine);
        }
      }
    }
    box(cx,197,1,35,'#455d6b');
    for(let j=202;j<231;j+=6)pix(cx,j,'#748281');
    box(cx-5,194,11,3,plum);
    box(cx-5,194,11,1,gold);pix(cx-4,194,ivory);
    box(cx-3,192,7,2,'#734233');box(cx-2,192,4,1,ivory);
    diamond(c,cx,190,3,'#773832');diamond(c,cx,189,2,gold);
    pix(cx-1,189,luster);box(cx,185,1,3,'#e89956');pix(cx,185,luster);
    box(cx-3,195,7,1,'#bb703e');
  }
  // 主脊、翼角随中间一对柱子移动。立面下另有向里收窄的梁架。
  canopy();
  function band(x,X,y,Y,k,n=1){
    if(x>X){[x,X]=[X,x];[y,Y]=[Y,y]}
    for(let i=x;i<=X;i++)box(i,round(y+(Y-y)*(i-x)/max(1,X-x)),1,n,k);
  }
  function foot(x,y,w,bright){
    const colors=bright?['#872e2a','#f3a053','#8c4a3d','#e4a96b','#854942','#452937']:
      ['#572734','#b35a39','#633239','#ad6d53','#60373d','#362236'];
    for(let i=0;i<6;i++){
      const a=w+[0,1,1,2,2,2][i];
      span(x-a,x+a,y-5+i,colors[i]);
      pix(x-a+1,y-5+i,i%2===0?'#8d4c3d':bright?ivory:'#d2935d');
    }
  }
  function innerPost(x,top,y,s){
    box(x-3,top,7,y-top,plum);box(x-2,top,5,y-top-3,'#652935');
    box(x-2*s,top+2,1,y-top-4,'#9f4938');
    box(x+s,top,2,y-top-4,'#452335');
    box(x-s,top+8,1,y-top-14,'#85332f');
    span(x-3,x+3,top+6,'#b76841');
    for(let j=0;j<=4;j++)span(x-7+j,x+7-j,top+j,['#421f2b','#915133','#592435','#ae653e','#582634'][j]);
    for(const d of sides){
      band(x+d*2,x+d*9,top+10,top+3,'#3c2631',2);
      band(x+d*2,x+d*8,top+9,top+3,'#8e4936');
    }
    foot(x,y,2,false);
  }
  function fret(x,X,y,Y,lit){
    const at=k=>round(y+(Y-y)*(k-x)/(X-x));
    const size=X-x,q=round(size/(lit?8:7));
    const fill=lit?'#8f382b':'#4f2633',edge=lit?'#ef9252':'#9e523c';
    for(let j=0;j<=q;j++){
      const i=x+round(j*size/q),v=at(i);
      box(i-1,v+1,lit?3:2,8,fill);
      box(i-1,v+3,1,5,lit?'#b74a30':'#733336');
      if(lit){pix(i-1,v+4,edge);pix(i,v+4,brass)}
      if(j===0||j===q){
        box(i-1,v-2,3,12,deep);box(i-1,v-1,1,10,lit?tangerine:'#9e5037');
        span(i-2,i+2,v-2,lit?red:'#693233');span(i-1,i+1,v-3,lit?ivory:'#c18850');
      }
    }
    for(const [k,col]of [[9,plum],[8,fill],[7,lit?'#de7340':'#8e4736'],[3,plum],[2,fill],[1,edge],[0,lit?'#ffd588':'#bc7850']])band(x,X,y+k,Y+k,col);
  }
  const backX=21,sideX=54,nearX=32;
  function inside(){
    c=rear.g;
    // 六角亭最里面的横梁比临阶一侧低，留出一圈背光的枋与雀替。
    box(660,233,63,13,'#302132');box(664,242,55,3,'#58303a');
    box(664,245,55,2,'#8d4837');span(670,712,247,'#432734');
    box(674,243,35,2,'#253b40');span(676,706,244,'#355252');
    for(let j=-2;j<=2;j++)pix(cx+j*6,245,'#ae7552');
    for(const s of sides){
      const x=cx+s*backX;
      band(x-9*s,x-2*s,247,254,'#362337',2);
      band(x-8*s,x-2*s,247,251,'#864733');
      innerPost(x,243,277,s);
    }
    // 后栏下的收口被地坪盖住，两侧接斜栏。
    box(667,275,49,5,'#3f2735');
    fret(671,711,266,266,false);
  }
  inside();
  function stage(bx,by,fx,fy){
    // 每行从远柱脚经过侧柱脚接到近柱脚。板缝向亭内汇聚，边缘逐行跨到另一层。
    const farY=275+by,midY=285,endY=294+fy,tail=cx+bx,nose=cx+fx;
    for(let y=farY;y<=endY;y++){
      const t=(y-farY)/(endY-farY),ramp=t*t*.44+t*.56;
      const u=y<midY?(y-farY)/(midY-farY):(y-midY)/(endY-midY);
      const center=round(y<midY?tail-bx*u:cx+fx*u);
      const half=round(y<midY?27+32*u:59+2*u);
      const tone=y<farY+2?'#492633':y<farY+5?'#703137':y<midY?'#904038':y<endY-4?'#ae553c':'#ca7147';
      span(center-half,center+half,y,tone);
      const axis=tail+(nose-tail)*t;
      for(let k=-5;k<=5;k++){
        const x=round(axis+(k+.5)*(7+7*ramp));
        if(abs(x-center)>half-2)continue;
        pix(x,y,t<.56?'#602d34':'#823936');
        if((k+y)%3!==0)pix(x+1,y,t<.54?'#ab5741':'#e88a51');
      }
      for(let z=0;z<5;z++){
        const x=round(axis+(z-2)*(11+t*8)+5*sin(y*1.82+z*12));
        if(abs(x-center)+7<half)box(x,y,2+(z+y)%5,1,t<.6?'#f7955b33':'#ffc16869');
      }
      if(y===farY+3||y===midY-3||y===midY+2||y===endY-1){
        span(center-half,center+half,y,y===endY-1?'#7e3634':'#512732');
      }
      // 晨光从左侧栏间落在地面，不与灯的开关联动。
      if(t>.32&&t<.98){
        const l=round(axis-29+t*24),f=round(4+14*t);
        box(l,y,f,1,t<.55?'#ff9a512b':'#ffd87853');
        box(l+f+3,y,round(f*.55),1,'#ffcc6b30');
      }
      if(y===midY+3||y===midY-2)span(center-20,center+18,y,'#ed965049');
    }
    for(const s of sides){
      const x=tail+s*backX,m=cx+s*sideX,f=nose+s*nearX;
      // 远柱投下的影子与近柱的深边，沿两侧向内收。
      band(x,m,276+by,285,'#4c2636',2);
      band(x,m,278+by,286,'#79323a');
      band(m,f,285,294+fy,'#632c36',2);
      band(m,f,284,293+fy,'#e18347');
      band(x-s*4,x+s*6,278+by,279+by,'#492538',2);
      for(let k=0;k<=3;k++){
        const xx=round((x+m)*.5)+s*k;
        band(xx-4,xx+3,283,284,'#bd67484d');
      }
      if(s<0)fret(m,x,275,266+by,false);
      else fret(x,m,266+by,275,false);
    }
  }
  // 屋顶有三块可见的瓦面。宝顶对准入口，两翼随侧柱转动，两道垂脊之间是迎面的瓦。
  // 相同位移的相邻几行合绘，边坡多出的宽度由边瓦分摊。
  function drawRoof(fx,fy){
    if(!fx){c.drawImage(cap.canvas,x0,y0+fy);return}
    c.imageSmoothingEnabled=false;
    const piece=(a,b,y,n,dx,dw)=>c.drawImage(cap.canvas,a-x0,y-y0,b-a,n,a+dx,y+fy,b-a+dw,n);
    let start=y0,dx=fx;
    for(let row=196;row<=240;row++){
      const next=fx-round(fx*.38*clamp((row-197)/34));
      if(row<240&&next===dx)continue;
      const n=row-start;
      piece(cx-81,cx-44,start,n,0,dx);
      piece(cx-44,cx+45,start,n,dx,0);
      piece(cx+45,cx+82,start,n,dx,-dx);
      start=row;dx=next;
    }
  }
  function sideWall(bx,by,fx,fy){
    c=middle.g;c.clearRect(x0,y0,w,h);
    stage(bx,by,fx,fy);
    for(const s of sides){
      const m=cx+s*sideX,b=cx+bx+s*backX;
      // 从后枋接入侧檐。三道略错开的梁显出仰视时的檐底。
      band(m,b,228,235+by,'#321f32',11);
      band(m,b,238,246+by,'#512938',3);
      band(m,b,240,247+by,'#8f4936');
      band(m,b,236,244+by,'#965038');
      band(m,b,233,242+by,'#51293b');
      for(let i=1;i<6;i++){
        const x=round(m+(b-m)*i/6),y=round(234+(8+by)*i/6);
        band(x,x-3*s,y-4,y+3,'#71343a',2);
        pix(x,y+3,'#b96543');
      }
      const y=235;
      box(m-4,y,9,50,plum);box(m-3,y+1,7,47,'#78302e');
      box(m-2*s,y+5,2,41,'#a4432f');box(m+2*s,y+3,2,42,'#532439');
      box(m-3*s,y+10,1,27,'#ed8544');span(m-3,m+3,246,'#6b2a30');
      box(m-3,y+7,7,1,brass);box(m-3,y+11,7,1,'#4c222f');
      for(let i=0;i<5;i++)span(m-10+i,m+10-i,235+i,['#582631','#ac4730','#eb8b49','#8c3932','#3d2031'][i]);
      for(const k of [1,3,6])span(m-6,m+6,239+k,k===3?brass:deep);
      foot(m,286,3,false);
      band(m-s*11,m-s*3,240,249,'#4d2534',2);
      band(m-s*10,m-s*3,240,247,'#c46234');
      // 飞檐下面的椽端，始终盖住侧柱的榫头。
      for(let k=35;k<=73;k++){
        const edge=round(233-3*(k/76)**2-4*(k/76)**4-8*(k/76)**9);
        const lo=round(243-(k-35)*.28-max(0,k-64)*.58);
        const x=cx+s*k;
        if(lo<edge+1)continue;
        box(x,edge,1,lo-edge+1,'#421f2f');
        if(k%4<2)band(x,x-3*s,edge+1,lo,'#803130');
        if(k%4===0)pix(x,lo-1,brass);
        pix(x,lo,k%5===0?'#b45637':'#5a2b30');
      }
    }
    drawRoof(fx,fy);
  }
  function facade(mx,my){
    c=front.g;c.clearRect(x0,y0,w,h);
    const r=createRng(80234);
    // 面向湖面的挑檐与两侧檐角相扣。近柱朝灯的一边偏暖，内侧是阴影。
    for(const s of sides){
      const f=cx+s*nearX,m=cx+mx+s*sideX;
      band(f,m,231,228+my,'#492332',10);
      band(f,m,236,233+my,'#a7462f',2);
      band(f,m,238,235+my,'#d58c45',1);
      band(f,m,239,236+my,'#532332',2);
      band(f,m,242,238+my,'#f09946',1);
      // 顺着檐下的斜梁铺一列向内收的斗拱。
      for(let j=1;j<=3;j++){
        const x=round(f+(m-f)*j/4),y=round(237+(my-3)*j/4);
        box(x-2,y-1,5,2,'#762a30');span(x-2,x+2,y-1,tangerine);
        span(x-1,x+1,y+1,'#5f2130');pix(x,y,brass);
      }
      box(f-5,241,11,53,'#3e1e2e');
      for(let k=-4;k<=4;k++){
        const col=['#512337','#642333','#822731','#a3332c','#b7412b','#bf4a2d','#a63a27','#e06531','#ed8641'][k+4];
        box(f+k*s,243,1,47,col);
        if(k>=2)box(f+k*s,249,1,4,k>2?'#bd542d':'#a2352c');
      }
      for(let y=244;y<286;y++){
        const d=abs(y-261);
        if(d<13)pix(f+4*s,y,d<7?'#ffca65':'#ff9546');
        if(y%5===0)pix(f,y,'#9d3128');
        if((y+2)%7===0)pix(f+2*s,y,'#cb512c');
      }
      for(const y of [248,286]){
        box(f-5,y,11,3,'#5b2230');span(f-4,f+4,y,brass);span(f-3,f+2,y+1,'#9b4030');
        pix(f+4*s,y,ivory);pix(f+3*s,y+1,gold);
      }
      foot(f,294,4,true);
      for(const v of sides){
        const x=f+v*4;
        band(x,f+v*14,255,243,'#391d2c',2);band(x,f+v*13,254,243,'#a23c2b');band(x,f+v*11,253,244,'#ec964b');
        box(f+v*8-1,245,3,2,'#773030');pix(f+v*8,246,'#ffc376');
      }
      for(const [u,w,k] of [[0,11,red],[2,9,'#cd5632'],[4,7,'#ac412e'],[6,5,'#883028']]){
        const y=240+u;
        box(f-w,y,w*2+1,3,'#5c2130');span(f-w,f+w,y,k);span(f-w+1,f+w-1,y+1,'#a3442c');
        span(f-w+1,f-w+3,y,gold);span(f+w-3,f+w-1,y,gold);
        pix(f,y,ivory);
      }
      // 半高坐栏在侧柱处折向桥面，入口敞开。
      if(s<0){fret(m,f-2,275+my,284,true);fret(f+2,673,284,284,true)}
      else{fret(f+2,m,284,275+my,true);fret(709,f-2,284,284,true)}
    }
    // 中央檐口在最前面，檐下用窄金边与青绿彩枋衬出后梁。
    for(let i=-40;i<=40;i++){
      const x=cx+i,v=abs(i)/40,y=232-round(2*v*v);
      box(x,y,1,241-y,'#4a1e2d');
      pix(x,y,i%3===0?'#f0a354':'#8c4832');pix(x,y+1,i%3===0?'#9f5637':'#421d31');
      pix(x,y+2,i%3===0?'#e9964c':'#95312b');
      pix(x,y+3,'#6b2428');pix(x,238,'#c05430');pix(x,239,'#e99e52');
      if(i%6===0)pix(x,237,'#ffb75c');
    }
    box(cx-23,238,47,6,plum);box(cx-22,238,45,5,'#183941');
    span(cx-20,cx+20,238,'#357371');span(cx-21,cx+21,242,'#96513b');
    for(const s of sides){
      box(cx+s*14-5,239,11,2,'#235754');
      span(cx+s*12-2,cx+s*12+2,240,'#55907b');
      for(const j of [6,17])diamond(c,cx+j*s,240,1,j===17?brass:'#bc834c');
      pix(cx+s*18,239,gold);
    }
    diamond(c,cx,240,2,gold);pix(cx,239,luster);
    // 台基接原榭前砖地，中央七级踏步沿用原落点。
    box(626,293,130,4,brass);box(621,297,141,7,deep);
    for(const [y,k] of [[293,ivory],[294,'#c76940'],[295,'#8e463b'],[296,plum],[297,'#ab7152'],[298,'#69313a'],[302,'#582d37'],[303,'#bd7d56']])span(625,756,y,k);
    for(let k=0;k<35;k++){
      const x=r.I(626,754),y=r.I(298,302);
      box(x,y,r.I(1,3),1,r.pick(['#7a3f3f','#834744','#63323b']));
    }
    for(let i=0;i<7;i++){
      const x=675-i*2,y=294+i*3,w=35+4*i;
      box(x,y,w,3,'#613d47');box(x,y,w,1,'#ecac6e');box(x+1,y+1,w-2,1,'#976056');
      box(x,y,3,1,'#bd7651');box(x+w-4,y,3,1,'#ffcc83');
      pix(680+i%3*8,y,'#bd7754');
    }
    // 灯绳、骨架和流苏保持在固定投影上，纸罩由互动层点亮。
    for(const x of [647,733]){
      box(x,238,1,39,ox);box(x-1,243,3,2,brass);pix(x,245,ivory);
      box(x-1,271,3,6,'#b83c30');box(x-1,274,3,1,gold);pix(x-1,277,'#9e2c2c');
      for(const y of [251,269]){
        box(x-3,y,7,2,plum);box(x-3,y,6,1,tangerine);box(x-1,y-1,3,1,brass);pix(x-2,y,ivory);
      }
    }
  }
  // 只在两排柱子的相对位置跨过像素边界时重算接缝，平时直接重用三层像素图。
  let lastX,lastY,lastU,lastV;
  function fit(bx,by,mx,my){
    if(bx===lastX&&by===lastY&&mx===lastU&&my===lastV)return;
    sideWall(bx-mx,by-my,-mx,-my);
    if(mx!==lastU||my!==lastV)facade(mx,my);
    lastX=bx;lastY=by;lastU=mx;lastV=my;
  }
  fit(0,0,0,0);
  return {rear,middle,front,fit};
}

// 卷二水岸。倒影底图取样完成后再添湿石，切勿把新岸线烘进原湖面。
// 实体跟随所在坡面，也参与遮水。碎倒影只画在湖上，仍可点水和折射。
function paintGardenWaterline(west,westFoot,east,lake){
  const r=createRng(586032),glints=[],inlets=[],rims=[];
  const rock=['#42384a','#514354','#635160','#79606a','#906f6e','#ac8373','#c89a7c','#deb384','#f2cc94','#ffe5b3'];
  const damp=['#2c3543','#3b3f50','#4e4c5a','#695d67','#846d70','#a68779','#bf9a81','#deba90','#efcf9e'];
  const green=['#213741','#284338','#3d5741','#596c45','#798144','#9b954a','#c2ac65','#dcc47a'];
  const tint=(p,v)=>p[clamp(round(v),0,p.length-1)];
  const bar=(g,x,y,n,k)=>rect(g,x,y,n,1,k);
  function patch(list,x,y,w,h,d,foot,span){
    const g=sheet(w,h);g.translate(-x,-y);
    list.push({d,foot,span,paint:c=>c.drawImage(g.canvas,x,y)});
    return g;
  }
  // 石头的明面朝向湖心。削平入水一侧，每块有单独的折角、底面与水痕。
  function pebble(c,x,y,w,h,light=0,p=rock){
    const side=x<530?1:-1,k=r.R(-.28,.28),cap=r.R(.26,.48);
    for(let i=0;i<w;i++){
      const u=side*((i+.5)*2/w-1),s=abs(u);
      const bevel=max(0,(s-.58)*1.63);
      const top=y-h+1+round(h*(bevel*.87+u*k*.4));
      const foot=y-(s>.8&&h>=4?1:0);
      const fold=y-h+round(h*(cap+.31*bevel+.13*u));
      for(let b=top;b<=foot;b++){
        const t=(b-top)/max(1,foot-top);
        let v=b<=fold?4.78+.38*u:2.87-1.6*t;
        if(u>.43-.24*t)v+=1.31;
        if(u<-.46+.18*t)v-=.98;
        if(b===top&&b!==foot)v+=.84;
        if(b===foot)v=1.24+.42*u;
        dot(c,x+i,b,tint(p,v+light+k+r.R(-.35,.31)));
      }
    }
    if(w>=6){
      const b=x+(side>0?round(w*.53):1);
      bar(c,b,y-h+1,max(1,round(.28*w)),tint(p,7+light));
      bar(c,x+round(.28*w),y,max(1,round(.37*w)),tint(p,2.2+light));
    }
  }
  function moss(c,x,y,w,lit=0){
    for(let u=0;u<w;){
      const n=min(w-u,r.I(2,4)),h=r.I(0,2),v=r.R(2.1,3.9)+lit;
      rect(c,x+u,y-h,n,h+1,tint(green,v-1.35));
      bar(c,x+u,y-h,n,tint(green,v));
      if(h)bar(c,x+u,y-h-1,n-1,tint(green,v+1.52));
      if(h===2&&v>=3)dot(c,x+u,y-h-1,tint(green,v+2.4));
      u+=n;
    }
  }
  function grass(c,x,y,h){
    const s=x<530?1:-1;
    for(const [d,t,b] of [[-6,.55,2],[-3,.83,3],[1,1,4],[6,.63,4],[3,.33,5]]){
      const X=x+round(d*h*.12),Y=y-round(t*h),u=x+round(d*h*.05);
      path(c,[x,y,u,Y+2,X,Y],tint(green,b-1));
      line(c,u+s,Y+2,X+s,Y,tint(green,b+1.1));
    }
    moss(c,x-3,y,7);
  }
  // 水线有断有续。窄的暖色反光与偏冷的投影错开一两行，不沿整岸描边。
  function shimmer(c,x,y,w,shade=0){
    const n=max(2,round(w*.65)),face=x<530?1:-1;
    bar(c,x-1,y,w+2,shade?'#26334f62':'#512e464e');
    bar(c,x+r.I(-2,2),y+1,n,shade?'#23354962':'#53394d60');
    if(w>5)bar(c,x+w-n+face*2,y+3,n,shade?'#3740574b':'#6a435557');
    bar(c,x+(face>0?w-n:0)+r.I(-1,2),y,r.I(2,n),shade?'#9c898374':'#bd84716e');
    if(w>4)bar(c,x+(face>0?w-3:0)+r.I(-1,1),y+r.I(1,2),r.I(2,4),shade?'#ebc8a167':'#ffc48990');
    if(w>7)bar(c,x+r.I(-4,5),y+r.I(4,6),r.I(3,6),shade?'#958a8959':'#ffb6744f');
  }
  function stones(c,t,items,cool=false){
    for(const [x,y,w,h,v=0] of items){
      pebble(c,x,y,w,h,v,cool?damp:rock);
      shimmer(t,x,y+1,w,cool);
    }
  }
  // 先铺紧贴坡脚的土色，留着原稿表面的花叶。以水平方向的断笔处理小块石的明暗。
  const soil=createRng(81204);
  function ground(c,X,Y,edge,p,lit){
    for(let y=Y;y<=edge[edge.length-2];y++){
      const end=round(curve(edge,y));
      for(let x=min(X,end);x<max(X,end);){
        const n=min(max(X,end)-x,soil.I(2,5)),h=abs(end-x);
        const v=.78*sin(.24*x+.8*y)+.5*cos(.56*x-.35*y)+.89*sin(.27*y-.42*x);
        const k=lit+v*.73+soil.R(-.45,.45)-(h<3?.86:0);
        bar(c,x,y,n,tint(p,k));
        x+=n;
      }
    }
  }
  function shelf(c,t,x,y,w,h,shade=0){
    // 扁平的板岩露出左、右不同的断面，靠水的下缘略向内收。
    const dir=x<525?1:-1;
    for(let dx=0;dx<w;dx++){
      const u=dx/(w-1),v=dir===1?u:1-u;
      const top=y-h+round(max(0,.19-v,v-.67)*h*1.5+.22*v);
      const f=y-round(max(0,.23-v,v-.83)*h);
      for(let j=top;j<=f;j++){
        const a=j-top,b=y-j;
        let k=a===0?5.1:a<=h*.26?4.15:b<1?1.25:2.3;
        if(v>.78-.16*a/h)k+=b>1?1.1:.17;
        if(v<.28-.13*a/h)k-=.89;
        if(b===1&&v<.66)k-=.74;
        dot(c,x+dx,j,tint(damp,k+shade+soil.R(-.52,.45)));
      }
    }
    bar(c,x+round(w*.32),y-h,round(w*.38),tint(rock,6.6+shade));
    bar(c,x+round(w*(dir>0?.63:.15)),y-h+1,round(w*.2),tint(rock,7.17+shade));
    bar(c,x+round(w*.28),y-h+2,round(.27*w),tint(damp,3.32+shade));
    bar(c,x+round(w*.41),y,round(w*.53),tint(damp,2.1+shade));
    bar(t,x+1,y+1,w,'#29344a84');
    bar(t,x+round(w*(dir>0?.66:.03)),y+1,round(w*.4),'#edb78ba4');
    bar(t,x+2,y+3,round(.66*w),'#483d526e');
  }
  function underneath(c,fn){
    c.save();c.globalCompositeOperation='destination-over';fn();c.restore();
  }
  // 桥台的入水脚。与桥共用投影；另留两道入水的暗纹给桥洞。
  const pier=patch(glints,406,325,91,26,.025,330);
  for(const [x,w]of [[418,12],[430,11],[441,15],[456,10]]){
    const c=westFoot;
    rect(c,x,331,w,2,'#5c4655');
    bar(c,x+1,331,w-1,'#81606a');bar(c,x+2,331,r.I(2,6),'#9e7872');
    bar(c,x+1,332,w-2,'#664f5b');bar(c,x+w-3,332,3,'#a37a70');
    shimmer(pier,x,333,w);
  }
  bar(westFoot,465,330,2,'#b9866f');bar(westFoot,466,331,1,'#e3ad7e');
  for(const [x,y,n]of [[439,334,19],[457,334,9],[452,336,16],[447,338,11],[462,339,9]]){
    bar(pier,x,y,n,'#46314486');
  }
  stones(westFoot,pier,[[420,335,10,4,-.6],[427,335,7,3,-.65],[433,334,4,2,-.2]]);
  moss(westFoot,419,331,9,-.6);
  for(const [x,y,w,k] of [[433,330,11,4],[436,331,4,6],[456,330,5,5],[460,331,5,6],[440,332,8,2],[449,332,10,1],[461,332,6,2]])bar(westFoot,x,y,w,tint(rock,k));
  for(const [x,y,w,k] of [[427,333,23,'#46283c97'],[454,333,12,'#502d4198'],[449,334,8,'#ebae838c'],[461,334,6,'#e4916099'],[437,334,6,'#d69a776c'],[442,336,12,'#a976627f'],[463,336,9,'#d6a57b7f'],[447,339,8,'#d3a68177']])bar(pier,x,y,w,k);
  // 桥前的小湾。草根和坡面同移，水边从上到下逐渐转为青灰。
  const cove=patch(glints,372,335,86,42,.025,374,[330,369,.49]);
  underneath(west,()=>{
    ground(west,372,329,[329,426,335,434,338,435,340,436,345,438,349,428,353,412,357,396,360,396,362,413,367,438,372,449],green,2.4);
  });
  stones(west,cove,[[433,348,7,4,-.12],[414,352,8,4,-.4],[407,354,6,3,-.25],[395,358,12,6,-.45],[415,354,4,2,.2]],true);
  shelf(west,cove,420,351,16,5,-.1);
  shelf(west,cove,435,349,8,2,.36);
  moss(west,412,350,12,-.25);moss(west,393,355,9,-.25);grass(west,405,355,7);
  moss(west,424,347,6);grass(west,416,338,5);
  bar(cove,409,356,9,'#f8c99469');bar(cove,424,354,6,'#eab08170');
  bar(cove,436,351,7,'#fbd2a584');
  // 近侧小径保留通行宽度。向下折出草唇、湿土和半浸的小块石。
  const pathLight=patch(glints,375,351,143,64,.49,374,[376,407,.895]);
  const edge=[384,357,395,358,410,360,418,361,432,363,441,366,449,367,456,370];
  const toe=[384,362,400,363,412,364,424,365,435,368,446,370,454,373,456,375];
  for(let x=384;x<=456;x++){
    const t=round(curve(edge,x)),b=round(curve(toe,x));
    for(let y=t;y<=b;y++){
      const v=(y-t)/max(1,b-t),k=sin(x*.47+y*.36)+soil.R(-.47,.45);
      const col=x>=424&&v>.38?tint(rock,3.9+k*.7):tint(green,2.4+v+k);
      dot(west,x,y,col);
    }
  }
  // 小径转入草坡，保留顺着地势走的暖光和细碎苔色，俯看时石脚后仍有土。
  ground(west,433,367,[367,442,371,457,375,460,381,451,385,463,390,471,395,482,400,487,406,490],green,2.89);
  ground(west,427,367,[367,432,371,451,374,454,377,443,381,434],rock,4.53);
  for(let j=368;j<=380;j++){
    const end=round(curve([368,430,371,448,374,449,377,441,380,430],j));
    for(let x=415;x<=end;){
      const w=min(end-x+1,soil.I(2,8));
      bar(west,x,j,w,soil.pick(['#ae6e537d','#d79464c1','#efbf83bb','#e7ac6f88','#feb872a1']));
      x+=w;
    }
  }
  stones(west,pathLight,[[423,365,6,3,-.17],[442,369,7,3,-.15],[454,373,6,4,-.17],[456,375,8,3,.1],[448,381,11,6,-.25],[452,383,6,3,.14],[469,391,8,5,-.27],[480,400,9,4,-.2]],true);
  shelf(west,pathLight,446,373,13,4,.03);
  shelf(west,pathLight,453,380,9,4,-.37);
  shelf(west,pathLight,458,388,14,5,-.05);
  shelf(west,pathLight,472,397,13,6,-.12);
  for(const m of [[388,360,12],[408,362,9],[424,364,9],[436,366,5],[445,370,7],[443,381,7],[451,384,9],[470,392,8],[463,391,6],[477,399,10]])moss(west,...m);
  grass(west,415,362,5);grass(west,445,369,5);grass(west,454,386,8);
  grass(west,466,393,7);grass(west,475,400,9);
  grass(west,480,404,5);
  for(const [x,y,n]of [[403,366,6],[422,369,9],[434,370,8],[418,375,8],[428,373,6],[440,374,5],[430,377,10]]){
    bar(west,x,y,n,soil.pick(['#b77759','#f4c17e','#ad725c','#e3a874']));
  }
  for(const [x,y,n]of [[403,367,4],[427,371,3],[439,375,3],[430,366,2],[448,374,2],[433,380,4]]){
    bar(west,x,y,n,soil.pick(['#ffc38e','#ffd292','#e9b77f']));
  }
  for(const [x,y,n]of [[433,364,8],[441,366,5],[450,368,7],[456,372,6],[461,379,9],[457,382,5],[468,385,9],[478,395,6]]){
    bar(pathLight,x,y,n,'#24385179');bar(pathLight,x+3,y+1,max(2,n-3),'#efc59775');
  }
  // 东边三段岸线分别落在远滩、鹿径、柳下坡面。桥洞里仍留暖光水路。
  const far=patch(glints,536,298,83,40,-.24,313);
  underneath(east.shoal,()=>ground(east.shoal,623,302,[302,594,305,565,307,559,311,563,316,586,321,598],green,1.96));
  stones(east.shoal,far,[[562,312,8,4,-.23],[570,314,4,3,-.31],[574,315,7,4,-.12],[587,319,8,4,-.46]]);
  shelf(east.shoal,far,579,317,12,4,-.15);
  bar(far,556,312,6,'#ffd59b8f');bar(far,568,316,9,'#ffbc887c');
  bar(far,577,319,7,'#fca06c98');bar(far,580,322,12,'#7141546a');
  moss(east.shoal,566,308,10,-.25);
  const walk=patch(glints,566,324,121,48,-.035,336);
  stones(east.walk,walk,[[587,337,7,4,-.31],[600,340,8,4,.07],[607,342,6,3,-.23],[622,345,8,4,-.26],[633,346,8,5,-.22],[649,351,8,4,-.25]]);
  shelf(east.walk,walk,589,339,12,4,-.27);
  shelf(east.walk,walk,636,349,16,5,-.32);
  bar(walk,585,340,8,'#49284980');bar(walk,596,343,12,'#68394962');
  bar(walk,590,341,6,'#ffce9875');bar(walk,606,345,6,'#fcba7d74');
  bar(walk,634,351,7,'#ecd59779');
  moss(east.walk,588,334,9,-.45);moss(east.walk,603,337,6,-.35);moss(east.walk,647,346,8,-.1);
  shimmer(walk,612,343,10);shimmer(walk,623,346,8);
  const bend=patch(glints,617,343,92,66,.09,344,[344,407,.895]);
  stones(east.slope,bend,[[649,355,8,5,-.1],[644,358,7,4,-.08],[640,362,10,5,-.18],[638,367,10,5,-.47],[641,370,13,5,.11],[650,373,10,6,-.55],[656,375,9,5,-.32],[660,378,8,4,-.22]],true);
  shelf(east.slope,bend,638,369,13,5,.05);
  moss(east.slope,650,353,7,.26);grass(east.slope,648,364,8);
  moss(east.slope,658,372,9,-.12);grass(east.slope,661,373,7);
  // 岸脚紧贴一段水色，再向湖心让出一行，露几道被水纹打碎的反光。
  function glimmer(c,items,warm){
    const bright=warm?'#ffd48dad':'#f7d7ae9c',soft=warm?'#efac7180':'#b8b1a07e';
    for(const [x,y,w] of items){
      bar(c,x-2,y-1,w+4,warm?'#542f408c':'#29384d77');
      bar(c,x,y,w,soft);bar(c,x+1,y,max(1,round(w*.43)),bright);
      bar(c,x+w+2,y,max(1,round(w*.27)),soft);
      if(w>5)bar(c,x-3,y+2,4,soft);
    }
  }
  glimmer(pier,[[431,336,6],[453,334,8],[462,337,4]],true);
  glimmer(cove,[[438,351,6],[420,354,8],[410,358,3]],false);
  glimmer(pathLight,[[431,363,5],[452,368,4],[460,376,6],[466,383,3],[474,391,7],[488,399,4]],false);
  glimmer(far,[[559,314,5],[577,318,3],[579,322,6]],true);
  glimmer(walk,[[582,338,5],[594,342,7],[612,346,5],[630,350,7]],true);
  glimmer(bend,[[634,360,4],[633,368,6],[640,372,5],[649,376,4]],false);
  // 岩缝后方接回斜坡，避免斜看时透出湖面。
  underneath(westFoot,()=>ground(westFoot,412,329,[329,438,333,437,336,431,339,426],damp,2.2));
  underneath(west,()=>ground(west,381,346,[346,441,349,435,352,421,355,417,358,417,361,417,366,437,370,452,375,458,382,458,387,469,394,478,400,485,408,492],green,2.47));
  underneath(east.walk,()=>ground(east.walk,678,334,[334,590,339,601,340,605,342,612,345,628,348,645,349,647,351,649,353,651,355,653,356,657],damp,2.7));
  underneath(east.slope,()=>ground(east.slope,679,346,[346,660,350,655,352,651,356,650,361,646,366,643,372,654,377,665],damp,2.55));
  for(const [x,y,h]of [[421,336,4],[421,350,5],[434,366,4],[457,384,4],[463,390,5],[477,401,6]])grass(west,x,y,h);
  for(const [x,y,k] of [[418,349,'#efc56d'],[412,359,'#d6ac59'],[456,382,'#b6a349'],[464,387,'#e8b373'],[474,394,'#ce9c66']]){
    dot(west,x,y,k);bar(west,x+2,y+1,2,'#8f8e46');
  }
  // 水口各有一片低矮的石苔托底，保留已确认的两张前景花草及其独立视差。
  function inlet(id,x,y,w,h,outline,rocks,tufts){
    const [,,,,d,foot]=GARDEN_INLET_BANKS.find(q=>q[0]===id);
    const bed=patch(inlets,x,y,w,h,d,foot),trail=patch(glints,x-12,y,w+23,h+8,d,foot);
    for(let j=y;j<y+h;j++){
      const end=round(curve(outline,j)),L=id==='inletLeft'?x:end,H=id==='inletLeft'?end:x+w;
      for(let i=L;i<H;){
        const n=min(H-i,r.I(2,5)),v=sin(.24*i+.41*j)*.6+.4*sin(.28*j-.35*i);
        bar(bed,i,j,n,tint(green,1.56+v+r.R(-.57,.57)));
        i+=n;
      }
    }
    stones(bed,trail,rocks,true);
    for(const z of tufts)moss(bed,...z);
    if(id==='inletRight'){
      underneath(bed,()=>{
        bar(bed,658,376,12,'#586742');bar(bed,655,377,13,'#425444');
        bar(bed,654,378,12,'#384a41');bar(bed,654,379,9,'#4b4b4c');
      });
      shelf(bed,trail,652,386,15,5,-.35);
      shelf(bed,trail,640,397,15,5,-.56);
      bar(trail,647,386,6,'#bfaa8f8c');bar(trail,654,389,7,'#eeb78578');
      // 右侧三道石底借一点灰紫水光，压住旧轮廓。沿用水口原图的坐标及遮挡。
      const wet=patch(rims,651,378,29,10,d,foot);
      for(const [x,y,w]of [[659,380,6],[652,381,7],[653,382,7],[660,384,7],[661,385,6],[672,384,7],[672,385,6]]){
        bar(wet,x,y,w,'#856d71a5');
        bar(wet,x+1,y,w>7?3:2,y%2?'#c3947996':'#b59884a2');
      }
      bar(wet,660,381,3,'#61724a');dot(wet,660,380,'#aaa25b');
      bar(wet,653,382,3,'#dab38899');bar(wet,658,383,2,'#6d784b');
      bar(wet,655,384,3,'#7e8244');dot(wet,655,383,'#c7af68');
      bar(wet,658,385,3,'#425d40');bar(wet,662,386,3,'#5e7546');
      dot(wet,663,386,'#92a258');dot(wet,673,386,'#767b49');
    }
  }
  inlet('inletLeft',417,384,94,34,
    [384,433,388,455,391,465,394,467,398,475,403,487,407,494,414,502],
    [[458,394,10,4,-.22],[467,398,10,5,-.23],[479,404,12,5,-.45],[488,407,10,4,-.2]],
    [[453,391,7],[469,397,6],[480,401,8]]);
  inlet('inletRight',583,371,156,47,
    [371,684,376,668,380,655,384,652,387,660,390,654,394,643,397,632,401,617,404,605,409,595,416,592],
    [[651,384,11,4,-.05],[657,387,14,6,-.12],[666,388,10,5,-.28],[649,393,15,5,-.23],[640,397,12,5,-.15],[629,400,10,5,-.34],[614,403,13,5,-.29],[604,406,12,4,-.24],[596,408,9,3,-.17]],
    [[663,383,7],[661,388,13],[644,393,8],[623,400,12],[608,404,7]]);
  // 画轴朝前俯时，卷边会比水面原图多展开数行。由原图末尾续出水和岸的余量。
  const hem=sheet(400,12);
  // 搭接四行同源纹理，倾斜投影时相邻画布的边缘像素不会透底。
  hem.drawImage(lake.canvas,340,406,400,4,0,0,400,4);
  for(let j=0;j<8;j++){
    hem.drawImage(lake.canvas,340+r.I(-4,4),r.I(399,407),400,1,0,j+4,400,1);
    west.drawImage(west.canvas,0,406+j%3,500,1,0,409+j,500,1);
  }
  return {glints,inlets,rims,hem};
}

// 三层林荫分别受光。沿用原叶片的明暗级别、透明轮廓和支点。
function lightGardenShrub(sprite,id,ox,oy){
  if(id!=='shrubFanShade'&&id!=='shrubArc'&&id!=='shrubPathShade')return;
  const palettes = {
    shrubFanShade: [
      '2e3540 393f3d 464e3e 575f40 6c713e 888543 a4994b bda853 d7bd72',
      '393541 453f41 535042 666043 7d7345 98874a b09c55 c5ad64 d9c17d'
    ],
    shrubArc: [
      '262d35 2c3c37 3a4b3b 495b40 606d3f 798342 93974b b5ab59 c9b86e',
      '272d37 303a38 414c38 545a3a 656b3d 807e47 9b904e af9a59 c4a766'
    ],
    shrubPathShade: [
      '1e2631 243236 2a4138 37513a 465e3d 657742 879049 a5a351 bdb363',
      '212835 293436 324137 485437 5e6738 767f43 958d4b b8a653 c5af67'
    ]
  };
  const map=new Map(SHRUB_PALETTE.split(' ').map((hex,i)=>[parseInt(hex,16),i]));
  const swatches=h=>h.split(' ').map(hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)));
  const g=sprite.getContext('2d'),w=sprite.width,h=sprite.height;
  const image=g.getImageData(0,0,w,h),p=image.data,paint=palettes[id].map(swatches);
  // 受光面以几支斜长的叶片为中心，分属三张原景片。
  const glints = {
    shrubFanShade:[[332,280,13,8,1.2], [339,287,7,5,.62], [371,283,8,7,.66], [388,286,11,9,1.4]],
    shrubArc:[[324,302,8,8,.53],[338,304,10,10,1.1],[374,313,10,8,.86],[355,317,8,5,.67]],
    shrubPathShade:[[314,328,9,5,.42],[350,335,9,6,.91],[376,335,11,7,.89]]
  }[id];
  for(let i=0;i<p.length;i+=4){
    if(!p[i+3])continue;
    const index=map.get((p[i]<<16)+(p[i+1]<<8)+p[i+2]);
    const family=Math.floor(index/9);
    if(family!==2&&family!==7)continue;
    const x=ox+(i/4)%w,y=oy+Math.floor(i/(4*w));
    const grade=index%9;
    // 远处叶尖染晨光，枝根留冷色。沿现有叶片提色，保持原有叶脉。
    let shine=0;
    if(grade>0) for(const [u,v,rx,ry,amount] of glints){
      const dist=((x-u+.25*(y-v))/rx)**2+((y-v)/ry)**2;
      if(dist<1)shine=Math.max(shine,(1-dist)*amount);
    }
    const scale=paint[family===2?0:1];
    const n=Math.min(8,grade+Math.min(1,grade/2.7)*shine*1.2);
    const sun=scale[Math.floor(n)],lit=scale[Math.ceil(n)];
    const edge=Math.min(1,(x-280)/24,(422-x)/22);
    const light=Math.max(0,edge)*(id==='shrubFanShade'?1:id==='shrubArc' ? .88 : .74);
    for(let j=0;j<3;j++)p[i+j]+=light*(sun[j]+(lit[j]-sun[j])*(n%1)-p[i+j]);
  }
  // 在已有的青叶上点几笔半明的侧叶，不改变原图的剪影。
  const touches = {
    shrubFanShade:[[328,284,1],[382,294,-1],[388,290,1],[366,292,1]],
    shrubArc:[[336,304,-1],[330,319,-1],[324,314,1],[370,316,1],[365,308,-1]],
    shrubPathShade:[[348,338,-1],[367,338,1]]
  }[id];
  const stem=['....5..','...43..','..23..4','3.1..43','342332.','.221...','..1....'];
  for(const [u,v,s] of touches)for(let b=0;b<stem.length;b++){
    for(let a=0;a<stem[b].length;a++){
      const k=Number(stem[b][a]);if(!k)continue;
      const x=u+s*(a-2)-ox,y=v+b-oy;
      if(x<0||x>=w||y<0||y>=h)continue;
      const i=(y*w+x)*4;
      if(!p[i+3]||p[i]>p[i+1]+6)continue;
      const sw=paint[0][Math.min(6,k+1)];
      for(let m=0;m<3;m++)p[i+m]=p[i+m]*.29+sw[m]*.71;
    }
  }
  g.putImageData(image,0,0);
}

function createGardenArt() {
  const ink='#292039';
  const sky=sheet(1440,860), hills=card(), city=card(), lake=card(), court=card();
  const reflectedShore=card(),eastBed=card(),west=card(), westFoot=card(), tree=card(), twig=card(), front=card(), willow=card();
  const hall=paintGardenPavilion(),bridge=card(),reflectedGrove=card();
  // Broken runs, a dark mass and a sunward edge, so a crown remains legible at 1x.
  function foliage(g,r,x,y,w,h,pal,light=0,petals=false) {
    const blobs=[];
    for(let i=0;i<18;i++) {
      const a=r.R(0,tau), d=sqrt(r.rand())*.8;
      const xx=x+cos(a)*d*w, yy=y+sin(a)*d*h;
      blobs.push([round(xx),round(yy),max(2,round(w*r.R(.21,.47))),max(2,round(h*r.R(.24,.54)))]);
    }
    blobs.sort((a,b)=>b[1]-a[1]);
    for(const [a,b,u,v] of blobs) oval(g,a,b,u,v,pal[0]);
    for(const [a,b,u,v] of blobs) {
      const hue=clamp(round(1+(y-b)/h*1.55+light+r.R(-.5,.5)),0,pal.length-3);
      const shade=pal[hue];
      oval(g,a,b-1,u,v-1,shade);
      const count=round(u*v*.85)+7;
      for(let i=0;i<count;i++){
        const q=r.R(0,tau), t=sqrt(r.rand())*1.22;
        const dx=cos(q)*t,dy=sin(q)*t;
        const sx=a+dx*u,sy=b+dy*v;
        const l=clamp(round(hue+.37-dy*1.45+dx*.65+r.R(-1.1,.9)),0,pal.length-1);
        rect(g,sx,sy,r.I(1,3),r.I(1,2),pal[l]);
        if (petals&&l>1&&r.rand()<.115){
          const c=pal[min(pal.length-1,l+1)];
          rect(g,sx-1,sy,3,1,c);rect(g,sx,sy-1,1,3,c);
          dot(g,sx,sy,r.rand()<.55?'#e2835f':'#ffdc8f');
        }
      }
    }
  }
  const green=['#142f3b','#1c4546','#2d6456','#588151','#99af62','#e2c971'];
  const grass=['#222738','#353b40','#455746','#738452','#aba452','#efd879'];
  const azalea=['#482333','#7c2c3e','#ad394d','#e36161','#ff9790','#fff0b1'];
  const rose=['#602e47','#933c56','#c55669','#e97a79','#ffa08c','#ffc29d','#ffe5ba'];
  const pale=['#7c405b','#b85667','#e57980','#f6998a','#ffbcaa','#ffddbb','#fff2d7'];
  // Last light beyond the garden. A luminous horizon runs through the open fork of the tree.
  {
    const r=createRng(44712);
    sky.translate(240,160);
    rect(sky,-240,-160,1440,860,ramp(sky,-40,548,[
      '#0c162b','#192a4a','#374b70','#7d6385','#c9858d','#f3a07e','#ffd195',
      '#cd7469','#6a3f5d','#272642','#131a30','#0c162b']));
    glow(sky,514,174,510,224,'#ffca8e7c');
    glow(sky,554,176,296,144,'#ffe49da6');
    glow(sky,558,166,168,122,'#ffbc7a52');
    for(let i=0;i<640;i++){
      let x=r.I(-240,1200),y=r.I(-100,603);
      if((y<109||y>400)&&r.rand()>.27)dot(sky,x,y,r.pick(['#ffe9be55','#f6d9bf44','#ffd7b98a','#d5e8ff54']));
    }
    for(const [x,y,w,h] of [[389,74,134,14],[852,128,123,14],[154,121,120,17],[644,119,91,11],[913,172,199,15],[234,177,205,14],[442,152,98,6],[548,187,130,7],[91,216,220,9],[864,210,139,10]]){
      // Narrow parallel lines catch a different amount of sunlight on each terrace of cloud.
      for(let i=0;i<55;i++){
        const dx=r.gaussian()*.45;
        const o=r.I(-2,2)-h*(1-dx*dx)*r.rand();
        const m=w*r.R(.04,.45);
        const c=o<-h*.46?'#8a688226':o<-2?'#f29a8536':'#ffd89c64';
        rect(sky,x+dx*w-m/2,y+o,m,r.I(1,3),c);
      }
      for(let i=0;i<10;i++)rect(sky,x+r.R(-.9,.6)*w,y+r.I(-3,5),r.I(4,48),1,'#ffe8b466');
    }
    pixelGlow(sky,558,166,78,70,'#ffe6a89e',11,1.35);
    oval(sky,558,166,24,24,'#ffce7c');
    oval(sky,558,166,21,21,'#ffe7a2');
    oval(sky,558,166,16,16,'#fff6cb');
    oval(sky,558,166,10,10,'#fffce6');
    rect(sky,526,178,78,2,'#f6a4789c');rect(sky,516,174,36,1,'#f6ac7ea8');
    rect(sky,544,158,86,1,'#ffecae84');rect(sky,536,184,64,1,'#ffd99a78');
    for(let s of [-1,1]) {
      glow(sky,480+s*558,272,353,279,'#141d36b8');
      glow(sky,480+s*540,249,280,255,'#121a33ad');
      glow(sky,480+s*489,284,288,174,'#14192ea8');
    }
    glow(sky,548,351,402,133,'#d7655336');
    sky.resetTransform();
  }
  // Folds in the mountain range are shaded on the side facing away from the sun.
  function ridge(c,r,pts,top,base,level){
    const lo=min(...pts.filter((_,i)=>i%2));
    const col=ramp(c,lo,282-lo,[top,base]);
    let drift=0,prevY=272;
    for(let x=146;x<815;x++){
      drift=clamp(drift+r.R(-2,2),-3,3);
      const amp=clamp(min((x-155)/84,(806-x)/84));
      const yy=round(272+(curve(pts,x)-272+drift+sin(x*.12)*1.9+sin(x*.037)*3)*amp);
      rect(c,x,yy,1,300-yy,col);
      const sunFace=(x<558&&yy>prevY)||(x>=558&&yy<prevY);
      if(sunFace&&abs(x-558)<220)rect(c,x,yy,1,level<2?2:1,level===0?'#ffe5b864':level===1?'#ffdca84e':'#ffc68a38');
      if(r.rand()<.5){
        const length=round(r.R(1,10));
        line(c,x,yy+1,x+(x<540?-1:1)*length*.67,yy+length,'#ffdaaa2c');
      }
      if(level>0&&r.rand()<.56)rect(c,x,yy-r.I(0,level*2),r.I(1,2),level*2+1,top);
      prevY=yy;
    }
  }
  {
    const r=createRng(19117);
    ridge(hills,r,[145,246,234,174,292,201,377,146,433,181,460,163,520,200,555,193,612,151,635,164,664,123,721,180,784,193,815,245],'#9b6e87','#f4a480',0);
    for(let i=0;i<36;i++)rect(hills,r.I(290,720),r.I(192,226),r.I(16,68),1,'#ffe0a828');
    ridge(hills,r,[145,254,243,194,301,179,428,213,462,202,520,218,583,189,612,198,691,161,759,190,811,248],'#8e607c','#f4b687',1);
    pixelGlow(hills,546,197,154,76,'#ffd89a96',9,1.75);
    ridge(hills,r,[146,254,252,216,285,194,344,210,389,226,464,234,513,238,623,217,695,179,792,209,813,265],'#625473','#ea9c7f',2);
    for(let i=0;i<115;i++)rect(hills,r.I(236,735),r.I(216,258),r.I(6,86),1,i%3?'#ffd89928':'#f6b69224');
    glow(hills,533,222,118,84,'#ffe59b94');
  }
  // 原山景绘制完毕后，整层上移 6 像素，避免重新采样渐变。
  const raisedHills=card();
  raisedHills.drawImage(hills.canvas,0,-6);

  // 城景与水中倒影共用同一幅像素画，置于远山与近处院墙之间。
  city.drawImage(gardenSprite('distantCity'),298,188);

  // Courtyard beyond the water. Roof rafters and tiles are individual rows of pixels.
  function roof(c,x,y,w,h,top=false) {
    const r=createRng(x+473*y);
    const eave=u=>round(y-8*u**4-4*abs(u)**10);
    const spine=u=>round(y-h-4*u*u);
    for(let i=-w;i<=w;i++){
      const u=i/w, m=clamp((abs(u)-.48)/.52), a=eave(u);
      const b=round(spine(u)+(a-spine(u)-1)*(m**.77));
      rect(c,x+i,b,1,a-b+2,r.pick(['#24334a','#1c3144','#223549','#243449']));
      rect(c,x+i,a+1,1,4,'#291d2e');
      dot(c,x+i,a+2,i%3===0?'#d77842':'#7b4138');
      if(i%4===0)line(c,x+i,b,x+i+2*u,a-1,'#405465');
      if(i%4===0)dot(c,x+i,a,'#917661');
      if(i<0&&m>0)dot(c,x+i,b,'#ffbf77',2);
      else if(m>0)dot(c,x+i,b,'#466070');
    }
    for(const s of [-1,1]){
      const end=x+w*s;
      path(c,[end-s*7,y-9,end,y-12,end+s*3,y-17,end+s*1,y-10,end-s*4,y-6],ink,2);
      path(c,[end-s*5,y-10,end,y-13,end+s*2,y-17],'#de9055');
      line(c,end-5*s,y-2,end-5*s,y+4,'#c4804f');
      diamond(c,end-5*s,y+6,2,'#e9a858');
    }
    const k=round(w*.49);
    for(let i=-k;i<=k;i++){
      const yy=spine(i/w);
      rect(c,x+i,yy-2,1,4,'#412634');
      dot(c,x+i,yy-3,'#d58756');
      if(i%4===0)dot(c,x+i,yy,'#97613e');
    }
    for(const s of [-1,1]){
      const q=x+s*k;
      path(c,[q-s*3,y-h,q+s*3,y-h-2,q+s*5,y-h-8,q,y-h-5,q-s*2,y-h],ink,2);
      path(c,[q-s*6,y-h-4,q+s*1,y-h-4,q+s*5,y-h-8],'#e4a15d');
    }
    if(top){
      line(c,x,y-h-13,x,y-h-1,'#733e33',2);
      diamond(c,x,y-h-9,3,'#ffc573');
    }
  }
  function post(c,x,y,h) {
    rect(c,x-4,y,9,h,'#55232d');
    rect(c,x-3,y,4,h,'#973632');rect(c,x-3,y,1,h,'#dc6340');
    rect(c,x-5,y+h-4,11,4,'#4b3441');rect(c,x-5,y+h-5,11,2,'#ae7555');
    for(let i=0;i<3;i++){
      const w=9-i*2;
      rect(c,x-w,y+i*3,w*2,3,'#682334');rect(c,x-w,y+i*3,w*2,1,'#ba623d');
      rect(c,x-w+1,y+i*3+1,2,2,'#f3aa56');
    }
    rect(c,x-4,y+10,8,2,'#be7947');
  }
  function lantern(c,x,y) {
    line(c,x,y-16,x,y+13,'#72222a');
    rect(c,x-1,y+6,2,8,'#c64732');rect(c,x-1,y+9,2,2,'#fa9854');
    oval(c,x,y,6,8,'#7e282c');
    oval(c,x,y,5,7,'#df4631');
    oval(c,x-1,y,4,7,'#ff8b41');
    rect(c,x-2,y-6,3,13,'#ffcd66');
    for(const d of [-8,7]) rect(c,x-3,y+d,7,2,'#853d27');
    pixelGlow(c,x,y,22,26,'#ffa33299',8,1.7);
  }
  {
    // 左段花木已经独立，保留右段原有纹理的随机起点。
    const r=createRng(2886966696);
    const muted=['#34404c','#485250','#65684c','#959057','#d6a761'];
    rect(court,152,270,675,22,'#5a493e');
    rect(court,165,259,614,21,'#cc835d');rect(court,165,277,615,6,'#865554');
    for (let x=166;x<775;x+=33) {
      rect(court,x,259,4,20,'#7d3943');
      rect(court,x+1,259,1,20,'#b14a3e');
      rect(court,x,263,33,3,'#9f5243');
      if(x%2) {
        oval(court,x+18,271,5,5,'#934938');oval(court,x+18,271,4,4,'#eda563');
        for(const j of [-2,0,2])rect(court,x+18+j,267,1,9,'#853f36');
      }
    }
    rect(court,155,256,644,5,'#3e3342');
    for(let x=156;x<795;x+=3)rect(court,x,254,2,4,'#765059');
    for(let x=426;x<823;x+=8) {
      const v=sin(x*.08);
      foliage(court,r,x,283+r.I(-2,2),r.I(6,14),r.I(4,9),v>.3?muted:grass);
      if (x>596) foliage(court,r,x,258+v*6,r.I(7,16),r.I(8,22),r.rand()>.4?rose:muted,-.35);
    }
    for(let i=0;i<130;i++){
      const x=r.I(180,778),y=r.I(284,291);
      rect(court,x,y,r.I(2,12),1,r.pick(['#ecc27a','#7c4d44','#ba835d','#533848']));
    }
    // 宫墙与拱桥的横向视差最多约 12 像素。只在桥洞背后收短草根与底影，再叠原来的晨光。
    court.clearRect(484,290,114,10);
    glow(court,532,265,163,42,'#ffbb6b77');
  }
  const reflectedHall=card();
  {
    const r=createRng(22391);
    for(let x=625;x<796;x+=11) {
      const h=r.I(16,44);
      foliage(reflectedHall,r,x,248-h/3,19,h,green,-.6);
    }
    // 仅保留原屋的水中取样，沿用原湖面反射。
    rect(reflectedHall,638,231,116,75,'#432235');
    rect(reflectedHall,648,241,90,51,ramp(reflectedHall,241,51,['#8f3a35','#f68845','#ffcb77','#c96443']));
    for(let x=649;x<740;x+=9){
      rect(reflectedHall,x,239,2,52,'#723035');
      for(let y=247;y<268;y+=8) path(reflectedHall,[x,y,x+5,y-5,x+9,y,x+5,y+5,x,y],'#8a3430');
    }
    rect(reflectedHall,644,272,95,3,'#7c302b');rect(reflectedHall,644,279,95,3,'#872c2b');
    rect(reflectedHall,642,237,95,9,'#542230');
    rect(reflectedHall,639,236,111,4,'#962e2e');
    for (const x of [636,665,714,744])post(reflectedHall,x,234,63);
    for(const x of [647,733]) lantern(reflectedHall,x,261);
    rect(reflectedHall,626,293,130,4,'#de8752');rect(reflectedHall,621,297,141,7,'#522837');
    for(let x=632;x<751;x+=12){
      if(x>676&&x<707)continue;
      rect(reflectedHall,x,282,3,12,'#69212f');rect(reflectedHall,x,281,3,2,'#fac071');
      rect(reflectedHall,x,285,12,2,'#b7352d');rect(reflectedHall,x,287,12,1,'#611e2f');
    }
    for(let i=0;i<7;i++){
      rect(reflectedHall,675-i*2,294+i*3,35+4*i,3,'#73454a');
      rect(reflectedHall,675-i*2,294+i*3,35+4*i,1,'#eba25b');
    }
    roof(reflectedHall,691,232,82,29,true);
    for(let i=0;i<6;i++){
      const x=670+i*8;
      rect(reflectedHall,x,218,6,1,'#5b6363');
    }
    rect(reflectedHall,678,235,26,10,'#4f2028');rect(reflectedHall,679,236,24,7,'#213640');
    for(const x of [684,691,698]) diamond(reflectedHall,x,239,2,'#c5934f');
    const beside=card();
    for(let i=0;i<18;i++) {
      const x=r.I(740,797),y=r.I(275,313);
      foliage(beside,r,x,y,13,r.I(13,25),i%3?green:rose,-.4);
    }
    reflectedHall.drawImage(beside.canvas,0,0);
    // The willow is rooted on the near verge, in front of the deer's path.
    oval(willow,765,343,24,3,'#48213359');
    willow.drawImage(gardenSprite('willowWood'),666,131);
  }
  const bridgeForm=paintGardenBridge(bridge);

  // Shoals, spring grass, warm stones and dappled light. Keep clear ground for both walkers.
  function rocks(c,r,x,y,w,h,wet=false){
    const a=r.I(-3,3);
    // 近水的底面带出湖面的灰紫色，反光只留在迎光的碎边。
    poly(c,[x-w,y-2,x-w*.6,y-h*.81,x+a,y-h,x+w*.61,y-h*.8,x+w,y,x+w*.3,y+2,x-w*.76,y+1],wet?'#6d5b67':'#292535');
    poly(c,[x-w*.84,y-3,x-w*.55,y-h*.8,x+a,y-h,x+w*.65,y-h*.71,x+w*.82,y-4,x+w*.32,y-6,x-w*.1,y-2],wet?'#735765':'#514052');
    poly(c,[x-w*.57,y-h*.8,x+a,y-h,x+w*.62,y-h*.72,x+w*.38,y-h*.47,x-w*.39,y-h*.47],wet?'#b38c77':'#847076');
    line(c,x-w*.52,y-h*.74,x+a,y-h,'#dab284');
    for(let i=0;i<w;i++)dot(c,x+r.I(-w*.4,w*.42),y+r.I(-h,-h*.55),r.pick(['#787947','#4e5845','#89705c']));
    if(wet){
      const sun=x<512?1:-1;
      // 小石迎光面略暖，背光面以薄的紫灰过渡到水线。
      if(h>=6){
        line(c,x+a,y-h+1,x+sun*w*.59,y-h*.63,'#e1ac7c');
        line(c,x+sun*w*.59,y-h*.63,x+sun*w*.73,y-2,'#af7e69');
      }
      rect(c,x-w*.42,y-1,w*.56,1,'#544a5899');
      rect(c,x+sun*w*.22,y,max(1,round(w*.48))*sun,1,'#ae887dbd');
      rect(c,x-w*.35,y+1,max(1,round(w*.66)),1,'#c9a49399');
      if(w>=8)rect(c,x+sun*(w*.58),y-1,sun*2,1,'#e6b289da');
    }
  }
  function meadow(c,r,x,y,h,start=1,flower=false){
    for(let i=0;i<7;i++){
      const dx=r.I(-6,6),dy=r.I(h*.35,h);
      const col=green[r.I(start,min(5,start+2))];
      line(c,x,y,x+dx*.51,y-dy*.68,col);
      line(c,x+dx*.51,y-dy*.68,x+dx,y-dy,col);
      if(flower&&i%3===0){
        const p=r.pick(['#ffa891','#ec5861','#ffce69','#ffdfaa']);
        rect(c,x+dx-1,y-dy,3,2,p);dot(c,x+dx,y-dy-1,'#fff0be');
      }
    }
  }
  {
    let r=createRng(371090),turf=createRng(45112);
    // 湖面的原倒影仍采样同一段底色，只需要 303 至 323 行。实际岸线由独立像素层绘制。
    const eastBank=[275,581,297,552,307,544,314,569,321,595,326,627,331,609,335,583,342,601,346,644,355,675,364,647,373,677,387,725,411,741];
    const westBank=[273,423,291,471,301,486,310,480,318,456,327,421,338,411,346,434,350,413,356,386,361,394,369,449,375,457,382,433,391,464,406,491];
    for(const [c,edge,sign] of [[reflectedShore,eastBank,1],[west,westBank,-1]]){
      // 分开两岸的取样起点，裁短倒影底色时保持左岸不变。
      if(sign===-1){r=createRng(3019906272);turf=createRng(1111622122)}
      for(let y=sign===1?303:280;y<=(sign===1?323:408);y++){
        const x=round(curve(edge,y)+r.I(-6,6)+5*sin(y*.6));
        const walk=sign>0?334:371;
        const d=abs(y-walk);
        // The edge of the footpath meanders between the two banks. Draw flecks of
        // sun in broken bands so the shaded grass does not read as a second lake.
        const warm=d<9?r.pick(['#c88d68','#d3946a','#d99b6d']):'#c98c64';
        for(let off=0;off<430;){
          const u=x+sign*off, step=turf.I(3,10);
          const depth=abs(y-walk-1.9*sin(u*.07)-1.1*sin(u*.136))+turf.R(-2.1,2.1);
          const value=sin((u+1.5*y)*.048)+.6*cos((u-2*y)*.14)+turf.R(-.47,.47);
          const color=depth<8?(value<-.33?'#b67a5d':value>.95?'#e6ad71':warm)
            :depth<12?(value<-.35?'#635441':'#928047')
            :depth<22?(value<-.4?'#2a413d':value>.76?'#717345':'#485d44')
            :value>.6?'#374940':'#213740';
          rect(c,u,y,sign*step,1,color);
          off+=step;
        }
        for(let i=0;i<(d<12?36:19);i++){
          const a=r.I(0,260);
          const col=r.pick(d<9?['#f9cc81aa','#91444066','#93564b44','#ffd39266']:['#9282447f','#75824970','#454645bd','#292b3c55','#be7e4e56']);
          rect(c,x+sign*a,y,r.I(1,9),1,col);
        }
        // 短水痕在湿石和草根间断开，避免深色长条压住水面。
        const run=r.I(3,20),tone=r.pick(['#906159','#70596a','#7a6062','#d99b67']);
        rect(c,x,y,sign*min(run,8),1,tone);
        if(run>12)rect(c,x+11*sign,y,(run-11)*sign,1,tone+'ad');
      }
    }
    // 桥畔原有的树影只用于水面倒影取样，不参与岸上的绘制和点水遮罩。
    r=createRng(2770586558);
    for(let i=0;i<39;i++){
      const x=r.I(586,798),y=round(318+sin(x*.05)*2+r.R(-4,3));
      if(x>=665&&x<=712)continue;
      foliage(reflectedGrove,r,x,y,r.I(6,18),r.I(4,11),i%5?green:azalea);
    }
    r=createRng(1314099564);turf=createRng(1755139358);
    for(let x=85;x<=150;x+=7){
      const y=366+turf.I(-6,7);
      foliage(west,turf,x,y,13,turf.I(6,14),x%4?green:azalea,-.16,true);
      meadow(west,turf,x-1,y+5,14,2,true);
    }
    for(let i=0;i<150;i++){
      const x=turf.I(112,404),y=turf.I(341,362);
      meadow(west,turf,x,y,turf.I(2,8),1,i%16===0);
    }
    for(let i=0;i<28;i++){
      const x=turf.I(734,788),y=345+turf.I(-3,3);
      meadow(willow,turf,x,y,turf.I(4,12),1,i%6===0);
    }
    glow(west,235,366,82,12,'#3a1637ad');
    glow(west,340,368,65,11,'#f5b86147');
    for(let y=313;y<405;y+=3){
      const x=round(curve(westBank,y))+r.I(-11,1);
      // 紧贴桥脚的原有小石和草随桥落地，不跟树根前的小径横移。
      const shore=y>=325&&y<=334?westFoot:west;
      if(y<355||y>384)rocks(shore,r,x,y,r.I(4,13),r.I(4,10),true);
      if(y<355||y>383)meadow(shore,r,x-4,y,11,2,r.rand()<.41);
      // 左右岸原先交替取样。同样推进序列，确保左岸与水口像素不变，右岸不再铺旧散点。
      r.rand();
      if(y<=324||y>344){
        const w=r.I(4,12);
        for(let i=0;i<2+3*w;i++)r.rand();
      }
      if(y>347||y<323){
        const n=r.rand()<.31?24:21;
        for(let i=0;i<n;i++)r.rand();
      }
    }
    // Downstage shadows and patches of light cross the path at an angle.
    for(let i=0;i<110;i++){
      const x=r.I(257,393),y=r.I(358,382);
      rect(west,x,y,r.I(8,21),r.I(1,2),r.pick(['#552e4b52','#8935403c','#63354934']));
    }
    for(let i=0;i<50;i++){
      const x=r.I(315,401),y=r.I(361,377);
      rect(west,x,y,r.I(2,5),1,r.pick(['#ef8184','#ffe1a3','#ffb199']));
    }
    for(let i=0;i<260;i++){
      const x=r.I(78,879);
      if(x>468&&x<659)continue;
      const bg=x<=480?west:eastBed, y=x<=480?381:350;
      const a=curve(x<480?westBank:eastBank,y);
      if (x<=480?x>a-20:x<a+10)continue;
      meadow(bg,r,x,r.I(y,y+22),r.I(4,16),1,i%9===0);
    }
    // 借用原先卷沿开始处的种子，使石头、细草和左岸不再依赖右岸灌木的数量。
    r=createRng(2173272209);
    front.save();
    front.beginPath();
    front.moveTo(334,355);front.lineTo(319,383);front.lineTo(308,394);
    front.lineTo(304,420);front.lineTo(960,420);front.lineTo(960,0);front.lineTo(334,0);
    front.closePath();front.clip();
    for(let i=0;i<125;i++){
      const x=r.I(70,886), f=abs(x-540);
      const h=round(3+f*.044*(1+.3*sin(x*.088)));
      // 两岸共用的散点次序会影响半透明裁边。保留左岸和水口的原取样，
      // 右坡在这一步不着色，由分层的灌木稿接替，细草仍在原位置。
      if(f>68){
        if(x>=690)front.globalAlpha=0;
        foliage(front,r,x,410-h*.26,17,h,r.rand()<.88?green:azalea,-.8);
        front.globalAlpha=1;
      }
      if(f>60)meadow(front,r,x,408,r.I(7,h+11),0,i%5===0);
    }
    for(const [x,y,u,v] of [[252,406,33,14],[394,411,21,11],[707,402,29,14],[651,407,13,6],[427,404,10,7],[779,391,27,19]]){
      rocks(front,r,x,y,u,v,x>=386&&x<=710);
      for(let j=0;j<6;j++)meadow(front,r,x+r.I(-u,u),y+1,r.I(8,22),1,r.rand()<.4);
    }
    for(const [x,y] of [[172,389],[217,397],[343,400]]){
      foliage(front,r,x,y,27,14,azalea,-.3,true);
    }
    front.restore();
    // 新花丛的接触阴影留在地面。卷边与小径上的落瓣沿用原有位置。
    glow(west,202,398,122,13,'#24162d9e');
    glow(west,284,397,61,10,'#26162a9c');
  }
  const eastLand=paintGardenEast();
  // 树后和树前分别绘制，位置、承托高度和视差由每一丛自己的像素稿决定。
  function placedPlant([id,name,x,y,d,foot]){
    const sprite=gardenSprite(id);
    lightGardenShrub(sprite,id,x,y);
    return {id,name,d,foot,paint:c=>c.drawImage(sprite,x,y)};
  }
  // 柳条按枝簇生长方向分开。上端留在叶团里，越到梢头越柔，回摆稍慢。
  // 用整像素的连续行段画弧线，保留单像素柳叶的硬边。
  const willowParts=GARDEN_WILLOW.map(([id,name,x,y,d,reach,phase])=>{
    const sprite=gardenSprite(id),w=sprite.width,h=sprite.height;
    function paint(c,time){
      if(!reach || time==null){
        c.drawImage(sprite,x,y);
        return;
      }
      const breeze=dt=>reach*(.55*sin(1.46*dt+.82*phase)+
        .28*sin(.83*dt+1.27*phase-.7)+.17*sin(2.21*dt+phase+1.4));
      const head=breeze(time),tip=breeze(time-.44);
      let start=0,dx=0;
      for(let row=5;row<h;row++){
        const f=(row-4)/(h-5);
        const next=round(f*(.3+.7*f)*(head+(tip-head)*f));
        if(next===dx)continue;
        c.drawImage(sprite,0,start,w,row-start,x+dx,y+start,w,row-start);
        start=row;dx=next;
      }
      c.drawImage(sprite,0,start,w,h-start,x+dx,y+start,w,h-start);
    }
    return {id,name,x,y,w,h,d,reach,paint};
  });
  // 同一视差的柳条先在原像素网格上拼好，再一次投影。否则斜视时
  // 相邻两段会各自取整，在细枝上形成一道透明缝。
  const willowPlanes=[...new Set(willowParts.map(p=>p.d))].map(d=>{
    const parts=willowParts.filter(p=>p.d===d);
    const x=floor(min(...parts.map(p=>p.x-p.reach))),y=min(...parts.map(p=>p.y));
    const w=Math.ceil(max(...parts.map(p=>p.x+p.w+p.reach)))-x,h=max(...parts.map(p=>p.y+p.h))-y;
    const buffer=sheet(w,h);
    buffer.translate(-x,-y);
    let last=NaN;
    function paint(c,time){
      if(last!==time){
        buffer.clearRect(x,y,w,h);
        for(const p of parts)p.paint(buffer,time);
        last=time;
      }
      c.drawImage(buffer.canvas,x,y);
    }
    return {d,paint};
  });
  const wallTrees=GARDEN_WALL_TREES.map(placedPlant);
  const shrubs=GARDEN_SHRUBS.map(placedPlant);
  const layeredPlant=row=>({...placedPlant(row),depth:row[6]});
  const eastShrubs=GARDEN_EAST_SHRUBS.map(layeredPlant);
  const pavilionBushes=GARDEN_PAVILION_BUSHES.map(layeredPlant);
  const plants=GARDEN_WEST_PLANTS.concat(GARDEN_INLET_BANKS).map(placedPlant);
  // Reflections are sampled in narrow strips from the architecture. Each bank has a
  // different waterline, with the undersurface of the bridge open to the far shore.
  {
    const r=createRng(66369),source=card();
    source.drawImage(sky.canvas,-240,-160);
    for(const c of [raisedHills,city])source.drawImage(c.canvas,0,0);
    for(const p of wallTrees)if(p.d<-.39)p.paint(source);
    source.drawImage(court.canvas,0,0);
    for(const p of wallTrees)if(p.d>=-.39)p.paint(source);
    for(const c of [reflectedShore,reflectedHall,bridge,reflectedGrove,west,westFoot])source.drawImage(c.canvas,0,0);
    for(const shrub of shrubs)shrub.paint(source);
    rect(lake,0,278,960,132,ramp(lake,279,131,['#ad776c','#955466','#714e66','#48526c','#214b5a','#163348']));
    for(let y=282;y<410;y++){
      const d=y-282;
      for (let x=297;x<748;x+=12) {
        const axis=x<436?301:x>603?320:286;
        const sy=round(axis-abs(y-axis)*1.38+r.I(-3,3));
        const offset=r.I(-1,1)*round(1+d*.048);
        lake.globalAlpha=r.R(.16,.47);
        lake.drawImage(source.canvas,x+offset,sy,12,1,x,y,12,1);
      }
    }
    lake.globalAlpha=1;
    lake.save();lake.globalCompositeOperation='source-atop';
    glow(lake,552,339,86,101,'#ffa3659c');
    glow(lake,556,359,30,84,'#ffb55249');
    lake.restore();
    for(let i=0;i<2000;i++){
      const x=r.I(338,730),y=r.I(292,408);
      rect(lake,x,y,r.I(1,14),1,r.pick(['#f6967142','#9ac6b462','#241b4552','#fec47e56','#24446750']));
    }
    // Soft crabapple blossom reflection along the western pond margin.
    for(let i=0;i<165;i++){
      const y=r.I(294,398),spread=22+(y-294)*.45;
      const x=round(388+r.gaussian()*spread);
      if(x<342||x>486)continue;
      rect(lake,x,y,r.I(2,11),1,r.pick(['#ec8b8c38','#ffbfa832','#c862742c','#ffd9b62a']));
    }
    for(let i=0;i<395;i++) {
      const y=r.I(294,407),x=550+r.gaussian()*(13+(y-303)*.32);
      rect(lake,x,y,r.I(1,11),1,r.pick(['#ffdda7ab','#ff9c63a4','#fff0aa99','#ffcc699a']));
    }
  }

  // 湖面已取样。只替换桥自己的显示图，不再向水层画入新像素。
  const bridgeParts=finishGardenBridge(bridge,bridgeForm);

  // An old flowering crabapple. C1 Catmull-Rom splines + unified multi-pass wood
  // rendering fuse every branch fork seamlessly (zero puppet-joint seams or kinks).
  function sampleLimb(a) {
    const pts=[];
    for(let i=0;i<a.length;i+=3) pts.push({x:a[i],y:a[i+1],w:a[i+2]});
    const raw=[];
    const cr=(p0,p1,p2,p3,t)=>{
      const t2=t*t, t3=t2*t;
      return .5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3);
    };
    for(let i=0;i<pts.length-1;i++){
      const p0=pts[max(0,i-1)], p1=pts[i], p2=pts[i+1], p3=pts[min(pts.length-1,i+2)];
      const segLen=max(2,round(hypot(p2.x-p1.x,p2.y-p1.y)*1.35));
      for(let j=0;j<(i===pts.length-2?segLen+1:segLen);j++){
        const t=j/segLen;
        raw.push({
          X:cr(p0.x,p1.x,p2.x,p3.x,t),
          Y:cr(p0.y,p1.y,p2.y,p3.y,t),
          d:max(.75,p1.w+(p2.w-p1.w)*t)
        });
      }
    }
    const steps=[];
    for(let i=0;i<raw.length;i++){
      const prev=raw[max(0,i-1)], next=raw[min(raw.length-1,i+1)];
      const tx=next.X-prev.X, ty=next.Y-prev.Y, tl=max(.001,hypot(tx,ty));
      const nx0=-ty/tl, ny0=tx/tl;
      const {X,Y,d}=raw[i];
      // Aim sun normal smoothly toward the setting sun at (558, 166).
      const sx=558-X, sy=166-Y, sl=max(1,hypot(sx,sy));
      const dotN=(nx0*sx+ny0*sy)/sl;
      const sign=dotN>=0?1:-1;
      steps.push({X,Y,d,nx:sign*nx0,ny:sign*ny0,sunAmt:abs(dotN)});
    }
    return steps;
  }
  function drawWood(c,r,limbList) {
    const allSteps=[];
    for(const l of limbList) for(const s of sampleLimb(l)) allSteps.push(s);
    // 1. Unified deep-plum silhouette across all limbs so forks fuse organically.
    for(const {X,Y,d} of allSteps) oval(c,round(X),round(Y),max(1,round(d)),max(1,round(d)),'#2b182c');
    // 2. Unified stepped bark planes (mid-plum -> warm mahogany -> ochre-bark).
    for(const {X,Y,d,nx,ny} of allSteps){
      if(d<1.3) continue;
      oval(c,round(X+nx*d*.15),round(Y+ny*d*.15),max(1,round(d*.78)),max(1,round(d*.78)),'#4c2638');
    }
    for(const {X,Y,d,nx,ny} of allSteps){
      if(d<2.1) continue;
      oval(c,round(X+nx*d*.34),round(Y+ny*d*.34),max(1,round(d*.5)),max(1,round(d*.5)),'#74383e');
    }
    for(const {X,Y,d,nx,ny} of allSteps){
      if(d<3.3) continue;
      oval(c,round(X+nx*d*.52),round(Y+ny*d*.52),max(1,round(d*.25)),max(1,round(d*.25)),'#a15242');
    }
    // 3. Broken warm sunset rim light & subtle longitudinal bark grain on thick trunk.
    allSteps.forEach(({X,Y,d,nx,ny,sunAmt},n)=>{
      if(d<1.15) return;
      if(sunAmt>.24 && (n%2===0 || d>4) && r.rand()<.72){
        const rx=round(X+nx*(d-.45)), ry=round(Y+ny*(d-.45));
        dot(c,rx,ry,d>5?'#f5ab62':'#e48b55',1);
        if(d>6 && n%6===0) dot(c,round(X+nx*(d-1.2)),round(Y+ny*(d-1.2)),'#ffd18b',1);
      }
      if(d>4.8 && n%5===0){
        const bx=round(X-nx*d*.22+r.R(-.8,.8)), by=round(Y-ny*d*.22);
        rect(c,bx,by,1,r.I(2,4),'#261428a8');
        if(r.rand()<.4) rect(c,bx+round(nx*2),by,1,2,'#b8634870');
      }
    });
  }

  // Two low flowering boughs continue the fork of the new tree. The join
  // sits behind the flowers, leaving clear sky around both bird silhouettes.
  {
    const r=createRng(126105);
    drawWood(tree,r,[
      [298,212,4.1,335,211,3.7,362,216,3.2,383,221,2.7,406,221,2.1,426,218,1.4,440,213,.9],
      [395,221,1.3,413,226,1.1,427,225,.75],
      [277,241,5.1,309,242,4.6,342,246,4.1,376,252,3.6,396,250,3,422,245,2.5],
      [382,251,2.1,399,256,1.6,416,265,.84]
    ]);
    const crabapple=gardenSprite('crabapple');
    tree.drawImage(crabapple,116,54);
    const bank=createRng(5892);
    for(let i=0;i<28;i++){
      const x=bank.I(139,306),y=round(364+.067*(x-182))+bank.I(-2,3);
      if(x<250)meadow(west,bank,x,y,bank.I(2,6),1);
      else rect(west,x,y,bank.I(1,5),1,bank.pick(['#f99879','#ffce99','#714140','#964a4b']));
    }
    for(const [x,y,w,h] of [
      [374,220,7,4],[439,213,5,4],[426,225,4,2],
      [345,246,9,5],[403,250,9,5],[418,266,7,5]
    ]) foliage(tree,r,x,y,w,h,pale,.47,true);
    tree.save();
    tree.globalCompositeOperation='source-atop';
    glow(tree,508,145,117,83,'#ffc16b48');
    tree.restore();

    // Pivot (420,245), landing (484,219).
    drawWood(twig,r,[
      [420,245,2.5,444,239,2.2,466,226,1.9,484,221,1.6,501,221,1.2,515,217,.8],
      [445,238,1.6,460,237,1.2,477,243,.8],
      [498,221,1.1,509,211,.8,519,210,.6]
    ]);
    for(const [x,y,w,h] of [[451,238,6,4],[476,242,6,4],[513,219,5,3],[518,210,5,4],[524,207,3,2]]){
      foliage(twig,r,x,y,w,h,pale,.62,true);
    }
  }
  const shore=paintGardenWaterline(west,westFoot,eastLand,lake);
  return {sky,hills:raisedHills,city,court,lake,shore,eastLand,eastBed,west,westFoot,tree,twig,front,willow,willowParts,willowPlanes,hall,bridge,bridgeParts,wallTrees,shrubs,eastShrubs,pavilionBushes,plants};
}
