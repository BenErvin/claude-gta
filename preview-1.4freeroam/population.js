// Ambient pedestrians on mapped paths. No real identities, no traffic interaction.
import {createWalkSpace} from './walk.js';
const CLASSES=new Set(['footway','pedestrian','path']);
export function createPopulation(map,spawn,limit=64){
 const space=createWalkSpace(map,.32,CLASSES);
 const routes=space.segments.filter(s=>s.len>=8).map(s=>{
  const margin=1,dx=(s.b[0]-s.a[0])/s.len,dz=(s.b[1]-s.a[1])/s.len;
  const a={x:s.a[0]+dx*margin,z:s.a[1]+dz*margin},len=Math.min(36,s.len-2);
  const b={x:a.x+dx*len,z:a.z+dz*len};
  return {a,b,dx,dz,len,dist:Math.hypot((a.x+b.x)/2-spawn.x,(a.z+b.z)/2-spawn.z),id:s.id};
 }).filter(r=>Array.from({length:Math.ceil(r.len/.5)+1},(_,i)=>Math.min(r.len,i*.5)).every(t=>space.valid(r.a.x+r.dx*t,r.a.z+r.dz*t))).sort((a,b)=>a.dist-b.dist);
 const people=[],chosen=new Set(),count=Math.min(limit,routes.length);
 // Reserve some nearby people; distribute the remainder across the surveyed area.
 for(let i=0;i<count;i++){
  const index=i<16?i:Math.floor(16+(i-16)*(routes.length-16)/Math.max(1,count-16));
  if(chosen.has(index))continue;chosen.add(index);
  const r=routes[index],t=r.len*(.2+((i*37)%59)/100);
  people.push({id:i,route:r,t,dir:i%2?1:-1,speed:.85+(i%5)*.14,phase:i*.71,style:i%12,x:r.a.x+r.dx*t,z:r.a.z+r.dz*t,yaw:0});
 }
 function tick(dt){if(!Number.isFinite(dt)||dt<0||dt>.1)throw Error('Invalid population step');
  for(const p of people){
   const r=p.route;p.t+=p.dir*p.speed*dt;
   if(p.t<0){p.t=-p.t;p.dir=1;}else if(p.t>r.len){p.t=2*r.len-p.t;p.dir=-1;}
   const x=r.a.x+r.dx*p.t,z=r.a.z+r.dz*p.t;
   if(space.valid(x,z)){p.x=x;p.z=z;p.yaw=Math.atan2(-r.dx*p.dir,-r.dz*p.dir);p.phase+=dt*p.speed*6;}else{p.dir*=-1;p.t=Math.max(0,Math.min(r.len,p.t-p.dir*-p.speed*dt));}
  }
 }
 return {people,tick,valid:()=>people.every(p=>space.valid(p.x,p.z)&&[p.x,p.z,p.yaw,p.phase].every(Number.isFinite)),report:()=>({people:people.length,routes:routes.length,nearSpawn:people.filter(p=>Math.hypot(p.x-spawn.x,p.z-spawn.z)<120).length,styles:new Set(people.map(p=>p.style)).size})};
}
