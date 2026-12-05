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
 let car={...spawn,speed:0,distance:0,steering:0,damage:0,impacts:0};
 const get=()=>({...car});
 function step(dt,throttle=0,steer=0,brake=false,accept=()=>true){
  if(![dt,throttle,steer].every(Number.isFinite)||dt<0||dt>.1)throw Error('Invalid vehicle step');
  throttle=Math.max(-1,Math.min(1,throttle));steer=Math.max(-1,Math.min(1,steer));
  // Small bounded integration intervals keep sweep distance consistent.
  const n=Math.max(1,Math.ceil(dt*120-1e-9)),h=dt/n;
  for(let i=0;i<n;i++){
   car.steering+=(steer-car.steering)*(1-Math.exp(-10*h));
   // Reverse torque first decelerates a moving car rather than instantly reversing it.
   const acceleration=throttle*4.5;
   car.speed=Math.max(-3,Math.min(12,car.speed+acceleration*h));
   if(!throttle)car.speed*=Math.exp(-1.4*h);
   if(brake)car.speed*=Math.exp(-8*h);
   if(Math.abs(car.speed)<.004)car.speed=0;
   const turn=1.35*Math.min(1,Math.abs(car.speed)/2)/(1+.035*car.speed*car.speed);
   const yaw=car.yaw+car.steering*turn*h*Math.sign(car.speed);
   const dx=-Math.sin(yaw)*car.speed*h,dz=-Math.cos(yaw)*car.speed*h;
   const next=space.move(car,dx,dz),moved=Math.hypot(next.x-car.x,next.z-car.z),requested=Math.hypot(dx,dz);
   // Do not translate by sideways sliding along an artificial corridor edge.
   if(!accept(car,{...next,yaw})||(requested>.001&&Math.hypot(next.x-car.x-dx,next.z-car.z-dz)>requested*.35)){
    if(Math.abs(car.speed)>1.5){car.damage=Math.min(1,car.damage+Math.abs(car.speed)*.012);car.impacts++;}car.speed=0;break;
   }
   car.x=next.x;car.z=next.z;car.yaw=yaw;car.distance+=moved;
   if(requested>.001&&moved<requested*.5){if(Math.abs(car.speed)>1.5){car.damage=Math.min(1,car.damage+Math.abs(car.speed)*.012);car.impacts++;}car.speed=0;break;}
  }
  return get();
 }
 return {get,step,reset:(p=spawn)=>{if(![p.x,p.z,p.yaw].every(Number.isFinite)||space.valid&&!space.valid(p.x,p.z))throw Error('Invalid vehicle spawn');car={...p,speed:0,distance:0,steering:0,damage:0,impacts:0};return get();}};
}
