import {setup,neckGap,decodePlan,padGap,point,board,matches,fingerGaps,radii} from './rig.mjs';
import {readScore,planScore,encodePlan} from './phrasing.mjs';
import {performancePlan,gesture,soundingHz} from './performance.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const events=readScore(fs.readFileSync('prototype.html','utf8'));
const plan=decodePlan(events,encodePlan(planScore(events)));
const {bars,...timing}=JSON.parse(fs.readFileSync('recording/onsets.json','utf8'));
timing.onsets=Object.values(bars).flat();
const performance=performancePlan(events,plan,timing,JSON.parse(fs.readFileSync('recording/expression.json','utf8')));
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const fingers=notes=>notes.map(n=>n.f).sort().join('');
const moves=plan.map((p,i)=>performance.action(plan[i-1]||p,p,i-1,i));
const sample=(i,u)=>gesture(plan[i-1]||plan[i],plan[i],u,moves[i],events[i].notes);
const down=(i,u)=>fingers(sample(i,u).markers.down);
assert.equal(plan.length,473);
assert.equal(events.flatMap(e=>e.notes).length,566);
assert.deepEqual(events.flatMap((e,i)=>e.grace?[i]:[]),[23]);
assert.equal(events.slice(0,300).filter(e=>e.notes[0].printed).length,11);
assert.deepEqual(events.flatMap((e,i)=>e.rest?[i]:[]),[380,394,408,414]);
assert(events.slice(380).every(e=>e.notes.length===2&&e.notes[0].s+1===e.notes[1].s));
assert.deepEqual(events.slice(300,304).map(e=>e.notes[0].f),['T','1','3','1']);
assert.deepEqual(events.slice(453).map(e=>e.notes.map(n=>n.p)),Array.from({length:20},(_,i)=>[52+i,64+i]));
assert(events[147].notes[0].printed&&events[147].notes[0].f==='1','printed change in bar 246');
assert(moves[1].shift>0&&moves[1].turn);
assert(!moves[8].turn&&!moves[9].shift,'take the short E-flat on D in the next A-flat frame');
assert(moves[20].shift<0&&fingers(moves[20].slides)==='3');
assert.equal(down(20,.5),'3','sound the same finger through the portamento');
assert(moves[21].still&&moves[23].turn);
assert.equal(down(24,.5),'24','set the lower finger before releasing the grace note');
assert.equal(moves[43].guide.f,'3');

// The first crossing places 3 on A. In the next cell it is already there.
assert.equal(down(46,.5),'12');
assert.equal(down(48,.5),'13');
assert(!moves[46].still&&moves[47].still&&moves[50].still);
assert.equal(plan[46].rig,plan[47].rig);
assert.equal(fingers(plan[46].held),'12');
assert.equal(fingers(plan[47].held),'13');
for(let i=44;i<300;i++){
 const {bar,notes:[n]}=events[i];
 assert(!plan[i].stops.some(s=>s.f==='T'),`stopped thumb in bar ${bar}`);
 if(bar===247||n.printed)continue;
 assert.equal(n.f,'1232'[i%4],`bar ${bar}, event ${i}`);
 assert.equal(n.s,i%4===2?3:2);
 if(i%4)assert(!moves[i].shift,`shift within cell at ${i}`);
}
for(let i=156;i<172;i++)assert(plan[i].stops.every(n=>n.s===2),'sul D');
for(const i of [158,168]){
 const a=events[i-1].notes[0],b=events[i].notes[0];
 assert(b.printed&&a.p===b.p&&a.f!==b.f&&!moves[i].still);
}
for(const i of [204,236]){
 assert.equal(fingers(moves[i].slides),'1');
 const tip=sample(i,.5).pose.rig.fingers[0][3],gap=dist(tip,point(2,tip[1]))-radii[0][3];
 assert(gap>1&&gap<3,`light index slide at ${i}`);
}

