import * as THREE from 'three';
// Original early-2000s coastal art direction. No extracted game content.
const palette=[0xe8dfc8,0xe7c5b6,0xb9d0c4,0xd7d5c4,0xbcc9da,0xf1e6d4,0xd3c1ac];
function hash(id){let h=2166136261;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
export function facadeColor(id){const h=hash(id);return new THREE.Color(palette[h%palette.length]).offsetHSL(((h>>>8)%17-8)/180,((h>>>16)%15-7)/100,((h>>>24)%19-9)/100);}
export function roofColor(id){return new THREE.Color([0xb9b2a0,0x9b7966,0x788a89,0xc8c5b7,0x777e85,0xa98e79][hash(id)%6]);}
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
 const bands=[],awnings=[],frames=[],planters=[],plants=[],roofs=[],signs=[],accents=[0x698f91,0xd69c90,0x83a698,0xb8ab92,0x557b91];
 const dummy=new THREE.Object3D(),tint=new THREE.Color();
 const local=map.features.filter(f=>f.type==='building'&&f.height>=3.1&&Math.hypot((f.bounds.minX+f.bounds.maxX)/2-spawn.x,(f.bounds.minZ+f.bounds.maxZ)/2-spawn.z)<310);
 let buildings=0;
 for(const f of local){
  let area=0;for(let i=1;i<f.points.length;i++)area+=f.points[i-1][0]*f.points[i][1]-f.points[i][0]*f.points[i-1][1];
  if(!area)continue;buildings++;
  const seed=hash(f.id),style=seed%5,col=accents[seed%accents.length],floors=Math.max(1,Math.min(10,Math.floor(f.height/3.2)));
  for(let i=1;i<f.points.length;i++){
   const [ax,az]=f.points[i-1],[bx,bz]=f.points[i],dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz);if(l<3.2)continue;
   const nx=Math.sign(area)*dz/l,nz=-Math.sign(area)*dx/l,x=(ax+bx)/2,z=(az+bz)/2,yaw=Math.atan2(nx,nz);
   if(style!==3)bands.push({x:x+nx*.055,z:z+nz*.055,y:f.height-.18,w:l,h:.18+style*.08,d:.11,yaw,col});
   if(style===1||style===4)roofs.push({x:x-nx*.10,z:z-nz*.10,y:f.height+.12,w:l,h:.24,d:.22,yaw,col:roofColor(f.id)});
   for(let floor=1;floor<=floors;floor++){const y=floor*f.height/floors-.33;if(y>f.height-.55||y<1.5)continue;if(style===0||style===2||floor%2===0)bands.push({x:x+nx*.045,z:z+nz*.045,y,w:l,h:.10,d:.09,yaw,col});}
   if(f.height<18&&l>=5&&style!==4){
    const y=2.65,w=Math.min(l*(.45+style*.08),8);
    // Trim and shaded shopfront panels hug wall; no invisible collision extension.
    awnings.push({x:x+nx*.20,z:z+nz*.20,y,w,h:.26,d:.40,yaw,col});
    frames.push({x:x+nx*.05,z:z+nz*.05,y:1.38,w:Math.min(l*.60,7),h:1.7+style*.12,d:.055,yaw,col:[0x45636d,0x536d79,0x35494c,0x657d87,0x42585e][style]});
    if(i===1||i===2){signs.push({x:x+nx*.09,z:z+nz*.09,y:3.05,w:Math.min(w,5),h:.48,d:1,yaw,col:0xffffff,seed});if(style%2===0){planters.push({x:x+nx*.35,z:z+nz*.35,y:.32,w:.75,h:.64,d:.48,yaw,col:0x9d8067});plants.push({x:x+nx*.35,z:z+nz*.35,y:.85,w:.55,h:.65,d:.55,yaw,col:0x567d49});}}
   }
  }
 }
 function batch(list,material,geometry=new THREE.BoxGeometry(1,1,1)){if(!list.length)return;const m=new THREE.InstancedMesh(geometry,material,list.length);for(let i=0;i<list.length;i++){const p=list[i];dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.yaw,0);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,tint.set(p.col));}m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();scene.add(m);}
 batch(bands,new THREE.MeshLambertMaterial({color:0xffffff}));batch(awnings,new THREE.MeshLambertMaterial({color:0xffffff}));batch(frames,new THREE.MeshPhongMaterial({color:0xffffff,shininess:18,specular:0x4f606a}));
 batch(planters,new THREE.MeshLambertMaterial({color:0xffffff}));batch(plants,new THREE.MeshLambertMaterial({color:0xffffff}),new THREE.IcosahedronGeometry(.7,1));batch(roofs,new THREE.MeshLambertMaterial({color:0xffffff}));
 const names=['Salt & Citrus','Blue Heron Cafe','Coral Noodle','Palm Oven','Bay Bistro','Mango Table','Drift Deli','Sunset Grill'];for(let j=0;j<names.length;j++){const c=document.createElement('canvas');c.width=512;c.height=64;const ctx=c.getContext('2d');ctx.fillStyle=['#23515b','#8e4d42','#37445b','#53694b'][j%4];ctx.fillRect(0,0,512,64);ctx.fillStyle='#fff2d1';ctx.font='bold 40px sans-serif';ctx.textAlign='center';ctx.fillText(names[j],256,46,490);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;batch(signs.filter(p=>p.seed%names.length===j),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}),new THREE.PlaneGeometry(1,1));}
 return {report:{signs:signs.length,planters:planters.length,roofTrim:roofs.length,buildings,bands:bands.length,awnings:awnings.length,shopfronts:frames.length}};
}
