import * as THREE from 'three';
// Original early-2000s coastal art direction. No extracted game content.
const palette=[0xe8dfc8,0xe7c5b6,0xb9d0c4,0xd7d5c4,0xbcc9da,0xf1e6d4,0xd3c1ac];
export function facadeColor(id){let h=2166136261;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619);return new THREE.Color(palette[(h>>>0)%palette.length]);}
function skyTexture(mode){
 const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);
 const colors=[['#2861bd','#4faee8','#a8dce2','#84b7bd'],['#343c8a','#d99494','#ffd18a','#b59c97'],['#101d43','#243859','#68547b','#283f55']][mode];
 g.addColorStop(0,colors[0]);g.addColorStop(.35,colors[1]);g.addColorStop(.50,colors[2]);g.addColorStop(1,colors[3]);x.fillStyle=g;x.fillRect(0,0,512,256);
 if(mode===0){x.fillStyle='#e4f4ed55';for(let i=0;i<7;i++){const a=(i*83+27)%512,b=81+(i*17)%25;x.beginPath();x.ellipse(a,b,26+(i%3)*13,2.7+i%3,0,0,Math.PI*2);x.fill();}}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.mapping=THREE.EquirectangularReflectionMapping;return t;
}
export function createRetroArt(renderer,scene,materials){
 const skies=[0,1,2].map(skyTexture);
 renderer.toneMapping=THREE.NoToneMapping;renderer.toneMappingExposure=1;
 scene.environmentIntensity=.14;
 const maps={};
 for(const [key,old] of Object.entries(materials)){
  maps[key]=old.map;
  materials[key]=new THREE.MeshLambertMaterial({color:old.color,map:old.map,side:old.side,vertexColors:key==='tagged'||key==='estimate'});
 }
 function apply(){
  materials.tagged.color.set(0xffffff);materials.estimate.color.set(0xffffff);
  materials.road.color.set(0x909395);materials.path.color.set(0xc6b8a2);materials.ground.color.set(0x8aa769);materials.park.color.set(0x86a463);materials.beach.color.set(0xe6d6ac);materials.water.color.set(0x4295ad);
 }
 function setEnabled(value){for(const [key,m] of Object.entries(materials)){m.map=value?maps[key]:null;m.needsUpdate=true;}}
 function light(mode){scene.background=skies[mode];scene.backgroundIntensity=1;scene.environmentIntensity=[.16,.1,.04][mode];}
 apply();light(0);
 return {apply,light,setEnabled,report:{style:'Original coastal retro',skyPresets:3,diffuseFirst:true,facadeColors:palette.length}};
}
// Original decorative horizontal ribbons, parapets and shallow awnings, on mapped footprints.
export function addRetroArchitecture(scene,map,spawn){
 const bands=[],awnings=[],frames=[],accents=[0x698f91,0xd69c90,0x83a698,0xb8ab92,0x557b91];
 const dummy=new THREE.Object3D(),tint=new THREE.Color();
 const local=map.features.filter(f=>f.type==='building'&&f.height>=3.1&&Math.hypot((f.bounds.minX+f.bounds.maxX)/2-spawn.x,(f.bounds.minZ+f.bounds.maxZ)/2-spawn.z)<310);
 let buildings=0;
 for(const f of local){
  let area=0;for(let i=1;i<f.points.length;i++)area+=f.points[i-1][0]*f.points[i][1]-f.points[i][0]*f.points[i-1][1];
  if(!area)continue;buildings++;
  const col=accents[buildings%accents.length],floors=Math.max(1,Math.min(10,Math.floor(f.height/3.2)));
  for(let i=1;i<f.points.length;i++){
   const [ax,az]=f.points[i-1],[bx,bz]=f.points[i],dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz);if(l<3.2)continue;
   const nx=Math.sign(area)*dz/l,nz=-Math.sign(area)*dx/l,x=(ax+bx)/2,z=(az+bz)/2,yaw=Math.atan2(nx,nz);
   bands.push({x:x+nx*.055,z:z+nz*.055,y:f.height-.18,w:l,h:.28,d:.11,yaw,col});
   for(let floor=1;floor<=floors;floor++){const y=floor*f.height/floors-.33;if(y>f.height-.55||y<1.5)continue;bands.push({x:x+nx*.045,z:z+nz*.045,y,w:l,h:.10,d:.09,yaw,col});}
   if(f.height<18&&l>=5){
    const y=2.65,w=Math.min(l*.65,8);
    // Trim and shaded shopfront panels hug wall; no invisible collision extension.
    awnings.push({x:x+nx*.20,z:z+nz*.20,y,w,h:.26,d:.40,yaw,col});
    frames.push({x:x+nx*.05,z:z+nz*.05,y:1.38,w:Math.min(l*.60,7),h:2.0,d:.055,yaw,col:0x45636d});
   }
  }
 }
 function batch(list,material){if(!list.length)return;const m=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material,list.length);for(let i=0;i<list.length;i++){const p=list[i];dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.yaw,0);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,tint.set(p.col));}m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();scene.add(m);}
 batch(bands,new THREE.MeshLambertMaterial({color:0xffffff}));batch(awnings,new THREE.MeshLambertMaterial({color:0xffffff}));batch(frames,new THREE.MeshPhongMaterial({color:0xffffff,shininess:18,specular:0x4f606a}));
 return {report:{buildings,bands:bands.length,awnings:awnings.length,shopfronts:frames.length}};
}
