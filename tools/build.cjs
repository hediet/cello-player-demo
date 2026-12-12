const fs=require('fs');
const assert=require('node:assert/strict');
const esbuild=require('esbuild');
const {readScore,planScore,encodePlan}=require('./phrasing.mjs');
const {decodePlan}=require('./rig.mjs');
const {performancePlan,soundingHz}=require('./performance.mjs');
const source=fs.readFileSync('prototype.html','utf8');
const events=readScore(source);
const {bars,...timing}=require('../recording/onsets.json');
const {durationMs,rests,glides}=timing;
const {tones,toneStep,partials,rms,...expression}=require('../recording/expression.json');
assert.deepEqual(Object.entries(bars).flatMap(([bar,times])=>times.map(()=>Number(bar))),
 events.map(e=>e.bar),'Recording must have one onset per solo attack in each bar');
const onsets=timing.onsets=Object.values(bars).flat();
assert([...onsets,durationMs].every((t,i)=>Number.isInteger(t)&&t>(i?onsets[i-1]:-1)),
 'Recording times must increase strictly through the end of the clip');
assert.deepEqual(rests.map(([,end])=>end),[...onsets.filter((_,i)=>events[i].rest),durationMs]);
for(const [time,points] of Object.entries(glides)){
 const i=onsets.indexOf(+time);
 assert(i>0&&points[0][0]>onsets[i-1]&&points.at(-1)[0]<onsets[i+1]);
 assert.equal(points.at(-1)[1],100*(events[i].notes[0].p-events[i-1].notes[0].p));
}
const audio=fs.readFileSync('recording/michel.flac','base64');
const plan=encodePlan(planScore(events));
const performance=performancePlan(events,decodePlan(events,plan),timing,expression);
// Embed contact trajectories, not a second recording. Both strings of a
// double stop are sampled from the same solved skeleton at every instant.
const step=5,voices=[];
for(const [i,{notes}] of events.entries()){
 const start=onsets[i],next=onsets[i+1]??durationMs;
 const end=rests.find(([,attack])=>attack===next)?.[0]??next;
 const group=notes.map(({s},j)=>{
  const tone=tones[i][j];
  assert.equal(Buffer.from(tone,'base64').length,Math.ceil((end-start)/toneStep)*partials);
  return {start,s,tone,hz:[],gain:notes.length===2?.64:1};
 });
 for(let t=start;t<end;t+=step){
  const sample=performance.sample(t);
  notes.forEach((n,j)=>group[j].hz.push(Math.round(soundingHz(sample,n)*100)));
 }
 for(const v of group)assert(v.hz.some(h=>h>0)&&v.hz.every(Number.isFinite),`Missing contact at ${start} ms`);
 voices.push(...group);
}
const sound=esbuild.transformSync(fs.readFileSync('tools/sound.js','utf8'),{minify:true}).code;
const result=esbuild.buildSync({entryPoints:['tools/model.js'],bundle:true,write:false,minify:true,legalComments:'inline'});
const bundle='/*\n'+fs.readFileSync('tools/node_modules/three/LICENSE','utf8')+'\n*/\n'+result.outputFiles[0].text;
fs.writeFileSync('preview.html',source.replace('/*PLAN*/',JSON.stringify(plan))
 .replace('/*TIMING*/',JSON.stringify(timing)).replace('/*EXPRESSION*/',JSON.stringify(expression))
 .replace('/*SOUND*/',()=>JSON.stringify(sound)).replace('/*VOICES*/',JSON.stringify({step,toneStep,partials,durationMs,rms,voices}))
 .replace('/*RENDERER*/',()=>bundle).replace('/*AUDIO*/',audio));
