// MusicXML in written pitch and a type-1 MIDI in sounding pitch.
(function(X){
  'use strict';
  const type={8:'whole',6:'half',4:'half',3:'quarter',2:'quarter',1:'eighth'};
  function pitch(n){
    const name=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][n%12];
    return '<pitch><step>'+name[0]+'</step>'+(name[1]?'<alter>1</alter>':'')+'<octave>'+(Math.floor(n/12)-1)+'</octave></pitch>';
  }
  function measure(notes,part,m){
    let str='',pos=0;
    function rest(to){
      while(pos<to){
        const d=[8,4,2,1].find(v=>!(pos%v)&&pos+v<=to);
        str+='<note>'+(d===8?'<rest measure="yes"/>':'<rest/>')+'<duration>'+d+'</duration>'+(d<8?'<type>'+type[d]+'</type>':'')+'</note>';pos+=d;
      }
    }
    for(const e of notes){
      if(e.at<pos)throw Error('声部重叠 '+part.name+' '+(m+1));
      rest(e.at);
      const art=e.art?'<notations><articulations><'+e.art+'/></articulations></notations>':'';
      str+='<note dynamics="'+Math.round(e.v*100/90)+'">'+(part.drum?'<unpitched><display-step>B</display-step><display-octave>4</display-octave></unpitched>':pitch(e.n+part.trans))+'<duration>'+e.d+'</duration><type>'+type[e.d]+'</type>'+([3,6].includes(e.d)?'<dot/>':'')+art+'</note>';
      pos+=e.d;
    }
    rest(8);
    return str;
  }
  function xml(song){
    const parts=X.parts;
    const order=[0,1,2,3,4,20,5,6,7,19,18,8,21,22,23,24,25,9,17,16,10,11,12,13,14,15];
    const groupStart={0:1,5:2,8:3,17:4,10:5},groupEnd={20:1,18:2,25:3,16:4,15:5};
    let header='<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n<score-partwise version="4.0">'+
      '<work><work-title>'+song.title+'</work-title></work><movement-title>'+song.title+'</movement-title>'+
      '<identification><creator type="composer">乡音新奏</creator><encoding><software>Xiangyin</software><supports element="print" type="yes" attribute="new-page" value="yes"/></encoding></identification>'+
      '<defaults><scaling><millimeters>5.55</millimeters><tenths>40</tenths></scaling><page-layout><page-height>3027.03</page-height><page-width>2140.54</page-width><page-margins type="both"><left-margin>85</left-margin><right-margin>76</right-margin><top-margin>70</top-margin><bottom-margin>78</bottom-margin></page-margins></page-layout></defaults>'+
      '<credit page="1"><credit-type>title</credit-type><credit-words default-x="1070" default-y="2950" justify="center" valign="top" font-size="24" font-family="Microsoft YaHei">'+song.title+'</credit-words></credit>'+
      '<credit page="1"><credit-type>subtitle</credit-type><credit-words default-x="1070" default-y="2890" justify="center" valign="top" font-size="10" font-family="Microsoft YaHei">乡音新奏  ·  '+song.weights.map((v,i)=>X.regions[i].name+' '+v+'%').join('   ')+'   /   '+(song.seed+1)+'</credit-words></credit>'+
      '<part-list>';
    const all=parts.map(()=>Array.from({length:song.bars},()=>[]));
    for(const e of song.events)all[e.p][e.m].push(e);
    let body='';
    order.forEach(i=>{
      const p=parts[i];
      const id='P'+(i+1),trans=p.trans;
      if(groupStart[i])header+='<part-group type="start" number="'+groupStart[i]+'"><group-symbol>bracket</group-symbol><group-barline>yes</group-barline></part-group>';
      const suffix=trans===2?' in B♭':trans===7?' in F':trans===9?' in E♭':'';
      header+='<score-part id="'+id+'"><part-name>'+p.name+suffix+'</part-name><part-abbreviation>'+p.abbr+'</part-abbreviation><score-instrument id="'+id+'-I1"><instrument-name>'+p.name+'</instrument-name></score-instrument><midi-device port="'+(p.port+1)+'"/><midi-instrument id="'+id+'-I1"><midi-channel>'+(p.channel+1)+'</midi-channel><midi-program>'+(1+p.gm)+'</midi-program>'+(p.drum?'<midi-unpitched>'+(p.drum+1)+'</midi-unpitched>':'')+'<volume>83</volume><pan>'+Math.round(p.pan*70)+'</pan></midi-instrument></score-part>\n';
      if(groupEnd[i])header+='<part-group type="stop" number="'+groupEnd[i]+'"/>';
      body+='<part id="'+id+'">\n';
      let prev='';
      all[i].forEach((notes,m)=>{
        body+='<measure number="'+(m+1)+'">';
        if(m%4===0&&m)body+='<print new-page="yes"/>';
        if(!m){
          const transpose={2:'<diatonic>-1</diatonic><chromatic>-2</chromatic>',7:'<diatonic>-4</diatonic><chromatic>-7</chromatic>',9:'<diatonic>-5</diatonic><chromatic>-9</chromatic>',12:'<diatonic>0</diatonic><chromatic>0</chromatic><octave-change>-1</octave-change>'};
          body+='<attributes><divisions>2</divisions><key><fifths>'+({2:3,7:2,9:4}[trans]||(p.drum?0:1))+'</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>'+p.clef+'</sign><line>'+({G:2,F:4,C:3,percussion:2}[p.clef])+'</line></clef>'+(p.drum?'<staff-details><staff-lines>1</staff-lines></staff-details>':'')+(trans?'<transpose>'+transpose[trans]+'</transpose>':'')+'</attributes>';
          if(!i)body+='<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>'+song.bpm+'</per-minute></metronome></direction-type><sound tempo="'+song.bpm+'"/></direction>';
        }
        if(i===0&&song.quote&&m===12)body+='<direction placement="above"><direction-type><words>茉莉花 · 主题变奏</words></direction-type></direction>';
        const sec=X.sections.findIndex(([n])=>n===m);
        if(i===0&&sec>=0)body+='<direction placement="above"><direction-type><rehearsal font-size="10" enclosure="rectangle">'+String.fromCharCode(65+sec)+' '+X.sections[sec][1]+'</rehearsal></direction-type></direction>';
        if(notes.length){
          const v=Math.max(...notes.map(e=>e.v));
          const dyn=v<33?'pp':v<48?'p':v<63?'mp':v<82?'mf':v<102?'f':'ff';
          if(!prev||sec>=0||dyn!==prev&&!(m%2)){
            body+='<direction placement="below"><direction-type><dynamics><'+dyn+'/></dynamics></direction-type></direction>';prev=dyn;
          }
        }
        body+=measure(notes,p,m);
        if(m===song.bars-1)body+='<barline location="right"><bar-style>light-heavy</bar-style></barline>';
        body+='</measure>\n';
      });
      body+='</part>\n';
    });
    return header+'</part-list>\n'+body+'</score-partwise>\n';
  }
  function midi(song){
    const ascii=s=>Array.from(s,c=>c.charCodeAt(0));
    const utf8=s=>Array.from(new TextEncoder().encode(s));
    const big=n=>[n>>>24,(n>>>16)&255,(n>>>8)&255,n&255];
    function vl(v){const x=[v&127];while(v>>=7)x.unshift((v&127)|128);return x}
    function track(ev){
      let buf=[],last=0;
      for(const [t,bytes] of ev.sort((a,b)=>a[0]-b[0])){
        buf.push(...vl(t-last),...bytes);last=t;
      }
      buf.push(...vl(song.bars*8*240-last),255,47,0);
      return [...ascii('MTrk'),...big(buf.length),...buf];
    }
    const name=s=>[0,[255,3,...vl(utf8(s).length),...utf8(s)]];
    let data=[...ascii('MThd'),...big(6),0,1,0,X.parts.length+1,1,224];
    data.push(...track([name(song.title),[0,[255,81,3,...big(Math.round(60000000/song.bpm)).slice(-3)]],[0,[255,88,4,4,2,24,8]],[0,[255,89,2,1,0]],
      ...X.sections.map(([m,s])=>[m*8*240,[255,6,...vl(utf8(s).length),...utf8(s)]])]));
    X.parts.forEach((p,i)=>{
      const ch=p.channel, tr=[name(p.name),[0,[255,33,1,p.port]]];
      if(!p.drum)tr.push([0,[192+ch,p.gm]],[0,[176+ch,10,Math.round(64+p.pan*56)]]);
      for(const e of song.events)if(e.p===i){
        tr.push([e.t*240,[144+ch,e.n,e.v]],[e.t*240+Math.round(e.d*240*(e.art==='staccato'?.54:.96)),[128+ch,e.n,0]]);
      }
      data.push(...track(tr));
    });
    return Uint8Array.from(data);
  }
  Object.assign(X,{xml,midi});
})(globalThis.XY);

