'use strict';
// Photo coordinates refer to the complete 740 × 506 plate, never to the generated scenery.
function createGardenStudy(drawer, overlay, image) {
  const motifs = [
    {id:'pair', name:'相向的含绶鸟', tag:'蓝翅', desc:'两翼各有一枚十字花。沿弯曲的长颈往上看，两只鸟的喙正好相对。',
      crop:[161,224,169,90], rings:[[218,296,23,16],[272,294,23,16]]},
    {id:'ribbon', name:'口衔联珠纹绶带', tag:'绶带', desc:'从两喙之间往下看，绶带上缀着连珠。颈部另有一圈珠饰。',
      crop:[197,229,96,51], rings:[[246,254,20,19]]},
    {id:'seat', name:'十瓣棕榈座', tag:'花座', desc:'跟着鸟足往下找。两只鸟共立在一座花瓣形的台座上，到了画卷里才栖在枝头。',
      crop:[159,296,167,89], rings:[[243,338,55,17]]},
    {id:'roundel', name:'蝴蝶与卷草', tag:'团窠', desc:'绕着双鸟看一圈，蝴蝶和卷草围出一个圆形单元。向右移，又是一对鸟。',
      crop:[117,209,347,184], rings:[[245,296,81,81]]},
    {id:'cross', name:'十字宾花', tag:'宾花', desc:'四个圆环交错的空隙里，还藏着一朵十字形的小花。它和蓝翅上的十字花分处两层。',
      crop:[251,147,164,87], rings:[[333,192,31,31]]}
  ];
  const hues=[
    {title:'黄地',color:'#d8a155',desc:'先看双鸟之间露出的底色。黄色铺满锦面，衬着两侧蓝翼。'},
    {title:'绿纹',color:'#507a59',desc:'馆方记载锦上有绿色。图解用绿色描出花叶和鸟尾，方便辨认轮廓。'},
    {title:'蓝翅',color:'#245b87',desc:'沿两翼上的十字花横向看。左右两块蓝色彼此呼应，衬出相对的姿态。'}
  ];
  const choices=motifs.map((m,i)=>`
    <button type="button" class="v-motif${i===0?' on':''}" data-motif="${m.id}" aria-pressed="${i===0}"
      aria-label="${m.tag} · ${m.name}" aria-controls="g-detail">${m.tag}</button>`).join('');
  const markup=`
    <div class="v-head">
      <div><div class="v-kicker">纹生 · 卷二研习案</div><h2>唐黄地花树对鸟纹锦</h2></div>
      <button type="button" class="v-close" id="vis-close" aria-label="收起研习案，重回春庭">✕</button>
    </div>
    <div class="v-modebar">
      <div class="v-tabs" role="tablist" aria-label="研习四栏">
        ${['观锦','析纹','识色','寻意'].map((title,i)=>`<button type="button" class="v-tab${!i?' on':''}" role="tab" aria-selected="${!i}" data-tab="${['guan','xi','se','yi'][i]}">${title}</button>`).join('')}
      </div>
      <button type="button" class="v-stage-toggle" id="vis-mode-btn">留景对照</button>
    </div>
    <section class="v-panel on" data-panel="guan">
      <div class="v-meta"><span>唐代</span><span>成都博物馆</span><span>织锦残片</span></div>
      <p class="v-inscription">${GARDEN_VERSE}</p>
      <p class="g-copy">从锦面中间偏左的圆环看起。先找蓝色的翅膀，再看两只鸟的嘴，中间有一带细小的珠纹。</p>
      <div class="g-compare">
        <div><em>庭院中</em>鸟栖花枝</div><span>↔</span><div><em>锦面上</em>鸟立花座</div>
      </div>
      <button class="v-return" id="g-look" type="button">放大看双鸟与绶带　→</button>
      <div class="g-credits">
        <p>展品与纹样释读据<a target="_blank" rel="noopener noreferrer" href="https://www.cdmuseum.com/xinwen/202501/3869.html">成都博物馆展品介绍</a>，2025 年 1 月 4 日。</p>
        <p>全图与局部取自<a target="_blank" rel="noopener noreferrer" href="https://www.sohu.com/a/912500549_121106884">《暑期带娃有招了，这条线路全免费！》</a>所刊展品配图。卷边为本作绘制。图版仅供研习，出处链接需联网查看。</p>
      </div>
    </section>
    <section class="v-panel" data-panel="xi">
      <div class="v-motifs" role="group" aria-label="纹样局部">${choices}</div>
      <div id="g-detail">
        <div class="g-lens">
          <canvas width="620" height="330" aria-label="原图局部放大" role="img"></canvas>
          <div><span id="g-caption"></span><button id="g-bright" type="button" aria-pressed="false">辅助提亮</button></div>
        </div>
        <p id="g-reading" class="g-copy" aria-live="polite"></p>
      </div>
    </section>
    <section class="v-panel" data-panel="se">
      <h3 class="g-title">从黄地里找出一双蓝翅</h3>
      <div id="g-swatch">
        <canvas width="310" height="144" role="img" aria-label="黄地、绿纹、蓝翅的配色示意"></canvas>
        <div>${hues.map((h,i)=>`<button type="button" data-dye="${i}" aria-pressed="${!i}"><i style="background:${h.color}"></i>${h.title}</button>`).join('')}</div>
        <p id="g-dye-note" class="g-copy" aria-live="polite"></p>
      </div>
      <p class="g-copy">照片中，底色已经接近褐色。试着在图解和照片中各找一次翅膀上的十字花。</p>
      <p class="v-note">色名依据馆方记录。上图为原创配色示意，色值仅用于区分纹样，不能据此推算原物的染色或用色比例。</p>
    </section>
    <section class="v-panel" data-panel="yi">
      <div class="v-quiz">
        <div class="v-quiz-q">收起春庭后，锦上的两只鸟站在哪里？</div>
        <div class="v-quiz-actions"><button type="button" class="v-quiz-btn" data-ans="branch">花树枝头</button><button type="button" class="v-quiz-btn" data-ans="seat">十瓣棕榈座</button></div>
        <div class="v-quiz-ans" hidden id="vis-quiz-ans" aria-live="polite"></div>
      </div>
      <div class="v-split">
        <div class="v-card fact"><h3>锦中所见</h3><p>含绶鸟口衔绶带，成双相向。成都博物馆将这种图案与丝绸之路上的文化往来联系起来，并介绍了它寄托幸福与好运的含义。</p></div>
        <div class="v-card art"><h3>画卷想象</h3><p>我们把花座移成两根花枝，留出一处空位，等另一只鸟循声而来。池边的游人、鹿与水榭都留在春庭里。</p></div>
      </div>
      <p class="g-collected">卷二《花树双禽》已入锦谱</p>
    </section>
    <div class="v-foot v-foot-split">
      <button class="v-return v-return-sub" id="vis-light" type="button">轻观呼吸点</button>
      <button class="v-return" id="vis-return" type="button">重回春庭 · 返回画卷</button>
    </div>`;
  const find=selector=>drawer.querySelector(selector);
  let current=motifs[0], mode='artifact', tab='guan',showSeat=false;
  let lastLayout='',rings=[];
  function lens(){
    const canvas=find('.g-lens canvas');
    if(!canvas || !image.naturalWidth)return;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(image,...current.crop,0,0,canvas.width,canvas.height);
    canvas.setAttribute('aria-label','展品局部放大，'+current.name);
    find('#g-caption').textContent=current.name+' · 局部';
    find('#g-reading').textContent=current.desc;
  }

  // An authored color key, deliberately kept separate from the photograph.
  function colorKey(index) {
    const c=find('#g-swatch canvas').getContext('2d');
    const dark='#623e34',pearl='#ffde91';
    const [ground,leaf,wing]=hues.map((h,i)=>i===index||!index?h.color:i===0?'#967044':'#736356');
    rect(c,0,0,310,144,ground);
    for(let i=0;i<70;i++){
      const a=tau*i/70;
      diamond(c,155+cos(a)*114,72+sin(a)*66,2,i%2?pearl:leaf);
    }
    for(const s of [-1,1]){
      c.save();if(s<0){c.translate(310,0);c.scale(-1,1)}
      path(c,[90,81,71,99,61,100,83,77,66,83,86,63],leaf,7);
      path(c,[106,77,111,94,108,101,117,101],dark,3);
      oval(c,106,70,25,17,dark);oval(c,106,69,24,16,pearl);
      path(c,[120,69,119,54,124,36,132,34],dark,13);
      path(c,[120,69,119,54,124,36,132,34],leaf,10);
      oval(c,132,34,12,8,dark);oval(c,132,34,10,7,pearl);
      diamond(c,136,32,2,dark);
      path(c,[141,33,151,34,141,36],dark,2);
      path(c,[148,36,144,43,151,58,146,68],dark,3);
      for(let i=0;i<7;i++)dot(c,146+round(sin(i*.86+2)*2),38+4*i,pearl,2);
      poly(c,[77,53,96,60,115,59,124,71,106,81,89,77],wing);
      rect(c,102,62,4,15,pearl);rect(c,96,68,16,4,pearl);
      for(let i=0;i<5;i++)diamond(c,83+12*i,104+round(11*sin(i*.58)),6,leaf);
      c.restore();
    }
    line(c,79,103,231,103,dark,2);
    for(let y=1;y<144;y+=3)rect(c,0,y,310,1,'#351f2d17');
    find('#g-dye-note').textContent=hues[index].desc;
    for(const b of drawer.querySelectorAll('[data-dye]'))b.setAttribute('aria-pressed',String(+b.dataset.dye===index));
  }
  function bind(selectTab,setMode) {
    find('#g-look').onclick=()=>{
      selectTab('xi');
      find('.v-motif.on').focus({preventScroll:true});
    };
    find('#g-bright').onclick=e=>{
      const on=find('.g-lens canvas').classList.toggle('brighter');
      e.currentTarget.setAttribute('aria-pressed',String(on));
      e.currentTarget.textContent=on?'还原亮度':'辅助提亮';
    };
    drawer.querySelectorAll('[data-dye]').forEach(b=>b.onclick=()=>colorKey(+b.dataset.dye));
    colorKey(0);
    if(!image.complete)image.addEventListener('load',lens,{once:true});
    drawer.querySelectorAll('.v-quiz-btn').forEach(b=>b.onclick=()=>{
      const correct=b.dataset.ans==='seat';
      const response=find('#vis-quiz-ans');
      response.hidden=false;
      response.textContent=(correct?'答对了。':'花枝是庭院里的落脚处。')+'看锦面上圈出的鸟足，两只鸟共立在十瓣棕榈座上。';
      showSeat=true;
      setMode('artifact');
    });
  }
  function render(nextMode,nextTab,motifId){
    mode=nextMode;tab=nextTab;lastLayout='';
    current=motifs.find(m=>m.id===motifId)||motifs[0];
    for(const b of drawer.querySelectorAll('[data-motif]'))b.setAttribute('aria-pressed',String(b.dataset.motif===current.id));
    if(tab==='xi')lens();
    rings=tab==='xi'?current.rings:tab==='yi'&&showSeat?motifs[2].rings:[];
    const nodes=mode==='scene'?['枝头 · 含绶鸟','水榭 · 画卷想象','团扇 · 画卷想象'].map(s=>`<g class="g-call"><path stroke="#ffe3a2" fill="none"/><rect fill="#132038ed" stroke="#d4a963bc" rx="4" height="24"/><text fill="#ffdf9e" font-size="12" text-anchor="middle">${s}</text></g>`).join(''):
      rings.map(()=>'<ellipse fill="#ffe09c13" stroke="#ffe79c" stroke-width="2" class="g-ring"/>').join('');
    overlay.innerHTML='<svg id="vis-svg" width="100%" height="100%">'+nodes+'</svg>';
  }
  function update(point,kx,ky,w,h,box,fold){
    const svg=overlay.firstElementChild;
    if(!svg)return;
    if(mode==='scene'){
      svg.style.opacity=smooth(1-fold*5);
      const l=GARDEN_LADY;
      [[374,200,gardenD(360),55,-86],[691,232,gardenD(298),56,-91],[l.x+l.fanX,l.y+l.fanY,gardenD(371),83,69]].forEach(([x,y,d,dx,dy],i)=>{
        const g=svg.children[i];
        if(!g)return;
        const [line,bg,txt]=g.children;
        const [sx,sy]=point(x,y,d).map((v,j)=>v*(j?ky:kx));
        const width=ceilText(txt)+16,cx=clamp(sx+dx*kx,width/2+4,w-width/2-4),cy=clamp(sy+dy*ky,15,h-15);
        line.setAttribute('d',`M${sx},${sy}L${cx},${cy}`);
        bg.setAttribute('x',cx-width/2);bg.setAttribute('y',cy-12);bg.setAttribute('width',width);
        txt.setAttribute('x',cx);txt.setAttribute('y',cy+4);
      });
    }else{
      svg.style.opacity=smooth((fold-.8)/.2);
      if(fold<.8||!svg.children.length)return;
      const key=[box.left,box.top,box.width,box.height].join();
      if(key===lastLayout)return;
      lastLayout=key;
      rings.forEach(([x,y,rx,ry],i)=>{
        const e=svg.children[i],sx=box.width/TANG_WINDOW.sourceW,sy=box.height/TANG_WINDOW.sourceH;
        e.setAttribute('cx',box.left+sx*x);e.setAttribute('cy',box.top+sy*y);
        e.setAttribute('rx',max(5,rx*sx));e.setAttribute('ry',max(4,ry*sy));
      });
    }
  }
  function ceilText(text) {return Math.ceil(text.getComputedTextLength?.()||100)}
  return {markup,bind,render,update};
}
