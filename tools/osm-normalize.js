// OSM geographic import contract. Coordinates are meters, X east, Z south.
export const ORIGIN={lat:25.775,lon:-80.135};
export const REGIONS={
  southBeach:{south:25.764,west:-80.143,north:25.783,east:-80.124},
  metroTarget:{south:25.704,west:-80.238,north:25.818,east:-80.110}
};
const rad=Math.PI/180,R=6378137,e2=0.00669437999014;
const phi=ORIGIN.lat*rad,s=Math.sin(phi);
const M=R*(1-e2)/Math.pow(1-e2*s*s,1.5),N=R/Math.sqrt(1-e2*s*s);
export function project(lat,lon){
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw Error('Invalid coordinate');
  return [Math.round((lon-ORIGIN.lon)*rad*N*Math.cos(phi)*100)/100,Math.round((ORIGIN.lat-lat)*rad*M*100)/100];
}
export function localBounds(b){
  const [minX,minZ]=project(b.north,b.west),[maxX,maxZ]=project(b.south,b.east);
  return {minX,minZ,maxX,maxZ};
}
const closed=p=>p.length>=4&&p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1];
export const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
export function length(p){return p.slice(1).reduce((sum,q,i)=>sum+distance(p[i],q),0);}
export function area(p){return Math.abs(p.slice(1).reduce((sum,q,i)=>sum+p[i][0]*q[1]-q[0]*p[i][1],0))/2;}
const numeric=(v)=>{if(v===undefined||v===null)return null;const t=String(v).trim();if(!/^\d+(\.\d+)?(?:\s*m)?$/.test(t))return null;return Number.parseFloat(t);};
const roadWidth={motorway:14,trunk:12,primary:10,secondary:9,tertiary:8,residential:6,unclassified:6,living_street:5,service:4,footway:2,path:1.5,cycleway:2.5,pedestrian:5,steps:2};
const layer=t=>/^[-+]?\d+$/.test(t.layer||'')?Number(t.layer):0;
function bounds(p){let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;for(const [x,z] of p){minX=Math.min(minX,x);minZ=Math.min(minZ,z);maxX=Math.max(maxX,x);maxZ=Math.max(maxZ,z);}return {minX,minZ,maxX,maxZ};}
function intersects(a,b){return a.maxX>=b.minX&&a.minX<=b.maxX&&a.maxZ>=b.minZ&&a.minZ<=b.maxZ;}
export function normalize(raw,region=REGIONS.southBeach,tileSize=256){
  if(!raw||!Array.isArray(raw.elements)||raw.remark)throw Error('Incomplete or invalid Overpass response');
  const extent=localBounds(region),features=[],seen=new Set(),rejected={invalid:0,openPolygon:0,degenerate:0,outside:0,unsupported:0,duplicate:0};
  for(const el of raw.elements){
    if(el.type!=='way'||!Number.isSafeInteger(el.id)){rejected.unsupported++;continue;}
    if(seen.has(el.id)){rejected.duplicate++;continue;}seen.add(el.id);
    const t=el.tags||{};let p;
    try{p=(el.geometry||[]).map(g=>project(g.lat,g.lon)).filter((q,i,a)=>!i||distance(q,a[i-1])>.001);}catch{rejected.invalid++;continue;}
    if(p.length<2){rejected.degenerate++;continue;}
    const b=bounds(p);if(!intersects(b,extent)){rejected.outside++;continue;}
    let f={id:'way/'+el.id,points:p,bounds:b};
    if(t.building&&t.building!=='no'){
      if(!closed(p)){rejected.openPolygon++;continue;}
      if(area(p)<.5){rejected.degenerate++;continue;}
      const height=numeric(t.height),levels=numeric(t['building:levels']);
      f={...f,type:'building',height:height>0?height:levels>0?levels*3.2:9,heightSource:height>0?'osm-height':levels>0?'osm-levels-estimate':'default-estimate',area:area(p)};
    }else if(t.highway&&t.area!=='yes'&&Object.hasOwn(roadWidth,t.highway)){
      if(length(p)<.05){rejected.degenerate++;continue;}
      const w=numeric(t.width),lanes=numeric(t.lanes);
      f={...f,type:'road',class:t.highway,width:w>0?w:lanes>0?lanes*3.2:roadWidth[t.highway],widthSource:w>0?'osm-width':lanes>0?'lanes-estimate':'class-estimate',bridge:!!t.bridge&&t.bridge!=='no',tunnel:!!t.tunnel&&t.tunnel!=='no',layer:layer(t),length:length(p)};
    }else if(t.natural==='coastline'){f={...f,type:'coastline',length:length(p)};}
    else if(t.natural==='water'||t.waterway==='riverbank'||t.leisure==='park'||t.natural==='beach'){
      if(!closed(p)){rejected.openPolygon++;continue;}
      if(area(p)<.5){rejected.degenerate++;continue;}
      f={...f,type:t.leisure==='park'?'park':t.natural==='beach'?'beach':'water',area:area(p)};
    }else{rejected.unsupported++;continue;}
    features.push(f);
  }
  features.sort((a,b)=>a.id.localeCompare(b.id));
  const tiles={};
  for(const f of features){
    const b=f.bounds;
    const x0=Math.floor(Math.max(b.minX,extent.minX)/tileSize),x1=Math.floor(Math.min(b.maxX,extent.maxX)/tileSize),z0=Math.floor(Math.max(b.minZ,extent.minZ)/tileSize),z1=Math.floor(Math.min(b.maxZ,extent.maxZ)/tileSize);
    for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)(tiles[x+','+z]??=[]).push(f.id);
  }
  const counts={};for(const f of features)counts[f.type]=(counts[f.type]||0)+1;
  return {schema:1,origin:ORIGIN,region,extent,tileSize,source:{name:'OpenStreetMap contributors',license:'ODbL-1.0',url:'https://www.openstreetmap.org/copyright',timestamp:raw.osm3s?.timestamp_osm_base??null},features,tiles,report:{counts,rejected,tiles:Object.keys(tiles).length,roadWayLengthKm:Math.round(features.filter(f=>f.type==='road').reduce((n,f)=>n+f.length,0))/1000,bridgeWays:features.filter(f=>f.bridge).length,tunnelWays:features.filter(f=>f.tunnel).length,estimatedBuildingHeights:features.filter(f=>f.type==='building'&&f.heightSource!=='osm-height').length,limitations:['Road lengths are full imported ways, not clipped street-km.','Multipolygon relations and detailed terrain are not imported.','Tile membership uses bounding-box overlap; not a streaming runtime.','Bridge/tunnel elevations are not verified.','No gameplay colliders or navigability certification.']}};
}
export function verify(map){
  const errors=[],ids=new Set(map.features.map(f=>f.id)),referenced=new Set();
  if(ids.size!==map.features.length)errors.push('Duplicate IDs');
  for(const [key,refs] of Object.entries(map.tiles)){
    if(new Set(refs).size!==refs.length)errors.push('Duplicate tile ref '+key);
    for(const id of refs){if(!ids.has(id))errors.push('Unknown tile ref '+id);referenced.add(id);}
  }
  for(const f of map.features){
    if(!referenced.has(f.id))errors.push('Unindexed '+f.id);
    if(f.points.some(p=>p.length!==2||!p.every(Number.isFinite)))errors.push('Nonfinite geometry '+f.id);
    if(f.type==='building'&&(!closed(f.points)||!(f.height>0)))errors.push('Invalid building '+f.id);
    if(f.type==='road'&&(!(f.width>0)||!(f.length>0)))errors.push('Invalid road '+f.id);
  }
  return {passed:errors.length===0,errors};
}
