import test from 'node:test';import assert from 'node:assert/strict';
import {roadTriangles,createDriver,DRIVE_CLASSES} from '../map-preview/terrain.js';
import {createWalkSpace} from '../map-preview/walk.js';
const road={type:'road',id:'r',class:'residential',width:8,points:[[0,0],[100,0],[100,100]],layer:0};
const path={...road,id:'p',class:'footway',points:[[0,30],[100,30]]};
const map={extent:{minX:-20,maxX:120,minZ:-20,maxZ:120},features:[road,path]};
test('road mesh covers every joint and endpoint at the declared plane',()=>{const p=roadTriangles(road.points,4);assert.equal(p.length,2*18+3*16*9);assert.ok(p.every(Number.isFinite));for(let i=1;i<p.length;i+=3)assert.ok(Math.abs(p[i]-.05)<1e-6);for(const [x,z] of road.points){let found=false;for(let i=0;i<p.length;i+=3)if(p[i]===x&&p[i+2]===z)found=true;assert.ok(found);}});
test('vehicle space excludes paths and rejects boundary crossing',()=>{const w=createWalkSpace(map,2.2,DRIVE_CLASSES);assert.equal(w.valid(50,30),false);assert.equal(w.valid(50,0),true);assert.equal(w.valid(50,3),false);const p=w.move({x:50,z:0},0,10);assert.ok(w.valid(p.x,p.z));assert.ok(p.z<=1.8);});
test('driver accelerates, brakes and respects rejection',()=>{const w=createWalkSpace(map,2.2,DRIVE_CLASSES),d=createDriver(w,w.spawn());for(let i=0;i<60;i++)d.step(1/60,1);assert.ok(d.get().distance>1);assert.ok(w.valid(d.get().x,d.get().z));const p=d.get();d.step(.05,1,0,false,()=>false);assert.equal(d.get().x,p.x);assert.equal(d.get().z,p.z);assert.equal(d.get().speed,0);assert.ok(d.get().damage>0);assert.equal(d.get().impacts,1);d.reset();assert.equal(d.get().damage,0);assert.throws(()=>d.step(NaN));});
