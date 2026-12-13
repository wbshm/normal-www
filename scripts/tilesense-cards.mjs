// Rebuild self-hosted course previews from the same hand notation as the reader.
import { mkdir, readFile } from 'node:fs/promises';
import sharp from 'sharp';
const readJson = async file => JSON.parse(await readFile(file,'utf8'));
const {routes} = await readJson('src/data/tilesense-courses.json');
const out = 'public/images/tilesense/cards';
await mkdir(out,{recursive:true});
const colors = {riichi:'#174f40',mcr:'#244862',taiwan:'#75402f'};
for(const [game,ids] of Object.entries(routes)){
  const art = new Map();
  for(const id of [null,...ids]){
    const item=id?await readJson('src/content/tilesense/'+id+'.json'):null;
    const hand=(game==='taiwan'&&item?.taiwanDiagram)||item?.diagram||(game==='taiwan'?'123m 789m 777z 12p 67p 34s 55z':'123m 789m 12p 67p 34s 55z');
    const code=hand.split(' ').flatMap(g=>[...g.slice(0,-1)].map(n=>n+g.at(-1)));
    const width=Math.min(127,Math.floor(1060/code.length)-5),height=Math.ceil(width*4/3);
    const label={riichi:'RIICHI',mcr:'MCR',taiwan:'TAIWAN'}[game];
    const layers=[{input:Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <rect width="1200" height="630" fill="${colors[game]}"/>
      <rect x="24" y="24" width="1152" height="582" rx="22" fill="none" stroke="#f4d295"/>
      <g font-family="sans-serif" text-anchor="middle" fill="#fffaf0">
      <text x="600" y="170" font-size="64" font-weight="bold">TileSense</text>
      <text x="600" y="510" font-size="34" letter-spacing="5">${label}  /  ${item?String(ids.indexOf(id)+1).padStart(2,'0'):'LESSONS'}</text></g></svg>`)}];
    for(const [i,c] of code.entries()){
      if(!art.has(c)) art.set(c,await readFile('public/images/tilesense/tiles/'+game+'/'+c+'.svg'));
      const left=Math.round((1200-(width+5)*code.length)/2+i*(width+5)),top=322-Math.floor(height/2);
      layers.push({input:Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height+7}"><rect y="7" width="${width}" height="${height}" rx="8" fill="#d2a25d"/><rect width="${width}" height="${height}" rx="8" fill="#fffcf3"/></svg>`),left,top});
      layers.push({input:await sharp(art.get(c)).resize(width,height,{fit:'contain',background:'#0000'}).png().toBuffer(),left,top});
    }
    await sharp({create:{width:1200,height:630,channels:3,background:colors[game]}})
      .composite(layers).png({palette:true}).toFile(out+'/'+game+'-'+(item?.slug??'index')+'.png');
  }
}
