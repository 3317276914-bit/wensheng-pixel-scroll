'use strict';
// Offline regression checks for the gallery and the pass. Run from the source
// directory with "node gallery.cjs" after build.cjs. Optional target is argv[2].
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const executablePath = [process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && fs.existsSync(p));
const file = path.resolve(__dirname, process.argv[2] || '../纹生·星汉长明.html');
const out = path.resolve(__dirname, process.env.GALLERY_SHOTS || '../验证记录/锦江新馆/成品');
fs.mkdirSync(out,{recursive:true});

// Measure footprints on an isolated copy of the scene. A screen-space hit
// test alone misses a column whose foot is hidden behind the central plinth.
async function checkClearance(page){
  const measurements=await page.evaluate(()=>{
    const engine=createMuseumEngine(document.createElement('canvas'));
    const state={mood:0},space=createTerrace(engine,state);
    const {pick,cube,lathe}=space;
    const shapes=[],bases=[];
    let selected=0,plinth;
    space.pick=(id,...args)=>{selected=id;pick(id,...args)};
    space.cube=(x,y,z,w,d,h,finish)=>{
      if(z<0&&w>100&&d>100)bases.push([x,y,w,d]);
      if(z<50&&z+h>10&&selected!==1)shapes.push({x,y,w,d,r:0});
      cube(x,y,z,w,d,h,finish);
    };
    space.lathe=(x,y,z,profile,...args)=>{
      const r=Math.max(...profile.filter((_,i)=>i%2));
      if(r>45)plinth={x,y,r};
      else if((z<50||selected===13)&&selected!==1)shapes.push({x,y,w:0,d:0,r,lamp:selected===13});
      lathe(x,y,z,profile,...args);
    };
    createPavilion(engine,{VITRINE:1,TRACK_LIGHTS:13},weavePanels(),state,space).bake();
    const {x:u,y:v,r:radius}=plinth;
    const distance=({x,y,w,d,r})=>Math.hypot(Math.max(0,x-u,u-x-w),Math.max(0,y-v,v-y-d))-radius-r;
    return {bases,clearance:Math.min(...shapes.map(distance)),
      lamp:Math.min(...shapes.filter(s=>s.lamp).map(distance))};
  });
  assert.deepEqual(measurements.bases,[[-2,-2,418,370]]);
  assert(measurements.clearance>=24,'blocked path around the plinth');
  assert(Number.isFinite(measurements.lamp)&&measurements.lamp>40,'lamp moved into the aisle');
  console.log('Floor clearance',measurements);
}

// Compare the light contribution on bare plaster and timber, away from lamp
// rims. Subtracting the unlit frame preserves intentional wood grain and seams.
async function checkLighting(page){
  const result=await page.evaluate(()=>{
    const engine=createMuseumEngine(document.createElement('canvas'));
    const state={mood:0,trackLightsOn:true,pillarLanternOn:true,
      incenseOn:true,dyeLightOn:true,ped4LanternOn:true};
    const space=createTerrace(engine,state);
    const room=createPavilion(engine,{},weavePanels(),state,space);
    const {W,ground,weather}=engine;
    const luma=c=>.299*(c>>>16)+.587*(c>>8&255)+.114*(c&255);
    function average(){
      let total=0,n=0;
      for(let k=0;k<ground.length;k++)if(!weather[k]&&space.elevation[k]>=0){
        total+=luma(ground[k]);n++;
      }
      return Math.round(total/n);
    }
    function patch(on,x,y,w,h){
      const change=k=>luma(on[k])-luma(ground[k]);
      let sum=0,peak=0;
      for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
        const k=j*W+i,d=change(k);
        sum+=d;
        peak=Math.max(peak,Math.abs(d-change(k+1)),Math.abs(d-change(k+W)));
      }
      return {mean:Math.round(sum/(w*h)),peak:Math.ceil(peak)};
    }
    room.bake();
    const dusk=average(),lit=ground.slice();
    state.pillarLanternOn=false;
    room.bake();
    const upperWall=patch(lit,554,115,12,13),lowerWall=patch(lit,540,162,26,12);
    const railOnly=ground.slice();
    state.trackLightsOn=false;
    room.bake();
    const floor=patch(railOnly,563,265,15,16);
    state.trackLightsOn=state.pillarLanternOn=true;
    state.mood=1;room.bake();
    const night=average();
    state.mood=4;room.bake();
    state.mood=0;room.bake();
    return {dusk,night,upperWall,lowerWall,floor,restored:ground.every((c,i)=>c===lit[i])};
  });
  console.log('Interior luminance and light gradients',result);
  for(const key of ['upperWall','lowerWall','floor']){
    assert(result[key].mean>10,key+' receives too little lantern light');
    assert(result[key].peak<12,key+' has a sharp jump in the lantern shadow');
  }
  assert(result.dusk>105&&result.dusk<145&&result.night>80&&result.night<result.dusk-10);
  assert(result.restored,'relighting after snow changed the dusk frame');
}

