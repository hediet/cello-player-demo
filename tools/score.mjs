import fs from 'node:fs';
import assert from 'node:assert/strict';

// Read the absolute pitches, fingers and strings on this solo page. The small
// violin cue has no fingering and must not become part of the cello timeline.
const lines=fs.readFileSync('dvorak.ly','utf8').split('\n');
const svg=fs.readFileSync('fingerboard.svg','utf8');
const events=[],heads=new Map(),digits=new Set();
const pitch={c:0,d:2,e:4,f:5,g:7,a:9,b:11};
const alteration={'':[0,''],s:[1,'♯'],ss:[2,'𝄪'],f:[-1,'♭']};
let bar,part=0;
for(const [row,line] of lines.entries()){
 const check=line.match(/\\barNumberCheck #(\d+)/),mark=line.match(/\\mark #(\d+)/);
 if(check)bar=+check[1];
 if(mark)part=+mark[1];
 for(const m of line.matchAll(/\b([a-g])(ss|s|f)?('*)!?(1|2|4|8|16)\.?-(\d|\\thumb|\\finger "(\d)")\\([12])/g)){
  const [,letter,alt='',ticks,duration,sign,original,string]=m;
  const [delta,symbol]=alteration[alt],octave=3+ticks.length;
  const name=letter.toUpperCase()+symbol+octave,p=12*(octave+1)+pitch[letter]+delta;
  const f=original||(sign==='\\thumb'?'T':sign),s=4-Number(string);
  const grace=line.slice(0,m.index).includes('\\acciaccatura {')&&!line.slice(0,m.index).includes('}');
  heads.set(`${row+1}:${m.index}`,events.length);
  digits.add(`${row+1}:${m.index+m[0].indexOf('-')}`);
  events.push({bar,part,rapid:duration==='16',grace,notes:[{name,p,f,s,printed:!!original,cue:bar===247}]});
 }
}
assert.equal(events.length,300,'Expected every solo note including the grace note');
// SVG paint order is not musical order. Bind via LilyPond's source locations
// and discard all local edit links before embedding the vector artwork.
const artwork=svg.replace(/<style[^>]*>[\s\S]*?<\/style>/,'').replace(
 /<a [^>]*xlink:href="textedit:[^"\n]+:(\d+):(\d+):\d+">([\s\S]*?)<\/a>/g,
 (_,row,col,body)=>{
  const key=`${row}:${col}`;
  if(digits.delete(key))assert(body.includes('<path'),`Missing fingering at ${key}`);
  if(!heads.has(key))return body;
  const i=heads.get(key);
  heads.delete(key);
  assert(body.includes('<path'),`Missing notehead at ${key}`);
  return `<g data-i="${i}" data-j="0" class="head">${body}</g>`;
 });
assert.equal(heads.size,0,'Missing notehead links');
assert.equal(digits.size,0,'Missing fingerings');
assert(!artwork.includes('textedit:'));
const template=fs.readFileSync('prototype.html','utf8');
const updated=template.replace(/<svg\b[\s\S]*?<\/svg>/,()=>artwork.trim())
 .replace(/^const events=.+;$/m,()=>`const events=${JSON.stringify(events)};`);
assert(updated.includes(artwork.trim())&&updated.includes(JSON.stringify(events)));
fs.writeFileSync('prototype.html',updated);
