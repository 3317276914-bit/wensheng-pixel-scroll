// 用《踏雪寻梅》原版画台生成独立试演和本地六卷预览，正式合订页只读。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p,'utf8');
const root=path.resolve(__dirname,'../../..'),src=path.join(root,'开发源文件/雪与雨');
const base=require(path.join(src,'build.cjs'));
const page=base.bundle().replace("location.hash!=='#v5'","location.hash==='#v6'");
const player=base.volume();
new Function(player);
const dir=path.resolve(process.argv[2]||path.join(__dirname,'预览'));
fs.mkdirSync(path.join(dir,'js'),{recursive:true});
fs.writeFileSync(path.join(dir,'play.html'),page);
fs.writeFileSync(path.join(__dirname,'试玩.html'),page);
const stamp=Date.now(),book=read(path.join(root,'纹生·星汉长明.html'));
let id=0,count=0;
const index=book.replace(/<script>([\s\S]*?)<\/script>/g,(m,s)=>{
 if(s.includes('function createSeasonPlayer(host)')){s=player;count++}
 const name='js/book-'+(id++)+'.js',dest=path.join(dir,name);
 if(!fs.existsSync(dest)||read(dest)!==s)fs.writeFileSync(dest,s);
 return '<script defer src="'+name+'?v='+stamp+'"></script>'
});
assert.equal(count,1);
fs.writeFileSync(path.join(dir,'index.html'),index);
if(process.argv[3]){
 const dest=path.resolve(process.argv[3]);
 assert(!dest.startsWith(root+path.sep));
 const full=book.replace(/<script>([\s\S]*?)<\/script>/g,(m,s)=>s.includes('function createSeasonPlayer(host)')?'<script>'+player.replace(/<\/script/gi,'<\\/script')+'</script>':m);
 fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,full);
}
console.log('已生成独立及六卷预览',id,'段脚本，仅替换',count,'段');