const {min,max}=setup([],100,[0,100,0],32);
const lengths=[[42,24,19],[45,27,20],[42,26,19],[34,20,17],[44,31,23]];
let frames=0,worstHold=0,closestNeck=Infinity,closestSkin=Infinity,maxStep=0;
for(const [i,p] of plan.entries()){
 assert(p.error<1,`contact error ${p.error} mm at ${i}`);
 for(const n of p.held){
  assert(!moves[i].rest&&!moves[i].shift&&plan[i-1].stops.some(m=>matches(n,m)));
  const notes=events[i].notes,sounding=notes.find(m=>m.s===n.s);
  assert(!notes.some(m=>m.f===n.f));
  if(sounding)assert(sounding.p>n.p);
  else{
   assert(events[i].rapid&&notes.some(m=>Math.abs(m.s-n.s)===1));
   const back=events.slice(i+1,i+4).flatMap(e=>e.notes).find(m=>m.s===n.s||m.f===n.f);
   assert(back&&back.s===n.s&&(matches(back,n)||back.p>n.p),`unused support at ${i}`);
  }
 }
 if(process.argv.includes(String(i)))console.log(i,p);
}
function checkPose({rig:cur,q},where){
 assert(q.every((v,j)=>Number.isFinite(v)&&(j<3||v>=min[j]-1e-6&&v<=max[j]+1e-6)),where);
 assert(Math.abs(dist(cur.shoulder,cur.elbow)-310)<.01&&Math.abs(dist(cur.elbow,cur.wrist)-255)<.01,where);
 for(const gap of fingerGaps(cur)){
  assert(gap.gap>=0,`digits ${gap.i}/${gap.j} overlap at ${where}`);
  closestSkin=Math.min(closestSkin,gap.gap);
 }
 const chains=[...cur.fingers,cur.thumb];
 for(const [k,chain] of chains.entries()){
  for(let j=0;j<3;j++)assert(Math.abs(dist(chain[j],chain[j+1])-lengths[k][j])<1e-6,where);
  if(k<4){
   const [x,y,z]=chain[3],v=y/580;
   assert(z-radii[k][3]>=board(.5+x/(32+33*v),v)[2],`pad below curved board at ${where}`);
  }
 }
 closestNeck=Math.min(closestNeck,...cur.thumb.slice(1).map(neckGap));
 frames++;
 return chains;
}
function checkMove(i,j){
 const start=plan[i],end=plan[j],move=performance.action(start,end,i,j);
 let last;
 for(let frame=0;frame<=64;frame++){
  const sounding=events[frame?j:i].notes,where=`${i} to ${j}, sample ${frame}`;
  const {pose,markers}=gesture(start,end,frame/64,move,sounding);
  const chains=checkPose(pose,where);
  if(last&&Math.abs(i-j)===1)for(const [k,c] of chains.entries())maxStep=Math.max(maxStep,dist(last[k][3],c[3]));
  last=chains;
  for(const n of move.common)worstHold=Math.max(worstHold,padGap(pose.rig,n));
  if(frame===0||frame===64){
   const expected=(frame?end:start).stops;
   const {down,opacity}=markers;
   assert(down.length===expected.length&&expected.every(n=>down.some(m=>matches(n,m))),where);
   for(const [f,alpha] of Object.entries(opacity)){
    const wanted=sounding.some(n=>n.f===f) ? 1 : expected.some(n=>n.f===f) ? .75 : .5;
    assert.equal(alpha,wanted,`${where}, finger ${f}`);
   }
  }
 }
}
for(let i=1;i<plan.length;i++){checkMove(i-1,i);checkMove(i,i-1)}
for(const [a,b] of [[2,216],[167,8],[254,33],[0,254],[299,0],[472,0],[46,400]])checkMove(a,b);

const pitch=hz=>69+12*Math.log2(hz/440);
const midiAt=t=>pitch(soundingHz(performance.sample(t),events[performance.position(t).i].notes[0]));
assert(midiAt(29205)>70.75&&midiAt(29250)<70.25,'late B to A-sharp drop');
assert(midiAt(65030)<59.7&&midiAt(65110)>60.8&&midiAt(65150)>62&&midiAt(65205)>62.9,'guided portamento');
const vibrato=[];
for(let t=0;t<timing.durationMs;t+=5){
 const {i,cents,silent}=performance.position(t);
 const frame=performance.sample(t);
 checkPose(frame.pose,`${t} ms`);
 if(silent){
  assert(!Object.values(frame.markers.opacity).includes(1),`sounding stop in rest at ${t}`);
  continue;
 }
 const notes=events[i].notes;
 const hz=notes.map(n=>soundingHz(frame,n));
 if(cents||timing.onsets[i]===t||i>=453)
  assert(hz.every(h=>h>0)&&notes.every(n=>n.f==='0'||frame.markers.opacity[n.f]===1),`lost contact at ${t}`);
 if(cents)assert(Math.abs(100*(pitch(hz[0])-notes[0].p)-cents)<2,`vibrato fit at ${t}`);
 if(i>=453)assert(Math.abs(pitch(hz[1])-pitch(hz[0])-12)<.04,`octave at ${t}`);
 if(t>=2780&&t<=5030)vibrato.push(pitch(hz[0]));
}
const cycles=vibrato.filter((p,i)=>i&&p>=68.1&&vibrato[i-1]<68.1).length;
assert(cycles>=13&&cycles<=16&&Math.max(...vibrato)-Math.min(...vibrato)>.45,'opening vibrato');
assert(dist(performance.sample(2900).pose.rig.wrist,plan[1].rig.wrist)>5,'rock the hand, not just its label');
const bowOnly=moves.filter((m,i)=>i&&m.still&&events[i].notes[0].s!==events[i-1].notes[0].s).length;
console.log({frames,shifts:moves.filter(m=>m.shift).length,bowOnly,worstFit:Math.max(...plan.map(p=>p.error)),worstHold,closestNeck,closestSkin,maxStep});
assert(worstHold<=1.1&&closestNeck>=-.1&&maxStep<11);
