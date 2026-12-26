// Usage: node tools/standalone.cjs [path/to/output.html]
const fs=require('node:fs'),path=require('node:path');
const file=path.resolve(process.argv[2]||'乡音新奏.html');
process.chdir(path.resolve(__dirname,'..'));
const read=p=>fs.readFileSync(p,'utf8');
const assets={pdf:fs.readFileSync('score/Shanhe.pdf').toString('base64'),
  credits:fs.readFileSync('assets/MS-Basic-LICENSE.md').toString('base64')};
const html=read('index.html').replace('<link rel="stylesheet" href="src/style.css">',()=>'<style>'+read('src/style.css')+'</style>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,p)=>'<script>\n'+(p==='src/app.js'?'globalThis.XY_embedded='+JSON.stringify(assets)+';\n':'')+read(p).replace(/<\/script/gi,'<\\/script')+'\n</script>');
fs.writeFileSync(file,html);
console.log('Generated standalone HTML, bytes:',Buffer.byteLength(html));
