import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {normalize,verify} from './osm-normalize.js';
const source=JSON.parse(await readFile('metro-source/data/raw/metro-ways.json','utf8'));
const meta=JSON.parse(await readFile('metro-source/data/index.json','utf8'));
const districts={
 downtown:{south:25.770,west:-80.202,north:25.781,east:-80.188},
 brickell:{south:25.753,west:-80.202,north:25.765,east:-80.190}
};
await mkdir('map-preview/data/districts',{recursive:true});
for(const [id,bounds] of Object.entries(districts)){
 const map=normalize(source,bounds),audit=verify(map);
 if(!audit.passed||map.report.counts.building<50||map.report.counts.road<50)throw Error(id+' invalid dataset '+JSON.stringify(audit));
 map.source={...map.source,extractProvider:meta.source.extractProvider,provenance:meta.source.provenance};
 await writeFile('map-preview/data/districts/'+id+'.json',JSON.stringify(map));
 console.log('District audit',id,JSON.stringify({counts:map.report.counts,extent:map.extent,tiles:map.report.tiles}));
}
await writeFile('map-preview/data/districts/provenance.json',JSON.stringify(meta.source,null,2));
