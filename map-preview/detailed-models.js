import * as THREE from 'three';
import {gait,VEHICLE_PROFILES} from './model-motion.js';
const standard=c=>new THREE.MeshStandardMaterial({color:c,roughness:.78});
const mesh=(g,m,parent,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;};
const pivot=(parent,x,y,z)=>{const p=new THREE.Group();p.position.set(x,y,z);parent.add(p);return p;};
const shape=(w,h,d)=>{const g=new THREE.SphereGeometry(1,28,20);g.scale(w,h,d);return g;};
export function createCharacter(style=0){
 const root=new THREE.Group(),body=pivot(root,0,0,0);
 const shirts=[0x286a72,0xd27758,0xe8d5b9,0x66744e,0x684b73,0x365c9b,0xe3b55d,0x4a4d56,0xbb7c99,0x43775f,0x9a6755,0xc5cbd2],skins=[0xb78262,0xe0ae8c,0x8e6048,0x624333],hair=[0x352820,0x241e1b,0x634631,0x8a663c];
 const shirt=standard(shirts[style%shirts.length]),pants=standard([0x35434e,0x776956,0x4e585b,0x434254][style%4]),skin=standard(skins[style%4]),hairMat=standard(hair[style%4]),sole=standard(0x343536),shoe=standard(style%3===0?0xe3dbcb:0x555d65),eye=standard(0x352e2d);
 shirt.userData.cloth=true;pants.userData.cloth=true;
 skin.roughness=.66;
 // Tapered garment, collar, head and separate shoe silhouettes.
 mesh(new THREE.CylinderGeometry(.205,.16,.48,12),shirt,body,0,1.25,0).scale.z=.70;
 mesh(shape(.188,.13,.115),pants,body,0,.96,0);
 mesh(new THREE.CylinderGeometry(.072,.083,.13,12),skin,body,0,1.54,0);
 mesh(shape(.139,.178,.127),skin,body,0,1.7,0);
 const cap=mesh(new THREE.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI*.59),hairMat,body,0,1.735,.009);cap.scale.set(.145,.153,.137);
 for(const x of [-.134,.134])mesh(shape(.027,.044,.026),skin,body,x,1.69,0);
 for(const x of [-.052,.052])mesh(shape(.018,.009,.008),eye,body,x,1.715,-.118);
 mesh(shape(.027,.033,.025),skin,body,0,1.674,-.125);
 const lip=standard(0x80554b);
 mesh(shape(.036,.006,.006),lip,body,0,1.63,-.119);
 for(const x of [-.052,.052])mesh(shape(.027,.006,.009),hairMat,body,x,1.735,-.119);
 const seam=standard(0x203a3c);
 mesh(new THREE.TorusGeometry(.076,.008,8,32),seam,body,0,1.49,0).rotation.x=Math.PI/2;
 mesh(new THREE.BoxGeometry(.09,.115,.012),shirt,body,.10,1.27,-.142);
 mesh(new THREE.BoxGeometry(.095,.08,.035),standard(0xe2dfd1),body,0,1.45,-.128);
 const hips=[],knees=[],shoulders=[],elbows=[];
 for(const sign of [-1,1]){
  const hip=pivot(body,sign*.11,.95,0),knee=pivot(hip,0,-.40,0);hips.push(hip);knees.push(knee);
  mesh(new THREE.CapsuleGeometry(.09,.24,4,10),pants,hip,0,-.20,0);
  mesh(new THREE.CapsuleGeometry(.075,.25,4,10),pants,knee,0,-.20,0);
  mesh(shape(.095,.065,.16),shoe,knee,0,-.435,-.055);
  mesh(new THREE.BoxGeometry(.16,.035,.27),sole,knee,0,-.475,-.05);
  const shoulder=pivot(body,sign*.235,1.43,0),elbow=pivot(shoulder,0,-.28,0);shoulders.push(shoulder);elbows.push(elbow);
  shoulder.rotation.z=sign*.08;
  mesh(new THREE.CapsuleGeometry(.077,.145,4,10),shirt,shoulder,0,-.09,0);
  mesh(new THREE.CapsuleGeometry(.056,.10,4,10),skin,shoulder,0,-.225,0);
  mesh(new THREE.CapsuleGeometry(.053,.16,4,10),skin,elbow,0,-.13,0);
  mesh(shape(.055,.078,.041),skin,elbow,0,-.265,0);
 }
 return {root,animate(phase,amount){const g=gait(phase,amount);body.position.y=g.bob;for(let i=0;i<2;i++){hips[i].rotation.x=g.hip[i];knees[i].rotation.x=g.knee[i];shoulders[i].rotation.x=g.arm[i];elbows[i].rotation.x=-g.elbow[i];}},parts:root.getObjectsByProperty('isMesh',true).length};
}
const vehicleMaps=new Map();
function vehicleMap(kind){
 if(vehicleMaps.has(kind))return vehicleMaps.get(kind);
 const n=128,data=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=230;const noise=((Math.imul(x+17,73856093)^Math.imul(y+31,19349663))>>>0)%13;
 if(kind==='paint')v=224+20*Math.sin(y/n*Math.PI)-noise*.5;
 if(kind==='glass')v=135+90*(1-y/n)+18*Math.sin((x+y)/n*Math.PI);
 if(kind==='rubber')v=145+noise*3-((x+Math.floor(y/8)*4)%16<3?65:0)-(y%16<2?25:0);
 if(kind==='lamp')v=210+noise-((x%8<2||y%16<2)?65:0);
 if(kind==='metal')v=210+noise-((x%4===0)?25:0);
 const i=(y*n+x)*4;data[i]=data[i+1]=data[i+2]=Math.max(0,Math.min(255,v));data[i+3]=255;}
 const t=new THREE.DataTexture(data,n,n);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;vehicleMaps.set(kind,t);return t;
}
function vehicleUV(g){const p=g.attributes.position,uv=[];for(let i=0;i<p.count;i++)uv.push((p.getZ(i)+2.5)/5,(p.getY(i)+.1)/1.8);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return g;}
export function shell(profile){
 const v=[],indices=[],rings=profile.rings;
 // Rounded 24-point cross sections along interpolated original body profiles.
 const S=20;
 const sections=[];
 for(let k=0;k<rings.length-1;k++){
  const a=rings[k],b=rings[k+1];
  for(let j=0;j<2;j++){const t=j/2;sections.push(a.map((v,i)=>THREE.MathUtils.lerp(v,b[i],t)));}
 }
 sections.push(rings.at(-1));
 for(const [z,top,low,w] of sections){
  for(let j=0;j<S;j++){const t=2*Math.PI*j/S,co=Math.cos(t),si=Math.sin(t);
   const x=w*Math.sign(co)*Math.pow(Math.abs(co),.42);
   let bottom=low;if(Math.abs(z-1.23)<.35||Math.abs(z+1.23)<.35)bottom+=.16*Math.max(0,Math.abs(co)-.72)/.28;
   const y=(top+bottom)/2+(top-bottom)/2*Math.sign(si)*Math.pow(Math.abs(si),.55);v.push(x,y,z);
  }
 }
 for(let i=1;i<sections.length;i++)for(let j=0;j<S;j++){const a=(i-1)*S+j,b=(i-1)*S+(j+1)%S,c=i*S+j,d=i*S+(j+1)%S;indices.push(a,c,b,b,c,d);}
 for(const k of [0,(sections.length-1)*S])for(let j=1;j<S-1;j++)indices.push(k,k+j,k+j+1);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(indices);g.computeVertexNormals();return vehicleUV(g);
}

