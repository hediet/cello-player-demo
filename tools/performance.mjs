import {contactsAt,distance,ease,frequency,matches,movement,rock,transition} from './rig.mjs';

function glideCurve(points){
 const [start]=points[0],[end,cents]=points.at(-1);
 return u=>{
  const time=start+(end-start)*u;
  const k=points.findIndex(([t])=>t>=time);
  if(!k)return 0;
  const [a,x]=points[k-1],[b,y]=points[k];
  const f=(time-a)/(b-a);
  // Equal pitch increments are not equal distances along the string.
  return distance((x+(y-x)*f)/100)/distance(cents/100);
 };
}

export function performancePlan(events,plan,timing,expression){
 const {onsets,rests,glides,durationMs}=timing;
 const moves=plan.map((p,i)=>movement(plan[i-1]||p,p));
 const windows=moves.map((move,i)=>{
  const end=onsets[i],prev=onsets[i-1];
  if(!i||move.still)return [end,end];
  const points=glides[end];
  if(points){
   move.glide=glideCurve(points);
   return [points[0][0],points.at(-1)[0]];
  }
  // The final scale is one bowed, continuously sliding octave frame.
  if(events[i-1].bar===266&&move.slides.length===2){
   move.glide=u=>.7*u+.3*ease(u);
   return [Math.max(prev,end-125),end];
  }
  const rest=rests.find(([,attack])=>attack===end);
  if(rest)return [rest[0],end];
  const travel=Math.abs(plan[i].q[1]-plan[i-1].q[1]);
  const duration=move.shift||move.turn?48+travel*.8:85;
  const fraction=move.turn?.7:move.lower||travel>60?.65:.47;
  return [end-Math.min((end-prev)*fraction,duration),end];
 });
 function position(ms,reduced=false){
  const i=Math.max(0,onsets.findLastIndex(t=>t<=ms));
  const silent=ms<onsets[0]||ms>=durationMs||rests.some(([a,b])=>a<=ms&&ms<b);
  const next=windows[i+1];
  const target=!reduced&&next&&ms>next[0]?i+1:i;
  const [a,b]=windows[target];
  const u=reduced||ms>=b||a===b?1:Math.max(0,(ms-a)/(b-a));
  const curve=expression.cents[i];
  let cents=null;
  if(!reduced&&!silent&&curve&&u===1){
   const x=(ms-onsets[i])/expression.step,k=Math.floor(x);
   const value=curve[k]+((curve[k+1]??curve[k])-curve[k])*(x-k);
   cents=value*ease(ms-b,0,90)*ease((next?.[0]??durationMs)-ms,0,85);
  }
  return {i,silent,target,u,cents};
 }
 function action(from,to,i,j){
  if(from===plan[i]&&to===plan[j]){
   if(j===i+1)return moves[j];
   if(j===i-1&&moves[i].glide)return {...movement(from,to),reverse:moves[i]};
  }
  return movement(from,to);
 }
 function sample(ms){
  const {i,silent,target,u,cents}=position(ms);
  const notes=silent?[]:events[i].notes;
  return gesture(plan[Math.max(0,target-1)],plan[target],u,moves[target],notes,cents);
 }
 return {position,action,sample};
}

export function gesture(from,to,u,move,sounding,cents=0){
 const pose=cents?rock(to,sounding[0],cents):move.reverse?
  transition(to,from,1-u,move.reverse):transition(from,to,u,move);
 const markers=contactsAt(pose.rig,move,sounding,pose.moving);
 return {pose,markers};
}

// Sample the same contact geometry as the renderer, not the target cents.
// A lifted pad gives no excitation. A held lower finger never creates a voice.
export function soundingHz({pose,markers},note){
 const stop=note.f==='0'?note:markers.down.find(n=>matches(n,note));
 return stop?frequency(pose.rig,stop):0;
}
