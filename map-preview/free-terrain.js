// Flat, approximate land/water mask derived from directed OSM coastline ways.
// OSM coastline direction has land to its left. Here x=east, z=south.
// Missing coastline relations and actual elevation are NOT inferred.
import {inside,segmentDistance} from './walk.js';
export function createLandMask(map,cell=6){
 if(!Number.isFinite(cell)||cell<2||cell>20)throw Error('Invalid land-mask resolution');
 const b=map.extent,nx=Math.ceil((b.maxX-b.minX)/cell),nz=Math.ceil((b.maxZ-b.minZ)/cell);
 if(nx<1||nz<1||nx*nz>500000)throw Error('Land mask exceeds cell budget');
 const sx=(b.maxX-b.minX)/nx,sz=(b.maxZ-b.minZ)/nz;
 const edges=[];
 for(const f of map.features.filter(f=>f.type==='coastline'))for(let i=1;i<f.points.length;i++){
  const a=f.points[i-1],p=f.points[i],dx=p[0]-a[0],dz=p[1]-a[1];
  if(dx*dx+dz*dz>1e-8)edges.push({a,p,dx,dz});
 }
 if(!edges.length)throw Error('No directed coastlines; cannot classify open land');
 const water=map.features.filter(f=>f.type==='water'),grid=new Uint8Array(nx*nz);
 // A cell intersected by the coastline is not certified as wholly dry.
 // Use segment/rectangle clipping instead of merely sampling its center.
 function intersectsCell(e,x0,z0,x1,z1){
  let lo=0,hi=1;
  for(const [v,d,min,max] of [[e.a[0],e.dx,x0,x1],[e.a[1],e.dz,z0,z1]]){
   if(Math.abs(d)<1e-12){if(v<min||v>max)return false;continue;}
   const t0=(min-v)/d,t1=(max-v)/d;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));if(lo>hi)return false;
  }
  return true;
 }
 let landCells=0,ambiguousCells=0,fallbackRows=0,mixedShoreCells=0;
 for(let iz=0;iz<nz;iz++){
  const z=b.minZ+(iz+.5)*sz,events=[],rowEdges=edges.filter(e=>Math.min(e.a[1],e.p[1])<=z+sz/2&&Math.max(e.a[1],e.p[1])>=z-sz/2);
  for(const e of edges)if((e.a[1]>z)!==(e.p[1]>z))events.push({x:e.a[0]+(z-e.a[1])*e.dx/e.dz,landAfter:e.dz>0});
  events.sort((a,b)=>a.x-b.x);
  if(!events.length)fallbackRows++;
  let j=0;
  for(let ix=0;ix<nx;ix++){
   const x=b.minX+(ix+.5)*sx;while(j<events.length&&events[j].x<=x)j++;
   const left=events[j-1],right=events[j];let land=false;
   if(left&&right){
    if(left.landAfter===right.landAfter)ambiguousCells++;
    land=x-left.x<=right.x-x?left.landAfter:!right.landAfter;
   }else if(left)land=left.landAfter;else if(right)land=!right.landAfter;
   else{
    let min=Infinity;
    for(const e of edges){const d=segmentDistance(x,z,e.a,e.p);if(d<min){min=d;land=e.dz*(x-e.a[0])-e.dx*(z-e.a[1])>=0;}}
   }
   if(land&&water.some(f=>x>=f.bounds.minX&&x<=f.bounds.maxX&&z>=f.bounds.minZ&&z<=f.bounds.maxZ&&inside(x,z,f.points)))land=false;
   if(land&&rowEdges.some(e=>Math.min(e.a[0],e.p[0])<=x+sx/2&&Math.max(e.a[0],e.p[0])>=x-sx/2&&intersectsCell(e,x-sx/2,z-sz/2,x+sx/2,z+sz/2))){land=false;mixedShoreCells++;}
   if(land){grid[iz*nx+ix]=1;landCells++;}
  }
 }
 function land(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z)||x<b.minX||x>=b.maxX||z<b.minZ||z>=b.maxZ)return false;
  return grid[Math.min(nz-1,Math.floor((z-b.minZ)/sz))*nx+Math.min(nx-1,Math.floor((x-b.minX)/sx))]===1;
 }
 // A circular footprint remains on rendered land even when crossing a cell edge.
 function supports(x,z,r=0){
  if(!land(x,z))return false;
  for(let j=0;j<8;j++){const a=j*Math.PI/4;if(!land(x+Math.cos(a)*r,z+Math.sin(a)*r))return false;}
  return true;
 }
 function surface(x,z){return land(x,z)?'land':'water';}
 function rows(){
  const out=[];
  for(let iz=0;iz<nz;iz++){
   let start=0,value=grid[iz*nx];
   for(let ix=1;ix<=nx;ix++){
    const v=ix<nx?grid[iz*nx+ix]:-1;
    if(v!==value){out.push({land:!!value,minX:b.minX+start*sx,maxX:b.minX+ix*sx,minZ:b.minZ+iz*sz,maxZ:b.minZ+(iz+1)*sz});start=ix;value=v;}
   }
  }
  return out;
 }
 return {land,supports,surface,rows,report:{cellMeters:[sx,sz],cells:nx*nz,landCells,waterCells:nx*nz-landCells,coastlineSegments:edges.length,ambiguousCells,fallbackRows,mixedShoreCells,approximate:true}};
}
// Keep physical footprints separate from route navigation. Decorative vegetation
// does not turn into invisible walls; only visible trunks and mapped buildings do.
export function createFreeSpace(map,mask,roadSpace,radius,solidProps=[]){
 const cell=32,index=new Map();
 for(const f of map.features.filter(f=>f.type==='building'||f.type==='water')){
  const b=f.bounds;
  for(let ix=Math.floor((b.minX-radius)/cell);ix<=Math.floor((b.maxX+radius)/cell);ix++)for(let iz=Math.floor((b.minZ-radius)/cell);iz<=Math.floor((b.maxZ+radius)/cell);iz++){
   const k=ix+','+iz;if(!index.has(k))index.set(k,[]);index.get(k).push(f);
  }
 }
 function blocked(x,z){
  const nearby=index.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[];
  if(nearby.some(f=>inside(x,z,f.points)||f.points.slice(1).some((p,i)=>segmentDistance(x,z,f.points[i],p)<radius)))return true;
  return solidProps.some(p=>Math.hypot(x-p.x,z-p.z)<radius+p.r);
 }
 function valid(x,z){return mask.supports(x,z,radius)&&!blocked(x,z);}
 function move(p,dx,dz,accept=()=>true){
  if(![p.x,p.z,dx,dz].every(Number.isFinite)||!valid(p.x,p.z))return {...p};
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));if(n>500)throw Error('Step too large');
  let current={...p};
  function attempt(x,z){const next={...current,x,z};if(!valid(x,z)||!accept(current,next))return false;current=next;return true;}
  for(let i=0;i<n;i++){
   const a=dx/n,b=dz/n;if(!attempt(current.x+a,current.z+b)){attempt(current.x+a,current.z);attempt(current.x,current.z+b);}
  }
  return current;
 }
 function spawn(){
  const first=roadSpace.spawn();if(Array.from({length:21},(_,i)=>i-10).every(t=>valid(first.x-Math.sin(first.yaw)*t,first.z-Math.cos(first.yaw)*t)))return first;
  for(const s of roadSpace.segments.filter(s=>s.len>24)){
   const x=(s.a[0]+s.b[0])/2,z=(s.a[1]+s.b[1])/2,dx=(s.b[0]-s.a[0])/s.len,dz=(s.b[1]-s.a[1])/s.len;
   if(Array.from({length:21},(_,i)=>i-10).every(t=>valid(x+dx*t,z+dz*t)))return {x,z,yaw:Math.atan2(-dx,-dz)};
  }
  throw Error('No valid land spawn');
 }
 return {segments:roadSpace.segments,valid,blocked,supported:(x,z)=>mask.supports(x,z,radius),onLandscape:roadSpace.onLandscape,move,spawn};
}
