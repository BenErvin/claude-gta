import {createWalkSpace} from './walk.js';
import {DRIVE_CLASSES} from './terrain.js';
// Approximate oriented car footprints for arcade contacts.
export function vehicleOverlap(a,b){
 const axes=v=>[[Math.cos(v.yaw),-Math.sin(v.yaw)],[Math.sin(v.yaw),Math.cos(v.yaw)]];
 const A=axes(a),B=axes(b),dx=b.x-a.x,dz=b.z-a.z;
 const extent=(u,V)=>.90*Math.abs(u[0]*V[0][0]+u[1]*V[0][1])+1.95*Math.abs(u[0]*V[1][0]+u[1]*V[1][1]);
 return [...A,...B].every(u=>Math.abs(dx*u[0]+dz*u[1])<extent(u,A)+extent(u,B));
}
export function createTraffic(map,spawn,{moving=240,parked=36}={}){
 const space=createWalkSpace(map,1,DRIVE_CLASSES),lanes=[],nodes=new Map(),cars=[],signals=[];let clock=0,turns=0,contacts=0;
 const node=p=>{const k=p.map(v=>Math.round(v*10)).join(',');if(!nodes.has(k))nodes.set(k,{p,out:[],incoming:[]});return nodes.get(k);};
 const point=(r,t)=>({x:r.a[0]+r.dx*t-r.dz*r.offset,z:r.a[1]+r.dz*t+r.dx*r.offset});
 for(const s of space.segments){if(s.len<2||s.w<2.4)continue;for(const dir of [1,-1]){
 const a=dir===1?s.a:s.b,b=dir===1?s.b:s.a,dx=(b[0]-a[0])/s.len,dz=(b[1]-a[1])/s.len;
 const r={a,b,dx,dz,len:s.len,offset:Math.min(1.65,s.w-1.15),from:node(a),to:node(b),limit:10};
 if(!Array.from({length:Math.ceil(r.len/2)+1},(_,i)=>point(r,Math.min(r.len,i*2))).every(p=>space.valid(p.x,p.z)))continue;
 lanes.push(r);r.from.out.push(r);r.to.incoming.push(r);
 }}
 for(const n of nodes.values()){if(n.out.length<3)continue;for(const r of n.incoming){const s={...point(r,Math.max(0,r.len-3)),dx:r.dx,dz:r.dz,axis:Math.abs(r.dx)>Math.abs(r.dz)?0:1,offset:Math.abs(Math.round(n.p[0]+n.p[1]))%12};r.signal=s;signals.push(s);}}
 const signalState=s=>{const t=(clock+s.offset+s.axis*16)%32;return t<13?'green':t<15?'amber':'red';};
 // Prevalidate connector curves at shared road nodes.
 const connector=(r,q)=>{
  const a=point(r,r.len),b=point(q,0),mid={x:r.to.p[0],z:r.to.p[1]};
  const at=t=>({x:(1-t)*(1-t)*a.x+2*t*(1-t)*mid.x+t*t*b.x,z:(1-t)*(1-t)*a.z+2*t*(1-t)*mid.z+t*t*b.z});
  if(Math.hypot(a.x-b.x,a.z-b.z)<.05)return {at:()=>b,length:0};
  let length=0,prev=a;
  for(let i=1;i<=16;i++){const p=at(i/16);if(!space.valid(p.x,p.z))return null;length+=Math.hypot(p.x-prev.x,p.z-prev.z);prev=p;}
  return {at,length};
 };
 for(const r of lanes){r.links=new Map();for(const q of r.to.out){if(q.to===r.from||r.dx*q.dx+r.dz*q.dz<=-.85)continue;const link=connector(r,q);if(link)r.links.set(q,link);}r.options=[...r.links.keys()];}
 const release=c=>{if(c.reserved?.owner===c)c.reserved.owner=null;c.reserved=null;};
 const slots=[];for(const r of lanes)for(let t=8;t<r.len-7;t+=14){const p=point(r,t);if(Math.hypot(p.x-spawn.x,p.z-spawn.z)>15)slots.push({r,t,p});}
 slots.sort((a,b)=>Number(!a.r.options.length)-Number(!b.r.options.length)||Math.hypot(a.p.x-spawn.x,a.p.z-spawn.z)-Math.hypot(b.p.x-spawn.x,b.p.z-spawn.z));
 // Distribute the fleet over the network rather than filling the spawn block first.
 const nearSlots=slots.filter(s=>Math.hypot(s.p.x-spawn.x,s.p.z-spawn.z)<200),farSlots=slots.filter(s=>Math.hypot(s.p.x-spawn.x,s.p.z-spawn.z)>=200);
 const stride=Math.max(1,Math.floor(farSlots.length/Math.max(1,moving)));const spread=farSlots.filter((s,i)=>i%stride===0);const spawnOrder=[...nearSlots.slice(0,Math.ceil(moving*.25)),...spread,...nearSlots,...farSlots];
 for(const {r,t,p} of spawnOrder){if(cars.length>=moving)break;if(cars.some(c=>Math.hypot(c.x-p.x,c.z-p.z)<3.1))continue;const i=cars.length;cars.push({id:i,route:r,t,...p,stationary:false,speed:0,style:i%6,yaw:Math.atan2(-r.dx,-r.dz),seed:(i+1)*7919,stalled:0});}
 // Prefer detached road ends or curb pockets for stationary scenery. Never park in a connected travel lane when another valid pocket exists.
 const parking=slots.map(({r,t,p})=>{const offset=r.offset+2.3;const q={x:r.a[0]+r.dx*t-r.dz*offset,z:r.a[1]+r.dz*t+r.dx*offset};return {r,t,p:space.valid(q.x,q.z)?q:p,curb:space.valid(q.x,q.z)};}).sort((a,b)=>Number(b.curb)-Number(a.curb)||Number(!!a.r.options.length)-Number(!!b.r.options.length));
 for(const {r,t,p} of parking){if(cars.length>=moving+parked)break;if(cars.some(c=>Math.hypot(c.x-p.x,c.z-p.z)<5.5))continue;const i=cars.length;cars.push({id:i,route:r,t,...p,stationary:true,speed:0,style:i%6,yaw:Math.atan2(-r.dx,-r.dz),seed:(i+1)*7919,stalled:0});}
 function choose(c){const r=c.route,all=r.options,through=all.filter(q=>q.options.length);const options=through.length?through:all;c.seed=(Math.imul(c.seed,1664525)+1013904223)>>>0;return options[c.seed%options.length]||null;}
 function tick(dt,near=[]){if(!Number.isFinite(dt)||dt<0||dt>.1)throw Error('Invalid traffic step');clock+=dt;
 const focus=near[0]||spawn;
 const occupied=(x,z,c,clearance)=>cars.some(o=>o!==c&&Math.hypot(o.x-x,o.z-z)<clearance);
 const personAhead=(p,c,r)=>{const dx=p.x-c.x,dz=p.z-c.z,forward=dx*r.dx+dz*r.dz;return Math.hypot(dx,dz)<1.4||(forward>=0&&forward<Math.max(4,c.speed*.8)&&Math.abs(dx*r.dz-dz*r.dx)<1.45);};
 for(const c of cars){if(c.stationary)continue;const r=c.route;let target=8+c.id%5*.5,remaining=r.len-c.t;if(!c.next)c.next=choose(c);
 c.stalled=c.speed<.15?c.stalled+dt:0;
 // Recycle only distant, persistently blocked vehicles into clear connected lanes.
 if(c.stalled>12&&Math.hypot(c.x-focus.x,c.z-focus.z)>180){const start=(c.seed+c.id*17)>>>0;for(let j=0;j<Math.min(120,spawnOrder.length);j++){const slot=spawnOrder[(start+j*97)%spawnOrder.length];if(!slot.r.options.length||Math.hypot(slot.p.x-focus.x,slot.p.z-focus.z)<190||occupied(slot.p.x,slot.p.z,c,8))continue;Object.assign(c,{route:slot.r,t:slot.t,...slot.p,yaw:Math.atan2(-slot.r.dx,-slot.r.dz),next:null,speed:0,stalled:0});break;}}
 if(c.route!==r){release(c);c.crossing=null;continue;}
 if(c.reserved&&!c.crossing&&((c.route.from===c.reserved&&c.t>Math.min(4,c.route.len*.5))||c.stalled>5))release(c);
 if(c.crossing){const cross=c.crossing,step=Math.min(cross.link.length,cross.progress+Math.max(1,Math.min(4,c.speed+dt))*dt),p=cross.link.at(step/cross.link.length);if(near.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<1.4)||cars.some(o=>o!==c&&Math.hypot(o.x-p.x,o.z-p.z)<2.5)){c.speed=0;continue;}const dx=p.x-c.x,dz=p.z-c.z;c.x=p.x;c.z=p.z;if(Math.hypot(dx,dz)>.001)c.yaw=Math.atan2(-dx,-dz);cross.progress=step;if(step>=cross.link.length){c.route=cross.q;c.t=0;c.next=null;c.crossing=null;turns++;}continue;}
 if(c.next&&remaining<8&&r.to.incoming.length>2){const n=r.to,entry=point(c.next,Math.min(5,c.next.len*.6));if((n.owner&&n.owner!==c)||occupied(entry.x,entry.z,c,4)){target=Math.min(target,Math.sqrt(5*Math.max(0,remaining-2)));}}
 if(!c.next||r.signal&&signalState(r.signal)!=='green')target=Math.min(target,Math.sqrt(5*Math.max(0,remaining-3)));
 if(c.next&&r.dx*c.next.dx+r.dz*c.next.dz<.8)target=Math.min(target,Math.sqrt(16+5*Math.max(0,remaining-3)));
 for(const o of cars){if(o===c)continue;const dx=o.x-c.x,dz=o.z-c.z,forward=dx*r.dx+dz*r.dz;if(forward>0&&forward<25&&Math.abs(dx*r.dz-dz*r.dx)<2)target=Math.min(target,Math.sqrt(5*Math.max(0,forward-6)));}
 if(near.some(p=>personAhead(p,c,r))){c.speed=0;continue;}
 c.speed=Math.min(target,c.speed+2*dt);let t=c.t+c.speed*dt,q=r;
 if(t>=r.len){if(!c.next){c.speed=0;continue;}q=c.next;const n=r.to,entry=point(q,Math.min(5,q.len*.6));if((r.signal&&signalState(r.signal)!=='green')||(n.owner&&n.owner!==c)||occupied(entry.x,entry.z,c,4)){c.speed=0;continue;}
 const link=r.links.get(q);if(!link){c.next=null;c.speed=0;continue;}
 if(n.incoming.length>2){release(c);n.owner=c;c.reserved=n;}
 if(link.length>.05){const end=point(r,r.len);if(near.some(o=>Math.hypot(o.x-end.x,o.z-end.z)<1.4)){release(c);c.speed=0;continue;}c.x=end.x;c.z=end.z;c.t=r.len;c.crossing={q,link,progress:0};continue;}
 t=Math.min(q.len,t-r.len);}
 const p=point(q,t);const pose={...p,yaw:Math.atan2(-q.dx,-q.dz)};const touching=cars.find(o=>o!==c&&Math.hypot(o.x-p.x,o.z-p.z)<5&&vehicleOverlap(o,pose)&&(!vehicleOverlap(o,c)||Math.hypot(o.x-p.x,o.z-p.z)<Math.hypot(o.x-c.x,o.z-c.z)-.001));if(touching){if(c.speed>1.5){const wear=c.speed*.008;c.damage=Math.min(1,(c.damage||0)+wear);touching.damage=Math.min(1,(touching.damage||0)+wear);contacts++;}c.speed=0;continue;}
 if(!space.valid(p.x,p.z)||near.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<1.4)||cars.some(o=>o!==c&&Math.hypot(o.x-p.x,o.z-p.z)<2.5)){c.speed=0;continue;}
 if(q!==r){c.route=q;c.next=null;turns++;}c.t=t;c.x=p.x;c.z=p.z;const yaw=Math.atan2(-q.dx,-q.dz),delta=Math.atan2(Math.sin(yaw-c.yaw),Math.cos(yaw-c.yaw));c.yaw+=Math.max(-dt*3,Math.min(dt*3,delta));
 }}
 function contact(a,b){const c=cars.find(o=>Math.hypot(o.x-b.x,o.z-b.z)<5&&vehicleOverlap(o,b)&&(!vehicleOverlap(o,a)||Math.hypot(o.x-b.x,o.z-b.z)<Math.hypot(o.x-a.x,o.z-a.z)-.001));if(!c)return false;const speed=Math.abs(a.speed||0);if(speed>1.5){c.damage=Math.min(1,(c.damage||0)+speed*.012);c.speed=0;contacts++;}return true;}
 return {cars,signals,signalState,tick,contact,valid:()=>cars.every(c=>space.valid(c.x,c.z)&&[c.x,c.z,c.yaw].every(Number.isFinite)),report:()=>({turns,contacts,connectors:lanes.reduce((n,r)=>n+r.links.size,0),lanes:lanes.length,signals:signals.length,vehicles:cars.length,moving:cars.filter(c=>!c.stationary).length,parked:cars.filter(c=>c.stationary).length,styles:new Set(cars.map(c=>c.style)).size,nearSpawn:cars.filter(c=>Math.hypot(c.x-spawn.x,c.z-spawn.z)<180).length})};
}
