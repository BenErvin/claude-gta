import * as THREE from 'three';
import {gait} from './model-motion.js';
import {WARDROBE,rigSpec} from './retro-wardrobe.js';
const cache=new Map();
// Asset-backed character support: imported meshes must be original or licensed.
let importedFactory=null;
export function registerCharacterAssetFactory(factory){if(typeof factory!=='function')throw new TypeError('Expected character asset factory');importedFactory=factory;}

function atlas(style){
 const [,shirt,pants,skin,hair,pattern]=WARDROBE[style],c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
 const fill=(r,col)=>{x.fillStyle=col;x.fillRect(...r);};
 // Each tile is painted specifically for this original mesh, with seam shading.
 fill([0,0,128,128],shirt);fill([128,0,64,128],pants);fill([192,0,64,64],skin);fill([192,64,64,64],hair);fill([0,128,128,128],skin);fill([128,128,64,64],'#655950');fill([192,128,64,64],shirt);fill([128,192,64,64],skin);fill([192,192,64,64],'#343638');
 for(let j=0;j<128;j++){x.fillStyle='rgba(255,255,255,'+(.025+.045*Math.sin(j*.17)**2)+')';x.fillRect(0,j,128,1);x.fillRect(128,j,64,1);}
 if(pattern==='stripe'||pattern==='check'){x.fillStyle='#ffffff26';for(let j=4;j<128;j+=13)x.fillRect(0,j,128,3);if(pattern==='check')for(let j=0;j<128;j+=16)x.fillRect(j,0,3,128);}
 if(pattern==='leaf'){x.strokeStyle='#1f394455';x.lineWidth=1.7;for(let j=12;j<130;j+=27)for(let k=8;k<128;k+=24){x.save();x.translate(k,j);x.rotate((j+k)*.11);x.beginPath();x.moveTo(0,-9);x.lineTo(0,9);for(let p=-7;p<7;p+=4){x.moveTo(0,p);x.quadraticCurveTo(-7,p-5,-9,p-2);x.moveTo(0,p);x.quadraticCurveTo(7,p-5,9,p-2);}x.stroke();x.restore();}}
 // Front placket and original collar, belt and denim seams.
 x.fillStyle='#00000035';x.fillRect(62,18,4,107);x.fillRect(128,0,64,7);x.fillRect(159,8,2,120);x.fillRect(130,8,2,120);x.fillRect(188,8,2,120);
 x.fillStyle='#ffffff40';for(let y=31;y<122;y+=17){x.beginPath();x.arc(65,y,1.4,0,Math.PI*2);x.fill();}
 x.fillStyle=skin;x.beginPath();x.moveTo(48,0);x.lineTo(80,0);x.lineTo(65,30);x.closePath();x.fill();
 x.fillStyle='#ffffff45';x.beginPath();x.moveTo(43,0);x.lineTo(48,4);x.lineTo(57,27);x.lineTo(46,20);x.closePath();x.fill();x.beginPath();x.moveTo(85,0);x.lineTo(80,4);x.lineTo(71,27);x.lineTo(82,20);x.closePath();x.fill();
 // Original face painted on the front of the cylindrical head tile.
 const face=x.createLinearGradient(0,128,0,256);face.addColorStop(0,'#00000022');face.addColorStop(.5,'#ffffff12');face.addColorStop(1,'#00000035');x.fillStyle=face;x.fillRect(0,128,128,128);
 x.fillStyle=hair;x.fillRect(0,128,128,25);x.fillRect(0,148,33,43);x.fillRect(95,148,33,43);
 x.fillStyle='#4a332b';x.fillRect(43,176,15,3);x.fillRect(70,176,15,3);
 x.fillStyle='#f2e8d7';x.fillRect(45,184,12,4);x.fillRect(71,184,12,4);
 x.fillStyle='#473c36';x.fillRect(50,184,4,4);x.fillRect(74,184,4,4);
 x.fillStyle='#00000026';x.fillRect(63,187,4,13);x.fillRect(60,201,9,3);x.fillRect(54,216,20,3);
 x.fillStyle='#855d50';x.fillRect(57,212,14,2);
 if(style%5===4){x.fillStyle='#3528204d';x.fillRect(39,210,50,13);}
 x.fillStyle='#ffffff3a';x.fillRect(128,177,64,4);x.fillRect(135,140,48,3);x.fillRect(135,149,48,3);
 // Baked cloth weave, irregular folds and facial shading, original artwork.
 let seed=style+47;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 const im=x.getImageData(0,0,256,256);for(let y=0;y<256;y++)for(let u=0;u<256;u++){const i=(y*256+u)*4;const cloth=y<128&&u<192;const n=(rand()-.5)*(cloth?22:8)+(cloth?5*Math.sin(u*1.7+y*.45):0);for(let k=0;k<3;k++)im.data[i+k]+=n;}x.putImageData(im,0,0);
 function shade(cx,cy,rx,ry,color){x.save();x.translate(cx,cy);x.scale(rx,ry);const g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(1,'#00000000');x.fillStyle=g;x.fillRect(-1,-1,2,2);x.restore();}
 for(const u of [141,177]){shade(u,46,12,38,'#ffffff38');shade(u,80,13,9,'#00000045');shade(u,91,12,5,'#ffffff30');}
 for(const u of [22,104]){shade(u,68,13,48,'#00000038');shade(u+5,91,7,28,'#ffffff30');}
 shade(48,198,13,14,'#75432d55');shade(80,198,13,14,'#75432d55');shade(64,230,24,12,'#65433155');shade(64,193,5,12,'#ffffff50');
 x.fillStyle='#49372c';for(const u of [50,76]){x.beginPath();x.ellipse(u,184,7,2.4,0,0,Math.PI*2);x.fill();x.fillStyle='#d9c9ae';x.beginPath();x.ellipse(u,185,5,1.4,0,0,Math.PI*2);x.fill();x.fillStyle='#49372c';x.fillRect(u-1,183,3,4);}
 x.strokeStyle='#ffffff50';x.lineWidth=1.3;for(let y=139;y<168;y+=5){x.beginPath();x.moveTo(138,y);x.lineTo(181,y+3);x.stroke();}
 // Original directional hair strands and garment pocket stitching.
 x.strokeStyle='#ffffff24';x.lineWidth=.7;for(let j=194;j<255;j+=3){x.beginPath();x.moveTo(j,65);x.quadraticCurveTo(j-5,88,j+2,126);x.stroke();}
 x.strokeStyle='#00000045';x.lineWidth=1;for(const u of [134,166]){x.beginPath();x.moveTo(u,12);x.quadraticCurveTo(u+10,30,u+22,12);x.stroke();}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;return t;
}
function geometry(style){
 const {height:H,width:W}=rigSpec(style),p=[],uv=[],indices=[],si=[],sw=[];
 const tiles={shirt:[0,0,128,128],pants:[128,0,64,128],skin:[192,0,64,64],hair:[192,64,64,64],face:[0,128,128,128],shoe:[128,128,64,64],sleeve:[192,128,64,64],hand:[128,192,64,64],sole:[192,192,64,64]};
 // Ring is [x,y,z,halfWidth,halfDepth,boneA,boneB,blend].
 function tube(rings,tile,N=10,caps=true,head=false){
  const start=p.length/3,[tx,ty,tw,th]=tiles[tile];
  for(let k=0;k<rings.length;k++){
   const [cx,y,cz,rx,rz,a,b=a,t=0]=rings[k];
   for(let j=0;j<=N;j++){
    const angle=-Math.PI+j*2*Math.PI/N,co=Math.cos(angle),sn=Math.sin(angle);
    let z=cz-rz*co;if(tile==='hair'){z+=.012*Math.sin(angle*3+style)*Math.sin(k*Math.PI/(rings.length-1));}if(head){const front=Math.max(0,co),a=Math.abs(sn);const nose=Math.exp(-((y-1.675)**2)/.00065);z-=.043*nose*front**24;z+=.015*Math.exp(-((y-1.715)**2)/.00035)*Math.exp(-((a-.38)**2)/.035)*front;z-=.009*Math.exp(-((y-1.605)**2)/.0003)*front**8;}
    p.push((cx+rx*sn)*W,(head?1.53+(y-1.53)*.94:y)*H,z*W);uv.push((tx+1+(tw-2)*j/N)/256,1-(ty+1+(th-2)*(1-k/(rings.length-1)))/256);si.push(a,b,0,0);sw.push(1-t,t,0,0);
   }
  }
  for(let k=1;k<rings.length;k++)for(let j=0;j<N;j++){const a=start+(k-1)*(N+1)+j,b=a+1,c=a+N+1,d=c+1;indices.push(a,c,b,b,c,d);}
  if(caps)for(let j=1;j<N-1;j++){const a=start,b=start+(rings.length-1)*(N+1);indices.push(a,a+j,a+j+1,b,b+j+1,b+j);}
 }
 // Broad continuous torso silhouette, collar and trousers, not disconnected spheres.
 tube([[0,.88,0,.16,.105,0],[0,.96,0,.195,.12,0],[0,1.10,0,.182,.12,0],[0,1.30,0,.215,.135,0],[0,1.43,0,.205,.125,0],[0,1.49,0,.14,.09,0]],'shirt',20);
 tube([[0,.79,0,.15,.095,0],[0,.87,0,.193,.117,0],[0,.97,0,.183,.112,0]],'pants',12);
 tube([[0,1.46,0,.065,.064,0],[0,1.55,0,.067,.065,0]],'skin',16);
 tube([[0,1.53,-.006,.075,.080,0],[0,1.575,-.008,.105,.095,0],[0,1.62,-.005,.102,.103,0],[0,1.68,0,.105,.108,0],[0,1.735,.004,.104,.106,0],[0,1.79,.01,.108,.103,0],[0,1.82,.012,.065,.075,0]],'face',24,true,true);
 tube([[0,1.75,.015,.108,.109,0],[0,1.80,.014,.100,.098,0],[0,1.84,.014,.075,.077,0],[0,1.85,.014,.018,.021,0]],'hair',12);
 // Separate ear geometry, anatomically positioned and integrated with the head.
 for(const sign of [-1,1])tube([[sign*.101,1.615,.006,.014,.021,0],[sign*.111,1.65,.006,.023,.027,0],[sign*.105,1.69,.008,.015,.020,0]],'skin',8);
 for(let i=0;i<2;i++){
  const sign=i===0?-1:1,hip=1+i*4,knee=hip+1,shoulder=hip+2,elbow=hip+3,leg=sign*.105;
  tube([[leg,.105,0,.077,.082,knee],[leg,.23,0,.081,.086,knee],[leg,.45,0,.083,.087,knee],[leg,.52,0,.085,.087,hip,knee,.5],[leg,.59,0,.092,.098,hip],[leg,.76,0,.104,.114,hip],[leg,.90,0,.105,.111,hip]],'pants',16);
  tube([[leg,.025,-.045,.089,.147,knee],[leg,.065,-.048,.092,.151,knee],[leg,.13,-.024,.077,.118,knee],[leg,.16,.008,.070,.071,knee]],'shoe',16);
  const arm=sign*.25,low=sign*.275;
  tube([[low,1.20,0,.075,.072,shoulder],[arm,1.32,0,.085,.082,shoulder],[sign*.215,1.43,0,.095,.09,shoulder],[sign*.213,1.46,0,.07,.07,shoulder]],'sleeve',16);
  tube([[low,.91,0,.047,.047,elbow],[low,1.04,0,.054,.059,elbow],[low,1.13,0,.061,.062,shoulder,elbow,.5],[low,1.21,0,.067,.067,shoulder]],'skin',10);
  tube([[low,.80,-.008,.039,.040,elbow],[low,.85,-.008,.054,.043,elbow],[low,.93,0,.046,.041,elbow]],'hand',8);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export function createRetroCharacter(style=0){
 const spec=rigSpec(style);style=spec.style;
 if(importedFactory){const model=importedFactory(style,spec);if(!model?.root?.isObject3D||typeof model.animate!=='function')throw new Error('Invalid imported character asset');return model;}

 if(!cache.has(style))cache.set(style,{g:geometry(style),mat:new THREE.MeshLambertMaterial({map:atlas(style),side:THREE.DoubleSide})});
 const {g,mat}=cache.get(style),root=new THREE.Group(),mesh=new THREE.SkinnedMesh(g,mat),H=spec.height,W=spec.width;
 const body=new THREE.Bone(),bones=[body];mesh.add(body);const hips=[],knees=[],shoulders=[],elbows=[];
 for(const sign of [-1,1]){
  const hip=new THREE.Bone(),knee=new THREE.Bone(),shoulder=new THREE.Bone(),elbow=new THREE.Bone();
  hip.position.set(sign*.105*W,.88*H,0);knee.position.set(0,-.36*H,0);
  shoulder.position.set(sign*.235*W,1.43*H,0);elbow.position.set(sign*.060*W,-.30*H,0);
  body.add(hip,shoulder);hip.add(knee);shoulder.add(elbow);bones.push(hip,knee,shoulder,elbow);hips.push(hip);knees.push(knee);shoulders.push(shoulder);elbows.push(elbow);
 }
 root.add(mesh);root.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones));mesh.frustumCulled=false;
 return {root,parts:1,triangles:g.index.count/3,bones:bones.length,style,animate(phase,amount){const a=gait(phase,amount);body.position.y=a.bob*.55;body.rotation.y=Math.sin(phase)*amount*.045;body.rotation.z=Math.cos(phase)*amount*.018;for(let i=0;i<2;i++){hips[i].rotation.x=a.hip[i];hips[i].rotation.z=(i?1:-1)*.025*amount; knees[i].rotation.x=a.knee[i];shoulders[i].rotation.x=a.arm[i];shoulders[i].rotation.z=(i?1:-1)*(.07+.025*Math.cos(phase+i*Math.PI)*amount);elbows[i].rotation.x=-a.elbow[i];}}};
}
