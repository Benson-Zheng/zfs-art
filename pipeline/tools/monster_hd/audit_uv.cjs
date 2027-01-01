'use strict';
// Check the shared near/far vertex prefix after serialization, in every map.
const fs=require('fs'),assert=require('assert/strict');
const {scan,folder}=require('./scene.cjs');
const {parseCreatureAct}=require('../creature_parse');
const {recipes}=require('./parts.cjs');
const root='scratch/monster_hd/',models=new Map(),rows=[];
for(const file of require('../../scratch/monster_hd/updates.json')){
 const src=fs.readFileSync(folder+file),dst=fs.readFileSync(root+folder+file);
 const original=scan(src),staged=scan(dst);
 for(const t of staged.templates){
  const old=original.templates[t.i];
  if(old.v===t.v||recipes[t.name])continue;
  if(!models.has(t.name))models.set(t.name,parseCreatureAct(fs.readFileSync('assets_creatures/creature/actor/'+t.name+'.act')));
  const r=models.get(t.name);
  if(r.sVer!==1)continue;
  let p=t.vp;
  for(const v of r.verts){
   p+=9+29*dst[p];
   assert.equal(dst.readFloatLE(p-8),Math.fround(v.uv[0]),t.name);
   assert.equal(dst.readFloatLE(p-4),Math.fround(1-v.uv[1]),t.name);
  }
  const count=staged.spawns.filter(s=>s.kind===1&&s.t===t.i).length;
  rows.push([file,t.name,r.verts.length,count]);
 }
}
assert(rows.length);
fs.writeFileSync('shots/monster_hd/uv_audit.csv',['scene,model,vertices,spawns',...rows.map(x=>x.join(','))].join('\n'));
console.log(new Set(rows.map(x=>x[1])).size,'models',new Set(rows.map(x=>x[0])).size,'maps',rows.reduce((s,x)=>s+x[3],0),'spawns');
