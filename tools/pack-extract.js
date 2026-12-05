import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {DISTRICTS,packMetro,verifyMetro} from './metro-pack.js';
const source=JSON.parse(await readFile(process.argv[2],'utf8'));
if(!source.elements?.length)throw Error('Missing source geometry');
const provenance=JSON.parse(await readFile(process.argv[3],'utf8'));
const root='metro-preview/data';
await mkdir(root+'/tiles',{recursive:true});await mkdir(root+'/raw',{recursive:true});
const snapshots=Object.fromEntries(Object.keys(DISTRICTS).map(name=>[name,source]));
const packed=packMetro(snapshots),audit=verifyMetro(packed);
if(!audit.passed||packed.index.conflictingFeatureIds.length)throw Error('Geographic consistency failure');
for(const name of Object.keys(DISTRICTS)){
 const c=packed.index.districts[name].counts;
 if((c.road||0)<20||(name!=='bay'&&(c.building||0)<20))throw Error('Insufficient coverage '+name);
}
packed.index.source={...packed.index.source,extractProvider:'BBBike',provenance};
for(const [k,features] of packed.tiles)await writeFile(root+'/'+packed.index.tiles[k].file,JSON.stringify({schema:1,key:k,features}));
await writeFile(root+'/raw/metro-ways.json',JSON.stringify(source));
await writeFile(root+'/index.json',JSON.stringify(packed.index));
const report={...audit,counts:packed.index.counts,districts:packed.index.districts,conflicts:packed.index.conflictingFeatureIds.length,conversion:source.conversion,provenance};
await writeFile(root+'/audit.json',JSON.stringify(report,null,2));
console.log('Metro audit '+JSON.stringify({...audit,counts:packed.index.counts,conflicts:report.conflicts,districts:Object.fromEntries(Object.entries(packed.index.districts).map(([k,v])=>[k,v.counts])),conversion:source.conversion}));
