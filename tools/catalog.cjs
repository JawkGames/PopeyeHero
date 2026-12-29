const sharp=require('sharp'),fs=require('fs');
(async()=>{
  // Existing and new characters share five columns and two rows per atlas.
  const start=Number(process.argv[2]||0),end=Number(process.argv[3]||8);
  for(let i=start;i<end;i++){
    const count=Math.min(10,75-i*10);
    const layers=Array.from({length:count},(_,j)=>({input:'www/art/mob'+(i*10+j)+'.webp',left:(j%5)*384,top:j<5?0:384}));
    await sharp({create:{width:1920,height:768,channels:4,background:'#00000000'}}).composite(layers).webp({quality:91,alphaQuality:100}).toFile('www/art/page'+i+'.webp');
    layers.forEach(l=>fs.unlinkSync(l.input));
  }
})();
