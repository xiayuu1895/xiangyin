// 乡音新奏 | Regional orchestration. The eighth note is the grid unit, at 80 quarter notes per minute.
// This module has no dependencies, network requests, or audio playback state.
(function(X){
  'use strict';
  const regions = [
    {name:'华东',place:'江南 · 沂蒙',voice:'二胡与竹笛接句，弦乐连奏',color:'#075baa'},
    {name:'华南',place:'岭南 · 广西',voice:'扬琴切分，铃鼓落在弱拍',color:'#007e84'},
    {name:'西北',place:'陕北 · 青海 · 新疆',voice:'上低音号跳进，大鼓重拍',color:'#b15b13'},
    {name:'西南',place:'云南 · 川渝',voice:'木管长音，留白后再回应',color:'#6550ac'},
    {name:'华北',place:'晋冀 · 内蒙古',voice:'萨克斯短句，木鱼与小鼓对答',color:'#a83b62'}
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
    ['低音提琴','Cb.','cb',43,'F',12,.31,1.00],
    ['二胡','二胡','er',110,'G',0,-.29,1.04],
    ['扬琴','扬琴','yq',15,'G',0,.38,.74],
    ['大号','Tba.','tu',58,'F',0,.12,1.08],
    ['上低音号','Euph.','eu',57,'F',0,-.18,.97],
    ['中音萨克斯','A. Sax.','sx',65,'G',9,.25,.89],
    ['大鼓','B.D.','bd',0,'percussion',0,.06,.94,36],
    ['小军鼓','S.D.','sn',0,'percussion',0,.33,.73,38],
    ['吊镲','Cym.','cy',0,'percussion',0,.42,.66,49],
    ['木鱼','W.B.','wb',0,'percussion',0,-.42,.62,76],
    ['铃鼓','Tamb.','ta',0,'percussion',0,-.22,.56,54]
  ].map(([name,abbr,key,gm,clef,trans,pan,gain,drum],i)=>({
    name,abbr,key,gm,clef,trans,pan,gain,drum,port:drum?0:i<15?0:1,
    channel:drum?9:i>=15?i-15:i<9?i:i+1
  }));
  // Each section is three times its original length: 12+24+24+24+12 = 96 bars (4:48).
  const sections=[[0,'晨雾'],[12,'乡音'],[36,'隔岸'],[60,'丰年'],[84,'月归']];
  const BARS=96,PHRASES=BARS/2,SECONDS=BARS*3;
  const defaults=[30,20,20,15,15];
  const tones={a:62,b:64,f:66,1:67,2:69,3:71,4:72,5:74,6:76,7:78,i:79,j:81,k:83};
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
    const counts=normalise(w,PHRASES), used=w.map(()=>0), seq=[];
    let rng=seed>>>0;
    const rand=()=>((rng=Math.imul(1664525,rng)+1013904223>>>0)/4294967296);
    for(let k=0;k<PHRASES;k++){
      const score=counts.map((n,i)=>n>used[i]?
        (k+1)*n/PHRASES-used[i]-(seq[k-1]===i?.22:0)+(seed?rand()*.71:0):-Infinity);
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
  // Original 32-bar arc, stretched to 96 bars so each section lasts three times as long.
  const arc32=[.62,.67,.73,.72, .83,.87,.95,.84, .90,.85,.94,.72,
    .76,.79,.84,.76, .83,.90,.99,1.06, 1.10,1.12,1.2,1.05,1.14,1.16,1.24,1.04, .79,.69,.58,.49];
  const dynamics=Array.from({length:BARS},(_,m)=>{
    const x=m/(BARS-1), y=x*32, i=Math.min(31,Math.floor(y)), t=y-i;
    const a=arc32[i], b=arc32[Math.min(31,i+1)];
    // Soften the mid-piece peak so a longer form still breathes.
    return a+(b-a)*t+(x>.35&&x<.75?-.04:0);
  });
  // Each row is an eight-bar harmonic route, a call and a response rhythm.
  // Negative durations are rests. All durations are measured in eighths.
  const chords=[[0,1,2,3,4,5,6,7],[0,4,3,1,2,3,6,7],[2,6,0,1,2,5,6,0],[3,0,2,3,5,4,6,0],[0,6,4,0,3,5,6,0]];
  const rhythms=[
    [[2,1,1,2,2],[1,1,2,2,2],[1,1,1,1,2,2],[2,1,1,3,-1]],
    [[-1,1,2,1,1,2],[1,2,1,-1,2,1],[-1,2,1,1,2,1],[1,1,1,2,1,2]],
    [[3,1,2,2],[2,-1,1,3,1],[3,1,1,1,2],[1,1,2,3,-1]],
    [[-2,1,1,4],[3,1,2,-2],[-1,1,4,2],[4,1,1,-2]],
    [[1,1,2,1,1,2],[1,1,1,1,2,-2],[1,1,1,1,1,1,2],[2,1,1,1,1,2]]
  ];
  const soloists=[[16,0,10,1],[17,0,16,20],[19,5,2,6],[3,0,1,16],[20,2,19,10]];
  const patterns=[[0,2,3,5,6],[1,3,4,6,7],[0,3,4,6],[0,2,6],[0,1,3,4,6]];
  const colors=[[0,2,3,4,2],[1,3,2,4,3],[0,2,3,2],[1,3,4],[2,1,3,2,4]];
  const matchPitch=(v,hp)=>hp.filter(p=>p>=62&&p<=81).reduce((x,y)=>Math.abs(x-v)<=Math.abs(y-v)?x:y);
  function compose(raw=defaults,seed=0,quote=false,focus=-1){
    if(!Array.isArray(raw)||raw.length!==5)throw Error('需要五个地区权重');
    const db=globalThis.XY_CATALOG,weights=normalise(raw),route=plan(weights,seed),events=[],lead=[],refs=[],used=weights.map(()=>0);
    if(db[focus]&&route.includes(db[focus].r)){
      const j=route.indexOf(db[focus].r);[route[0],route[j]]=[route[j],route[0]];
    }else focus=-1;
    // A theme from the library can also anchor a mixed arrangement.
    for(const r of route){
      const first=focus>=0&&db[focus].r===r?focus%10:[1,0,0,0,0][r];
      refs.push(10*r+(first+used[r]++*3+seed*7)%10);
    }
    const [east,south,west,sw,north]=weights.map(v=>v/100);
    const brass=.94+west*.24+north*.13,wind=1+.13*sw+.08*east;
    const dominant=weights.indexOf(Math.max(...weights));
    const cadence=BARS-2;
    for(let m=0;m<BARS;m++){
      const pair=m>>1,r=route[pair],k=m%8,section=sections.filter(s=>s[0]<=m).length-1;
      const tutti=section===3,quiet=section===0||section===4;
      const chord=m>=cadence?[6,7][m-cadence]:chords[r][k];
      const [bass,cello,va,second,up,hp]=harmony[chord],dyn=dynamics[m],ref=db[refs[pair]];
      const main=soloists[r],anchor=pair===0&&focus>=0;
      let principal=anchor||pair%3===2?ref.lead:main[(Math.floor(m/4)+seed)%main.length];
      if(m===1&&!anchor)principal=main[1];
      if(m===3&&r===1)principal=0;
      if(m%2&&m>=4&&m<sections[3][0])principal=main[(pair+seed+1)%4];
      if(tutti)principal=m%4<2?11:main[0];
      if(m>=sections[4][0])principal=m>=cadence?[16,0,19,3,20][dominant]:main[0];
      lead.push(principal);
      function note(p,at,d,n,v,role='accomp',art=''){
        if(!divs.includes(d)||at<0||at+d>8||!Number.isInteger(n))throw Error('时值或音高错误 '+[m,p,at,d,n]);
        if(p===principal&&role!=='theme')return;
        const vel=Math.max(14,Math.min(119,Math.round(v*dyn*(at===0?1.04:at===4?1:.96))));
        events.push({p,m,at,t:m*8+at,d,n,v:vel,role,art});
      }
      const shape=ref.shape,reply=m%2!==0;
      let rhythm=rhythms[r][2*((Math.floor(ref.index/2)+seed)%2)+Number(reply)];
      if(r===4&&[46,47].includes(ref.index))rhythm=reply?[3,1,4]:[2,2,3,1];
      if(r===3&&ref.index===35)rhythm=reply?[2,1,2,1,2]:[1,1,2,1,1,2];
      // In a longer form, swap to the alternate regional rhythm every fourth phrase without changing bar length.
      if(m%16===8&&m<cadence){
        rhythm=rhythms[r][(2*((Math.floor(ref.index/2)+seed)%2)+Number(reply)+1)%4];
        if(r===4&&[46,47].includes(ref.index))rhythm=reply?[3,1,4]:[2,2,3,1];
        if(r===3&&ref.index===35)rhythm=reply?[2,1,2,1,2]:[1,1,2,1,1,2];
      }
      let phrase=m===BARS-1?[[1,8]]:m===cadence?[[2,3],[3,1],[5,2],[2,2]]:
        rhythm.map((d,j)=>[d<0?null:shape[reply?(5-j+6)%6:j%6],Math.abs(d)]);
      let at=0;
      for(const [degree,d] of phrase){
        if(degree!==null){
          let pitch=tones[degree];
          if(m<cadence){
            if((d>=3||at===0&&d>=2||reply&&at+d===8)&&m>0)pitch=matchPitch(pitch,hp);
            if(r===4&&(at===1||at===5)&&d===1&&ref.index!==46)pitch=tones[shape[reply?5:0]];
          }
          const lower=principal===19||principal===5;
          const n=pitch+(lower?-12:principal===11&&m>=sections[3][0]?12:0);
          const art=r===4&&d===1?'staccato':r===2&&at===0&&!quiet?'accent':'';
          note(principal,at,d,n,(principal===17?85:91)+(d>=3?4:0)-(at>=6?4:0),'theme',art);
          if(tutti){
            note(principal===11?1:11,at,d,pitch+(principal===11&&m>=sections[3][0]?0:12),58*wind,'double');
            if(m>=sections[3][0]&&m<sections[4][0])note(10,at,d,pitch,52,'double');
          }
        }
        at+=d;
      }
      if(at!==8)throw Error('乐句拍数错误 '+m);
      // The struck and plucked lines interlock, leaving different spaces for each region.
      if(m===BARS-1){
        [0,1,2,3,4].forEach((t,i)=>note(9,t,i===4?4:1,hp[i],53));
        note(17,0,4,79,42);
      }else{
        const pluck=r===1||r===4&&reply||principal===9?17:9;
        const arp=principal===pluck?(pluck===17?9:17):pluck;
        patterns[r].forEach((a,j)=>note(arp,a,1,hp[colors[r][j]],(arp===17?48:52)*(1+south*.21)));
        if(arp!==17&&(tutti||m>=3&&m%2===0)){
          for(const a of (r===3?[4]:r===2?[3,7]:[1,4,7]))note(17,a,1,hp[a===4?4:3],39+south*21);
        }else if(arp===17)for(const a of [0,4])note(9,a,2,hp[a?2:0],45);
      }
      if(m>=1){
        note(13,0,8,va,quiet?33:40);
        if(tutti||!quiet&&(r===4||r===2)){
          note(14,0,3,cello,53);note(14,4,2,bass+12,49);note(14,6,2,cello,43);
        }else note(14,0,8,cello,quiet?39:46);
      }
      if(m>=2){
        if(!quiet&&(r===1||r===4)){
          for(const a of (r===1?[1,3,6]:[0,2,4,6]))note(12,a,1,second,46+8*south,'accomp','staccato');
        }else note(12,0,8,second,38);
      }
      if(m>=3&&m<BARS-1){
        if(tutti){note(15,0,3,bass,53*brass);note(15,4,3,bass,45*brass)}
        else note(15,0,8,bass,35*brass);
      }
      // Euph. connects the moving upper voice to the low brass; tuba keeps root motion.
      if(m>=2&&m<BARS-1){
        const strong=tutti||r===2||r===4;
        const lv=(quiet?33:tutti?57:strong?50:42)*brass;
        if(strong&&!quiet){
          note(18,0,3,bass,lv);note(18,4,r===4?2:3,bass,lv*.91);
          note(7,0,3,cello,lv*.93);note(7,r===2?3:4,r===2?3:2,va,lv*.88);
        }else{
          note(18,0,r===3?4:6,bass,lv);
          note(7,r===1?1:0,r===1?6:r===3?4:8,cello,lv*.94);
        }
        if(m%2||r===2||tutti){
          note(19,0,4,va,lv*.93,'counter');note(19,4,reply?3:4,second,lv*.84,'counter');
        }
      }else if(m===BARS-1){note(18,0,6,31,40);note(7,0,6,50,34)}
      if(m>=2&&m<=BARS-2){
        if(!tutti&&!reply)note(11,0,8,up,35);
        if(!tutti&&reply){
          const q=[0,20,3,1,2][r],p=principal===q?10:q;
          note(p,4,2,hp[4],50*wind,'counter');note(p,6,2,hp[3],42*wind,'counter');
        }
        if((!reply||tutti)&&m>=4&&m<sections[4][0]){
          note(20,2,2,hp[2],40+12*north,'counter');note(20,4,3,hp[3],43+10*north,'counter');
        }
        if(m%4===1||r===0&&!reply||tutti&&m%2===0){
          note(16,0,4,hp[3],41+east*14,'counter');note(16,4,4,hp[4],39+east*12,'counter');
        }
        if(m%4===2||tutti)note(5,0,6,va,44*brass,'counter');
        if(reply||tutti)note(4,0,4,bass+12,39);
      }
      if(tutti){
        if(!reply||m>=sections[3][0]+13){note(6,0,3,up,48,'counter','accent');note(6,4,2,hp[4],46,'counter')}
        if(reply){note(3,4,2,hp[3],47,'counter');note(3,6,2,hp[4],41,'counter')}
      }
      if(m===BARS-1)note(11,0,8,67,30);
      // Orchestral drums are separate staves. Cadential fills replace, never stack, their own pattern.
      function hits(p,beats,v){beats.forEach((a,i)=>note(p,a,1,parts[p].drum,v*(i%2?.79:1),'accomp',a===0&&tutti?'accent':''))}
      if(m>=3&&m<sections[4][0]){
        const b=tutti?1.15:1;
        if(m%4===0||r===2||tutti)note(8,0,3,[43,38,40,36,43,38,38,43][chord],52*brass);
        // Section-boundary fills land on the expanded form's structural bars.
        if([sections[1][0]-1,sections[2][0]-1,sections[3][0]-1,sections[4][0]-1].includes(m)){
          note(8,4,2,38,44);note(8,6,1,38,53);note(8,7,1,38,62);
        }
        hits(21,tutti?[0,4]:r===2?[0,3,4]:r===4?[0,4]:m%2?[]:[0],53*b);
        hits(22,[sections[1][0]-1,sections[2][0]-1,sections[3][0]-1].includes(m)?[2,4,5,6,7]:tutti?[2,5,6]:r===2?[2,6]:r===4?[2,5,7]:[],40*b);
        hits(24,[[2,6],[1,4,7],[3,6],[6],[0,2,3,6]][r],38*b);
        hits(25,r===1?[1,3,5,7]:tutti?[2,6]:r===4?[3,7]:r===2&&reply?[1,5]:[],42*b);
      }
      if([sections[1][0],sections[2][0],sections[3][0],sections[4][0]].includes(m))hits(23,[0],tutti?63:43);
    }
    events.sort((a,b)=>a.t-b.t||a.p-b.p);
    return {title:'山河乡韵',weights,seed,quote:false,focus,route,lead,events,refs,bpm:80,bars:BARS,seconds:SECONDS};
  }
  Object.assign(X,{parts,regions,defaults,sections,BARS,PHRASES,SECONDS,normalise,moveWeight,compose});
})(globalThis.XY=globalThis.XY||{});
