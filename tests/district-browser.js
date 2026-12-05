import {chromium} from 'playwright';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
await fs.mkdir('map-reports',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const reports=[];
try{
 for(const district of ['southBeach','downtown','brickell']){
  const p=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];p.setDefaultTimeout(120000);p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:4183/scene.html?debug=1&district='+district);
  await p.waitForFunction(()=>window.__survey?.world&&window.__survey.metrics().frames>0,{},{timeout:120000});
  await p.locator('#walk').click();
  const walk=await p.evaluate(()=>{const w=window.__survey.walk,a=w.state();const moved=w.step(-Math.sin(a.yaw)*3,-Math.cos(a.yaw)*3);return {moved,state:w.state()};});
  assert.ok(walk.state.valid&&walk.moved>2.8);
  await p.locator('#map-open').click();await p.waitForFunction(()=>window.__survey.world.paused());
  const before=await p.evaluate(()=>window.__survey.walk.state());
  await p.evaluate(()=>window.__survey.walk.step(2,0));
  assert.deepEqual(await p.evaluate(()=>window.__survey.walk.state()),before);
  await p.locator('#route-target').selectOption('walk-2');
  assert.ok(await p.locator('#route-status').textContent());
  const map=await p.evaluate(()=>window.__survey.world.map());assert.ok(map.nodes>0);
  await p.locator('#map-canvas').hover();await p.mouse.wheel(0,-350);
  assert.ok((await p.evaluate(()=>window.__survey.world.map())).zoom>1);
  await p.locator('#map-reset').click();assert.equal(await p.evaluate(()=>window.__survey.world.map().zoom),1);
  await p.screenshot({timeout:120000,path:'map-reports/map-'+district+'.png'});
  await p.locator('#map-close').click();await p.waitForFunction(()=>!window.__survey.world.paused());
  await p.locator('#drive').click();
  const drive=await p.evaluate(()=>{const d=window.__survey.drive;for(let i=0;i<60;i++)d.step(1/60,1,0,false);return d.state();});
  assert.ok(drive.valid&&drive.hasRoad&&drive.distance>1);
  await p.screenshot({timeout:120000,path:'map-reports/play-'+district+'.png'});
  const result=await p.evaluate(()=>({district:window.__survey.world.district,counts:window.__survey.counts,metrics:window.__survey.metrics(),failed:window.__survey.report.failed.length}));
  assert.equal(result.district,district);assert.equal(result.failed,0);assert.deepEqual(errors,[]);
  reports.push({...result,walk:walk.moved,drive:drive.distance,map});await p.close();
 }
 await fs.writeFile('map-reports/district-play-audit.json',JSON.stringify(reports,null,2));console.log('District play audit',JSON.stringify(reports));
}finally{await browser.close();}
