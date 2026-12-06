import * as THREE from 'three';
import {surfaceUV} from './surface-maps.js';
export function renderLandMask(scene,mask,materials){
 const land=[],sea=[];
 for(const r of mask.rows()){
  const a=r.land?land:sea,y=r.land?-.025:-.045;
  a.push(r.minX,y,r.minZ,r.minX,y,r.maxZ,r.maxX,y,r.minZ,r.maxX,y,r.minZ,r.minX,y,r.maxZ,r.maxX,y,r.maxZ);
 }
 function mesh(a,m){if(!a.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.computeVertexNormals();g.setAttribute('uv',new THREE.BufferAttribute(surfaceUV(g.attributes.position.array,g.attributes.normal.array),2));g.computeBoundingSphere();const o=new THREE.Mesh(g,m);o.receiveShadow=true;scene.add(o);}
 mesh(land,materials.ground);mesh(sea,materials.water);
 return {landTriangles:land.length/9,waterTriangles:sea.length/9};
}
