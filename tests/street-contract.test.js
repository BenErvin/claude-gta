import test from 'node:test';import assert from 'node:assert/strict';
import {planStreetDetails} from '../map-preview/street-plan.js';
const poly=(id,type,points,height)=>({id,type,points,height,bounds:{minX:Math.min(...points.map(p=>p[0])),maxX:Math.max(...points.map(p=>p[0])),minZ:Math.min(...points.map(p=>p[1])),maxZ:Math.max(...points.map(p=>p[1]))}});
const map={extent:{minX:-30,maxX:100,minZ:-30,maxZ:100},features:[{type:'road',id:'r',width:6,points:[[0,0],[80,0]],layer:0},poly('b','building',[[12,7],[26,7],[26,18],[12,18],[12,7]],9),poly('p','park',[[30,5],[78,5],[78,25],[30,25],[30,5]])]};
test('signs attach to fictional storefront facades and park props avoid roads',()=>{const p=planStreetDetails(map,{x:0,z:0},[]);assert.equal(p.signs.length,1);assert.ok(p.props.length>0);assert.ok(p.valid());assert.ok(p.props.every(o=>o.z>=5));assert.deepEqual(p, {...p,signs:planStreetDetails(map,{x:0,z:0},[]).signs,props:planStreetDetails(map,{x:0,z:0},[]).props});});
test('existing palms are kept clear of new furniture',()=>{const p=planStreetDetails(map,{x:0,z:0},[{x:32,z:7}]);assert.ok(p.props.every(o=>Math.hypot(o.x-32,o.z-7)>=3));});
