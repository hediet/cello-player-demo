import fs from 'node:fs';
import assert from 'node:assert/strict';

// Read the absolute pitches, fingers and strings in this solo part. The small
// violin cue has no fingering and must not become part of the cello timeline.
const lines=fs.readFileSync('dvorak.ly','utf8').split('\n');
const svg=[1,2].map(i=>fs.readFileSync(`fingerboard-${i}.svg`,'utf8').trim()).join('\n');
const events=[],heads=new Map(),digits=new Set();
const pitch={c:0,d:2,e:4,f:5,g:7,a:9,b:11};
const alteration={'':[0,''],s:[1,'♯'],ss:[2,'𝄪'],f:[-1,'♭']};
let bar,part=0;
for(const [row,line] of lines.entries()){
 const check=line.match(/\\barNumberCheck #(\d+)/),mark=line.match(/\\mark #(\d+)/);
 if(check)bar=+check[1];
 if(mark)part=+mark[1];
 let chordEnd=-1;
 for(const m of line.matchAll(/\b([a-g])(ss|s|f)?([,']*)!?(\d+)?\.?-(\d|\\thumb|\\edThumb|\\finger "(\d)")\\([1234])/g)){
  const [,letter,alt='',ticks,duration,sign,original,string]=m;
  const [delta,symbol]=alteration[alt],octave=3+(ticks.startsWith(',')?-ticks.length:ticks.length);
  const name=letter.toUpperCase()+symbol+octave,p=12*(octave+1)+pitch[letter]+delta;
  const f=original||(/thumb/i.test(sign)?'T':sign),s=4-Number(string);
  if(m.index>chordEnd){
   const before=line.slice(0,m.index);
   if(!duration){
    assert(before.endsWith('<'),`Missing duration in bar ${bar}`);
    chordEnd=line.indexOf('>',m.index);
    assert(chordEnd>m.index,`Unclosed double stop in bar ${bar}`);
   }
   const grace=before.includes('\\acciaccatura {')&&!before.includes('}');
   const rapid=duration?duration==='16':line.startsWith('16',chordEnd+1);
   const event={bar,part,rapid,grace,notes:[]};
   if(/\br8\s+<$/.test(before))event.rest=true;
   events.push(event);
  }
  const event=events.at(-1);
  heads.set(`${row+1}:${m.index}`,{i:events.length-1,j:event.notes.length});
  digits.add(`${row+1}:${m.index+m[0].indexOf('-')}`);
  event.notes.push({name,p,f,s,printed:!!original||sign==='\\thumb',cue:bar===247});
 }
}
assert.equal(events.length,473,'Expected every solo attack including the grace note');
assert.equal(heads.size,566,'Expected both noteheads of every double stop');
// SVG paint order is not musical order. Bind via LilyPond's source locations
// and discard all local edit links before embedding the vector artwork.
const artwork=svg.replace(/<style[^>]*>[\s\S]*?<\/style>/,'').replace(
 /<a [^>]*xlink:href="textedit:[^"\n]+:(\d+):(\d+):\d+">([\s\S]*?)<\/a>/g,
 (_,row,col,body)=>{
  const key=`${row}:${col}`;
  if(digits.delete(key))assert(body.includes('<path'),`Missing fingering at ${key}`);
  if(!heads.has(key))return body;
  const {i,j}=heads.get(key);
  heads.delete(key);
  assert(body.includes('<path'),`Missing notehead at ${key}`);
  return `<g data-i="${i}" data-j="${j}" class="head">${body}</g>`;
 });
assert.equal(heads.size,0,'Missing notehead links');
assert.equal(digits.size,0,'Missing fingerings');
assert(!artwork.includes('textedit:'));
const template=fs.readFileSync('prototype.html','utf8');
const updated=template.replace(/<svg\b[\s\S]*<\/svg>/,()=>artwork.trim())
 .replace(/^const events=.+;$/m,()=>`const events=${JSON.stringify(events)};`);
assert(updated.includes(artwork.trim())&&updated.includes(JSON.stringify(events)));
fs.writeFileSync('prototype.html',updated);
