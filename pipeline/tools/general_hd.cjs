'use strict';
// Bake separate material atlases for summons. Preserve UVs and original cutout
// coverage, and never replace the textures shared with quest NPCs.
const sharp=require('./env_hd/node_modules/sharp');
const clamp=x=>Math.min(255,Math.max(0,Math.round(x)));
// Mineral pigment ramps, sampled by source value so painted relief survives.
const ink=[12,21,44,38,65,89,165,207,220],gold=[48,21,33,189,109,39,255,245,191],
 jade=[8,24,45,10,126,128,179,255,211],rouge=[51,9,38,203,36,69,255,213,186],
 iris=[24,15,52,88,54,150,217,198,253],azure=[10,22,60,27,92,164,197,244,255],
 pearl=[26,32,58,137,157,175,255,249,224];
// Skin and weapon islands in the original UV layouts, in normalized coordinates.
const skin=[49,24,30,245,186,150,255,246,223],ivory=[35,24,35,213,177,154,255,248,229],
 furWhite=[25,29,48,198,201,209,255,254,238],steel=[9,32,66,102,178,215,249,255,253],
 gilt=[51,23,15,217,152,52,255,255,211];
function material(n,u,v,r,g,b){
 switch(n){
 case 'npc018_e':if(u>.746 && v>.208 && v<.709)return gilt;break;
 case 'npc018_f':
  if(u<.49 && v<.3 && (v<.192 || r-g<83) || u<.45 && v>.868 ||
    u>.49 && u<.66 && v<.388)return skin;
  break;
 case 'npc020_a':
  if((u>.84 && v<.2 || u>.32 && u<.71 && v<.36 ||
     u>.83 && v>.41 && v<.51 || u>.31 && u<.53 && v>.66 && v<.8) && r>g && g>b)return skin;
  break;
 case 'npc023_a':
  if(u<.39 && v>.373 && (v>.56 || u<.23))return skin;
  if(u>.68 && v<.6 && r>b+25)return gilt;
  break;
 case 'npc023_b':if(u>.757 && v>.61)return skin;break;
 case 'npc023_c':
  if(u<.28 && v<.47 || u>.27 && v<.275)return gilt;
  if(u<.29 && v>.84 || u>.34 && u<.71 && v>.429 && v<.596)return skin;
  break;
 case 'npc023_d':
  if(u<.325 && v<.49 || u>.32 && u<.56 && v<.25)return gilt;
  if(u>.326 && u<.56 && v>.68)return skin;
  if(u>.33 && u<.555 && v<.55)return steel;
  break;
 case 'mon306_a':
  if(u>.56 && v>.75 || u>.19 && u<.55 && v>.377 && v<.47)return jade;
  break;
 case 'npc024_a':if((u<.27 && v>.63 || u>.862 && v>.26 && v<.59 || u>.34 && u<.57 && v>.87) && r>g+8)return skin;break;
 case 'npc024_b':
  if(u>.36 && u<.512 && v<.64)return g>r+35?jade:steel;
  if(u>.5 && u<.75 && v<.32)return gilt;
  break;
 case 'mon306_b':if(u<.412 && v>.59 && r>g-25)return ivory;break;
 case 'mon304_a':
  if(u<.45 && v>.39 && (v>.58 || u>.25))return ivory;
  if(u<.35 && v<.49)return furWhite;
  if(u>.48 && u<.84 && v<.55 && r>b+19)return gilt;
  break;
 case 'mon304_b':if(u<.47 || v<.17 || r>g+11)return furWhite;break;
 case 'npc018_d':return b>r+12?jade:steel;
 case 'npc018_c':if(v<.13 && u<.424)return steel;break;
 case 'npc020_b':if(v>.344 && u<.666 && r>g+10 && g>b)return gilt;break;
 }
}
function paint(n,x,y,r,g,b,v){
 const u=x/1024,t=y/1024;
 if(n==='npc018_f' && u<.54 && t>.21 && t<.85 && (t<.72 || u<.37) && r-g>84 && g<133)return ink;
 if(n==='npc018_e' && r-g>73 && g<105)return ink;
 if(n==='npc018_c' && b>r+28)return azure;
 if(n==='npc020_a' && b>g+12)return r>g+40?rouge:pearl;
 if(n==='npc020_b' && r>g+25 && b>g)return rouge;
 if(n==='mon306_a' && (b>r || (b>g && r-g<24)))return jade;
 if(n==='mon306_b' && x<295 && y<300 && b>r)return jade;
 if(n==='npc024_a' && b>g+16)return iris;
 if(n==='mon304_b' && r>g+15)return [27,16,32,132,72,54,252,199,151];
 if(n==='mon304_a' && b>r+18)return rouge;
 if(n==='npc023_d' || (n==='npc023_a' && t<.42 && u<.73))return azure;
 if(n==='npc023_c' && y>241 && x<340 && b>g+14)return azure;
 if(n==='npc018_f' || n==='npc018_d' || n==='npc023_b' || n==='mon306_a' || n==='mon304_a' || n==='npc018_e'){
  if(r>b+34 && g>b+15)return gold;
 }
 if(Math.max(r,g,b)-Math.min(r,g,b)<16 && v>78)return pearl;
}
const panels={npc023_a:['lei',0],npc023_b:['lei',1],npc020_a:['nezha',0],npc020_b:['nezha',1],
 mon306_b:['kong',0],mon306_a:['kong',1],npc024_a:['shen',0],npc024_b:['shen',1],
 mon304_a:['yuan',0],mon304_b:['yuan',1]};
