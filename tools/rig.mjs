// Millimetres in cello coordinates: +x toward A, +y toward bridge, +z out of the top.
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const length=a=>Math.sqrt(dot(a,a)),unit=a=>mul(a,1/(length(a)||1));
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),rad=Math.PI/180;
const angle=(a,b)=>Math.acos(clamp(dot(unit(a),unit(b)),-1,1))/rad;
const bones=[[42,24,19],[45,27,20],[42,26,19],[34,20,17]];
const shoulder=[114,211,-266];
// Radii at the four joints of each tapered digit, shared by the skin and solver.
export const radii=[
 [9,7.9,6.55,6.2],[9.2,8.1,6.7,6.35],[8.8,7.7,6.9,6.8],
 [7.9,6.9,6,5.9],[12.5,10.5,8.8,8]
];
const radius=radii.map(r=>r[3]);
const spreadLimit=[33,21,22,36].map(x=>x*rad);
const fingerMin=i=>[-spreadLimit[i],-.57,0,-.53],fingerMax=i=>[spreadLimit[i],1.5,1.85,1.42];
const thumbMin=[-1,-1,-1,-2,-.15,-.18],thumbMax=[.7,.85,.85,2,1.05,1.34];
export const tuning=[36,43,50,57];
export const distance=semitones=>690*(1-2**(-semitones/12));
export const point=(s,d)=>[(s-1.5)*(7.7+d*.011),d,4-Math.abs(s-1.5)**2*(1.1+d*.0023)];
export const board=(u,v)=>[(u-.5)*(32+33*v),v*580,2.8-(u-.5)**2*(19+23*v)];
export const contact=n=>point(n.s,n.mm??distance(n.p-tuning[n.s]));
export const digit=f=>f==='T'?4:Number(f)-1;
export const matches=(a,b)=>a.f===b.f&&a.s===b.s&&a.p===b.p;
export function neckGap([x,y,z]){
 const t=clamp((y+108)/381,0,1);
 return Math.hypot(x,z+21+4*t,Math.max(0,y-273))-15-8*t-8.6;
}
function thumbSamples(thumb){
 return [thumb[1],mul(add(thumb[1],thumb[2]),.5),thumb[2],mul(add(thumb[2],thumb[3]),.5),thumb[3]];
}
function rotate([x,y,z],a,b,c){
 [y,z]=[y*Math.cos(a)-z*Math.sin(a),z*Math.cos(a)+y*Math.sin(a)];
 [x,z]=[x*Math.cos(b)+z*Math.sin(b),z*Math.cos(b)-x*Math.sin(b)];
 return [x*Math.cos(c)-y*Math.sin(c),x*Math.sin(c)+y*Math.cos(c),z];
}
// Intersection of two bone-length spheres; swivel selects a point on the elbow circle.
function hingeAxes(a,b,hint){
 const dir=unit(sub(b,a)),u=unit(sub(hint,mul(dir,dot(dir,hint))));
 return [dir,u,cross(dir,u)];
}
function hinge(a,b,l,r,hint,swivel){
 const [dir,u,v]=hingeAxes(a,b,hint),d=clamp(length(sub(b,a)),Math.abs(l-r)+.001,l+r-.001);
 const along=(d*d+l*l-r*r)/(2*d),height=Math.sqrt(Math.max(0,l*l-along*along));
 return add(add(a,mul(dir,along)),add(mul(u,height*Math.cos(swivel)),mul(v,height*Math.sin(swivel))));
}
const world=(q,p)=>add(q.slice(0,3),rotate(p,q[3],q[4],q[5]));
function chainFor(q,i){
 if(i<4){
  const lengths=bones[i];
  const chain=[world(q,[[1,-29,-2],[-3,-9,1],[0,10,0],[9,28,-4]][i])];
  const k=7+4*i,spread=q[k];
  let flex=0;
  for(let j=0;j<3;j++){
   flex+=q[k+1+j];
   const x=Math.cos(flex);
   const direction=rotate([-x*Math.cos(spread),x*Math.sin(spread),-Math.sin(flex)],q[3],q[4],q[5]);
   chain.push(add(chain[j],mul(direction,lengths[j])));
  }
  return chain;
 }
 // Thumb base, metacarpal and two phalanges. The opposition angle rotates the flexion plane.
 const base=world(q,[57,-16,-14]),axis=unit(q.slice(23,26));
 const tangent=unit(cross(axis,[0,1,0]));
 const bend=add(mul(tangent,Math.cos(q[26])),mul(cross(axis,tangent),Math.sin(q[26])));
 const thumb=[base];let a=0;
 for(const [j,l] of [44,31,23].entries()){
  if(j)a+=q[26+j];
  thumb.push(add(thumb[j],mul(add(mul(axis,Math.cos(a)),mul(bend,Math.sin(a))),l)));
 }
 return thumb;
}
export function skeleton(q){
 const wrist=world(q,[82,0,-7]);
 const elbow=hinge(shoulder,wrist,310,255,[1,.38,0],q[6]);
 const fore=unit(sub(elbow,wrist)),wristBend=angle(fore,sub(wrist,q));
 const fingers=bones.map((_,i)=>chainFor(q,i)),thumb=chainFor(q,4);
 const normal=rotate([0,0,1],q[3],q[4],q[5]);
 return {wrist,elbow,shoulder,fore,wristBend,fingers,thumb,normal};
}
// A link sweeps a sphere of linearly varying radius. Distance squared minus
// the squared sum of radii is quadratic in the two link parameters. Test its
// four edges and interior minimum, not just corresponding joints.
function checkLinks(a,b,hit,margin){
 for(let k=0;k<3;k++)if(a.lo[k]>b.hi[k]+margin||b.lo[k]>a.hi[k]+margin)return;
 const w=sub(a.p,b.p),r=a.r+b.r+margin;
 const u=a.length2,v=b.length2,h=dot(a.d,b.d)+a.dr*b.dr;
 const x=dot(a.d,w)-a.dr*r,y=dot(b.d,w)+b.dr*r;
 function check(s,t){
  const dx=w[0]+s*a.d[0]-t*b.d[0],dy=w[1]+s*a.d[1]-t*b.d[1],dz=w[2]+s*a.d[2]-t*b.d[2];
  const gap=Math.sqrt(dx*dx+dy*dy+dz*dz)-a.r-b.r-s*a.dr-t*b.dr;
  if(gap<hit.gap)Object.assign(hit,{gap,s,t,a:a.index,b:b.index});
 }
 check(0,clamp(y/v,0,1));check(1,clamp((y+h)/v,0,1));
 check(clamp(-x/u,0,1),0);check(clamp((h-x)/u,0,1),1);
 const det=u*v-h*h;
 if(det>0){
  const s=(h*y-v*x)/det,t=(u*y-h*x)/det;
  if(s>0&&s<1&&t>0&&t<1)check(s,t);
 }
}
export function fingerGaps(rig,margin=1){
 const chains=[...rig.fingers,rig.thumb];
 const links=chains.map((chain,i)=>chain.slice(0,3).map((p,index)=>{
  const q=chain[index+1],r=radii[i][index],end=radii[i][index+1],dr=end-r,d=sub(q,p);
  const lo=p.map((v,k)=>Math.min(v-r,q[k]-end)),hi=p.map((v,k)=>Math.max(v+r,q[k]+end));
  return {index,p,d,r,dr,lo,hi,length2:dot(d,d)-dr*dr};
 }));
 const gaps=[];
 for(let i=0;i<4;i++)for(let j=i+1;j<5;j++){
  const hit={i,j,gap:margin};
  for(const a of links[i])for(const b of links[j])checkLinks(a,b,hit,margin);
  gaps.push(hit);
 }
 return gaps;
}
// External gravity moments only. No string reaction, muscle co-contraction or tendon model.
export function moments(rig){
 const {shoulder,elbow,wrist,fingers}=rig;
 const gravity=[0,9.81*Math.cos(30*rad),-9.81*Math.sin(30*rad)];
 const loads=[
  [add(shoulder,mul(sub(elbow,shoulder),.44)),1.9],
  [add(elbow,mul(sub(wrist,elbow),.43)),1.12],
  [add(wrist,mul(sub(fingers[1][0],wrist),.85)),.43]
 ];
 return [shoulder,elbow,wrist].map((joint,i)=>length(loads.slice(i).reduce((m,[p,mass])=>
  add(m,mul(cross(sub(p,joint),gravity),mass*.001)),[0,0,0])));
}
export function setup(contacts,middle,focus,step,keepNeck=false){
 const targets=Array.from({length:5},()=>[]);
 for(const {f,p} of contacts)targets[digit(f)].push(p);
 const stopped=targets[4].length>0,high=stopped||(middle>262&&!keepNeck);
 const thumbGoal=stopped?add(targets[4][0],[0,0,radius[4]]):high?[21,middle-53,12]:[9,Math.min(230,middle-11),-49-middle*.03];
 // Oppose the thumb from the nut side before closing the index over it.
 const q=stopped?[focus[0]+43,middle,54,-.33,.27,-.36,-.5]:
  [focus[0]+56,middle,high?42:33,.05,high?.04:.24,high?-.14:.24,high?-.38:.15];
 const min=[-12,middle-55,8,-.7,-.6,-.95,-1.25],max=[113,middle+55,80,.7,1.04,1,1.1];
 for(let i=0;i<4;i++){
  const wide=targets[i].length===2;
  q.push((i-1.5)*(step-18)*.016,wide?.25:.04,wide?.18:1.04,wide?-.37:.54);
  min.push(...fingerMin(i));max.push(...fingerMax(i));
 }
 if(stopped)q.push(-.93,-.28,-.2,.85,.37,.22);
 else q.push(-.8,-.38,-.5,high?.3:-.3,.53,.28);
 min.push(...thumbMin);max.push(...thumbMax);
 return {q,min,max,targets,high,thumbGoal};
}
export function evaluate(q,problem){
 const rig=skeleton(q),{wrist,fore,normal,fingers,thumb,shoulder}=rig;
 const {targets,thumbGoal,high}=problem;
 const errors=[],r=[];
 function pull(a,b,k){const delta=sub(a,b);r.push(...mul(delta,k));return length(delta)}
 for(let i=0;i<4;i++){
  const [root,pip,dip,tip]=fingers[i],k=7+4*i;
  const goal=targets[i];
  for(let j=0;j<goal.length;j++){
   const desired=add(goal[j],[0,0,radius[i]]);
   const pad=j?add(tip,mul(unit(sub(dip,tip)),length(sub(goal[1],goal[0])))):tip;
   errors.push(pull(pad,desired,goal.length===2?9:2.5));
  }
  // Ligament-like spring preferences, not anatomical force estimates.
  r.push(q[k]*4,(q[k+1]-.12)*2,(q[k+2]-.95)*2,(q[k+3]-.58*q[k+2])*2);
  if(goal.length===1)r.push(Math.max(0,.75-(dip[2]-tip[2])/bones[i][2])*7,(dip[0]-tip[0]-3)*.24);
  if(!goal.length)r.push((tip[2]-25)*.085,Math.max(0,16-tip[2])*1.1,(tip[0]-4)*.14);
  for(const p of [root,pip,dip])r.push(Math.max(0,11-p[2])*1.2);
  if(i)for(let j=1;j<=3;j++){
   const p=fingers[i-1][j],b=fingers[i][j];
   r.push(Math.max(0,p[1]-b[1]+(goal.length&&targets[i-1].length?0:12))*.45);
  }
 }
 for(const {gap} of fingerGaps(rig,.55))r.push((.55-gap)*2.8);
 const thumbError=pull(thumb[3],thumbGoal,targets[4].length?2.5:high?.055:.26);
 for(const p of thumbSamples(thumb))r.push(Math.max(0,.45-neckGap(p))*2);
 if(targets[4].length)errors.push(thumbError);
 if(high){
  for(const p of thumb.slice(1,3))r.push(Math.max(0,9-p[2]));
  if(!targets[4].length)r.push(Math.max(0,15-thumb[3][2])*.9);
 }else{
  for(const p of thumb.slice(1,3))r.push(Math.max(0,1-Math.hypot(p[0]/32,(p[2]+18)/32))*16);
 }
 r.push((length(q.slice(23,26))-1)*5,(q[27]-.55)*2,(q[28]-.3)*2);
 const reach=length(sub(wrist,shoulder));
 r.push(Math.max(0,reach-528),Math.max(0,235-reach));
 const axis=unit(sub(wrist,q));
 r.push(...mul(sub(fore,axis),8),Math.max(0,rig.wristBend-36)*.65);
 const [shoulderMoment,elbowMoment]=moments(rig);
 r.push(shoulderMoment*.26,elbowMoment*.43);
 r.push(Math.max(0,7-wrist[2])*.25,Math.max(0,-20-rig.elbow[2])*.04);
 r.push(q[3]*3,q[5]*2,q[6]*2,Math.max(0,.7-normal[2])*5);
 for(let j=0;j<q.length;j++)r.push((q[j]-problem.q[j])*(j<3?.032:1.2));
 if(problem.frame){
  const {center,previous,hover}=problem.frame;
  r.push((q[1]-center)*.17);
  if(previous){
   // Let the fingers reach within a position before moving the arm.
   pull(wrist,previous.wrist,.15);
   pull(rig.elbow,previous.elbow,.055);
   if(!targets[4].length)pull(thumb[3],previous.thumb[3],.08);
  }
  for(const {i,p} of hover)pull(fingers[i][3],p,.23);
 }
 return {r,error:Math.max(0,...errors),rig,cost:r.reduce((s,x)=>s+x*x,0)};
}
// Damped Gauss-Newton equilibrium of the contact, clearance and rest-pose springs.
export function solve(problem,iterations=23){
 let q=problem.q.slice(),state=evaluate(q,problem),lambda=.15;
 const n=q.length;
 for(let pass=0;pass<iterations;pass++){
  const {r}=state;
  const J=q.map((v,j)=>{
   const h=j<3?.02:.0005,copy=q.slice();copy[j]+=h;
   return evaluate(copy,problem).r.map((x,k)=>(x-r[k])/h);
  });
  const a=Array.from({length:n},()=>new Float64Array(n+1));
  for(let i=0;i<n;i++)for(let j=0;j<=i+1;j++){
   const rhs=j===i+1,col=rhs?r:J[j];
   let s=0;for(let k=0;k<r.length;k++)s+=J[i][k]*col[k];
   if(rhs)a[i][n]=-s;
   else a[i][j]=a[j][i]=s+(i===j?lambda*(i<3?.006:6):0);
  }
  const delta=new Float64Array(n);
  // Eliminate joints that reach a hard stop, then redistribute the correction.
  const active=new Set();
  for(let round=0;round<5;round++){
   const m=a.map(row=>row.slice());
   for(const i of active){
    m[i].fill(0);m[i][i]=1;m[i][n]=delta[i];
   }
   for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
    const f=m[j][i]/m[i][i];for(let k=i+1;k<=n;k++)m[j][k]-=f*m[i][k];
   }
   const count=active.size;
   for(let i=n-1;i>=0;i--){
    let s=m[i][n];for(let k=i+1;k<n;k++)s-=m[i][k]*delta[k];
    const step=s/m[i][i];
    delta[i]=clamp(step,problem.min[i]-q[i],problem.max[i]-q[i]);
    if(delta[i]!==step)active.add(i);
   }
   if(active.size===count)break;
  }
  const next=q.map((v,i)=>clamp(v+delta[i],problem.min[i],problem.max[i]));
  const ns=evaluate(next,problem);
  if(ns.cost<state.cost){
   const improvement=state.cost-ns.cost;
   q=next;state=ns;lambda=Math.max(.001,lambda*.45);
   if(improvement<.001)break;
  }else lambda*=5;
 }
 return {q,...state};
}
export function decodePlan(events,encoded){
 const plan=[];
 for(const [i,p] of encoded.entries()){
  if(p===null){plan.push(plan[i-1]);continue}
  // A change of sounding string can reuse the pose but change which fingers support it.
  const {q,rig}=p.q?{q:p.q,rig:skeleton(p.q)}:plan[i-1];
  plan.push({...p,q,rig,stops:[...events[i].notes.filter(n=>n.f!=='0'),...p.held]});
 }
 return plan;
}
export function movement(a,b){
 const rest=a!==b&&b.rest;
 const common=b.stops.filter(n=>a.stops.some(m=>matches(n,m)));
 const leaving=a.stops.filter(n=>!common.some(m=>matches(n,m)));
 const arriving=b.stops.filter(n=>!common.includes(n));
 const shift=b.frame-a.frame,turn=a.rig.thumb[3][2]*b.rig.thumb[3][2]<0;
 const slides=!rest&&!turn?leaving.filter(n=>arriving.some(m=>m.s===n.s&&n.f===m.f)):[];
 const guide=shift&&!turn&&!rest&&!slides.length&&leaving.find(n=>n.f!=='T'&&leaving.filter(p=>p.f===n.f).length===1&&
  arriving.some(m=>m.s===n.s&&m.p!==n.p)&&!b.stops.some(m=>m.f===n.f));
 const lower=!shift&&!rest&&arriving.length===1&&leaving.length===1&&arriving.find(n=>
  n.f!=='T'&&leaving[0].s===n.s&&leaving[0].p>n.p&&digit(leaving[0].f)>digit(n.f));
 const roll=common.find(n=>a.stops.find(m=>m.f===n.f).s!==b.stops.find(m=>m.f===n.f).s);
 return {common,leaving,arriving,shift,guide,lower,slides,turn,rest,roll,still:a.q===b.q};
}
export function ease(u,lo=0,hi=1){
 const t=clamp((u-lo)/(hi-lo),0,1);
 return t*t*t*(10+t*(-15+6*t));
}
// A straight blend of joint angles lets held notes drift. Reject steps that make
// the fit worse, particularly near a straight finger or a joint limit.
function alignPad(q,i,target,damping=240){
 const base=7+4*i,min=i===4?thumbMin:fingerMin(i),max=i===4?thumbMax:fingerMax(i);
 for(let iter=0;iter<6;iter++){
  const p=chainFor(q,i)[3],error=sub(target,p);
  if(length(error)<.04)break;
  const J=min.map((_,k)=>{
   const tmp=q.slice();tmp[base+k]+=.0001;
   return mul(sub(chainFor(tmp,i)[3],p),10000);
  });
  // Damped least squares: J' (J J' + lambda I)^-1 error.
  const [a,b,c]=[0,1,2].map(j=>[0,1,2].map(k=>J.reduce((s,v)=>s+v[j]*v[k],j===k?damping:0)));
  const det=dot(a,cross(b,c));
  const correction=[dot(error,cross(b,c)),dot(error,cross(c,a)),dot(error,cross(a,b))].map(x=>x/det);
  const next=q.slice();
  J.forEach((v,k)=>next[base+k]=clamp(q[base+k]+clamp(dot(v,correction),-.16,.16),min[k],max[k]));
  if(length(sub(target,chainFor(next,i)[3]))>=length(error))break;
  for(let j=0;j<J.length;j++)q[base+j]=next[base+j];
 }
}
function setHeight(q,i,z){
 const k=8+4*i;
 for(let j=0;j<4;j++){
  const chain=chainFor(q,i),err=z-chain[3][2];
  if(Math.abs(err)<.02)break;
  const axis=rotate([-Math.sin(q[k-1]),-Math.cos(q[k-1]),0],q[3],q[4],q[5]);
  const dz=cross(axis,sub(chain[3],chain[0]))[2];
  if(Math.abs(dz)<5)break;
  q[k]=clamp(q[k]+clamp(err/dz,-.25,.25),fingerMin(i)[1],fingerMax(i)[1]);
 }
}
function separateDigits(q,rig,move){
 const chains=[...rig.fingers,rig.thumb];
 const pointAt=(c,k,t)=>add(c[k],mul(sub(c[k+1],c[k]),t));
 // At the closest points, project penetration onto the free joints. A
 // planted finger must not be pushed off its note by a passing finger.
 for(let pass=0;pass<12;pass++){
  const hit=fingerGaps(rig,.12).reduce((a,b)=>a.gap<b.gap?a:b);
  if(hit.gap>=.08)break;
  const {i,j,a,b,s,t}=hit;
  const left=pointAt(chains[i],a,s),right=pointAt(chains[j],b,t);
  const normal=unit(sub(left,right));
  const delta=[];
  let norm=1;
  for(const [f,k,u,p,sign] of [[i,a,s,left,1],[j,b,t,right,-1]]){
   if(move.common.some(n=>digit(n.f)===f))continue;
   const lo=f===4?thumbMin:fingerMin(f),hi=f===4?thumbMax:fingerMax(f);
   const weight=[...move.leaving,...move.arriving].some(n=>digit(n.f)===f)?.3:1;
   for(let l=0;l<lo.length;l++){
    const ix=7+4*f+l,tmp=q.slice();tmp[ix]+=.0001;
    const dp=sub(pointAt(chainFor(tmp,f),k,u),p);
    const d=sign*dot(normal,dp)*10000;
    if((d>0&&q[ix]>=hi[l])||(d<0&&q[ix]<=lo[l]))continue;
    norm+=weight*d*d;
    delta.push([ix,weight*d,lo[l],hi[l]]);
   }
  }
  if(!delta.length)break;
  for(const [k,d,lo,hi] of delta)q[k]=clamp(q[k]+d*(.12-hit.gap)/norm,lo,hi);
  for(const f of [i,j]){
   const old=chains[f][3][2];
   chains[f]=chainFor(q,f);
   const floor=Math.min(old,radius[f]+5);
   if(f!==4&&chains[f][3][2]<floor){
    setHeight(q,f,floor);
    chains[f]=chainFor(q,f);
   }
   if(f===4)rig.thumb=chains[f];else rig.fingers[f]=chains[f];
  }
 }
}
function rollPad(q,i,roll,start,end,t,u){
 const [a,b]=[start,end].map(p=>p.stops.find(n=>n.f===roll.f));
 const h0=length(sub(contact(a),contact(roll))),h1=length(sub(contact(b),contact(roll)));
 const at=(chain,h)=>add(chain[3],mul(unit(sub(chain[2],chain[3])),h));
 const from=at(start.rig.fingers[i],h0),to=at(end.rig.fingers[i],h1);
 // First flatten onto the common string, then roll the pad across the other string.
 const h=h0+(h1-h0)*(h1?ease(u,.7,1):ease(u,0,.3));
 const p=at(chainFor(q,i),h);
 for(let j=0;j<3;j++)q[j]+=from[j]+(to[j]-from[j])*t-p[j];
}
const between=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const tip=(rig,i)=>(i===4?rig.thumb:rig.fingers[i])[3];

