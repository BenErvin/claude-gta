import {normalize,verify,localBounds,REGIONS,ORIGIN} from './osm-normalize.js';
export const DISTRICTS={
 southBeach:REGIONS.southBeach,
 downtown:{south:25.767,west:-80.207,north:25.790,east:-80.184},
 brickell:{south:25.750,west:-80.213,north:25.769,east:-80.187},
 port:{south:25.768,west:-80.185,north:25.785,east:-80.150},
 bay:{south:25.774,west:-80.185,north:25.795,east:-80.142}
};
export const TILE_SIZE=256;
export function packMetro(snapshots,regions=DISTRICTS){
 const all=new Map(),districts={},membership=new Map(),conflicts=new Set();
 const keys=Object.keys(regions);
 for(const name of keys){
  const raw=snapshots[name];if(!raw)throw Error('Missing district '+name);
  const m=normalize(raw,regions[name],TILE_SIZE),a=verify(m);
  if(!a.passed)throw Error(name+': '+a.errors.join('; '));
  districts[name]={region:regions[name],extent:m.extent,source:m.source,counts:m.report.counts,rejected:m.report.rejected,tiles:m.report.tiles};
  for(const f of m.features){
   if(all.has(f.id)&&JSON.stringify(all.get(f.id))!==JSON.stringify(f))conflicts.add(f.id);
   else if(!all.has(f.id))all.set(f.id,f);
   if(!membership.has(f.id))membership.set(f.id,new Set());
   membership.get(f.id).add(name);
  }
 }
 const tiles=new Map(),bounds=localBounds(REGIONS.metroTarget);
 for(const [id,f] of all){
  // Only cells in the queried district envelopes are indexed. Full ways are retained.
  const candidate=new Set();
  for(const name of membership.get(id)){
   const b=districts[name].extent,fb=f.bounds;
   for(let x=Math.floor(Math.max(b.minX,fb.minX)/TILE_SIZE);x<=Math.floor(Math.min(b.maxX,fb.maxX)/TILE_SIZE);x++)
    for(let z=Math.floor(Math.max(b.minZ,fb.minZ)/TILE_SIZE);z<=Math.floor(Math.min(b.maxZ,fb.maxZ)/TILE_SIZE);z++)candidate.add(x+','+z);
  }
  for(const k of candidate){
   if(!tiles.has(k))tiles.set(k,[]);
   tiles.get(k).push(f);
  }
 }
 const counts={};for(const f of all.values())counts[f.type]=(counts[f.type]||0)+1;
 const index={schema:1,tileSize:TILE_SIZE,origin:ORIGIN,targetExtent:bounds,districts,tiles:{},counts,uniqueFeatures:all.size,conflictingFeatureIds:[...conflicts].sort(),source:{name:'OpenStreetMap contributors',license:'ODbL-1.0',url:'https://www.openstreetmap.org/copyright'},limitations:['Five bounded survey regions, not full metro coverage.','Features crossing tile boundaries repeat by ID; loader deduplicates.','Road surfaces and building heights are approximations.','Conflicts retain first district version in declared order.','No terrain elevation, navigable bridge decks, land mask or collision certification.']};
 for(const [k,features] of tiles){
  features.sort((a,b)=>a.id.localeCompare(b.id));
  index.tiles[k]={file:'tiles/'+k.replace(',','_')+'.json',features:features.length};
 }
 return {index,tiles};
}
export function verifyMetro({index,tiles}){
 const ids=new Set(),errors=[];
 for(const [k,features] of tiles){
  if(index.tiles[k]?.features!==features.length)errors.push('Tile count '+k);
  const seen=new Set();
  for(const f of features){if(seen.has(f.id))errors.push('Duplicate in tile '+k+' '+f.id);seen.add(f.id);ids.add(f.id);if(!f.points.every(p=>p.every(Number.isFinite)))errors.push('Nonfinite '+f.id);}
 }
 if(ids.size!==index.uniqueFeatures)errors.push('Unique count mismatch');
 return {passed:!errors.length,errors,uniqueFeatures:ids.size,tileCount:tiles.size,tileFeatureReferences:[...tiles.values()].reduce((s,t)=>s+t.length,0)};
}
