// 乡音新奏 | Original themes. The eighth note is the grid unit, at 80 quarter notes per minute.
// This module has no dependencies, network requests, or audio playback state.
(function(X){
  'use strict';
  const regions = [
    {name:'华东',place:'江南 · 沂蒙',voice:'笛声与小提琴交谈，旋律多用级进。',color:'#176e60'},
    {name:'华南',place:'岭南',voice:'弱拍进入，竖琴用错开的音型衬托旋律。',color:'#be5c39'},
    {name:'西北',place:'陕北 · 新疆',voice:'大跳接附点节奏，圆号和定音鼓强调重拍。',color:'#b08028'},
    {name:'西南',place:'滇中 · 川渝',voice:'长音之间留下空隙，木管像隔山应答。',color:'#526fa0'},
    {name:'华北',place:'晋北 · 燕赵',voice:'同音反复与短句交替，弦乐和双簧管接唱。',color:'#825881'}
  ];
  // Display name, abbreviation, sound bank, zero-based GM program, clef, written interval,
  // stereo placement, gain. Store all pitches at sounding height.
  const parts=[
    ['竹笛','笛','di',75,'G',0,-.23,1.03],
    ['长笛','Fl.','fl',73,'G',0,-.11,.96],
    ['双簧管','Ob.','ob',68,'G',0,.1,.78],
    ['单簧管','Cl.','cl',71,'G',2,.23,.91],
    ['大管','Bsn.','bn',70,'F',0,.32,.87],
    ['圆号','Hn.','hn',60,'G',7,-.34,.93],
    ['小号','Tpt.','tp',56,'G',2,.18,.64],
    ['长号','Tbn.','tb',57,'F',0,.45,.81],
    ['定音鼓','Timp.','ti',47,'F',0,-.14,1.20],
    ['竖琴','Hp.','hp',46,'G',0,-.60,1.22],
    ['独奏小提琴','Solo','so',40,'G',0,-.08,.88],
    ['第一小提琴','Vln. I','vn',48,'G',0,-.66,1.12],
    ['第二小提琴','Vln. II','vn',48,'G',0,-.33,1.00],
    ['中提琴','Vla.','va',41,'C',0,.14,1.02],
    ['大提琴','Vc.','vc',42,'F',0,.51,1.06],
    ['低音提琴','Cb.','cb',43,'F',12,.31,1.00]
  ].map(([name,abbr,key,gm,clef,trans,pan,gain],i)=>({name,abbr,key,gm,clef,trans,pan,gain,
    channel:[0,1,2,3,4,5,6,7,8,10,11,12,12,13,14,15][i]}));
  const sections=[[0,'晨雾'],[4,'乡音'],[12,'隔岸'],[20,'丰年'],[28,'月归']];
  const defaults=[30,20,20,15,15];
  const tones={a:62,b:64,f:66,1:67,2:69,3:71,4:72,5:74,6:76,7:78,i:79,j:81,k:83};
  // Five ways of singing the same eight-bar phrase. No transcription of the catalogue.
  const tunes=[
    ['12 21 31 53 31','23 11 22 a2','32 51 61 52 32','21 31 22 14',
     '52 61 51 32 12','22 31 21 b2 12','21 31 52 21 11 22','16 01 21'],
    ['01 11 32 31 51 32','01 21 31 21 a3 21','31 51 32 01 31 62','51 31 21 11 13 01',
     '01 51 32 51 61 52','01 21 12 b1 11 22','a1 21 31 21 52 22','13 01 11 21 12'],
    ['13 51 52 32','23 a1 22 02','63 51 31 21 32','13 61 52 12',
     '53 i1 63 51','23 b1 22 02','a2 21 31 53 21','16 02'],
    ['02 a1 11 34','53 31 22 02','63 51 32 02','14 b1 11 22',
     '02 31 51 i4','63 51 22 02','24 a1 11 22','16 02'],
    ['11 11 32 51 31 22','21 21 a2 22 02','31 31 52 61 51 32','11 21 11 b1 12 02',
     '51 51 32 21 31 12','b1 b1 12 21 31 22','21 21 31 51 22 a2','12 11 21 14']
  ];
  const finalPhrase=['23 31 52 22','18'];
  const divs=[1,2,3,4,6,8];
  function normalise(raw,total=100){
    const w=raw.map(x=>Number.isFinite(+x)?Math.max(0,+x):0);
    const sum=w.reduce((a,b)=>a+b,0);
    if(!sum) return normalise(w.map(()=>1),total);
    const unrounded=w.map(x=>x*total/sum),rounded=unrounded.map(Math.floor);
    const order=w.map((_,i)=>i).sort((a,b)=>(unrounded[b]-rounded[b])-(unrounded[a]-rounded[a]));
    for(let i=0,left=total-rounded.reduce((a,b)=>a+b,0);i<left;i++) rounded[order[i]]++;
    return rounded;
  }
  function moveWeight(w,i,value){
    const v=Math.max(0,Math.min(100,Math.round(value)));
    const others=normalise(w.filter((_,j)=>j!==i),100-v);
    others.splice(i,0,v);
    return others;
  }
  function plan(w,seed){
    // Assign complete call-and-response pairs, rather than chopping an audio recording.
    const counts=normalise(w,16), used=w.map(()=>0), seq=[];
    let rng=seed>>>0;
    const rand=()=>((rng=Math.imul(1664525,rng)+1013904223>>>0)/4294967296);
    for(let k=0;k<16;k++){
      const score=counts.map((n,i)=>n>used[i]?
        (k+1)*n/16-used[i]-(seq[k-1]===i?.22:0)+(seed?rand()*.71:0):-Infinity);
      const i=score.indexOf(Math.max(...score));seq.push(i);used[i]++;
    }
    return seq;
  }
  // Root bass, inner cello, viola, 2nd violin, upper colour, harp voicing.
  const harmony=[
    [31,50,55,59,67,[55,59,62,67,71,74]],
    [30,50,57,62,66,[54,57,62,66,69,74]],
    [28,47,55,59,64,[52,59,64,67,71,76]],
    [36,48,55,60,64,[55,60,64,67,72,76]],
    [35,50,55,62,67,[55,59,62,67,71,74]],
    [33,52,55,60,64,[57,60,64,67,69,72]],
    [38,50,57,62,66,[57,62,66,69,74,78]],
    [31,50,55,59,67,[55,59,62,67,71,74]]
  ];
  const dynamics=[.62,.67,.73,.72, .83,.87,.95,.84, .90,.85,.94,.72,
    .76,.79,.84,.76, .83,.90,.99,1.06, 1.10,1.12,1.2,1.05,1.14,1.16,1.24,1.04, .79,.69,.58,.49];
  const leadChoice=[[0,10,1],[1,0,10],[2,0,5],[1,3,0],[2,10,3]];
  function compose(raw=defaults,seed=0){
    if(!Array.isArray(raw)||raw.length!==5) throw Error('需要五个地区权重');
    const weights=normalise(raw),route=plan(weights,seed),events=[],lead=[];
    const [east,south,west,sw,north]=weights.map(v=>v/100);
    const shine=1+.16*south+.14*north, depth=1+.28*west, air=1+.18*sw+.12*east;
    for(let m=0;m<32;m++){
      const pair=m>>1,r=route[pair],k=m%8,section=sections.filter(s=>s[0]<=m).length-1;
      const [bass,cello,va,second,up,hp]=harmony[k];
      const dyn=dynamics[m], tutti=section===3, quiet=section===0||section===4;
      // The violin desks share a GM channel. Keep their sounding notes distinct.
      const v2=tutti&&second===62?(k===4?59:60):second;
      function note(p,at,d,n,v,role='ensemble',art=''){
        if(!divs.includes(d)||at<0||at+d>8||!Number.isInteger(n))throw Error('时值或音高错误 '+[m,p,at,d,n]);
        const vel=Math.max(15,Math.min(118,Math.round(v*dyn*(at===0?1.04:at===4?1:.96))));
        events.push({p,m,at,t:m*8+at,d,n,v:vel,role,art});
      }
      const tune=m>=30?finalPhrase[m-30]:tunes[r][k];
      let principal=leadChoice[r][(Math.floor(m/4)+seed)%3];
      if(m<2)principal=r===2?2:r===4?10:0;
      if(m>=12&&m<20)principal=pair%2?14:10;
      if(tutti)principal=11;
      if(m>=28)principal=m<30?10:0;
      lead.push(principal);
      let at=0;
      for(const word of tune.split(' ')){
        const [degree,len]=word,d=Number(len);
        if(degree!=='0'){
          const p=tones[degree];
          const base=principal===14?-12:principal===5?-12:0;
          const lift=(m===24||m===25||m===26)?12:0;
          const n=p+base+lift;
          const accent=(d===1&&r===4)?'staccato':(r===2&&at===0&&tutti)?'accent':'';
          note(principal,at,d,n,88+(d>=3?4:0)-(at>=6?6:0),'theme',accent);
          if(tutti){
            note(m%4<2?1:0,at,d,p+(lift?0:12),62*air,'double');
            if(m>=24&&m<28)note(10,at,d,p,64,'double');
          }
        }
        at+=d;
      }
      if(at!==8)throw Error('主题小节不完整 '+[r,k,at]);
      // The harp's displaced accents and the shape of the string pulse vary by region.
      const pick=[
        [[0,2,0],[2,1,2],[3,1,3],[4,2,4],[6,2,2]],
        [[0,1,0],[1,2,2],[3,1,3],[5,2,4],[7,1,3]],
        [[0,2,0],[3,1,2],[4,2,3],[6,2,2]],
        [[0,2,0],[2,2,2],[4,4,4]],
        [[0,1,0],[2,1,3],[3,1,2],[4,1,1],[6,2,3]]
      ];
      const strokes=m===31?[[0,1,0],[1,1,1],[2,1,2],[3,1,3],[4,4,5]]:
        m===0?[[0,2,0],[2,2,2],[4,4,4]]:tutti&&m%2===0?
        [0,1,2,3,4,5,4,3].map((v,i)=>[i,1,v]):pick[r];
      for(const [a,d,j] of strokes)note(9,a,d,hp[j],(quiet?58:48)*shine,'accomp');
      if(m>=1){
        note(13,0,8,va,quiet?35:46,'accomp');
        if(principal!==14){
          if(tutti||(!quiet&&r===4)){
            note(14,0,3,cello,59*depth,'accomp');
            note(14,4,2,bass+12,56*depth,'accomp');
            note(14,6,2,cello,43,'accomp');
          }else note(14,0,8,cello,quiet?41:49,'accomp');
        }else note(4,0,8,bass+12,42,'accomp');
      }
      if(m>=2){
        if((r===1||r===4)&&!quiet){
          for(const off of (r===1?[1,3,6]:[0,2,4,6]))note(12,off,1,v2,51*shine,'accomp','staccato');
        }else if(m%2===0&&!quiet&&hp[2]!==up&&hp[2]!==v2&&(!tutti||hp[2]<62)){
          note(12,0,4,v2,47,'accomp');note(12,4,4,hp[2],41,'accomp');
        }else note(12,0,8,v2,42,'accomp');
      }
      if(m>=4&&m<30){
        if(tutti){
          note(15,0,3,bass,59*depth,'accomp');note(15,4,3,bass,50*depth,'accomp');
        }else note(15,0,8,bass,38*depth,'accomp');
      }
      if(!tutti&&m>=3&&m<=30){
        const reply=[1,0,3,2,3][r],p=reply===principal?11:reply;
        if(m%2===1){
          const pos=principal===14?0:4;
          note(p,pos,2,hp[4],47*air,'counter');note(p,pos+2,2,hp[3],41*air,'counter');
        }else if(m<28) note(11,0,8,up,38,'accomp');
      }
      if(!tutti&&m>=6&&m<20&&principal!==5&&m%4===2) note(5,0,6,va,42*depth,'counter');
      if(m===19){note(8,4,2,38,50,'accomp');note(8,6,1,38,56,'accomp');note(8,7,1,38,65,'accomp')}
      if(tutti){
        note(4,0,4,bass+12,43,'accomp');note(4,4,4,cello,43,'accomp');
        note(5,0,4,v2,57*depth,'accomp');note(5,4,4,up,52*depth,'accomp');
        note(7,0,6,cello,45*depth,'accomp');
        if(m%2===0||m>=25){note(6,0,3,up,48,'counter','accent');note(6,4,2,hp[4],46,'counter')}
        if(m%2===0||r===2||m>=26)note(8,0,4,k===6?38:43,68*depth,'accomp');
        if(m===23||m===25||m===26){note(8,4,2,38,54,'accomp');note(8,6,2,38,60,'accomp')}
        if(m%2===1){note(3,4,2,hp[3],48,'counter');note(3,6,2,hp[4],42,'counter')}
      }
      if(m===31)note(11,0,8,67,30,'accomp');
    }
    events.sort((a,b)=>a.t-b.t||a.p-b.p);
    return {title:'山河乡韵',weights,seed,route,lead,events,bpm:80,bars:32,seconds:96};
  }
  Object.assign(X,{parts,regions,defaults,sections,normalise,moveWeight,compose});
})(globalThis.XY=globalThis.XY||{});
