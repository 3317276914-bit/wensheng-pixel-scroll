'use strict';
// 轻观与深读的坐标、放大窗、定位圈共用 LANTERN_MOTIFS，取样只读原图。
function createLanternStudy(drawer,overlay,image,onColorChange){
  const motifs=LANTERN_MOTIFS, hues=LANTERN_HUES;
  const find=selector=>drawer.querySelector(selector);
  const markup=`
    <div class="v-head">
      <div><div class="v-kicker">纹生 · 卷四研习案</div><h2>灯笼锦（仿制）</h2></div>
      <button type="button" class="v-close" id="vis-close" aria-label="收起研习案，重回长街">✕</button>
    </div>
    <div class="v-modebar">
      <div class="v-tabs" role="tablist" aria-label="研习四栏">
        ${['观锦','析纹','识色','寻意'].map((title,i)=>
          '<button type="button" class="v-tab'+(i?'':' on')+'" role="tab" aria-selected="'+(!i)+'" data-tab="'+['guan','xi','se','yi'][i]+'">'+title+'</button>').join('')}
      </div>
      <button type="button" class="v-stage-toggle" id="vis-mode-btn">留景对照</button>
    </div>
    <section class="v-panel on" data-panel="guan">
      <div class="v-meta"><span>宋·灯笼锦（仿制）</span><span>经济观察网刊载</span></div>
      <p class="v-inscription">${LANTERN_VERSE}</p>
      <p class="g-copy">先找红色方框里的宫灯，再看它两旁垂下的穗子。方框和圆形团窠由紫色十字带连成一片，方灯与圆灯一盏隔一盏，铺满整幅锦面。</p>
      <div class="g-compare">
        <div><em>街上</em>宫灯挂檐，谷穗垂金</div><span>↔</span><div><em>锦上</em>方灯圆灯，十字相连</div>
      </div>
      <button class="v-return" id="g-look" type="button">顺着垂穗读灯纹　→</button>
      <div class="g-credits">
        <p>图版据经济观察网 <a target="_blank" rel="noopener noreferrer" href="http://www.eeo.com.cn/2025/0819/745617.shtml">《发现纹样之美：丝路南行中的蜀锦浮光》</a>（2025 年 8 月 19 日），原图注为“宋·灯笼锦（仿制）”。报道称灯笼锦又名“庆丰收”“天下乐”，流苏一般是谷穗的变形，“蜂”“灯”谐音“丰”“登”。</p>
        <p>另参中国丝绸博物馆 <a target="_blank" rel="noopener noreferrer" href="https://www.chinasilkmuseum.com/bwgf/info_309.aspx?itemid=30778">清代灯笼锦藏品说明</a>：此类锦曾是宋代蜀锦高档产品，明清沿用。</p>
        <p>图版是仿制织物的照片。月下灯市与桥下戏台是由灯笼锦引出的想象。街景依照提供的效果图分层制作，灯字、金蜂和卷边另以像素绘制。</p>
      </div>
    </section>
    <section class="v-panel" data-panel="xi">
      <div class="v-motifs" role="group" aria-label="纹样局部">${motifs.map((m,i)=>
        '<button type="button" class="v-motif'+(i?'':' on')+'" data-motif="'+m.id+'" aria-pressed="'+(!i)+'" aria-label="'+m.name+'" aria-controls="g-detail">'+m.tag+'</button>').join('')}</div>
      <div id="g-detail">
        <div class="g-lens">
          <canvas width="620" height="330" aria-label="仿制织物图局部放大" role="img"></canvas>
          <div><span id="g-caption"></span><button id="g-bright" type="button" aria-pressed="false">辅助提亮</button></div>
        </div>
        <p id="g-reading" class="g-copy" aria-live="polite"></p>
      </div>
    </section>
    <section class="v-panel" data-panel="se">
      <h3 class="g-title">从灯笼锦到长街灯火</h3>
      <div id="g-swatch">
        <canvas width="620" height="288" role="img" aria-label="左为图版局部和取色点，右为选中的画卷用色"></canvas>
        <div class="s-dye-row">${hues.map((h,i)=>'<button type="button" data-dye="'+i+'" aria-pressed="'+(!i)+'"><i style="background:'+h.hex+'"></i>'+h.name+'</button>').join('')}</div>
        <p id="g-dye-note" class="g-copy" aria-live="polite"></p>
      </div>
      <p class="g-copy">换一枚色签，看看锦上的颜色到了长街上落在哪里。点「留景对照」可查看对应的景物。</p>
      <p class="v-note">左侧读数取自原图圆心周围 5 × 5 像素的 RGB 均值，右侧为画卷配色。图版受拍摄与显示影响，不能据此确定织物的实际染色。</p>
    </section>
    <section class="v-panel" data-panel="yi">
      <div class="v-quiz">
        <div class="v-quiz-q">报道说，灯笼锦又叫“庆丰收”。这个吉祥意思从哪里来？</div>
        <div class="v-quiz-actions">
          <button type="button" class="v-quiz-btn" data-ans="fair">灯会在秋收后举办</button>
          <button type="button" class="v-quiz-btn" data-ans="pun">谷穗流苏与“蜂”“灯”谐音</button>
        </div>
        <div class="v-quiz-ans" hidden id="vis-quiz-ans" aria-live="polite"></div>
      </div>
      <div class="v-split">
        <div class="v-card fact"><h3>锦上所见</h3><p>红色方框里挂着一盏宫灯，两旁各垂一串白花、黄结和铃形的穗子。圆形团窠里是一盏蓝色圆灯。紫色十字带把方框和团窠连成网格。</p></div>
        <div class="v-card art"><h3>画中想象</h3><p>果铺门前立着方框宫灯，银杏枝头垂下长穗。轻点树下的宫灯，灯火沿街传到桥楼，映亮树梢，最后点亮桥下的“五谷丰登”。</p></div>
      </div>
      <p class="v-note">锦上八角格里的黄色小纹是否就是蜂纹，报道没有说明。画中绕灯的金蜂，是依据报道文字所作的想象。</p>
      <p class="g-collected">卷四《灯火丰年》已入锦谱</p>
    </section>
    <div class="v-foot v-foot-split">
      <button class="v-return v-return-sub" id="vis-light" type="button">回到锦面</button>
      <button class="v-return" id="vis-return" type="button">重回长街</button>
    </div>`;
  let current=motifs[0],mode='artifact',tab='guan',showTassel=false,dye=0;
  let lastLayout='',rings=[];
  function lens(){
    const el=find('.g-lens canvas');
    if(!el||!image?.naturalWidth)return;
    const c=el.getContext('2d');
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    c.drawImage(image,...current.crop,0,0,el.width,el.height);
    el.setAttribute('aria-label','仿制织物图局部，'+current.name);
    find('#g-caption').textContent=current.name+' · 图版局部';
    find('#g-reading').textContent=current.desc;
  }
  // 右半边是画卷里用到这种颜色的景物缩影。
  function sample(c,index){
    if(index===0){lanternLamp(c,234,58,2.1,.9,0);return}
    if(index===1){
      for(let i=0;i<5;i++)line(c,186+i*22,16,186+i*22,92,'#7a4a22');
      for(let i=0;i<5;i++)lanternEar(c,186+i*22,30+(i%2)*8,40,(i-2)*1.5,.6,1.4);
      for(const [x,y] of [[206,40],[252,66],[278,28]]){c.save();c.translate(x,y);c.scale(3,3);lanternBee(c,0,0,.7,1,1);c.restore()}
      return;
    }
    if(index===2){
      for(const x of [196,272])rect(c,x-4,0,8,109,'#5e3f6e');
      rect(c,159,50,151,8,'#5e3f6e');
      for(const x of [196,272]){diamond(c,x,54,9,'#2a1834');diamond(c,x,54,6,'#4d6a96');dot(c,x,54,'#ffe7a8',2)}
      for(let x=166;x<306;x+=10)rect(c,x,96,6,2,'#24172c');
      return;
    }
    const x=234,y=56;
    rect(c,x-30,y-30,60,58,'#24304e');rect(c,x-27,y-27,54,52,'#8fb0de');rect(c,x-20,y-24,40,46,'#c8dcff');
    for(const dx of [-16,0,16]){
      const ink='#24304e';
      rect(c,x+dx-6,y+2,13,5,ink);rect(c,x+dx+6,y-2,4,4,ink);rect(c,x+dx-1,y-8,4,10,ink);dot(c,x+dx-1,y-11,ink,4);
      dot(c,x+dx-5,y+7,ink,2);dot(c,x+dx+4,y+7,ink,2);
    }
    for(let i=0;i<9;i++)rect(c,x-26+i*6.5,y+30,3,16,i%2?'#f1e6d0':'#c4302a');
  }
  function colorKey(index){
    dye=index;
    const canvas=find('#g-swatch canvas');
    if(!canvas||!image?.naturalWidth)return;
    const c=canvas.getContext('2d'), h=hues[index];
    const [x,y]=h.at,pick=sheet(5,5);
    pick.drawImage(image,x-2,y-2,5,5,0,0,5,5);
    const pix=pick.getImageData(0,0,5,5).data;
    const hex='#'+[0,1,2].map(ch=>{
      let total=0;
      for(let k=ch;k<pix.length;k+=4)total+=pix[k];
      return round(total/25).toString(16).padStart(2,'0');
    }).join('');
    c.save();c.scale(2,2);
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    rect(c,0,0,310,144,'#1a0f1a');
    c.drawImage(image,x-120,y-84,240,168,0,0,156,109.2);
    for(const [r,col] of [[8,'#101516'],[7,'#fff7ce']]){
      c.strokeStyle=col;c.lineWidth=1;c.beginPath();c.arc(78,54.6,r,0,tau);c.stroke();
    }
    c.imageSmoothingEnabled=false;
    rect(c,159,0,151,109,h.hex);
    c.save();c.beginPath();c.rect(159,0,151,109);c.clip();sample(c,index);c.restore();
    rect(c,4,119,17,17,hex);rect(c,164,119,17,17,h.hex);
    c.fillStyle='#f2e5c9';c.font='12px -apple-system,"PingFang SC",sans-serif';
    c.fillText('图版  '+hex.toUpperCase(),28,132);c.fillText('画卷  '+h.hex.toUpperCase(),188,132);
    c.restore();
    find('#g-dye-note').textContent=h.note;
    for(const b of drawer.querySelectorAll('[data-dye]'))b.setAttribute('aria-pressed',String(+b.dataset.dye===index));
    onColorChange?.(tab==='se'?index:-1);
  }
  function bind(selectTab,setMode){
    find('#g-look').onclick=()=>{selectTab('xi');find('[data-motif="tassel"]').click();find('.v-motif.on').focus({preventScroll:true})};
    find('#g-bright').onclick=e=>{
      const on=find('.g-lens canvas').classList.toggle('brighter');
      e.currentTarget.setAttribute('aria-pressed',String(on));e.currentTarget.textContent=on?'还原亮度':'辅助提亮';
    };
    drawer.querySelectorAll('[data-dye]').forEach(b=>b.onclick=()=>colorKey(+b.dataset.dye));
    if(!image.complete)image.addEventListener('load',()=>{if(tab==='xi')lens();if(tab==='se')colorKey(dye)},{once:true});
    drawer.querySelectorAll('.v-quiz-btn').forEach(b=>b.onclick=()=>{
      const ok=b.dataset.ans==='pun',ans=find('#vis-quiz-ans');
      ans.hidden=false;
      ans.textContent=ok?'答对了。报道说灯旁的流苏多由谷穗变形而来，“蜂”“灯”又谐音“丰”“登”，合起来就是“五谷丰登”。圈里是锦上的垂穗。'
        :'报道没有提到灯会的时间。它说流苏多由谷穗变形而来，“蜂”“灯”谐音“丰”“登”，合起来就是“五谷丰登”。圈里是锦上的垂穗。';
      showTassel=true;setMode('artifact');
    });
  }
  function render(nextMode,nextTab,motifId){
    mode=nextMode;tab=nextTab;lastLayout='';
    current=motifs.find(m=>m.id===motifId)||motifs[0];
    for(const b of drawer.querySelectorAll('[data-motif]')){
      b.setAttribute('aria-pressed',String(b.dataset.motif===current.id));
      b.classList.toggle('on',b.dataset.motif===current.id);
    }
    if(tab==='xi')lens();
    if(tab==='se')colorKey(dye);else onColorChange?.(-1);
    rings=tab==='xi'?current.rings:tab==='yi'&&showTassel?motifs[2].rings:[];
    const nodes=mode==='scene'?LANTERN_LABELS.map(a=>
      '<g class="g-call"><path stroke="#ffdda0" fill="none"/><rect fill="#2a1020ef" stroke="#c9a45e" rx="4" height="24"/><text fill="#fff3d5" font-size="12" text-anchor="middle">'+a.title+' · '+a.sub+'</text></g>'
    ).join(''):rings.map(()=>'<ellipse fill="#f0f7c414" stroke="#fff0a2" stroke-width="2" class="g-ring"/>').join('');
    overlay.innerHTML='<svg id="vis-svg" width="100%" height="100%">'+nodes+'</svg>';
  }
  function update(point,kx,ky,w,h,box,fold){
    const svg=overlay.firstElementChild;
    if(!svg)return;
    if(mode==='scene'){
      svg.style.opacity=smooth(1-fold*5);
      LANTERN_LABELS.forEach((label,i)=>{
        const {x,y,d,dx,dy}=label;
        const [ln,bg,txt]=svg.children[i].children;
        const [sx,sy]=point(x,y,d).map((v,j)=>v*(j?ky:kx));
        const width=Math.ceil(txt.getComputedTextLength())+16;
        // 对照抽屉打开后画幅变小，标签沿四角排布，留出长街中央。
        const small=w<635||h<440;
        const cx=small ? (i<2?w-width/2-10:width/2+10) : clamp(sx+dx*kx,width/2+5,w-width/2-5);
        const cy=small ? (i===0||i===2?27:h-27) : clamp(sy+dy*ky,16,h-16);
        ln.setAttribute('d','M'+sx+','+sy+'L'+cx+','+cy);
        bg.setAttribute('x',cx-width/2);bg.setAttribute('y',cy-12);bg.setAttribute('width',width);
        txt.setAttribute('x',cx);txt.setAttribute('y',cy+4);
      });
    }else{
      svg.style.opacity=smooth((fold-.8)/.2);
      if(fold<.8||!svg.children.length||!box)return;
      const key=[box.left,box.top,box.width,box.height].join();
      if(key===lastLayout)return;lastLayout=key;
      const sx=box.width/LANTERN_WINDOW.sourceW,sy=box.height/LANTERN_WINDOW.sourceH;
      rings.forEach(([x,y,rx,ry],i)=>{
        const e=svg.children[i];
        e.setAttribute('cx',box.left+sx*x);e.setAttribute('cy',box.top+sy*y);
        e.setAttribute('rx',max(6,rx*sx));e.setAttribute('ry',max(5,ry*sy));
      });
    }
  }
  return {markup,bind,render,update};
}
