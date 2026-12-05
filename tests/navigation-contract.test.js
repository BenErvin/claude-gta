import test from 'node:test';import assert from 'node:assert/strict';import {makeRoadGraph} from '../map-preview/navigation.js';
const seg=(a,b)=>({a,b,len:Math.hypot(b[0]-a[0],b[1]-a[1])});
test('navigation follows connected centerline nodes and avoids longer alternatives',()=>{const g=makeRoadGraph([seg([0,0],[10,0]),seg([10,0],[20,0]),seg([0,0],[0,20]),seg([0,20],[20,0])]);const r=g.route({x:0,z:0},{x:20,z:0});assert.equal(r.length,20);assert.deepEqual(r.points,[[0,0],[10,0],[20,0]]);});
test('unconnected roads and out-of-range points produce no route',()=>{const g=makeRoadGraph([seg([0,0],[10,0]),seg([30,0],[40,0])]);assert.equal(g.route({x:0,z:0},{x:40,z:0}),null);assert.equal(g.route({x:1000,z:0},{x:0,z:0}),null);});
