import RAPIER from '@dimforge/rapier3d-compat';
// Static triangle collision only: no dynamic vehicle rigid bodies or true elevation model.
export async function createSurveyPhysics(batches){
 await RAPIER.init();
 const walls=new RAPIER.World({x:0,y:0,z:0}),floor=new RAPIER.World({x:0,y:0,z:0});
 const report={wallMeshes:0,roadMeshes:0,wallTriangles:0,roadTriangles:0};
 try{
  for(const [key,b] of batches){
   const type=key.split(':')[0],isWall=type==='tagged'||type==='estimate',isRoad=type==='road'||type==='path';
   if(!isWall&&!isRoad)continue;
   const p=new Float32Array(b.p);
   if(!p.length||p.length%9||!p.every(Number.isFinite))throw Error('Invalid collider mesh '+key);
   const indices=Uint32Array.from({length:p.length/3},(_,i)=>i);
   (isWall?walls:floor).createCollider(RAPIER.ColliderDesc.trimesh(p,indices));
   if(isWall){report.wallMeshes++;report.wallTriangles+=p.length/9;}else{report.roadMeshes++;report.roadTriangles+=p.length/9;}
  }
  walls.step();floor.step();
  const pedestrian=new RAPIER.Capsule(.55,.32),vehicle=new RAPIER.Cuboid(.94,.59,2.06);
  function permits(from,to,kind='walk'){
   const dx=to.x-from.x,dz=to.z-from.z,l=Math.hypot(dx,dz);
   if(l<.00001)return true;
   const yaw=to.yaw||0,rotation={x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)};
   const hit=walls.castShape({x:from.x,y:kind==='car'?.82:.95,z:from.z},rotation,{x:dx,y:0,z:dz},kind==='car'?vehicle:pedestrian,.005,1,false);
   return !hit;
  }
  function hasRoad(x,z){
   return !!floor.castRay(new RAPIER.Ray({x,y:2,z},{x:0,y:-1,z:0}),3,true);
  }
  return {report,permits,hasRoad,dispose:()=>{walls.free();floor.free();}};
 }catch(e){walls.free();floor.free();throw e;}
}
