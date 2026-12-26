// node src/build.cjs [--audio] . Requires Node 20 or newer. No external packages.
const fs=require('node:fs'),path=require('node:path');
process.chdir(path.resolve(__dirname,'..'));
for(const f of ['src/compose','src/score','src/render','library/catalog','assets/samples'])require('../'+f+'.js');
const X=globalThis.XY,C=globalThis.XY_CATALOG;
const score=X.compose();
fs.mkdirSync('score',{recursive:true});
fs.writeFileSync('score/Shanhe.musicxml',X.xml(score));
fs.writeFileSync('score/Shanhe.mid',X.midi(score));
const guides=C.filter(t=>t.index%10<2);
let md='# 地域曲库 · 50 首\n\n[回到网页入口](../README.md)\n\n点击曲名查看央视网演出。每个地区选取十首器乐、乐团演出或声乐作品。地域归类依据素材或传播脉络，不能概括当地所有音乐。网页中的 50 段示范由独立设计的音型生成，均可离线试听。每区另附两段 12 秒的 MP3，供课堂直接播放。\n';
for(const [i,r] of X.regions.entries()){
  md+='\n## '+r.name+'\n\n'+r.voice+'。\n\n| 参考曲目 | 地域线索 | 类型 | 聆听提示 | 离线示范主奏 |\n|---|---|---|---|---|\n';
  for(const t of C.filter(t=>t.r===i)){
    let j=guides.indexOf(t),name=X.parts[t.lead].name;
    md+='| ['+t.title+']('+t.url+') | '+t.place+' | '+t.genre+' | '+t.hint+' | '+(j<0?name:'['+name+' · MP3](./'+String(j+1).padStart(2,'0')+'.mp3)')+' |\n';
  }
}
md+='\n## 地域考据\n\n- [央视《文化大百科》介绍《梁祝》的越剧素材](https://tv.cctv.com/2012/07/30/VIDE1355155966348510.shtml)\n- [北京市政府转载香港竹韵小集节目说明，含《彩云追月》与粤乐的关系及《步步高》](https://www.beijing.gov.cn/renwen/sy/whkb/202302/t20230222_2922356.html)\n- [央视《中国文艺》介绍《春节序曲》与陕北秧歌](https://tv.cctv.com/2025/02/02/VIDEL0fj4qXMx55c8w7Idpw8250202.shtml)\n- [北京大学百周年纪念讲堂介绍《走西口》和《对花》的民歌素材](https://hall.pku.edu.cn/hdgp/zxyc/l/3efe4b0621af4daea3cc0b31813dcbcd.htm)\n- [央视《民歌中国》中的四川民歌《太阳出来喜洋洋》](https://tv.cctv.com/2026/07/03/VIDEjQmMeUJJSM5xOmy0frtc260703.shtml)\n- [央视《中国影像方志》山东费县篇](https://tv.cctv.com/2019/09/08/VIDESRQmlKqgGVrch2X2tbg9190908.shtml)\n';
fs.writeFileSync('library/README.md',md);
if(process.argv.includes('--audio')){
  const {execFileSync}=require('node:child_process');
  fs.mkdirSync('audio',{recursive:true});
  function encode(dest,sound,name){
    const args=['-y','-loglevel','error','-f','wav','-i','pipe:0','-ar','44100','-b:a','192k','-metadata','title='+name,'-metadata','artist=乡音新奏',dest];
    execFileSync(process.env.FFMPEG || 'ffmpeg',args,{input:X.wav(sound),windowsHide:true});
  }
  guides.forEach((t,j)=>encode('library/'+String(j+1).padStart(2,'0')+'.mp3',X.render(X.compose(X.regions.map((_,i)=>i===t.r?100:0),0,false,t.index),'all',0,4),X.regions[t.r].name+' · '+X.parts[t.lead].name+'创编示范'));
  encode('audio/Shanhe.mp3',X.render(score),score.title);
  encode('audio/Theme.mp3',X.render(score,'theme'),'山河乡韵 · 主旋律');
  encode('audio/Backing.mp3',X.render(score,'backing'),'山河乡韵 · 伴奏');
}
console.log('Score and library ready.',score.events.length,'notes.');

