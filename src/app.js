(function(){
  'use strict';
  const X=globalThis.XY,refs=globalThis.XY_CATALOG,folk=globalThis.XY_FOLK;
  const $=id=>document.getElementById(id),player=$('player'),study=$('study');
  const presets=[[20,20,20,20,20],[50,25,0,25,0],[10,15,40,5,30]];
  const eq=(a,b)=>a.join(',')===b.join(','),format=x=>'0'+Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0');
  let w=X.defaults.slice(),song=X.compose(),track=null,audioUrl='',clipUrl='',selected=null,activeFilter=-1;
  function solo(i){return X.regions.map((_,j)=>i===j?100:0)}
  function status(s){$('status').textContent=s}
  function refresh(){
    w.forEach((v,i)=>{
      $('pct'+i).value=v+'%';$('weight'+i).value=v;
      $('weight'+i).style.setProperty('--v',v+'%');
      $('weight'+i).setAttribute('aria-valuetext',v+'%');
      $('only'+i).classList.toggle('active',v===100);
    });
    $('total').textContent='合计 '+w.reduce((a,b)=>a+b,0)+'%';
    document.querySelectorAll('#presets button').forEach((btn,i)=>btn.classList.toggle('active',eq(w,presets[i])));
    status(eq(w,song.weights)?'已生成 · '+song.events.length+' 个音符，可直接试听':'配比已更改，点击生成后更新试听与总谱');
    $('variation').disabled=!eq(w,song.weights);
  }
  X.regions.forEach((r,i)=>{
    const d=document.createElement('div');d.className='slider';d.style.setProperty('--c',r.color);d.title=r.voice;
    d.innerHTML='<div class="region"><label for="weight'+i+'">'+r.name+'</label><span>'+r.place+'</span><button id="only'+i+'" aria-label="只选'+r.name+'">只选</button><output id="pct'+i+'" for="weight'+i+'"></output></div><input id="weight'+i+'" type="range" min="0" max="100" step="1">';
    $('sliders').append(d);
    // One gesture uses one set of relative proportions, even when passing through 100%.
    const slider=$('weight'+i);let base;
    slider.onpointerdown=()=>base=w.slice();
    slider.oninput=()=>{w=X.moveWeight(base||w,i,Number(slider.value));refresh()};
    slider.onchange=slider.onpointercancel=slider.onpointerup=()=>base=null;
    $('only'+i).onclick=()=>{w=solo(i);refresh()};
  });
  $('presets').onclick=e=>{if(e.target.tagName==='BUTTON'){w=presets[+e.target.dataset.n].slice();refresh()}};
  $('reset').onclick=()=>{w=X.defaults.slice();$('mode').value='all';make(0,false)};
  const wave=Array.from({length:136},()=>$('wave').appendChild(document.createElement('i')));
  function showWave(){
    const {L,R}=track;
    wave.forEach((bar,i)=>{
      let sum=0;const a=Math.floor(L.length*i/wave.length),b=Math.floor(L.length*(i+1)/wave.length);
      for(let j=a;j<b;j+=6)sum+=L[j]*L[j]+R[j]*R[j];
      bar.style.height=Math.min(100,Math.pow(sum*3/(b-a),.34)*218)+'%';
    });
  }
  function view(){
    const pos=player.currentTime||0,measure=Math.min(31,Math.floor(pos/3)),idx=measure>>1;
    $('seek').value=pos;$('elapsed').textContent=format(pos);
    wave.forEach((bar,i)=>bar.classList.toggle('heard',i<pos/96*wave.length));
    $('now').textContent='第 '+(measure+1)+' 小节　'+X.regions[song.route[idx]].name+' · '+X.parts[song.lead[measure]].name+'主奏';
    Array.from($('phrases').children).forEach((b,i)=>b.classList.toggle('active',idx===i));
    Array.from($('chapters').children).forEach((b,i)=>b.classList.toggle('active',measure>=X.sections[i][0]&&measure<(X.sections[i+1]?.[0]??32)));
  }
  function seek(t){player.currentTime=t;view()}
  function launch(){
    stopStudy();player.play().catch(err=>{if(err.name!=='AbortError')status('请点击圆形播放键开始试听')});
  }
  function displaySong(){
    const standard=eq(song.weights,X.defaults)&&!song.seed;
    $('version').textContent=standard?'默认版 · 16 声部':'自选版 '+(song.seed+1)+' · 16 声部';
    $('phrases').replaceChildren();$('legend').replaceChildren();
    song.route.forEach((r,i)=>{
      const b=document.createElement('button');
      b.style.setProperty('--c',X.regions[r].color);
      b.title='第 '+(2*i+1)+'–'+(2*i+2)+' 小节 · '+X.regions[r].name+' · '+X.regions[r].voice;
      b.setAttribute('aria-label',b.title);
      b.onclick=()=>{seek(i*6);launch()};$('phrases').appendChild(b);
    });
    X.regions.forEach((r,i)=>{
      const t=document.createElement('span');t.style.setProperty('--c',r.color);
      t.textContent=r.name+' '+song.weights[i]+'%';t.title=song.route.filter(j=>i===j).length+' 个乐句';$('legend').appendChild(t);
    });
    const select=$('mode');const prev=select.value;
    $('solos').replaceChildren();
    X.parts.forEach((p,i)=>{
      const a=song.events.find(e=>e.p===i);
      if(a)$('solos').append(new Option(p.name,'p'+i));
    });
    select.value=prev;if(!select.value)select.value='all';
  }
  function loadTrack(start,play){
    player.pause();const mode=$('mode').value;
    track=X.render(song,mode);
    if(audioUrl)URL.revokeObjectURL(audioUrl);
    audioUrl=URL.createObjectURL(new Blob([X.wav(track)],{type:'audio/wav'}));
    player.src=audioUrl;
    if(mode.startsWith('p'))start=song.events.find(e=>e.p===+mode.slice(1)).t*.375;
    player.currentTime=start;
    $('saveMode').textContent='音频 · '+$('mode').selectedOptions[0].text;
    showWave();view();if(play)launch();
  }
  function make(seed,play){
    stopStudy();player.pause();
    const next=X.compose(w,seed);
    song=next;displaySong();loadTrack(0,play);refresh();
    if(play&&window.innerWidth<=770)document.querySelector('.deck').scrollIntoView({block:'center',behavior:'smooth'});
  }
  $('generate').onclick=()=>make(0,true);
  $('variation').onclick=()=>make(song.seed+1,true);
  $('mode').onchange=()=>loadTrack(player.ended?0:player.currentTime,!player.paused);
  $('play').onclick=()=>player.paused?launch():player.pause();
  $('restart').onclick=()=>{seek(0);launch()};
  $('seek').oninput=e=>seek(+e.target.value);
  player.ontimeupdate=player.onloadedmetadata=player.onseeked=view;
  player.onplay=player.onpause=player.onended=()=>{
    const n=player.paused?'播放':'暂停';
    $('play').classList.toggle('playing',!player.paused);$('play').title=n;$('play').setAttribute('aria-label',n);view();
  };
  X.sections.forEach(([m,s])=>{
    const b=document.createElement('button');b.innerHTML='<small>'+format(m*3)+'</small>'+s;
    b.onclick=()=>{seek(m*3);launch()};$('chapters').appendChild(b);
  });
  function save(bytes,type,ext){
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes],{type}));
    a.download='山河乡韵_'+song.weights.join('-')+'_v'+(song.seed+1)+(ext==='wav'?'_'+$('mode').selectedOptions[0].text:'')+'.'+ext;
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),15000);
  }
  $('xml').onclick=()=>save(X.xml(song),'application/vnd.recordare.musicxml+xml','musicxml');
  $('mid').onclick=()=>save(X.midi(song),'audio/midi','mid');
  $('wav').onclick=()=>save(X.wav(track),'audio/wav','wav');
  function stopStudy(){
    study.pause();if(selected)selected.textContent=selected.dataset.label;selected=null;
    if(clipUrl)URL.revokeObjectURL(clipUrl);clipUrl='';
  }
  study.onended=stopStudy;
  function listen(b,t){
    const same=selected===b;stopStudy();if(same)return;
    player.pause();
    const excerpt=X.render(X.compose(solo(t.r)),'all',t.bar,4);
    clipUrl=URL.createObjectURL(new Blob([X.wav(excerpt)],{type:'audio/wav'}));
    study.src=clipUrl;selected=b;b.textContent='停止示范';
    study.play().catch(e=>{if(e.name!=='AbortError'){stopStudy();b.textContent='点击重新试听'}});
  }
  function records(){
    stopStudy();$('records').replaceChildren();
    Array.from($('filters').children).forEach((b,i)=>b.classList.toggle('active',i-1===activeFilter));
    refs.filter(t=>activeFilter<0||t.r===activeFilter).forEach(t=>{
      const el=document.createElement('section');el.className='box ref';
      el.innerHTML='<div class="row"><h2>'+t.id+'　'+t.title+'</h2><span class="badge">'+X.regions[t.r].name+' · '+t.place+'</span></div><div class="meta">'+t.genre+' / '+t.credit+'</div><p>'+t.hint+'</p><div class="choices"><a href="'+t.url+'" target="_blank" rel="noopener noreferrer">央视演出 ↗</a><button>原创示范 · '+t.study+'</button><button>用此地区创编</button></div>';
      const [b,use]=el.querySelectorAll('button');b.dataset.label=b.textContent;
      b.onclick=()=>listen(b,t);
      use.onclick=()=>{w=solo(t.r);$('mode').value='all';location.hash='studio';make(0,false)};
      $('records').appendChild(el);
    });
    if(activeFilter<=0){
      const e=document.createElement('section');e.className='box ref';
      e.innerHTML='<h2>民歌对照 · '+folk.title+'</h2><div class="meta">'+folk.place+' / '+folk.credit+'</div><p>先听人声怎样换气，再到创编台听华东主题的分句。</p><div class="choices"><a target="_blank" rel="noopener noreferrer" href="'+folk.url+'">央视演唱 ↗</a></div>';$('records').appendChild(e);
    }
  }
  ['全部',...X.regions.map(r=>r.name)].forEach((s,i)=>{
    const b=document.createElement('button');b.textContent=s;b.onclick=()=>{activeFilter=i-1;records()};$('filters').appendChild(b);
  });
  function navigate(){
    const id=['studio','library','about'].find(x=>location.hash==='#'+x)||'studio';
    if(id!=='studio')player.pause();
    if(id!=='library')stopStudy();
    document.querySelectorAll('main>section').forEach(s=>s.hidden=s.id!==id);
    document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+id));
    window.scrollTo(0,0);
  }
  window.addEventListener('hashchange',navigate);make(0,false);records();navigate();
  if(globalThis.XY_embedded){
    for(const [id,data] of Object.entries(globalThis.XY_embedded)){
      const raw=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
      $(id).href=URL.createObjectURL(new Blob([raw],{type:id==='pdf'?'application/pdf':'text/plain;charset=utf-8'}));
    }
  }
})();
