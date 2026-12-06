import * as THREE from 'three';
import {planStreetDetails,BRANDS} from './street-plan.js';
export function addStreetDetails(scene,map,spawn,palms){
 const plan=planStreetDetails(map,spawn,palms),dummy=new THREE.Object3D(),props=plan.props.map(p=>({...p,fallen:false})),piecesByProp=new Map();
 const textures=BRANDS.map(([name,sub,color])=>{
  const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');
  ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.fillRect(0,0,512,128);ctx.strokeStyle='#f5e5ca';ctx.lineWidth=4;ctx.strokeRect(6,6,500,116);
  ctx.textAlign='center';ctx.fillStyle='#fff0d8';ctx.font='bold 39px Georgia';ctx.fillText(name,256,58,470);ctx.font='bold 16px sans-serif';ctx.fillText(sub,256,91,470);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
 });
 const signGeo=new THREE.PlaneGeometry(1,1);
 for(let i=0;i<BRANDS.length;i++){
  const signs=plan.signs.filter(s=>s.brand===i);if(!signs.length)continue;
  const mat=new THREE.MeshStandardMaterial({map:textures[i],roughness:.8,side:THREE.DoubleSide});
  const mesh=new THREE.InstancedMesh(signGeo,mat,signs.length);
  for(let j=0;j<signs.length;j++){const s=signs[j];dummy.position.set(s.x,2.65,s.z);dummy.rotation.set(0,s.yaw,0);dummy.scale.set(s.width,.7,1);dummy.updateMatrix();mesh.setMatrixAt(j,dummy.matrix);}
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();scene.add(mesh);
 }
 const metal=new THREE.MeshStandardMaterial({color:0x465b58,roughness:.65,metalness:.25}),wood=new THREE.MeshStandardMaterial({color:0x9b7651,roughness:.9}),glow=new THREE.MeshStandardMaterial({color:0xe8d9ae,emissive:0xffc16e,emissiveIntensity:0});
 const pieces=[
 ['bench',new THREE.BoxGeometry(1.8,.12,.52),wood,0,.48,0],['bench',new THREE.BoxGeometry(1.8,.36,.1),wood,0,.79,.23],
 ['bench',new THREE.BoxGeometry(.12,.46,.5),metal,-.7,.23,0],['bench',new THREE.BoxGeometry(.12,.46,.5),metal,.7,.23,0],
 ['lamp',new THREE.CylinderGeometry(.065,.11,3.9,8),metal,0,1.95,0],['lamp',new THREE.BoxGeometry(.5,.12,.12),metal,.22,3.84,0],['lamp',new THREE.BoxGeometry(.36,.17,.3),glow,.43,3.75,0],
 ['bin',new THREE.CylinderGeometry(.28,.23,.8,12),metal,0,.4,0],['bin',new THREE.CylinderGeometry(.3,.3,.08,12),wood,0,.83,0]
 ];
 for(const [type,g,m,x,y,z] of pieces){const ps=props.filter(p=>p.type===type);if(!ps.length){g.dispose();continue;}
  const mesh=new THREE.InstancedMesh(g,m,ps.length);for(let i=0;i<ps.length;i++){const p=ps[i],co=Math.cos(p.yaw),si=Math.sin(p.yaw);dummy.position.set(p.x+x*co+z*si,y+.02,p.z-x*si+z*co);dummy.rotation.set(0,p.yaw,0);dummy.scale.set(1,1,1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);if(!piecesByProp.has(p))piecesByProp.set(p,[]);piecesByProp.get(p).push({mesh,i,x,y,z});}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();scene.add(mesh);}
 function knock(p){if(!p||p.fallen||!['bin','bench'].includes(p.type))return false;p.fallen=true;for(const item of piecesByProp.get(p)||[]){const {mesh,i,x,y,z}=item;dummy.rotation.set(0,p.yaw,0);dummy.rotateZ(Math.PI*.43);const off=new THREE.Vector3(x,y,z).applyQuaternion(dummy.quaternion);dummy.position.set(p.x+off.x,Math.max(.12,.24+off.y),p.z+off.z);dummy.scale.set(1,1,1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();}return true;}
 return {knock,report:plan.report,valid:plan.valid,setNight(n){glow.emissiveIntensity=n?2.2:0;},signs:plan.signs,props};
}
