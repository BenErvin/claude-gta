import {inside,segmentDistance} from './walk.js';
const VEHICLE=new Set(['residential','unclassified','living_street','service','tertiary','secondary','primary']);
// Fictional streetscape details. Do not treat generated paint or paving as surveyed geometry.
export function planStreetQuality(map,segments,spawn,land,existing=[]){
 const buildings=map.features.filter(f=>f.type==='building'||f.type==='water');
 const local=segments.filter(s=>Math.hypot((s.a[0]+s.b[0])/2-spawn.x,(s.a[1]+s.b[1])/2-spawn.z)<220||segmentDistance(spawn.x,spawn.z,s.a,s.b)<180);
 const cells=new Map(),size=16;
 for(const s of local){const m=s.w+4;for(let x=Math.floor((Math.min(s.a[0],s.b[0])-m)/size);x<=Math.floor((Math.max(s.a[0],s.b[0])+m)/size);x++)for(let z=Math.floor((Math.min(s.a[1],s.b[1])-m)/size);z<=Math.floor((Math.max(s.a[1],s.b[1])+m)/size);z++){const k=x+','+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s);}}
 const near=(x,z)=>cells.get(Math.floor(x/size)+','+Math.floor(z/size))||[];
 function clear(x,z,r=0){
  if(!land(x,z))return false;
  return !buildings.some(f=>{const b=f.bounds;if(x<b.minX-r||x>b.maxX+r||z<b.minZ-r||z>b.maxZ+r)return false;return inside(x,z,f.points)||f.points.slice(1).some((p,i)=>segmentDistance(x,z,f.points[i],p)<r);});
 }
 function roadFree(x,z,r,s){return !near(x,z).some(q=>q!==s&&VEHICLE.has(q.class)&&segmentDistance(x,z,q.a,q.b)<q.w+r);}
 const paving=[],curbs=[],paint=[],white=[],stops=[],planting=[],used=new Set();
 function add(a,x,z,y,w,l,yaw){a.push({x,z,y,w,l,yaw});}
 const sorted=local.filter(s=>VEHICLE.has(s.class)&&s.len>5).sort((a,b)=>segmentDistance(spawn.x,spawn.z,a.a,a.b)-segmentDistance(spawn.x,spawn.z,b.a,b.b));
 for(const s of sorted){
  if(paving.length>=1800)break;
  const dx=(s.b[0]-s.a[0])/s.len,dz=(s.b[1]-s.a[1])/s.len,nx=-dz,nz=dx,yaw=Math.atan2(dx,dz);
  // Individual 2 m pavers; samples protect intersections and building footprints.
  for(let t=1.2;t<s.len-1;t+=2){
   const x=s.a[0]+dx*t,z=s.a[1]+dz*t;if(Math.hypot(x-spawn.x,z-spawn.z)>180)continue;
   if(s.w>=2.9&&s.class!=='service'&&Math.floor(t/2)%3===1&&roadFree(x,z,.4,s)&&clear(x,z,.1))add(paint,x,z,.067,.095,1.8,yaw);
   for(const side of [-1,1]){
    const off=(s.w+.85)*side,px=x+nx*off,pz=z+nz*off;
    if(![-.8,0,.8].every(d=>[-.65,0,.65].every(e=>{const a=px+dx*d+nx*e,b=pz+dz*d+nz*e;return clear(a,b,.08)&&roadFree(a,b,.05,s);})))continue;
    const k=Math.round(px)+','+Math.round(pz);if(used.has(k))continue;used.add(k);
    add(paving,px,pz,.065,1.5,1.98,yaw);add(curbs,x+nx*(s.w+.08)*side,z+nz*(s.w+.08)*side,.079,.16,1.98,yaw);
    const gx=x+nx*(s.w+2.35)*side,gz=z+nz*(s.w+2.35)*side;
    if(Math.floor(t/2)%3===0&&clear(gx,gz,.65)&&!near(gx,gz).some(q=>segmentDistance(gx,gz,q.a,q.b)<q.w+.65)&&!existing.some(p=>Math.hypot(p.x-gx,p.z-gz)<1.4)&&!planting.some(p=>Math.hypot(p.x-gx,p.z-gz)<3.2))planting.push({x:gx,z:gz,yaw,shrub:planting.length%3===0});
   }
  }
 }
 const seen=new Set();
 for(const s of sorted){const dx=(s.b[0]-s.a[0])/s.len,dz=(s.b[1]-s.a[1])/s.len,nx=-dz,nz=dx,yaw=Math.atan2(dx,dz);for(const end of [s.a,s.b]){const dir=end===s.a?1:-1;const key=Math.round(end[0]/3)+','+Math.round(end[1]/3)+','+Math.round(dx*dir*4)+','+Math.round(dz*dir*4);if(seen.has(key)||s.len<18||!near(...end).some(q=>q!==s&&VEHICLE.has(q.class)&&Math.abs((q.b[0]-q.a[0])*dz-(q.b[1]-q.a[1])*dx)/q.len>.45&&segmentDistance(end[0],end[1],q.a,q.b)<2))continue;seen.add(key);const t=Math.min(8,s.len/3),x=end[0]+dx*dir*t,z=end[1]+dz*dir*t;if(Math.hypot(x-spawn.x,z-spawn.z)>180)continue;for(let off=-s.w+.45;off<s.w-.3;off+=.85){const a=x+nx*off,b=z+nz*off;if(clear(a,b,.1)&&roadFree(a,b,.1,s))add(white,a,b,.09,.42,2.2,yaw);}const a=x+dx*dir*2.1,b=z+dz*dir*2.1;if(clear(a,b,.1))add(white,a,b,.09,.28,s.w*2-.4,yaw+Math.PI/2);if(s.class==='residential'||s.class==='unclassified'){const a1=a+nx*dir*(s.w+1),b1=b+nz*dir*(s.w+1);if(clear(a1,b1,.2)&&roadFree(a1,b1,.2,s))stops.push({x:a1,z:b1,yaw:yaw+(dir===1?Math.PI:0)});}}}
 const report={crosswalkStripes:white.length,stopSigns:stops.length,paving:paving.length,curbs:curbs.length,paint:paint.length,planting:planting.length,nearSpawn:planting.filter(p=>Math.hypot(p.x-spawn.x,p.z-spawn.z)<50).length};
 return {paving,curbs,paint,white,stops,planting,report,valid:()=>planting.every(p=>clear(p.x,p.z,.65))};
}
