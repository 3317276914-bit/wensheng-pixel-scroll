function createSeasonPlayer(host){
 const original=originalSeason(host),cv=host.canvas;
 const main=createMirror({...host,wide:true},/*images*/,original);
 const handlers={};
 for(const k of ['onpointerdown','onpointerup','onpointermove','onpointerleave','onlostpointercapture','onpointercancel'])handlers[k]=cv[k];
 let scene=original;
 return new Proxy({load(n,enabled){
  scene.stop();scene=n===5?main:original;
  if(scene===original)Object.assign(cv,handlers);
  Promise.resolve(scene.load(n,enabled)).catch(host.error)
 }},{get:(obj,key)=>key==='load'?obj.load:scene[key]})
}