export function cabin(profile){
 const p=profile.cabin,v=[],i=[];
 for(const [z,y,w] of p)v.push(-w,y,z,w,y,z);
 for(let j=0;j<p.length-1;j++){const a=j*2;i.push(a,a+1,a+2,a+1,a+3,a+2);}
 // Side polygons close the glass greenhouse against the body.
 for(const side of [0,1])for(let j=1;j<p.length-1;j++)i.push(side,j*2+side,(j+1)*2+side);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(i);g.computeVertexNormals();return vehicleUV(g);
}
export function createVehicle(style=0,color=0x337d87){
 const profile=VEHICLE_PROFILES[style%VEHICLE_PROFILES.length],root=new THREE.Group();
 const body=new THREE.MeshPhongMaterial({color,shininess:56,specular:0xb6b3a2,side:THREE.DoubleSide}),glass=new THREE.MeshPhongMaterial({color:0x30485d,shininess:80,specular:0x9eaebd,side:THREE.DoubleSide}),rubber=standard(0x242728),trim=new THREE.MeshStandardMaterial({color:0xbfc6c6,metalness:.66,roughness:.35}),front=standard(0xf5e4c2),rear=standard(0xba3433),black=standard(0x263137);
 body.map=vehicleMap('paint');glass.map=vehicleMap('glass');rubber.map=vehicleMap('rubber');trim.map=vehicleMap('metal');front.map=rear.map=vehicleMap('lamp');
 const bodyShell=mesh(shell(profile),body,root),originalPaint=body.color.clone();mesh(cabin(profile.open?{cabin:profile.cabin.slice(0,2)}:profile),glass,root);
 const [a,b]=profile.cabin.slice(1,3);
 if(!profile.open)mesh(new THREE.BoxGeometry(Math.min(a[2],b[2])*1.9,.055,Math.abs(b[0]-a[0])),body,root,0,(a[1]+b[1])/2+.014,(a[0]+b[0])/2);
 const box=(w,h,d,m,x,y,z)=>mesh(new THREE.BoxGeometry(w,h,d),m,root,x,y,z);
 if(profile.open){
  for(const x of [-.32,.32]){box(.45,.14,.46,black,x,.88,.13);const seat=box(.43,.37,.14,black,x,1.04,.36);seat.rotation.x=-.12;box(.25,.12,.12,black,x,1.27,.38);}
  box(1.26,.10,.28,black,0,.89,-.61);box(1.24,.045,.05,trim,0,1.255,-.42);box(1.30,.08,.12,black,0,.9,.82);
 }
 box(1.35,.13,.06,black,0,.56,-2);box(.5,.13,.055,trim,0,.59,2);
 for(const x of [-.56,.56]){box(.34,.12,.08,front,x,.70,-1.98);box(.30,.12,.08,rear,x,.72,1.98);}
 for(const sign of [-1,1]){
  box(.15,.11,.23,body,sign*.90,1.05,-.47);
  box(.025,.045,.19,trim,sign*.852,.78,.14);
  box(.025,.045,.19,trim,sign*.852,.78,.87);
 }
 // Original brand-neutral grille, lamp lenses, windshield trim and visible panel seams.
 for(let i=0;i<8;i++)box(.11,.075,.07,trim,-.48+i*.137,.57,-2.025);
 for(const x of [-.56,.56]){
  box(.25,.055,.035,new THREE.MeshStandardMaterial({color:0xffefcf,emissive:0xffe1af,emissiveIntensity:.3}),x,.73,-2.035);
  box(.24,.05,.04,new THREE.MeshStandardMaterial({color:0xba3433,emissive:0xb81b17,emissiveIntensity:.24}),x,.73,2.025);
 }
 for(const sign of [-1,1]){
  box(.015,.33,.015,black,sign*.855,.66,-.1);
  box(.015,.33,.015,black,sign*.855,.66,.85);
  box(.02,.025,2.2,black,sign*.854,.51,.03);
 }
 const wheels=[];
 for(const x of [-.83,.83])for(const z of [-1.23,1.23]){
  const steering=pivot(root,x,.34,z),wheel=pivot(steering,0,0,0);wheels.push({steering,wheel,front:z<0});
  const tire=new THREE.CylinderGeometry(.33,.33,.21,16);tire.rotateZ(Math.PI/2);mesh(tire,rubber,wheel);
  const rim=new THREE.CylinderGeometry(.22,.22,.224,12);rim.rotateZ(Math.PI/2);mesh(rim,trim,wheel);
  const hub=new THREE.CylinderGeometry(.085,.085,.232,12);hub.rotateZ(Math.PI/2);mesh(hub,black,wheel);
  for(let i=0;i<5;i++){const spoke=mesh(new THREE.BoxGeometry(.24,.042,.145),black,wheel);spoke.rotation.x=i*Math.PI/5;}
 }
 let spin=0;
 return {root,profile:profile.name,setDamage(amount){const d=Math.max(0,Math.min(1,amount||0));body.color.copy(originalPaint).multiplyScalar(1-d*.32);if(bodyShell?.scale){bodyShell.scale.z=1-d*.035;bodyShell.scale.y=1-d*.045;}},animate(distance,steer){spin-=distance/.33;for(const w of wheels){w.wheel.rotation.x=spin;w.steering.rotation.y=w.front?steer*.38:0;}},parts:root.getObjectsByProperty('isMesh',true).length};
}
