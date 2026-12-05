// Directed ambient road network with independent lane-following agents.
import {createWalkSpace} from './walk.js';
import {DRIVE_CLASSES} from './terrain.js';
export function createTraffic(map,spawn,{moving=220,parked=48}={}){
 const space=createWalkSpace(map,2.2,DRIVE_CLASSES),nodes=new Map(),edges=[],cars=[],signals=[];let clock=0;
 const key=(x,z)=>Math.round(x/2)+','+Math.round(z/2);
 function node(x,z){const k=key(x,z);if(!nodes.has(k))nodes.set(k,{x,z,out:[],incoming:[]});return nodes.get(k);}
 for(const s of space.segments){
  if(s.len<8||s.w<2.7)continue;
  for(const dir of [1,-1]){
   const a=dir===1?s.a:s.b,b=dir===1?s.b:s.a,dx=(b[0]-a[0])/s.len,dz=(b[1]-a[1])/s.len;
   const offset=Math.min(1.65,Math.max(.65,(s.w-2.2)*.5));
   const r={id:s.id,from:node(...a),to:node(...b),a:{x:a[0]-dz*offset,z:a[1]+dx*offset},dx,dz,len:s.len,offset};
   if(![.15,.5,.85].every(t=>space.valid(r.a.x+dx*r.len*t,r.a.z+dz*r.len*t)))continue;
   r.from.out.push(r);r.to.incoming.push(r);edges.push(r);
  }
 }
 const signalState=s=>{const t=(clock+s.offset)%32;return t<14?'green':t<16?'amber':'red';};
 for(const n of nodes.values())if(n.incoming.length>=3){for(const r of n.incoming){const t=Math.max(0,r.len-3);const s={x:r.a.x+r.dx*t,z:r.a.z+r.dz*t,dx:r.dx,dz:r.dz,offset:Math.abs(r.dx)>Math.abs(r.dz)?0:16,route:r,dir:1};r.signal=s;signals.push(s);}}
 const at=(r,t)=>({x:r.a.x+r.dx*t,z:r.a.z+r.dz*t});
 const routes=edges.filter(r=>r.len>=16).sort((a,b)=>Math.hypot(a.a.x-spawn.x,a.a.z-spawn.z)-Math.hypot(b.a.x-spawn.x,b.a.z-spawn.z));
 for(const r of routes){
  for(let t=8;t<r.len-5;t+=18){
   if(cars.length>=moving+parked)break;
   const p=at(r,t);if(!space.valid(p.x,p.z)||Math.hypot(p.x-spawn.x,p.z-spawn.z)<25||cars.some(c=>Math.hypot(c.x-p.x,c.z-p.z)<5))continue;
   const i=cars.length,stationary=i>=moving;
   cars.push({id:i,route:r,t,dir:1,stationary,speed:0,target:8+(i%7)*.65,style:i%6,...p,yaw:Math.atan2(-r.dx,-r.dz),turn:null,visits:0});
  }
  if(cars.length>=moving+parked)break;
 }
 function next(c){const r=c.route;const options=r.to.out.filter(e=>e.to!==r.from&&e.dx*r.dx+e.dz*r.dz>-.85);return options.length?options[(c.id*13+c.visits*7)%options.length]:null;}
 function tick(dt,near=[]){
  if(!Number.isFinite(dt)||dt<0||dt>.1)throw Error('Invalid traffic step');clock+=dt;
  const bins=new Map();for(const c of cars){const k=key(Math.floor(c.x/16)*2,Math.floor(c.z/16)*2);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(c);}
  for(const c of cars){
   if(c.stationary)continue;
   const r=c.route;let target=c.target;const remain=r.len-c.t;
   if(!c.next)c.next=next(c);
   if(!c.next||r.signal&&signalState(r.signal)!=='green')target=Math.min(target,Math.sqrt(5*Math.max(0,remain-3)));
   if(c.next&&remain<12)target=Math.min(target,5);
   const bx=Math.floor(c.x/16),bz=Math.floor(c.z/16);
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const o of bins.get(key((bx+i)*2,(bz+j)*2))||[]){
    if(o===c)continue;const x=o.x-c.x,z=o.z-c.z,front=x*r.dx+z*r.dz,side=Math.abs(x*r.dz-z*r.dx);
    if(front>0&&front<22&&side<2.2)target=Math.min(target,Math.max(0,(front-5)*.7));
   }
   if(near.some(p=>Math.hypot(p.x-c.x,p.z-c.z)<7))target=0;
   c.speed+=Math.max(-5*dt,Math.min(2.2*dt,target-c.speed));
   if(target===0&&c.speed<.1)c.speed=0;
   let t=c.t+c.speed*dt,rr=r;
   if(t>=r.len){if(!c.next){c.speed=0;continue;}rr=c.next;t=Math.min(t-r.len,rr.len); }
   const p=at(rr,t);
   if(!space.valid(p.x,p.z)||near.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<7)){c.speed=0;continue;}
   if(rr!==r){c.route=rr;c.next=null;c.visits++;}
   c.t=t;c.x=p.x;c.z=p.z;
   const yaw=Math.atan2(-rr.dx,-rr.dz),delta=Math.atan2(Math.sin(yaw-c.yaw),Math.cos(yaw-c.yaw));c.yaw+=Math.max(-dt*3,Math.min(dt*3,delta));
  }
 }
 return {cars,signals,signalState,tick,valid:()=>cars.every(c=>space.valid(c.x,c.z)&&[c.x,c.z,c.yaw].every(Number.isFinite)),report:()=>({signals:signals.length,vehicles:cars.length,moving:cars.filter(c=>!c.stationary).length,parked:cars.filter(c=>c.stationary).length,styles:new Set(cars.map(c=>c.style)).size,nearSpawn:cars.filter(c=>Math.hypot(c.x-spawn.x,c.z-spawn.z)<180).length,directedLanes:edges.length,junctions:nodes.size})};
}
