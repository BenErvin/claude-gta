import test from 'node:test';import assert from 'node:assert/strict';import {planLandscape} from '../map-preview/landscape-plan.js';
const polygon=(type,a,b,c,d)=>({type,points:[[a,b],[c,b],[c,d],[a,d],[a,b]],bounds:{minX:a,minZ:b,maxX:c,maxZ:d}});
test('landscape is deterministic, bounded, and avoids roads, water and buildings',()=>{const map={extent:{minX:0,minZ:0,maxX:60,maxZ:60},features:[polygon('park',0,0,60,60),polygon('building',15,15,25,25),polygon('water',30,30,50,50),{type:'road',width:6,points:[[0,10],[60,10]]}]};const a=planLandscape(map,{x:0,z:0},[],[],100),b=planLandscape(map,{x:0,z:0},[],[],100);assert.ok(a.plants.length>20&&a.plants.length<=100);assert.ok(a.valid());assert.deepEqual(a.plants,b.plants);assert.ok(a.plants.every(p=>Math.abs(p.z-10)>3));});

import {createWalkSpace} from '../map-preview/walk.js';
test('mapped park and beach support expands walking but not car corridors',()=>{
 const map={extent:{minX:-10,minZ:-10,maxX:90,maxZ:90},features:[
 {type:'road',id:'r',class:'residential',width:8,points:[[0,0],[80,0]]},
 polygon('park',10,2,50,35),polygon('beach',50,2,80,35),
 polygon('building',20,12,30,22),polygon('water',60,15,75,30)
 ]};
 const foot=createWalkSpace(map,.32,undefined,{landscape:true}),roadOnly=createWalkSpace(map);
 assert.equal(foot.valid(15,10),true);
 assert.equal(foot.valid(55,10),true);
 assert.equal(foot.valid(25,17),false);
 assert.equal(foot.valid(65,20),false);
 assert.equal(foot.valid(55,50),false);
 assert.equal(roadOnly.valid(15,10),false);
 const p=foot.move({x:15,z:0},0,10);assert.ok(p.z>9.9&&foot.onLandscape(p.x,p.z));
});
