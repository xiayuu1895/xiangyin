// Deterministic offline stereo sampler. Both Node and the browser use exactly the same DSP.
(function(X){
  'use strict';
  const rate=22050,cache=new Map();
  function sample(key,n){
    const raw=globalThis.XY_SAMPLES[key].reduce((a,b)=>Math.abs(n-a[0])<=Math.abs(n-b[0])?a:b);
    if(!cache.has(raw)){
      const [base,cents,loop,rms,bytes]=raw,s=atob(bytes),f=new Float32Array(s.length+1);
      for(let i=0;i<s.length;i++){
        let a=s.charCodeAt(i);if(a>127)a-=256;
        f[i]=Math.sign(a)*(Math.pow(256,Math.abs(a)/127)-1)/255;
      }
      f[s.length]=f[loop];
      cache.set(raw,{f,base,cents,loop,end:s.length,rms});
    }
    return cache.get(raw);
  }
  const profiles={
    // attack, release, slow vibrato in cents, natural decay
    di:[.017,.115,13,0],fl:[.026,.135,7,0],ob:[.026,.13,4,0],cl:[.034,.135,3,0],
    bn:[.037,.14,2,0],hn:[.051,.20,2,0],tp:[.026,.15,4,0],tb:[.038,.18,2,0],
    ti:[.002,1.1,0,.23],hp:[.002,.95,0,1.56],so:[.027,.16,8,0],vn:[.038,.21,1.5,0],
    va:[.05,.21,1,0],vc:[.04,.19,2,0],cb:[.046,.19,1,0],
    er:[.037,.19,21,0],yq:[.001,.72,0,1.32],tu:[.046,.21,1,0],eu:[.042,.18,5,0],sx:[.03,.16,9,0],
    bd:[.001,.72,0,.7],sn:[.001,.26,0,.92],cy:[.002,1.91,0,.5],wb:[.001,.14,0,.72],ta:[.001,.24,0,.65]
  };
  function voice(e,L,R,step,offset){
    const part=X.parts[e.p],{key,pan,gain}=part;
    const drum=!!part.drum;
    const source=key==='er'?'so':key==='eu'?'tu':key;
    const {base,cents,loop,end,rms,f}=sample(source,e.n);
    const [attack,rel,vib,decay]=profiles[key],pluck=decay!==0,solo=e.role==='theme';
    const start=Math.round((e.t-offset)*step*rate);
    const len=e.d*step*rate,stacc=e.art==='staccato';
    const hold=len*(stacc?.5:(pluck?1:solo?.96:.91));
    const release=rate*(stacc?.068:rel);
    const count=Math.min(L.length-start,Math.ceil(hold+release));
    const a=Math.min(rate*attack,len*.22);
    const amp=(e.v/92)**1.45*gain*(solo?1.08:1)*(e.art==='accent'?1.16:1)*.087/Math.max(drum?.19:.105,rms);
    const left=Math.sqrt(.5-pan*.36)*amp,right=Math.sqrt(.5+pan*.36)*amp;
    const speed=drum?1:2**((e.n-base+cents*.01+(e.p===12?-.032:0))/12);
    const vibrato=vib*.00057762, port=key==='er'?(solo?.042:.019):key==='di'?.011:solo?.004:0;
    const freq=2*Math.PI*(4.75+e.n%5*.17)/rate;
    const damp=decay?Math.exp(-decay/rate):1;
    const alpha=key==='yq'?.33:key==='er'?.63:key==='tu'?.215:key==='eu'?.33:key==='sx'?.42:key==='tp'||key==='ob'||key==='so'?.44:key==='cb'||key==='ti'?.32:.73;
    let idx=0,level=1,lp=0,det=0,prev=0,res=0;
    // Bow scoop and a resonant midrange for the erhu approximation. Euph. has a gentler attack.
    const form=key==='er'?.063:key==='eu'?.021:0, center=key==='er'?1460:730;
    const coef=1.83*Math.cos(2*Math.PI*center/rate);
    for(let i=0;i<count;i++){
      if(!(i&31))det=vibrato*Math.min(1,i/(rate*.34))*Math.sin(i*freq+e.t)-port*Math.max(0,1-i/(rate*.075));
      const k=idx|0;
      lp+=alpha*(f[k]+(idx-k)*(f[k+1]-f[k])-lp);
      const tail=i>hold?(1-(i-hold)/release)**2:1;
      const motion=pluck?1:.90+.10*(1-Math.abs(i/hold*2-1));
      let tone=lp;
      if(form){
        const cur=lp+coef*res-.8464*prev;
        tone=(key==='er'?.81:.82)*lp+form*(cur-prev);
        prev=res;res=cur;
      }
      const v=tone*level*Math.min(1,i/a)*tail*motion;
      L[start+i]+=v*left;R[start+i]+=v*right;
      level*=damp;
      idx+=speed*(1+det);
      if(idx>=end){
        if(key==='ti'||drum)break;
        idx-=end-loop;
      }
    }
  }
  function hall(signal,bus,spread){
    const mix=new Float32Array(bus.length);
    for(const n of [677,733,809,883,947,1031,1103,1213]){
      const d=n+spread,delay=new Float32Array(d);
      let lp=0,j=0;
      for(let i=0;i<bus.length;i++){
        const tap=delay[j];lp+=.57*(tap-lp);delay[j]=bus[i]+.775*lp;
        mix[i]+=tap;
        if(++j===d)j=0;
      }
    }
    for(const n of [277,197,127,83]){
      const d=n+spread,delay=new Float32Array(d);
      let j=0;
      for(let i=0;i<mix.length;i++){
        const y=delay[j]-.54*mix[i];delay[j]=mix[i]+.54*y;mix[i]=y;
        if(++j===d)j=0;
      }
    }
    for(let i=0;i<mix.length;i++)signal[i]+=mix[i]*.067;
  }
  function render(song,mode='all',first=0,bars=song.bars-first){
    const step=30/song.bpm,length=Math.round(bars*8*step*rate);
    const L=new Float32Array(length),R=new Float32Array(length);
    const included=e=>mode==='all'||mode==='theme'&&e.role==='theme'||
      mode==='backing'&&!['theme','double'].includes(e.role)||mode==='p'+e.p||mode==='brass'&&[7,18,19].includes(e.p)||
      mode==='folk'&&[0,16,17].includes(e.p)||mode==='perc'&&(e.p===8||X.parts[e.p].drum);
    for(const e of song.events)if(e.m>=first&&e.m<first+bars&&included(e))voice(e,L,R,step,first*8);
    const bus=new Float32Array(length);
    for(let i=0;i<length;i++)bus[i]=(L[i]+R[i])*.5;
    hall(L,bus,0);hall(R,bus,17);
    let peak=.001;
    for(let i=0;i<length;i++)peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]));
    const g=Math.min(8,1.5/peak),fade=rate*(bars===song.bars?1.35:.6);
    for(let i=0;i<length;i++){
      const amp=Math.min(1,(length-1-i)/fade);
      L[i]=Math.tanh(L[i]*g)*amp;R[i]=Math.tanh(R[i]*g)*amp;
    }
    return {L,R,rate,seconds:length/rate};
  }
  function wav({L,R,rate}){
    const bytes=new Uint8Array(44+4*L.length),view=new DataView(bytes.buffer);
    const txt=(p,s)=>bytes.set(Array.from(s,c=>c.charCodeAt(0)),p);
    const u32=(p,n)=>view.setUint32(p,n,true),u16=(p,n)=>view.setUint16(p,n,true);
    txt(0,'RIFF');u32(4,bytes.length-8);txt(8,'WAVEfmt ');u32(16,16);u16(20,1);u16(22,2);
    u32(24,rate);u32(28,rate*4);u16(32,4);u16(34,16);txt(36,'data');u32(40,bytes.length-44);
    for(let i=0;i<L.length;i++){
      view.setInt16(44+i*4,Math.round(L[i]*32767),true);
      view.setInt16(46+i*4,Math.round(R[i]*32767),true);
    }
    return bytes;
  }
  Object.assign(X,{render,wav});
})(globalThis.XY);

