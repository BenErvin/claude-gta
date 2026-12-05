// Rounded road surfaces, in the same metric plane as the survey.
export function roadTriangles(points,halfWidth,y=.05,segments=16){
 if(!Number.isFinite(halfWidth)||halfWidth<=0||segments<8)throw Error('Invalid road width or resolution');
 const out=[];
 for(let i=1;i<points.length;i++){
  const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz);
  if(l<.001)continue;
  const nx=-dz/l*halfWidth,nz=dx/l*halfWidth;
  out.push(ax+nx,y,az+nz,ax-nx,y,az-nz,bx+nx,y,bz+nz,bx+nx,y,bz+nz,ax-nx,y,az-nz,bx-nx,y,bz-nz);
 }
 // Joint and endpoint coverage, including intersections at coincident nodes.
 for(const [x,z] of points)for(let i=0;i<segments;i++){
  const a=i*2*Math.PI/segments,b=(i+1)*2*Math.PI/segments;
  out.push(x,y,z,x+Math.cos(b)*halfWidth,y,z+Math.sin(b)*halfWidth,x+Math.cos(a)*halfWidth,y,z+Math.sin(a)*halfWidth);
 }
 if(!out.every(Number.isFinite))throw Error('Invalid road coordinates');
 return new Float32Array(out);
}
export const DRIVE_CLASSES=new Set(['residential','unclassified','living_street','service','tertiary','secondary','primary']);
export function createDriver(space,spawn){
 let car={...spawn,speed:0,distance:0};
 const get=()=>({...car});
 function step(dt,throttle=0,steer=0,brake=false,accept=()=>true){
  if(![dt,throttle,steer].every(Number.isFinite)||dt<0||dt>.1)throw Error('Invalid vehicle step');
  throttle=Math.max(-1,Math.min(1,throttle));steer=Math.max(-1,Math.min(1,steer));
  car.speed=Math.max(-3,Math.min(12,car.speed+throttle*4.5*dt));
  if(!throttle)car.speed*=Math.exp(-1.4*dt);
  if(brake)car.speed*=Math.exp(-8*dt);
  const yaw=car.yaw+steer*1.35*dt*Math.min(1,Math.abs(car.speed)/2)*Math.sign(car.speed);
  const dx=-Math.sin(yaw)*car.speed*dt,dz=-Math.cos(yaw)*car.speed*dt;
  const next=space.move(car,dx,dz),moved=Math.hypot(next.x-car.x,next.z-car.z),requested=Math.hypot(dx,dz);
  // The footprint envelope is conservative, and the physics adapter may reject a step.
  if(!accept(car,{...next,yaw})){car.speed=0;return get();}
  car.x=next.x;car.z=next.z;car.yaw=yaw;car.distance+=moved;
  if(requested>.001&&moved<requested*.5)car.speed=0;
  return get();
 }
 return {get,step,reset:()=>{car={...spawn,speed:0,distance:0};return get();}};
}
