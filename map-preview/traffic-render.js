import * as THREE from 'three';
import {createTraffic} from './traffic.js';
import {shell,cabin} from './detailed-models.js';
import {VEHICLE_PROFILES} from './model-motion.js';
export function addTraffic(scene,map,spawn){
 const sim=createTraffic(map,spawn),n=sim.cars.length,mat=new THREE.MeshPhongMaterial({shininess:32,specular:0x777777,side:THREE.DoubleSide});
 const dummy=new THREE.Object3D(),color=new THREE.Color();
 const parts=[
 {g:shell(VEHICLE_PROFILES[0]),y:0,x:0,z:0,paint:true},
 {g:cabin(VEHICLE_PROFILES[0]),y:0,x:0,z:0,color:0x263c48},
 {g:new THREE.BoxGeometry(1.18,.07,1.05),y:1.37,x:0,z:.03,paint:true},
 {g:new THREE.BoxGeometry(1.65,.13,.08),y:.43,x:0,z:-2,color:0xaab1b4},
 {g:new THREE.BoxGeometry(1.65,.13,.08),y:.43,x:0,z:2,color:0xaab1b4}
 ];
 for(const x of [-.61,.61]){parts.push({g:new THREE.BoxGeometry(.34,.13,.06),y:.76,x,z:-2,color:0xf8e8c0},{g:new THREE.BoxGeometry(.34,.13,.06),y:.76,x,z:2,color:0xb23939});}
 for(const x of [-.88,.88])for(const z of [-1.23,1.23]){const g=new THREE.CylinderGeometry(.33,.33,.24,12);g.rotateZ(Math.PI/2);parts.push({g,y:.36,x,z,color:0x25292d});}
 const signals=sim.signals.map(s=>{const root=new THREE.Group();root.position.set(s.x-s.dz*3.5,0,s.z+s.dx*3.5);root.rotation.y=Math.atan2(s.dx,s.dz);const pole=new THREE.Mesh(new THREE.CylinderGeometry(.045,.065,3.5,8),new THREE.MeshLambertMaterial({color:0x555b60}));pole.position.y=1.75;root.add(pole);const housing=new THREE.Mesh(new THREE.BoxGeometry(.28,.78,.24),new THREE.MeshLambertMaterial({color:0x22272b}));housing.position.y=3.45;root.add(housing);const lamps=['red','amber','green'].map((state,i)=>{const m=new THREE.MeshBasicMaterial({color:0x292929});const l=new THREE.Mesh(new THREE.SphereGeometry(.085,8,6),m);l.position.set(0,3.70-i*.25,-.13);root.add(l);return {state,m};});scene.add(root);return {s,lamps};});
 const palette=[0x347b87,0xb3a18c,0x924850,0x707986,0xd2c9a9,0x45554d];
 const meshes=parts.map((p,k)=>{const m=new THREE.InstancedMesh(p.g,mat,n);m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);for(let i=0;i<n;i++)m.setColorAt(i,color.set(p.paint?palette[sim.cars[i].style]:p.color));scene.add(m);return m;});
 function update(){for(const {s,lamps} of signals){const state=sim.signalState(s);for(const l of lamps)l.m.color.set(l.state===state?({red:0xff3020,amber:0xffbd25,green:0x32ef75}[state]):0x292929);}for(let k=0;k<parts.length;k++){const p=parts[k],m=meshes[k];for(let i=0;i<n;i++){const c=sim.cars[i],co=Math.cos(c.yaw),si=Math.sin(c.yaw);dummy.position.set(c.x+p.x*co+p.z*si,p.y+.06,c.z-p.x*si+p.z*co);dummy.rotation.set(0,c.yaw,0);const profile=VEHICLE_PROFILES[c.style%VEHICLE_PROFILES.length];const width=Math.max(...profile.rings.map(r=>r[3]))/.85;const height=Math.max(...profile.cabin.map(r=>r[1]))/1.36;const damage=c.damage||0;dummy.scale.set(width,k===1?height:1,k===0?1-damage*.04:1);if(p.paint)m.setColorAt(i,color.set(palette[c.style]).multiplyScalar(1-damage*.35));dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);}m.instanceMatrix.needsUpdate=true;if(p.paint&&m.instanceColor)m.instanceColor.needsUpdate=true;}}
 update();
 return {tick(dt,near){sim.tick(dt,near);update();},contact:sim.contact,report:sim.report,valid:sim.valid,state:()=>sim.cars.map(c=>({id:c.id,x:c.x,z:c.z,yaw:c.yaw,stationary:c.stationary,damage:c.damage||0,speed:c.speed}))};
}
