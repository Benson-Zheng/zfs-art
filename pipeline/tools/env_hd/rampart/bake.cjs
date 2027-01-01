const fs=require('fs'),sharp=require('sharp'),dir='android/assets/tex/',q=__dirname+'/';
const jobs={};
for(let n of ['default','hot','road','wet'])jobs['desert_'+n]='desert_x'+n.slice(1);
for(let n of 'abcde')jobs['sn002_006_001'+n]='xqwall006_001'+n;
for(let n of ['001a','002b','003_01','003_02','003_03','003_04','004','004b','004c','004d',...Array.from({length:8},(_,i)=>'002_0'+(i+1))])jobs['sn002_add_house'+n]='xq002_add_house'+n;
const clip=x=>Math.max(0,Math.min(1,x)),smooth=x=>clip(x)**2*(3-2*clip(x));
async function periodic(name,N){
 const img=sharp(q+name+'.png');
 if(name==='brick')img.extract({left:0,top:0,width:1254,height:1049});
 const pad=name==='brick'?0:N/8,W=N+pad;
 const a=await img.resize(W,W,{fit:'fill'}).removeAlpha().raw().toBuffer(),b=Buffer.alloc(N*N*3);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++)for(let c=0;c<3;c++){
 let u=pad?smooth(x/pad):1,v=pad?smooth(y/pad):1;
 let row=j=>a[3*(W*j+x)+c]*u+(1-u)*a[3*(W*j+x+(x<pad?N:0))+c];
 b[3*(N*y+x)+c]=Math.round(row(y)*v+row(y+(y<pad?N:0))*(1-v));
 }
 return b
}
(async()=>{
const B=await periodic('brick',512),T=await periodic('timber',512),D=await periodic('loess',512),L=await periodic('loess',256);
const luma=(a,p)=>(a[p]+2*a[p+1]+a[p+2])/4;
for(const [name,dest] of Object.entries(jobs)){
 if(name.length!==dest.length)throw Error(name);
 const im=sharp(dir+name+'.png');
 const {data,info:{width:w,height:h}}=await im.clone().ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const soft=await im.clone().removeAlpha().blur(1.25).raw().toBuffer();
 const earth=name.startsWith('desert'),wall=name.startsWith('sn002_006'),k=name.slice(-1);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,p=4*i,u=x/w,v=y/h,m=(data[p]+2*data[p+1]+data[p+2])/4;
  const t=3*(Math.floor(v*512)*512+Math.floor(u*512)),grain=luma(T,t)-61,dust=luma(D,t)-168;
  let wood=wall?k==='e':/002_08|004d/.test(name)||(/001a/.test(name)&&u>.53&&u<.65)||(/003_0[34]|004c/.test(name)&&m<112);
  for(let c=0;c<3;c++){
   let a=data[p+c],fine=a-soft[3*i+c],z=a;
   if(earth){
    let X=x%h,Y=y;
    if(k==='t'&&name.endsWith('hot')){X=(y+70)%h;Y=(h-1-x%h+36)%h}
    const l=luma(h===256?L:D,3*(Y*h+X));
    const step=h/4,e=Math.min(x%step,y%step,step-1-x%step,step-1-y%step);
    const str=(name.endsWith('road')?.52:name.endsWith('wet')?.75:1.15)*(x<h?.7:1)*smooth(e/4);
    z+=str*((l-171)*1.38+fine*.14-(m-174)*.17+[0,-2,-3][c]);
   }else if(wall&&k==='a'){
    const lum=luma(B,t);z=lum*.64+B[t+c]*.36+[23,10,3][c];
        // On alternate courses one stone straddles the repeat boundary.
    const row=[68,134,202,268,332,394,455,512].findIndex(end=>y<end);
    const endDist=Math.min(x,511-x);
    if(row%2===1&&endDist<31){
      const f=Math.round((x<256?31+x:x-481)*30/61);
      const left=3*(512*y+481+f),right=3*(512*y+f);
      const mix=smooth((x<256?31+x:x-481)/61);
      const sample=j=>luma(B,j)*.64+B[j+c]*.36+[23,10,3][c];
      z=sample(left)*(1-mix)+sample(right)*mix;
    }
    const edge=Math.min(row%2===1?512:endDist,y,h-1-y);
    z=z*smooth(edge/1.45)+[115,92,68][c]*(1-smooth(edge/1.45));
   }else{
    const strength=clip(m/75)*clip((255-m)/45);
    const roof=/003_02|002_04|002_07|004b/.test(name);
    if(wood)z+=strength*(grain*.76+fine*.36+[9,-4,-7][c]-.09*m);
    else if(roof)z+=strength*(fine*.61+(m-112)*.16+[-12,0,9][c]+dust*.13);
    else{
     let panel=wall&&k==='b'&&v>.57&&v<.87;
     z+=strength*(fine*.52+(m-142)*.15+dust*(panel?.66:wall?.22:.33)+(wall?[3,-2,-6]:[-3,-3,0])[c]);
    }
   }
   data[p+c]=Math.round(255*clip(z/255));
  }
 }
 await sharp(data,{raw:{width:w,height:h,channels:4}}).png({compressionLevel:8}).toFile(dir+dest+'.png');
}
fs.writeFileSync(q+'jobs.json',JSON.stringify(jobs,null,2));console.log(Object.keys(jobs).length)
})().catch(e=>{console.error(e);process.exitCode=1})


