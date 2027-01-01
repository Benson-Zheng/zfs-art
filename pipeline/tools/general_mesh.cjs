'use strict';
// Coordinates in the idle pose, X horizontal and Z up. Ray-cast onto the
// original surface so each ornament follows its own armour plate or joint.
const {buildRestPoseLookup,evalRestVertices,quatRotInv,vNorm}=require('./pet_remesh');
const {refine}=require('./monster_hd/refine.cjs');
const assert=require('assert/strict');
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const points={
 mon303:[[-11,77],[7.7,77],[0,69.8]],
 mon302:[[0,62.8],[0,71],[0,54]],
 mon301:[[-12,49.6],[11.6,49.6],[-.2,35],[-1.3,58.1]],
 mon306:[[-13.2,55],[7.7,55],[-3.6,38],[7,38]],
 mon305:[[0,34.9],[-.75,54],[-12,58.7]],
 mon304:[[0,72.3],[-12.5,77.75],[12.5,77.75],[-18,53],[20,53]]
};
function ornaments(r,id){
 const rest=buildRestPoseLookup(r.usedBones,r.frames);
 const {P}=evalRestVertices(r.verts,rest);
 const start=r.idx.length;
 function mount([x,z]){
  let best=Infinity,group,face;
  for(let t=0;t<start;t+=3){
   const ids=r.idx.slice(t,t+3);
   const [a,b,c]=ids.map(j=>P[j]),u=sub(b,a),v=sub(c,a);
   const det=u[0]*v[2]-v[0]*u[2];if(Math.abs(det)<1e-6)continue;
   const w=((x-a[0])*v[2]-(z-a[2])*v[0])/det,k=((z-a[2])*u[0]-(x-a[0])*u[2])/det;
   if(w<0||k<0||w+k>1)continue;
   const y=a[1]+w*u[1]+k*v[1];
   if(y>=best)continue;
   best=y;group=new Map();
   face=ids.map((j,k2)=>({v:r.verts[j],w:[1-w-k,w,k][k2]}));
   for(const {v,w} of face)for(const f of v.inf){
    const weight=w*f.weight;
    if(weight<=0)continue;
    if(!group.has(f.bone))group.set(f.bone,{bone:f.bone,weight:0,pos:[0,0,0]});
    const acc=group.get(f.bone);
    acc.weight+=weight;
    for(let k=0;k<3;k++)acc.pos[k]+=f.pos[k]*weight;
   }
  }
  if(!group)return null;
  const bind=[...group.values()].map(({bone,pos,weight})=>({
   bone,weight,pos:pos.map(x=>x/weight),q:rest.rot0[rest.boneToSlot.get(bone)]
  }));
  // Preserve the original GPU bind-pose invariant for compatible meshes.
  if(['mon304','mon305','mon306'].includes(id))
   for(const f of bind)f.pos=quatRotInv(f.q,sub([x,best,z],rest.pos0[rest.boneToSlot.get(f.bone)]));
  assert(bind.length<=4);
  return {face,bind};
 }
 const anchors=points[id].map(mount);
 // Raised rims, recessed enamel and folded leaves. The base pierces
 // the garment slightly to avoid a floating badge at grazing angles.
 const gold=3,brass=4,ice=7,jade=11,amethyst=9,red=13,silver=15;
 const tri=(a,b,c)=>r.idx.push(a,b,c);
 function vertex(A,x,z,h,n,row,u){
  const inf=A.bind.map(({bone,weight,pos,q})=>({
   bone,weight,pos:quatRotInv(q,[x,-h,z]).map((x,i)=>x+pos[i]),normal:quatRotInv(q,vNorm(n))
  }));
  return r.verts.push({uv:[u,(row+.5)/16],inf})-1;
 }
 function jewel(A,w,h,stone,metal=gold,facets=12){
  const depth=Math.min(w,h);
  let last;
  for(const [rad,level,row,u,tilt] of [[.76,-.78,brass,.21,1],[1,.13,metal,.4,1],[.91,.37,metal,.96,.65],
    [.75,.42,metal,.64,0],[.68,.25,brass,.09,-.45],[.68,.25,stone,.18,.9],[.44,.57,stone,.71,.46],[.01,.67,stone,.94,0]]){
   const ring=[];
   for(let k=0;k<facets;k++){
    const t=k*2*Math.PI/facets,x=Math.sin(t),z=Math.cos(t);
    ring.push(vertex(A,w*rad*x,h*rad*z,level*depth,[x*tilt,-.74,z*tilt],row,Math.min(.97,u+.055*z)));
   }
   if(last && !(rad===.68 && row===stone))for(let k=0;k<facets;k++){
    const j=(k+1)%facets;
    tri(last[k],ring[k],last[j]);tri(last[j],ring[k],ring[j]);
   }
   last=ring;
  }
 }
 function blade(A,dx,dz,width,row,raise=.25,curve=.12){
  const len=Math.hypot(dx,dz),x=-dz/len,z=dx/len;
  let last;
  for(const [t,w] of [[0,.28],[.33,.92],[.62,1],[.84,.52],[1,.018]]){
   const strip=[];
   for(const side of [-1,0,1]){
    const b=width*w*side+curve*len*4*t*(1-t);
    strip.push(vertex(A,dx*t+x*b,dz*t+z*b,raise+t*.35+(side?0:width*w*.54),
     [x*side*.8,-1,z*side*.8],row,side===0?.92:side<0?.19:.52));
   }
   if(last)for(let j=0;j<2;j++){tri(last[j],strip[j],last[j+1]);tri(last[j+1],strip[j],strip[j+1]);}
   last=strip;
  }
 }
 const [L,R,C,H]=anchors;
 assert(anchors.every(Boolean),'missing ornament anchor '+id);
 // Check the skinning identity on every frame, including both skill clips.
 let maxError=0;
 for(let frame=0;frame<r.frameCount;frame++){
  const pose=buildRestPoseLookup(r.usedBones,r.frames.subarray(frame*r.usedBones.length*7));
  for(const a of anchors){
   const origin={inf:a.bind.map(f=>({...f,normal:[0,0,1]}))};
   const p=evalRestVertices([origin,...a.face.map(t=>t.v)],pose).P;
   const target=[0,1,2].map(i=>a.face.reduce((sum,t,j)=>sum+t.w*p[j+1][i],0));
   maxError=Math.max(maxError,Math.hypot(...sub(p[0],target)));
  }
 }
 assert(maxError<.05,id+' detached anchor '+maxError);
 r.anchorError=maxError;
 // Both weapons use the bone-local X axis. Turn a stepped gold rim around
 // the shaft, leaving the original grip and attack reach unchanged.
 function ferrule(bone,x,radius,stone){
  assert(rest.boneToSlot.has(bone));
  let prev;
  for(const [offset,scale,row,u] of [[-1.25,.68,brass,.25],[-.85,1,gold,.98],[-.51,1,gold,.45],[-.34,.94,stone,.55],[.34,.94,stone,.92],[.51,1,gold,.98],[.85,1,gold,.49],[1.25,.68,brass,.32]]){
   const ring=[];
   for(let j=0;j<12;j++){
    const a=Math.PI*j/6,y=Math.cos(a),z=Math.sin(a);
    const pos=[x+offset,radius*scale*y,radius*scale*z+(bone===38?-.15:.06)];
    ring.push(r.verts.push({uv:[u,(row+.5)/16],inf:[{bone,weight:1,pos,normal:[0,y,z]}]})-1);
   }
   if(prev)for(let j=0;j<12;j++){
    const k=(j+1)%12;
    tri(prev[j],prev[k],ring[j]);tri(ring[j],prev[k],ring[k]);
   }
   prev=ring;
  }
 }
 switch(id){
  case 'mon301':
   for(const [a,s] of [[L,-1],[R,1]]){
    for(let j=0;j<3;j++)blade(a,s*(3.5+j*.96),4.4-j*2.2,.63,gold,.21,-s*.07);
    jewel(a,1.25,1.58,ice,gold,8);
   }
   jewel(C,1.65,1.43,jade,gold,8);
   jewel(H,.48,.76,red,gold,8);break;
  case 'mon302':
   for(const s of [-1,1]){
    blade(C,s*3.9,.78,.71,gold,.29,s*.16);
    blade(C,s*2.8,-2.4,.86,red,.19,-s*.09);
    blade(R,s*1.74,1.21,.32,gold,.12,-s*.13);
   }
   jewel(C,.92,1.22,jade,gold,8);
   for(let i=-2;i<=2;i++) blade(L,Math.sin(i*.62)*2.25,Math.cos(i*.62)*1.95,.46,i%2?9:7,.15,0);
   jewel(L,.85,.92,red,gold);
   jewel(R,.55,.43,red,silver);break;
  case 'mon303':
   ferrule(15,5.1,2.96,ice);ferrule(15,19.9,2.96,ice);ferrule(15,51,1.66,jade);
   for(const [a,s] of [[L,-1],[R,1]]){
    blade(a,s*6.2,5.4,.78,ice,.36,-s*.13);
    blade(a,s*5.4,-1.25,.72,gold,.29,s*.09);
    blade(C,s*3.5,-1.8,.64,silver,.33,-s*.14);
    blade(a,s*4.1,3.55,1.05,gold,.12,-s*.08);
    blade(a,s*4.8,1.25,.83,brass,.14,-s*.1);
    jewel(a,1.52,1.45,jade);
   }
   jewel(C,1.62,1.18,ice);break;
  case 'mon306':
   for(const [a,s] of [[L,-1],[R,1]]){
    blade(a,s*4.75,6.7,1.05,jade,.19,-s*.11);
    blade(a,s*3.45,5.8,.47,gold,.56,-s*.06);
    for(let i=0;i<3;i++) blade(a,s*(2.4+i*1.36),-6+i*1.87,.62,i===1?jade:gold,.18,s*.09);
    jewel(a,1.53,2.05,jade);
   }
   jewel(H,1.46,1.5,jade,gold,8);
   jewel(C,1.66,2.3,red,gold,8);break;
  case 'mon305':
   ferrule(38,21.6,1.76,jade);
   for(const s of [-1,1]){
    blade(C,s*4.3,2.83,.92,gold,.31,-s*.12);
    blade(L,s*3.2,2.95,.62,brass,.19,s*.12);
    blade(R,s*4.45,-4.6,.88,silver,.29,s*.13);
    blade(R,s*3.2,-4.7,.64,amethyst,.58,s*.08);
    blade(L,s*5.1,-1.75,1,gold,.58,-s*.06);
    blade(L,s*3.9,.7,.64,brass,.43,s*.08);
   }
   jewel(L,1.43,2.04,ice,gold,8);
   jewel(R,1.6,1.7,jade);jewel(C,2.2,2.2,red);break;
  case 'mon304':
   for(const [a,s] of [[H,-1],[anchors[4],1]]){
    jewel(a,1.33,1.61,red,gold,8);
    for(let j=-1;j<=1;j++)blade(a,s*(1.4+j*.88),-4.6+Math.abs(j)*.95,.56,silver,.48,-s*.08);
   }
   jewel(L,2.13,4.32,amethyst,silver,6);
   for(const [a,s] of [[R,-1],[C,1]]){
    blade(a,s*5.6,5.7,1.22,brass,.22,-s*.1);
    blade(a,s*6.8,2.65,.94,13,.26,-s*.06);
    jewel(a,1.65,1.83,red,brass,8);
   }
   break;
 }
 r.mats.push({texName:'general_inlay',start,count:r.idx.length-start,alphaCutout:false});
}
module.exports=function(id,r){
 if(id==='mon305'){
  const rest=buildRestPoseLookup(r.usedBones,r.frames),{P}=evalRestVertices(r.verts,rest);
  for(const [i,v] of r.verts.entries()){
   if(v.inf.length!==1 || ![19,20].includes(v.inf[0].bone))continue;
   let [x,y,z]=P[i],a=Math.abs(x),side=Math.sign(x);
   // Fold ear and cheek UVs away from the neighboring sword island.
   if(v.inf[0].bone===19 && v.uv[0]>.29 && v.uv[0]<.40){
    v.uv[0]=.305+(v.uv[0]-.29)*.40;
    v.uv[1]=.228+(v.uv[1]-.22)*.58;
   }
   if(v.inf[0].bone===19 && v.uv[0]<.17 && v.uv[1]>.58)v.uv[1]=.566;
   // Recess the old cheek spikes and shorten the pointed chin.
   if(a>13 && y>-68){x=side*9.1;z-=1.6;}
   if(a>10 && z>38){x=side*10.1;z=39.6;y-=2.15;}
   if(a>11 && a<12.3 && z<26){x=side*9.54;z+=.82;}
   if(a>8 && a<8.5 && z<24){x*=.88;z+=.36;}
   if(z<16){z=16.95;y-=1.65;}
   if(y< -83){y+=.85;z+=.38;}
   if(y< -79.5 && z<20){y-=.43;z+=.68;}
   if(a>5 && a<7 && y< -78){x*=.86;z+=.4;}
   const f=v.inf[0],slot=rest.boneToSlot.get(f.bone);
   f.pos=quatRotInv(rest.rot0[slot],sub([x,y,z],rest.pos0[slot]));
  }
 }
 if(id==='mon301'){
  // Tilt the three-pointed spear out from the face around its grip in
  // the idle pose. Store the correction in weapon bone space for all clips.
  const rest=buildRestPoseLookup(r.usedBones,r.frames),slot=rest.boneToSlot.get(21);
  const q=rest.rot0[slot],{P,origN}=evalRestVertices(r.verts,rest);
  const c=Math.cos(.22),s=Math.sin(.22);
  for(const [i,v] of r.verts.entries()){
   if(v.inf.length!==1 || v.inf[0].bone!==21)continue;
   const [x,y,z]=P[i],dx=x+9,dz=z-46;
   const pos=[c*dx-s*dz-9,y,s*dx+c*dz+46];
   v.inf[0].pos=quatRotInv(q,sub(pos,rest.pos0[slot]));
   const [nx,ny,nz]=origN[i];
   v.inf[0].normal=quatRotInv(q,[c*nx-s*nz,ny,s*nx+c*nz]);
  }
 }
 const first=refine(r,4,id),second=refine(first.out,1.25,id);
 const out=second.out;
 ornaments(out,id);
 assert(out.verts.length<65536 && out.idx.every(i=>i<out.verts.length));
 return out;
};
