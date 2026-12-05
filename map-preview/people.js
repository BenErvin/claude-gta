import * as THREE from 'three';
import {createPopulation} from './population.js';
import {createRetroCharacter} from './retro-human.js';
export function populate(scene,map,spawn){
 const sim=createPopulation(map,spawn),people=sim.people.map((p,i)=>{const model=createRetroCharacter(i%16);scene.add(model.root);return model;});
 const shadow=new THREE.InstancedMesh(new THREE.CircleGeometry(.27,12),new THREE.MeshBasicMaterial({color:0x252831,transparent:true,opacity:.20,depthWrite:false}),people.length),dummy=new THREE.Object3D();shadow.frustumCulled=false;scene.add(shadow);
 let focus={x:spawn.x,z:spawn.z},overview=true;
 function update(){for(let i=0;i<people.length;i++){const p=sim.people[i],m=people[i];m.root.position.set(p.x,.045,p.z);m.root.rotation.y=p.yaw;
  const visible=overview||Math.hypot(p.x-focus.x,p.z-focus.z)<200;m.root.visible=visible;if(visible)m.animate(p.phase,.78);
  dummy.position.set(p.x,.05,p.z);dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.setScalar(visible?1:0);dummy.updateMatrix();shadow.setMatrixAt(i,dummy.matrix);
 }shadow.instanceMatrix.needsUpdate=true;}
 update();return {tick(dt){sim.tick(dt);update();},focus(x,z,active){focus={x,z};overview=!active;},report:()=>({...sim.report(),styles:new Set(people.map(p=>p.style)).size,skinnedModels:people.length,bonesPerModel:people[0]?.bones||0,trianglesPerModel:people[0]?.triangles||0}),valid:sim.valid,state:()=>sim.people.map(p=>({id:p.id,x:p.x,z:p.z,yaw:p.yaw}))};
}
