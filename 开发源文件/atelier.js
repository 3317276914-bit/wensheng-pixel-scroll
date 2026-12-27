'use strict';

// 锦馆里反复出现的小物件。侧面、折页和织物在三维坐标里落笔，
// 枝叶的轮廓用屏幕像素刻画，同时保留每一片叶子在家具前后的深度。
function createAtelier(engine,space,kit){
  const {pick,view,face,cube,up,right,left,bar,ball,spot,lathe,shade,shine,marker,sample}=space;
  const {mix,tone}=engine;
  const {palette,frame}=kit;
  const {walnut,ink,brass,honey,oak,jade}=palette;
  const pages=[0xffedc7,0xb98e70,0xd5a77b],pottery=[0xf9ecd2,0x9a7164,0xcd9f84];
  const cloth=[0x8e3c35,0x406669,0x223d5a,0xc38046,0x949b67,0xcaa57a,0x825455,0x845539];
  const binding=(face)=>[tone(face,.25),tone(face,-.1),face];
  function bound(x,y,z,w,d,col,mark=false){
    cube(x,y,z,w,d,.85,binding(col));
    cube(x+.25,y+.25,z+.7,w-.55,d-.65,1.45,pages);
    cube(x,y,z+2,w,d,.75,binding(col));
    cube(x-.15,y,z,.95,d,2.6,col);
    if(mark){
      up(x+2,y+2,z+2.83,w*.37,d*.18,0xffe7b6);
      for(let a=0;a<4;a++)spot(x+1,y+1+a*(d-2)/4,z+2.83,0xd0ab79);
    }
  }
  function albums(x,y,z,n=3,w=12){
    shade(x,y,z,w,9,3,.35);
    for(let i=0;i<n;i++){
      const color=cloth[(round(x*y)+3*i)%cloth.length];
      bound(x+(i%2)*.86,y-i*.46,z+i*2.82,w,9,color,i===n-1);
    }
  }
  function bookcase(axis,u,v,z,width,height,shelves=2){
    const {timber:T,surface:F,xyz}=frame(axis);
    const rand=createRng(round(u*7+v*3+width));
    const interval=(height-3)/shelves;
    T(u,v,z,2,width,height,ink);
    for(const side of [v,v+width-2])T(u,side,z,14,2,height,walnut);
    for(let i=0;i<shelves;i++){
      const bottom=z+1+i*interval;
      T(u,v,bottom,14,width,2,walnut);
      T(u+14,v,bottom+1.72,.35,width,.45,oak);
      let q=v+2;
      while(q<v+width-4){
        const h=interval-rand.R(3.5,7),w=min(rand.R(2.1,4.5),v+width-2-q);
        if(w<1.1)break;
        const d=rand.R(10.6,13.2);
        const color=rand.pick(cloth),label=rand.I(0,3);
        T(u+2,q,bottom+2,d-2,w,h,[tone(color,.25),color,color]);
        T(u+3,q+.45,bottom+h+2,d-4,w-.83,.16,pages);
        F(u+d+.13,q,bottom+2,w,h,(a,b)=>{
          if(a<.19)return tone(color,-.34);
          if((label!==2&&b>.73&&b<.81)||(label===3&&b>.22&&b<.29))return 0xe0b676;
          return label===2&&b>.3&&b<.69&&a>.36&&a<.8?0xe6bc89:color;
        });
        q+=w+.24;
        if(rand.rand()<.09)q+=2;
      }
    }
    T(u-1,v-.8,z+height-2,16,width+1.6,2.5,oak);
    const pos=xyz(u,v,z);
    shade(...pos,axis==='west'?14:width,axis==='west'?width:14,6,.67);
  }
  function ledger(x,y,z){
    cube(x,y,z,19,15,1.5,binding(0x854638));
    for(const a of [-1,1]){
      const origin=x+9.5;
      face([origin,y+.7,z+1.8],[a*8.7,0,1.25],[0,13.6,0],(s,t)=>{
        if(s<.1)return 0xc28d61;
        if(a>0&&s+t>1.59)return s+t>1.72?0xfff0bd:0xd99965;
        if(s>.2&&s<.83&&t>.16&&t<.78){
          if(a>0&&s>.52&&t<.55)return t<.27?0x44766f:t<.39?0xd7914a:0xa93e37;
          if(floor(t*14)%3===0)return 0xb4825c;
        }
        return s>.94||t>.91?0xf6d094:0xffefc7;
      },1);
      bar([origin+a*8.6,y+1,z+2.6],[origin+a*8.6,y+14,z+2.6],0xf4c582);
    }
    // 一枚夹在书脊里的银杏叶。叶片盖住纸，细柄从合页中垂出。
    bar([x+9.5,y+6,z+2.4],[x+10.4,y+18,z+1.1],0x9b4423);
    face([x+4,y+2,z+3.96],[6,0,-.65],[1.4,6,-.43],(a,b)=>{
      const d=abs(2*a-1);
      if(d>1-b*.86||b<.21*d*d||(d<.16&&b<.22))return null;
      return d<.12||b>.83?0x9d5325:d>.69||b<.19?0xcb6a18:0xf29d21;
    });
    bar([x+9.8,y+14.6,z+2],[x+10.8,y+18,z+1.4],0xad3225,2);
  }
  // A woven border has two hem lines and a broken twill in the narrower band.
  function mat(x,y,z,w,d,warp,weft,fringe=false){
    const knot=mix(weft,warp,.39);
    up(x,y,z+.15,w,d,(a,b)=>{
      const s=a*w,t=b*d,e=min(s,t,w-s,d-t);
      const pick=(floor(2*s)+floor(1.5*t))%5;
      if(e<1||e>5&&e<6)return pick===1?knot:weft;
      if(e<4.8)return abs(e-2.8)+abs((s+t)%6-3)*.7<1.35?knot:tone(warp,-.25);
      if(e<8&&floor(s+t)%8<2)return knot;
      const v=abs(s%14-7)+abs(t%14-7);
      const thread=(floor(s)+floor(t*2))%4===1?.058:pick===2?-.063:-.008;
      return tone(v>5.2&&v<6.7?mix(warp,knot,.29):v<1.35?mix(warp,knot,.34):warp,thread);
    });
    if(fringe){
      // 经线成小束收口，散开的线头只落在毯子两端。
      for(const end of [-1,1])for(let i=1;i<w-1;i+=2){
        const v=end<0?y:y+d,l=1.65+.71*cos(i*5.1)+.35*sin(i);
        const thread=mix(knot,weft,.25+.23*sin(9*i));
        bar([x+i,v,z+.21],[x+i+.46*sin(i*.67),v+end*l,z+.11],thread);
      }
    }
  }
  function pad(x,y,z,w,d,h,color){
    const fill=typeof color==='number'?color:color[0];
    const top=(a,b)=>{
      const l=min(w*a,w*(1-a),d*b,d*(1-b));
      if(l<.84)return tone(fill,-.13);
      if(l<1.85)return tone(fill,.25);
      const tuck=sin(a*31+b*17)*clamp(1-l/4);
      const t=.02+.17*cos((a-.5)*PI)*cos((b-.5)*PI)+tuck*.08;
      return tone(fill,t);
    };
    cube(x+1,y+1,z,w-2,d-2,h-1,binding(fill));
    function edge(a,b){
      const roundness=sin(b*PI)*.19-.19-.15*(1-b);
      const corner=clamp(1-min(a,1-a)*13);
      const fold=.081*sin(a*42+b*3)*corner;
      return tone(fill,roundness-.16*corner+fold);
    }
    cube(x,y,z+1,w,d,h-2,[top,edge,(a,b)=>tone(edge(a,b),.09)]);
    cube(x+.8,y+.8,z+h-1,w-1.6,d-1.6,1,[top,fill,tone(fill,.14)]);
  }
  function pillow(x,y,z,w,col,pattern=0,tilt=0){
    const lift=max(0,-tilt)*.81-1;
    // 两片枕面共用一圈滚边，四角收褶，枕心朝外鼓起。
    const shape=(a,b,back)=>{
      const u=a*2-1,v=b*2-1,corner=abs(u*v);
      const l=(abs(u)**3.4+abs(v)**3.4)**.294;
      if(l>1.013+corner**4*.13)return null;
      if(back)return tone(col,-.24+.23*v);
      if(l>.91)return tone(col,-.27+.19*v);
      if(l>.815)return mix(col,0xffdda1,.55+.29*v);
      const fold=corner*clamp(1-abs(abs(u)-abs(v))*6);
      const light=.07+.155*v+.08*u+.115*(1-l)-.24*l**4-.47*fold;
      const diamond=abs(u)+abs(v);
      const petal=abs(hypot(abs(u)-.23,abs(v)-.23)-.18)<.089;
      if(pattern===2&&petal||pattern===1&&abs(diamond-.49)<.095)return tone(0xf7cb82,light);
      if(pattern&&l<.128)return 0xe89b50;
      return tone(col,light);
    };
    for(const back of [true,false]){
      face([x+(back?4.8:8),y,z+lift+(back?.9:0)],[0,w,tilt*.81],[-4.7,-tilt,w*.9],
        (a,b)=>shape(a,b,back),4);
    }
  }
  function tableLamp(x,y,z,h,r,on=true){
    shade(x-3,y-3,z,6,6,5,.51);
    lathe(x,y,z,[0,4,1.5,4,2.4,2.2],[0x6b473d,0xb58250,0xfbc675]);
    bar([x,y,z+2],[x,y,z+h],0x915837,2);
    bar([x,y,z+2],[x,y,z+h],0xffbc63);
    const glow=on?0xffe39a:0xb88a6e;
    const stripe=(f,z)=>{
      const pleat=.058*(1+cos(22*f+.08*z));
      return mix(glow,0xb15b32,pleat+.25*f*f+.09*z/r);
    };
    space.emit(on?1:-1);
    lathe(x,y,z+h,[0,r,.8,r+.3,r*1.38,r*.64,r*1.55,r*.64],
      [0xaa6738,stripe,0xca8852,on?0xffeca4:0xc59373]);
    space.emit();
    if(on){
      shine(x,y,z+h+r*.48,r*15.6,1.12,'shade',r);
      marker('light',x,y,z+h+r*.42,round(1.6*r));
    }
  }
  function ceramic(x,y,z,r,c=0xf9deb0){
    lathe(x,y,z,[0,.69*r,1,.76*r,r*1.1,r,r*1.28,r],
      [tone(c,-.32),c,tone(c,.31),0x9e4c28],
      (f,h,col)=>h>1&&abs(f+.48)<.18?mix(col,0xe2ffff,.7):col);
    shade(x-r*.7,y-r*.7,z,r*1.4,r*1.4,3,.47);
    spot(x+.4,y+.2,z+r*1.6,0xffcd87);
  }
  function tea(x,y,z){
    up(x,y,z+.1,19,13,0x844236);
    up(x+.7,y+.7,z+.2,17.5,11.5,0xaa6845);
    lathe(x+6,y+6,z+.3,[0,3,2,4.3,5.5,4,7,2.5,8,3],
      [0x275359,0x53857e,0x9cba9b,0x415652,0xbecead],
      (f,h,col)=>abs(f+.52)<.17&&h>1.6&&h<6?mix(col,0xe2fff4,.62):col);
    ball(x+6,y+6,z+9.5,1.4,1.3,0x3e5e54);
    bar([x+8,y+7,z+4],[x+13,y+7,z+7],0x8cad90,2);
    bar([x+3,y+8,z+3],[x+2,y+9,z+7],0x9bb799);
    bar([x+2,y+9,z+7],[x+5,y+8,z+8],0xbcc9a3);
    ceramic(x+15,y+8,z+.4,2.8);
    up(x+12.9,y+5.9,z+4.15,4.2,4.2,(u,v)=>(u-.5)**2+(v-.5)**2<.25?0xae4f23:null);
    spot(x+14,y+8,z+4.3,0xffcb6d);marker('steam',x+15,y+8,z+4.5);
  }
  // The leaf midrib bends before the tip falls. Upper and lower halves catch
  // different light. Tracing both halves keeps the spray legible at native scale.
  const foliage=[
    [0x202f36,0x2e5244,0x53774d,0x82a052,0xc0c06f],
    [0x1b3441,0x26524c,0x337068,0x589470,0xa0be84],
    [0x292b39,0x3a4745,0x667352,0x989950,0xc7bd58],
    [0x25233b,0x42364c,0x6f5657,0xb17151,0xe2a466]
  ];
  const petals=[
    [0x9a4144,0xe88161,0xffc381],[0x73567a,0xb387bb,0xf2c6d6],
    [0x975627,0xf6aa44,0xffe67c],[0x92685c,0xfad5b0,0xfff2d8]
  ];
  function leaf(x,y,h,dx,dy,bend,width,palette,tint){
    const length=Math.ceil(max(2,hypot(dx,dy)*1.4));
    for(let i=0;i<=length;i++){
      const f=i/length,u=x+dx*f,v=y+dy*f-bend*sin(f*PI);
      const thick=round(width*pow(sin(f*PI),.7));
      const z=h-(v-y)*.65+f*.12;
      const vertical=abs(dx)<abs(dy)*.7;
      for(let k=-thick;k<=thick;k++){
        let col=palette[k<0?3:k===0?2:1];
        if(-k===thick&&tint>.58)col=palette[4];
        if(thick>1&&k===thick)col=palette[0];
        sample(vertical?u+k:u,vertical?v:v+k,z-k*.24,mix(col,palette[0],.46*(1-tint)),4);
      }
    }
  }
  function flower(x,y,h,shade,r=2){
    const cs=petals[shade];
    for(let i=0;i<5;i++){
      const a=i*tau/5;
      const u=x+r*cos(a),v=y+r*.89*sin(a);
      sample(u,v+1,h,cs[0],4);sample(u,v,h+.1,cs[1],4);
      if(r>1.28)sample(u+1,v,h+.15,cs[i>1?2:1],4);
    }
    sample(x,y,h+.5,0xffd676,4);
  }
  function sprig(u,v,z,k=1,type=0,flowers=-1){
    const [x,y]=view(u,v,z),rng=createRng(round(751*u+17*v+z*47)),palette=foliage[type];
    const n=round(7+k*6);
    for(let i=0;i<n;i++){
      const a=2*PI*(i*.618);
      const f=i/n;
      const dx=k*(5+7*f)*cos(a),dy=-k*(15-11*f)+sin(a)*2;
      const h=z-dy*.58;
      bar([u,v,z],[u+dx*.5+dy*.42,v-dx*.5+dy*.42,h],palette[1]);
      const factor=rng.R(.65,1.27)*k;
      leaf(x+dx,y+dy,h+.25,(dx>0?1:-1)*factor*(6+f*4),factor*(f*12-6),3*factor,1.6*factor,palette,rng.rand());
    }
    if(flowers>=0)for(let j=0;j<7;j++){
      const dx=rng.gaussian()*8*k,dy=rng.I(13,24)*k;
      bar([u,v,z],[u+dx*.5-dy*.25,v-dx*.5-dy*.25,z+dy*.75],palette[1]);
      flower(x+dx,y-dy,z+dy*.75+1,flowers,rng.R(.9,2)*min(1.1,k));
    }
  }
  function plant(u,v,z,k=1,type=0,flowers=-1,ceramicColor=0xd18359){
    const r=5.5*k,clay=ceramicColor;
    shade(u-r*.64,v-r*.64,z,r*1.3,r*1.3,5,.57);
    lathe(u,v,z,[0,.69*r,.25*r,.73*r,1.43*r,r,1.65*r,1.11*r,1.9*r,1.08*r],
      [tone(clay,-.3),clay,tone(clay,-.26),tone(clay,.19),0x37252d]);
    sprig(u,v,z+r*1.8,k,type,flowers);
  }
  function trailing(u,v,z,height,kind=0){
    const rng=createRng(round(u*7+v*565)),[x,y]=view(u,v,z),palette=foliage[kind];
    for(let i=0;i<3;i++){
      const n=round(height*rng.R(.58,1));
      for(let j=0;j<n;j++){
        const dx=round(2.7*sin(j*.27+i*4)+(i-1)*3.4);
        sample(x+dx,y+j,z-j+.8,palette[1],4);
        if(j%4===1)leaf(x+dx,y+j,z-j+1.1,(j%8>4?1:-1)*rng.I(3,5),3,1.3,1.3,palette,rng.rand());
      }
    }
  }
  // 芭蕉、蕨叶和垂藤。植物用与摆件相同的深度采样，叶尖可垂过盆沿。
  const leafColors=[
    [0x214438,0x347051,0x589754,0x96c858,0xd7e77d],
    [0x153c40,0x216757,0x368e68,0x74b971,0xb9de83],
    [0x364b32,0x537b36,0x83ad41,0xbdd65b,0xf0e787]
  ];
  // 室内取展馆灯光。露台不经过室内光照，叶色直接随五种天光变化。
  let greens=leafColors;
  function openAir(mood,draw){
    const sky=[0x7b4b44,0x162548,0x2e5160,0xffe395,0x45577f][mood];
    const haze=[.14,.49,.26,.06,.37][mood];
    greens=leafColors.map(p=>p.map(c=>mix(c,sky,haze)));
    space.expose(3);
    draw();
    space.expose();
    greens=leafColors;
  }
  // 从叶柄沿弯曲的中脉展开两面，叶脉迎光，翻卷的叶背压暗。
  function blade(x,y,h,dx,dy,arch,width,p,light){
    const n=Math.ceil((hypot(dx,dy)+arch*2)*1.7),s=dx<0?-1:1;
    for(let j=0;j<=n;j++){
      const t=j/n,sag=4*arch*t*(1-t),rise=dy*t-sag;
      const a=x+dx*t,b=y+rise,vy=dy+4*arch*(2*t-1);
      const norm=max(1,hypot(dx,vy)),ux=-s*vy/norm,uy=abs(dx)/norm;
      const w=width*(sin(t*PI)**.72)*(.86+.28*t);
      const fold=w>2.2&&t>.36&&(j%9<2);
      for(let k=-floor(w);k<=floor(w);k++){
        const upper=k<0;
        const c=k===0?mix(p[2],p[4],.45*light):
          upper?mix(p[2],p[3],light):mix(p[0],p[2],.21+.5*light);
        const lit=fold&&abs(k)>.48*w?mix(c,p[1],.37):c;
        const off=rise+k*uy;
        sample(a+k*ux,b+k*uy,h-off+t*.38,lit,upper?1:4);
      }
    }
  }
  function banana(u,v,z,k,clay){
    const r=7.6*k,cap=z+2.05*r,[x,y]=view(u,v,cap);
    shade(u-r*.86,v-r*.86,z,r*1.72,r*1.72,7,.6);
    lathe(u,v,z,[0,r*.64,1.7,r*.72,r*.56,r*.96,r*1.46,r,r*1.8,r*.86,r*1.87,r*.97,r*2.05,r*.99],
      [tone(clay,-.24),clay,tone(clay,.12),clay,0xf2c080,tone(clay,.3),0x392933],
      (f,h,c)=>h<r*1.5&&h>r*.42?tone(c,.07*cos(f*23)):c);
    // 蕉叶向西窗倾斜。每片分别指定柄端、弯折处、叶尖、宽度、受光和卷边。
    const leaves=[
      [ 3,21,  5,50, 14,55,3.6,.34,0],
      [-6,26,-16,48,-26,44,5.1,.57,.72],
      [ 6,18, 17,42, 24,34,5.5,.21,.58],
      [-2,18, -8,37, -8,49,2.9,.92,0],
      [-9,15,-20,32,-31,21,5.2,.67,.66],
      [ 2,13, 11,29, 20,22,4.7,.32,0],
      [-6,10,-18,20,-19, 6,4.0,.54,.43],
      [ 3, 7, 15,17, 16, 2,4.1,.19,.76]
    ];
    leaves.forEach(([a,b,c,d,e,f,w,lit,split],i)=>{
      const depth=cap+1+i*.62,dir=e>a?1:-1;
      const p=greens[i%3===1?0:1];
      for(let j=0;j<=b*2;j++){
        const t=j/(2*b),sx=x+k*a*t*(.26+.74*t),up=k*b*t;
        sample(sx,y-up,depth+up,p[1],4);
        if(j<b*1.8)sample(sx-1,y-up,depth+up,mix(p[2],p[3],lit*.65),4);
      }
      for(let j=0;j<=80;j++){
        const t=j/80,s=1-t;
        const dx=k*(s*s*a+2*s*t*c+t*t*e),dy=-k*(s*s*b+2*s*t*d+t*t*f);
        const du=(c-a)*s+(e-c)*t,dv=(b-d)*s+(d-f)*t;
        const length=hypot(du,dv),nx=-dv/length*dir,ny=du/length*dir;
        const span=k*w*pow(sin(PI*t),.76)*(1.14-.24*t);
        for(let h=-span;h<=span;h+=.5){
          const q=span>.1?h/span:0,fold=t-.09*abs(q);
          if(split&&q>.36&&abs(fold-split)<.024*q)continue;
          const upper=h<0,off=dy+h*ny;
          const glint=lit*(.46+.34*t)+.073*cos(40*fold+i);
          let col=upper?mix(p[1],p[3],.29+glint):mix(p[0],p[2],.29+glint*.77);
          if(abs(h)<.43)col=mix(p[2],p[4],.41*lit);
          if(q<-.85&&t<.7)col=mix(col,p[4],lit*.38);
          sample(x+dx+nx*h,y+off,depth-off+.5+t,col,upper?1:4);
        }
        if(t>.12&&t<.82)sample(x+dx,y+dy,depth-dy+1.87+t,mix(p[2],p[4],.34*lit),4);
      }
        // 动的是叶脉末端的薄尖。沿二次曲线的切向继续画，叶片和枝柄留在原本的深度。
        if(i===0||i===1||i===4||i===5){
          const len=hypot(e-c,d-f);
          space.sockets.push({kind:'leaf',x:round(x+e*k),y:round(y-f*k),dx:(e-c)/len,dy:(d-f)/len});
        }
    });
    fern(u+.6,v+2,cap,.57,1);
  }
  function fern(u,v,z,k=1,kind=0){
    const [x,y]=view(u,v,z),p=greens[kind],rng=createRng(round(u*283+v*7));
    const start=rng.R(0,tau);
    for(let j=0;j<11;j++){
      const a=start+j*2.4,f=k*rng.R(.76,1.08);
      const dx=cos(a)*(10+6*j/11)*f,dy=(sin(a)*6-8+j*.85)*f;
      blade(x,y,z+1+j*.32,dx,dy,(4.5+abs(dx)*.18)*f,1.7*f,p,rng.R(.25,1));
    }
  }
  // 梅根下的矮苔顺着花池的台面起伏，蕨羽只从石缝中抽出。
  function mossBed(u,v,z,w,d,snow){
    const rng=createRng(5413),p=greens[0];
    up(u,v,z,w,d,(a,b,x,y)=>{
      const drift=.29*sin(b*11+a*5)+.19*cos(b*22-a*7)+.13*sin(x*.48+y*.68);
      const light=drift+.33+.18*(1-a)+rng.R(-.09,.09);
      if(light<.17)return 0x493033;
      if(snow&&light>.66)return mix(0x9baec6,0xe3edf5,light*.8);
      return mix(p[0],p[2],light*.83);
    });
    for(const [a,b,r] of [[6,8,4],[10,11,3],[12,29,2],[5,35,2],[15,7,1.5]]){
      ball(u+a,v+b,z+.52*r,r*1.25,r*.76,(i,j)=>{
        const c=snow&&j<0?0xd8e6ef:mix(0x38313a,0x958478,.56-(i+j*1.8)/r*.36);
        return j<0&&rng.rand()<.3?mix(c,p[1],.53):c;
      });
    }
    for(const [a,b,size] of [[5,4,1.06],[13,14,.68],[5,37,.63]]){
      const [x,y]=view(u+a,v+b,z);
      for(let j=0;j<7;j++){
        const dx=size*(j-3)*4.3,dy=size*rng.R(8,17)*(1-abs(j-3)*.26);
        const color=greens[j%3===0?1:0],length=Math.ceil(hypot(dx,dy)*1.55);
        for(let l=0;l<=length;l++){
          const t=l/length,x1=x+dx*t,y1=y-dy*t-size*5*sin(t*PI);
          const h=z+y-y1+.75+j*.5;
          sample(x1,y1,h,color[1],4);
          if(l<3||l%3!==1)continue;
          const width=(1-t*.8)*size*3.7;
          for(const s of [-1,1]){
            const side=s*width;
            const vx=dx*.12+side*.65,vy=-1+side*dx*.062;
            blade(x1,y1,h+.3,vx,vy,.46,1.03,color,rng.R(.23,.8));
          }
        }
      }
    }
    if(!snow)for(const [a,b] of [[17,23],[16,24],[12,36],[8,15],[10,17]]){
      spot(u+a,v+b,z+.7,0xdd8b82);
    }
  }
  // 铜钱草从中心向外铺开。圆叶带浅缺口，前排压低，叶缘留一线透光。
  function pennywort(u,v,z,k=1,kind=0){
    const [x,y]=view(u,v,z),rng=createRng(round(u*41+v*77+z)),start=rng.R(0,tau);
    for(let j=0;j<18;j++){
      const a=start+j*2.4,f=rng.R(.68,1.16)*k;
      const dx=round(cos(a)*(3+9*j/17)*f),dy=round((4*sin(a)-11+j*.58)*f);
      const p=greens[j%5?kind:(kind+1)%3],r=max(2,round(4.2*f));
      const depth=z+1+j*.29,tilt=round(sin(a)*r*.51);
      for(let q=0;q<=12;q++){
        const t=q/12;
        sample(x+dx*t*t,y+dy*t,depth-dy*t,p[1],4);
      }
      for(let l=-r;l<=r;l++)for(let i=-r;i<=r;i++){
        const d=(l*1.32)**2+i*i;
        if(d>r*r+.5||i===tilt&&l>0)continue;
        const vein=abs(i+tilt*l/r)<.45;
        const face=l+.42*i<0?(d>r*r*.51&&j%3===1?4:3):l<=0?2:1;
        const c=mix(p[face],p[vein?3:1],.25+.18*cos(a));
        sample(x+dx+i,y+dy+l,depth-dy-l+.65,c,l<0?1:4);
      }
    }
  }
  // 心形小叶从盆沿向下舒展，长藤的末端逐渐疏开。
  function ivy(u,v,z,drop,kind=0,edge=0){
    const [x,y]=view(u,v,z),rng=createRng(round(u*297+v*53)),p=greens[kind];
    // 越过柜角时保持藤在侧立面前，避免被木板的深度截断。
    const hang=(dx,dy,lift,c)=>sample(x+dx,y+dy,z-dy+lift+dx*edge*.5,c,4);
    const leaves=[['.12.2.','133343','123332','.1222.','..12..','..1...'],
      ['.2.3.','12343','1232.','.12..','.1...']];
    const lean=rng.rand()<.5?-1:1;
    for(const dir of [-lean,lean,0]){
      const len=round(drop*(dir===0?1:dir===lean?.32:.57)),phase=rng.R(0,tau);
      const stem=j=>dir*(2+min(5,j*.58))+sin(phase+j*.26)*1.63+(dir?0:lean*j*.18);
      let sign=dir||1;
      let next=0;
      for(let j=0;j<=len;j++){
        const a=stem(j);
        hang(a,j,1.8,p[1]);
        if(j<next&&j!==len)continue;
        next=j+(j>len*.55?6:rng.I(3,4));
        sign=-sign;
        const leaf=leaves[+(j>len*.61||rng.rand()<.3)],light=rng.R(.06,.37);
        for(let l=0;l<leaf.length;l++)for(let i=0;i<leaf[l].length;i++){
          const shade=leaf[l][i];
          if(shade!=='.')hang(a+sign*i,j+l-1,2.8,mix(p[shade],p[0],light));
        }
      }
    }
  }
  function floorVase(u,v,z,k,col,flowers){
    const r=4.7*k;
    lathe(u,v,z,[0,r*.71,2*k,r,10*k,r*1.15,16*k,r*.44,18*k,r*.49],
      [tone(col,-.33),col,tone(col,.1),tone(col,.33),0x492934]);
    shade(u-r,v-r,z,2*r,2*r,5,.42);
    sprig(u,v,z+18*k,k*.83,1,flowers);
  }
  function spool(u,v,z,r,h,col){
    lathe(u,v,z,[0,r,1,r,1.5,r*.81,h-2,r*.81,h-1,r,h,r],
      [0x895335,0xe1ac70,(f,j)=>tone(col,j%2<.75?.08:-.07),0xa87544,0xf6c383,0xf3c686]);
    spot(u,v,z+h+.4,0x75482f,2);
    shade(u-r*.8,v-r*.8,z,1.6*r,1.6*r,3,.48);
  }
  function basket(x,y,z,r=8){
    shade(x-r*.8,y-r*.8,z,1.6*r,1.6*r,6,.64);
    lathe(x,y,z,[0,r*.75,1,r*.82,r*.95,r,r*1.23,r*1.06],
      [0x7f422f,0xba7948,0xd79454,0x613332],
      (f,h,c)=>tone(c,(floor((f+.91)*13)+floor(h/1.6))%2?.08:-.22));
    for(let i=0;i<4;i++){
      const a=i*PI*.5,c=[0xf2be62,0x508480,0xd66b4c,0xd7bda0][i];
      ball(x+cos(a)*r*.53,y+sin(a)*r*.53,z+r*1.45,round(r*.52),round(r*.48),
        (u,v)=>tone(c,-.06*v-.04*u+((u+v*2)%4===0?.11:0)));
    }
  }
  return {books:bookcase,bound,albums,ledger,mat,pad,pillow,tableLamp,ceramic,tea,
    plant,sprig,trailing,banana,fern,mossBed,pennywort,ivy,openAir,floorVase,spool,basket};
}
