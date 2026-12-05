import * as THREE from 'three';
import {createRoomWalker} from './interior-walk.js';
// Three original, separate showroom scenes. No claim about real building interiors.
export function createShopRooms(){
 const rooms=new Map();
 const material=(color,roughness=.85)=>new THREE.MeshStandardMaterial({color,roughness});
 const wood=material(0x9d7048),metal=material(0x485052,.4),cream=material(0xefe2c7);
 const box=(scene,w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);scene.add(o);return o;};
 const cyl=(scene,r,h,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,16),m);o.position.set(x,y,z);scene.add(o);return o;};
 for(const theme of ['coffee','books','market']){
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x253339);scene.add(new THREE.HemisphereLight(0xffeed6,0xbac5bb,2.0));
  const light=new THREE.PointLight(0xffe5bb,85,16,2);light.position.set(0,4,2);scene.add(light);
  const accent=material({coffee:0x327d80,books:0x425c80,market:0x64834e}[theme]);
  const floor=material(theme==='books'?0x805b40:0xcabda5),wall=material(theme==='coffee'?0xe8d6b7:0xe5e2d8);
  box(scene,10,.15,10,0,-.075,0,floor);box(scene,10,4,.18,0,2,-5,wall);
  box(scene,.18,4,10,-5,2,0,wall);box(scene,.18,4,10,5,2,0,wall);
  box(scene,9,.3,.2,0,3.4,-4.85,accent);
  for(let x=-4;x<5;x+=2)box(scene,1.5,.06,.06,x,3.8,-4.7,cream);
  const counter=theme==='market'?2.5:3.4;
  box(scene,counter,1,1.1,0,.5,-2.7,accent);box(scene,counter+.12,.12,1.22,0,1.06,-2.7,wood);
  if(theme==='coffee'){
   box(scene,.85,.46,.55,-.8,1.35,-2.7,metal);
   for(let i=0;i<6;i++)cyl(scene,.12,.22,-1.4+i*.26,1.23,-2.0,cream);
   const bread=material(0xb57839);
   for(let i=0;i<5;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(.18,12,8),bread);p.scale.set(1.5,.6,.8);p.position.set(.4+i*.22,1.18,-2.3);scene.add(p);}
   for(const x of [-3,3]){cyl(scene,.65,.1,x,.78,.7,wood);cyl(scene,.075,.7,x,.4,.7,metal);for(const z of [-.2,1.7]){cyl(scene,.25,.12,x,.48,z,accent);cyl(scene,.08,.42,x,.21,z,metal);}}
  }else if(theme==='books'){
   for(const x of [-3.5,3.5]){box(scene,1.5,2.7,.55,x,1.35,-3.9,wood);
    for(let row=0;row<4;row++){box(scene,1.45,.07,.6,x,.35+row*.65,-3.55,wood);for(let j=0;j<7;j++)box(scene,.14,.37+(j%3)*.05,.28,x-.56+j*.17,.59+row*.65,-3.5,material([0x9c4b4d,0x467688,0xb59b60,0x547660][(j+row)%4]));}}
   box(scene,1.6,.8,1.2,-2,.4,1.2,wood);for(let i=0;i<4;i++)box(scene,.48,.06,.65,-2,.85+i*.07,1.2,accent);
  }else{
   for(const x of [-3,3]){box(scene,2,.8,1.3,x,.4,.2,wood);box(scene,2.1,.1,1.4,x,.85,.2,accent);
    for(let i=0;i<15;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(.115,12,8),material(i%2?0xe5a049:0x9eb653));p.position.set(x-.8+(i%5)*.4,1,.0+Math.floor(i/5)*.35);scene.add(p);}}
   for(let i=0;i<6;i++)cyl(scene,.09,.36,-1+i*.35,1.28,-2.65,material(0xe6b557));
  }
  const clerk=new THREE.Group(),shirt=material({coffee:0xd39a69,books:0x69869a,market:0x789b73}[theme]);
  box(clerk,.43,.63,.28,0,1.17,0,shirt);const head=new THREE.Mesh(new THREE.SphereGeometry(.15,12,8),material(0xb57d5c));head.position.y=1.67;clerk.add(head);for(const x of [-.12,.12])box(clerk,.17,.73,.19,x,.39,0,metal);clerk.position.set(0,0,-3.7);scene.add(clerk);
  const camera=new THREE.PerspectiveCamera(55,1,.1,40);camera.position.set(0,2.55,6.7);camera.lookAt(0,1.4,-2.4);
  // Collision proxies are conservative world-space bounds of the visible low furniture.
  scene.updateMatrixWorld(true);const bounds=[];
  scene.traverse(o=>{if(!o.isMesh)return;const b=new THREE.Box3().setFromObject(o);if(b.max.y>.04&&b.min.y<1.72)bounds.push({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z});});
  const walker=createRoomWalker(bounds);
  function updateCamera(){const p=walker.state();camera.position.set(p.x,1.62,p.z);camera.lookAt(p.x-Math.sin(p.yaw)*4,1.42,p.z-Math.cos(p.yaw)*4);}
  updateCamera();rooms.set(theme,{scene,camera,walker,updateCamera});
 }
 return rooms;
}
