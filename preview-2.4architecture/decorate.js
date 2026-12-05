import * as THREE from 'three';
import {facadePanels} from './visual-design.js';
import {inside,segmentDistance} from './walk.js';
// Original feather-shaped palm frond mesh: a curved rachis with narrow leaflets.
function palmFrond(){
 const p=[],n=18;
 for(let i=0;i<n;i++){
  const t=(i+.5)/n,z=t*2.1,y=.58*Math.sin(t*Math.PI)-.23*t;
  const w=.52*Math.sin(Math.PI*t)*(.9-.27*t);
  for(const sign of [-1,1]){
   const a=[0,y,z],b=[sign*w*.60,y-.055,z+.12],c=[sign*w,y-.15,z+.28],d=[sign*w*.42,y-.04,z+.20];
   p.push(...a,...b,...d,...b,...c,...d);
  }
  const t2=(i+1)/n,z2=t2*2.1,y2=.58*Math.sin(t2*Math.PI)-.23*t2;
  p.push(-.018,y,z,.018,y,z,-.012,y2,z2,.018,y,z,.012,y2,z2,-.012,y2,z2);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();return g;
}
function windowMap(){
 const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
 x.fillStyle='#c9c6ba';x.fillRect(0,0,128,128);
 const glass=x.createLinearGradient(0,0,105,128);glass.addColorStop(0,'#78949d');glass.addColorStop(.48,'#3e5868');glass.addColorStop(1,'#203640');x.fillStyle=glass;x.fillRect(6,6,116,114);
 x.fillStyle='#aeb6b1';x.fillRect(61,6,6,114);x.fillRect(6,65,116,4);
 x.fillStyle='#f1ece0';x.fillRect(0,120,128,8);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
export function decorate(scene,map,walk,spawn=null,land=null){
 const report={windows:0,illuminatedWindows:0,palms:0},regular=[],lit=[];
 const b=map.extent;
 for(const f of map.features)if(f.type==='building')for(const p of facadePanels(f))if(p.x>b.minX&&p.x<b.maxX&&p.z>b.minZ&&p.z<b.maxZ)(p.lit?lit:regular).push(p);
 const glassMap=windowMap();
 const windowMaterial=new THREE.MeshPhongMaterial({map:glassMap,color:0xffffff,shininess:15,specular:0x637987,side:THREE.DoubleSide});
 const warmMaterial=new THREE.MeshPhongMaterial({map:glassMap,color:0xffe5be,shininess:10,emissive:0xffbc63,emissiveIntensity:0,side:THREE.DoubleSide});
 const plane=new THREE.PlaneGeometry(1,1),dummy=new THREE.Object3D();
 const windowChunks=[];
 for(const [list,mat] of [[regular,windowMaterial],[lit,warmMaterial]]){
  const chunks=new Map();
  for(const p of list){const k=Math.floor(p.x/128)+','+Math.floor(p.z/128);if(!chunks.has(k))chunks.set(k,[]);chunks.get(k).push(p);}
  for(const [k,items] of chunks){const mesh=new THREE.InstancedMesh(plane,mat,items.length);
   for(let i=0;i<items.length;i++){const p=items[i];dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.yaw,0);dummy.scale.set(p.w,p.h,1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
   mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();scene.add(mesh);
   const [cx,cz]=k.split(',').map(Number);windowChunks.push({mesh,x:cx*128+64,z:cz*128+64});
  }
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
 // Coastal boulevard palms in dry clear spaces around the active neighborhood.
 if(spawn&&land){
  const candidates=walk.segments.filter(s=>s.len>16&&s.w>=2.5&&Math.hypot((s.a[0]+s.b[0])/2-spawn.x,(s.a[1]+s.b[1])/2-spawn.z)<260);
  for(const s of candidates){
   if(positions.length>=132)break;
   const dx=(s.b[0]-s.a[0])/s.len,dz=(s.b[1]-s.a[1])/s.len;
   for(const side of [-1,1]){
    const x=(s.a[0]+s.b[0])/2-dz*(s.w+2.9)*side,z=(s.a[1]+s.b[1])/2+dx*(s.w+2.9)*side;
    if(!land(x,z)||Math.hypot(x-spawn.x,z-spawn.z)<9||positions.some(p=>Math.hypot(x-p.x,z-p.z)<9))continue;
    if(walk.segments.some(q=>segmentDistance(x,z,q.a,q.b)<q.w+1.25))continue;
    if(obstacles.some(o=>x>o.bounds.minX-1.1&&x<o.bounds.maxX+1.1&&z>o.bounds.minZ-1.1&&z<o.bounds.maxZ+1.1))continue;
    positions.push({x,z});
   }
  }
 }
 const barkCanvas=document.createElement('canvas');barkCanvas.width=64;barkCanvas.height=128;const ctx=barkCanvas.getContext('2d');ctx.fillStyle='#88735c';ctx.fillRect(0,0,64,128);for(let y=0;y<128;y+=9){ctx.fillStyle='#6a5948';ctx.fillRect(0,y,64,2);ctx.fillStyle='#b9a184';ctx.fillRect(0,y+2,64,1);}const barkMap=new THREE.CanvasTexture(barkCanvas);barkMap.colorSpace=THREE.SRGBColorSpace;barkMap.wrapT=THREE.RepeatWrapping;barkMap.repeat.y=5;
 const bark=new THREE.MeshLambertMaterial({map:barkMap,color:0xffffff}),leaf=new THREE.MeshLambertMaterial({color:0x527940,side:THREE.DoubleSide});
 const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.105,.19,4.8,16,8),bark,positions.length);
 const fronds=new THREE.InstancedMesh(palmFrond(),leaf,positions.length*10);
 for(let i=0;i<positions.length;i++){const p=positions[i];dummy.position.set(p.x,2.4,p.z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
  for(let j=0;j<10;j++){const a=j*2*Math.PI/10+i*.11;dummy.position.set(p.x,4.7,p.z);dummy.rotation.set(j%2?-.14:.26,a,0,'YXZ');const scale=.8+((i*13+j*7)%10)*.037;dummy.scale.set(scale,scale,scale);dummy.updateMatrix();fronds.setMatrixAt(i*10+j,dummy.matrix);}
 }
 for(const m of [trunks,fronds]){m.instanceMatrix.needsUpdate=true;if(positions.length){m.computeBoundingSphere();scene.add(m);}}
 report.palms=positions.length;report.palmFronds=positions.length*10;
 return {report,palms:positions.map(p=>({...p})),focus(x,z,active){for(const c of windowChunks)c.mesh.visible=!active||Math.hypot(x-c.x,z-c.z)<370;},setNight(n){warmMaterial.emissiveIntensity=n?.85:0;}};
}
