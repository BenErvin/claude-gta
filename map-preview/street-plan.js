import {inside,segmentDistance} from './walk.js';
export const BRANDS=[
 ['Early Tide','COFFEE & PASTRIES',0x327d80],['Ember & Crust','PIZZA KITCHEN',0x9b493b],['Meridian','BOOKS & GOODS',0x425c80],['Gulfside','FRESH MARKET',0x64834e],['Bluefin Circuit','SUSHI KITCHEN',0x31596d],['Sunday Current','COASTAL CAFE',0xa2754c],['Corner Press','BOOKSHOP',0x754e6b],['Daybreak Supply','OUTDOOR GOODS',0x556a62],['Palmetto Social','LOUNGE & MUSIC',0x8b7354],['Brightwater','BIKE RENTALS',0x346c86],['Citrus & Co.','JUICE COUNTER',0xa56939],['Juniper Room','TEA HOUSE',0x687b53]
];
export function planStreetDetails(map,spawn,palms=[],limit=120){
 const b=map.extent,obstacles=map.features.filter(f=>f.type==='building'||f.type==='water'),roads=[];
 for(const f of map.features.filter(f=>f.type==='road'&&!f.bridge&&!f.tunnel&&!f.layer)){
  for(let i=1;i<f.points.length;i++)roads.push({a:f.points[i-1],b:f.points[i],w:f.width/2});
 }
 const cells=new Map(),cell=64;
 for(const r of roads){const m=r.w+24;for(let a=Math.floor((Math.min(r.a[0],r.b[0])-m)/cell);a<=Math.floor((Math.max(r.a[0],r.b[0])+m)/cell);a++)for(let b=Math.floor((Math.min(r.a[1],r.b[1])-m)/cell);b<=Math.floor((Math.max(r.a[1],r.b[1])+m)/cell);b++){const k=a+','+b;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(r);}}
 const distRoad=(x,z)=>{let d=Infinity;for(const r of cells.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[])d=Math.min(d,segmentDistance(x,z,r.a,r.b)-r.w);return d;};
 function bounded(x,z,r){return x>b.minX+r&&x<b.maxX-r&&z>b.minZ+r&&z<b.maxZ-r;}
 function clear(x,z,r,ignore=null){
  if(!bounded(x,z,r)||distRoad(x,z)<r)return false;
  for(const o of obstacles){if(o.id===ignore)continue;const q=o.bounds;if(x<q.minX-r||x>q.maxX+r||z<q.minZ-r||z>q.maxZ+r)continue;if(inside(x,z,o.points)||o.points.slice(1).some((p,i)=>segmentDistance(x,z,o.points[i],p)<r))return false;}
  return true;
 }
 const fronts=[];
 for(const f of obstacles.filter(o=>o.type==='building'&&o.height>=3.2)){
  const p=f.points;let a=0;for(let i=1;i<p.length;i++)a+=p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1];
  if(!a)continue;
  for(let i=1;i<p.length;i++){
   const [x,z]=p[i-1],[u,v]=p[i],dx=u-x,dz=v-z,l=Math.hypot(dx,dz);
   if(l<5)continue;const nx=Math.sign(a)*dz/l,nz=-Math.sign(a)*dx/l,cx=(x+u)/2,cz=(z+v)/2;
   if(!bounded(cx,cz,2))continue;
   const distance=distRoad(cx+nx*.7,cz+nz*.7);
   if(distance<.8||distance>13)continue;
   if(!clear(cx+nx*.7,cz+nz*.7,.55,f.id))continue;
   fronts.push({id:f.id,x:cx+nx*.08,z:cz+nz*.08,nx,nz,yaw:Math.atan2(nx,nz),width:Math.min(3.8,l*.55),dist:Math.hypot(cx-spawn.x,cz-spawn.z),score:distance});
  }
 }
 fronts.sort((a,b)=>a.dist-b.dist||a.score-b.score);
 const signs=[],used=new Set();for(const f of fronts){if(used.has(f.id))continue;used.add(f.id);signs.push({...f,brand:signs.length%BRANDS.length});if(signs.length>=48)break;}
 const props=[],candidates=[];
 for(const f of map.features.filter(f=>f.type==='park')){
  const q=f.bounds;
  for(let x=Math.max(b.minX+2,q.minX+2);x<Math.min(b.maxX-2,q.maxX-2);x+=7)
   for(let z=Math.max(b.minZ+2,q.minZ+2);z<Math.min(b.maxZ-2,q.maxZ-2);z+=7){
    if(!inside(x,z,f.points))continue;
    const d=distRoad(x,z);
    if(d<2.2||d>18||!clear(x,z,1.8)||palms.some(p=>Math.hypot(x-p.x,z-p.z)<3))continue;
    candidates.push({x,z,dist:Math.hypot(x-spawn.x,z-spawn.z)});
   }
 }
 candidates.sort((a,b)=>a.dist-b.dist);
 for(const p of candidates){
  if(props.length>=limit)break;
  if(props.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<5))continue;
  const type=['bench','lamp','bin'][props.length%3];props.push({...p,type,yaw:(props.length%4)*Math.PI/2});
 }
 return {signs,props,report:{storefrontSigns:signs.length,brands:new Set(signs.map(s=>s.brand)).size,benches:props.filter(p=>p.type==='bench').length,lamps:props.filter(p=>p.type==='lamp').length,bins:props.filter(p=>p.type==='bin').length,nearSpawn:signs.filter(p=>p.dist<150).length},valid:()=>props.every(p=>clear(p.x,p.z,1.8))};
}
