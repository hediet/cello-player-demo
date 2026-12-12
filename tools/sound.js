// Worker: render once, then let a normal media element handle accurate
// seeking and pitch-preserving playback at any of the practice speeds.
self.onmessage=({data:{step,toneStep,partials,durationMs,rms,voices}})=>{
 const rate=24000,block=rate*step/1000;
 const mix=new Float32Array(rate*durationMs/1000);
 const sine=Float32Array.from({length:16384},(_,i)=>Math.sin(i*Math.PI/8192));
 let seed=817;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648)-1;
 const strings=Array.from({length:4},()=>({
  phase:0,offsets:Float32Array.from({length:partials},()=>random()*8192),
  amplitude:new Float32Array(partials)
 }));
 const last=[];
 for(const voice of voices){
  const prev=last[voice.s];
  if(prev&&prev.start+prev.hz.length*step===voice.start&&prev.hz.at(-1)&&voice.hz[0]&&
     Math.abs(Math.log2(prev.hz.at(-1)/voice.hz[0]))<.04){
   prev.next=voice.hz[0];
   voice.joined=true;
  }
  last[voice.s]=voice;
 }
 for(const {start,s,tone,hz,gain,next,joined} of voices){
  const string=strings[s],{amplitude,offsets}=string;
  const spectrum=Float32Array.from(atob(tone),c=>(c.charCodeAt(0)/255)**2);
  const change=new Float32Array(partials);
  let cursor=start*rate/1000,phase=string.phase,pressure=joined?1:0;
  let f=hz.find(v=>v>0),air=0,flutter=0;
  const blocks=hz.length+(next?0:Math.ceil(100/step));
  for(let k=0;k<blocks;k++){
   // A release lets the previous string length ring down. Never sweep
   // through an open-string pitch as a stopped finger leaves the board.
   if(hz[k])f=hz[k];
   const target=hz[k+1]||(k===hz.length-1&&next)||f;
   const drift=(target-f)/block;
   const frame=Math.min(k*step/toneStep,spectrum.length/partials-1);
   const a=Math.floor(frame)*partials,b=Math.min(a+partials,spectrum.length-partials);
   const blend=frame%1;
   pressure=hz[k]?pressure+(1-pressure)*.46:pressure*.74;
   const level=pressure*gain;
   const count=Math.min(partials,Math.floor(10600*100/Math.max(f,target)));
   for(let h=0;h<partials;h++){
    const power=spectrum[a+h]+(spectrum[b+h]-spectrum[a+h])*blend;
    change[h]=((h<count?power*level:0)-amplitude[h])/block;
   }
   for(let j=0;j<block&&cursor<mix.length;j++){
    const noise=random();
    flutter+=.015*(noise-flutter);
    air+=.4*(noise-air);
    phase=(phase+(f+j*drift)*(1+flutter*.002)*16384/(100*rate))%16384;
    let value=0;
    for(let h=0;h<partials;h++){
     amplitude[h]+=change[h];
     value+=amplitude[h]*sine[((h+1)*phase+offsets[h])&16383];
    }
    mix[cursor++]+=value+.018*level*(air-flutter);
   }
  }
  string.phase=phase;
  if(!next)amplitude.fill(0);
 }
 // A short diffuse room response, with less high-frequency energy in
 // successive reflections. There is no recorded sound in this buffer.
 for(const delay of [587,797,1039,1303]){
  let reflection=0;
  for(let i=delay;i<mix.length;i++){
   reflection+=.48*(mix[i-delay]-reflection);
   mix[i]+=.11*reflection;
  }
 }
 // Match broad half-second dynamics when switching sources. Do not amplify
 // quiet gaps just because the orchestra continues through a cello rest.
 const stride=rate/10;
 const gains=rms.map((v,k)=>{
  const a=Math.max(0,k-2)*stride,b=Math.min(mix.length,(k+3)*stride);
  let power=0;
  for(let i=a;i<b;i++)power+=mix[i]*mix[i];
  return Math.min(.35,(v/32768)/Math.max(.25,Math.sqrt(power/(b-a))));
 });
 let peak=0;
 for(let i=0;i<mix.length;i++){
  const t=Math.max(0,i/stride-.5),k=Math.floor(t);
  mix[i]*=gains[k]+((gains[k+1]??gains[k])-gains[k])*(t-k);
  peak=Math.max(peak,Math.abs(mix[i]));
 }
 if(!(peak>0))throw new Error('No playable string contacts');
 const wav=new ArrayBuffer(44+mix.length*2),header=new DataView(wav);
 const tag=(p,s)=>{for(let i=0;i<s.length;i++)header.setUint8(p+i,s.charCodeAt(i))};
 tag(0,'RIFF');header.setUint32(4,wav.byteLength-8,true);tag(8,'WAVEfmt ');
 header.setUint32(16,16,true);header.setUint16(20,1,true);header.setUint16(22,1,true);
 header.setUint32(24,rate,true);header.setUint32(28,rate*2,true);
 header.setUint16(32,2,true);header.setUint16(34,16,true);
 tag(36,'data');header.setUint32(40,mix.length*2,true);
 const scale=Math.min(32768,29500/peak);
 for(let i=0;i<mix.length;i++)header.setInt16(44+2*i,Math.round(scale*mix[i]),true);
 self.postMessage(wav,[wav]);
};
