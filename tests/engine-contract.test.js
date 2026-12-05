import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initializePhysics} from '../engine.js';
test('fixed wall blocks motion before crossing and clear sweep stays unobstructed',async()=>{
  const p=await initializePhysics([{x:2,y:0,z:0,w:1,h:2,d:8}]);
  try {
    assert.equal(p.colliderCount,1);
    const hit=p.sweep(0,0,0,5,0,.34);
    assert.ok(hit>0 && hit<.35);
    assert.equal(p.sweep(0,0,0,-5,0,.34),1);
    assert.equal(p.sweep(0,0,0,0,0,.34),1);
  }finally{p.dispose();}
});
test('invalid geometry rejected',async()=>{await assert.rejects(initializePhysics([{x:0,y:0,z:0,w:0,h:1,d:1}]),/Invalid static collider/);});
