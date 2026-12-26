const assert=require('node:assert/strict'), fs=require('node:fs');
for(const f of ['src/compose','src/score','src/render','library/catalog','assets/samples'])require('../'+f+'.js');
const X=globalThis.XY;
const bounds=[[62,92],[60,96],[58,88],[50,90],[34,72],[41,77],[54,82],[40,72],[36,55],[36,92],[55,100],[55,100],[55,96],[48,81],[36,78],[28,60],[62,90],[50,92],[28,52],[40,72],[50,81],...[36,38,49,76,54].map(n=>[n,n])];
let count=0;
function check(w,s,q=false,f=-1){
  const song=X.compose(w,s,q,f),p=X.parts.map(()=>Array(1024).fill(null)),chs=new Set;
  assert.equal(song.weights.reduce((a,b)=>a+b),100);
  assert.equal(song.route.length,X.PHRASES);
  for(let i=0;i<5;i++)assert(Math.abs(song.route.filter(r=>r===i).length-X.PHRASES*song.weights[i]/100)<1.00001);
  for(const e of song.events){
    const [low,high]=bounds[e.p];
    assert(e.n>=low&&e.n<=high,'range '+JSON.stringify(e));
    assert(e.v>=1&&e.v<=127);
    assert(e.at+e.d<=8);
    for(let j=e.t;j<e.t+e.d;j++){
      assert(!p[e.p][j],'overlap '+JSON.stringify(e));
      p[e.p][j]=e;
      const key=[X.parts[e.p].port,X.parts[e.p].channel,e.n,j].join('/');
      assert(!chs.has(key),'MIDI overlap '+JSON.stringify(e));
      chs.add(key);
    }
  }
  for(let m=0;m<X.BARS;m++)assert(song.events.some(e=>e.m===m&&e.role==='theme'));
  const xml=X.xml(song),midi=X.midi(song);
  assert.equal(xml.match(/<part id=/g).length,26);
  assert.equal(xml.match(/<measure number=/g).length,26*X.BARS);
  for(const z of xml.matchAll(/<measure number="\d+">([\s\S]*?)<\/measure>/g)){
    assert.equal([...z[1].matchAll(/<duration>(\d+)<\/duration>/g)].reduce((a,b)=>a+Number(b[1]),0),8);
  }
  assert.equal(xml.match(/<(?:pitch|unpitched)>/g).length,song.events.length);
  assert.equal(midi[11],27);count++;
}
for(let i=0;i<5;i++){
  for(let s=0;s<4;s++)check(X.regions.map((_,j)=>i===j?100:0),s);
  for(let v=0;v<=100;v++){
    const w=X.moveWeight(X.defaults,i,v);assert.equal(w[i],v);assert.equal(w.reduce((a,b)=>a+b,0),100);
  }
}
for(let i=0;i<100;i++)check(X.regions.map((_,j)=>(j*79+i*31+i*j*11)%101),i);
const song=X.compose();check(X.defaults,0);
assert.equal(X.xml(song),fs.readFileSync(__dirname+'/../score/Shanhe.musicxml','utf8'));
assert.deepEqual(X.midi(song),new Uint8Array(fs.readFileSync(__dirname+'/../score/Shanhe.mid')));
const clips=globalThis.XY_CATALOG;
assert.equal(new Set(clips.map(t=>t.url)).size,50);
assert(X.regions.every((_,i)=>clips.filter(t=>t.r===i).length===10));
const clipsSeen=new Set(),themes=new Set();
for(const t of clips){
  const w=X.regions.map((_,i)=>i===t.r?100:0);
  check(w,0,false,t.index);
  const study=X.compose(w,0,false,t.index);
  assert.equal(study.refs[0],t.index);
  assert.equal(study.lead[0],t.lead);
  assert(study.route.every(i=>i===t.r));
  clipsSeen.add(JSON.stringify(study.events.filter(e=>e.m<4)));
}
assert.equal(clipsSeen.size,50);
for(let r=0;r<5;r++){
  const w=X.regions.map((_,i)=>i===r?100:0);
  const theme=X.compose(w).events.filter(e=>e.role==='theme'&&e.m<8);
  themes.add(theme.map(e=>e.n+'+'+e.d).join(','));
}
assert.equal(themes.size,5);
assert.equal(song.events.filter(e=>e.p===7&&e.m<60).length>12,true);
assert.equal(song.events.filter(e=>e.p===18&&e.m<60).length>12,true);
// Expanded form: five sections at 0/12/36/60/84, each three times the original span.
assert.deepEqual(X.sections.map(s=>s[0]),[0,12,36,60,84]);
assert.equal(X.BARS,96);
assert.equal(X.SECONDS,288);
assert.equal(song.seconds,288);
assert.equal(song.events.filter(e=>e.role==='theme').length>=X.BARS,true);
for(const mode of ['all','theme','backing','brass','folk','perc',...X.parts.map((_,i)=>'p'+i)]){
  const snd=X.render(song,mode);
  assert.equal(snd.L.length,288*snd.rate);
  assert(snd.L.every(Number.isFinite)&&snd.R.every(Number.isFinite));
  assert(snd.L.some(v=>Math.abs(v)>.05));
  assert.equal(X.wav(snd).length,44+4*288*snd.rate);
}
// Jasmine insert option removed from composition surface.
assert.equal(song.quote,false);
assert(!/茉莉花 · 主题变奏/.test(X.xml(song)));
console.log(count+' scores, 505 slider states, 50 distinct references and 32 audio modes passed.');
