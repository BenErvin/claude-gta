import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {DISTRICTS,packMetro,verifyMetro} from './metro-pack.js';
const root='metro-preview/data';await mkdir(root+'/tiles',{recursive:true});await mkdir(root+'/raw',{recursive:true});
const snapshots={southBeach:JSON.parse(await readFile('snapshot/data/osm-raw.json','utf8'))};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
for(const [name,b] of Object.entries(DISTRICTS)){
 if(name==='southBeach')continue;
 const bbox=[b.south,b.west,b.north,b.east].join(',');
 const query='[out:json][timeout:120];(way["highway"]('+bbox+');way["building"]('+bbox+');way["natural"~"^(coastline|water|beach)$"]('+bbox+');way["waterway"="riverbank"]('+bbox+');way["leisure"="park"]('+bbox+'););out body geom;';
 let raw;
 for(let attempt=0;attempt<3;attempt++){
  let res;
  try{
   res=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','User-Agent':'BiscayneDrift-map-import/0.3e (https://github.com/BenErvin/claude-gta)'},body:new URLSearchParams({data:query}),signal:AbortSignal.timeout(150000)});
  }catch(e){
   if(attempt===2)throw new Error(name+' Overpass connection failed after three attempts',{cause:e});
   const delay=30000*(attempt+1);
   console.log(name+' connection failure; retry in '+delay/1000+' seconds');
   await wait(delay);continue;
  }
  if(res.ok){raw=await res.json();break;}
  if(attempt<2&&[502,503,504].includes(res.status)){
   console.log(name+' transient HTTP '+res.status);
   await wait(30000*(attempt+1));continue;
  }
  throw Error(name+' Overpass HTTP '+res.status);
 }
 if(!raw||raw.remark||!Array.isArray(raw.elements))throw Error('Incomplete '+name);
 snapshots[name]=raw;console.log(name+' raw ways '+raw.elements.length);
 await writeFile(root+'/raw/'+name+'.json',JSON.stringify(raw));
 await wait(10000);
}
await writeFile(root+'/raw/southBeach.json',JSON.stringify(snapshots.southBeach));
const packed=packMetro(snapshots),audit=verifyMetro(packed);
if(!audit.passed)throw Error(audit.errors.join('\n'));
for(const name of Object.keys(DISTRICTS)){
 const c=packed.index.districts[name].counts;
 if((c.road||0)<20||(name!=='bay'&&(c.building||0)<20))throw Error('Insufficient coverage '+name);
}
for(const [k,features] of packed.tiles)await writeFile(root+'/'+packed.index.tiles[k].file,JSON.stringify({schema:1,key:k,features}));
await writeFile(root+'/index.json',JSON.stringify(packed.index));
await writeFile(root+'/audit.json',JSON.stringify({...audit,counts:packed.index.counts,districts:packed.index.districts,conflicts:packed.index.conflictingFeatureIds.length},null,2));
console.log('Metro audit '+JSON.stringify({...audit,counts:packed.index.counts,conflicts:packed.index.conflictingFeatureIds.length,districts:Object.fromEntries(Object.entries(packed.index.districts).map(([k,v])=>[k,v.counts]))}));