// The palm travels farther than the planted pad. Roll it about the forearm,
// bend the finger joints back onto the string and let the elbow follow.
export function rock(pose,note,cents){
 const stop=contact(note),dy=(690-stop[1])*(1-2**(-cents/1200));
 const q=pose.q.slice(),base=pose.rig;
 const active=digit(note.f),joint=8+4*active;
 q[3]=clamp(q[3]+dy*.006,-.7,.7);
 q[5]=clamp(q[5]+dy*.004,-.95,1);
 q[joint]=clamp(q[joint]-dy*.003,fingerMin(active)[1],fingerMax(active)[1]);
 // Pivot about the sounding pad, including at a flexion limit where a
 // fingertip-only inverse solve could no longer reach the string.
 const target=add(tip(base,active),sub(point(note.s,stop[1]+dy),stop));
 const offset=sub(target,chainFor(q,active)[3]);
 for(let j=0;j<3;j++)q[j]+=offset[j];
 // Of the possible elbow positions on the hinge circle take the nearest
 // to the resting elbow, rather than shaking the upper arm with the wrist.
 const [,u,v]=hingeAxes(shoulder,world(q,[82,0,-7]),[1,.38,0]);
 const arm=sub(base.elbow,shoulder);
 q[6]=clamp(Math.atan2(dot(arm,v),dot(arm,u)),-1.25,1.1);
 if(base.thumb[3][2]<0)alignPad(q,4,add(base.thumb[3],[Math.abs(dy)*.14,dy*.34,0]),32);
 const moving=pose.stops.map(n=>{
  const i=digit(n.f),p=contact(n),mm=p[1]+dy;
  if(i!==active)alignPad(q,i,add(tip(base,i),sub(point(n.s,mm),p)),32);
  return {...n,mm};
 });
 const rig=skeleton(q);
 separateDigits(q,rig,{common:[note],leaving:pose.held,arriving:[]});
 return {q,rig,frame:pose.frame,moving};
}
export function transition(start,end,u,move=movement(start,end)){
 if(u<=0||start===end)return start;
 if(u>=1||move.still)return end;
 const {common,guide,lower,shift,slides,turn,roll,rest,glide}=move;
 const moving=[],travel=glide?.(u);
 const handoff=glide&&guide;
 const transfer=handoff?ease(u,.80,.918):0;
 let t=shift&&!turn?ease(u,.06,.94):ease(u);
 if(handoff){
  // The departing finger carries the pitch until the lower finger takes over.
  const span=contact(move.arriving[0])[1]-contact(guide)[1];
  const reach=tip(end.rig,digit(guide.f))[1]-contact(guide)[1];
  t=(travel*span+transfer*(reach-span))/reach;
 }else if(glide)t=slides.length===1?.55*ease(u)+.45*travel:travel;
 const q=between(start.q,end.q,t);
 q[6]=start.q[6]+(end.q[6]-start.q[6])*ease(u,0,.85);
 const lift=4*t*(1-t);
 if(shift&&!common.length&&!glide&&(turn||start.rig.thumb[3][2]>0))q[2]+=lift*4;
 if(turn)q[0]+=lift*32;
 if(roll)rollPad(q,digit(roll.f),roll,start,end,t,u);
 for(let i=0;i<5;i++){
  const old=start.stops.find(n=>digit(n.f)===i),next=end.stops.find(n=>digit(n.f)===i);
  const keep=common.some(n=>digit(n.f)===i);
  if((!old&&!next)||(roll&&digit(roll.f)===i)||(i===4&&!keep&&!slides.includes(old)))continue;
  const a=tip(start.rig,i),b=tip(end.rig,i);
  const p=between(a,b,t);
  if(glide&&slides.includes(old)){
   const target=between(a,b,travel);
   alignPad(q,i,target,32);
   moving.push({...next,mm:target[1]});
   continue;
  }
  if(handoff&&(old===guide||next===move.arriving[0])){
   const dest=contact(move.arriving[0]);
   const stop=between(contact(guide),dest,travel);
   const anchor=add(stop,[0,0,radius[i]]);
   const offset=old?sub(b,add(dest,[0,0,radius[i]])):sub(a,add(contact(guide),[0,0,radius[i]]));
   alignPad(q,i,add(anchor,mul(offset,old?transfer:1-transfer)),32);
   moving.push({...old||next,mm:stop[1]});
   continue;
  }
  if(keep){
   alignPad(q,i,p,32);
   // A tap can interrupt vibrato with this same stop several mm off center.
   if(contact(old)[1]!==contact(next)[1])moving.push({...next,mm:p[1]});
   continue;
  }
  const air=ease(u,0,.27)*(1-ease(u,.73,1));
  const free=!turn&&[start,end].every(s=>s.stops.filter(n=>digit(n.f)===i).length<=1);
  if(old&&next){
   const sliding=slides.some(n=>n.f===old.f);
   p[2]+=air*(sliding?2:turn||rest?14:10);
   if(sliding||free)alignPad(q,i,p);
  }else if(old){
   const release=guide===old?ease(u,.6,.95):lower?ease(u,.52,1):ease(u,0,shift ? .3 : .48);
   p[2]=a[2]+(b[2]-a[2])*release;
   if(guide===old){
    p[0]+=(point(old.s,p[1])[0]-p[0])*(1-release);
    p[2]+=air*2;
   }
   if(free){
    if(lower)for(let k=0;k<2;k++)p[k]=a[k]+(b[k]-a[k])*release;
    alignPad(q,i,p);
   }
  }else{
   const landing=lower===next?ease(u,0,.48):ease(u,shift ? .67 : .5,1);
   p[2]=a[2]+(b[2]-a[2])*landing;
   if(free){
    const approach=lower===next?landing:shift?t:ease(u,0,.68);
    for(let k=0;k<2;k++)p[k]=a[k]+(b[k]-a[k])*approach;
    alignPad(q,i,p);
   }
  }
  if(i<4)setHeight(q,i,p[2]);
 }
 let rig=skeleton(q);
 for(let i=0;i<4;i++){
  const a=start.rig.fingers[i][3][2],b=end.rig.fingers[i][3][2];
  const z=Math.min(radius[i]+6,a,b);
  if(rig.fingers[i][3][2]<z-.1){
   setHeight(q,i,z);
   rig.fingers[i]=chainFor(q,i);
  }
  separateDigits(q,rig,move);
 }
 if(!common.length){
  let offset=0;
  for(const [x,y,z] of thumbSamples(rig.thumb)){
   const t=clamp((y+108)/381,0,1);
   const r=23.6+8*t;
   if(neckGap([x,y,z])<0)offset=Math.max(offset,Math.sqrt(Math.max(0,r*r-(z+21+4*t)**2-Math.max(0,y-273)**2))-x);
  }
  if(offset>0){
   q[0]+=offset;
   rig=skeleton(q);
  }
 }
 return {q,rig,frame:start.frame+shift*t,moving};
}

