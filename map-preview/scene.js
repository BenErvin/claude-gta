import * as THREE from 'three';
const $=id=>document.getElementById(id);
const canvas=$('view'),status=$('status');
async function main(){
 const res=await fetch('./data/map.json');if(!res.ok)throw Error('Map data HTTP '+res.status);
 const map=await res.json(),b=map.extent;
 if(map.schema!==1||!map.features.length||!Object.values(b).every(Number.isFinite))throw Error('Invalid geographic dataset');
 const scene=new THREE.Scene();scene.background=new THREE.Color(0xb3cdd7);scene.fog=new THREE.FogExp2(0xb3cdd7,.00018);
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 renderer.clippingPlanes=[new THREE.Plane(new THREE.Vector3(1,0,0),-b.minX),new THREE.Plane(new THREE.Vector3(-1,0,0),b.maxX),new THREE.Plane(new THREE.Vector3(0,0,1),-b.minZ),new THREE.Plane(new THREE.Vector3(0,0,-1),b.maxZ)];
 const camera=new THREE.PerspectiveCamera(55,1,.5,6500),target=new THREE.Vector3();
 scene.add(new THREE.HemisphereLight(0xe5f5ff,0xb7aa91,2.1));
 const sun=new THREE.DirectionalLight(0xffe5c2,2.9);sun.position.set(-250,500,180);scene.add(sun);
 const materials={tagged:new THREE.MeshStandardMaterial({color:0xe4ddd0,roughness:.85}),estimate:new THREE.MeshStandardMaterial({color:0xc4a27e,roughness:.9}),road:new THREE.MeshStandardMaterial({color:0x656c71,roughness:1,side:THREE.DoubleSide}),path:new THREE.MeshStandardMaterial({color:0xb4b6af,roughness:1,side:THREE.DoubleSide}),park:new THREE.MeshStandardMaterial({color:0x729b68,side:THREE.DoubleSide}),beach:new THREE.MeshStandardMaterial({color:0xd9c69e,side:THREE.DoubleSide}),water:new THREE.MeshStandardMaterial({color:0x5b9caa,side:THREE.DoubleSide})};
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(b.maxX-b.minX,b.maxZ-b.minZ),new THREE.MeshStandardMaterial({color:0x879b9d,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.set((b.minX+b.maxX)/2,-.12,(b.minZ+b.maxZ)/2);scene.add(ground);
 const groups=new Map(),report={buildings:0,groundRoadWays:0,bridgeWays:0,tunnelWays:0,surfacePolygons:0,coastlines:0,failed:[],geometryBatches:0};
 function batch(key,geo){
   const g=geo.index?geo.toNonIndexed():geo;
   if(!g.attributes.normal)g.computeVertexNormals();
   if(!groups.has(key))groups.set(key,{p:[],n:[]});
   const a=groups.get(key);
   const pos=g.attributes.position.array,norm=g.attributes.normal.array;
   for(let i=0;i<pos.length;i++){if(!Number.isFinite(pos[i])||!Number.isFinite(norm[i]))throw Error('Nonfinite triangle');a.p.push(pos[i]);a.n.push(norm[i]);}
   if(g!==geo)g.dispose();geo.dispose();
 }
 function poly(f,height=0){
   const pts=f.points.slice(0,-1).map(([x,z])=>new THREE.Vector2(x,-z));
   const shape=new THREE.Shape(pts);
   const g=height?new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false,steps:1,curveSegments:1}):new THREE.ShapeGeometry(shape);
   g.rotateX(-Math.PI/2);return g;
 }
 function strip(f){
   const points=f.points,w=f.width/2,arr=[];
   for(let i=1;i<points.length;i++){
     const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz);
     if(l<.001)continue;const nx=-dz/l*w,nz=dx/l*w,y=.05;
     arr.push(ax+nx,y,az+nz,ax-nx,y,az-nz,bx+nx,y,bz+nz,bx+nx,y,bz+nz,ax-nx,y,az-nz,bx-nx,y,bz-nz);
   }
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));g.computeVertexNormals();return g;
 }
 const bridge=[],tunnel=[],coast=[];
 function line(f,out,y){for(let i=1;i<f.points.length;i++)out.push(f.points[i-1][0],y,f.points[i-1][1],f.points[i][0],y,f.points[i][1]);}
 for(const f of map.features){
   try{
     const k=Math.floor(f.bounds.minX/256)+','+Math.floor(f.bounds.minZ/256);
     if(f.type==='building'){batch((f.heightSource==='osm-height'?'tagged':'estimate')+':'+k,poly(f,f.height));report.buildings++;}
     else if(f.type==='road'){
       if(f.bridge){line(f,bridge,.5);report.bridgeWays++;}
       else if(f.tunnel){line(f,tunnel,.5);report.tunnelWays++;}
       else{batch((['footway','steps','path','cycleway','pedestrian'].includes(f.class)?'path':'road')+':'+k,strip(f));report.groundRoadWays++;}
     }else if(f.type==='coastline'){line(f,coast,.18);report.coastlines++;}
     else if(['park','water','beach'].includes(f.type)){const g=poly(f);g.translate(0,.015,0);batch(f.type+':'+k,g);report.surfacePolygons++;}
   }catch(e){report.failed.push({id:f.id,error:String(e.message)});}
 }
 for(const [key,a] of groups){
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(a.n,3));g.computeBoundingSphere();
   const mesh=new THREE.Mesh(g,materials[key.split(':')[0]]);scene.add(mesh);report.geometryBatches++;
 }
 const lines=(a,color)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));const m=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color}));scene.add(m);};
 lines(bridge,0xffbc64);lines(tunnel,0xb593df);lines(coast,0x44e7e3);
 const tileGrid=new THREE.Group(),gridPoints=[];
 for(const k of Object.keys(map.tiles)){const [x,z]=k.split(',').map(Number).map(v=>v*map.tileSize),s=map.tileSize,y=.7;gridPoints.push(x,y,z,x+s,y,z,x+s,y,z,x+s,y,z+s,x+s,y,z+s,x,y,z+s,x,y,z+s,x,y,z);}
 const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(gridPoints,3));tileGrid.add(new THREE.LineSegments(gg,new THREE.LineBasicMaterial({color:0xe5e7e8,transparent:true,opacity:.35})));tileGrid.visible=false;scene.add(tileGrid);
 let angle=.35,elevation=.9,radius=1800,drag=null,showEstimate=true,dirty=true;
 const keys=new Set();
 function fit(){target.set((b.minX+b.maxX)/2,0,(b.minZ+b.maxZ)/2);angle=.35;elevation=.9;radius=1800;dirty=true;}
 fit();$('fit').onclick=fit;
 $('street').onclick=()=>{const road=map.features.find(f=>f.type==='road'&&f.class==='residential'&&!f.bridge&&!f.tunnel&&f.points.some(([x,z])=>x>b.minX+20&&x<b.maxX-20&&z>b.minZ+20&&z<b.maxZ-20));if(road){const p=road.points.find(([x,z])=>x>b.minX+20&&x<b.maxX-20&&z>b.minZ+20&&z<b.maxZ-20);target.set(p[0],1.5,p[1]);radius=20;elevation=.15;dirty=true;}};
 $('grid').onclick=e=>{tileGrid.visible=!tileGrid.visible;e.target.textContent='Tile grid: '+(tileGrid.visible?'on':'off');dirty=true;};
 $('shade').onclick=e=>{showEstimate=!showEstimate;materials.estimate.color.set(showEstimate?0xc4a27e:0xe4ddd0);e.target.textContent='Height estimates: '+(showEstimate?'on':'off');dirty=true;};
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,pan:e.button===2||e.shiftKey};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(drag.pan){const v=radius*.0016;target.x-=dx*v*Math.cos(angle)+dy*v*Math.sin(angle);target.z+=dx*v*Math.sin(angle)-dy*v*Math.cos(angle);}else{angle-=dx*.006;elevation=Math.max(.06,Math.min(1.54,elevation+dy*.005));}drag.x=e.clientX;drag.y=e.clientY;dirty=true;});
 canvas.addEventListener('pointerup',()=>drag=null);canvas.addEventListener('pointercancel',()=>drag=null);
 canvas.addEventListener('wheel',e=>{e.preventDefault();radius=Math.max(6,Math.min(4500,radius*Math.exp(e.deltaY*.001)));dirty=true;},{passive:false});
 window.addEventListener('keydown',e=>{if(['w','a','s','d'].includes(e.key.toLowerCase()))keys.add(e.key.toLowerCase());});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
 function size(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();dirty=true;}
 new ResizeObserver(size).observe(canvas);size();
 let last=performance.now(),frames=0;
 function draw(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(keys.size){const v=Math.max(8,radius*.4)*dt,dx=(keys.has('d')?1:0)-(keys.has('a')?1:0),dz=(keys.has('s')?1:0)-(keys.has('w')?1:0);target.x+=(dx*Math.cos(angle)+dz*Math.sin(angle))*v;target.z+=(-dx*Math.sin(angle)+dz*Math.cos(angle))*v;dirty=true;}
 if(dirty){target.x=THREE.MathUtils.clamp(target.x,b.minX,b.maxX);target.z=THREE.MathUtils.clamp(target.z,b.minZ,b.maxZ);camera.position.set(target.x+Math.sin(angle)*Math.cos(elevation)*radius,target.y+Math.sin(elevation)*radius,target.z+Math.cos(angle)*Math.cos(elevation)*radius);camera.lookAt(target);renderer.render(scene,camera);dirty=false;frames++;}
 requestAnimationFrame(draw);}
 status.textContent=report.buildings.toLocaleString()+' extruded buildings · '+report.groundRoadWays.toLocaleString()+' ground-level road/path ways · '+report.failed.length+' geometry errors';
 if(report.failed.length)$('error').textContent='Some geometry could not be generated; see audit.';
 window.__survey={report,metrics:()=>({frames,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries}),source:map.source,counts:map.report.counts};
 requestAnimationFrame(draw);
}
main().catch(e=>{$('error').textContent=e.message;status.textContent='3D survey failed';console.error(e);});
