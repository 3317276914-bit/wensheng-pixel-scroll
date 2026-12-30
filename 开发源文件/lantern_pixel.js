'use strict';
// 卷四保留 960 × 540 的折线和点击坐标。把每个物件的两端落到同一张网格上，避免接缝累积误差。
const LA_PIXEL_WIDTH=704, LA_PIXEL_HEIGHT=396, LA_GRID=LA_PIXEL_WIDTH/960;
const LA_SKY_POSE=1.55;
function makeLanternPixels() {
  const k=LA_GRID;
  // 仅在首次进入卷四时建立各材质的亮度查找表，逐帧只投影事先着色的景片。
  const INK_COLORS={
    clay:'171327 23172b 321d30 422137 542635 6c3036 8b3e38 a54e3a c56443 da824c e89c5c f8bd6f fdd88b ffedaf fff3cb',
    bark:'19132a 26182c 341a33 452036 592a3e 703040 8b3d3c a24a39 bf5837 d16d3b e98d4c f7b756 fcd977 ffeb9f',
    leaf:'261736 3e1a39 54243f 6e2a41 833435 9c4033 b95125 d66b27 eb8e31 f6aa35 ffca4d ffdc69 ffea9a fff0bc',
    cloth:'211631 391732 531c32 701e30 912335 a62a35 c0363e d84b43 eb6547 f78853 ffa863 ffc379 ffdb90 ffedb3',
    fire:'221328 3c192e 5f2233 832c2b a9402a c65028 e66723 f78226 fe9f2c ffb439 ffce50 ffdf76 ffe892 fff4b3 fff9d9',
    ink:'0c1126 131630 1b1c38 282342 352d50 464063 585177 726886 95819a b9a4ae d3bfba ebdac2 fcefcb',
    blue:'11162f 191e3d 20284b 2a3561 334273 445685 5c719b 7288ad 9aa9c4 c6c9d5 e5e2cf fff3cc',
    jade:'10172a 122039 192e43 234458 325768 407581 5b9090 84aea5 abc7b7 d0dcc5 e4eacc',
    peony:'261930 421c39 5f2343 822949 9d3550 b44457 cf5568 e26974 ed8688 f49f92 f9b9a7 fbd2b9 fff2d6',
    warmStone:'1b192f 271f39 342740 422e48 53394f 654556 774e59 885c5f 9d6d64 b37f68 ca966f dcaa77 ecca8a ffe89c',
    coolStone:'13132c 201c34 2f263e 40314c 513e59 614966 76576d 8b6878 9f7b81 ae8b8c c69f94 e8c3ac ffeabd',
    stone:'121329 1c1c33 2b273e 37304b 413c58 534966 665974 7c6b80 947d8a af9695 c7afa4 e7c8aa f9eabb',
    moss:'111629 19202e 252f34 364138 4d5036 64612e 827531 a49642 cbb050 e4ca66 ffde85 ffebad'
  };
  const inkLuma=(r,g,b)=>r*.275+g*.57+b*.155;
  const inks={};
  for(const [key,str] of Object.entries(INK_COLORS)){
    const ramp=str.split(' ').map(hex=>{
      const rgb=parseColor('#'+hex);
      return [...rgb.slice(0,3),inkLuma(...rgb)];
    });
    inks[key]=Array.from({length:768},(_,i)=>{
      const y=i/3;
      let n=1;
      while(n<ramp.length-1&&ramp[n][3]<y)n++;
      const a=ramp[n-1],b=ramp[n];
      return [a,b,clamp((y-a[3])/(b[3]-a[3]))];
    });
  }
  // 银杏根部的花丛原先沿底图的斜卷边截断。在花丛和石前苔草各自的像素格内补画，
  // 让两片分别跟随银杏、湖石翻起，光色和纸边仍由对应景片统一处理。
  function undergrowth(cell,front){
    const palette=['#111629','#19202e','#233034','#344136','#4d5235','#66652e','#877833','#ad903e','#dba64f',
      '#512030','#843037','#ae402e','#d25e32','#ee8944','#ffc36a'];
    function stamp(x,y,rows,light=0,flip=false){
      rows.forEach((row,j)=>{
        for(let i=0;i<row.length;i++){
          if(row[i]==='.')continue;
          const n=parseInt(row[i],16);
          cell.fillStyle=palette[n<9?clamp(n+light,0,8):n];
          cell.fillRect(x+(flip?row.length-i-1:i),y+j,1,1);
        }
      });
    }
    const leaves=[
      '..45....6..',
      '..354..76..',
      '63.342553.4',
      '554.2342.64',
      '.3432223431',
      '..22312221.',
      '.431113432.',
      '53.210.242.',
      '3..10...2..'
    ];
    const spray=[
      '...56...',
      '.4.354.5',
      '36..2474',
      '.342232.',
      '65321233',
      '.3210.24',
      '..10....'
    ];
    const flowers=[
      '..cb.de..',
      'd.dc.ce.c',
      'bcbbadcdc',
      '.baedabb.',
      'cccbabbb9',
      'baacba.9.',
      '..ab.9...'
    ];
    if(front){
      stamp(0,8,spray,-1);
      stamp(7,9,spray,-2,true);
      stamp(22,9,spray,-1);
      return;
    }
    // 枝下暗面收进石后。第一列留透空，边缘由错开的叶尖勾出。
    stamp(4,27,[
      '...2222222222222',
      '.1223222222111222',
      '.2212332211122111',
      '11222221111221111',
      '11221112212111111',
      '.1112222211111111',
      '..112211120112111',
      '..112221121112111',
      '...11211111101111',
      '.2221110111121111',
      '.2121111122111111',
      '..112111111111111',
      '...11111101111111',
      '...1110110111111.',
      '....111111111111.',
      '....11111111111..',
      '.....1111110111..',
      '......11111111...',
      '......0111111....'
    ]);
    for(const [x,y,d,mirror] of [
      [5,23,-2,1],[1,26,-1,0],[9,26,0,1],[3,30,-2,1],
      [10,33,-1,0],[4,36,-1,1],[10,40,-2,1],[12,45,-2,0]
    ])stamp(x,y,leaves,d,mirror);
    stamp(3,20,spray,-1,true);
    stamp(1,28,spray,-1,true);
    stamp(0,26,['..52...','63213..','.320122','..11233','....11.']);
    stamp(8,21,flowers);
    stamp(2,25,['..cb..','ccdc.b','.bdecb','bbcab9','9.a99.']);
    stamp(10,32,['..c.b..','dbb.cd.','.bcdbbc','baaeba.','.9ba9..','..9....']);
    stamp(3,34,spray,-2);
    stamp(6,41,leaves,-1,true);
    stamp(5,38,['...6..','..bc.5','acdec4','.bab32','..931.']);
    stamp(9,47,spray,-1);
    stamp(7,51,['..43.5..','3321532.','.2143211','..221011','....1221']);
    stamp(8,52,spray,-2,true);
    stamp(13,56,leaves,-2);
    stamp(9,60,spray,-2);
    stamp(8,62,['..5..53.','.6433423','24121121','...11.00']);
  }
  function material(p,image){
    const x=laX(p.x0),y=laY(p.y0), x1=round(x*k),y1=round(y*k);
    const w=max(1,round((x+p.w*LA_K)*k)-x1),h=max(1,round((y+p.h*LA_KY)*k)-y1);
    const src=sheet(p.w,p.h);
    src.drawImage(image,0,0);
    const tex=src.getImageData(0,0,p.w,p.h).data;
    const cell=sheet(w,h),frame=cell.createImageData(w,h),out=frame.data;
    const distant=['山寺','云海','远山','花林'].includes(p.zone);
    const foliage=['crown','bough'].includes(p.name);
    const twig=p.name==='tree'||foliage;
    const stone=p.name==='ground';
    const led=p.light||p.hang;
    const rand=createRng(21+p.x0*113+p.y0*7+p.w*25);
    const xx=1/(k*LA_K),yy=1/(k*LA_KY);
    const mapx=i=>(x1+i-x*k)*xx,mapy=j=>(y1+j-y*k)*yy;
    // 表面最多取一格的足迹，明暗突变时优先选择主色。独立覆盖率保留纤细挂绳。
    const coverage=(p.hang||p.name.startsWith('cord')) ? .15 : foliage ? .35 : .41;
    const surf=new Float32Array(w*h*4), farTint=[62,68,114];
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const u=mapx(i+.5),v=mapy(j+.5);
      const l=max(0,u-.48*xx),r=min(p.w,u+.48*xx),a=max(0,v-.48*yy),b=min(p.h,v+.48*yy);
      let rr=0,gg=0,bb=0,total=0,weight=0,brighter=-1,brightest=0;
      for(let sy=floor(a);sy<b;sy++)for(let sx=floor(l);sx<r;sx++){
        const q=4*(sy*p.w+sx),alpha=tex[q+3]/255;
        if(!alpha)continue;
        const area=(min(r,sx+1)-max(l,sx))*(min(b,sy+1)-max(a,sy))*alpha;
        const d=(sx+.5-u)**2+(sy+.5-v)**2;
        const edge=area*(.26+1.95/(1+2.6*d));
        total+=area;weight+=edge;
        rr+=edge*tex[q];gg+=edge*tex[q+1];bb+=edge*tex[q+2];
        if(area>.28&&tex[q+1]>brighter){brighter=tex[q+1];brightest=q;}
      }
      if(!weight)continue;
      const index=4*(i+j*w);
      let alpha=total/(xx*yy*.9216);
      if(foliage)alpha+=(rand.rand()-.5)*.27;
      if(alpha<coverage&&!distant&&!(led&&brighter>150&&alpha>.16))continue;
      const f=foliage ? .16:led ? .08:.035;
      surf[index]=rr/weight*(1-f)+tex[brightest]*f;
      surf[index+1]=gg/weight*(1-f)+tex[brightest+1]*f;
      surf[index+2]=bb/weight*(1-f)+tex[brightest+2]*f;
      surf[index+3]=distant?smooth(alpha*1.25):1;
    }
    const shade=q=>inkLuma(surf[q],surf[q+1],surf[q+2]);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const m=(i+j*w)*4,alpha=surf[m+3];
      if(!alpha)continue;
      const X=x1+i,Y=y1+j;
      const r=surf[m],g=surf[m+1],b=surf[m+2];
      const lum=inkLuma(r,g,b);
      let av=0,n=0;
      if(i&&surf[m-1]){av+=shade(m-4);n++;}
      if(i+1<w&&surf[m+7]){av+=shade(m+4);n++;}
      if(j&&surf[m-4*w+3]){av+=shade(m-4*w);n++;}
      if(j+1<h&&surf[m+4*w+3]){av+=shade(m+4*w);n++;}
      const edge=clamp(lum-(n?av/n:lum),-50,50);
      const step=(BAYER4[(Y&3)*4+(X&3)]+.5)/16;
      const jitter=rand.rand()-.5;
      const leaf=foliage&&r>b*1.28&&r>86&&g>b*.9;
      let key='clay';
      if(stone){
        key=r-b>21?'warmStone':r-b>5?'coolStone':'stone';
      }else if(b>r*.96&&b>g*1.06)key=b>r*1.28?'blue':'ink';
      else if(b>r*1.05&&g>r*1.13)key='jade';
      else if(g>r*.95&&g>b*1.03)key='moss';
      else if(twig)key=leaf?'leaf':'bark';
      else if(led&&r>1.06*b&&g>b*.95)key='fire';
      else if((b>g*1.02&&r>b*1.18)||(p.zone==='花林'&&r>g*1.14))key='peony';
      else if(r>1.7*g&&g<1.52*b&&r>91)key='cloth';
      else if(r-b<31&&g>b*.83)key='coolStone';
      const branchNoise=leaf?jitter*23+sin(i*.9+j*1.17)*3:twig?jitter*8:0;
      const depth=distant ? .8:stone ? .95:led?1:.915;
      let target=lum*depth+edge*(stone ? .42:distant ? .31:.56)+branchNoise;
      if(!stone&&!led&&target>154)target=154+(target-154)*.84;
      if(key==='leaf')target-=8;
      if(key==='fire')target=min(243,target+4);
      if(distant)target+=9;
      if(stone){
        // 石缝保持暗部实色，灯的漫反射向两侧化开。
        const u=X/k,v=Y/k;
        const light=(.94-.12*smooth((v-358)/62))*smooth((v-328)/16);
        target+=5+jitter*4-light*max(0,target-91)*.38;
        if(target<85&&edge<-6)target-=5;
        if(r-b<38&&target>100)key='coolStone';
      }
      const [lo,hi,f]=inks[key][clamp(round(target*3),0,767)];
      const threshold=.5+(step-.5)*(stone ? .4:leaf ? .54:distant ? .38:.24)+jitter*.13;
      const col=f>threshold?hi:lo;
      const tint=led ? .09:twig ? .06:stone ? .19:.16;
      for(let ch=0;ch<3;ch++){
        let value=col[ch]*(1-tint)+surf[m+ch]*tint;
        if(distant)value=value*.86+farTint[ch]*.14;
        out[m+ch]=value;
      }
      out[m+3]=255*alpha;
    }
    // 非对称的扇叶向光展开，每撮叶片有暗根和一两点受光边。
    if(foliage){
      const list=inks.leaf;
      for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
        const q=4*(i+w*j);
        if(out[q]<132||out[q+1]<57||out[q+2]>94||rand.rand()>.165)continue;
        const face=rand.rand()>.45?1:-1;
        const top=rand.rand()>.26?-1:1;
        const Y=inkLuma(out[q],out[q+1],out[q+2]);
        const put=(u,v,d)=>{
          if(u<0||u>=w||v<0||v>=h)return;
          const k=4*(u+v*w),ink=list[clamp(round((Y+d)*3),0,767)][1];
          for(let ch=0;ch<3;ch++)out[k+ch]=ink[ch];out[k+3]=255;
        };
        put(i,j+1,-45);put(i+face,j,rand.R(-8,22));
        put(i,j+top,rand.R(-10,34));
        if(rand.rand()<.27)put(i+2*face,j+top,rand.R(8,42));
      }
    }
    cell.putImageData(frame,0,0);
    if(p.name==='garden'||p.name==='moss')undergrowth(cell,p.name==='moss');
    return {lit:cell.canvas,box:[x1/k,y1/k,w/k,h/k]};
  }

  // 五谷丰登在灯罩的原生网格逐点排字。
  const sealType=[
   ['...........', '.#########.', '....##.....', '....##.....', '..#######..',
    '...##..##..', '...##..##..', '...#...##..', '..##...##..', '###########', '...........'],
   ['...#...#...', '..##...##..', '.#...#...#.', '....###....', '..##...##..',
    '##.......##', '..#######..', '..#.....#..', '..#.....#..', '..#######..', '..#.....#..'],
   ['.....#.....', '.....#.....', '.#########.', '.....#.....', '.....#.....',
    '..#######..', '.....#.....', '.....#.....', '###########', '.....#.....', '.....#.....'],
   ['.###.#..#..', '...#..##..#', '#.#....###.', '.#.#####.#.', '#.........#',
    '..#######..', '..#.....#..', '..#######..', '...#...#...', '.#########.', '...........']
  ];
  const seals=sealType.map(rows=>{
    const c=sheet(12,12);
    for(const [dx,dy,col] of [[1,0,'#be451562'],[0,1,'#cb461432'],[0,0,'#9f2318']])
      for(let y=0;y<11;y++)for(let x=0;x<11;x++)
        if(rows[y][x]==='#')rect(c,x+dx,y+dy,1,1,col);
    return c.canvas;
  });
  function seal(c,i,level){
    const l=LANTERN_WORDS[i];
    c.save();
    c.scale(1/k,1/k);
    c.globalAlpha*=.44+.56*level;
    c.drawImage(seals[i],round(l.x*k)-5,round(l.y*k)-6);
    c.restore();
  }
  function light(c,l,level){
    c.save();
    c.scale(1/k,1/k);
    c.globalCompositeOperation='screen';
    c.globalAlpha*=.36+.64*level;
    pixelGlow(c,k*l.x,k*l.y,k*l.r*1.6,k*l.r*1.58,'#f8862339',9,2.45);
    pixelGlow(c,k*l.x,k*l.y,k*l.r*.93,k*l.r*.95,'#ffac3248',8,1.6);
    c.restore();
  }
  return {material,seal,light};
}
