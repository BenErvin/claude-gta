import * as THREE from 'three';
import {createTileStore} from './tile-store.js';
const $=id=>document.getElementById(id);
const labels={southBeach:'South Beach',downtown:'Downtown',brickell:'Brickell',port:'PortMiami',bay:'Biscayne Bay'};
async function json(path){const r=await fetch(path);if(!r.ok)throw Error(path+' HTTP '+r.status);return r.json();}
async function main(){
 const index=await json('./data/index.json');
 const store=createTileStore(index,path=>json('./data/'+path),{radius:3,maxCache:64});
 const canvas=$('view'),mini=$('minimap'),ctx=mini.getContext('2d'),scene=new THREE.Scene();
 scene.background=new THREE.Color(0xb8cfda);scene.fog=new THREE.FogExp2(0xb8cfda,.00085);
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
 const camera=new THREE.PerspectiveCamera(55,1,.5,3500),target=new THREE.Vector3();
 const sun=new THREE.DirectionalLight(0xffe5c2,2.6);sun.position.set(-250,500,180);scene.add(sun,new THREE.HemisphereLight(0xe7f6ff,0xb8a88f,1.9));
 const mats={building:new THREE.MeshStandardMaterial({color:0xd8c6ae,roughness:.9}),far:new THREE.MeshStandardMaterial({color:0xaaa9a4,roughness:1}),road:new THREE.MeshStandardMaterial({color:0x636c72,side:THREE.DoubleSide}),path:new THREE.MeshStandardMaterial({color:0xb7b7ae,side:THREE.DoubleSide}),park:new THREE.MeshStandardMaterial({color:0x78986a,side:THREE.DoubleSide}),water:new THREE.MeshStandardMaterial({color:0x5897ad,side:THREE.DoubleSide}),beach:new THREE.MeshStandardMaterial({color:0xdac7a0,side:THREE.DoubleSide})};
 const lineMat=new THREE.LineBasicMaterial({color:0xffc16a}),coastMat=new THREE.LineBasicMaterial({color:0x65e7df});
 const groundMat=new THREE.MeshStandardMaterial({color:0x879da3,roughness:1});
 let content=new THREE.Group();scene.add(content);
 let radius=520,angle=.4,dirty=true,drag=null,lastCell='',current=null,serial=0,frames=0,lastReport=null;
 const keys=new Set();
 function release(group){group.traverse(o=>{if(o.geometry)o.geometry.dispose();});scene.remove(group);}
 function build(data){
  const next=new THREE.Group(),batches=new Map(),bridge=[],coast=[];
  const report={features:data.features.length,nearBuildings:0,farBuildings:0,roads:0,lines:0,activeTiles:data.keys.length};
  function batch(key,g){const n=g.index?g.toNonIndexed():g;if(!n.attributes.normal)n.computeVertexNormals();if(!batches.has(key))batches.set(key,{p:[],n:[]});const a=batches.get(key);const p=n.attributes.position.array,no=n.attributes.normal.array;for(let i=0;i<p.length;i++){if(!Number.isFinite(p[i])||!Number.isFinite(no[i]))throw Error('Nonfinite geometry');a.p.push(p[i]);a.n.push(no[i]);}if(n!==g)n.dispose();g.dispose();}
  function shape(f,height=0){const p=f.points.slice(0,-1).map(([x,z])=>new THREE.Vector2(x,-z));const s=new THREE.Shape(p);const g=height?new THREE.ExtrudeGeometry(s,{depth:height,bevelEnabled:false,steps:1,curveSegments:1}):new THREE.ShapeGeometry(s);g.rotateX(-Math.PI/2);return g;}
  function road(f){const arr=[],w=f.width/2;for(let i=1;i<f.points.length;i++){const [x,z]=f.points[i-1],[a,b]=f.points[i],dx=a-x,dz=b-z,l=Math.hypot(dx,dz);if(l<.001)continue;const nx=-dz*w/l,nz=dx*w/l;arr.push(x+nx,.06,z+nz,x-nx,.06,z-nz,a+nx,.06,b+nz,a+nx,.06,b+nz,x-nx,.06,z-nz,a-nx,.06,b-nz);}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));g.computeVertexNormals();return g;}
  function line(f,a){for(let i=1;i<f.points.length;i++)a.push(f.points[i-1][0],.25,f.points[i-1][1],f.points[i][0],.25,f.points[i][1]);}
  try{
   for(const k of data.keys){const [x,z]=k.split(',').map(Number),s=index.tileSize,g=new THREE.Mesh(new THREE.PlaneGeometry(s,s),groundMat);g.rotation.x=-Math.PI/2;g.position.set((x+.5)*s,-.15,(z+.5)*s);next.add(g);}
   for(const f of data.features){
    const b=f.bounds,mx=(b.minX+b.maxX)/2,mz=(b.minZ+b.maxZ)/2,near=Math.hypot(mx-data.center.x,mz-data.center.z)<440;
    if(f.type==='building'){if(near){batch('building',shape(f,f.height));report.nearBuildings++;}else{const g=new THREE.BoxGeometry(Math.max(.5,b.maxX-b.minX),f.height,Math.max(.5,b.maxZ-b.minZ));g.translate(mx,f.height/2,mz);batch('far',g);report.farBuildings++;}}
    else if(f.type==='road'){if(f.bridge||f.tunnel||f.layer){line(f,bridge);report.lines++;}else{batch(['footway','path','cycleway','steps','pedestrian'].includes(f.class)?'path':'road',road(f));report.roads++;}}
    else if(f.type==='coastline'){line(f,coast);report.lines++;}
    else if(['park','water','beach'].includes(f.type)){const g=shape(f);g.translate(0,.015,0);batch(f.type,g);}
   }
   for(const [key,a] of batches){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(a.n,3));g.computeBoundingSphere();next.add(new THREE.Mesh(g,mats[key]));}
   for(const [a,m] of [[bridge,lineMat],[coast,coastMat]]){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));next.add(new THREE.LineSegments(g,m));}
  }catch(e){release(next);throw e;}
  release(content);content=next;scene.add(content);return report;
 }
 function drawMini(){const b=index.targetExtent,s=Math.min(184/(b.maxX-b.minX),184/(b.maxZ-b.minZ)),x=v=>8+(v-b.minX)*s,z=v=>8+(v-b.minZ)*s;ctx.clearRect(0,0,200,200);ctx.fillStyle='#748e88';for(const k of Object.keys(index.tiles)){const [a,c]=k.split(',').map(Number);ctx.fillRect(x(a*index.tileSize),z(c*index.tileSize),index.tileSize*s,index.tileSize*s);}ctx.fillStyle='#f2bd7b';ctx.beginPath();ctx.arc(x(target.x),z(target.z),3.5,0,Math.PI*2);ctx.fill();}
 async function refresh(force=false){
  const cell=Math.floor(target.x/index.tileSize)+','+Math.floor(target.z/index.tileSize);
  if(!force&&cell===lastCell)return;lastCell=cell;const seq=++serial;
  $('status').textContent='Loading local tiles…';
  try{const data=await store.update(target.x,target.z);if(!data||seq!==serial)return;lastReport=build(data);current=data;const st=store.stats();$('status').textContent=lastReport.features.toLocaleString()+' local features · '+lastReport.activeTiles+' active tiles · '+st.cached+'/'+st.maxCache+' cached · '+lastReport.nearBuildings+' detailed / '+lastReport.farBuildings+' distant buildings';$('error').textContent='';dirty=true;}catch(e){if(seq===serial){$('error').textContent=e.message;lastCell='';console.error(e);}}
 }
 async function district(name){const b=index.districts[name].extent;target.set((b.minX+b.maxX)/2,0,(b.minZ+b.maxZ)/2);dirty=true;await refresh(true);}
 for(const name of Object.keys(index.districts)){const btn=document.createElement('button');btn.textContent=labels[name]||name;btn.dataset.district=name;btn.onclick=()=>district(name);$('districts').append(btn);}
 function zoom(f){radius=Math.max(100,Math.min(850,radius*f));dirty=true;}
 $('zoomIn').onclick=()=>zoom(.8);$('zoomOut').onclick=()=>zoom(1.25);
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001));},{passive:false});
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};
 canvas.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag[0],dz=e.clientY-drag[1],v=radius*.002;target.x-=v*(dx*Math.cos(angle)+dz*Math.sin(angle));target.z+=v*(dx*Math.sin(angle)-dz*Math.cos(angle));drag=[e.clientX,e.clientY];dirty=true;};
 canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};
 window.addEventListener('keydown',e=>{if(['w','a','s','d'].includes(e.key.toLowerCase()))keys.add(e.key.toLowerCase());});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
 function size(){renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);camera.aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);camera.updateProjectionMatrix();dirty=true;}new ResizeObserver(size).observe(canvas);size();
 await district('southBeach');
 let last=performance.now();
 function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(keys.size){const dx=(keys.has('d')?1:0)-(keys.has('a')?1:0),dz=(keys.has('s')?1:0)-(keys.has('w')?1:0);target.x+=(dx*Math.cos(angle)+dz*Math.sin(angle))*dt*radius*.6;target.z+=(-dx*Math.sin(angle)+dz*Math.cos(angle))*dt*radius*.6;dirty=true;}
 if(dirty){const b=index.targetExtent;target.x=THREE.MathUtils.clamp(target.x,b.minX,b.maxX);target.z=THREE.MathUtils.clamp(target.z,b.minZ,b.maxZ);const cell=Math.floor(target.x/index.tileSize)+','+Math.floor(target.z/index.tileSize);if(cell!==lastCell)refresh();camera.position.set(target.x+Math.sin(angle)*radius*.62,radius*.78,target.z+Math.cos(angle)*radius*.62);camera.lookAt(target);renderer.render(scene,camera);drawMini();frames++;dirty=false;}
 requestAnimationFrame(frame);}
 window.__metro={district,stats:()=>({...store.stats(),...lastReport,frames,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,unique:current?new Set(current.features.map(f=>f.id)).size:0}),index:()=>({districts:Object.keys(index.districts),features:index.uniqueFeatures})};requestAnimationFrame(frame);
}
main().catch(e=>{$('error').textContent=e.message;$('status').textContent='Metro preview failed';console.error(e);});
