import {chromium} from 'playwright';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
await fs.mkdir('retro-reports',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1152,height:768}}),errors=[];page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4183/roster.html');
 await page.waitForFunction(()=>window.__roster?.report().frames>0);
 const roster=await page.evaluate(()=>window.__roster.report());
 assert.equal(roster.models,16);assert.ok(roster.triangles.every(t=>t>=500&&t<=2500));assert.ok(roster.bones.every(n=>n===9));
 await page.screenshot({path:'retro-reports/roster-front.png',timeout:120000});
 await page.locator('#rotate').click();await page.locator('#pose').click();
 assert.ok(await page.evaluate(()=>window.__roster.report().posed));
 await page.screenshot({path:'retro-reports/roster-side-pose.png',timeout:120000});
 await page.goto('http://127.0.0.1:4183/scene.html');
 await page.waitForFunction(()=>window.__survey?.walk.state().walking&&window.__survey.metrics().frames>0,{},{timeout:120000});
 const scene=await page.evaluate(()=>({report:window.__survey.report,metrics:window.__survey.metrics(),state:window.__survey.walk.state(),compact:document.body.classList.contains('compact-hud')}));
 assert.ok(scene.compact&&scene.state.valid&&scene.report.retro.diffuseFirst);
 assert.ok(scene.report.retro.architecture.bands>0&&scene.report.retro.architecture.awnings>0);
 assert.ok(scene.report.streetQuality.nearSpawn>0);
 await page.screenshot({path:'retro-reports/retro-daylight.png',timeout:120000});
 await page.locator('#light').click();await page.waitForFunction(()=>window.__survey.visual.lighting()==='Golden hour');
 await page.screenshot({path:'retro-reports/retro-sunset.png',timeout:120000});
 await page.locator('#drive').click();await page.waitForFunction(()=>window.__survey.drive.state().driving);
 await page.screenshot({path:'retro-reports/retro-driving.png',timeout:120000});
 await fs.writeFile('retro-reports/audit.json',JSON.stringify({roster,scene,errors},null,2));console.log('Retro art audit',JSON.stringify({roster,scene,errors}));
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
