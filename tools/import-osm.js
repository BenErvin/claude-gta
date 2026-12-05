import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {normalize,verify,REGIONS} from './osm-normalize.js';
const dir='map-preview/data';
await mkdir(dir,{recursive:true});
const b=REGIONS.southBeach,bbox=[b.south,b.west,b.north,b.east].join(',');
const query='[out:json][timeout:100];(way["highway"]('+bbox+');way["building"]('+bbox+');way["natural"~"^(coastline|water|beach)$"]('+bbox+');way["waterway"="riverbank"]('+bbox+');way["leisure"="park"]('+bbox+'););out body geom;';
let raw;
if(process.argv[2])raw=JSON.parse(await readFile(process.argv[2],'utf8'));
else{
 const response=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','User-Agent':'BiscayneDrift-map-import/0.3 (https://github.com/BenErvin/claude-gta)'},body:new URLSearchParams({data:query}),signal:AbortSignal.timeout(140000)});
 if(!response.ok)throw Error('Overpass HTTP '+response.status);
 raw=await response.json();
}
const map=normalize(raw,b),audit=verify(map);
if(!audit.passed)throw Error(audit.errors.join('\n'));
if((map.report.counts.road||0)<20||(map.report.counts.building||0)<20)throw Error('Real-area import too sparse; refuse to label it complete');
for(const [name,obj] of Object.entries({'osm-raw.json':raw,'map.json':map,'audit.json':{...audit,...map.report,source:map.source,extent:map.extent}})){
 const path=dir+'/'+name;await writeFile(path+'.tmp',JSON.stringify(obj));await rename(path+'.tmp',path);
}
console.log(JSON.stringify({...map.report,source:map.source,extent:map.extent},null,2));
