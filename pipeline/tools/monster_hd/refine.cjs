'use strict';
// Curved-edge sampling for legacy rigid and weighted character meshes.
const assert=require('assert/strict');
const {buildRestPoseLookup,evalRestVertices,quatRotInv,vNorm}=require('../pet_remesh');
const {splitEdges}=require('../master_mesh.cjs');
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const sum=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const mid=(a,b)=>mul(sum(a,b),.5);
const norm=a=>Math.sqrt(dot(a,a));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const edgeId=(a,b)=>Math.min(a,b)*65536+Math.max(a,b);
function adjacency(r){
 const edges=new Map();
 for(const mat of r.mats)for(let t=mat.start;t<mat.start+mat.count;t+=3){
  const v=r.idx.slice(t,t+3);
  for(let i=0;i<3;i++){
   const a=v[i],b=v[(i+1)%3],key=edgeId(a,b);
   if(!edges.has(key))edges.set(key,{key,a,b,mat,op:[]});
   const e=edges.get(key);
   if(e.mat!==mat)e.seam=true;
   e.op.push(v[(i+2)%3]);
  }
 }
 return [...edges.values()].filter(e=>!e.seam&&e.op.length===2&&e.op[0]!==e.op[1]&&(e.mat.blendMode!=='Add'||r.mats.every(m=>m.blendMode==='Add')));
}
function vertex(r,rest,a,b,pos,normal){
 const weights=new Map();
 for(const f of [...r.verts[a].inf,...r.verts[b].inf]){
  if(f.weight>0)weights.set(f.bone,(weights.get(f.bone)||0)+f.weight*.5);
 }
 if(!weights.size||weights.size>4)return;
 const total=[...weights.values()].reduce((a,b)=>a+b,0);
 if(Math.abs(1-total)>.005)return;
 // All influences must reconstruct the same rest point and normal. This is
 // the invariant checked by packVerifiedSkinVerts before enabling GPU skinning.
 const inf=Array.from(weights,([bone,w])=>{
  const i=rest.boneToSlot.get(bone),q=rest.rot0[i];
  return {bone,weight:w/total,pos:quatRotInv(q,sub(pos,rest.pos0[i])),normal:quatRotInv(q,normal)};
 });
 const u=r.verts[a].uv,v=r.verts[b].uv;
 return {inf,uv:[(u[0]+v[0])/2,(u[1]+v[1])/2]};
}
function refine(r,quality=1,id=''){
 const poses=Array.from({length:r.frameCount},(_,i)=>buildRestPoseLookup(r.usedBones,r.frames.subarray(i*7*r.usedBones.length)));
 const {P,origN:N}=evalRestVertices(r.verts,poses[0]);
 const span=Math.max(...[0,1,2].map(i=>Math.max(...P.map(p=>p[i]))-Math.min(...P.map(p=>p[i]))));
 const limit=Math.min(.65,span*.012);
 const options=[];
 for(const e of adjacency(r)){
  const {a,b,op}=e,d=sub(P[b],P[a]),len=norm(d);
  if(len<.25||dot(N[a],N[b])<.1)continue;
  const face=op.map(i=>cross(d,sub(P[i],P[a])));
  const minHeight=Math.min(...face.map(norm))/len;
  // Preserve creases and narrow decorative strips.
  if(minHeight<.1||dot(vNorm(face[0]),vNorm(face[1]))>-.32)continue;
  const bend=mul(sub(mul(N[b],dot(d,N[b])),mul(N[a],dot(d,N[a]))),.112);
  const mag=norm(bend),score=Math.min(mag,.095*len,.175*minHeight,limit);
  if(score<Math.min(.022,span*.00055))continue;
  const p=sum(mid(P[a],P[b]),mul(bend,score/mag));
  const v=vertex(r,poses[0],a,b,p,vNorm(sum(N[a],N[b])));
  if(v)options.push({...e,v,score,max:0});
 }
 const humanoid=/^(npc|pg|hundunt|mon(0[56]\d|070|01[156]|2\d\d|3\d\d|5[1-7]\d|03\d\d))/.test(id);
 // Reserve extra splits for the head, headdress and outstretched equipment.
 // Do not increase the allowed displacement or smooth across UV seams.
 if(humanoid){
  const z=P.map(p=>p[2]),top=Math.max(...z),height=top-Math.min(...z);
  const reach=Math.max(...P.map(p=>Math.hypot(p[0],p[1])));
  for(const e of options){
   const p=mid(P[e.a],P[e.b]);
   if(p[2]>top-height*.22)e.score*=1.85;
   else if(Math.hypot(p[0],p[1])>reach*.67)e.score*=1.5;
  }
 }
 const budget=Math.floor(r.idx.length*.06*quality);
 options.sort((a,b)=>b.score-a.score);
 let candidates=options.slice(0,budget*2+8);

 for(const pose of poses){
  const p=evalRestVertices(r.verts,pose).P;
  const q=evalRestVertices(candidates.map(e=>e.v),pose).P;
  candidates=candidates.filter((e,i)=>{
   const u=p[e.a],v=p[e.b],offset=sub(q[i],mid(u,v)),error=norm(offset),line=sub(v,u),length=norm(line);
   e.max=Math.max(error,e.max);
   if(!(error<=limit+.001&&error<=length*.145))return false;
   // Reject a split if any animated pose flattens its adjacent triangle.
   for(const k of e.op)if(error*length>.25*norm(cross(line,sub(p[k],u))))return false;
   return true;
  });
 }
 const accepted=candidates.slice(0,budget),verts=r.verts.slice(),map=new Map();
 for(const e of accepted){map.set(e.key,verts.length);verts.push(e.v)}
 const out=splitEdges(r,verts,map);
 assert.equal(out.idx.length,r.idx.length+accepted.length*6);
 assert(out.verts.length<65536&&out.idx.every(i=>i>=0&&i<verts.length));
 return {out,span,peak:Math.max(0,...accepted.map(e=>e.max)),candidates:options.length};
}
module.exports={refine};


