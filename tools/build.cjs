// node tools/build.cjs [--audio] . Requires Node 20 or newer. No external packages.
const fs=require('node:fs'),path=require('node:path');
process.chdir(path.resolve(__dirname,'..'));
for(const f of ['src/compose','src/score','src/render','library/catalog','assets/samples'])require('../'+f+'.js');
const X=globalThis.XY,C=globalThis.XY_CATALOG,F=globalThis.XY_FOLK;
const score=X.compose();
fs.mkdirSync('score',{recursive:true});
fs.writeFileSync('score/Shanhe.musicxml',X.xml(score));
fs.writeFileSync('score/Shanhe.mid',X.midi(score));
let md='# 地域曲库\n\n本目录收录十首乐团演出索引。点击作品名进入央视网原演出页，需联网。地区按音乐素材或传播传统归类，演出团体所在地可能不同。下表的本地示范是《山河乡韵》在相应地区权重为 100% 时的四小节片段，时长 12 秒，可在网页曲库直接试听。所有示范均为原创练习，与左栏作品相互独立。未收录第三方录音或扒谱。\n\n|地区|作品及出处|演出版本|聆听提示|本地原创示范|\n|---|---|---|---|---|\n';
for(const t of C)md+='|'+X.regions[t.r].name+' · '+t.place+'|['+t.title+']('+t.url+')|'+t.credit+'|'+t.hint+'|['+t.study+'](./'+t.id+'.mp3) · 第 '+(t.bar+1)+'–'+(t.bar+4)+' 小节|\n';
md+='\n## 民歌对照\n\n['+F.title+']('+F.url+')，'+F.place+'，'+F.credit+'。这是一首另列的声乐示例，方便课堂上比较人声和器乐的分句。它不占乐团曲目名额，也不单独占用权重。\n';
md+='\n## 地域考据\n\n- [央视《文化大百科》介绍《梁祝》的越剧素材](https://tv.cctv.com/2012/07/30/VIDE1355155966348510.shtml)\n- [北京市政府转载香港竹韵小集节目说明，含《彩云追月》与粤乐的关系及《步步高》](https://www.beijing.gov.cn/renwen/sy/whkb/202302/t20230222_2922356.html)\n- [央视《中国文艺》介绍《春节序曲》与陕北秧歌](https://tv.cctv.com/2025/02/02/VIDEL0fj4qXMx55c8w7Idpw8250202.shtml)\n- [北京大学百周年纪念讲堂介绍《走西口》和《对花》的民歌素材](https://hall.pku.edu.cn/hdgp/zxyc/l/3efe4b0621af4daea3cc0b31813dcbcd.htm)\n- [央视《民歌中国》中的四川民歌《太阳出来喜洋洋》](https://tv.cctv.com/2026/07/03/VIDEjQmMeUJJSM5xOmy0frtc260703.shtml)\n- [央视《中国影像方志》山东费县篇](https://tv.cctv.com/2019/09/08/VIDESRQmlKqgGVrch2X2tbg9190908.shtml)\n';
fs.writeFileSync('library/README.md',md);
if(process.argv.includes('--audio')){
  const {execFileSync}=require('node:child_process');
  fs.mkdirSync('audio',{recursive:true});
  function encode(dest,sound,name){
    const args=['-y','-loglevel','error','-f','wav','-i','pipe:0','-ar','44100','-b:a','192k','-metadata','title='+name,'-metadata','artist=乡音新奏',dest];
    execFileSync(process.env.FFMPEG || 'ffmpeg',args,{input:X.wav(sound),windowsHide:true});
  }
  for(const t of C)encode('library/'+t.id+'.mp3',X.render(X.compose(X.regions.map((_,i)=>i===t.r?100:0)),'all',t.bar,4),t.study);
  encode('audio/Shanhe.mp3',X.render(score),score.title);
  encode('audio/Theme.mp3',X.render(score,'theme'),'山河乡韵 · 主旋律');
  encode('audio/Backing.mp3',X.render(score,'backing'),'山河乡韵 · 伴奏');
}
console.log('Score and library ready.',score.events.length,'notes.');
