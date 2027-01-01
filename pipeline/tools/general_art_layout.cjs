const sharp=require('./env_hd/node_modules/sharp');
const maps={lei:['npc023_a','npc023_b'],nezha:['npc020_a','npc020_b'],kong:['mon306_b','mon306_a'],shen:['npc024_a','npc024_b'],yuan:['mon304_a','mon304_b']};
(async()=>{for(const [id,names] of Object.entries(maps)){
 const parts=[];for(const n of names){const {data,info}=await sharp('android/assets/tex/cel_'+n+'.png').removeAlpha().raw().toBuffer({resolveWithObject:true});
 parts.push({input:await sharp(data,{raw:info}).resize(512).png().toBuffer(),left:512*parts.length,top:0})}
 await sharp({create:{width:1024,height:512,channels:3,background:'#000'}}).composite(parts).png().toFile('scratch/'+id+'_uv.png');
}})();
