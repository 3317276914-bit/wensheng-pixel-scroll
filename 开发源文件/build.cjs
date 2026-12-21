const fs=require('node:fs');
const read=f=>fs.readFileSync(f,'utf8').trim();
let html=read('index.html').replace(/<script src="(.*?)"><\/script>/g,(_,src)=>'<script>\n'+read(src).replace(/<\/script/gi,'<\\/script')+'\n</script>');
fs.writeFileSync('纹生·星汉长明.html',html);