function padCenter(rig,n){
 const i=digit(n.f),chain=i===4?rig.thumb:rig.fingers[i];
 const delta=sub(add(contact(n),[0,0,radius[i]]),chain[3]);
 const axis=sub(chain[2],chain[3]);
 const h=i===4?0:clamp(dot(delta,axis)/dot(axis,axis),0,1);
 return add(chain[3],mul(axis,h));
}
export function padGap(rig,n){
 return length(sub(add(contact(n),[0,0,radius[digit(n.f)]]),padCenter(rig,n)));
}
export function frequency(rig,n){
 const mm=n.f==='0'?0:padCenter(rig,n)[1];
 return 440*2**((tuning[n.s]-69)/12)*690/(690-mm);
}
export function contactsAt(rig,move,sounding,moving=[]){
 const opacity={'1':.5,'2':.5,'3':.5,'4':.5,T:.5},down=[];
 const fixed=[...move.common,...move.leaving,...move.arriving];
 const stops=moving.length?fixed.filter(n=>!moving.some(m=>m.f===n.f)).concat(moving):fixed;
 for(const stop of stops){
  const current=moving.includes(stop)&&sounding.find(n=>n.s===stop.s&&n.f===stop.f);
  const n=current?{...current,mm:stop.mm}:stop;
  const gap=padGap(rig,n);
  if(gap<=1.1)down.push(n);
  const pressed=sounding.some(m=>matches(n,m))?1:.75;
  opacity[n.f]=Math.max(opacity[n.f],pressed-(pressed-.5)*ease(gap,1.1,4));
 }
 return {down,opacity};
}
