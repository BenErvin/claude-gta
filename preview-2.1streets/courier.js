// One short, original neighborhood courier activity; no real-world destinations.
export function createCourier(spawn,valid){
 const dx=-Math.sin(spawn.yaw),dz=-Math.cos(spawn.yaw),points=[-8,8].map((d,i)=>({x:spawn.x+dx*d,z:spawn.z+dz*d,label:i===0?'Collect parcel':'Deliver parcel'}));
 if(!points.every(p=>valid(p.x,p.z)))throw Error('Courier marker outside verified surface');
 let phase='idle',complete=false,started=false;
 function start(){if(complete||started)return false;phase='pickup';started=true;return true;}
 function update(p){
  if(phase!=='pickup'&&phase!=='deliver')return 0;
  const m=points[phase==='pickup'?0:1];if(Math.hypot(p.x-m.x,p.z-m.z)>1.0)return 0;
  if(phase==='pickup'){phase='deliver';return 0;}
  phase='complete';complete=true;return 25;
 }
 function state(){return {phase,started,complete,marker:phase==='pickup'?{...points[0]}:phase==='deliver'?{...points[1]}:null};}
 return {start,update,state,points:points.map(p=>({...p}))};
}
