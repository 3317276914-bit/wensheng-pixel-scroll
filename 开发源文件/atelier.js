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
        if(s<.1)return 0xe1b87e;
        if(s>.2&&s<.83&&t>.16&&t<.78){
          if(a>0&&s>.52&&t<.55)return t<.27?0x44766f:t<.39?0xd7914a:0xa93e37;
          if(floor(t*14)%3===0)return 0xb4825c;
        }
        return s>.94||t>.91?0xf6d094:0xffefc7;
      },1);
      bar([origin+a*8.6,y+1,z+2.6],[origin+a*8.6,y+14,z+2.6],0xf4c582);
    }
    bar([x+10,y+10,z+2.3],[x+10,y+17,z+1.1],0xc43a2c);
  }
  // A woven border has two hem lines and a broken twill in the narrower band.
  function mat(x,y,z,w,d,warp,weft,fringe=false){
    const knot=mix(weft,warp,.39);
    up(x,y,z+.15,w,d,(a,b)=>{
      const s=a*w,t=b*d,e=min(s,t,w-s,d-t);
      if(e<1||e>5&&e<6)return weft;
      if(e<4.8)return (floor(s*.6)+floor(t*.6))%3===0?knot:tone(warp,-.3);
      if(e<8&&floor(s+t)%8<2)return knot;
      const v=abs(s%14-7)+abs(t%14-7);
      return v>5.2&&v<6.7?mix(warp,knot,.24):warp;
    });
    if(fringe)for(const u of [y-2,y+d])for(let i=2;i<w;i+=2)up(x+i,u,z+.11,1,2,knot);
  }
  function pad(x,y,z,w,d,h,color){
    const fill=typeof color==='number'?color:color[0];
    const top=(a,b)=>{
      const l=min(w*a,w*(1-a),d*b,d*(1-b));
      if(l<.84)return tone(fill,-.13);
      if(l<1.85)return tone(fill,.34);
      const t=.08+.07*cos((a-.5)*PI)*cos((b-.5)*PI);
      return tone(fill,t);
    };
    cube(x+1,y+1,z,w-2,d-2,h-1,binding(fill));
    cube(x,y,z+1,w,d,h-2,[top,tone(fill,-.29),tone(fill,-.14)]);
    cube(x+.8,y+.8,z+h-1,w-1.6,d-1.6,1,[top,fill,tone(fill,.14)]);
  }
  function pillow(x,y,z,w,col,pattern=0){
    // Upright cushion leaning back on the window seat. Small tucks and a piped edge.
    const side=(a,b)=>{
      const u=(a-.5)*2,v=(b-.5)*2;
      const l=(u**4+v**4)**.25;
      if(l>1.03)return null;
      if(l>.89)return tone(col,-.28);
      if(l>.82)return tone(col,.34);
      if(pattern && abs(abs(u)+abs(v)-.55)<.13)return 0xffd38c;
      if(pattern&&l<.15)return 0xb45537;
      return tone(col,.08+.14*v+.09*u-.19*clamp((l-.75)*5));
    };
    face([x+7,y,z],[0,w,0],[-5.3,0,w*.86],side,4);
    face([x+3,y+w,z], [4,0,0],[-4,0,w*.82],tone(col,-.27),4);
    face([x-1,y,z+w*.82],[3,0,.62],[0,w,0],tone(col,.24),1);
  }
  function tableLamp(x,y,z,h,r,on=true){
    shade(x-3,y-3,z,6,6,5,.51);
    lathe(x,y,z,[0,4,1.5,4,2.4,2.2],[0x6b473d,0xb58250,0xfbc675]);
    bar([x,y,z+2],[x,y,z+h],0x915837,2);
    bar([x,y,z+2],[x,y,z+h],0xffbc63);
    const glow=on?0xffe39a:0xb88a6e;
    const stripe=f=>mix(glow,0xa1583a,.12*(1+sin(26*f)));
    space.emit(on?1:-1);
    lathe(x,y,z+h,[0,r,.8,r+.3,r*1.38,r*.64,r*1.55,r*.64],
      [0xaa6738,stripe,0xca8852,on?0xffeca4:0xc59373]);
    space.emit();
    if(on){
      shine(x,y,z+h+r*.48,r*12.5,1.28,'shade',r);
      marker('light',x,y,z+h+r*.42,round(1.6*r));
    }
  }
  function ceramic(x,y,z,r,c=0xf9deb0){
    lathe(x,y,z,[0,.69*r,1,.76*r,r*1.1,r,r*1.28,r],
      [tone(c,-.32),c,tone(c,.31),0x9e4c28]);
    shade(x-r*.7,y-r*.7,z,r*1.4,r*1.4,3,.47);
    spot(x+.4,y+.2,z+r*1.6,0xffcd87);
  }
  function tea(x,y,z){
    up(x,y,z+.1,19,13,0x844236);
    up(x+.7,y+.7,z+.2,17.5,11.5,0xaa6845);
    lathe(x+6,y+6,z+.3,[0,3,2,4.3,5.5,4,7,2.5,8,3],[0x426963,0x699082,0x9cba9b,0x415652,0xbecead]);
    ball(x+6,y+6,z+9.5,1.4,1.3,0x3e5e54);
    bar([x+8,y+7,z+4],[x+13,y+7,z+7],0x8cad90,2);
    bar([x+3,y+8,z+3],[x+2,y+9,z+7],0x9bb799);
    bar([x+2,y+9,z+7],[x+5,y+8,z+8],0xbcc9a3);
    ceramic(x+15,y+8,z+.4,2.4);marker('steam',x+15,y+8,z+4);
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
    plant,sprig,trailing,floorVase,spool,basket};
}
