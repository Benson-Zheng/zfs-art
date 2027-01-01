const fs=require('fs'),sharp=require('sharp'),path=require('path');
const a=require('../env_manifest.json'),dir='android/assets/tex/',base=__dirname+'/original/';
const jobs={};
function add(kind,ids){for(let id of ids)jobs[typeof id=='number'?a[id].name:id]=kind}
add('rock',[22,23,26,278,322,556,592,794,886,'sn000_hill01','sn000_hill03']);
add('tile',[2,27,'st_block','xd_block','bd_block','hs_block','rd_block','desert_block','yd_block','sd_block']);
add('bark',[12]);add('leaf',[9,10,11,13,14,17,18,20,21,24,28,121,123,148,161,292,323,324,329,354,362,363,393]);
const trunk={cd001_012:[.74,1],cd001_007:[0,.22],cd001_008:[0,.22],sn131_005a:[0,.47],sn154_001a:[0,.45]};
const dense=new Set([9,11,13,21,123,161,323,329,393].map(i=>a[i].name));
const sat=x=>Math.max(0,Math.min(1,x)),smooth=x=>sat(x)**2*(3-2*sat(x));
async function field(k,n){
 const margin=n>>3,N=n+margin;
 const raw=await sharp(__dirname+'/'+k+'.png').resize(N,N).removeAlpha().greyscale().raw().toBuffer();
 const f=new Float32Array(n*n);let total=0,sq=0;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let u=smooth(x/margin),v=smooth(y/margin),p=y*N+x;
  const row=i=>raw[i]*u+(1-u)*raw[i+(x<margin?n:0)];
  let z=row(p)*v+(1-v)*row(p+(y<margin?n*N:0)); f[y*n+x]=z;total+=z;sq+=z*z;
 }
 let avg=total/f.length,dev=Math.sqrt(sq/f.length-avg*avg);
 return f.map(z=>Math.tanh((z-avg)/dev*.75));
}
(async()=>{fs.mkdirSync(base,{recursive:true});const list=[];
for(const [name,kind] of Object.entries(jobs)){
 const file=name+'.png';if(!fs.existsSync(dir+file))continue;
 if(!fs.existsSync(base+file))fs.copyFileSync(dir+file,base+file);
 const {data,info:{width:w,height:h}}=await sharp(base+file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const blur=await sharp(base+file).removeAlpha().blur(1.4).raw().toBuffer();
 const n=kind=='tile'?w/2:w,[stone,wood,leaf]=await Promise.all(['rock','bark','leaf'].map(k=>field(k,n)));
 const seed=list.length;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,p=4*i,u=x/w,v=y/h,[lo,hi]=trunk[name]||[0,0];
  let X=(x+37*seed)%n,Y=(y+71*seed)%n;
  if(seed%2)X=n-1-X;
  const j=Y*n+X;
  const isBark=kind=='bark'||(u>=lo&&u<hi);
  const l=.27*data[p]+.62*data[p+1]+.11*data[p+2];
  let detail,contrast=0,gain=1,sharpness=.18;
  if(isBark){
    detail=wood[j]*43;contrast=.07;gain=1.06;
  }else if(kind=='leaf'){
    const thick=dense.has(name);
    detail=leaf[j]*(thick?30:9);contrast=.18;gain=1.07;
    sharpness=thick?.23:.36;
  }else{
    let weight=1;
    if(kind=='tile'){
      // Atlas transition tiles and borders must agree with neighbouring tiles.
      const q=w/8,edge=Math.min(x%q,y%q,q-1-x%q,q-1-y%q);
      weight=smooth(edge/5); if(x<w/2)weight*=.42;
    }else if(name.startsWith('sn000'))weight=.7*smooth((data[p]-data[p+1]+30)/30);
    detail=stone[j]*(kind=='tile'?42:52)*weight;
    contrast=.035*weight;sharpness=.12*weight;
  }
  for(let c=0;c<3;c++){
   const b=data[p+c];
   let value=b*gain+(l-(kind=='leaf'?82:120))*contrast+detail*(.4+.6*sat(l/105))+sharpness*(b-blur[3*i+c]);
   if(kind=='leaf'&&!isBark)value+=(b-l)*.09+(c===0?4:c===2?2:0);
   data[p+c]=Math.round(255*sat(value/255));
  }
 }
 await sharp(data,{raw:{width:w,height:h,channels:4}}).png().toFile(dir+file);
 list.push(file);
}
fs.writeFileSync(__dirname+'/files.json',JSON.stringify(list,null,2));console.log(list.length)
})().catch(e=>{console.error(e);process.exitCode=1})
