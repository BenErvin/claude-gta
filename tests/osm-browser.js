import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('map-reports',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--mute-audio']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4183/');
 await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('features ·'),{},{timeout:20000});
 const status=await page.locator('#status').textContent();
 assert.match(status,/features · .* tiles/);
 await page.screenshot({path:'map-reports/south-beach.png'});
 await page.locator('#grid').click();
 await page.locator('#plus').click();
 assert.match(await page.locator('#grid').textContent(),/on/);
 await page.screenshot({path:'map-reports/south-beach-tiles.png'});
 assert.deepEqual(errors,[]);
 console.log('Map inspector loaded:',status);
}finally{await browser.close();}
