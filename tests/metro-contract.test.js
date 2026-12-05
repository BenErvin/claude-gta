import test from 'node:test';import assert from 'node:assert/strict';
import {packMetro,verifyMetro} from '../tools/metro-pack.js';
const region={south:25.77,west:-80.14,north:25.78,east:-80.13};
const road={type:'way',id:1,tags:{highway:'residential'},geometry:[{lat:25.775,lon:-80.139},{lat:25.775,lon:-80.131}]};
const raw={elements:[road],osm3s:{timestamp_osm_base:'2026-01-01T00:00:00Z'}};
test('deduplicates shared ways and indexes multiple tiles',()=>{const p=packMetro({a:raw,b:raw},{a:region,b:region});assert.equal(p.index.uniqueFeatures,1);assert.ok(p.tiles.size>1);assert.equal(verifyMetro(p).passed,true);for(const f of p.tiles.values())assert.equal(f.length,1);});
test('missing or incomplete snapshot is rejected',()=>{assert.throws(()=>packMetro({}, {a:region}));assert.throws(()=>packMetro({a:{remark:'timeout',elements:[]}},{a:region}));});
test('conflicting features retain first snapshot and report disagreement',()=>{const p=packMetro({a:raw,b:{elements:[{...road,tags:{highway:'primary'}}]}},{a:region,b:region});assert.deepEqual(p.index.conflictingFeatureIds,['way/1']);assert.equal(p.index.uniqueFeatures,1);assert.equal(verifyMetro(p).passed,true);});
