// Ambient pedestrians on mapped paths. No real identities, no traffic interaction.
import {createWalkSpace} from './walk.js';
const CLASSES=new Set(['footway','pedestrian','path']);
export function createPopulation(map,spawn,limit=64){
 const space=createWalkSpace(map,.32,CLASSES);
 const routes=space.segments.filter(s=>s.len>=8).map(s=>{
  const margin=1,dx=(s.b[0]-s.a[0])/s.len,dz=(s.b[1]-s.a[1])/s.len;
  const a={x:s.a[0]+dx*margin,z:s.a[1]+dz*margin},len=s.len-2;
  const b={x:a.x+dx*len,z:a.z+dz*len};
  return {a,b,dx,dz,len,dist:Math.hypot((a.x+b.x)/2-spawn.x,(a.z+b.z)/2-spawn.z),id:s.id};
 }).filter(r=>Array.from({length:Math.ceil(r.len/.5)+1},(_,i)=>Math.min(r.len,i*.5)).every(t=>space.valid(r.a.x+r.dx*t,r.a.z+r.dz*t))).sort((a,b)=>a.dist-b.dist);
 const links=new Map();for(const r of routes){for(const end of [r.a,r.b]){const key=Math.round(end.x/4)+','+Math.round(end.z/4);if(!links.has(key))links.set(key,[]);links.get(key).push(r);}}
 const graph=new Map(routes.map(r=>[r,[]]));
 for(const r of routes)for(const end of [r.a,r.b]){const bx=Math.round(end.x/4),bz=Math.round(end.z/4);for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(const q of links.get((bx+dx)+','+(bz+dz))||[]){if(q===r)continue;const target=Math.hypot(q.a.x-end.x,q.a.z-end.z)<Math.hypot(q.b.x-end.x,q.b.z-end.z)?q.a:q.b;if(Math.hypot(target.x-end.x,target.z-end.z)<3&&Array.from({length:7},(_,i)=>space.valid(end.x+(target.x-end.x)*i/6,end.z+(target.z-end.z)*i/6)).every(Boolean))graph.get(r).push({q,end,target});}}
 function itinerary(p){const queue=[p.route],prev=new Map([[p.route,null]]);for(let i=0;i<queue.length&&i<250;i++)for(const e of graph.get(queue[i]))if(!prev.has(e.q)){prev.set(e.q,queue[i]);queue.push(e.q);}const distant=queue.filter(r=>Math.hypot(r.a.x-p.x,r.a.z-p.z)>60);const pool=distant.length?distant:queue.slice(1);let dest=pool[(p.id*17+(p.trip||0)*31)%pool.length];p.trip=(p.trip||0)+1;const path=[];while(dest&&dest!==p.route){path.unshift(dest);dest=prev.get(dest);}return path;}
 const people=[],chosen=new Set(),count=Math.min(limit,routes.length);
 // Reserve some nearby people; distribute the remainder across the surveyed area.
 for(let i=0;i<count;i++){
  const local=Math.min(count,Math.max(16,Math.floor(count*.28)));const index=i<local?i:Math.floor(local+(i-local)*(routes.length-local)/Math.max(1,count-local));
  if(chosen.has(index))continue;chosen.add(index);
  const r=routes[index],t=r.len*(.2+((i*37)%59)/100);
  people.push({id:i,route:r,t,dir:i%2?1:-1,speed:.85+(i%5)*.14,phase:i*.71,style:i%12,x:r.a.x+r.dx*t,z:r.a.z+r.dz*t,yaw:0});
 }
 function tick(dt,focus=null){if(!Number.isFinite(dt)||dt<0||dt>.1)throw Error('Invalid population step');
  for(const p of people){
   if(focus&&Math.hypot(p.x-focus.x,p.z-focus.z)>200)continue;
   if(!p.plan?.length&&(!p.retry||p.retry<=0)){p.plan=itinerary(p);p.retry=5;}p.retry=(p.retry||0)-dt;let r=p.route;p.t+=p.dir*p.speed*dt;
   if(p.t<0||p.t>r.len){const end=p.t<0?r.a:r.b,key=Math.round(end.x/4)+','+Math.round(end.z/4);const edges=graph.get(r).filter(e=>e.end===end);const next=edges.find(e=>e.q===p.plan?.[0])?.q;if(next)p.plan.shift();if(next){r=p.route=next;p.dir=Math.hypot(r.a.x-end.x,r.a.z-end.z)<Math.hypot(r.b.x-end.x,r.b.z-end.z)?1:-1;p.t=p.dir===1?0:r.len;}else{p.t=p.t<0?0:r.len;p.dir*=-1;}}
   const x=r.a.x+r.dx*p.t,z=r.a.z+r.dz*p.t;
   if(space.valid(x,z)){p.x=x;p.z=z;p.yaw=Math.atan2(-r.dx*p.dir,-r.dz*p.dir);p.phase+=dt*p.speed*6;}else{p.dir*=-1;p.t=Math.max(0,Math.min(r.len,p.t-p.dir*-p.speed*dt));}
  }
 }
 return {people,tick,valid:()=>people.every(p=>space.valid(p.x,p.z)&&[p.x,p.z,p.yaw,p.phase].every(Number.isFinite)),report:()=>({people:people.length,routes:routes.length,nearSpawn:people.filter(p=>Math.hypot(p.x-spawn.x,p.z-spawn.z)<120).length,styles:new Set(people.map(p=>p.style)).size})};
}
