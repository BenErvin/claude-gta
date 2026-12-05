// Rendering and fixed-obstacle collision adapters; the existing gameplay remains authoritative.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
export async function initializePhysics(solids) {
  for(const s of solids)if(![s.x,s.y,s.z,s.w,s.h,s.d].every(Number.isFinite)||Math.min(s.w,s.h,s.d)<=0)throw new Error('Invalid static collider');
  await RAPIER.init();
  const world=new RAPIER.World({x:0,y:0,z:0}), shapes=new Map();
  try{
    for(const s of solids)world.createCollider(RAPIER.ColliderDesc.cuboid(s.w/2,s.h/2,s.d/2).setTranslation(s.x,s.y+s.h/2,s.z));
    world.step();
    const rotation={x:0,y:0,z:0,w:1};
    function sweep(x,y,z,dx,dz,r){
      if(!dx&&!dz)return 1;
      if(!shapes.has(r))shapes.set(r,new RAPIER.Cuboid(r,.45,r));
      const hit=world.castShape({x,y:y+.5,z},rotation,{x:dx,y:0,z:dz},shapes.get(r),.005,1,false);
      if(!hit)return 1;
      if(!Number.isFinite(hit.time_of_impact))throw new Error('Invalid impact time');
      return Math.max(0,Math.min(1,hit.time_of_impact-.002/Math.hypot(dx,dz)));
    }
    return {sweep,colliderCount:solids.length,dispose:()=>world.free()};
  }catch(e){world.free();throw e;}
}
const linear=v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);
function put(out,offset,input,i){
  for(let j=0;j<6;j++)out[offset+j]=input[i+j];
  for(let j=6;j<9;j++)out[offset+j]=linear(input[i+j]);
}
function attributes(g,array,dynamic=false){
  const b=new THREE.InterleavedBuffer(array,9);
  if(dynamic)b.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position',new THREE.InterleavedBufferAttribute(b,3,0));
  g.setAttribute('normal',new THREE.InterleavedBufferAttribute(b,3,3));
  g.setAttribute('color',new THREE.InterleavedBufferAttribute(b,3,6));
  return b;
}
export class ThreeRenderer {
  constructor(canvas,diag){
    this.canvas=canvas;this.diag=diag;
    this.renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.15;
    this.scene=new THREE.Scene();this.scene.fog=new THREE.FogExp2(0xa7c6ce,.0018);
    this.camera=new THREE.PerspectiveCamera(56.72,1,.13,850);
    this.hemi=new THREE.HemisphereLight(0xd9edff,0xc0a27e,1.75);
    this.sun=new THREE.DirectionalLight(0xffe1b7,2.5);this.sun.position.set(-45,78,30);
    this.scene.add(this.hemi,this.sun,this.sun.target);
    this.shadows=new URLSearchParams(location.search).get('shadows')==='1';
    this.renderer.shadowMap.enabled=this.shadows;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    this.sun.castShadow=this.shadows;this.sun.shadow.mapSize.set(1024,1024);
    Object.assign(this.sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:180});
    this.sun.shadow.bias=-.0002;this.sun.shadow.normalBias=.04;
    this.solidMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.84,side:THREE.DoubleSide});
    this.waterMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.12,side:THREE.DoubleSide});
    this.dynamic=new THREE.Mesh(new THREE.BufferGeometry(),this.solidMaterial);
    this.dynamic.frustumCulled=false;this.dynamic.castShadow=this.shadows;this.dynamic.receiveShadow=this.shadows;this.scene.add(this.dynamic);
    this.capacity=0;this.staticMeshes=[];this.p=new THREE.Vector3();diag.resources.backend='three-webgl2';
  }
  setWorld(mesh){
    for(const o of this.staticMeshes){this.scene.remove(o);o.geometry.dispose();}
    this.staticMeshes=[];let bytes=0,vertices=0;
    for(const water of [false,true]){
      let n=0;for(let i=0;i<mesh.a.length;i+=10)if((mesh.a[i+9]>.5)===water)n++;
      if(!n)continue;
      const a=new Float32Array(n*9);let j=0;
      for(let i=0;i<mesh.a.length;i+=10)if((mesh.a[i+9]>.5)===water){put(a,j,mesh.a,i);j+=9;}
      const g=new THREE.BufferGeometry();attributes(g,a);g.computeBoundingSphere();
      const o=new THREE.Mesh(g,water?this.waterMaterial:this.solidMaterial);o.castShadow=this.shadows&&!water;o.receiveShadow=this.shadows;
      this.scene.add(o);this.staticMeshes.push(o);bytes+=a.byteLength;vertices+=n;
    }
    Object.assign(this.diag.resources,{staticBytes:bytes,vertices});
  }
  draw(eye,target,mesh,day,time){
    const scale=Math.min(devicePixelRatio||1,1.35),w=Math.max(1,this.canvas.clientWidth),h=Math.max(1,this.canvas.clientHeight);
    if(this.w!==w||this.h!==h||this.scale!==scale){this.renderer.setPixelRatio(scale);this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.w=w;this.h=h;this.scale=scale;}
    this.camera.position.set(...eye);this.camera.lookAt(...target);
    this.hemi.intensity=.35+1.4*day;this.sun.intensity=.08+2.42*day;
    this.scene.fog.color.setRGB(.19+.48*day,.28+.50*day,.36+.46*day,THREE.SRGBColorSpace);
    if(this.shadows){this.sun.target.position.set(target[0],0,target[2]);this.sun.position.set(target[0]-45,78,target[2]+30);}
    const n=mesh.a.length/10;
    if(n>this.capacity||!this.buffer){this.capacity=Math.max(4096,2**Math.ceil(Math.log2(Math.max(1,n))));this.dynamic.geometry.dispose();this.dynamic.geometry=new THREE.BufferGeometry();this.buffer=attributes(this.dynamic.geometry,new Float32Array(this.capacity*9),true);}
    for(let i=0,j=0;i<mesh.a.length;i+=10,j+=9)put(this.buffer.array,j,mesh.a,i);
    this.buffer.clearUpdateRanges();this.buffer.addUpdateRange(0,n*9);this.buffer.needsUpdate=true;
    this.dynamic.geometry.setDrawRange(0,n);this.renderer.render(this.scene,this.camera);
    Object.assign(this.diag.resources,{dynamicBytes:this.buffer.array.byteLength,drawCalls:this.renderer.info.render.calls,geometries:this.renderer.info.memory.geometries,textures:this.renderer.info.memory.textures,triangles:this.renderer.info.render.triangles});
  }
  project(p){this.p.set(...p).project(this.camera);return this.p.z>=-1&&this.p.z<=1?[this.p.x,this.p.y,this.p.z]:null;}
}
