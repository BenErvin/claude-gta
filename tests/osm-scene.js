import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
await fs.mkdir('map-reports',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4183/scene.html');
 await page.waitForFunction(()=>window.__survey?.metrics().frames>0,{},{timeout:45000});
 const data=await page.evaluate(()=>({report:window.__survey.report,metrics:window.__survey.metrics(),counts:window.__survey.counts,source:window.__survey.source}));
 await fs.writeFile('map-reports/scene-audit.json',JSON.stringify(data,null,2));
 console.log(JSON.stringify(data));
 assert.equal(data.report.failed.length,0);
 assert.equal(data.report.buildings,data.counts.building);
 assert.equal(data.report.groundRoadWays+data.report.bridgeWays+data.report.tunnelWays,data.counts.road);
 assert.ok(data.metrics.triangles>1000);assert.ok(data.metrics.drawCalls>0);
 await page.screenshot({path:'map-reports/overview.png'});
 const streetFrame=await page.evaluate(()=>window.__survey.metrics().frames);
 await page.locator('#street').click();await page.waitForFunction(n=>window.__survey.metrics().frames>n,streetFrame);
 await page.screenshot({path:'map-reports/street.png'});
 const n=await page.evaluate(()=>window.__survey.metrics().frames);await page.locator('#grid').click();await page.waitForFunction(n=>window.__survey.metrics().frames>n,n);
 assert.match(await page.locator('#grid').textContent(),/on/);assert.deepEqual(errors,[]);
 await page.locator('#walk').click();
 const start=await page.evaluate(()=>window.__survey.walk.state());
 assert.ok(start.walking&&start.valid);
 const result=await page.evaluate(()=>{
  const survey=window.__survey,w=survey.walk,p=w.state();
  const frameBefore=survey.metrics().frames;
  w.step(-Math.sin(p.yaw)*8,-Math.cos(p.yaw)*8);
  const moved=w.state();w.step(Math.cos(p.yaw)*18,-Math.sin(p.yaw)*18);
  return {start:p,moved,edge:w.state(),segments:w.segments,frameBefore};
 });
 assert.ok(result.moved.distance>=7.9&&result.moved.valid);
 assert.ok(result.edge.valid);
 // Capture the baseline before movement, not after its on-demand render.
 await fs.writeFile('map-reports/walker-audit.json',JSON.stringify(result,null,2));
 await page.waitForFunction(n=>window.__survey.metrics().frames>n,result.frameBefore);
 await page.screenshot({path:'map-reports/walker.png'});
 console.log('Walk audit',JSON.stringify(result));
 assert.deepEqual(errors,[]);
 await page.locator('#fit').click();
 assert.equal(await page.evaluate(()=>window.__survey.walk.state().walking),false);
 const drive=await page.evaluate(()=>{
   const s=window.__survey,d=s.drive,frameBefore=s.metrics().frames;
   d.enter();const start=d.state();
   for(let i=0;i<100;i++)d.step(1/60,1,0,false);
   const moved=d.state();
   for(let i=0;i<45;i++)d.step(1/60,0,0,true);
   return {start,moved,braked:d.state(),physics:s.physics.report,segments:d.segments,frameBefore};
 });
 await fs.writeFile('map-reports/drive-audit.json',JSON.stringify(drive,null,2));
 console.log('Drive audit',JSON.stringify(drive));
 assert.ok(drive.start.driving&&drive.start.valid&&drive.start.hasRoad);
 assert.ok(drive.moved.distance>2&&drive.moved.valid&&drive.moved.hasRoad);
 assert.ok(Math.abs(drive.braked.speed)<.1&&drive.braked.valid);
 assert.ok(drive.physics.wallMeshes>0&&drive.physics.roadMeshes>0);
 await page.waitForFunction(n=>window.__survey.metrics().frames>n,drive.frameBefore);
 await page.screenshot({path:'map-reports/driver.png'});
 const exited=await page.evaluate(()=>window.__survey.drive.exit());
 if(exited){assert.equal(await page.evaluate(()=>window.__survey.walk.state().valid),true);}
 else{await page.locator('#walk').click();assert.equal(await page.evaluate(()=>window.__survey.walk.state().valid),true);}
 assert.deepEqual(errors,[]);
 const visual=await page.evaluate(()=>window.__survey.visual.report);
 assert.ok(visual.windows>1000&&visual.illuminatedWindows>0);
 assert.ok(visual.palms>0);
 await page.locator('#tour').click();
 const tour=await page.evaluate(()=>{
  const s=window.__survey,w=s.walk,baseline=s.metrics().frames;
  for(const p of s.tour.points){const q=w.state();w.step(p.x-q.x,p.z-q.z);}
  return {state:s.tour.state(),player:w.state(),baseline};
 });
 assert.ok(tour.state.finished&&tour.state.reward===100&&tour.player.valid);
 await page.waitForFunction(n=>window.__survey.metrics().frames>n,tour.baseline);
 await page.screenshot({path:'map-reports/detail-day.png'});
 for(const mode of ['Golden hour','Night']){
   const frame=await page.evaluate(()=>window.__survey.metrics().frames);
   await page.locator('#light').click();
   await page.waitForFunction(n=>window.__survey.metrics().frames>n,frame);
   assert.equal(await page.evaluate(()=>window.__survey.visual.lighting()),mode);
   await page.screenshot({path:'map-reports/detail-'+mode.toLowerCase().replace(' ','-')+'.png'});
 }
 await fs.writeFile('map-reports/visual-audit.json',JSON.stringify({visual,tour},null,2));
 console.log('Visual audit',JSON.stringify({visual,tour}));
 assert.deepEqual(errors,[]);
 const population=await page.evaluate(()=>{
  const p=window.__survey.population,before=p.state();
  for(let i=0;i<120;i++)p.tick(1/60);
  const after=p.state(),moved=after.filter((a,i)=>Math.hypot(a.x-before[i].x,a.z-before[i].z)>.1).length;
  return {report:p.report(),moved,valid:p.valid()};
 });
 assert.ok(population.report.people>=30&&population.report.people<=64);
 assert.ok(population.report.nearSpawn>0&&population.report.styles>=6);
 assert.equal(population.valid,true);assert.ok(population.moved>=population.report.people*.8);
 await page.locator('#walk').click();
 await page.screenshot({path:'map-reports/ambient-people.png'});
 await fs.writeFile('map-reports/population-audit.json',JSON.stringify(population,null,2));
 console.log('Population audit',JSON.stringify(population));
 assert.deepEqual(errors,[]);
 const traffic=await page.evaluate(()=>{
  const t=window.__survey.traffic,before=t.state();
  for(let i=0;i<120;i++)t.tick(1/60,[]);
  const after=t.state();
  const moved=after.filter((a,i)=>!a.stationary&&Math.hypot(a.x-before[i].x,a.z-before[i].z)>.1).length;
  const parkedStable=after.every((a,i)=>!a.stationary||(a.x===before[i].x&&a.z===before[i].z));
  const c=after.find(a=>!a.stationary);let yields=false;
  if(c){t.tick(.1,[c]);const n=t.state().find(a=>a.id===c.id);yields=n.x===c.x&&n.z===c.z;}
  return {report:t.report(),valid:t.valid(),moved,parkedStable,yields};
 });
 assert.ok(traffic.report.moving>0&&traffic.report.parked>0);
 assert.ok(traffic.report.vehicles<=32);
 assert.ok(traffic.moved>=traffic.report.moving*.8);
 assert.ok(traffic.valid&&traffic.parkedStable&&traffic.yields);
 await page.screenshot({path:'map-reports/ambient-traffic.png'});
 await fs.writeFile('map-reports/traffic-audit.json',JSON.stringify(traffic,null,2));
 console.log('Traffic audit',JSON.stringify(traffic));
 assert.deepEqual(errors,[]);
 const streets=await page.evaluate(()=>{const s=window.__survey.streets;return {report:s.report,valid:s.valid(),textureCount:s.textureCount,enabled:s.textureEnabled()};});
 assert.ok(streets.report.storefrontSigns>0&&streets.report.brands>0);
 assert.ok(streets.report.benches+streets.report.lamps+streets.report.bins>0);
 assert.ok(streets.valid&&streets.enabled&&streets.textureCount===6);
 await page.locator('#walk').click();
 await page.locator('#corridor').click();
 assert.match(await page.locator('#corridor').textContent(),/off/);
 await page.locator('#light').click();
 await page.waitForFunction(()=>window.__survey.visual.lighting()==='Daylight');
 await page.locator('#textures').click();
 assert.equal(await page.evaluate(()=>window.__survey.streets.textureEnabled()),false);
 await page.locator('#textures').click();
 assert.equal(await page.evaluate(()=>window.__survey.streets.textureEnabled()),true);
 await page.screenshot({path:'map-reports/street-details.png'});
 await fs.writeFile('map-reports/street-audit.json',JSON.stringify(streets,null,2));
 console.log('Street audit',JSON.stringify(streets));
 assert.deepEqual(errors,[]);
 const initial=await page.evaluate(()=>window.__survey.shops.state());
 assert.equal(initial.stores.length,3);assert.equal(initial.balance,100);
 const shops=[];
 for(const store of initial.stores){
   await page.locator('#shop-select').selectOption(store.id);
   await page.locator('#shop-visit').click();
   assert.ok(await page.evaluate(()=>window.__survey.walk.state().valid));
   const baseline=await page.evaluate(()=>window.__survey.metrics().frames);
   await page.locator('#shop-enter').click();
   await page.waitForFunction(()=>document.querySelector('#shop-panel').open);
   await page.waitForFunction(n=>window.__survey.metrics().frames>n,baseline);
   const before=await page.evaluate(()=>window.__survey.shops.state());
   const pos=await page.evaluate(()=>window.__survey.walk.state());
   await page.keyboard.press('w');
   await page.evaluate(()=>window.__survey.walk.step(1,0));
   const stopped=await page.evaluate(()=>window.__survey.walk.state());
   assert.equal(stopped.x,pos.x);assert.equal(stopped.z,pos.z);
   const item=store.items[0];await page.locator('[data-item="'+item.id+'"]').click();
   const after=await page.evaluate(()=>window.__survey.shops.state());
   assert.equal(after.balance,before.balance-item.price);
   assert.equal(after.inventory[item.id],1);
   assert.equal(after.stores.find(s=>s.id===store.id).items[0].stock,7);
   await page.screenshot({path:'map-reports/shop-'+store.id+'.png'});
   await page.locator('#shop-exit').click();
   assert.equal(await page.evaluate(()=>window.__survey.shops.state().active),null);
   assert.ok(await page.evaluate(()=>window.__survey.walk.state().valid));
   shops.push({id:store.id,item:item.id,balance:after.balance});
 }
 const final=await page.evaluate(()=>window.__survey.shops.state());
 assert.equal(final.purchases,3);assert.equal(final.balance,85);
 await fs.writeFile('map-reports/shops-audit.json',JSON.stringify({shops,final},null,2));
 console.log('Shops audit',JSON.stringify({shops,balance:final.balance,inventory:final.inventory}));
 assert.deepEqual(errors,[]);
 const model=await page.evaluate(()=>({models:window.__survey.models.report,population:window.__survey.population.report()}));
 assert.ok(model.models.characterParts>=25);
 assert.equal(model.models.vehicles.length,3);
 assert.equal(model.population.instancedPartTypes,8);
 await page.locator('#walk').click();
 await page.screenshot({path:'map-reports/articulated-character.png'});
 for(const [i,name] of ['Aster','Mistral','Cove'].entries()){
  await page.locator('#vehicle-model').selectOption(String(i));await page.locator('#drive').click();
  assert.equal(await page.evaluate(()=>window.__survey.models.selected()),name);
  const s=await page.evaluate(()=>{const d=window.__survey.drive;for(let k=0;k<30;k++)d.step(1/60,1,0,false);return d.state();});
  assert.ok(s.valid&&s.hasRoad&&Number.isFinite(s.speed)&&s.distance>0);
  await page.screenshot({path:'map-reports/vehicle-'+name+'.png'});
 }
 await fs.writeFile('map-reports/model-audit.json',JSON.stringify(model,null,2));
 console.log('Model audit',JSON.stringify(model));
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
