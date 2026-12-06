import * as THREE from 'three';
import {createWalkSpace} from './walk.js';
import {roadTriangles,createDriver,DRIVE_CLASSES} from './terrain.js';
import {createSurveyPhysics} from './survey-physics.js';
import {decorate} from './decorate.js';
import {populate} from './people.js';
import {addTraffic} from './traffic-render.js';
import {addStreetDetails} from './street-render.js';
import {surfaceUV,applySurfaceMaps} from './surface-maps.js';
import {makeTour} from './visual-design.js';
import {createShops,findShopSites} from './shops.js';
import {createShopRooms} from './shop-rooms.js';
import {createCharacter,createVehicle} from './detailed-models.js';
import {createCourier} from './courier.js';
import {createProfiler} from './profiler.js';
import {createMapUI} from './map-ui.js';
import {loadRealism} from './realism.js';
import {addLandscape} from './landscape.js';
import {createLandMask,createFreeSpace} from './free-terrain.js';
import {renderLandMask} from './terrain-render.js';
import {addStreetQuality} from './street-quality.js';
import {createRetroCharacter} from './retro-human.js';
import {createRetroArt,addRetroArchitecture,facadeColor,roofColor} from './retro-art.js';
const $=id=>document.getElementById(id);
const canvas=$('view'),status=$('status');
async function main(){
 const rawDistrict=new URLSearchParams(location.search).get('district'),district=['downtown','brickell'].includes(rawDistrict)?rawDistrict:'southBeach';
 const districtLabels={southBeach:'South Beach',downtown:'Downtown',brickell:'Brickell'};
 const districtPath=district==='southBeach'?'./data/map.json':'./data/districts/'+district+'.json';
 $('district-select').value=district;$('district-select').onchange=e=>{const next=e.target.value;if(Object.hasOwn(districtLabels,next))location.href='./scene.html?district='+next;};
 $('world-title').textContent='BISCAYNE DRIFT · '+districtLabels[district].toUpperCase()+' · COASTAL RETRO 1.6 DEV';
 if(district!=='southBeach'){$('source-link').href='./data/districts/provenance.json';$('source-link').textContent='District extract provenance';}
 const res=await fetch(districtPath);if(!res.ok)throw Error('Map data HTTP '+res.status);
 const map=await res.json(),b=map.extent;
 if(map.schema!==1||!map.features.length||!Object.values(b).every(Number.isFinite))throw Error('Invalid geographic dataset');
 const scene=new THREE.Scene();scene.background=new THREE.Color(0xb3cdd7);scene.fog=new THREE.FogExp2(0xb3cdd7,.00018);
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 renderer.clippingPlanes=[]; // Preserve complete boundary buildings and the ocean horizon.
 const worldClipping=renderer.clippingPlanes;
 const profiler=createProfiler();let lowQuality=false;
 $('quality').onclick=()=>{lowQuality=!lowQuality;renderer.setPixelRatio(lowQuality?1:Math.min(devicePixelRatio||1,1.5));$('quality').textContent=lowQuality?'Resolution: economy':'Resolution: high';dirty=true;};
 const camera=new THREE.PerspectiveCamera(55,1,.5,6500),target=new THREE.Vector3();
 const hemi=new THREE.HemisphereLight(0xe5f5ff,0xb7aa91,2.1);scene.add(hemi);
 const sun=new THREE.DirectionalLight(0xffe5c2,2.9);sun.position.set(-250,500,180);scene.add(sun,sun.target);
 let shadows=false,lastShadowKey='';sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-65;sun.shadow.camera.right=65;sun.shadow.camera.top=65;sun.shadow.camera.bottom=-65;sun.shadow.camera.near=.5;sun.shadow.camera.far=1100;sun.shadow.normalBias=.07;sun.shadow.bias=-.0001;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 $('shadows').onclick=()=>{shadows=!shadows;renderer.shadowMap.enabled=shadows;renderer.shadowMap.needsUpdate=shadows;lastShadowKey='';$('shadows').textContent=shadows?'Local shadows: on':'Local shadows: off';scene.traverse(o=>{if(o.isMesh){for(const m of Array.isArray(o.material)?o.material:[o.material])m.needsUpdate=true;}});dirty=true;};
 const materials={ground:new THREE.MeshStandardMaterial({color:0x9ba98b,roughness:1}),tagged:new THREE.MeshStandardMaterial({color:0xe4ddd0,roughness:.85}),estimate:new THREE.MeshStandardMaterial({color:0xc4a27e,roughness:.9}),road:new THREE.MeshStandardMaterial({color:0x656c71,roughness:1,side:THREE.DoubleSide}),path:new THREE.MeshStandardMaterial({color:0xb4b6af,roughness:1,side:THREE.DoubleSide}),park:new THREE.MeshStandardMaterial({color:0x729b68,side:THREE.DoubleSide}),beach:new THREE.MeshStandardMaterial({color:0xd9c69e,side:THREE.DoubleSide}),water:new THREE.MeshStandardMaterial({color:0x5b9caa,side:THREE.DoubleSide})};
 const surfaces=applySurfaceMaps(materials,renderer);let textured=true;
 status.textContent='Loading photographic materials and sky lighting…';
 const realism=await loadRealism(renderer,scene);realism.apply(materials,true);
 materials.tagged.color.set(0xffffff);materials.estimate.color.set(0xe8dcca);materials.road.color.set(0x757b81);materials.path.color.set(0xffffff);materials.park.color.set(0xffffff);materials.beach.color.set(0xffffff);
 const retro=createRetroArt(renderer,scene,materials);sun.intensity=1.45;hemi.intensity=1.1;scene.fog.density=.00075;
 const landMask=createLandMask(map),landRender=renderLandMask(scene,landMask,materials);
 const ocean=new THREE.Mesh(new THREE.PlaneGeometry(14000,14000),materials.water.clone());ocean.rotation.x=-Math.PI/2;ocean.position.y=-.15;scene.add(ocean);
 // Decorative coastal skirt, extending only land intervals at the surveyed boundary.
 const fringe=[];for(const r of landMask.rows()){if(!r.land)continue;for(const [edge,a,c] of [['west',r.minX,b.minX],['east',r.maxX,b.maxX],['north',r.minZ,b.minZ],['south',r.maxZ,b.maxZ]]){if(Math.abs(a-c)>7)continue;const horizontal=edge==='north'||edge==='south',sign=edge==='west'||edge==='north'?-1:1;const lo=horizontal?r.minX:r.minZ,hi=horizontal?r.maxX:r.maxZ;const extent=t=>65+20*Math.sin(t*.023)+12*Math.cos(t*.057);const p=(t,d)=>horizontal?[t,-.035,c+sign*d]:[c+sign*d,-.035,t];fringe.push(...p(lo,0),...p(hi,0),...p(lo,extent(lo)),...p(hi,0),...p(hi,extent(hi)),...p(lo,extent(lo)));}}
 if(fringe.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(fringe,3));g.computeVertexNormals();g.setAttribute('uv',new THREE.BufferAttribute(surfaceUV(g.attributes.position.array,g.attributes.normal.array),2));const m=materials.ground.clone();m.side=THREE.DoubleSide;scene.add(new THREE.Mesh(g,m));}
 materials.path.polygonOffset=true;materials.path.polygonOffsetFactor=-2;materials.path.polygonOffsetUnits=-4;

 const groups=new Map(),report={buildings:0,groundRoadWays:0,bridgeWays:0,tunnelWays:0,surfacePolygons:0,coastlines:0,failed:[],geometryBatches:0};
 function batch(key,geo,tint=null){
   const g=geo.index?geo.toNonIndexed():geo;
   if(!g.attributes.normal)g.computeVertexNormals();
   if(!groups.has(key))groups.set(key,{p:[],n:[],c:[]});
   const a=groups.get(key);
   const pos=g.attributes.position.array,norm=g.attributes.normal.array;
   for(let i=0;i<pos.length;i++){if(!Number.isFinite(pos[i])||!Number.isFinite(norm[i]))throw Error('Nonfinite triangle');a.p.push(pos[i]);a.n.push(norm[i]);}
   if(tint)for(let i=0;i<pos.length;i+=3){const roof=norm[i+1]>.8;const c=roof?tint.clone().lerp(new THREE.Color(0x777b79),.45):tint;a.c.push(c.r,c.g,c.b);}
   if(g!==geo)g.dispose();geo.dispose();
 }
 function poly(f,height=0){
   const pts=f.points.slice(0,-1).map(([x,z])=>new THREE.Vector2(x,-z));
   const shape=new THREE.Shape(pts);
   const g=height?new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false,steps:1,curveSegments:1}):new THREE.ShapeGeometry(shape);
   g.rotateX(-Math.PI/2);return g;
 }
 function strip(f){
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(roadTriangles(f.points,f.width/2,['footway','steps','path','cycleway','pedestrian'].includes(f.class)?.085:.05),3));g.computeVertexNormals();return g;
 }
 const roadWalk=createWalkSpace(map,.32,undefined,{landscape:true}),roadDrive=createWalkSpace(map,1.0,DRIVE_CLASSES);
 const solids=[];
 const walk=createFreeSpace(map,landMask,roadWalk,.32,solids),driveSpace=createFreeSpace(map,landMask,roadDrive,1.0,solids);
 const spawn=walk.spawn(),driveSpawn=driveSpace.spawn(),driver=createDriver(driveSpace,driveSpawn);
 report.terrain={...landMask.report,...landRender};
 let driving=false,car=null,physics=null;
 let player={...spawn},walking=false,walkDistance=0;
 const allowed=new THREE.Group(),walkVertices=[];
 // Capsule-shaped support overlay, corresponding to the actual movement boundary.
 for(const s of walk.segments){
   const w=s.w-.32,dx=(s.b[0]-s.a[0])/s.len,dz=(s.b[1]-s.a[1])/s.len,nx=-dz*w,nz=dx*w,y=.09;
   const [ax,az]=s.a,[bx,bz]=s.b;
   walkVertices.push(ax+nx,y,az+nz,ax-nx,y,az-nz,bx+nx,y,bz+nz,bx+nx,y,bz+nz,ax-nx,y,az-nz,bx-nx,y,bz-nz);
   for(const [x,z] of [s.a,s.b])for(let i=0;i<12;i++){
     const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
     walkVertices.push(x,y,z,x+Math.cos(a)*w,y,z+Math.sin(a)*w,x+Math.cos(b)*w,y,z+Math.sin(b)*w);
   }
 }
 const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(walkVertices,3));
 const wm=new THREE.MeshBasicMaterial({color:0x8db9b0,side:THREE.DoubleSide,transparent:true,opacity:.62,depthWrite:false});
 allowed.add(new THREE.Mesh(wg,wm));allowed.visible=false;scene.add(allowed);
 const character=createRetroCharacter(0),avatar=character.root;
 avatar.visible=false;scene.add(avatar);
 const vehicleModels=[createVehicle(0,0x337d87),createVehicle(1,0xa75c4c),createVehicle(2,0x727f8e),createVehicle(3,0xd39b43),createVehicle(4,0xbcc2aa)];
 let vehicleChoice=0,carModel=vehicleModels[0].root,previousWheelDistance=0,steeringVisual=0;
 for(const v of vehicleModels){v.root.visible=false;scene.add(v.root);}
 report.realism=realism.report;
 report.models={characterParts:character.parts,characterTriangles:character.triangles,characterBones:character.bones,vehicles:vehicleModels.map(v=>({name:v.profile,parts:v.parts}))};
 const bridge=[],tunnel=[],coast=[];
 function line(f,out,y){for(let i=1;i<f.points.length;i++)out.push(f.points[i-1][0],y,f.points[i-1][1],f.points[i][0],y,f.points[i][1]);}
 for(const f of map.features){
   try{
     const k=Math.floor(f.bounds.minX/256)+','+Math.floor(f.bounds.minZ/256);
     if(f.type==='building'){batch((f.heightSource==='osm-height'?'tagged':'estimate')+':'+k,poly(f,f.height),facadeColor(f.id));report.buildings++;}
     else if(f.type==='road'){
       if(f.bridge){line(f,bridge,.5);report.bridgeWays++;}
       else if(f.tunnel){line(f,tunnel,.5);report.tunnelWays++;}
       else{batch((['footway','steps','path','cycleway','pedestrian'].includes(f.class)?'path':'road')+':'+k,strip(f));report.groundRoadWays++;}
     }else if(f.type==='coastline'){line(f,coast,.18);report.coastlines++;}
     else if(['park','water','beach'].includes(f.type)){const g=poly(f);g.translate(0,.015,0);batch(f.type+':'+k,g);report.surfacePolygons++;}
   }catch(e){report.failed.push({id:f.id,error:String(e.message)});}
 }
 for(const [key,a] of groups){
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(a.n,3));g.setAttribute('uv',new THREE.BufferAttribute(surfaceUV(a.p,a.n),2));if(a.c.length===a.p.length)g.setAttribute('color',new THREE.Float32BufferAttribute(a.c,3));g.computeBoundingSphere();
   const mesh=new THREE.Mesh(g,materials[key.split(':')[0]]);mesh.receiveShadow=true;mesh.castShadow=/^(tagged|estimate):/.test(key);scene.add(mesh);report.geometryBatches++;
 }
 physics=await createSurveyPhysics(groups);
 report.physics=physics.report;
 const detail=decorate(scene,map,walk,spawn,landMask.land);report.detail=detail.report;
 const population=populate(scene,map,spawn);report.population=population.report();
 const traffic=addTraffic(scene,map,spawn);report.traffic=traffic.report();
 const streets=addStreetDetails(scene,map,spawn,detail.palms);report.streets=streets.report;report.surfaceTextures=surfaces.textureCount;report.textureBaseBytes=surfaces.textureBaseBytes;
 const landscape=addLandscape(scene,map,spawn,detail.palms,streets.props,landMask.land);report.landscape=landscape.report;
 const streetQuality=addStreetQuality(scene,map,walk.segments,spawn,landMask.land,materials,[...detail.palms,...streets.props]);report.streetQuality=streetQuality.report;
 const architecture=addRetroArchitecture(scene,map,spawn);report.retro={...retro.report,architecture:architecture.report};
 const contact=new THREE.Mesh(new THREE.CircleGeometry(1,24),new THREE.MeshBasicMaterial({color:0x20222a,transparent:true,opacity:.23,depthWrite:false}));contact.rotation.x=-Math.PI/2;contact.visible=false;scene.add(contact);
 for(const p of detail.palms)solids.push({x:p.x,z:p.z,r:.19});
 for(const p of streets.props)solids.push({x:p.x,z:p.z,r:p.type==='bench'?.55:p.type==='lamp'?.11:.28,prop:p});
 report.terrain.solidProps=solids.length;
 if(!walk.valid(spawn.x,spawn.z)||!driveSpace.valid(driveSpawn.x,driveSpawn.z))throw Error('Spawn obstructed by visible props');
 if(!physics.hasRoad(spawn.x,spawn.z)||!physics.hasRoad(driveSpawn.x,driveSpawn.z))throw Error('Survey spawn lacks road collider');
 const shopSites=findShopSites(streets.signs,walk.segments,(x,z)=>walk.valid(x,z)&&physics.hasRoad(x,z));
 const shops=createShops(shopSites),rooms=createShopRooms();report.shops=shopSites.length;
 const shopMarkerGeometry=new THREE.RingGeometry(.4,.65,24),shopMarkerMaterial=new THREE.MeshBasicMaterial({color:0x75ddd2,side:THREE.DoubleSide,depthWrite:false});
 for(const site of shopSites){const m=new THREE.Mesh(shopMarkerGeometry,shopMarkerMaterial);m.rotation.x=-Math.PI/2;m.position.set(site.x,.14,site.z);scene.add(m);}
 const tour=makeTour(spawn,(x,z)=>walk.valid(x,z)&&physics.hasRoad(x,z));
 const courier=createCourier(spawn,(x,z)=>walk.valid(x,z)&&physics.hasRoad(x,z));
 const courierMarker=new THREE.Mesh(new THREE.RingGeometry(.7,1.05,32),new THREE.MeshBasicMaterial({color:0x80e2f8,side:THREE.DoubleSide,depthWrite:false}));courierMarker.rotation.x=-Math.PI/2;courierMarker.visible=false;scene.add(courierMarker);
 function textIf(el,value){if(el.textContent!==value)el.textContent=value;}
 function showCourier(){const q=courier.state();courierMarker.visible=walking&&!!q.marker;if(q.marker)courierMarker.position.set(q.marker.x,.145,q.marker.z);textIf($('courier-status'),q.complete?'Delivery complete · +25 credits':q.marker?'Courier: '+q.marker.label:'Optional activity: neighborhood courier');$('courier').disabled=q.started;}
 const marker=new THREE.Mesh(new THREE.RingGeometry(.68,1.02,32),new THREE.MeshBasicMaterial({color:0xffca70,side:THREE.DoubleSide,depthWrite:false}));marker.rotation.x=-Math.PI/2;marker.visible=false;scene.add(marker);
 const dayModes=[
 {name:'Daylight',sky:0x9ccddd,light:0xffefd4,sun:1.6,hemi:1.1,position:[-250,500,180],night:false},
 {name:'Golden hour',sky:0xe0ac94,light:0xffbd79,sun:1.35,hemi:.82,position:[-500,115,220],night:false},
 {name:'Night',sky:0x283954,light:0xb2c4ef,sun:.3,hemi:.55,position:[180,350,-250],night:true}
 ];
 let lightMode=0;
 function setLighting(n){lightMode=(n+dayModes.length)%dayModes.length;const d=dayModes[lightMode];retro.light(lightMode);scene.fog.color.set(d.sky);sun.color.set(d.light);sun.intensity=d.sun;sun.position.set(...d.position);lastShadowKey='';hemi.intensity=d.hemi;detail.setNight(d.night);streets.setNight(d.night);$('light').textContent=d.name;dirty=true;}
 function showTour(){const t=tour.state();marker.visible=walking&&t.active;if(t.marker)marker.position.set(t.marker.x,.13,t.marker.z);const label=t.finished?'Neighborhood walk complete · +100 exploration points':t.active?'Neighborhood walk '+t.next+'/'+t.total+' · '+t.marker.label:'Neighborhood walk: follow three markers to complete an activity.';textIf($('activity'),label);}
 const lines=(a,color)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));const m=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color}));m.visible=false;scene.add(m);};
 lines(bridge,0xffbc64);lines(tunnel,0xb593df);lines(coast,0x44e7e3);
 const tileGrid=new THREE.Group(),gridPoints=[];
 for(const k of Object.keys(map.tiles)){const [x,z]=k.split(',').map(Number).map(v=>v*map.tileSize),s=map.tileSize,y=.7;gridPoints.push(x,y,z,x+s,y,z,x+s,y,z,x+s,y,z+s,x+s,y,z+s,x,y,z+s,x,y,z+s,x,y,z);}
 const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(gridPoints,3));tileGrid.add(new THREE.LineSegments(gg,new THREE.LineBasicMaterial({color:0xe5e7e8,transparent:true,opacity:.35})));tileGrid.visible=false;scene.add(tileGrid);
 let angle=.35,elevation=.9,radius=1800,drag=null,showEstimate=true,dirty=true;
 const keys=new Set();
 function fit(){walking=driving=false;carModel.visible=false;avatar.visible=allowed.visible=false;$('walk').textContent='Walk survey';target.set((b.minX+b.maxX)/2,0,(b.minZ+b.maxZ)/2);angle=.35;elevation=.9;radius=1800;dirty=true;}
 fit();$('fit').onclick=fit;
 $('street').onclick=()=>{walking=driving=false;carModel.visible=false;avatar.visible=allowed.visible=false;$('walk').textContent='Walk survey';const road=map.features.find(f=>f.type==='road'&&f.class==='residential'&&!f.bridge&&!f.tunnel&&f.points.some(([x,z])=>x>b.minX+20&&x<b.maxX-20&&z>b.minZ+20&&z<b.maxZ-20));if(road){const p=road.points.find(([x,z])=>x>b.minX+20&&x<b.maxX-20&&z>b.minZ+20&&z<b.maxZ-20);target.set(p[0],1.5,p[1]);radius=20;elevation=.15;dirty=true;}};
 function enterWalk(){tileGrid.visible=false;$('grid').textContent='Tile grid: off';driving=false;carModel.visible=false;player={...spawn};walking=true;avatar.visible=true;allowed.visible=showCorridor;angle=spawn.yaw;elevation=.32;radius=4.8;target.set(player.x,1.12,player.z);$('walk').textContent='Reset walker';dirty=true;}
 $('walk').onclick=enterWalk;
 $('textures').onclick=()=>{textured=!textured;retro.setEnabled(textured);$('textures').textContent='Textures: '+(textured?'on':'off');dirty=true;};
 let showCorridor=false;$('corridor').onclick=()=>{showCorridor=!showCorridor;allowed.visible=walking&&showCorridor;$('corridor').textContent='Walk overlay: '+(showCorridor?'on':'off');dirty=true;};
 $('light').onclick=()=>setLighting(lightMode+1);
 $('tour').onclick=()=>{enterWalk();tour.start();showTour();dirty=true;};
 $('courier').onclick=()=>{if(courier.start()){enterWalk();showCourier();dirty=true;}};
 const shopPanel=$('shop-panel'),shopSelect=$('shop-select');
 let activeRoom=null,roomKeys=new Set();
 for(const store of shops.state().stores){const opt=document.createElement('option');opt.value=store.id;opt.textContent=store.name;shopSelect.append(opt);}
 function shopHUD(){const q=shops.state();textIf($('wallet'),q.balance+' credits · '+q.purchases+' purchases');const near=walking?q.stores.find(s=>Math.hypot(s.site.x-player.x,s.site.z-player.z)<=2.5):null;$('shop-enter').disabled=!near;textIf($('shop-enter'),near?'Enter '+near.name:'Enter nearby shop');}
 function visitShop(id){if(shops.state().active)return false;const site=shopSites.find(s=>s.id===id);if(!site||!walk.valid(site.x,site.z)||!physics.hasRoad(site.x,site.z))return false;enterWalk();player={x:site.x,z:site.z,yaw:site.yaw};angle=site.yaw;keys.clear();dirty=true;shopHUD();return true;}
 function paintShop(message=''){const q=shops.state(),store=q.stores.find(s=>s.id===q.active);if(!store)return;
 $('shop-title').textContent=store.name;$('shop-balance').textContent=q.balance+' credits';$('shop-message').textContent=message;
 $('shop-items').replaceChildren();for(const item of store.items){const b=document.createElement('button');b.dataset.item=item.id;b.textContent=item.name+' · '+item.price+' credits · '+item.stock+' left';b.disabled=item.stock===0||q.balance<item.price;b.onclick=()=>{const r=shops.buy(item.id);paintShop(r.ok?'Purchased '+r.name:r.reason);shopHUD();};$('shop-items').append(b);}
 $('shop-inventory').textContent=Object.entries(q.inventory).map(([k,v])=>k+': '+v).join(' · ')||'Empty';
 }
 function enterShop(){if(!walking||shopPanel.open)return false;const store=shops.state().stores.find(s=>Math.hypot(s.site.x-player.x,s.site.z-player.z)<=2.5);if(!store||!shops.open(store.id,player))return false;keys.clear();roomKeys.clear();activeRoom=rooms.get(store.theme);activeRoom.walker.reset();activeRoom.updateCamera();paintShop();shopPanel.showModal();dirty=true;return true;}
 function leaveShop(){shops.close();keys.clear();roomKeys.clear();activeRoom=null;if(shopPanel.open)shopPanel.close();dirty=true;shopHUD();}
 $('shop-visit').onclick=()=>visitShop(shopSelect.value);$('shop-enter').onclick=enterShop;$('shop-exit').onclick=leaveShop;shopPanel.addEventListener('cancel',e=>{e.preventDefault();leaveShop();});shopPanel.addEventListener('close',()=>{if(shops.state().active)leaveShop();});
 shopHUD();
 const mapPoints=[...shopSites.map(s=>({id:s.id,x:s.x,z:s.z,label:shops.state().stores.find(q=>q.id===s.id).name})),...tour.points.map((p,i)=>({...p,id:'walk-'+i})),...courier.points.map((p,i)=>({...p,id:'courier-'+i}))];
 const mapUI=createMapUI(map,walk.segments,mapPoints,()=>driving?car:walking?player:target,()=>{keys.clear();roomKeys.clear();},()=>{keys.clear();roomKeys.clear();dirty=true;});
 function enterDriveAt(p){tileGrid.visible=false;$('grid').textContent='Tile grid: off';car=driver.reset(p);vehicleModels[vehicleChoice].setDamage(0);previousWheelDistance=0;steeringVisual=0;walking=false;driving=true;avatar.visible=false;allowed.visible=false;carModel.visible=true;angle=car.yaw;elevation=.28;radius=7;target.set(car.x,1.1,car.z);keys.clear();dirty=true;}
 function enterDrive(){enterDriveAt(undefined);}
 function driveHere(){if(!walking||!driveSpace.valid(player.x,player.z)){ $('error').textContent='Choose an open area with room for the vehicle.';return false;}enterDriveAt({x:player.x,z:player.z,yaw:player.yaw});$('error').textContent='';return true;}
 function exitDrive(){if(!driving)return false;const c=driver.get();const offsets=[2.8,-2.8];for(const o of offsets){const x=c.x+Math.cos(c.yaw)*o,z=c.z-Math.sin(c.yaw)*o;if(walk.valid(x,z)&&physics.permits(c,{x,z,yaw:c.yaw})){player={x,z,yaw:c.yaw};driving=false;walking=true;avatar.visible=true;allowed.visible=showCorridor;carModel.visible=false;angle=c.yaw;radius=5.8;dirty=true;return true;}}return false;}
 $('vehicle-model').onchange=e=>{const visible=carModel.visible;carModel.visible=false;vehicleChoice=Number(e.target.value);carModel=vehicleModels[vehicleChoice].root;carModel.visible=visible;dirty=true;};
 $('drive').onclick=enterDrive;$('drive-here').onclick=driveHere;$('exit').onclick=()=>{if(!exitDrive())$('error').textContent='No supported exit beside the vehicle; use Walk survey to reset.';};
 $('grid').onclick=e=>{tileGrid.visible=!tileGrid.visible;e.target.textContent='Tile grid: '+(tileGrid.visible?'on':'off');dirty=true;};
 $('shade').onclick=e=>{showEstimate=!showEstimate;materials.estimate.color.set(showEstimate?0xc4a27e:0xe4ddd0);e.target.textContent='Height estimates: '+(showEstimate?'on':'off');dirty=true;};
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,pan:e.button===2||e.shiftKey};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(drag.pan&&!walking&&!driving){const v=radius*.0016;target.x-=dx*v*Math.cos(angle)+dy*v*Math.sin(angle);target.z+=dx*v*Math.sin(angle)-dy*v*Math.cos(angle);}else{angle-=dx*.006;elevation=Math.max(.06,Math.min(1.54,elevation+dy*.005));}drag.x=e.clientX;drag.y=e.clientY;dirty=true;});
 canvas.addEventListener('pointerup',()=>drag=null);canvas.addEventListener('pointercancel',()=>drag=null);
 canvas.addEventListener('wheel',e=>{e.preventDefault();radius=Math.max(6,Math.min(4500,radius*Math.exp(e.deltaY*.001)));dirty=true;},{passive:false});
 window.addEventListener('keydown',e=>{if(mapUI.isOpen())return;if(!shopPanel.open&&e.key.toLowerCase()==='m'&&!e.repeat){mapUI.open();return;}if(shopPanel.open){const k=e.key.toLowerCase();if(['w','a','s','d','arrowleft','arrowright'].includes(k)){roomKeys.add(k);e.preventDefault();}return;}if(e.key.toLowerCase()==='e'&&!e.repeat){enterShop();return;}if(['w','a','s','d','shift',' '].includes(e.key.toLowerCase()))keys.add(e.key.toLowerCase());});window.addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());roomKeys.delete(e.key.toLowerCase());});window.addEventListener('blur',()=>{keys.clear();roomKeys.clear();});
 function size(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();dirty=true;}
 new ResizeObserver(size).observe(canvas);size();
 let last=performance.now(),frames=0,ambientElapsed=0,hudElapsed=0,waterTime=0,lastDiagnostic=0;
 function renderFrame(renderScene,renderCamera,now,start,active){renderer.render(renderScene,renderCamera);profiler.record(now,performance.now()-start,active);frames++;}
 function indoorStep(dx,dz,turn=0){if(!activeRoom||!shopPanel.open)return null;activeRoom.walker.rotate(turn);const p=activeRoom.walker.move(dx,dz);activeRoom.updateCamera();dirty=true;return p;}
 function walkStep(dx,dz){if(shopPanel.open||mapUI.isOpen())return 0;const before=player;const next=walk.move(player,dx,dz,(a,b)=>physics.permits(a,b));player=next;const d=Math.hypot(player.x-before.x,player.z-before.z);walkDistance+=d;if(walking&&tour.update(player))showTour();if(walking){const reward=courier.update(player);if(reward)shops.credit(reward);showCourier();}if(d>.0001)player.yaw=Math.atan2(-dx,-dz);dirty=true;return d;}
 function driveStep(dt,throttle,steer,brake){if(mapUI.isOpen()||shopPanel.open)return driver.get();const before=driver.get();let vehicleContact=false;car=driver.step(dt,throttle,steer,brake,(a,b)=>{if(!driveSpace.valid(b.x,b.z)||!physics.permits(a,b,'car'))return false;if(traffic.contact(a,b)){vehicleContact=true;return false;}return true;});if(!vehicleContact&&car.impacts>before.impacts){const index=solids.findIndex(p=>p.prop&&['bin','bench'].includes(p.prop.type)&&Math.hypot(p.x-car.x,p.z-car.z)<1+p.r+.16);if(index>=0&&streets.knock(solids[index].prop))solids.splice(index,1);}steeringVisual=car.steering;vehicleModels[vehicleChoice].setDamage(car.damage);dirty=true;return car;}
 function draw(now){const start=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
 if(mapUI.isOpen()){profiler.record(now,0,false);requestAnimationFrame(draw);return;}
 mapUI.update(now);
 if(shopPanel.open){
  if(activeRoom&&roomKeys.size){const p=activeRoom.walker.state(),turn=((roomKeys.has('arrowleft')?1:0)-(roomKeys.has('arrowright')?1:0))*dt*1.8;
   const dx=(roomKeys.has('d')?1:0)-(roomKeys.has('a')?1:0),dz=(roomKeys.has('s')?1:0)-(roomKeys.has('w')?1:0),n=Math.hypot(dx,dz)||1,v=2.1*dt/n;
   indoorStep((dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw))*v,(-dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))*v,turn);}
  if(dirty&&activeRoom){const room=activeRoom;renderer.clippingPlanes=[];room.camera.aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);room.camera.updateProjectionMatrix();try{renderFrame(room.scene,room.camera,now,start,roomKeys.size>0);}finally{renderer.clippingPlanes=worldClipping;}dirty=false;}else profiler.record(now,0,false);
  requestAnimationFrame(draw);return;
 }
 hudElapsed+=dt;if(hudElapsed>=.15){shopHUD();hudElapsed=0;}
 if(walking||driving){ambientElapsed+=dt;if(ambientElapsed>=1/30){population.focus(driving?car.x:player.x,driving?car.z:player.z,true);population.tick(Math.min(.1,ambientElapsed));traffic.tick(Math.min(.1,ambientElapsed),[driving?car:player,...population.state()]);ambientElapsed=0;}waterTime+=dt;surfaces.advanceWater(waterTime);dirty=true;}
 if(driving&&(keys.size||Math.abs(car.speed)>.005)){driveStep(dt,(keys.has('w')?1:0)-(keys.has('s')?1:0),(keys.has('a')?1:0)-(keys.has('d')?1:0),keys.has(' '));angle=car.yaw;dirty=true;}
 else if(!driving&&keys.size){const v=walking?(keys.has('shift')?5.4:3.5)*dt:Math.max(8,radius*.4)*dt,dx=(keys.has('d')?1:0)-(keys.has('a')?1:0),dz=(keys.has('s')?1:0)-(keys.has('w')?1:0),n=Math.hypot(dx,dz)||1,mx=(dx*Math.cos(angle)+dz*Math.sin(angle))*v/n,mz=(-dx*Math.sin(angle)+dz*Math.cos(angle))*v/n;if(walking){walkStep(mx,mz);}else{target.x+=mx;target.z+=mz;}dirty=true;}
 if(dirty){
 showTour();showCourier();
 contact.visible=walking||driving;if(contact.visible){const q=driving?car:player;contact.position.set(q.x,.081,q.z);contact.rotation.set(-Math.PI/2,0,-q.yaw);contact.scale.set(driving?1.0:.34,driving?2.0:.29,1);}
 detail.focus(target.x,target.z,walking||driving);landscape.focus(target.x,target.z,walking||driving);
 if(driving){target.set(car.x,1.1,car.z);carModel.position.set(car.x,.06,car.z);carModel.rotation.y=car.yaw;vehicleModels[vehicleChoice].animate((car.distance-previousWheelDistance)*Math.sign(car.speed||1),steeringVisual);previousWheelDistance=car.distance;textIf($('speed'),Math.round(Math.abs(car.speed)*3.6)+' km/h · condition '+Math.round((1-(car.damage||0))*100)+'%');}else textIf($('speed'),'');
 if(walking){target.set(player.x,1.12,player.z);avatar.position.set(player.x,.1,player.z);avatar.rotation.y=player.yaw;character.animate(walkDistance*6,keys.size?1:0);}
 target.x=THREE.MathUtils.clamp(target.x,b.minX,b.maxX);target.z=THREE.MathUtils.clamp(target.z,b.minZ,b.maxZ);camera.position.set(target.x+Math.sin(angle)*Math.cos(elevation)*radius,target.y+Math.sin(elevation)*radius,target.z+Math.cos(angle)*Math.cos(elevation)*radius);if(walking||driving){const desired=camera.position.clone();for(let t=.2;t<=1;t+=.1){const p=target.clone().lerp(desired,t);if(walk.blocked(p.x,p.z)){camera.position.copy(target).lerp(desired,Math.max(.12,t-.14));break;}}}camera.lookAt(target);ocean.position.x=Math.round(camera.position.x/128)*128;ocean.position.z=Math.round(camera.position.z/128)*128;if(shadows){const key=Math.floor(target.x/16)+','+Math.floor(target.z/16)+','+lightMode;if(key!==lastShadowKey){lastShadowKey=key;const [sx,sy,sz]=dayModes[lightMode].position;sun.target.position.set(target.x,0,target.z);sun.position.set(target.x+sx,sy,target.z+sz);sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;}}renderFrame(scene,camera,now,start,walking||driving);dirty=false;}else profiler.record(now,0,false);
 if($('diagnostics').open&&now-lastDiagnostic>500){lastDiagnostic=now;const p=profiler.summary();textIf($('diagnostic-text'),JSON.stringify({...p,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,drawCalls:renderer.info.render.calls},null,2));}
 requestAnimationFrame(draw);}
 status.textContent=report.buildings.toLocaleString()+' buildings · free movement on approximate land terrain · '+report.failed.length+' geometry errors';
 if(report.failed.length)$('error').textContent='Some geometry could not be generated; see audit.';
 window.__survey={report,metrics:()=>({frames,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures}),source:map.source,counts:map.report.counts,walk:{enter:enterWalk,step:walkStep,state:()=>({...player,walking,distance:walkDistance,valid:walk.valid(player.x,player.z)}),spawn:()=>({...spawn}),segments:walk.segments.length},drive:{enter:enterDrive,here:driveHere,exit:exitDrive,step:driveStep,state:()=>({...driver.get(),driving,valid:driveSpace.valid(driver.get().x,driver.get().z),hasRoad:physics.hasRoad(driver.get().x,driver.get().z)}),segments:driveSpace.segments.length},physics:{report:physics.report,hasRoad:physics.hasRoad},visual:{report:detail.report,lighting:()=>dayModes[lightMode].name},tour:{state:()=>tour.state(),points:tour.points},population:{report:population.report,valid:population.valid,state:population.state,tick:population.tick},traffic:{report:traffic.report,valid:traffic.valid,state:traffic.state,tick:traffic.tick},streets:{report:streets.report,valid:streets.valid,textureCount:surfaces.textureCount,textureEnabled:()=>textured},shops:{state:shops.state,visit:visitShop,enter:enterShop,leave:leaveShop,room:()=>activeRoom?{...activeRoom.walker.state(),colliders:activeRoom.walker.colliders}:null,indoorStep},models:{report:report.models,selected:()=>vehicleModels[vehicleChoice].profile},courier:{state:courier.state,points:courier.points},performance:{summary:profiler.summary,reset:profiler.reset,quality:()=>lowQuality?'economy':'high'},streetQuality:{report:streetQuality.report,valid:streetQuality.valid},world:{district,map:mapUI.stats,paused:mapUI.isOpen,terrain:{report:report.terrain,land:landMask.land,walkable:walk.valid,drivable:driveSpace.valid,road:(x,z)=>physics.hasRoad(x,z),surface:landMask.surface}},realism:{report:realism.report,environment:()=>!!scene.environment,photographic:()=>!!materials.road.map,retro:report.retro,shadows:()=>shadows},landscape:{report:landscape.report,valid:landscape.valid,walkable:(x,z)=>walk.onLandscape(x,z)&&walk.valid(x,z),overlayVisible:()=>allowed.visible}};
  const debug=new URLSearchParams(location.search).get('debug')==='1';
 const setHUD=compact=>{document.body.classList.toggle('compact-hud',compact);$('hud-toggle').textContent=compact?'More controls':'Hide controls';};
 $('hud-toggle').onclick=()=>setHUD(!document.body.classList.contains('compact-hud'));
 window.addEventListener('keydown',e=>{if(e.key==='F2'){e.preventDefault();setHUD(!document.body.classList.contains('compact-hud'));}});
 setHUD(!debug);
 setLighting(0);if(!debug){enterWalk();}
 requestAnimationFrame(draw);
}
main().catch(e=>{$('error').textContent=e.message;status.textContent='3D survey failed';console.error(e);});
