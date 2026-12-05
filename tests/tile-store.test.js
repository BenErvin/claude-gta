import test from 'node:test';import assert from 'node:assert/strict';
import {createTileStore} from '../metro-preview/tile-store.js';
const index={tileSize:256,tiles:{'0,0':{file:'a',features:1},'1,0':{file:'b',features:1},'2,0':{file:'c',features:1}}};
const load=async file=>({schema:1,key:({a:'0,0',b:'1,0',c:'2,0'})[file],features:[{id:'shared'}]});
test('tile loader deduplicates, evicts and reuses',async()=>{const s=createTileStore(index,load,{radius:0,maxCache:2});assert.equal((await s.update(1,1)).features.length,1);await s.update(2,2);assert.equal(s.stats().loads,1);await s.update(257,1);await s.update(513,1);assert.equal(s.stats().cached,2);assert.equal(s.stats().active,1);assert.equal(s.stats().loads,3);});
test('obsolete requests cannot replace newer view',async()=>{const s=createTileStore(index,async file=>{if(file==='a')await new Promise(r=>setTimeout(r,20));return load(file);},{radius:0,maxCache:2});const a=s.update(1,1),b=s.update(257,1);assert.equal((await b).keys[0],'1,0');assert.equal(await a,null);});
test('duplicate feature references across neighboring tiles render once',async()=>{const s=createTileStore(index,load,{radius:1,maxCache:9});const r=await s.update(257,1);assert.equal(r.keys.length,3);assert.equal(r.features.length,1);});
