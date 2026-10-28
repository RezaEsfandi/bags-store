// Input: generated-source map on stdin. Never reads credentials or external URLs.
const fs=require('node:fs/promises'),path=require('node:path'),sharp=require('sharp')
async function main(){
 let input='';for await(const chunk of process.stdin)input+=chunk
 const files=JSON.parse(input),out=path.join(__dirname,'../public/images/lila')
 await fs.mkdir(out,{recursive:true})
 for(const [key,source] of Object.entries(files)){
  const photo=sharp(source),meta=await photo.metadata()
  await photo.resize({width:key==='hero'?1536:900,withoutEnlargement:true}).webp({quality:85}).toFile(path.join(out,key+'.webp'))
  if(!key.startsWith('look-')&&key!=='hero'){
   const width=Math.round(meta.width*.68),height=Math.round(meta.height*.68)
   await sharp(source).extract({left:Math.round((meta.width-width)/2),top:Math.round(meta.height*.26),width,height}).resize({width:850,withoutEnlargement:true}).webp({quality:87}).toFile(path.join(out,key+'-detail.webp'))
  }
 }
 console.log(`Prepared ${Object.keys(files).length} original images and product detail crops.`)
}
main().catch(error=>{console.error(error);process.exitCode=1})
