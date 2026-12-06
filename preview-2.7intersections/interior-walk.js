// 2D player collision against rendered interior object bounds.
export function createRoomWalker(boxes,spawn={x:0,z:3.7,yaw:0},radius=.28){
 const limits=4.65;
 function valid(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>limits-radius||Math.abs(z)>limits-radius)return false;
  return boxes.every(b=>{const qx=Math.max(b.minX,Math.min(x,b.maxX)),qz=Math.max(b.minZ,Math.min(z,b.maxZ));return Math.hypot(x-qx,z-qz)>=radius;});
 }
 if(!valid(spawn.x,spawn.z))throw Error('Room spawn intersects furniture');
 let p={...spawn};
 function move(dx,dz){
  if(![dx,dz].every(Number.isFinite)||Math.hypot(dx,dz)>30)throw Error('Invalid indoor displacement');
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.08));for(let i=0;i<n;i++){
   const a=dx/n,b=dz/n;if(valid(p.x+a,p.z+b)){p.x+=a;p.z+=b;}
   else{if(valid(p.x+a,p.z))p.x+=a;if(valid(p.x,p.z+b))p.z+=b;}
  }
  return state();
 }
 function rotate(a){if(!Number.isFinite(a))throw Error('Invalid room rotation');p.yaw=(p.yaw+a)%(Math.PI*2);}
 function state(){return {...p,valid:valid(p.x,p.z)};}
 return {move,rotate,state,reset(){p={...spawn};return state();},valid,colliders:boxes.length};
}
