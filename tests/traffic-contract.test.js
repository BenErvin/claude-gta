import test from 'node:test';import assert from 'node:assert/strict';
import {createTraffic} from '../map-preview/traffic.js';
const map={extent:{minX:-20,maxX:220,minZ:-20,maxZ:220},features:Array.from({length:8},(_,i)=>({type:'road',id:'r'+i,class:'residential',width:8,points:[[40,i*20],[160,i*20]],layer:0}))};
test('ambient cars remain on supported roads and stationary cars stay put',()=>{const t=createTraffic(map,{x:0,z:0},{moving:5,parked:3});const a=t.cars.map(c=>[c.x,c.z]);assert.equal(t.report().vehicles,8);assert.equal(t.report().moving,5);assert.equal(t.report().parked,3);for(let i=0;i<600;i++)t.tick(1/60);assert.ok(t.valid());for(let i=0;i<t.cars.length;i++){const c=t.cars[i];if(c.stationary)assert.deepEqual([c.x,c.z],a[i]);else assert.notDeepEqual([c.x,c.z],a[i]);}assert.throws(()=>t.tick(NaN));});
test('moving vehicles yield near the player',()=>{const t=createTraffic(map,{x:0,z:0},{moving:5,parked:3});const c=t.cars.find(c=>!c.stationary),a=[c.x,c.z];t.tick(.1,[{x:c.x,z:c.z}]);assert.deepEqual([c.x,c.z],a);});

test('a pedestrian beside a lane does not freeze a moving car',()=>{const t=createTraffic(map,{x:0,z:0},{moving:1,parked:0});const c=t.cars[0],a=[c.x,c.z];const beside={x:c.x-c.route.dz*3.5,z:c.z+c.route.dx*3.5};for(let i=0;i<60;i++)t.tick(1/60,[beside]);assert.ok(Math.hypot(c.x-a[0],c.z-a[1])>.2);assert.ok(t.valid());});
