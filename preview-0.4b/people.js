import * as THREE from 'three';
import {createPopulation} from './population.js';
export function populate(scene,map,spawn){
 const sim=createPopulation(map,spawn),n=sim.people.length;
 const dummy=new THREE.Object3D(),color=new THREE.Color(),mat=new THREE.MeshStandardMaterial({roughness:.85});
 const geometries=[new THREE.CapsuleGeometry(.22,.42,4,8),new THREE.SphereGeometry(.15,10,8),new THREE.CapsuleGeometry(.085,.47,3,8),new THREE.CapsuleGeometry(.07,.39,3,8)];
 const [torso,head,legs,arms]=geometries.map((g,i)=>new THREE.InstancedMesh(g,mat,n*(i>1?2:1)));
 for(const m of [torso,head,legs,arms]){m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m);}
 const shirts=[0xd27758,0x477d88,0xe8d5b9,0x66744e,0x684b73,0x365c9b,0xe3b55d,0x4a4d56,0xbb7c99,0x43775f,0x9a6755,0xc5cbd2],skins=[0xe0ae8c,0xb77e60,0x8e6048,0x624333],pants=[0x35434e,0x776956,0x4e585b,0x434254];
 function place(mesh,index,p,offset,y,angle=0){
  dummy.position.set(p.x+offset*Math.cos(p.yaw),y,p.z-offset*Math.sin(p.yaw));dummy.rotation.set(angle,p.yaw,0,'YXZ');dummy.scale.set(1,1,1);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);
 }
 for(let i=0;i<n;i++){const p=sim.people[i];torso.setColorAt(i,color.set(shirts[p.style]));head.setColorAt(i,color.set(skins[i%skins.length]));for(let j=0;j<2;j++){legs.setColorAt(i*2+j,color.set(pants[i%pants.length]));arms.setColorAt(i*2+j,color.set(shirts[p.style]));}}
 function update(){for(let i=0;i<n;i++){const p=sim.people[i],s=Math.sin(p.phase)*.42;place(torso,i,p,0,1.15);place(head,i,p,0,1.70);for(let j=0;j<2;j++){const sign=j?1:-1;place(legs,i*2+j,p,sign*.115,.44,s*sign);place(arms,i*2+j,p,sign*.29,1.04,-s*sign);}}
  for(const m of [torso,head,legs,arms])m.instanceMatrix.needsUpdate=true;
 }
 update();return {tick(dt){sim.tick(dt);update();},report:sim.report,valid:sim.valid,state:()=>sim.people.map(p=>({id:p.id,x:p.x,z:p.z,yaw:p.yaw}))};
}
