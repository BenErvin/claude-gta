import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
await fs.mkdir('reports',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
  for(const legacy of [false,true]){
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    try{
      await page.goto('http://127.0.0.1:4173/?test=1'+(legacy?'&engine=legacy':''));
      await page.waitForFunction(()=>!!window.__test,{},{timeout:30000});
      await page.evaluate(()=>window.__test.start());
      await page.waitForFunction(()=>window.__test.state().frame>5);
      const before=await page.evaluate(()=>window.__test.state());
      await page.evaluate(()=>{window.__test.keys.add('w');window.__test.step(30);window.__test.keys.delete('w');});
      const after=await page.evaluate(()=>window.__test.state());
      const summary=await page.evaluate(()=>window.__test.summary());
      await page.screenshot({path:'reports/'+(legacy?'legacy':'three')+'.png'});
      await fs.writeFile('reports/'+(legacy?'legacy':'three')+'.json',JSON.stringify({before,after,summary,errors},null,2));
      assert.ok([after.player.x,after.player.y,after.player.z].every(Number.isFinite));
      assert.ok(Math.hypot(after.player.x-before.player.x,after.player.z-before.player.z)>.2,'player should move');
      assert.deepEqual(errors,[]);
      if(!legacy){
        const text=await page.locator('body').innerText();
        assert.ok(text.includes('three-webgl2')&&text.includes('rapier-static-sweep'),'new engine must initialize, not silently fall back');
      }
    }finally{await page.close();}
  }
}finally{await browser.close();}
