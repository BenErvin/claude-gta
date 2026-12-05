import * as THREE from 'three';
import {planStreetQuality} from './street-quality-plan.js';
export function addStreetQuality(scene,map,segments,spawn,land,materials,existing){
 const plan=planStreetQuality(map,segments,spawn,land,existing),dummy=new THREE.Object3D();
 const paver=materials.path.clone();paver.color.set(0xb8b8ae);paver.roughness=.94;paver.polygonOffset=true;paver.polygonOffsetFactor=-3;paver.polygonOffsetUnits=-6;
 const curb=new THREE.MeshLambertMaterial({color:0x9b9a92,roughness:.95}),paint=new THREE.MeshLambertMaterial({color:0xe8bd36,roughness:.83});
 function batch(list,g,mat,height){
  if(!list.length)return;
  const mesh=new THREE.InstancedMesh(g,mat,list.length);
  list.forEach((p,i)=>{dummy.position.set(p.x,p.y+(mat===paver?.045:mat===curb?.045:0),p.z);dummy.rotation.set(0,p.yaw,0);dummy.scale.set(p.w,height,p.l);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;scene.add(mesh);
 }
 batch(plan.paving,new THREE.BoxGeometry(1,.02,1),paver,1);
 batch(plan.curbs,new THREE.BoxGeometry(1,.11,1),curb,1);
 batch(plan.paint,new THREE.BoxGeometry(1,.003,1),paint,1);
 const white=new THREE.MeshLambertMaterial({color:0xece9dc,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8});
 batch(plan.white,new THREE.BoxGeometry(1,.004,1),white,1);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle='#b52525';ctx.beginPath();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;ctx.lineTo(64+61*Math.cos(a),64+61*Math.sin(a));}ctx.closePath();ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=4;ctx.stroke();ctx.fillStyle='white';ctx.font='bold 31px sans-serif';ctx.textAlign='center';ctx.fillText('STOP',64,75);const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const signMat=new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide});batch(plan.stops.map(p=>({...p,y:2.15,w:.7,l:1})),new THREE.PlaneGeometry(1,.7),signMat,1);batch(plan.stops.map(p=>({...p,y:1,w:1,l:1})),new THREE.CylinderGeometry(.025,.025,2,8),new THREE.MeshLambertMaterial({color:0x777777}),1);
 const foliage=new THREE.MeshLambertMaterial({color:0xffffff,roughness:.9,side:THREE.DoubleSide,vertexColors:true});
 const vertices=[],colors=[];
 for(let i=0;i<22;i++){
  const a=i*2.39996,h=.25+(i%5)*.07,r=.06+(i%7)*.04,x=Math.cos(a)*r,z=Math.sin(a)*r,dx=Math.cos(a),dz=Math.sin(a),w=.04;
  const v=[[x-dz*w,0,z+dx*w],[x+dz*w,0,z-dx*w],[x+dx*.13,h*.6,z+dz*.13],[x+dx*.35,h,z+dz*.35]];
  const c=new THREE.Color([0x607f45,0x89a65b,0x426535][i%3]);
  for(const j of [0,1,2,1,3,2]){vertices.push(...v[j]);colors.push(c.r,c.g,c.b);}
 }
 const grass=new THREE.BufferGeometry();grass.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));grass.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));grass.computeVertexNormals();
 const groundCover=plan.planting.flatMap(p=>[-.45,0,.45].map(d=>({x:p.x+d*Math.sin(p.yaw),z:p.z+d*Math.cos(p.yaw),y:.015,w:1.2,l:1.2,yaw:p.yaw+d})));
 batch(groundCover,grass,foliage,1);
 // Low broadleaf landscaping clusters are decorative, not physical fences.
 const leaves=[],leafColors=[];
 for(let i=0;i<54;i++){
  const a=i*2.39996,t=(i+.5)/54,r=.5*Math.sin(Math.PI*t),x=r*Math.cos(a),z=r*Math.sin(a),y=.12+t*.66,l=.16,w=.075;
  const v=[[x,y,z],[x+Math.cos(a)*l/2-Math.sin(a)*w,y+.045,z+Math.sin(a)*l/2+Math.cos(a)*w],[x+Math.cos(a)*l,y+.07,z+Math.sin(a)*l],[x+Math.cos(a)*l/2+Math.sin(a)*w,y+.045,z+Math.sin(a)*l/2-Math.cos(a)*w]];
  const c=new THREE.Color([0x456d36,0x6b8a46,0x89a05b][i%3]);for(const j of [0,1,2,0,2,3]){leaves.push(...v[j]);leafColors.push(c.r,c.g,c.b);}
 }
 const shrub=new THREE.BufferGeometry();shrub.setAttribute('position',new THREE.Float32BufferAttribute(leaves,3));shrub.setAttribute('color',new THREE.Float32BufferAttribute(leafColors,3));shrub.computeVertexNormals();
 batch(plan.planting.filter(p=>p.shrub).map(p=>({...p,y:.025,w:1.25,l:1.25})),shrub,foliage,1);
 // Deterministic block-specific furniture, batched by material and shape.
 const furniture=plan.planting.filter((p,i)=>i%2===0).map((p,i)=>({...p,kind:Math.abs(Math.floor(p.x/37)*17+Math.floor(p.z/41)*31+i)%5}));
 const dark=new THREE.MeshLambertMaterial({color:0x39434a}),blue=new THREE.MeshLambertMaterial({color:0x315a80}),silver=new THREE.MeshLambertMaterial({color:0x9b9d94}),yellow=new THREE.MeshLambertMaterial({color:0xc9a85c});
 const prop=(kind,g,mat,y,w,l)=>batch(furniture.filter(p=>p.kind===kind).map(p=>({...p,y,w,l})),g,mat,1);
 prop(0,new THREE.CylinderGeometry(.025,.045,3.8,8),dark,1.9,1,1);
 prop(0,new THREE.BoxGeometry(.42,.13,.22),silver,3.8,1,1);
 prop(1,new THREE.BoxGeometry(.55,.82,.45),blue,.41,1,1);
 prop(1,new THREE.BoxGeometry(.59,.09,.49),silver,.85,1,1);
 prop(2,new THREE.CylinderGeometry(.26,.23,.78,12),dark,.39,1,1);
 prop(2,new THREE.CylinderGeometry(.29,.29,.07,12),silver,.80,1,1);
 prop(3,new THREE.CylinderGeometry(.035,.035,2.2,8),silver,1.1,1,1);
 prop(3,new THREE.BoxGeometry(.45,.45,.06),yellow,2.15,1,1);
 prop(4,new THREE.BoxGeometry(1.2,.12,.42),dark,.48,1,1);
 prop(4,new THREE.BoxGeometry(.85,.44,.12),silver,.22,1,1);
 const wear=plan.paving.filter((p,i)=>Math.abs(Math.floor(p.x/80)*13+Math.floor(p.z/80)*7+i)%11===0).map((p,i)=>({...p,y:.145,w:.12+(i%4)*.08,l:.22+(i%5)*.15,yaw:p.yaw+i*.7}));batch(wear,new THREE.BoxGeometry(1,.002,1),new THREE.MeshLambertMaterial({color:0x77766c,transparent:true,opacity:.35,depthWrite:false}),1);
 // Original fictional street art on freestanding neighborhood art panels.
 const themes=[{words:['TIDE','SUN CLUB','COAST'],colors:['#ffb15e','#2d8394','#f6e3a1']},{words:['NIGHT SHIFT','METRO','ECHO'],colors:['#a88ce0','#e86e8b','#243447']},{words:['PALM','LOW TIDE','BAY'],colors:['#78bfa2','#f4ce73','#e88969']}];
 const art=plan.planting.filter((p,i)=>i%19===0&&!furniture.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<1.2)).slice(0,24);
 const artMaterials=themes.flatMap((theme,j)=>theme.words.map((word,k)=>{const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');x.fillStyle=theme.colors[2];x.fillRect(0,0,512,256);for(let i=0;i<18;i++){x.fillStyle=theme.colors[i%3];x.beginPath();x.arc((i*137+k*43)%512,(i*79+j*23)%256,18+i%5*9,0,Math.PI*2);x.fill();}x.save();x.translate(256,130);x.rotate(-.09);x.font='900 60px sans-serif';x.textAlign='center';x.lineWidth=9;x.strokeStyle='#253038';x.strokeText(word,0,0,470);x.fillStyle='#fff0c7';x.fillText(word,0,0,470);x.restore();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshLambertMaterial({map:t,side:THREE.DoubleSide});}));
 for(let i=0;i<artMaterials.length;i++){const group=art.filter(p=>Math.abs(Math.floor(p.x/90)*17+Math.floor(p.z/90)*31)%artMaterials.length===i);batch(group.map(p=>({...p,y:1.15,w:1,l:1})),new THREE.PlaneGeometry(1.8,1.1),artMaterials[i],1);}
 batch(art.flatMap(p=>[-.75,.75].map(d=>({...p,x:p.x+Math.cos(p.yaw)*d,z:p.z-Math.sin(p.yaw)*d,y:.65,w:1,l:1}))),new THREE.CylinderGeometry(.035,.035,1.3,8),dark,1);
 const kiosks=plan.planting.filter((p,i)=>i%23===5&&!art.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<2)&&!furniture.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<1.5));
 batch(kiosks.map(p=>({...p,y:.55,w:1,l:1})),new THREE.BoxGeometry(.7,1.1,.55),blue,1);
 batch(kiosks.map(p=>({...p,y:1.14,w:1,l:1})),new THREE.BoxGeometry(.84,.12,.65),yellow,1);
 return {report:{...plan.report,streetArt:art.length,kiosks:kiosks.length,wear:wear.length,furniture:furniture.length},valid:plan.valid};
}