async function applyPanel(name,dst,size){
 const [id,col]=panels[name];
 const img=sharp(__dirname+'/general_art/'+id+'.png');
 const {width,height}=await img.metadata(),w=Math.floor(width/2);
 const art=await img.extract({left:w*col,top:0,width:w,height}).resize(size,size,{fit:'fill'}).removeAlpha().raw().toBuffer();
 // The rider shares this sheet. Keep his blade, seal and armor intact.
 const snow=name==='npc024_b'?await sharp(__dirname+'/general_art/snow_leopard.png').resize(size,size).removeAlpha().raw().toBuffer():null;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,t=y/size,p=4*(y*size+x);
  let a=u,b=t,blend=.92;
  // Mirror seams and eyes are pinned to their original UVs. Leave alpha
  // untouched so lashes, wheel spokes and feather cutouts stay registered.
  if(name==='npc020_a' && u>.84 && t<.2){
   const lip=Math.max(0,1-Math.abs(t-.066)/.033);
   a=1-(1-u)*1.07-lip*(.002+Math.max(0,.976-u)*.33);
   b=t<.066?.047+(t-.066)*.60:t<.115?.047+(t-.066)*1.57:.124+(t-.115)*.84;
   blend=1;
  }
  if(name==='npc020_b' && u<.71 && t>.30){
   a=.34+(u-.34)*1.022;b=.65+(t-.664)*1.018;
  }
  if(name==='npc024_a' && u<.29 && t>.64){a=.19+(u-.19)*.96;b=t+.012;}
  if(name==='npc023_a' && u<.39 && t>.37){a=u*1.04;b=t+.007;}
  if(name==='mon306_b' && u<.41 && t>.59){a=u*1.07;b=t+.003;}
  if(name==='mon304_a' && u<.36 && t>.58){a=u*1.1;b=t+.008;}
  const pin=q=>Math.min(size-1,Math.max(0,Math.round(q*size)));
  const j=3*(pin(b)*size+pin(a)),r=art[j],g=art[j+1],blue=art[j+2];
  if(Math.max(r,g,blue)<10 || (Math.max(r,g,blue)-Math.min(r,g,blue)<24 && g<178 && g>53 && name!=='mon304_b'))blend*=.32;
  for(let k=0;k<3;k++)dst[p+k]=clamp(dst[p+k]+(art[j+k]-dst[p+k])*blend);
  if(snow && !(u>.355&&u<.518&&t<.65 || u>=.51&&t<.33 || u>.52&&u<.63&&t<.57)){
   let sx=u,sy=t;
   // The head UV is upside down. Pivot at the iris, compress the muzzle
   // below the nose, and sample cheek fur for the separate jaw island.
   if(u<.297 && t<.591){
    sx=u*1.078+.002;
    sy=t>.402?.398-(t-.402)*1.28:t>.326?.398+(.402-t)*1.45:.508+(.326-t)*.70;
    if(u>.19 && t>.44){sx=.16+(u-.19)*.36;sy=.105+(t-.44)*.72;}
    if(sy>.586 || u>.18&&t<.29){sx=.114+u*.46;sy=.48+t*.26;}
   }
   if(u>.30 && u<.36 && t>.185 && t<.43){sx=.22+(u-.30)*1.3;sy=.12+(t-.185)*.55;}
   const q=3*(pin(sy)*size+pin(sx));
   for(let k=0;k<3;k++)dst[p+k]=snow[q+k];
  }
 }
}
module.exports=async function bake(name,dir,meta){
 const key='cel_'+name;
 if(meta.has(key))return key;
 const src=dir+'/tex/'+name+'.png';
 const size=panels[name]||/npc018_[cef]/.test(name)?1024:512;
 const {data,info}=await sharp(src).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const S=info.width;
 if(S!==info.height)throw Error(name);
 // Use independent colour and coverage sampling: the colour in alpha-zero
 // regions is critical to Yang Jian's weapon and Lei Zhenzi's body.
 const dst=Buffer.alloc(size*size*4);
 const scale=size/S;
 const cubic=t=>[-.5*t*(1-t)*(1-t),1-2.5*t*t+1.5*t*t*t,.5*t+2*t*t-1.5*t*t*t,-.5*t*t*(1-t)];
 const lut=Array.from({length:size},(_,x)=>{
  const p=(x+.5)/scale-.5,b=Math.floor(p);
  return {w:cubic(p-b),i:[-1,0,1,2].map(k=>Math.min(S-1,Math.max(0,b+k)))};
 });
 const temp=new Float32Array(size*S*4);
 for(let y=0;y<S;y++)for(let x=0;x<size;x++){
  const {w,i}=lut[x];
  for(let c=0;c<4;c++)for(let j=0;j<4;j++)temp[4*(y*size+x)+c]+=w[j]*data[4*(y*S+i[j])+c];
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const {w,i}=lut[y],off=4*(y*size+x);
  for(let c=0;c<4;c++){
   let v=0;
   for(let j=0;j<4;j++)v+=w[j]*temp[4*(i[j]*size+x)+c];
   dst[off+c]=clamp(v);
  }
 }
 const raw={width:size,height:size,channels:4};
 const soft=await sharp(dst,{raw}).removeAlpha().blur(scale*.68).raw().toBuffer();
 const metallic=/npc018|npc023_b|mon306_a/.test(name);
 for(let p=0;p<size*size;p++){
  let o=4*p,x=p%size,y=p/size|0;
  const R=dst[o],G=dst[o+1],B=dst[o+2],Y=.24*R+.64*G+.12*B;
  const bright=Math.min(1,Y/72,(255-Y)/60);
  const edge=Y-(.24*soft[3*p]+.64*soft[3*p+1]+.12*soft[3*p+2]);
  const metal=metallic?Math.min(1,Math.max(0,(R-B)/86)):0;
  const weave=Math.cos((x+y)*1.57)*Math.sin((x-y)*1.57);
  const detail=Math.min(14,Math.max(-12,edge*.52))+bright*(weave*1.8+metal*2.5*Math.sin(.4*x+.93*y));
  const part=material(name,x/size,y/size,R,G,B);
  const ramp=part||paint(name,x,y,R,G,B,Y);
  const face=part===skin||part===ivory, white=part===furWhite;
  const armor=ramp===gold||ramp===gilt||ramp===steel;
  const value=Y/255;
  const tone=face||white?Math.pow(value,white?.66:.77):value;
  const lo=tone<.5?0:3,f=2*tone-lo/3;
  const blend=white?.95:face?.86:part?.82:ramp===ink?.96:ramp===gold?.61:ramp===pearl?.48:.78;
  const bevel=armor?bright*(Math.min(20,Math.max(-13,edge*.95))+13*Math.pow(Math.sin(7*value),8)):0;
  for(let k=0;k<3;k++){
   const pigment=ramp?ramp[lo+k]*(1-f)+ramp[lo+k+3]*f:dst[o+k];
   const base=dst[o+k]+(pigment-dst[o+k])*blend;
   const wash=bright*((1-tone)*[-7,0,12][k]+tone*[12,7,-3][k]);
   dst[o+k]=clamp(base+detail*(face?.53:.84)+wash*(face?.18:1)+bevel);
  }
 }
 if(panels[name])await applyPanel(name,dst,size);
 if(name==='npc018_f'){
  // Align the portrait and scales independently. Retain the mesh's coverage
  // and fall back to the original paint outside the generated islands.
  const art=await sharp(__dirname+'/general_art/yang_f.png').resize(size,size).ensureAlpha().raw().toBuffer();
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   let sx=x,sy=y;
   if(x<475 && y<295){sx=260+(x-262)*.91;sy=y*.975;}
   else if(y>750 && x>388 && x<770){sx=565+(x-571)*1.01;sy=752+(y-752)*.95;}
   const p=4*(y*size+x),j=4*(Math.round(sy)*size+Math.round(sx));
   for(let k=0;k<3;k++)dst[p+k]=clamp(dst[p+k]+(art[j+k]-dst[p+k])*art[j+3]/255);
  }
 }
 await sharp(dst,{raw}).png({compressionLevel:6}).toFile(dir+'/tex/'+key+'.png');
 meta.set(key,{w:size,h:size});
 return key;
};
