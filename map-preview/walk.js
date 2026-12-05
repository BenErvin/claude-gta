// Flat survey walking contract. This is not a surveyed terrain or vehicle physics system.
export const WALK_CLASSES=new Set(['residential','unclassified','living_street','service','pedestrian','footway','path','cycleway','tertiary','secondary','primary']);
const CELL=64;
export function segmentDistance(x,z,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;
 const t=l?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l)):0;
 return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
}
export function inside(x,z,p){
 let hit=false;
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[i],[c,d]=p[j];
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit;
 }
 return hit;
}
export function createWalkSpace(map,radius=.32,classes=WALK_CLASSES,{landscape=false}={}){
 const roads=new Map(),buildings=new Map(),greenSpaces=new Map(),segments=[];
 const add=(index,obj,minX,minZ,maxX,maxZ)=>{
  for(let x=Math.floor(minX/CELL);x<=Math.floor(maxX/CELL);x++)for(let z=Math.floor(minZ/CELL);z<=Math.floor(maxZ/CELL);z++){
   const k=x+','+z;if(!index.has(k))index.set(k,[]);index.get(k).push(obj);
  }
 };
 const near=(index,x,z)=>index.get(Math.floor(x/CELL)+','+Math.floor(z/CELL))||[];
 for(const f of map.features){
  if(f.type==='building'||f.type==='water'){
   const b=f.bounds;add(buildings,f,b.minX-radius,b.minZ-radius,b.maxX+radius,b.maxZ+radius);
  }else if(landscape&&['park','beach'].includes(f.type)){
   const b=f.bounds;add(greenSpaces,f,b.minX,b.minZ,b.maxX,b.maxZ);
  }else if(f.type==='road'&&classes.has(f.class)&&!f.bridge&&!f.tunnel&&!f.layer){
   const w=f.width/2;
   if(w<=radius+.05)continue;
   for(let i=1;i<f.points.length;i++){
    const a=f.points[i-1],b=f.points[i],len=Math.hypot(a[0]-b[0],a[1]-b[1]);
    if(len<.001)continue;
    const s={a,b,w,len,id:f.id,class:f.class};segments.push(s);
    add(roads,s,Math.min(a[0],b[0])-w,Math.min(a[1],b[1])-w,Math.max(a[0],b[0])+w,Math.max(a[1],b[1])+w);
   }
  }
 }
 function blocked(x,z){
  return near(buildings,x,z).some(f=>inside(x,z,f.points)||f.points.slice(1).some((p,i)=>segmentDistance(x,z,f.points[i],p)<radius));
 }
 function onLandscape(x,z){return landscape&&near(greenSpaces,x,z).some(f=>inside(x,z,f.points));}
 function supported(x,z){
  const b=map.extent;
  if(!Number.isFinite(x)||!Number.isFinite(z)||x<b.minX+radius||x>b.maxX-radius||z<b.minZ+radius||z>b.maxZ-radius)return false;
  return onLandscape(x,z)||near(roads,x,z).some(s=>segmentDistance(x,z,s.a,s.b)<=s.w-radius);
 }
 const valid=(x,z)=>supported(x,z)&&!blocked(x,z);
 function spawn(){
  for(const s of [...segments.filter(s=>s.class==='residential'&&s.len>24),...segments.filter(s=>s.class!=='residential'&&s.len>24)]){
   const dx=(s.b[0]-s.a[0])/s.len,dz=(s.b[1]-s.a[1])/s.len,x=(s.a[0]+s.b[0])/2,z=(s.a[1]+s.b[1])/2;
   if(Array.from({length:21},(_,i)=>i-10).every(t=>valid(x+dx*t,z+dz*t)))return {x,z,yaw:Math.atan2(-dx,-dz)};
  }
  throw Error('No verified walking spawn found');
 }
 function move(p,dx,dz){
  if(![p.x,p.z,dx,dz].every(Number.isFinite)||!valid(p.x,p.z))return {...p};
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));if(n>500)throw Error('Step too large');
  let x=p.x,z=p.z;
  for(let i=0;i<n;i++){
   const a=dx/n,b=dz/n;
   if(valid(x+a,z+b)){x+=a;z+=b;}
   else{if(valid(x+a,z))x+=a;if(valid(x,z+b))z+=b;}
  }
  return {...p,x,z};
 }
 return {segments,valid,supported,blocked,spawn,move,onLandscape};
}
