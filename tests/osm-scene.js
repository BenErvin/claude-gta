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
 await page.locator('#street').click();await page.waitForFunction(n=>window.__survey.metrics().frames>n,data.metrics.frames);
 await page.screenshot({path:'map-reports/street.png'});
 const n=await page.evaluate(()=>window.__survey.metrics().frames);await page.locator('#grid').click();await page.waitForFunction(n=>window.__survey.metrics().frames>n,n);
 assert.match(await page.locator('#grid').textContent(),/on/);assert.deepEqual(errors,[]);
}finally{await browser.close();}
