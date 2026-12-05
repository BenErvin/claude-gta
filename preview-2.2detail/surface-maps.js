import * as THREE from 'three';
// Original tileable procedural material maps. UVs are measured in world meters.
export function surfaceUV(positions,normals){
 if(positions.length!==normals.length||positions.length%3)throw Error('Invalid surface arrays');
 const uv=new Float32Array(positions.length/3*2);
 for(let i=0,j=0;i<positions.length;i+=3,j+=2){
  const x=positions[i],y=positions[i+1],z=positions[i+2],nx=Math.abs(normals[i]),ny=Math.abs(normals[i+1]),nz=Math.abs(normals[i+2]);
  if(ny>=nx&&ny>=nz){uv[j]=x/3;uv[j+1]=z/3;}else{uv[j]=(nx>nz?z:x)/3;uv[j+1]=y/3;}
 }
 return uv;
}
function hash(x,y,seed){let n=Math.imul(x+seed,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function texture(kind){
 const N=128,data=new Uint8Array(N*N*4),seed={stucco:7,asphalt:13,paver:19,grass:23,sand:29,water:31}[kind];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const r=hash(x,y,seed),r2=hash(x>>2,y>>2,seed+11);
  let c=205+(r-.5)*28+(r2-.5)*16;
  if(kind==='asphalt')c=190+(r-.5)*48+(r2-.5)*23;
  if(kind==='stucco')c=235+(r-.5)*17+(r2-.5)*12;
  if(kind==='paver'){const yy=y%32,xx=(x+(Math.floor(y/32)%2)*16)%32;c=(yy<2||xx<2)?150:220+(r-.5)*18;}
  if(kind==='grass')c=190+(r-.5)*55+(r2-.5)*27;
  if(kind==='sand')c=235+(r-.5)*23+Math.sin(x*2*Math.PI/32+y*2*Math.PI/64)*4;
  if(kind==='water')c=214+Math.sin(x*2*Math.PI/32+y*2*Math.PI/64)*18+Math.cos(y*2*Math.PI/32)*9;
  const i=(y*N+x)*4;data[i]=data[i+1]=data[i+2]=Math.max(0,Math.min(255,Math.round(c)));data[i+3]=255;
 }
 const t=new THREE.DataTexture(data,N,N);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;t.name='Original '+kind;return t;
}
export function applySurfaceMaps(materials,renderer){
 const tex=Object.fromEntries(['stucco','asphalt','paver','grass','sand','water'].map(k=>[k,texture(k)]));
 const mapping={tagged:'stucco',estimate:'stucco',road:'asphalt',path:'paver',park:'grass',beach:'sand',water:'water'};
 const bumps={tagged:.035,estimate:.035,road:.028,path:.018,park:.035,beach:.012,water:.025};
 function apply(enabled){for(const [k,v] of Object.entries(mapping)){const m=materials[k];m.map=enabled?tex[v]:null;m.bumpMap=enabled?tex[v]:null;m.bumpScale=bumps[k];m.needsUpdate=true;}}
 materials.water.roughness=.36;materials.water.metalness=.10;
 apply(true);
 for(const t of Object.values(tex))t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 return {textureCount:Object.keys(tex).length,textureBaseBytes:Object.values(tex).reduce((s,t)=>s+t.image.data.byteLength,0),setEnabled:apply,advanceWater(t){tex.water.offset.set((t*.014)%1,(t*.009)%1);}};
}
