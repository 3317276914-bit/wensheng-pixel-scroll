const {chromium}=require('playwright'),{pathToFileURL}=require('url'),path=require('path'),assert=require('assert');
(async()=>{
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-webgl']});
try{
let errors=[];
const page=await browser.newPage({viewport:{width:1440,height:810},acceptDownloads:true,offline:true});
page.on('pageerror',e=>errors.push(e.message));
page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())});
const dest='../验证记录/平面版';
let snap=async(name,opt={})=>page.screenshot({path:dest+name+'.png',...opt});
await page.goto(pathToFileURL(path.resolve(process.argv[2]||'纹生·星汉长明.html')).href);
await page.waitForTimeout(1900);
assert(await page.evaluate(()=>typeof THREE==='undefined'&&opening===1&&screen instanceof CanvasRenderingContext2D));
await snap('正面');
await page.locator('#sound').click(); assert(await page.evaluate(()=>enabled));
await page.locator('#sound').click(); assert(await page.evaluate(()=>!enabled));
await page.locator('#full').click(); await page.waitForFunction(()=>!!document.fullscreenElement,null,{timeout:3000});await page.locator('#full').click(); await page.waitForFunction(()=>!document.fullscreenElement,null,{timeout:3000});
for(let id of ['#star0','#star1','#star2','#star3','#star4','#fire'])await page.locator(id).click({timeout:3000});
await page.mouse.move(720,401);await page.waitForTimeout(1600);
await snap('烽燧',{clip:{x:845,y:181,width:295,height:240}});await snap('旅马',{clip:{x:160,y:172,width:500,height:390}});
let download=page.waitForEvent('download',{timeout:5000});await page.locator('#save').click();await (await download).saveAs(dest+'导出.png');
await page.waitForTimeout(2400);
for(let [x,y] of [[1,1],[-1,-1],[-1,1],[1,-1]]){
await page.mouse.move(720,430);await page.mouse.down();await page.mouse.move(720-x*370,430+y*180);await page.waitForTimeout(820);
let bounds=await page.evaluate(()=>({yaw,tilt,bb:[-1,1].flatMap(s=>[-1,1].map(p=>atEdge(p<0?257:429,s)))}));
console.log(bounds);assert(Math.abs(bounds.yaw-x*15)<.1&&Math.abs(bounds.tilt-y*5)<.1);assert(bounds.bb.every(([x,y])=>x>0&&x<960&&y>0&&y<540));
await snap('转角'+x+'_'+y);await page.mouse.up();await page.waitForFunction(()=>Math.abs(yaw)<.05&&Math.abs(tilt)<.05)
}
await page.waitForTimeout(1600);assert(await page.evaluate(()=>yaw===0&&tilt===0&&lit.every(Boolean)&&fire));
await page.locator('#again').click();await page.waitForTimeout(1850);assert(await page.evaluate(()=>!lit.some(Boolean)&&!fire));
await page.locator('#star2').focus();await page.keyboard.press('Enter');assert(await page.evaluate(()=>lit[2]));await page.locator('#again').click();
await page.locator('#hint').click();for(let id of ['#horse','#lake','#tree','#fire'])await page.locator(id).click({timeout:3500});assert(await page.evaluate(()=>Object.values(effects).every(x=>x>0)));
await page.setViewportSize({width:390,height:844});await page.waitForTimeout(400);await snap('竖屏');assert.equal(errors.length,0,errors.join('\n'));console.log('PASS');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
