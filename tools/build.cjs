const fs=require('fs');
const {readScore,planScore,encodePlan}=require('./phrasing.mjs');
const source=fs.readFileSync('prototype.html','utf8');
const plan=encodePlan(planScore(readScore(source)));
const result=require('esbuild').buildSync({entryPoints:['tools/model.js'],bundle:true,write:false,minify:true,legalComments:'inline'});
const bundle='/*\n'+fs.readFileSync('tools/node_modules/three/LICENSE','utf8')+'\n*/\n'+result.outputFiles[0].text;
fs.writeFileSync('preview.html',source.replace('/*PLAN*/',JSON.stringify(plan)).replace('/*RENDERER*/',()=>bundle));
