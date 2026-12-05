import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
await fs.mkdir('stress-reports',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const report={environment:'GitHub-hosted Linux Chromium, software rendering; not M-series hardware',scope:'Repeated walking, driving and showroom transitions. No swimming, elevated bridges, or exhaustive collision sweeps.',laps:[],errors:[],complete:false};
const delay=ms=>new Promise(r=>setTimeout(r,ms));
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.on('pageerror',e=>report.errors.push(e.message));
 await page.goto('http://127.0.0.1:4183/scene.html');
 await page.waitForFunction(()=>window.__survey?.performance&&window.__survey.metrics().frames>0,{},{timeout:90000});
 const call=async f=>page.evaluate(f);
 const snapshot=()=>call(()=>({metrics:window.__survey.metrics(),performance:window.__survey.performance.summary(),walk:window.__survey.walk.state(),drive:window.__survey.drive.state()}));
 const waitFrames=async(n=3)=>{const before=await call(()=>window.__survey.metrics().frames);await page.waitForFunction(({before,n})=>window.__survey.metrics().frames>=before+n,{before,n},{timeout:90000});};
 async function visitAll(){
  const stores=await call(()=>window.__survey.shops.state().stores.map(s=>s.id));
  for(const id of stores){
   await page.locator('#shop-select').selectOption(id);await page.locator('#shop-visit').click();await page.locator('#shop-enter').click();
   await page.waitForFunction(()=>document.querySelector('#shop-panel').open);
   assert.ok(await call(()=>window.__survey.shops.room().valid));
   await page.keyboard.down('w');await delay(350);await page.keyboard.up('w');
   await page.locator('#shop-exit').click();assert.equal(await call(()=>window.__survey.shops.state().active),null);
  }
 }
 // Warm every room and car design before baseline resource counting.
 await visitAll();
 for(const i of ['0','1','2']){await page.locator('#vehicle-model').selectOption(i);await page.locator('#drive').click();await waitFrames();}
 await page.locator('#walk').click();await waitFrames();report.baseline=(await snapshot()).metrics;
 const begin=Date.now();
 for(let lap=0;lap<5;lap++){
  const r={lap:lap+1};
  await page.locator('#walk').click();await call(()=>window.__survey.performance.reset());
  for(const k of ['w','s','a','d','w']){await page.keyboard.down(k);await delay(8000);await page.keyboard.up(k);}
  r.walk=await snapshot();assert.ok(r.walk.walk.valid&&Number.isFinite(r.walk.walk.distance));
  await page.locator('#vehicle-model').selectOption(String(lap%3));await page.locator('#drive').click();await call(()=>window.__survey.performance.reset());
  for(const k of ['w','s','w','s','w']){await page.keyboard.down(k);await delay(8000);await page.keyboard.up(k);}
  await page.keyboard.down(' ');await delay(1000);await page.keyboard.up(' ');
  r.drive=await snapshot();assert.ok(r.drive.drive.valid&&Number.isFinite(r.drive.drive.speed));
  await visitAll();await page.locator('#walk').click();await waitFrames();r.resources=(await snapshot()).metrics;
  report.laps.push(r);await fs.writeFile('stress-reports/audit.json',JSON.stringify(report,null,2));
  console.log('Stress lap',JSON.stringify({lap:r.lap,walk:r.walk.performance,drive:r.drive.performance,resources:r.resources}));
 }
 // Ensure at least 10 elapsed minutes of active-session testing, with additional movement.
 if(Date.now()-begin<600000){
  await call(()=>window.__survey.performance.reset());
  let i=0;
  while(Date.now()-begin<600000){const k=i++%2?'s':'w';await page.keyboard.down(k);await delay(Math.min(5000,Math.max(0,600000-(Date.now()-begin))));await page.keyboard.up(k);}
  report.extra=await snapshot();
 }
 report.elapsedSeconds=(Date.now()-begin)/1000;
 const metrics=report.laps.map(l=>l.resources),keys=['geometries','textures'];
 report.resourceCountDrift=Object.fromEntries(keys.map(k=>[k,Math.max(...metrics.map(m=>Math.abs(m[k]-report.baseline[k])/Math.max(1,report.baseline[k])))]));
 report.resourceCountsWithinFivePercent=keys.every(k=>report.resourceCountDrift[k]<=.05);
 const profiles=report.laps.flatMap(l=>[l.walk.performance,l.drive.performance]).concat(report.extra?[report.extra.performance]:[]);
 assert.ok(profiles.every(p=>p.samples>0&&Number.isFinite(p.peakMs)));
 report.noObservedFrameOver25Ms=profiles.every(p=>p.spikesOver25Ms===0);
 report.maxObservedFrameMs=Math.max(...profiles.map(p=>p.peakMs));
 report.complete=true;
 await page.screenshot({path:'stress-reports/final.png'});
 assert.deepEqual(report.errors,[]);
 console.log('Stress audit',JSON.stringify({elapsedSeconds:report.elapsedSeconds,resourceCountsWithinFivePercent:report.resourceCountsWithinFivePercent,resourceCountDrift:report.resourceCountDrift,noObservedFrameOver25Ms:report.noObservedFrameOver25Ms,maxObservedFrameMs:report.maxObservedFrameMs}));
}finally{await fs.writeFile('stress-reports/audit.json',JSON.stringify(report,null,2));await browser.close();}
