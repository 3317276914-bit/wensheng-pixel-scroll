const {chromium}=require('playwright'),{pathToFileURL}=require('url'),path=require('path'),assert=require('assert');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-webgl']});
 try{
 const pg=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,offline:true,deviceScaleFactor:2,reducedMotion:'reduce'});
 const errors=[],dir='../验证记录/平面版';
 pg.on('pageerror',e=>errors.push(e.message));
 await pg.goto(pathToFileURL(path.resolve(process.argv[2]||'纹生·星汉长明.html')).href);
 console.log('Ready in ms',await pg.evaluate(()=>performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd));
 for(const [width,height] of [[390,844],[844,390],[320,570]]){
 await pg.setViewportSize({width,height});await pg.waitForTimeout(300);
 let result=await pg.evaluate(()=>({canvas:!!screen&&!!screen.getImageData,targets:pins.map(({b})=>{
 const rect=b.getBoundingClientRect(),x=rect.left+rect.width/2,y=rect.top+rect.height/2;
 return [b.id,document.elementFromPoint(x,y).id]})}));
 const sizes=await pg.evaluate(()=>[innerWidth,innerHeight,main.clientWidth,main.clientHeight,visualViewport.width,visualViewport.height,visualViewport.scale,document.documentElement.scrollWidth]);
 console.log('Viewport',sizes);assert(sizes[2]===width&&sizes[3]===height&&Math.abs(sizes[6]-1)<.01);
 assert(result.canvas);assert(result.targets.every(([a,b])=>a===b));
 for(const id of ['star0','star1','star2','star3','star4','horse','lake','tree','fire'])await pg.locator('#'+id).tap({timeout:3000});
 await pg.waitForTimeout(300);
 assert(await pg.evaluate(()=>lit.every(Boolean)&&fire&&Object.values(effects).every(v=>v>=0)));
 await pg.screenshot({path:dir+'触屏'+width+'.png'});
 const touch=await pg.context().newCDPSession(pg);
 const send=(type,x,y)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]});
 await send('touchStart',width*.54,height*.49);await send('touchMove',width*.16,height*.7);
 await pg.waitForFunction(()=>yaw>13&&tilt>4,{},{timeout:2000});await send('touchEnd');
 await pg.waitForFunction(()=>Math.abs(yaw)<.05&&Math.abs(tilt)<.05,{},{timeout:2500});
 await pg.locator('#again').tap();await pg.waitForTimeout(200);assert(await pg.evaluate(()=>!lit.some(Boolean)&&!fire));
 console.log('Touch passed',width,height);
 }
 assert.equal(errors.length,0,errors.join(' '));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
