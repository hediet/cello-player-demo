import * as T from 'three';
import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js';
import * as solver from './rig.mjs';
import * as performance from './performance.mjs';
window.rigSolver=solver;
window.performanceSolver=performance;

const V=([x,y,z])=>new T.Vector3(x,-y,z);
// Use one projection for the 3D scene, contact markers and Canvas fallback.
window.makeView=function(){
 const front=new T.OrthographicCamera(-1,1,1,-1,1,4000),eyes=new T.PerspectiveCamera(35,1,5,4000);
 const matrix=new T.Matrix4(),p=new T.Vector3(),orbit=new T.Quaternion();
 let width,height;
 function aim(W,H,size,center,yaw,tilt,eye){
  width=W;height=H;
  const camera=eye?eyes:front,target=V(center);
  let distance=1900;
  if(eye){
   camera.position.copy(V(eye));
   distance=camera.position.distanceTo(target);
   camera.aspect=W/H;
   camera.fov=T.MathUtils.radToDeg(2*Math.atan(H/(2*size*distance)));
   camera.up.set(-.3,0,1);
   camera.lookAt(target);
  }else{
   camera.left=-(camera.right=W/(2*size));camera.bottom=-(camera.top=H/(2*size));
   camera.quaternion.identity();
  }
  camera.quaternion.multiply(orbit.setFromEuler(new T.Euler(-tilt,yaw,0,'XYZ')).invert());
  camera.position.set(0,0,distance).applyQuaternion(camera.quaternion).add(target);
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  return camera;
 }
 function project([x,y,z]){
  p.set(x,-y,z).applyMatrix4(matrix);
  return [(1+p.x)*width/2,(1-p.y)*height/2,-p.z];
 }
 return {aim,project};
};

