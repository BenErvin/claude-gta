import {inside,segmentDistance} from './walk.js';
// Scatter planting only on mapped land surfaces; never assume unmapped ground is dry.
export function planLandscape(map,spawn,palms=[],furniture=[],limit=2400,land=null){
 const extent=map.extent,cell=32,roads=new Map(),obstacles=new Map(),plants=[],seen=new Set();
 function index(m,obj,b,margin){for(let x=Math.floor((b.minX-margin)/cell);x<=Math.floor((b.maxX+margin)/cell);x++)for(let z=Math.floor((b.minZ-margin)/cell);z<=Math.floor((b.maxZ+margin)/cell);z++){const k=x+','+z;if(!m.has(k))m.set(k,[]);m.get(k).push(obj);}}
 const near=(m,x,z)=>m.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[];
 for(const f of map.features){
  if(f.type==='building'||f.type==='water')index(obstacles,f,f.bounds,2);
  if(f.type==='road'&&!f.bridge&&!f.tunnel&&!f.layer)for(let i=1;i<f.points.length;i++){
   const a=f.points[i-1],b=f.points[i],w=f.width/2;
   index(roads,{a,b,w},{minX:Math.min(a[0],b[0]),maxX:Math.max(a[0],b[0]),minZ:Math.min(a[1],b[1]),maxZ:Math.max(a[1],b[1])},w+2);
  }
 }
 function clear(x,z,r=.4){
  if(land&&!land(x,z))return false;
  if(x<extent.minX+r||x>extent.maxX-r||z<extent.minZ+r||z>extent.maxZ-r)return false;
  if(near(roads,x,z).some(s=>segmentDistance(x,z,s.a,s.b)<s.w+r+.5))return false;
  if(near(obstacles,x,z).some(f=>inside(x,z,f.points)||f.points.slice(1).some((p,i)=>segmentDistance(x,z,f.points[i],p)<r)))return false;
  return !palms.some(p=>Math.hypot(p.x-x,p.z-z)<1.1+r)&&!furniture.some(p=>Math.hypot(p.x-x,p.z-z)<1.8+r);
 }
 function hash(x,z){let n=Math.imul(x|0,374761393)+Math.imul(z|0,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;}
 // Equal grid spacing, deterministic jitter, and a hard budget per district.
 const surfaces=map.features.filter(f=>['park','beach'].includes(f.type));
 const candidates=[];
 for(const f of surfaces){
  const b=f.bounds,step=f.type==='beach'?3.5:3;
  const minX=Math.max(b.minX,extent.minX),maxX=Math.min(b.maxX,extent.maxX),minZ=Math.max(b.minZ,extent.minZ),maxZ=Math.min(b.maxZ,extent.maxZ);
  for(let ix=Math.floor(minX/step);ix<=Math.ceil(maxX/step);ix++)for(let iz=Math.floor(minZ/step);iz<=Math.ceil(maxZ/step);iz++){
   const h=hash(ix,iz),x=ix*step+(hash(ix+17,iz)-.5)*step*.85,z=iz*step+(hash(ix,iz+31)-.5)*step*.85;
   if(!inside(x,z,f.points)||!clear(x,z))continue;
   const k=Math.round(x)+','+Math.round(z);if(seen.has(k))continue;seen.add(k);
   const type=f.type==='beach'?'dune':h<.075&&clear(x,z,1.2)?'shrub':'grass';
   candidates.push({x,z,type,scale:.65+h*.7,yaw:h*Math.PI*2,rank:hash(ix+59,iz+23),dist:Math.hypot(x-spawn.x,z-spawn.z)});
  }
 }
 // Add plausible ornamental planting to otherwise unmapped dry ground. Do not
 // place plants in road corridors, mapped structures, or water.
 if(land){
  const step=8,reach=450;
  for(let ix=Math.floor(Math.max(extent.minX,spawn.x-reach)/step);ix<=Math.ceil(Math.min(extent.maxX,spawn.x+reach)/step);ix++)
   for(let iz=Math.floor(Math.max(extent.minZ,spawn.z-reach)/step);iz<=Math.ceil(Math.min(extent.maxZ,spawn.z+reach)/step);iz++){
    const h=hash(ix+97,iz-13);if(h>.55)continue;
    const x=ix*step+(hash(ix+31,iz)-.5)*step*.8,z=iz*step+(hash(ix,iz+71)-.5)*step*.8,k=Math.round(x)+','+Math.round(z);
    if(seen.has(k)||!clear(x,z,.7)||surfaces.some(f=>inside(x,z,f.points)))continue;
    seen.add(k);candidates.push({x,z,type:h<.045&&clear(x,z,1.2)?'shrub':'grass',scale:.65+h*.7,yaw:h*Math.PI*2,rank:hash(ix+39,iz+11),dist:Math.hypot(x-spawn.x,z-spawn.z)});
   }
 }
 // Reserve 40% for the player's starting neighborhood; distribute the rest.
 candidates.sort((a,b)=>a.dist-b.dist);
 const nearby=candidates.splice(0,Math.floor(limit*.4));candidates.sort((a,b)=>a.rank-b.rank);
 plants.push(...nearby,...candidates.slice(0,Math.max(0,limit-nearby.length)));
 const counts={grass:0,dune:0,shrub:0};for(const p of plants)counts[p.type]++;
 return {plants,report:{...counts,total:plants.length,surfaces:surfaces.length},valid:()=>plants.every(p=>clear(p.x,p.z,p.type==='shrub'?1.2:.4))};
}
