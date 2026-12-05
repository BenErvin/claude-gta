import test from 'node:test';
import assert from 'node:assert/strict';
import {ORIGIN,project,normalize,verify,REGIONS} from '../tools/osm-normalize.js';
const g=(dx,dz)=>({lat:ORIGIN.lat-dz/110780,lon:ORIGIN.lon+dx/100300});
const way=(id,tags,coords)=>({type:'way',id,tags,geometry:coords.map(([x,z])=>g(x,z))});
const fixture={elements:[
 way(1,{highway:'residential',lanes:'2'},[[0,0],[600,0]]),
 way(2,{building:'yes',height:'12'},[[1,20],[20,20],[20,40],[1,40],[1,20]]),
 way(3,{highway:'primary',bridge:'yes',layer:'1'},[[0,60],[600,60]]),
 way(4,{natural:'coastline'},[[0,100],[0,600]]),
 way(5,{building:'yes'},[[1,1],[2,2],[3,3]]),
 way(1,{highway:'residential'},[[0,0],[10,0]]),
 way(6,{highway:'footway'},[[20000,20000],[21000,21000]])
]};
test('metric axes and approximate scale',()=>{assert.deepEqual(project(ORIGIN.lat,ORIGIN.lon),[0,0]);const p=project(g(100,100).lat,g(100,100).lon);assert.ok(Math.abs(p[0]-100)<1&&Math.abs(p[1]-100)<1);});
test('normalized geometry, provenance and explicit estimates',()=>{const m=normalize(fixture);assert.deepEqual(m.report.counts,{road:2,building:1,coastline:1});assert.equal(m.report.bridgeWays,1);assert.equal(m.report.rejected.openPolygon,1);assert.equal(m.report.rejected.duplicate,1);assert.equal(m.report.rejected.outside,1);assert.equal(m.features.find(f=>f.id==='way/2').heightSource,'osm-height');assert.equal(m.features.find(f=>f.id==='way/1').width,6.4);assert.equal(m.source.license,'ODbL-1.0');assert.ok(m.tiles['0,0'].includes('way/1'));assert.ok(m.tiles['2,0'].includes('way/1'));assert.equal(verify(m).passed,true);});
test('invalid responses and corrupt tile indexes fail',()=>{assert.throws(()=>normalize({remark:'timeout',elements:[]}));const m=normalize(fixture);m.tiles['0,0'].push('missing');assert.equal(verify(m).passed,false);});