window.makeModel=function(canvas,context,point){
 const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene();
 const material=(color,roughness=.5,metalness=0,map=null)=>new T.MeshStandardMaterial({color,roughness,metalness,map});
 const light=new T.DirectionalLight(0xfff1db,2.1);
 light.castShadow=true;
 light.shadow.mapSize.set(256,256);
 light.shadow.normalBias=.72;light.shadow.bias=-.0006;
 scene.add(light,light.target,new T.HemisphereLight(0xfff3ec,0xb5c9e8,1.35));
 const rim=new T.DirectionalLight(0xd5e9ff,1.3);rim.position.set(2,2,-1);scene.add(rim);
 let seed=17;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 function grain(ebony){
  const c=document.createElement('canvas');c.width=1024;c.height=1024;
  const g=c.getContext('2d'),im=g.createImageData(1024,1024);
  const lines=Array.from({length:1024},()=>random()-.5);
  for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){
   const i=(x+y*1024)*4,u=x+.9*Math.sin(y*.018+x*.016)+2*Math.sin(y*.006);
   const v=lines[Math.floor(u+1024)%1024]*.14+.035*Math.sin(u*1.47)+random()*.048;
   const a=ebony?1+v*1.9:1+v+.036*Math.sin(u*.14)+.018*Math.sin(y*.15+Math.cos(x*.03))-.25*Math.pow(Math.abs(x-512)/512,2);
   const base=ebony?[38,32,30]:[178,83,29];
   for(let j=0;j<3;j++)im.data[i+j]=base[j]*a;
   im.data[i+3]=255;
  }
  g.putImageData(im,0,0);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
 }
 const spruce=material(0xffffff,.38,0,grain(false)),ebony=material(0xffffff,.42,0,grain(true));
 const amber=material(0xa04a1b,.33),dark=material(0x471a0b,.38),black=material(0x171313,.34),hole=material(0x130907,.95),maple=material(0xeebf81),brass=material(0xc89c50,.32,.45);
 function mesh(geo,mat){
  const m=new T.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;scene.add(m);return m;
 }
 const ball=new T.SphereGeometry(1,18,12),bead=new T.SphereGeometry(1,10,7);
 function oval(p,r,mat){
  const m=mesh(Math.max(...r)>25?ball:bead,mat);m.scale.set(...r);m.position.copy(V(p));return m;
 }
 function stick(a,b,r,mat,r2=r){
  const A=V(a),B=V(b),m=mesh(new T.CylinderGeometry(r2,r,A.distanceTo(B),r>12?16:9),mat);
  m.position.lerpVectors(A,B,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());return m;
 }
 function curve(points,r,mat,closed=false){
  const path=new T.CatmullRomCurve3(points.map(V),closed);
  return mesh(new T.TubeGeometry(path,Math.max(32,points.length),r,4,closed),mat);
 }
 function grid(nx,ny,fn,mat){
  // Only the open surfaces need back faces, not the hand or the strings.
  mat.side=T.DoubleSide;
  const xyz=[],uv=[],idx=[];
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const [x,y,z,u=i/nx,v=j/ny]=fn(i/nx,j/ny);
   xyz.push(x,-y,z);uv.push(u,v);
   if(i&&j){const a=j*(nx+1)+i;idx.push(a,a-nx-1,a-1,a-1,a-nx-1,a-nx-2)}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return mesh(geo,mat);
 }
 const edge=[[0,280],[66,288],[130,321],[161,363],[170,409],[159,455],[142,487],[143,500],[151,508],[135,514],[120,528],[109,568],[110,603],[125,637],[147,645],[157,648],[148,660],[159,682],[197,728],[218,790],[215,863],[185,935],[134,989],[68,1019],[0,1027]];
 const perimeter=new T.CatmullRomCurve3(edge.concat(edge.slice(1,-1).reverse().map(([x,y])=>[-x,y])).map(([x,y])=>new T.Vector3(x,y,0)),true);
 const shell=(t,k,z)=>{
  const p=perimeter.getPoint(t),x=p.x*k,y=650+(p.y-650)*k;
  return [x,y,z,.5+x/460,(1040-y)/780];
 };
 // Loft across matching left and right edges, so the corners cannot fold back over the bouts.
 const arch=(x,y)=>{
  const h=(y-654)/374;
  const w=111+52*Math.exp(-((y-393)**2)/16000)+85*Math.exp(-((y-850)**2)/21000);
  return Math.max(0,1-h*h-(x/w)**2)**1.6;
 };
 function plate(t,s,back=false){
  const p=perimeter.getPoint(.5*t),u=2*s-1,x=p.x*u;
  return [x,p.y,back?-218-26*arch(x,p.y):-99+27*arch(x,p.y),.5+x/460,(1040-p.y)/780];
 }
 const mask=document.createElement('canvas');mask.width=1536;mask.height=2560;
 const ink=mask.getContext('2d');
 ink.scale(mask.width/460,mask.height/780);ink.translate(230,-260);
 ink.fillStyle='white';ink.fillRect(-230,260,460,780);
 ink.fillStyle='black';
 for(const side of [-1,1]){
  ink.save();ink.scale(side,1);
  ink.fill(new Path2D('M 55 609 C 76 591 81 617 76 649 L 70 684 L 81 680 L 69 690 C 61 742 75 767 94 751 C 71 781 53 753 60 695 L 50 700 L 61 686 C 66 650 86 599 55 609 Z'));
  for(const [x,y,r] of [[55,609,6.5],[94,751,8.5]]){ink.beginPath();ink.arc(x,y,r,0,Math.PI*2);ink.fill()}
  ink.restore();
 }
 spruce.alphaMap=new T.CanvasTexture(mask);spruce.alphaTest=.5;
 // Sample the same spline knots on the plates, ribs and trim. This keeps
 // the corners aligned without drawing hundreds of thousands of triangles per note.
 const steps=(edge.length-1)*3;
 grid(steps,14,(t,u)=>plate(t,u),spruce);
 grid(steps,6,(t,u)=>plate(t,u,true),amber);
 grid(steps,2,(t,u)=>{const p=plate(t,u);p[2]-=18;return p},hole);
 grid(2*steps,1,(t,k)=>shell(t,1,-99-k*119),dark);
 for(const [k,z,r,m] of [[1,-100,2.8,amber],[1,-218,2.8,amber],[.976,-98.1,1.5,dark],[.976,-97.3,.6,maple]]){
  curve(Array.from({length:2*steps},(_,i)=>shell(i/(2*steps),k,z)),r,m,true);
 }
 for(const side of [-1,1]){
  stick([side*35,690,-79],[side*17,690,-28],5,maple,9);
  oval([side*35,690,-79],[12,5,4],maple);
  stick([side*12,690,-31],[side*29,690,-5],8,maple,6);
  stick([side*24,690,-23],[side*36,690,-13],5,maple,2);
  curve([[side*14,790,-11],[side*13,949,-57],[side*8,1025,-100]],1.9,black);
 }
 stick([-23,690,-31],[23,690,-31],6,maple);
 stick([0,690,-31],[0,690,0],6,maple,11);
 curve([[-30,690,-4],[-15,690,1],[0,690,2],[15,690,1],[30,690,-4]],3.1,maple);
 stick([0,1018,-158],[0,1120,-158],4,black);oval([0,1031,-158],[13,16,13],black);
 grid(16,20,(u,v)=>[(u-.5)*(68-38*Math.sin(v*2.1)),788+v*167+12*(u-.5)**2,-12-39*v-22*(u-.5)**2],ebony);
 stick([0,-108,-21],[0,273,-25],15,amber,23);
 oval([0,279,-65],[26,32,63],amber);
 for(let side of [-1,1])stick([side*13,0,-16],[side*10,-110,-33],5,amber,7);
 for(let j=0;j<4;j++){
  const side=j%2?1:-1,y=-15-j*24,z=-16-j*4;
  stick([-side*16,y,z],[side*36,y,z],3.8,black,4.8);
  oval([side*26,y,z],[1.8,6,6],brass);oval([side*40,y,z],[10,13,5],black);
 }
 for(let i=0;i<5;i++)oval([0,-116+i*2,-24-i*3],[24-i*2,24-i*3,11],i%2?dark:amber);
 for(const side of [-1,1])oval([side*23,-116,-23],[5,9,9],amber);
 const {board}=solver;
 grid(48,12,board,ebony);
 for(const u of [0,1])grid(1,10,(w,v)=>{let p=board(u,v);p[2]-=w*10;return p},black);
 grid(32,1,(u,v)=>{let p=board(u,1);p[2]-=v*10;return p},black);
 curve([[-16,-1,-2],[0,-1,2],[16,-1,-2]],2.2,black);
 const wires=[];
 for(let s=0;s<4;s++){
  const a=point(s,0),b=point(s,690),c=[(s-1.5)*14,803,-11];
  const silver=material(0xb5b5af,.25,.48);
  wires.push(stick(a,b,[.93,.79,.65,.56][s],silver));
  stick(b,c,.7,silver);stick(a,[(s-1.5)*4,-15-24*s,-14-s*4],.6,silver);
  oval(c,[4,6,4],black);oval([c[0],807,-7],[3,3,3],brass);
 }
 const skin=material(0xcd8262,.59);
 const N=44,extent=96,unit=2*extent/N;
 const hand=new MarchingCubes(N,skin,false,false,30000);
 hand.isolation=0;hand.scale.setScalar(extent);hand.frustumCulled=false;
 hand.castShadow=hand.receiveShadow=true;scene.add(hand);
 // The nail is part of the pad's surface, not an intersecting ellipsoid.
 function nailTexture(){
  const c=document.createElement('canvas');c.width=384;c.height=192;
  const g=c.getContext('2d'),pink=g.createLinearGradient(0,44,0,166);
  pink.addColorStop(0,'#ffe1c5');pink.addColorStop(.08,'#f6ceb7');
  pink.addColorStop(.12,'#e9ac99');pink.addColorStop(.81,'#e7a292');pink.addColorStop(1,'#f1baa1');
  g.fillStyle='#cd8262';g.fillRect(0,0,c.width,c.height);
  g.beginPath();g.moveTo(148,66);g.bezierCurveTo(149,36,235,36,236,66);
  g.lineTo(238,126);g.bezierCurveTo(238,177,146,177,146,126);g.closePath();
  g.strokeStyle='#bc765a';g.lineWidth=3;g.stroke();g.fillStyle=pink;g.fill();
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;return texture;
 }
 const nail=nailTexture(),depth=new T.MeshBasicMaterial({colorWrite:false,transparent:true});
 // Each digit has its own continuous skin. Round the outside of a bend around
 // the joint and meet the two inner surfaces on the angle bisector.
 function digitMesh(radii){
  const sides=16,bend=3,cap=5,rows=2+2*(bend+1)+cap;
  const geo=new T.BufferGeometry(),indices=[];
  const attribute=(name,n)=>{
   const a=new T.BufferAttribute(new Float32Array(rows*(sides+1)*n),n).setUsage(T.DynamicDrawUsage);
   geo.setAttribute(name,a);return a;
  };
  const pos=attribute('position',3),normal=attribute('normal',3),uv=attribute('uv',2);
  for(let k=0;k<rows-1;k++)for(let j=0;j<sides;j++){
   const a=k*(sides+1)+j,b=a+sides+1;indices.push(a,b,a+1,a+1,b,b+1);
  }
  geo.setIndex(indices);
  const mat=material(0xffffff,.56,0,nail);
  const m=mesh(geo,mat),front=new T.Mesh(geo,depth);
  front.frustumCulled=m.frustumCulled=false;
  front.renderOrder=1;m.renderOrder=2;m.add(front);
  const v=new T.Vector3(),n=new T.Vector3();
  function shape(chain,handNormal){
   const p=chain.map(V),axes=p.slice(1).map((x,k)=>x.clone().sub(p[k]).normalize());
   const side=handNormal?V(handNormal).cross(axes[0]):axes[0].clone().cross(axes[1]);
   if(side.lengthSq()<1e-8)side.crossVectors(axes[1],axes[2]);
   side.normalize();
   const back=axes.map(a=>a.clone().cross(side).normalize());
   const tip=radii[3];
   let vertex=0;
   function ring(center,r,out,inside,turn=0,angle=0){
    for(let j=0;j<=sides;j++){
     const theta=2*Math.PI*(j/sides-.5),x=Math.sin(theta),z=Math.cos(theta);
     const inner=z*turn>0;
     n.copy(side).multiplyScalar(x).addScaledVector(inner?inside:out,z);
     n.multiplyScalar(Math.cos(angle)).addScaledVector(axes[2],Math.sin(angle));
     v.copy(center).addScaledVector(n,r);
     pos.setXYZ(vertex,v.x,v.y,v.z);
     n.normalize();normal.setXYZ(vertex,n.x,n.y,n.z);
     const along=v.sub(p[3]).dot(axes[2])/tip;
     uv.setXY(vertex++,j/sides,center===p[3]||center===p[2]?(along+1.75)/2.75:0);
    }
   }
   ring(p[0],radii[0],back[0]);
   for(let k=1;k<=2;k++){
    const a=back[k-1],b=back[k],inside=a.clone().add(b).divideScalar(1+a.dot(b));
    for(let j=0;j<=bend;j++)ring(p[k],radii[k],a.clone().lerp(b,j/bend).normalize(),inside,a.dot(axes[k]));
   }
   for(let j=0;j<=cap;j++)ring(p[3],tip,back[2],null,0,j*Math.PI/(2*cap));
   pos.needsUpdate=normal.needsUpdate=uv.needsUpdate=true;
  }
  function setOpacity(alpha){
   mat.opacity=alpha;front.visible=alpha<1;
   if(mat.transparent!==front.visible){
    mat.transparent=front.visible;mat.depthWrite=!mat.transparent;mat.needsUpdate=true;
   }
  }
  return {shape,setOpacity};
 }
 const digits=solver.radii.map(digitMesh);
 const cloth=material(0x223843,.87);
 const sleeve=stick([0,0,0],[0,1,0],26,cloth,44);
 const upper=stick([0,0,0],[0,1,0],44,cloth,59);
 const hem=stick([0,0,0],[0,1,0],27,material(0x425766,.9));
 const elbowCap=oval([0,0,0],[44,44,44],cloth);
 const shoulderCap=oval([0,0,0],[59,59,59],cloth);
 function place(m,p,q){
  const a=V(p),b=V(q);
  m.position.lerpVectors(a,b,.5);m.scale.y=a.distanceTo(b);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
 }
 // Only the palm and wrist share a distance field.
 function segment(a,b,r,R,blend=3){
  const diff=b.map((v,i)=>v-a[i]),pad=Math.max(r,R)+blend+3;
  const lo=a.map((v,i)=>Math.max(1,Math.floor((Math.min(v,b[i])-pad+extent)/unit)));
  const hi=a.map((v,i)=>Math.min(N-2,Math.ceil((Math.max(v,b[i])+pad+extent)/unit)));
  const [dx,dy,dz]=diff,den=dx*dx+dy*dy+dz*dz||1;
  for(let k=lo[2];k<=hi[2];k++)for(let j=lo[1];j<=hi[1];j++)for(let i=lo[0];i<=hi[0];i++){
   const x=i*unit-extent-a[0],y=j*unit-extent-a[1],z=k*unit-extent-a[2];
   const t=Math.max(0,Math.min(1,(x*dx+y*dy+z*dz)/den));
   const val=r+t*(R-r)-Math.sqrt((x-t*dx)**2+(y-t*dy)**2+(z-t*dz)**2);
   const ix=i+(N-j)*N+k*N*N,old=hand.field[ix],h=Math.max(0,blend-Math.abs(val-old));
   hand.field[ix]=Math.max(old,val)+h*h/(4*blend);
  }
 }
 function pose(joints){
  hand.reset();hand.field.fill(-30);
  const {wrist,fore,elbow,shoulder,fingers,thumb,normal}=joints;
  const origin=wrist.map((v,i)=>v*.35+fingers[1][0][i]*.65);
  hand.position.copy(V(origin));
  const local=p=>p.map((x,i)=>x-origin[i]);
  const along=d=>wrist.map((v,i)=>v+d*fore[i]);
  place(sleeve,along(6),elbow);place(hem,along(4),along(10));
  place(upper,elbow,shoulder);elbowCap.position.copy(V(elbow));shoulderCap.position.copy(V(shoulder));
  segment(local(wrist),local(along(13)),20,21,5);
  for(const [i,chain] of fingers.entries()){
   const root=local(chain[0]);
   const mid=root.map((v,k)=>v*.55+local(wrist)[k]*.45-normal[k]*4);
   segment(root,mid,11.5,14.5,6);
   segment(mid,local(wrist),14,17,6);
   const [base,joint]=solver.radii[i];
   segment(root,root.map((v,k)=>v+.38*(chain[1][k]-chain[0][k])),base+.7,.62*base+.38*joint-.25,4);
   digits[i].shape(chain,normal);
  }
  segment(local(wrist),local(thumb[0]),18,16,7);
  digits[4].shape(thumb,null);
  hand.update();
  for(const attribute of Object.values(hand.geometry.attributes))attribute.addUpdateRange(0,hand.count*attribute.itemSize);
 }
 let previous=-1,lastPose;
 return {render(state){
  const {at,W,H,ratio,center,camera,size,ns,whole,joints,opacity}=state;
  if(lastPose!==joints){pose(joints);lastPose=joints}
  // A bow crossing can change the sounding finger without moving any joints.
  digits.forEach((d,i)=>d.setOpacity(opacity[i===4?'T':i+1]));
  if(previous!==at){
   previous=at;
   wires.forEach((wire,s)=>{
    const n=ns.find(n=>n.s===s);
    wire.material.color.set(n?n.mm?0xffcb66:0x78e5d1:0xc6c3be);
    wire.material.emissive.set(n?n.mm?0x9a5e14:0x236454:0x222326);
   });
  }
  const dpr=Math.min(2,ratio);
  if(canvas.width!==Math.floor(W*dpr)||canvas.height!==Math.floor(H*dpr)){
   renderer.setPixelRatio(dpr);renderer.setSize(W,H,false);
  }
  light.target.position.copy(V(center));light.position.copy(V(center)).add(new T.Vector3(-430,570,920));
  const r=whole?700:Math.max(190,H/size*.65);
  Object.assign(light.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:100,far:2200});
  light.shadow.camera.updateProjectionMatrix();
  renderer.render(scene,camera);
 }};
};
