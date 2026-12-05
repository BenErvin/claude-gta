import * as THREE from 'three';
import {facadePanels} from './visual-design.js';
import {inside,segmentDistance} from './walk.js';
export function decorate(scene,map,walk){
 const report={windows:0,illuminatedWindows:0,palms:0},regular=[],lit=[];
 const b=map.extent;
 for(const f of map.features)if(f.type==='building')for(const p of facadePanels(f))if(p.x>b.minX&&p.x<b.maxX&&p.z>b.minZ&&p.z<b.maxZ)(p.lit?lit:regular).push(p);
 const windowMaterial=new THREE.MeshStandardMaterial({color:0x365566,roughness:.27,metalness:.25,side:THREE.DoubleSide});
 const warmMaterial=new THREE.MeshStandardMaterial({color:0x53717d,roughness:.35,metalness:.15,emissive:0xffbc63,emissiveIntensity:0,side:THREE.DoubleSide});
 const plane=new THREE.PlaneGeometry(1,1),dummy=new THREE.Object3D();
 for(const [list,mat] of [[regular,windowMaterial],[lit,warmMaterial]]){
  const mesh=new THREE.InstancedMesh(plane,mat,list.length);
  for(let i=0;i<list.length;i++){const p=list[i];dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.yaw,0);dummy.scale.set(p.w,p.h,1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();scene.add(mesh);
 }
 report.windows=regular.length+lit.length;report.illuminatedWindows=lit.length;
 const obstacles=map.features.filter(f=>f.type==='building'||f.type==='water');
 const positions=[];
 for(const f of map.features.filter(f=>f.type==='park')){
  const box=f.bounds;
  for(let x=Math.max(box.minX+3,b.minX+3);x<Math.min(box.maxX-3,b.maxX-3)&&positions.length<80;x+=14)
   for(let z=Math.max(box.minZ+3,b.minZ+3);z<Math.min(box.maxZ-3,b.maxZ-3)&&positions.length<80;z+=14){
    if(!inside(x,z,f.points)||walk.segments.some(s=>segmentDistance(x,z,s.a,s.b)<s.w+3))continue;
    if(obstacles.some(o=>x>o.bounds.minX-3&&x<o.bounds.maxX+3&&z>o.bounds.minZ-3&&z<o.bounds.maxZ+3))continue;
    positions.push({x,z});
   }
 }
 const bark=new THREE.MeshStandardMaterial({color:0x89775d,roughness:1}),leaf=new THREE.MeshStandardMaterial({color:0x43774b,roughness:.85,side:THREE.DoubleSide});
 const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.105,.19,4.8,8),bark,positions.length);
 const fronds=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,5),leaf,positions.length*7);
 for(let i=0;i<positions.length;i++){const p=positions[i];dummy.position.set(p.x,2.4,p.z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
  for(let j=0;j<7;j++){const a=j*2*Math.PI/7+i*.11;dummy.position.set(p.x+Math.sin(a)*.95,4.75,p.z+Math.cos(a)*.95);dummy.rotation.set(-.24,a,0,'YXZ');dummy.scale.set(.26,.075,1.5);dummy.updateMatrix();fronds.setMatrixAt(i*7+j,dummy.matrix);}
 }
 for(const m of [trunks,fronds]){m.instanceMatrix.needsUpdate=true;if(positions.length){m.computeBoundingSphere();scene.add(m);}}
 report.palms=positions.length;
 return {report,palms:positions.map(p=>({...p})),setNight(n){warmMaterial.emissiveIntensity=n?.85:0;}};
}
