import * as THREE from 'three';
import {createPopulation} from './population.js';
import {gait} from './model-motion.js';
// A small set of reusable instanced parts, including knees, shoes and hair.
export function populate(scene,map,spawn){
 const sim=createPopulation(map,spawn),n=sim.people.length;
 const dummy=new THREE.Object3D(),color=new THREE.Color(),mat=new THREE.MeshStandardMaterial({roughness:.85});
 const shape=(w,h,d)=>{const g=new THREE.SphereGeometry(1,10,8);g.scale(w,h,d);return g;};
 const torsoGeo=new THREE.CylinderGeometry(.20,.16,.48,10);torsoGeo.scale(1,1,.72);
 const configs=[
 ['torso',torsoGeo,1,'shirt'],['head',shape(.14,.175,.128),1,'skin'],['hair',shape(.145,.10,.137),1,'hair'],
 ['upperLeg',new THREE.CapsuleGeometry(.09,.23,3,8),2,'pants'],['lowerLeg',new THREE.CapsuleGeometry(.075,.25,3,8),2,'pants'],
 ['shoe',shape(.095,.065,.16),2,'shoe'],['sleeve',new THREE.CapsuleGeometry(.077,.145,3,8),2,'shirt'],
 ['forearm',new THREE.CapsuleGeometry(.054,.19,3,8),2,'skin']
 ];
 const shirts=[0xd27758,0x477d88,0xe8d5b9,0x66744e,0x684b73,0x365c9b,0xe3b55d,0x4a4d56,0xbb7c99,0x43775f,0x9a6755,0xc5cbd2],skins=[0xe0ae8c,0xb77e60,0x8e6048,0x624333],pants=[0x35434e,0x776956,0x4e585b,0x434254];
 const meshes={};
 for(const [name,g,count,kind] of configs){
  const m=new THREE.InstancedMesh(g,mat,n*count);m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m);meshes[name]=m;
  for(let i=0;i<n;i++)for(let j=0;j<count;j++){const p=sim.people[i],v={shirt:shirts[p.style],skin:skins[i%4],pants:pants[i%4],hair:[0x352820,0x241e1b,0x634631,0x8a663c][i%4],shoe:i%3===0?0xe3dbcb:0x51575f}[kind];m.setColorAt(i*count+j,color.set(v));}
 }
 function place(name,i,p,x,y,z,angle=0){
  dummy.position.set(p.x+x*Math.cos(p.yaw)+z*Math.sin(p.yaw),y,p.z-x*Math.sin(p.yaw)+z*Math.cos(p.yaw));dummy.rotation.set(angle,p.yaw,0,'YXZ');dummy.scale.set(1,1,1);dummy.updateMatrix();meshes[name].setMatrixAt(i,dummy.matrix);
 }
 function update(){
  for(let i=0;i<n;i++){const p=sim.people[i],g=gait(p.phase,.78),bob=g.bob;
   place('torso',i,p,0,1.25+bob,0);place('head',i,p,0,1.70+bob,0);place('hair',i,p,0,1.79+bob,.018);
   for(let j=0;j<2;j++){const sign=j?1:-1,k=i*2+j,h=g.hip[j],knee=h+g.knee[j],arm=g.arm[j],el=arm-g.elbow[j];
    const hy=.95+bob,ky=hy-.4*Math.cos(h),kz=-.4*Math.sin(h);
    place('upperLeg',k,p,sign*.11,hy-.2*Math.cos(h),-.2*Math.sin(h),h);
    place('lowerLeg',k,p,sign*.11,ky-.2*Math.cos(knee),kz-.2*Math.sin(knee),knee);
    place('shoe',k,p,sign*.11,Math.max(.068,ky-.42*Math.cos(knee)),kz-.42*Math.sin(knee)-.05);
    const ey=1.43+bob-.28*Math.cos(arm),ez=-.28*Math.sin(arm);
    place('sleeve',k,p,sign*.25,1.43+bob-.12*Math.cos(arm),-.12*Math.sin(arm),arm);
    place('forearm',k,p,sign*.25,ey-.14*Math.cos(el),ez-.14*Math.sin(el),el);
   }
  }
  for(const m of Object.values(meshes))m.instanceMatrix.needsUpdate=true;
 }
 update();return {tick(dt){sim.tick(dt);update();},report:()=>({...sim.report(),instancedPartTypes:configs.length}),valid:sim.valid,state:()=>sim.people.map(p=>({id:p.id,x:p.x,z:p.z,yaw:p.yaw}))};
}
