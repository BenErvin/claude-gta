import test from 'node:test';import assert from 'node:assert/strict';
import {createTraffic,vehicleOverlap} from '../map-preview/traffic.js';
const map={extent:{minX:-20,maxX:220,minZ:-20,maxZ:220},features:Array.from({length:8},(_,i)=>({type:'road',id:'r'+i,class:'residential',width:8,points:[[40,i*20],[160,i*20]],layer:0}))};
test('ambient cars remain on supported roads and stationary cars stay put',()=>{const t=createTraffic(map,{x:0,z:0},{moving:5,parked:3});const a=t.cars.map(c=>[c.x,c.z]);assert.equal(t.report().vehicles,8);assert.equal(t.report().moving,5);assert.equal(t.report().parked,3);for(let i=0;i<600;i++)t.tick(1/60);assert.ok(t.valid());for(let i=0;i<t.cars.length;i++){const c=t.cars[i];if(c.stationary)assert.deepEqual([c.x,c.z],a[i]);else assert.notDeepEqual([c.x,c.z],a[i]);}assert.throws(()=>t.tick(NaN));});
test('moving vehicles yield near the player',()=>{const t=createTraffic(map,{x:0,z:0},{moving:5,parked:3});const c=t.cars.find(c=>!c.stationary),a=[c.x,c.z];t.tick(.1,[{x:c.x,z:c.z}]);assert.deepEqual([c.x,c.z],a);});

test('a pedestrian beside a lane does not freeze a moving car',()=>{const t=createTraffic(map,{x:0,z:0},{moving:1,parked:0});const c=t.cars[0],a=[c.x,c.z];const beside={x:c.x-c.route.dz*3.5,z:c.z+c.route.dx*3.5};for(let i=0;i<60;i++)t.tick(1/60,[beside]);assert.ok(Math.hypot(c.x-a[0],c.z-a[1])>.2);assert.ok(t.valid());});

test('oriented vehicle contacts distinguish adjacent lanes from overlapping cars',()=>{
 const a={x:0,z:0,yaw:0},b={x:3.3,z:0,yaw:0};
 assert.equal(vehicleOverlap(a,b),false);assert.equal(vehicleOverlap(a,{x:0,z:3,yaw:0}),true);
 const sim=createTraffic(map,{x:0,z:0},{moving:1,parked:0}),c=sim.cars[0],dx=Math.sin(c.yaw),dz=Math.cos(c.yaw);
 assert.equal(sim.contact({x:c.x+dx*5,z:c.z+dz*5,yaw:c.yaw,speed:3},{x:c.x+dx*3,z:c.z+dz*3,yaw:c.yaw}),true);
 assert.ok(c.damage>0);assert.equal(sim.report().contacts,1);
});
test('connected road network completes a turn without teleporting off road',()=>{
 const square={extent:{minX:-20,maxX:220,minZ:-20,maxZ:220},features:[{type:'road',id:'loop',class:'residential',width:8,points:[[40,40],[160,40],[160,160],[40,160],[40,40]],layer:0}]};
 const sim=createTraffic(square,{x:0,z:0},{moving:1,parked:0}),c=sim.cars[0];
 assert.ok(sim.report().connectors>=8);
 const r=c.route;c.t=r.len-5;c.x=r.a[0]+r.dx*c.t-r.dz*r.offset;c.z=r.a[1]+r.dz*c.t+r.dx*r.offset;c.speed=3;
 for(let i=0;i<600;i++){const before={x:c.x,z:c.z};sim.tick(1/60,[]);assert.ok(Math.hypot(c.x-before.x,c.z-before.z)<.5);assert.ok(sim.valid());}
 assert.ok(sim.report().turns>=1);
});
