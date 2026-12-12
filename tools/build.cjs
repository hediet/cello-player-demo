const fs=require('fs');
const assert=require('node:assert/strict');
const {readScore,planScore,encodePlan}=require('./phrasing.mjs');
const source=fs.readFileSync('prototype.html','utf8');
const events=readScore(source);
const {bars,durationMs}=require('../recording/onsets.json');
assert.deepEqual(Object.entries(bars).flatMap(([bar,times])=>times.map(()=>Number(bar))),
 events.map(e=>e.bar),'Recording must have one onset per solo note in each bar');
const onsets=Object.values(bars).flat();
assert([...onsets,durationMs].every((t,i)=>Number.isInteger(t)&&t>(i?onsets[i-1]:-1)),
 'Recording times must increase strictly through the end of the clip');
const audio=fs.readFileSync('recording/michel.flac','base64');
const plan=encodePlan(planScore(events));
const result=require('esbuild').buildSync({entryPoints:['tools/model.js'],bundle:true,write:false,minify:true,legalComments:'inline'});
const bundle='/*\n'+fs.readFileSync('tools/node_modules/three/LICENSE','utf8')+'\n*/\n'+result.outputFiles[0].text;
fs.writeFileSync('preview.html',source.replace('/*PLAN*/',JSON.stringify(plan))
 .replace('/*TIMING*/',JSON.stringify({onsets,durationMs}))
 .replace('/*RENDERER*/',()=>bundle).replace('/*AUDIO*/',audio));
