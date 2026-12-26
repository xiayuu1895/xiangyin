(function(){
  'use strict';
  const X=globalThis.XY,refs=globalThis.XY_CATALOG;
  const $=id=>document.getElementById(id),player=$('player'),study=$('study');
  const presets=[[20,20,20,20,20],[50,25,0,25,0],[10,15,40,5,30]];
  const eq=(a,b)=>a.join(',')===b.join(','),format=x=>'0'+Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0');
  let w=X.defaults.slice(),focus=-1,song=X.compose(),track=null,audioUrl='',clipUrl='',selected=null,activeFilter=-1;
  function solo(i){return X.regions.map((_,j)=>i===j?100:0)}
  function status(s){$('status').textContent=s}
  function isCurrent(){return eq(w,song.weights)&&$('quote').checked===song.quote&&focus===song.focus}
  function refresh(){
    if(focus>=0&&w[refs[focus].r]<4)focus=-1;
    $('picked').hidden=focus<0;
    $('anchor').textContent=focus>=0?'起句参考 · '+refs[focus].title:'';
    w.forEach((v,i)=>{
      $('pct'+i).value=v+'%';$('weight'+i).value=v;
      $('weight'+i).style.setProperty('--v',v+'%');
      $('weight'+i).setAttribute('aria-valuetext',v+'%');
      $('only'+i).classList.toggle('active',v===100);
    });
    $('total').textContent='合计 '+w.reduce((a,b)=>a+b,0)+'%';
    document.querySelectorAll('#presets button').forEach((btn,i)=>btn.classList.toggle('active',eq(w,presets[i])));
    status(isCurrent()?'已生成 · '+song.events.length+' 个音符，试听与乐谱已同步':'设置有变，点击生成后更新试听与总谱');
    $('variation').disabled=!isCurrent();
    ['wav','mid','xml'].forEach(id=>$(id).disabled=!isCurrent());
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
    $('only'+i).onclick=()=>{focus=-1;w=solo(i);refresh()};
  });
  $('presets').onclick=e=>{if(e.target.tagName==='BUTTON'){focus=-1;w=presets[+e.target.dataset.n].slice();refresh()}};
  $('unpin').onclick=()=>{focus=-1;refresh()};
  $('quote').onchange=refresh;
  $('reset').onclick=()=>{focus=-1;$('quote').checked=true;w=X.defaults.slice();$('mode').value='all';make(0,false)};
  function view(){
    const pos=player.currentTime||0,measure=Math.min(31,Math.floor(pos/3)),idx=measure>>1;
    $('seek').value=pos;$('elapsed').textContent=format(pos);
    $('seek').style.setProperty('--v',pos/96*100+'%');
    $('seek').setAttribute('aria-valuetext',format(pos)+' / 01:36');
    $('now').textContent='第 '+(measure+1)+' 小节 · '+X.regions[song.route[idx]].name+' · '+X.parts[song.lead[measure]].name;
    $('phrases').value=String(idx);
    const r=X.regions[song.route[idx]],t=refs[song.refs[idx]];
    $('cue').textContent=song.quote&&measure>=12&&measure<15?'《茉莉花》主题变奏 · '+X.parts[song.lead[measure]].name+'接奏':measure>=30?'乐队渐弱，回到主音':r.voice+' · 参考《'+t.title+'》';
    Array.from($('chapters').children).forEach((b,i)=>b.classList.toggle('active',measure>=X.sections[i][0]&&measure<(X.sections[i+1]?.[0]??32)));
  }
  function seek(t){player.currentTime=t;view()}
  function launch(){
    stopStudy();player.play().catch(err=>{if(err.name!=='AbortError')status('请点击圆形播放键开始试听')});
  }
  function displaySong(){
    const standard=eq(song.weights,X.defaults)&&!song.seed&&song.quote&&song.focus===-1;
    $('version').textContent=(standard?'默认版':'自选版 '+(song.seed+1))+' · '+X.parts.length+' 声部';
    $('phrases').replaceChildren();$('legend').replaceChildren();
    song.route.forEach((r,i)=>{
      const t=refs[song.refs[i]],name=song.quote&&i===6?'茉莉花变奏':i===15?'尾声':t.title;
      $('phrases').append(new Option(format(i*6)+'　'+X.regions[r].name+' · '+name,String(i)));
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
    if(/^p\d+$/.test(mode))start=song.events.find(e=>e.p===+mode.slice(1)).t*.375;
    if(mode==='perc'&&start<9)start=9;
    if(mode==='brass'&&start<6)start=6;
    if(mode==='folk'&&start===0)start=song.events.find(e=>[0,16,17].includes(e.p)).t*.375;
    player.currentTime=start;
    $('saveMode').textContent='音频 · '+$('mode').selectedOptions[0].text;
    view();if(play)launch();
  }
  function make(seed,play){
    stopStudy();player.pause();
    const next=X.compose(w,seed,$('quote').checked,focus);
    song=next;displaySong();loadTrack(0,play);refresh();
    if(play&&window.innerWidth<=770)document.querySelector('.deck').scrollIntoView({block:'center',behavior:'smooth'});
  }
  $('generate').onclick=()=>make(0,true);
  $('variation').onclick=()=>make(song.seed+1,true);
  $('mode').onchange=()=>loadTrack(player.ended?0:player.currentTime,!player.paused);
  $('play').onclick=()=>!player.paused?player.pause():isCurrent()?launch():make(0,true);
  $('phrases').onchange=e=>{seek(+e.target.value*6);launch()};
  $('restart').onclick=()=>{seek(0);launch()};
  $('seek').oninput=e=>seek(+e.target.value);
  player.ontimeupdate=player.onloadedmetadata=player.onseeked=view;
  player.onplay=player.onpause=player.onended=()=>{
    const n=player.paused?'播放':'暂停';
    $('play').classList.toggle('playing',!player.paused);$('play').title=n;$('play').setAttribute('aria-label',n);view();
  };
  X.sections.forEach(([m,s])=>{
    const b=document.createElement('button');b.textContent=s;b.title=format(m*3)+' · '+s;
    b.style.left=(m/32*100)+'%';
    b.onclick=()=>{seek(m*3);launch()};$('chapters').appendChild(b);
  });
  function save(bytes,type,ext){
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes],{type}));
    a.download='山河乡韵_'+song.weights.join('-')+(song.quote?'_主题':'_原创')+(song.focus<0?'':'_'+refs[song.focus].id)+'_v'+(song.seed+1)+(ext==='wav'?'_'+$('mode').selectedOptions[0].text:'')+'.'+ext;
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
    const excerpt=X.render(X.compose(solo(t.r),0,false,t.index),'all',0,4);
    clipUrl=URL.createObjectURL(new Blob([X.wav(excerpt)],{type:'audio/wav'}));
    study.src=clipUrl;selected=b;b.textContent='停止示范';
    study.play().catch(e=>{if(e.name!=='AbortError'){stopStudy();b.textContent='点击重新试听'}});
  }
  function records(){
    stopStudy();$('records').replaceChildren();
    Array.from($('filters').children).forEach((b,i)=>b.classList.toggle('active',i-1===activeFilter));
    const term=$('search').value.trim().toLowerCase();
    const rows=refs.filter(t=>(activeFilter<0||t.r===activeFilter)&&[t.title,t.id,t.place,t.genre,X.regions[t.r].name,X.parts[t.lead].name].join(' ').toLowerCase().includes(term));
    $('found').textContent=rows.length?'共 '+rows.length+' 首 · 示范均为独立编配':'没有匹配的曲目，请更换关键词或地区';
    rows.forEach(t=>{
      const el=document.createElement('section');el.className='box ref';
      el.innerHTML='<div class="row"><h2>'+t.id+'　'+t.title+'</h2><span class="badge">'+X.regions[t.r].name+' · '+t.place+'</span></div><div class="meta">'+t.genre+'　·　示范主奏 '+X.parts[t.lead].name+'</div><p>'+t.hint+'。</p><div class="choices"><a href="'+t.url+'" target="_blank" rel="noopener noreferrer">央视演出 ↗</a><button>试听 12 秒</button><button>用此曲创编</button></div>';
      const [b,use]=el.querySelectorAll('button');b.dataset.label=b.textContent;
      b.onclick=()=>listen(b,t);
      use.onclick=()=>{stopStudy();focus=t.index;w=solo(t.r);$('mode').value='all';location.hash='studio';make(0,false)};
      $('records').appendChild(el);
    });
  }
  $('search').oninput=records;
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

