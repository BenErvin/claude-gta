import {chromium} from 'playwright';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
await fs.mkdir('metro-reports',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await p.goto('http://127.0.0.1:4185/');await p.waitForFunction(()=>window.__metro?.stats().frames>0,{},{timeout:90000});
 const reports=[];
 for(const name of ['southBeach','downtown','brickell','port','bay','southBeach']){
  const before=await p.evaluate(()=>window.__metro.stats().frames);
  await p.evaluate(name=>window.__metro.district(name),name);
  await p.waitForFunction(n=>window.__metro.stats().frames>n,before,{timeout:45000});
  const r=await p.evaluate(()=>window.__metro.stats());
  reports.push({name,...r});assert.ok(r.active<=49&&r.cached<=64);assert.equal(r.features,r.unique);assert.ok(r.features>0);assert.ok(r.drawCalls>0);assert.equal(await p.locator('#error').textContent(),'');
  await p.screenshot({path:'metro-reports/'+name+'.png'});
 }
 await fs.writeFile('metro-reports/streaming.json',JSON.stringify(reports,null,2));
 console.log('Streaming audit '+JSON.stringify(reports));assert.deepEqual(errors.filter(e=>!e.includes('favicon.ico')),[]);
}finally{await browser.close();}
