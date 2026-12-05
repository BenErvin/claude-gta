// Fictional ambient traffic; bounded route loops, not a traffic-law or rigid-body simulation.
import {createWalkSpace} from './walk.js';
import {DRIVE_CLASSES} from './terrain.js';
export function createTraffic(map,spawn,{moving=60,parked=36}={}){
 const space=createWalkSpace(map,2.2,DRIVE_CLASSES);
 const candidates=[];
 for(const s of space.segments){
  if(s.len<38||s.w<2.7)continue;
  const dx=(s.b[0]-s.a[0])/s.len,dz=(s.b[1]-s.a[1])/s.len;
  const len=Math.min(70,s.len-8),start=(s.len-len)/2;
  const a={x:s.a[0]+dx*start,z:s.a[1]+dz*start};
  const at=t=>({x:a.x+dx*t,z:a.z+dz*t});
  const samples=Array.from({length:Math.ceil(len/.75)+1},(_,i)=>at(Math.min(len,i*.75)));
  if(!samples.every(p=>space.valid(p.x,p.z)&&Math.hypot(p.x-spawn.x,p.z-spawn.z)>25))continue;
  const p=at(len/2);
  candidates.push({a,dx,dz,len,id:s.id,dist:Math.hypot(p.x-spawn.x,p.z-spawn.z),samples});
 }
 candidates.sort((a,b)=>a.dist-b.dist);
 const selected=[],cars=[],signals=[];let clock=0;
 const signalState=s=>{const t=(clock+s.offset)%32;return t<18?'green':t<20?'amber':'red';};
 for(const r of candidates){
  if(cars.length>=moving+parked)break;
  // Keep separate route envelopes, so the ambient cars do not cross one another.
  if(selected.some(q=>q.samples.some(a=>r.samples.some(b=>Math.hypot(a.x-b.x,a.z-b.z)<5.5))))continue;
  selected.push(r);
  const i=cars.length,stationary=i%3===2?cars.filter(c=>c.stationary).length<parked:cars.filter(c=>!c.stationary).length>=moving;
  const t=r.len*(.3+(i*29%40)/100);
  if(!stationary&&i%3===0){for(const dir of [-1,1]){const t=dir>0?r.len-3:3;const signal={x:r.a.x+r.dx*t,z:r.a.z+r.dz*t,dx:r.dx*dir,dz:r.dz*dir,offset:i%4*7,dir,route:r};signals.push(signal);}}
  cars.push({id:i,route:r,t,dir:i%2?1:-1,stationary,speed:stationary?0:2.2+(i%4)*.45,style:i%6,x:r.a.x+r.dx*t,z:r.a.z+r.dz*t,yaw:Math.atan2(-r.dx*(i%2?1:-1),-r.dz*(i%2?1:-1))});
 }
 function tick(dt,near=[]){
  if(!Number.isFinite(dt)||dt<0||dt>.1)throw Error('Invalid traffic step');
  clock+=dt;
  for(const c of cars){
   if(c.stationary)continue;
   const signal=signals.find(s=>s.route===c.route&&s.dir===c.dir);if(signal&&signalState(signal)!=='green'&&((c.dir>0&&c.t>c.route.len-9)||(c.dir<0&&c.t<9)))continue;
   if(cars.some(o=>o!==c&&Math.hypot(o.x-c.x,o.z-c.z)<5&&((o.x-c.x)*c.route.dx+(o.z-c.z)*c.route.dz)*c.dir>0))continue;
   if(near.some(p=>Math.hypot(p.x-c.x,p.z-c.z)<7))continue;
   const r=c.route;let t=c.t+c.dir*c.speed*dt,dir=c.dir;
   if(t>r.len){t=2*r.len-t;dir=-1;}else if(t<0){t=-t;dir=1;}
   const x=r.a.x+r.dx*t,z=r.a.z+r.dz*t;
   if(!space.valid(x,z)||near.some(p=>Math.hypot(p.x-x,p.z-z)<7))continue;
   c.t=t;c.dir=dir;c.x=x;c.z=z;c.yaw=Math.atan2(-r.dx*dir,-r.dz*dir);
  }
 }
 return {cars,signals,signalState,tick,valid:()=>cars.every(c=>space.valid(c.x,c.z)&&[c.x,c.z,c.yaw].every(Number.isFinite)),report:()=>({signals:signals.length,vehicles:cars.length,moving:cars.filter(c=>!c.stationary).length,parked:cars.filter(c=>c.stationary).length,styles:new Set(cars.map(c=>c.style)).size,nearSpawn:cars.filter(c=>Math.hypot(c.x-spawn.x,c.z-spawn.z)<180).length})};
}
