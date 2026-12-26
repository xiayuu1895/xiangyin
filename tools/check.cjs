const assert=require('node:assert/strict'), fs=require('node:fs');
for(const f of ['src/compose','src/score','src/render','library/catalog','assets/samples'])require('../'+f+'.js');
const X=globalThis.XY;
const bounds=[[62,88],[60,96],[58,88],[50,90],[34,72],[41,77],[54,82],[40,72],[38,55],[36,92],[55,100],[55,100],[55,96],[48,81],[36,78],[28,60]];
let count=0;
function check(w,s){
  const song=X.compose(w,s),p=X.parts.map(()=>Array(256).fill(null)),chs=new Set;
  assert.equal(song.weights.reduce((a,b)=>a+b),100);
  assert.equal(song.route.length,16);
  for(let i=0;i<5;i++)assert(Math.abs(song.route.filter(r=>r===i).length-16*song.weights[i]/100)<1.00001);
  for(const e of song.events){
    const [low,high]=bounds[e.p];
    assert(e.n>=low&&e.n<=high,'range '+JSON.stringify(e));
    assert(e.v>=1&&e.v<=127);
    assert(e.at+e.d<=8);
    for(let j=e.t;j<e.t+e.d;j++){
      assert(!p[e.p][j],'overlap '+JSON.stringify(e));
      p[e.p][j]=e;
      const key=[X.parts[e.p].channel,e.n,j].join('/');
      assert(!chs.has(key),'MIDI overlap '+JSON.stringify(e));
      chs.add(key);
    }
  }
  for(let m=0;m<32;m++)assert(song.events.some(e=>e.m===m&&e.role==='theme'));
  const xml=X.xml(song),midi=X.midi(song);
  assert.equal(xml.match(/<part id=/g).length,16);
  assert.equal(xml.match(/<measure number=/g).length,512);
  for(const z of xml.matchAll(/<measure number="\d+">([\s\S]*?)<\/measure>/g)){
    assert.equal([...z[1].matchAll(/<duration>(\d+)<\/duration>/g)].reduce((a,b)=>a+Number(b[1]),0),8);
  }
  assert.equal(xml.match(/<pitch>/g).length,song.events.length);
  assert.equal(midi[11],17);count++;
}
for(let i=0;i<5;i++){
  for(let s=0;s<4;s++)check(X.regions.map((_,j)=>i===j?100:0),s);
  for(let v=0;v<=100;v++){
    const w=X.moveWeight(X.defaults,i,v);assert.equal(w[i],v);assert.equal(w.reduce((a,b)=>a+b),100);
  }
}
for(let i=0;i<100;i++)check(X.regions.map((_,j)=>(j*79+i*31+i*j*11)%101),i);
const song=X.compose();check(X.defaults,0);
assert.equal(X.xml(song),fs.readFileSync(__dirname+'/../score/Shanhe.musicxml','utf8'));
assert.deepEqual(X.midi(song),new Uint8Array(fs.readFileSync(__dirname+'/../score/Shanhe.mid')));
const clips=globalThis.XY_CATALOG;
assert.equal(new Set(clips.map(t=>t.url)).size,10);
assert(X.regions.every((_,i)=>clips.filter(t=>t.r===i).length===2));
for(const mode of ['all','theme','backing',...X.parts.map((_,i)=>'p'+i)]){
  const snd=X.render(song,mode);
  assert.equal(snd.L.length,96*snd.rate);
  assert(snd.L.every(Number.isFinite)&&snd.R.every(Number.isFinite));
  assert(snd.L.some(v=>Math.abs(v)>.05));
  assert.equal(X.wav(snd).length,44+4*96*snd.rate);
}
console.log(count+' scores, 505 slider states, 10 references and 19 audio modes passed.');
