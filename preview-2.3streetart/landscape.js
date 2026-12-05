import * as THREE from 'three';
import {planLandscape} from './landscape-plan.js';
function grassGeometry(dune){
 const positions=[],colors=[];
 for(let i=0;i<10;i++){
  const a=i*2.39996,r=.12+((i*7)%5)*.06,h=(dune?.43:.24)+((i*13)%7)*.035,x=Math.cos(a)*r,z=Math.sin(a)*r,w=dune?.025:.035;
  const dx=Math.cos(a),dz=Math.sin(a),tx=-dz*w,tz=dx*w;
  const v=[[x+tx,0,z+tz],[x-tx,0,z-tz],[x+dx*.11+tx*.5,h*.58,z+dz*.11+tz*.5],[x+dx*.11-tx*.5,h*.58,z+dz*.11-tz*.5],[x+dx*.23,h,z+dz*.23]];
  for(const j of [0,1,2,1,3,2,2,3,4]){
   positions.push(...v[j]);const c=new THREE.Color(dune?0xaeb181:0x4f7536);c.multiplyScalar(.65+v[j][1]*.85+i*.025);colors.push(c.r,c.g,c.b);
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;
}
function shrubGeometry(){
 const positions=[],colors=[];
 // Clustered broad leaves, varying size and direction rather than solid spheres.
 for(let i=0;i<70;i++){
  const a=i*2.39996,t=(i+.5)/70,h=.15+.95*t,r=.64*Math.sin(Math.PI*t)+.15,x=Math.cos(a)*r,z=Math.sin(a)*r;
  const w=.075+(i%4)*.018,l=.13+(i%5)*.022,tx=-Math.sin(a)*w,tz=Math.cos(a)*w,dx=Math.cos(a),dz=Math.sin(a);
  const v=[[x,h,z],[x+dx*l*.6+tx,h+.055,z+dz*l*.6+tz],[x+dx*l,h+.10,z+dz*l],[x+dx*l*.6-tx,h+.055,z+dz*l*.6-tz],[x+dx*l*.52,h+.085,z+dz*l*.52]];
  const c=new THREE.Color([0x315b2e,0x446b36,0x547b39,0x6c8c4a][i%4]);
  for(const j of [0,1,4,1,2,4,2,3,4,3,0,4]){positions.push(...v[j]);colors.push(c.r,c.g,c.b);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;
}
export function addLandscape(scene,map,spawn,palms,furniture,land=null){
 const plan=planLandscape(map,spawn,palms,furniture,2400,land),dummy=new THREE.Object3D();
 const mat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
 const geom={grass:grassGeometry(false),dune:grassGeometry(true),shrub:shrubGeometry()};
 const meshes=[];
 // Chunked instance meshes are culled by the renderer; no district-wide vegetation batch.
 const bins=new Map();
 for(const p of plan.plants){const k=p.type+':'+Math.floor(p.x/64)+','+Math.floor(p.z/64);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(p);}
 for(const [k,list] of bins){
  const type=k.split(':')[0],mesh=new THREE.InstancedMesh(geom[type],mat,list.length);
  list.forEach((p,i)=>{dummy.position.set(p.x,.025,p.z);dummy.rotation.set(0,p.yaw,0);dummy.scale.setScalar(p.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();scene.add(mesh);const [x,z]=k.split(':')[1].split(',').map(Number);meshes.push({mesh,x:x*64+32,z:z*64+32});
 }
 return {report:{...plan.report,batches:meshes.length},valid:plan.valid,show(value){for(const m of meshes)m.mesh.visible=value;},focus(x,z,active){for(const m of meshes)m.mesh.visible=!active||Math.hypot(x-m.x,z-m.z)<180;}};
}
