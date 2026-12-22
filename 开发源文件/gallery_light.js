'use strict';

// 展厅光照以馆内的 (u, v, z) 为单位。在时辰或灯具变化时算一次，之后由
// WebGL2 和 Canvas 共用同一帧。所有通道只改色值，不写拾取、雨雪或深度。
function createGalleryLighting(paint,origin,elevation,side){
  const {W,H,ground,weather,pixel}=paint, size=W*H;
  // A shade stays translucent even when switched off (-1). Its geometry
  // must not change other lights' shadows when its own bulb is toggled.
  const emission=new Int8Array(size),receivers=new Int32Array(size);
  const channel=()=>new Float32Array(size);
  const U=channel(),V=channel(),r=channel(),g=channel(),b=channel();
  const contact=channel(),beams=channel(),glints=channel();
  let occlusion;
  const normals=[[.5,.5,.707],[0,0,1],[1,0,0],[0,1,0],[.5,.5,.707]];
  let count=0;
  function slope(a,b){
    const x=a[1]*b[2]-a[2]*b[1],y=a[2]*b[0]-a[0]*b[2],z=a[0]*b[1]-a[1]*b[0];
    const f=(x+y+z<0?-1:1)/hypot(x,y,z);
    return normals.push([x*f,y*f,z*f])-1;
  }

  // A cell spans two timber units. The padded volume encloses the entire 416×368
  // slab, including its skirt, the raised loom platform, and both clerestories.
  const X=224,Y=200,Z=88,XY=X*Y;
  const volume=new Uint8Array(XY*Z);
  const cell=x=>floor(x*.5)+8;
  const address=(u,v,z)=>cell(u)+cell(v)*X+cell(z)*XY;
  const bays=[];
  // The snow caps change a few rail and planter silhouettes. Compare the two
  // geometries just once, before clearing the old receivers for the second one.
  const geometry=[null,null];
  const seasonOf=mood=>mood===4?1:0;
  let bay=null,curtain=false,previous=null;
  function reset(mood){
    const season=seasonOf(mood);
    if(!geometry[season]&&geometry[1-season]){
      previous={volume:volume.slice(),side:side.slice(),height:elevation.slice(),
        lights:geometry[1-season].lights,changes:[]};
    }
    volume.fill(0);emission.fill(0);contact.fill(0);glints.fill(0);
    normals.length=5;bays.length=0;bay=null;curtain=false;count=0;
  }
  function block(u,v,z,w,d,h,opacity){
    const x0=round(u*.5)+8,y0=round(v*.5)+8,z0=round(z*.5)+8;
    const x1=max(x0+1,round((u+w)*.5)+8);
    const y1=max(y0+1,round((v+d)*.5)+8);
    const z1=max(z0+1,round((z+h)*.5)+8);
    for(let k=z0;k<z1;k++)for(let j=y0;j<y1;j++){
      const index=j*X+k*XY;
      volume.fill(opacity,index+x0,index+x1);
    }
  }
  function solid(u,v,z,w,d,h){
    block(u,v,z,w,d,h,curtain?100:255);
    if(!bay)return;
    // Rasterize the same thin sash, blind and tied curtains into a fine aperture
    // at one-unit resolution so a mullion can cast a narrower shadow than a voxel.
    const q=(bay.west?v:u)-bay.q;
    const i0=max(0,round(q)),i1=min(bay.w,round(q+(bay.west?d:w)));
    const j0=max(0,round(z-bay.z)),j1=min(bay.h,round(z+h-bay.z));
    for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
      const k=i+j*bay.w;
      bay.mask[k]=curtain?min(.29,bay.mask[k]):0;
    }
  }
  function turned(u,v,z,profile){
    for(let i=0;i<profile.length-2;i+=2){
      const low=profile[i],high=profile[i+2],radius=max(profile[i+1],profile[i+3]);
      for(let j=-floor(radius*.5);j<=floor(radius*.5);j++){
        const dx=sqrt(max(0,radius*radius-4*j*j));
        block(u-dx,v+j*2-1,z+low,dx*2,2,high-low,255);
      }
    }
  }
  function openBay(axis,q,z,w,h,arch){
    const west=axis==='west',mask=new Float32Array(w*h);
    if(west)block(-10,q,z,15,w,h,0);
    else block(q,-10,z,w,15,h,0);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)
      mask[i+j*w]=!arch||arch((i+.5)/w,(j+.5)/h,.6)?1:0;
    bay={west,q,z,w,h,mask};
    bays.push(bay);
  }

  // Reconstruct the exact receiver under each visible texel. The fine layer
  // captures the textile drapes, inclined glass, branches and loom cords.
  function surfaces(){
    for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
      const k=y*W+x,h=elevation[k];
      if(h<=-900||weather[k])continue;
      const u=y-origin[1]+h+(x-origin[0])*.5;
      const v=u-x+origin[0];
      receivers[count++]=k;U[k]=u;V[k]=v;
      if(side[k]!==1&&!emission[k]&&u>9&&v>9&&h>9){
        const i=address(u,v,h);
        if(!volume[i])volume[i]=side[k]===4?138:225;
      }
    }
  }

  // Trace in parallel from the open window. Each entry is the distance to the
  // first obstruction. Receivers and air samples share the same visibility.
  function project(bay,drift,drop){
    const {west,q,z,w,h,mask}=bay,depth=new Float32Array(w*h);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const index=j*w+i;
      if(!mask[index])continue;
      const a=q+i+.5,b=z+j+.5;
      let n=10;
      for(;n<(west?416:368);n+=1.2){
        const t=n-4,s=a+drift*t,l=b-drop*t;
        if(l<7||s<0||s>(west?368:416))break;
        if(volume[west?address(n,s,l):address(s,n,l)]>125)break;
      }
      depth[index]=n;
    }
    function lit(i,n,bias){
      return mask[i]*clamp((depth[i]-n+bias)*.55);
    }
    function sample(n,s,zp,bias){
      const t=n-4,x=s-drift*t-q-.5,y=zp+drop*t-z-.5;
      if(n<3||x<0||y<0||x>=w-1||y>=h-1)return 0;
      const i=floor(x),j=floor(y),a=x-i,b=y-j,k=i+j*w;
      return (lit(k,n,bias)*(1-a)+lit(k+1,n,bias)*a)*(1-b)+
        (lit(k+w,n,bias)*(1-a)+lit(k+w+1,n,bias)*a)*b;
    }
    return {west,drift,drop,sample,top:z+h};
  }

  // Screen-space paint is never blurred. Only scalar light fields receive a
  // short depth-aware filter, stopping at the edges of the furniture.
  function soften(source,target){
    for(let i=0;i<count;i++){
      const k=receivers[i],z=elevation[k];
      let sum=0,weight=0;
      for(let v=-2;v<=2;v++){
        const p=k+v*W;
        for(let u=-2;u<=2;u++){
          const j=p+u;
          if(abs(elevation[j]-z)>2.6||weather[j])continue;
          const a=(3-abs(u))*(3-abs(v));
          sum+=source[j]*a;weight+=a;
        }
      }
      target[k]=sum/weight;
    }
  }
  function makeAO(shadows){
    // Sixteen short samples in the hemisphere above the receiving surface.
    const taps=normals.map(([x,y,z])=>{
      const a=z>.8?1:-y,b=z>.8?0:x,m=1/hypot(a,b);
      const tx=a*m,ty=b*m,bx=-z*ty,by=z*tx,bz=x*ty-y*tx;
      const list=[];
      for(let j=0;j<16;j++){
        const angle=j*tau/8+(j<8?0:.3927),d=j<8?2:5,l=j<8?1:2;
        const s=cos(angle)*d,t=sin(angle)*d;
        list.push(round(x*l+tx*s+bx*t)+X*round(y*l+ty*s+by*t)+XY*round(z*l+bz*t));
      }
      return list;
    });
    for(let i=0;i<count;i++){
      const k=receivers[i],at=address(U[k],V[k],elevation[k]),offsets=taps[side[k]];
      let sum=0;
      for(let s=0;s<16;s++)sum+=(volume[at+offsets[s]]||0)*(s<8?1.25:.75);
      contact[k]=sum/(16*255);
    }
    soften(contact,occlusion);
    // A narrow contact term under loose items supplements the coarse volume.
    for(const {u,v,z,w,d,h,a} of shadows){
      const x=origin[0]+u-v,y=origin[1]+(u+v)*.5-z;
      for(let j=max(0,floor(y-h-2));j<=min(H-1,y+(w+d)*.5+h);j++){
        for(let i=max(0,floor(x-d-2*h));i<=min(W-1,x+w+2*h);i++){
          const k=j*W+i;
          if(side[k]!==1||abs(elevation[k]-z)>1.6)continue;
          const du=U[k]-u,dv=V[k]-v;
          const s=max(0,1-(max(0,-du,du-w)**2+max(0,-dv,dv-d)**2)/(h*h));
          occlusion[k]=1-(1-occlusion[k])*(1-.37*s*s*a);
        }
      }
    }
  }

  // A cloth lantern emits across both its width and its height. Its brass cap
  // belongs to the fixture, not to the separate objects between it and a wall.
  // Stop at the shade envelope and sample a disc perpendicular to each ray.
  const disc=[];
  for(let j=0;j<12;j++){
    const a=j*2.39996323,s=sqrt((j+.5)/12);
    disc.push(s*cos(a),s*sin(a));
  }
  function visibility(x,y,z,dx,dy,dz,rad,white){
    const length=sqrt(dx*dx+dy*dy+dz*dz);
    const end=length-max(2.5,rad*1.48);
    if(end<=2.8)return 1;
    const inv=1/length,planar=sqrt(dx*dx+dy*dy);
    const sx=planar>.01?-dy/planar:1,sy=planar>.01?dx/planar:0;
    const tx=-sy*dz*inv,ty=sx*dz*inv,tz=planar*inv;
    const samples=white?3:12,dt=1.78*inv,stop=end*inv;
    let sum=0;
    for(let j=0;j<samples;j++){
      const u=disc[2*j]*rad,v=disc[2*j+1]*rad;
      const a=dx+sx*u+tx*v,b=dy+sy*u+ty*v,c=dz+tz*v;
      let trans=1;
      for(let t=2.15*inv;t<stop;t+=dt){
        const opacity=volume[address(x+a*t,y+b*t,z+c*t)];
        if(opacity>211){trans=0;break}
        if(opacity)trans*=1-opacity/300;
      }
      sum+=trans;
    }
    return sum/samples;
  }

  // Filter only incident visibility across a single receiving plane. The
  // pigment, engraving, plank joints and silhouettes never enter this filter.
  const direct=channel(),shadeMask=channel(),scratch=channel();
  function filterShadow(x0,y0,x1,y1,src,dst,step,span){
    for(let j=y0;j<=y1;j++)for(let k=j*W+x0;k<=j*W+x1;k++){
      if(!direct[k])continue;
      let a=0,w=0;
      for(let d=-span;d<=span;d++){
        const i=k+d*step;
        if(side[k]!==side[i]||!direct[i]||abs(elevation[i]-elevation[k])>abs(d)+1.5)continue;
        const f=span+1-abs(d);
        a+=f*src[i];w+=f;
      }
      dst[k]=a/w;
    }
  }
  // When snow appears, a receiver nearer than the closest changed cell still
  // sees the same occluders. Leave room for a normal offset and half a voxel
  // diagonal. New or moved receivers always get a fresh visibility test.
  function unchangedRadius({u,v,z,r}){
    const points=previous.changes;
    let distance=r+4;
    for(let i=0;i<points.length;i+=3){
      distance=min(distance,hypot(points[i]-u,points[i+1]-v,points[i+2]-z));
    }
    return distance-4;
  }
  function irradiance(lamp,prior){
    const {u,v,z,kind,radius}=lamp,range=lamp.r;
    const white=kind==='gallery',shade=kind==='shade';
    const x=origin[0]+u-v,y=origin[1]+(u+v)*.5-z;
    const x0=max(0,floor(x-range*1.42)),x1=min(W-1,floor(x+range*1.42));
    const y0=max(0,floor(y-range*1.24)),y1=min(H-1,floor(y+range*1.24));
    direct.fill(0);
    const stable=prior?unchangedRadius(lamp):0;
    let n=0,reused=0,p=0;
    for(let j=y0;j<=y1;j++)for(let k=j*W+x0;k<=j*W+x1;k++){
      const h=elevation[k];
      if(h<1||weather[k])continue;
      const dx=u-U[k],dy=v-V[k],dz=z-h,d2=dx*dx+dy*dy+dz*dz;
      const t=d2/(range*range);
      if(t>=1)continue;
      const norm=normals[side[k]],dist=max(1,sqrt(d2));
      const cosine=(norm[0]*dx+norm[1]*dy+norm[2]*dz)/dist;
      const diffuse=side[k]===4?.64:max(0,.25+.75*cosine);
      const lobes=shade?.62+.55*clamp(dz/dist+.04):1;
      const value=diffuse*lobes*(1-t)*(1-t)/(1+(white?1.5:3.1)*t);
      if(value<.003)continue;
      direct[k]=value;n++;
      if(dist<stable&&previous.height[k]===h&&previous.side[k]===side[k]){
        while(p<prior.pixels.length&&prior.pixels[p]<k)p++;
        if(prior.pixels[p]===k){
          shadeMask[k]=prior.samples[p];reused++;
          continue;
        }
      }
      const du=norm[0]*1.65,dv=norm[1]*1.65,dh=norm[2]*1.65;
      shadeMask[k]=visibility(U[k]+du,V[k]+dv,h+dh,dx-du,dy-dv,dz-dh,radius,white);
    }
    if(prior&&reused===n&&n===prior.pixels.length)return prior;
    const pixels=new Int32Array(n),value=new Float32Array(n);
    const samples=geometry[0]&&geometry[1]?null:new Float32Array(n);
    let i=0;
    for(let j=y0;j<=y1;j++)for(let k=j*W+x0;k<=j*W+x1;k++){
      if(!direct[k])continue;
      if(samples)samples[i]=shadeMask[k];
      pixels[i++]=k;
    }
    const softness=white?2:clamp(round(radius*.68),3,5);
    filterShadow(x0,y0,x1,y1,shadeMask,scratch,1,softness);
    filterShadow(x0,y0,x1,y1,scratch,shadeMask,W,softness);
    for(let j=0;j<n;j++){
      const k=pixels[j];
      value[j]=direct[k]*(.13+.87*shadeMask[k]);
    }
    return {pixels,value,samples};
  }
  function lightLamps(preset,lamps,lampCache){
    for(const lamp of lamps){
      const {u,v,z,amount,kind}=lamp,key=[u,v,z,lamp.r,kind,lamp.radius].join('/');
      if(!lampCache.has(key))lampCache.set(key,irradiance(lamp,previous?.lights.get(key)));
      const {pixels,value}=lampCache.get(key);
      const white=kind==='gallery',silk=kind==='silk';
      const cg=white?.928:silk?.54:.676,cb=white?.835:silk?.222:.313;
      const power=amount*(white?preset.spot:preset.fire);
      for(let j=0;j<value.length;j++){
        const k=pixels[j],light=value[j]*power;
        if(emission[k]>0)continue;
        r[k]+=light;g[k]+=cg*light;b[k]+=cb*light;
        if(!white)glints[k]+=light*.052;
      }
    }
  }

  // sky is the broad, diffuse light admitted by both panes. sun is the
  // directional component. The overcast presets have no sharp sun shadow.
  const presets=[
    {ambient:[.68,.634,.756],sky:[.46,.301,.238],sun:[1.58,1.02,.41],
      west:true,drift:.26,drop:.36,haze:.345,fire:1.16,spot:1.11},
    {ambient:[.314,.406,.733],sky:[.218,.327,.59],sun:[.28,.499,.89],
      west:true,drift:-.11,drop:.46,haze:.256,fire:1.8,spot:1.58},
    {ambient:[.494,.632,.782],sky:[.33,.506,.56],sun:null,
      haze:0,fire:1.54,spot:1.3},
    {ambient:[.76,.804,.855],sky:[.56,.66,.684],sun:[1.34,1.175,.611],
      west:false,drift:-.355,drop:.596,haze:.31,fire:.84,spot:.96},
    {ambient:[.447,.601,.933],sky:[.482,.681,1.02],sun:null,
      haze:0,fire:1.67,spot:1.4}
  ];
  // A lamp switch changes the bounce but leaves the incident daylight and the
  // shafts of light in the air untouched. Keep just the current preset.
  let lastSky=null,sunlight;
  function projectSun(preset){
    if(lastSky===preset)return;
    lastSky=preset;
    beams.fill(0);
    const {sun,west,drift,drop,haze}=preset;
    if(!sun)return;
    if(!sunlight||sunlight.length<count)sunlight=new Float64Array(count);
    else sunlight.fill(0);
    const aperture=bays.find(p=>p.west===west);
    if(!aperture)return;
    const shaft=project(aperture,drift,drop);
    for(let i=0;i<count;i++){
      const k=receivers[i],u=U[k],v=V[k],z=elevation[k],normal=normals[side[k]];
      const up=normal[2],ao=1-min(.48,occlusion[k]*.69);
      const n=west?u:v,q=west?v:u;
      const nx=west?normal[0]:normal[1],ny=west?normal[1]:normal[0];
      const cosine=drop*up-nx-drift*ny;
      // Normal offset applies only to visibility, not to the window silhouette.
      const bias=2.3+max(0,up)*1.45/drop;
      const offset=.48+n*.009;
      const direct=side[k]===4?.55:clamp(.18+cosine*.81);
      if(direct>0){
        const f=(shaft.sample(n,q,z,bias)*3+shaft.sample(n,q-offset,z,bias)
          +shaft.sample(n,q+offset,z,bias)+shaft.sample(n,q,z-offset*.58,bias)
          +shaft.sample(n,q,z+offset*.58,bias))/7;
        sunlight[i]=f*direct*max(0,1-.0016*n)*(.64+.36*ao);
      }
      // Orthographic eye rays advance by (+1,+1,+1). Integrate *visible*
      // sunlit air between the first surface and the top of the light field.
      const maxHeight=(shaft.top-z-drop*(n-4))/(1+drop);
      if(maxHeight<1||n<0||q<0)continue;
      let path=0;
      for(let t=1.75;t<maxHeight;t+=3.5){
        path+=shaft.sample(n+t,q+t,z+t,0)*max(0,1-(n+t)/302);
      }
      beams[k]=haze*path*.089;
    }
  }
  function sky(preset){
    projectSun(preset);
    const {ambient,sky,sun}=preset;
    for(let i=0;i<count;i++){
      const k=receivers[i],u=U[k],v=V[k],z=elevation[k],normal=normals[side[k]];
      const up=normal[2],ao=1-min(.48,occlusion[k]*.69);
      const ambientLevel=ao*(.932+.075*up-.06*normal[0]);
      let glazing=0;
      for(let j=0;j<bays.length;j++){
        const win=bays[j],n=win.west?u:v;
        const q=(win.west?v:u)-win.q-win.w*.5;
        const h=z-win.z-win.h*.5;
        const f=max(0,1-n/167);
        const coverage=clamp(1.14-abs(q)/(win.w*.81));
        glazing+=f*f*coverage*max(0,1-h*h/15900);
      }
      const viewSky=glazing*(.68+.32*up)*(.37+.63*ao);
      r[k]=ambient[0]*ambientLevel+sky[0]*viewSky;
      g[k]=ambient[1]*ambientLevel+sky[1]*viewSky;
      b[k]=ambient[2]*ambientLevel+sky[2]*viewSky;
      if(sun){
        const lit=sunlight[i];
        r[k]+=lit*sun[0];g[k]+=lit*sun[1];b[k]+=lit*sun[2];
        glints[k]+=lit*.135;
      }
    }
  }

  // Diffuse bounce in an 8-unit irradiance grid. Inject what each patch actually
  // receives (including cast shadows), tinted by the patch's original pigment.
  // A cell cut off by a solid can neither collect nor relay the full flux.
  const A=X/4,B=Y/4,C=Z/4,AB=A*B,cells=AB*C;
  const grid=()=>new Float32Array(cells);
  const pass=grid(),weight=grid(),srcR=grid(),srcG=grid(),srcB=grid();
  let red=grid(),green=grid(),blue=grid(),tmp=grid();
  function diffuse(src,field){
    field.set(src);
    for(let j=0;j<8;j++){
      for(let z=1;z<C-1;z++)for(let y=1;y<B-1;y++){
        const row=z*AB+y*A;
        for(let k=row+1;k<row+A-1;k++){
          tmp[k]=src[k]+pass[k]*(field[k-1]+field[k+1]+field[k-A]+field[k+A]+field[k-AB]+field[k+AB]);
        }
      }
      const swap=field;field=tmp;tmp=swap;
    }
    return field;
  }
  function bounce(){
    srcR.fill(0);srcG.fill(0);srcB.fill(0);weight.fill(0);
    for(let i=0;i<count;i++){
      const k=receivers[i],normal=normals[side[k]];
      const u=U[k]+normal[0]*4,v=V[k]+normal[1]*4,z=elevation[k]+normal[2]*4;
      const cell=floor(u/8)+2+(floor(v/8)+2)*A+(floor(z/8)+2)*AB;
      const c=ground[k],f=emission[k]>0?2.45:0;
      srcR[cell]+=min(2.8,r[k]+f)*(c>>>16)/255;
      srcG[cell]+=min(2.8,g[k]+f)*((c>>8)&255)/255;
      srcB[cell]+=min(2.8,b[k]+f)*(c&255)/255;
      weight[cell]++;
    }
    for(let z=0,k=0;z<C;z++)for(let v=0;v<B;v++)for(let u=0;u<A;u++,k++){
      const i=4*(u+v*X+z*XY);
      const occupied=volume[i]+volume[i+2]+volume[i+2*X]+volume[i+2*X+2]+
        volume[i+2*XY]+volume[i+2*XY+2]+volume[i+2*XY+2*X]+volume[i+2*XY+2*X+2];
      pass[k]=.146*(1-.885*occupied/2040);
      if(weight[k]){
        const scale=.285/max(15,weight[k]);
        srcR[k]*=scale;srcG[k]*=scale;srcB[k]*=scale;
      }
    }
    red=diffuse(srcR,red);green=diffuse(srcG,green);blue=diffuse(srcB,blue);
  }
  function gather(field,i,x,y,z){
    const j=i+AB;
    const near=(field[i]*(1-x)+field[i+1]*x)*(1-y)+(field[i+A]*(1-x)+field[i+A+1]*x)*y;
    const far=(field[j]*(1-x)+field[j+1]*x)*(1-y)+(field[j+A]*(1-x)+field[j+A+1]*x)*y;
    return near+(far-near)*z;
  }

  // Bloom is seeded by emissive silk and glass, never by all pale texels.
  // Two separable kernels keep the lamp core crisp and give it a wider halo.
  const smear=channel(),halo=channel();
  function blur(source,temp,target,radius){
    const div=1/(radius*2+1);
    for(let y=0;y<size;y+=W){
      let s=0;
      for(let i=0;i<radius;i++)s+=source[y+i];
      for(let x=0;x<W;x++){
        if(x+radius<W)s+=source[y+x+radius];
        if(x>radius)s-=source[y+x-radius-1];
        temp[y+x]=s*div;
      }
    }
    for(let x=0;x<W;x++){
      let s=0;
      for(let i=0;i<radius;i++)s+=temp[x+i*W];
      for(let y=0;y<H;y++){
        if(y+radius<H)s+=temp[x+(y+radius)*W];
        if(y>radius)s-=temp[x+(y-radius-1)*W];
        target[y*W+x]=s*div;
      }
    }
  }
  function bloom(){
    contact.fill(0);
    for(let i=0;i<count;i++){
      const k=receivers[i];
      if(emission[k]>0)contact[k]=emission[k]===1?1:.87;
    }
    blur(contact,smear,halo,4);
    blur(halo,smear,contact,5);
    blur(contact,smear,halo,12);
    blur(halo,smear,halo,14);
  }
  const shoulder=x=>x<185?max(0,round(x)):round(255-70/(1+(x-185)/70));
  function resolve(preset){
    const {sun}=preset;
    for(let j=0;j<count;j++){
      const k=receivers[j],h=elevation[k],s=side[k],normal=normals[s];
      const u=U[k]/8+1.5+normal[0]*.86,v=V[k]/8+1.5+normal[1]*.86,z=h/8+1.5+normal[2]*.86;
      const i=floor(u)+floor(v)*A+floor(z)*AB,x=u-floor(u),y=v-floor(v),t=z-floor(z);
      const ao=occlusion[k],level=clamp(1-ao*.48,.55,1);
      const bounceR=gather(red,i,x,y,t)*level;
      const bounceG=gather(green,i,x,y,t)*level;
      const bounceB=gather(blue,i,x,y,t)*level;
      const rim=h<8?.785:h>105&&s===1?.83:1;
      const col=ground[k],cr=col>>>16,cg=col>>8&255,cb=col&255;
      // Roll off overlapping pools of window and lamp light together so the
      // pale timber, book pages and silk keep their colour and texture.
      const ir=r[k]+bounceR,ig=g[k]+bounceG,ib=b[k]+bounceB;
      const roll=1/(1+max(0,.299*ir+.587*ig+.114*ib-1.29)*.428);
      const lightR=ir*roll,lightG=ig*roll,lightB=ib*roll;
      const shadow=clamp(1.36-lightG*1.26),shine=glints[k],beam=beams[k];
      let R=shoulder(cr*lightR*rim+shine*178+18*shadow+4);
      let G=shoulder(cg*lightG*rim+shine*101+14*shadow+3);
      let B=shoulder(cb*lightB*rim+shine*28+23*shadow+3);
      if(emission[k]>0){
        R=max(R,cr*1.07);G=max(G,cg*1.06);B=max(B,cb*1.13);
      }
      const gap=max(h-elevation[k-1],h-elevation[k+1],h-elevation[k-W],h-elevation[k+W]);
      if(gap>3.5){
        const edge=gap>75?.51:.218;
        R+=(42-R)*edge;G+=(23-G)*edge;B+=(43-B)*edge;
      }
      const glow=halo[k]*.94+contact[k]*.39;
      const air=beam*.59;
      R+=(255-R)*min(.98,glow+(sun?sun[0]*air:0));
      G+=(255-G)*min(.98,glow*.588+(sun?sun[1]*air:0));
      B+=(255-B)*min(.98,glow*.156+(sun?sun[2]*air:0));
      ground[k]=min(255,round(R))<<16|min(255,round(G))<<8|min(255,round(B));
    }
  }
  function motes(t){
    for(let i=0;i<770;i++){
      const x=round(36+(i*413)%786+sin(t*.44+i*7.73)*6);
      const y=round(52+(i*79)%375+cos(t*.49+i*3.4)*12);
      const k=x+y*W,energy=beams[k];
      if(energy<.03)continue;
      const a=.37+.36*sin(t*1.3+i*2.3);
      if(a>.28)pixel(x,y,0xfff5c1,a*min(1,energy*5));
    }
  }
  function bake(mood,lamps,shadows){
    const preset=presets[mood];
    surfaces();
    const season=seasonOf(mood);
    if(!geometry[season]){
      occlusion=channel();
      makeAO(shadows);
      geometry[season]={occlusion,lights:new Map()};
      if(previous){
        const center=c=>(c-8)*2+1;
        for(let i=0;i<volume.length;i++)if(volume[i]!==previous.volume[i]){
          previous.changes.push(center(i%X),center(floor(i/X)%Y),center(floor(i/XY)));
        }
      }
    }else occlusion=geometry[season].occlusion;
    sky(preset);
    lightLamps(preset,lamps,geometry[season].lights);
    if(previous){
      for(const entry of previous.lights.values())entry.samples=null;
      previous=null;
    }
    bounce();
    bloom();
    resolve(preset);
  }
  return {reset,slope,solid,turned,openBay,closeBay(){bay=null},linen(value){curtain=value},
    emission,bake,motes};
}