async function check(useGL) {
  const browser = await chromium.launch({executablePath, headless:true,
    args: useGL ? ['--enable-unsafe-swiftshader'] : ['--disable-webgl']});
  const name = useGL ? 'WebGL2' : 'Canvas 2D';
  const page = await browser.newPage({offline:true,viewport:{width:1824,height:1134},hasTouch:true});
  page.setDefaultTimeout(14000);
  const errors = [];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',line=>{if(line.type()==='error')errors.push(line.text())});
  page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))errors.push(r.url())});
  const snap = (label,opts={}) => page.screenshot({path:path.join(out,name+'-'+label+'.png'),...opts});
  const state = () => page.evaluate(()=>{
    const s=window.__WENSHENG__.state;
    return {mode:s.workshopMode,renderer:s.workshopRenderer,mood:s.mood,inWorkshop:s.inWorkshop,
      enabled:s.enabled,count:s.collectedCount,renderMode:s.renderMode,volume:s.volume};
  });
  const stage=page.locator('#ws-stage');
  const point=async(x,y)=>{
    const r=await stage.boundingBox();
    return [r.x+r.width*x/856,r.y+r.height*y/548];
  };
  const shotHall=async()=>{
    await page.mouse.move(1,1);
    await page.waitForTimeout(360);
  };
  const waitHall=()=>page.waitForFunction(()=>window.__WENSHENG__?.state.workshopMode==='hall');
  const waitScroll=()=>page.waitForFunction(()=>!window.__WENSHENG__.state.inWorkshop);
  const waitOpen=async()=>{
    await waitScroll();
    await page.evaluate(()=>window.__WENSHENG__.skipIntro());
    await page.waitForFunction(()=>window.__WENSHENG__.state.opening===1 && !document.querySelector('#targets').inert);
  };
  try{
    // Observe scheduled audio without replacing the application handler.
    await page.addInitScript(()=>{
      window.__purrCount=0;
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        if(this.buffer && Math.abs(this.buffer.duration-1.95)<.001) window.__purrCount++;
        return start.apply(this,args);
      };
    });
    await page.goto(pathToFileURL(file).href);
    assert.equal((await state()).renderer,name);
    await waitHall();
    await shotHall();
    assert.equal(await page.locator('.ws-chapter').count(),6);
    assert(!await page.isVisible('#ws-shelf'));
    await snap('蜀锦馆');
    if(!useGL){
      await checkClearance(page);
      await checkLighting(page);
    }
    const initial=await state();
    console.log(initial);
    assert.equal(initial.mood,'暮色余晖');
    const anchors=await page.locator('#ws-signs .ws-sign').evaluateAll(labels=>labels.map(s=>[
      Math.round(parseFloat(s.style.left)*8.56),Math.round(parseFloat(s.style.top)*5.48),
      s.getAttribute('aria-label')
    ]));
    assert.equal(anchors.length,15);
    // Use the actual canvas, with the labels closed. The centre of every
    // keyboard target should also be a mouse target for the same object.
    for(const [x,y,label] of anchors){
      await page.mouse.move(...await point(x+.45,y+.45));
      assert(await page.isVisible('#ws-tip'),label+' is not visible');
      assert.equal(await page.innerText('#ws-tip'),label);
    }
    // The stand was removed from the path. Neither the landing, the step
    // nor the floor between the other exhibits should trigger an action.
    for(const [x,y] of [[503,321],[562,329],[536,354],[294,300]]){
      await page.mouse.move(...await point(x,y));
      assert(!await page.isVisible('#ws-tip'),'obstruction at '+x+','+y);
    }
    for (const [x,y] of [[554,260],[550,140],[584,216],[255,325]]){
      await page.mouse.click(...await point(x,y));
      await shotHall();
      await page.mouse.click(...await point(x,y));
      await shotHall();
      assert.deepEqual(await state(),initial);
    }
    await page.mouse.click(...await point(223,229));
    assert(await page.isVisible('#jp-close'));
    await page.keyboard.press('Escape');
    await page.mouse.click(...await point(617,165));
    assert.match(await page.innerText('#ws-note'),/垂锦/);
    const cat=await point(289,375);
    await page.mouse.move(...cat);
    assert.match(await page.innerText('#ws-tip'),/三花/);
    await page.mouse.click(...cat);
    await page.mouse.move(0,0);
    await page.waitForFunction(()=>window.__purrCount===1);
    await page.waitForTimeout(650);
    const box=await stage.boundingBox();
    await snap('小三花',{clip:{x:box.x+box.width*236/856,y:box.y+box.height*326/548,
      width:box.width*124/856,height:box.height*95/548}});
    assert.deepEqual(await state(),initial);
    await page.click('#ws-sound');
    assert.equal((await state()).enabled,!initial.enabled);
    await page.click('#ws-sound');
    assert.equal((await state()).enabled,initial.enabled);
    // All six volumes open directly from their museum textile exhibits.
    for (const [i,x,y] of [[2,182,180],[3,488,119],[4,606,392],[5,460,414],[6,172,315]]){
      await page.mouse.move(...await point(x,y));
      const tip=await page.innerText('#ws-tip');
      assert(tip.includes('卷'+'一二三四五六'[i-1]),'volume '+i+' got '+tip);
      await page.mouse.click(...await point(x,y));
      await waitOpen();
      assert.equal((await state()).volume,i);
      assert.equal(await page.locator('#star0').count(),0);
      await page.waitForSelector(['#branch','#bough','#lamp','#plum','#eaves'][i-2]);
      await snap(['卷二春庭','卷三浣花春晓','卷四灯火丰年','卷五踏雪寻梅','卷六锦城听雨'][i-2]);
      await page.click('#back-ws');await waitHall();await shotHall();
      assert.equal((await state()).mood,initial.mood);
      assert.equal(await page.evaluate(()=>window.__purrCount),1);
    }
    await page.click('#ws-shelf-btn');
    await shotHall();
    assert(await page.isVisible('.ws-book[data-vol="1"]'));
    assert(await page.isVisible('.ws-book.ready[data-vol="2"]'));
    assert(await page.isVisible('.ws-book.ready[data-vol="3"]'));
    assert(await page.isVisible('.ws-book.ready[data-vol="4"]'));
    assert(await page.isVisible('.ws-book.ready[data-vol="5"]'));
    assert(await page.isVisible('.ws-book.ready[data-vol="6"]'));
    assert.equal(await page.locator('.ws-book.ready').count(),6);
    const cards=await page.locator('#ws-shelf').boundingBox();
    const room=await stage.boundingBox();
    assert(room.y+room.height<cards.y);
    await snap('六卷展签');
    await page.keyboard.press('Escape');
    await page.click('#ws-jinpu-btn');
    assert(await page.isVisible('#jp-close'));
    await page.keyboard.press('Escape');
    await page.click('#ws-zoom');
    assert((await stage.boundingBox()).width>box.width);
    await page.mouse.move(870,800);await page.mouse.down();await page.mouse.move(690,570);await page.mouse.up();
    assert((await state()).inWorkshop);
    await page.keyboard.press('Escape');
    await page.keyboard.press('h');
    assert(await page.locator('#workshop').evaluate(el=>el.classList.contains('quiet-view')));
    await page.keyboard.press('h');
    await page.click('#ws-replay-intro');
    assert.equal((await state()).mode,'prologue');
    await page.click('#ws-fx');await waitHall();
    // Tap a window, then use the tool to cycle through the other scenes.
    await page.touchscreen.tap(...await point(327,110));
    assert.equal((await state()).mood,'星夜灯影');
    await page.mouse.move(1,1);
    await page.waitForSelector('#ws-note:not(.on)',{state:'attached'});
    await page.waitForTimeout(380);
    await snap('星夜灯影');
    for(const mood of ['锦城细雨','晨间开馆','江楼暮雪','暮色余晖']){
      await page.click('#ws-mood-btn');
      await shotHall();
      assert.equal((await state()).mood,mood);
      if(mood!=='暮色余晖'){
        await page.waitForSelector('#ws-note:not(.on)',{state:'attached'});
        await page.waitForTimeout(400);
        await snap(mood);
      }
    }
    assert.equal((await state()).mood,initial.mood);
    // Enter through the loom and sample the actual distant silhouette.
    const loom=await point(667,251);
    await page.mouse.move(...loom);
    assert.match(await page.innerText('#ws-tip'),/织机/);
    await page.mouse.click(...loom);
    await waitOpen();await shotHall();
    assert.equal((await state()).volume,1);
    assert.equal(await page.locator('#branch').count(),0);
    await snap('卷一晨光');
    const contrast=await page.evaluate(()=>{
      const {ctx,ridges,X,Y}=window.__WENSHENG__.state;
      const bright=(x,y)=>{
        const px=ctx.getImageData(X-480+x,Y+y,1,1).data;
        return (.299*px[0]+.587*px[1]+.114*px[2])/21;
      };
      let sky=0,stone=0;
      for(let x=456;x<=476;x++){
        const line=ridges[0].getImageData(x,170,1,60).data;
        let y=0;
        while(y<60 && line[y*4+3]<220)y++;
        if(y===60)throw Error('Missing ridge');
        sky+=bright(x,y+166);
        stone+=bright(x,y+181);
      }
      return [Math.round(sky),Math.round(stone)];
    });
    console.log('Pass luminance, sky and rock:',contrast);
    assert(contrast[0]>contrast[1]+20,'dawn must be behind the pass');
    await page.click('#decode');
    await page.click('[data-tab="yi"]');
    assert.equal((await state()).count,1);
    await page.click('#vis-close');
    await page.click('#back-ws');await waitHall();
    assert.equal((await state()).count,1);
    await page.touchscreen.tap(...await point(397,281));
    await waitOpen();
    await page.click('#back-ws');await waitHall();
    await page.setViewportSize({width:390,height:844});
    await shotHall();
    await snap('竖屏');
    await page.tap('#ws-zoom');
    await page.waitForTimeout(320);
    await snap('竖屏放大');
    await page.tap('#ws-zoom');
    await page.touchscreen.tap(...await point(289,375));
    await page.waitForFunction(()=>window.__purrCount===2);
    assert.equal((await state()).mode,'hall');
    assert.deepEqual(errors,[]);
    console.log('PASS',name,'gallery, interactions, loom, study, progress, touch');
  }finally{
    if(errors.length)console.log(errors);
    await browser.close();
  }
}
(async()=>{
  await check(true);
  await check(false);
})().catch(e=>{console.error(e);process.exitCode=1});
