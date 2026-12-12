import {contact,digit,distance,fingerGaps,matches,setup,solve,tuning} from './rig.mjs';

const mean=values=>values.reduce((a,b)=>a+b,0)/values.length;
const stopped=e=>e.notes.filter(n=>n.f!=='0');
const same=(a,b)=>a.length===b.length&&a.every(n=>b.some(m=>matches(n,m)));

export function readScore(source){
 return JSON.parse(source.match(/const events=(.+);/)[1]);
}

// A frame is the first finger's approximate semitone above an open string.
// A backward extension and the wider finger intervals in thumb position need not move the hand.
function reach(n,frame){
 const stop=n.p-tuning[n.s],offset=stop-frame;
 if(n.f==='T')return 4*Math.max(0,offset+1,-2-offset)**2+.1*Math.abs(offset+2);
 const finger=digit(n.f);
 if(!finger&&offset===-1)return 1.35;
 if(frame>=8&&finger&&offset===finger+1)return .15;
 return 3*(offset-finger)**2;
}

function frames(events){
 const rows=[];
 for(const [i,event] of events.entries()){
  const notes=stopped(event);
  if(!notes.length)continue;
  const last=rows.at(-1);
  if(last&&!event.rest&&last.end===i-1&&same(notes,last.notes)){last.end=i;continue}
  const options=[];
  for(let frame=1;frame<=23;frame++){
   let cost=0,prior=null;
   if(last){
    cost=Infinity;
    for(const p of last.options){
     const d=Math.abs(frame-p.frame);
     const move=d&&!event.rest?(1.6+.17*d)*(last.end<i-1 ? .3 : 1):0;
     if(p.cost+move<cost){cost=p.cost+move;prior=p}
    }
   }
   options.push({frame,cost:cost+mean(notes.map(n=>reach(n,frame))),prior});
  }
  rows.push({start:i,end:i,notes,options});
 }
 const result=events.map(()=>2);
 if(!rows.length)return result;
 let best=rows.at(-1).options.reduce((a,b)=>a.cost<=b.cost?a:b);
 // Use a free open string to prepare the next position rather than waiting until the attack.
 for(let i=rows.length-1;i>=0;i--){
  result.fill(best.frame,i?rows[i-1].end+1:0,i===rows.length-1?events.length:rows[i].end+1);
  best=best.prior;
 }
 return result;
}

const below=(p,n)=>p.s===n.s&&p.p<n.p&&n.f!=='T'&&(p.f==='T'||digit(p.f)<digit(n.f));

// In a four-sixteenth cell, leave the other string stopped if the next bow
// crossing can use that stop (or a higher finger above it) in the same frame.
function across(p,i,events,positions){
 const e=events[i];
 if(!e.rapid||e.notes.some(n=>n.s===p.s)||!stopped(e).some(n=>Math.abs(n.s-p.s)===1))return false;
 for(let k=i+1;k<=i+3&&positions[k]===positions[i];k++){
  const next=events[k];
  if(next.rest||!next.rapid)return false;
  if(next.notes.some(n=>n.f===p.f))return next.notes.some(n=>matches(n,p));
  const back=next.notes.find(n=>n.s===p.s);
  if(back)return below(p,back);
 }
 return false;
}

// Plan in score order at build time. A direct click and a sequential traversal use the same pose.
export function planScore(events){
 const positions=frames(events),history=new Map(),plan=[];
 for(const [i,e] of events.entries()){
  const frame=positions[i],last=plan.at(-1),stable=!e.rest&&last?.frame===frame;
  if(!stable)history.clear();
  if(stable&&same(e.notes,events[i-1].notes)){plan.push(last);continue}
  const written=stopped(e);
  const barre=written.length===2&&written[0].f===written[1].f;
  const held=stable&&!barre?last.stops.filter(p=>
   !written.some(n=>n.f===p.f)&&!last.stops.some(n=>n!==p&&n.f===p.f)&&
   (written.some(n=>below(p,n))||across(p,i,events,positions))
  ):[];
  if(held.length&&same([...written,...held],last.stops)){
   plan.push({...last,held,stops:[...written,...held]});
   continue;
  }
  const center=distance(frame+(frame>=8?2:1.5));
  const step=Math.min(32,Math.max(15,(690-center)*.055));
  const hover=new Map(history),upcoming=[];
  for(let k=i+1;upcoming.length<3&&positions[k]===frame&&!events[k].rest;k++){
   if(!same(events[k-1].notes,events[k].notes))upcoming.push(stopped(events[k]));
  }
  for(const notes of upcoming.reverse())for(const n of notes)hover.set(n.f,n);
  const fit=()=>{
   const all=[...written,...held];
   const near=all.length?all:stopped(events.slice(i+1).find(v=>stopped(v).length)||e);
   const x=near.length?mean(near.map(n=>contact(n)[0])):0;
   // Don't flip the thumb twice for a brief reach back up the lower strings.
   const keepNeck=e.rapid&&!e.rest&&frame<=8&&last?.rig.thumb[3][2]<0;
   const problem=setup(all.map(n=>({f:n.f,p:contact(n)})),center,[x,center,0],step,keepNeck);
   problem.frame={center,previous:stable?last.rig:null,hover:[]};
   for(const [f,n] of hover)if(f!=='T'&&!all.some(p=>p.f===f)){
    const [x,y,z]=contact(n);
    problem.frame.hover.push({i:digit(f),p:[x,y,z+19]});
   }
   return solve(problem,barre||problem.targets[4].length?50:23);
  };
  let pose=fit();
  while(held.length&&(pose.error>.8||fingerGaps(pose.rig).some(h=>h.gap<.05))){
   held.pop();
   pose=fit();
  }
  plan.push({q:pose.q,rig:pose.rig,error:pose.error,frame,held,stops:[...written,...held],rest:e.rest});
  for(const n of written)history.set(n.f,n);
 }
 return plan;
}

export function encodePlan(plan){
 return plan.map(({q,error,frame,held,rest},i)=>plan[i]===plan[i-1]?null:{
  q:q===plan[i-1]?.q?null:q.map(v=>+v.toFixed(7)),error:+error.toFixed(3),frame,held,rest
 });
}
