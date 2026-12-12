const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
  const page=await b.newPage({viewport:{width:1194,height:834},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))});
  const url=process.argv[2]||require('url').pathToFileURL(process.cwd()+'/preview.html').href;
  await page.goto(url);assert.equal(page.url(),url);assert.deepEqual(errors,[]);
  assert.match(await page.title(),/Dvořák · Cello Concerto in B minor/);
  const stage=page.locator('#stage');
  const button=name=>page.getByRole('button',{name,exact:true});
  const slider=page.getByRole('slider',{name:'Transition progress'});
  const note=async(i,title,j=0)=>{
   const head=page.locator(`svg .head[data-i="${i}"][data-j="${j}"]`);
   assert.equal(await head.locator('title').textContent(),title);
   await head.click();
   assert.equal(await page.evaluate(()=>at),i);
  };
  const shot=async name=>{await page.waitForFunction(()=>animation===0);await stage.screenshot({path:name+'.png'})};
  await shot('initial');
  assert(await page.evaluate(()=>!!model));
  assert.equal(await page.locator('svg .head').count(),566);
  assert.equal(await button('Replay transition').count(),0);
  assert.deepEqual(await page.evaluate(()=>{
   const blocked=[];
   for(const [i,heads] of nodes.entries())for(const head of heads){
    head.scrollIntoView({block:'nearest',inline:'nearest'});
    const b=head.getBoundingClientRect();
    if(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('.head')!==head)blocked.push([i,head.dataset.j]);
   }
   paper.scrollTo(0,0);
   return blocked;
  }),[]);
  assert.equal(await page.locator('#pitch').textContent(),'E♭4');
  assert.match(await page.locator('#steps').textContent(),/2 on the A string/);
  const pos=()=>page.evaluate(()=>[cameraX,cameraY,canvas.clientWidth,canvas.clientHeight]);
  const next=async()=>button('Next note').click();
  const previous=async()=>button('Previous note').click();
  const sightline=()=>page.evaluate(()=>{
   const [nearA,nearC,farA,farC]=[[3,110],[0,110],[3,600],[0,600]].map(([s,d])=>view.project(point(s,d)));
   return {width:nearC[0]-nearA[0],farWidth:farC[0]-farA[0],rise:nearA[1]-farA[1],run:farA[0]-nearA[0]};
  });
  assert.equal(await button('Player view').getAttribute('aria-pressed'),'true');
  const player=await sightline();
  assert(player.width>player.farWidth&&player.farWidth>0&&player.rise>2*Math.abs(player.run),
   'A on the left, strings receding up the screen toward the bridge');
  await button('Player view').tap();
  assert.equal(await button('Player view').getAttribute('aria-pressed'),'false');
  const front=await sightline();
  assert(front.width<0&&front.rise<0);
  await button('Player view').tap();
  await button('10').tap();await shot('shift');
  assert(await page.evaluate(()=>at===1&&pose===plan[1]));
  await button('Reset view').tap();
  const start=await pos();
  await page.evaluate(()=>{window.samples=[];const frame=()=>{samples.push([cameraY,pose.rig.fingers[1][3][2]]);if(samples.length<100)requestAnimationFrame(frame)};requestAnimationFrame(frame)});
  await next();await page.waitForFunction(()=>!animation);
  const samples=await page.evaluate(()=>samples);
  assert(new Set(samples.map(p=>p[1])).size>=3);assert(samples.every(p=>p[0]===start[1]));
  assert.deepEqual(await pos(),start);
  await previous();await page.waitForFunction(()=>!animation);
  assert(await page.evaluate(()=>at===1&&from===plan[2]&&pose===plan[1]));
  assert.match(await page.locator('#pitch').textContent(),/B♭4\s+→\s+A♭4/);
  await note(4,'Bar 225 · A♭4 · Index');await page.waitForFunction(()=>!animation);
  assert(await page.evaluate(()=>from===plan[1]&&pose===plan[4]));
  await next();
  assert(await slider.isDisabled());
  assert(await page.evaluate(()=>animation===0&&pose===plan[5]));
  await button('Animato').tap();await shot('animato');
  assert(await page.evaluate(()=>at===44&&markers.opacity.T===.5&&markers.opacity[1]===1));
  await page.getByRole('button',{name:'Full cello'}).click();await shot('whole');
  await page.getByRole('button',{name:'Skeleton'}).click();await shot('arm');
  const viewer=page.locator('canvas[aria-label*="Rotatable"]');
  await viewer.hover();await page.mouse.down();await page.mouse.move(1090,305,{steps:3});await page.mouse.up();
  await shot('body');
  await viewer.hover();await page.mouse.down();await page.mouse.move(1160,300,{steps:4});await page.mouse.up();
  await shot('rear');
  await page.getByRole('button',{name:'Reset view'}).click();
  await page.getByRole('button',{name:'Skeleton'}).click();
  await page.getByRole('button',{name:'Hand detail'}).click();
  await button('Pickup').click();
  await shot('low');
  assert(await page.evaluate(()=>at===0&&from===plan[44]&&pose===plan[0]));
  await button('Player view').tap();
  await button('Reset view').tap();
  const fingerPixels=alpha=>page.evaluate(alpha=>{
   draw();
   const image=document.createElement('canvas');
   image.width=surface.width;image.height=surface.height;
   const g=image.getContext('2d');
   g.drawImage(surface,0,0);
   const {data}=g.getImageData(0,0,image.width,image.height);
   const pixels=[];
   for(let i=3;i<data.length;i+=4){
    if(Math.abs(data[i]-alpha)<=1&&[-8,8,-8*image.width,8*image.width].every(d=>Math.abs(data[i+d]-alpha)<=1))pixels.push(i);
   }
   return pixels;
  },alpha);
  const halfAlpha=(await fingerPixels(128)).length;
  assert(halfAlpha>100,`expected translucent finger interiors, got ${halfAlpha} pixels`);
  await button('Player view').tap();
  await next();await shot('low2');
  await button('11').click();
  await page.waitForFunction(()=>animation===0);
  assert(await page.evaluate(()=>at===172&&events[at].bar===248));
  const c=page.locator('canvas[aria-label*="Rotatable"]');
  await c.hover();await page.mouse.down();await page.mouse.move(1060,300,{steps:2});await page.mouse.up();
  await shot('side');
  await page.getByRole('button',{name:'Reset view'}).tap();
  const box=await c.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  const session=await page.context().newCDPSession(page);
  for(const [type,d] of [['touchStart',40],['touchMove',55],['touchMove',70],['touchEnd',0]]){
   await session.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:x-d,y,id:1},{x:x+d,y,id:2}]:[]});
  }
  await page.waitForFunction(()=>scale>1.4,null,{timeout:2000});
  await page.getByRole('button',{name:'Reset view'}).tap();
  await page.getByRole('button',{name:'Skeleton'}).tap();
  await page.screenshot({path:'tablet.png'});
  await button('Skeleton').tap();
  await page.emulateMedia({reducedMotion:'reduce'});
  await note(19,'Bar 230 · B4 · Ring');
  await note(20,'Bar 230 · A♯4 · Ring');
  assert(await page.evaluate(()=>!animation&&pose===plan[20]));
  assert.match(await page.locator('#gesture').textContent(),/toward the nut/);
  await slider.fill('0');
  assert(await page.evaluate(()=>pose===plan[19]&&markers.down.length===3));
  const fingerLabels=()=>page.evaluate(()=>{
   const seen=[],fill=ctx.fillText;
   ctx.fillText=function(text,x,y){if(/^[1-4T]$/.test(text))seen.push({text,x,y});fill.call(this,text,x,y)};
   try{draw()}finally{ctx.fillText=fill}
   return seen;
  });
  const labels=await fingerLabels();
  assert(['1','2','3'].every(f=>labels.some(l=>l.text===f)));
  await shot('support');
  await slider.fill('50');
  assert.equal(await page.locator('#phase').textContent(),'Glide 3');
  assert(await page.evaluate(()=>!animation&&markers.down.length===1&&markers.opacity[3]===1));
  await page.locator('aside').screenshot({path:'guide.png'});
  await slider.press('ArrowLeft');
  assert(await page.evaluate(()=>at===20&&progress===.49));
  const mid=await page.evaluate(()=>[pose.q,markers.opacity,cameraX,cameraY]);
  await note(20,'Bar 230 · A♯4 · Ring');
  assert(await page.evaluate(()=>progress===.49&&!animation));
  await previous();
  assert.deepEqual(await page.evaluate(()=>[from.q,from.opacity,...cameraPath[0].slice(0,2)]),mid);
  assert(await page.evaluate(()=>at===19&&pose===plan[19]));
  await next();
  await slider.fill('100');
  await previous();
  await slider.fill('51');
  assert.deepEqual(await page.evaluate(()=>pose.q),mid[0],'scrub the contacting glide in reverse');
  await note(23,'Bar 231 · F♯4 · Little');
  assert.match(await page.locator('#pitch').textContent(),/Grace note/);
  await note(45,'Bar 240 · D♯4 · Middle');
  await note(46,'Bar 240 · B4 · Ring');
  assert.match(await page.locator('#support').textContent(),/1 on D · 2 on D/);
  await slider.fill('50');
  assert(await page.evaluate(()=>markers.opacity[1]===.75&&markers.opacity[2]===.75&&markers.opacity[3]===.5));
  await slider.fill('100');
  assert(await page.evaluate(()=>markers.opacity[2]===.75&&markers.opacity[3]===1));
  const heldOnA=await fingerPixels(191);
  await page.locator('aside').screenshot({path:'held.png'});
  await next();
  assert(await slider.isDisabled());
  assert(await page.evaluate(()=>at===47&&from.rig===to.rig&&markers.down.length===3&&
   markers.opacity[2]===1&&markers.opacity[3]===.75),'bow crossing swaps emphasis without moving the hand');
  const heldOnD=await fingerPixels(191);
  assert(heldOnA.length&&heldOnD.length,'expected 75% opaque supporting fingers on both strings');
  assert.notDeepEqual(heldOnA,heldOnD,'the rendered support must change even with cached hand geometry');
  assert.match(await page.locator('#gesture').textContent(),/Bow only · A → D/);
  await note(158,'Bar 247 · D♯4 · Index');
  assert.match(await page.locator('#target').textContent(),/sul D.*Printed fingering/);
  await note(203,'Bar 249 · E4 · Middle');
  await note(204,'Bar 250 · E♯4 · Index');
  await slider.fill('50');
  assert.equal(await page.locator('#phase').textContent(),'Slide 1');
  await slider.fill('100');
  await page.setViewportSize({width:834,height:1194});
  await note(254,'Bar 253 · G5 · Ring');
  assert(await page.evaluate(()=>markers.down.length===3));
  assert(await page.locator('aside').evaluate(el=>el.scrollHeight<=el.clientHeight&&el.scrollWidth<=el.clientWidth));
  await page.screenshot({path:'portrait.png'});
  await page.setViewportSize({width:768,height:1024});
  for(const mode of ['player','front']){
   if(mode==='front')await button('Player view').tap();
   const badges=await fingerLabels();
   assert.equal(badges.length,3);
   for(const [i,p] of badges.entries())for(const q of badges.slice(0,i)){
    assert(Math.hypot(p.x-q.x,p.y-q.y)>=20,`overlapping finger labels in ${mode} view`);
   }
  }
  await button('Player view').tap();
  assert(await page.evaluate(()=>paper.scrollWidth===paper.clientWidth));
  await button('Zoom score in').tap();
  assert(await page.evaluate(()=>paper.scrollWidth>paper.clientWidth));
  await button('Zoom score out').tap();
  assert(await page.evaluate(()=>paper.scrollWidth===paper.clientWidth));
  await note(299,'Bar 255 · B♭4 · Middle');
  await next();
  assert(await page.evaluate(()=>at===300&&markers.opacity.T===1&&band.ownerSVGElement===paper.lastElementChild));
  await button('12').tap();
  assert(await page.evaluate(()=>at===380&&events[at].bar===261&&paper.querySelectorAll('.head.active').length===2));
  await note(400,'Bar 262 · G4 · Index',1);
  assert(await page.evaluate(()=>markers.opacity.T===1&&markers.opacity[1]===1&&
   nodes[400].every(h=>h.classList.contains('active'))));
  await note(422,'Bar 264 · F♯5 · Ring',1);
  const [thumb,ring]=await fingerLabels();
  assert.deepEqual([thumb.text,ring.text].sort(),['3','T']);
  assert(Math.hypot(thumb.x-ring.x,thumb.y-ring.y)>=25,'distinct double-stop badges');
  await page.screenshot({path:'octaves.png'});
  await note(472,'Bar 267 · B5 · Ring',1);
  assert(await button('Next note').isDisabled());

  await page.emulateMedia({reducedMotion:'no-preference'});
  const timeline=page.getByRole('slider',{name:'Recording position',exact:true});
  const listen=button('Play recording'),pause=button('Pause recording');
  const source=page.getByRole('combobox',{name:'Audio source'});
  assert(await page.evaluate(()=>audio.paused&&Math.abs(audio.duration-134.5)<.001));
  await page.waitForFunction(()=>!$('sound').options[1].disabled);
  assert.equal(await source.locator('option[value="synthesis"]').textContent(),'Model cello');
  await timeline.fill('2900');
  const rocking=await page.evaluate(()=>pose.q);
  assert(await page.evaluate(()=>markers.opacity[1]===1&&$('phase').textContent.includes('Vibrato')));
  await timeline.fill('2970');
  assert.notDeepEqual(await page.evaluate(()=>pose.q),rocking);
  await timeline.fill('2985');
  assert(await page.evaluate(()=>rocking===0&&$('phase').textContent.includes('Vibrato')),
   'keep the vibrato readout through the zero crossing');
  await timeline.fill('2900');
  assert.deepEqual(await page.evaluate(()=>pose.q),rocking,'reproducible mid-vibrato seek');
  await source.selectOption('synthesis');
  assert(await page.evaluate(()=>audio.id==='synthesis'&&audio.paused&&Math.abs(audio.duration-134.5)<.001&&
   Math.abs(audio.currentTime-2.9)<.001));
  assert.deepEqual(await page.evaluate(()=>pose.q),rocking);
  const sound=await page.evaluate(async()=>{
   const buffer=await (await fetch(audio.src)).arrayBuffer();
   const rate=new DataView(buffer).getUint32(24,true),pcm=new Int16Array(buffer,44);
   let peak=0;
   for(const x of pcm)peak=Math.max(peak,Math.abs(x));
   function magnitude(time,hz){
    let re=0,im=0;
    for(let i=0;i<rate/4;i++){
     const phase=2*Math.PI*i*hz/rate,x=pcm[time*rate+i];
     re+=x*Math.cos(phase);im+=x*Math.sin(phase);
    }
    return Math.hypot(re,im)*4/rate;
   }
   return {peak,low:magnitude(129.5,164.81),high:magnitude(129.5,233.08),
    off:magnitude(129.5,207.65),tail:magnitude(134,493.88)};
  });
  assert(sound.peak<32767&&Math.min(sound.low,sound.high)>Math.max(100,5*sound.off)&&!sound.tail,
   `expected both stopped strings, headroom and a final rest: ${JSON.stringify(sound)}`);
  await source.selectOption('recording');
  await next();await page.waitForFunction(()=>!animation);
  assert.deepEqual(await page.evaluate(()=>from.q),rocking,'step from the frozen vibrato, not the written pitch');
  await slider.fill('50');
  assert(await page.evaluate(()=>{
   const index=markers.down.find(n=>n.f==='1');
   return index&&markers.opacity[1]===.75&&index.mm>events[1].notes[0].mm&&index.mm<from.stops[0].mm;
  }),'the rocking index stays planted as a support while the middle finger lands');
  await button('Reset view').tap();
  await timeline.fill('45185');
  assert(await page.evaluate(()=>{
   const [x,y]=view.project(contact(events[33].notes[0]));
   return at===32&&goal===33&&x>0&&x<canvas.clientWidth&&y>0&&y<canvas.clientHeight;
  }),'seeking from high to low in the middle of a move frames the incoming finger');
  await timeline.fill('31870');
  assert(await page.evaluate(()=>at===23&&nodes[23][0].classList.contains('active')&&goal===24&&
   progress>0&&progress<1&&markers.down.length===2&&markers.opacity[4]===1&&markers.opacity[2]===.75&&!animation),
   'prepare E without taking emphasis from the sounding grace note');
  await timeline.fill('31910');
  assert(await page.evaluate(()=>at===24&&pose===plan[24]&&audio.paused));
  await timeline.fill('68560');
  assert(await page.evaluate(()=>at===47&&pose.rig===plan[46].rig&&markers.down.length===3),'bow only');
  await timeline.fill('88800');
  assert(await page.evaluate(()=>at===170&&pose===plan[170]),'slowing before rehearsal 11');
  await timeline.fill('118950');
  assert(await page.evaluate(()=>resting&&!paper.querySelector('.head.active')&&goal===380&&
   !Object.values(markers.opacity).includes(1)),'prepare the first double stop during the rest');

  await page.setViewportSize({width:1194,height:834});
  await timeline.fill('125285');
  assert(await page.evaluate(()=>markers.opacity.T===.75&&markers.opacity[1]===1&&markers.opacity[4]===1&&
   $('support').textContent.includes('T on D')&&$('support').getBoundingClientRect().bottom<=$('rigInfo').getBoundingClientRect().top),
   'keep the supporting thumb visible below both octave contacts');
  await button('Half speed').tap();
  await button('Animato').tap();
  await listen.tap();
  await page.waitForFunction(()=>!audio.paused&&at>=46);
  assert(await page.evaluate(()=>!animation&&audio.playbackRate===.5&&audio.currentTime>=68.37&&audio.currentTime<71));
  await note(1,'Bar 224 · A♭4 · Index');
  assert(await page.evaluate(()=>!audio.paused&&audio.currentTime>=2.515&&audio.currentTime<4));
  await button('Three-quarter speed').tap();
  await source.selectOption('synthesis');
  await button('Pause model cello').waitFor();
  assert(await page.evaluate(()=>audio.playbackRate===.75&&audio.currentTime>=2.515&&audio.currentTime<5&&!audio.paused));
  await source.selectOption('recording');
  await pause.tap();await listen.waitFor();
  assert(await page.evaluate(()=>audio.paused&&audio.playbackRate===.75&&!animation));
  const frozen=()=>page.evaluate(()=>[audio.currentTime,at,progress,pose.q]);
  const paused=await frozen();
  await button('Full speed').tap();
  assert.deepEqual(await frozen(),paused);
  await listen.tap();
  await page.waitForFunction(t=>audio.currentTime>t+.05,paused[0]);
  // Advance just the media clock, without asking the viewer to visit intervening notes.
  await page.evaluate(()=>{audio.currentTime=59});
  await page.waitForFunction(()=>at===41&&markers.opacity[1]===1);
  assert(await page.evaluate(()=>audio.playbackRate===1&&audio.currentTime<60&&!animation));
  await timeline.fill('132620');
  await page.waitForFunction(()=>audio.ended);await listen.waitFor();
  assert(await page.evaluate(()=>at===472&&resting&&pose===plan[472]&&timeline.value===timeline.max));
  await listen.tap();await pause.tap();await listen.waitFor();
  assert(await page.evaluate(()=>at===0&&leadIn&&markers.opacity[2]===.75&&!paper.querySelector('.head.active')));

  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>{
   const original=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(kind,...args){
    return kind==='webgl2'?null:original.call(this,kind,...args);
   };
  });
  await page.goto(url);assert.equal(page.url(),url);
  assert.match(await page.locator('#hint').textContent(),/Simplified view/);
  await note(45,'Bar 240 · D♯4 · Middle');
  await note(46,'Bar 240 · B4 · Ring');
  await slider.fill('50');
  assert(await page.evaluate(()=>!model&&markers.opacity[1]===.75&&markers.opacity[4]===.5));
  await shot('fallback');
  assert.deepEqual(errors,[]);
  console.log(`WebGL, ${halfAlpha} half-alpha pixels, 566 noteheads, player view, gestures, vibrato, glides, chords, both audio sources, sync, speeds, portrait and fallback passed`);
 }finally{await b.close()}
})()
