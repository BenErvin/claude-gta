import * as THREE from 'three';
import {RGBELoader} from './vendor/RGBELoader.js';
export async function loadRealism(renderer,scene){
 const root='./realism/',response=await fetch(root+'manifest.json');if(!response.ok)throw Error('Missing realism asset manifest');
 const manifest=await response.json(),files=manifest.files;
 if(manifest.license!=='CC0-1.0'||files.length!==19)throw Error('Incomplete realism asset pack');
 const loader=new THREE.TextureLoader(),sets={};
 for(const key of ['road','wall','paver','grass','sand','cloth']){
  sets[key]={};await Promise.all(['diff','nor_gl','rough'].map(async kind=>{
   const f=files.find(x=>x.file.startsWith(key+'-'+kind+'.'));if(!f)throw Error('Missing '+key+' '+kind);
   const t=await loader.loadAsync(root+f.file);t.colorSpace=kind==='diff'?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());sets[key][kind]=t;
  }));
 }
 const hdr=await new RGBELoader().loadAsync(root+'sky.hdr');hdr.mapping=THREE.EquirectangularReflectionMapping;
 const pmrem=new THREE.PMREMGenerator(renderer);const env=pmrem.fromEquirectangular(hdr);pmrem.dispose();scene.environment=env.texture;scene.environmentIntensity=.7;
 const mapping={ground:'grass',tagged:'wall',estimate:'wall',road:'road',path:'paver',park:'grass',beach:'sand'};
 function apply(materials,enabled){
  for(const [key,kind] of Object.entries(mapping)){
   const m=materials[key],s=sets[kind];m.map=enabled?s.diff:null;m.normalMap=enabled?s.nor_gl:null;m.roughnessMap=enabled?s.rough:null;m.bumpMap=null;m.normalScale.set(.7,.7);m.roughness=1;m.needsUpdate=true;
  }
 }
 function clothes(root){
  root.traverse(o=>{if(o.isMesh&&o.material?.userData?.cloth){const m=o.material,s=sets.cloth;m.normalMap=s.nor_gl;m.roughnessMap=s.rough;m.normalScale.set(.35,.35);m.needsUpdate=true;}});
 }
 function light(mode){scene.background=mode===0?hdr:new THREE.Color(mode===1?0xd6aa8d:0x172a43);scene.backgroundIntensity=mode===0?.65:1;scene.environmentIntensity=[.7,.35,.08][mode];}
 light(0);
 return {apply,clothes,light,report:{source:manifest.provider,scannedMaterials:6,textureFiles:18,hdrSky:1,downloadBytes:manifest.totalBytes}};
}
