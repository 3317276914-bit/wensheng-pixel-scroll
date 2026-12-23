const fs = require('node:fs');
const path = require('node:path');

const srcDir = __dirname;
const outFile = path.resolve(srcDir, '..', '纹生·星汉长明.html');
const read = f => fs.readFileSync(path.join(srcDir, f), 'utf8').trim();

const html = read('index.html').replace(
  /<script src="(.*?)"><\/script>/g,
  (_, src) => '<script>\n' + read(src).replace(/<\/script/gi, '<\\/script') + '\n</script>'
);

fs.writeFileSync(outFile, html, 'utf8');
console.log(`Built ${path.relative(process.cwd(), outFile)} (${Buffer.byteLength(html, "utf8")} bytes)`);
