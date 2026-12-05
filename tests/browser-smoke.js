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
      const checks=await page.evaluate(()=>{
        const t=window.__test, results={};
        const step=(key,n)=>{t.keys.add(key);t.step(n);t.keys.delete(key);};
        t.reset();t.interact();
        results.enterVehicle=t.state().mode==='drive';
        const a=t.state().player;step('w',60);const b=t.state().player;
        results.drive=Math.hypot(a.x-b.x,a.z-b.z)>.5;
        t.interact();results.exitVehicle=t.state().vehicle===null;
        t.setPos(145,120);results.swim=t.state().mode==='swim';
        const c=t.state().player;step('w',30);const d=t.state().player;
        results.swimMove=Math.hypot(c.x-d.x,c.z-d.z)>.2;
        t.setPos(120,130);t.interact();results.enterBoat=t.state().mode==='boat';
        const e=t.state().player;step('w',60);const f=t.state().player;
        results.boatMove=Math.hypot(e.x-f.x,e.z-f.z)>.5;
        t.reset();t.openPanel('map');results.mapOpen=t.state().paused;
        const g=t.state().player;step('w',30);const h=t.state().player;
        results.pauseStopsMovement=g.x===h.x&&g.z===h.z;
        t.closePanel();results.mapClose=!t.state().paused;
        for(const shop of t.shopLocations()){
          t.setPos(shop.x,shop.z);const cash=t.state().cash;t.interact();
          results['purchase '+shop.name]=t.state().cash<cash;
        }
        results.finite=[t.state().player.x,t.state().player.y,t.state().player.z].every(Number.isFinite);
        results.noEngineErrors=t.summary().errors.length===0;
        return results;
      });
      console.log(legacy?'legacy':'three',JSON.stringify(checks));
      await fs.writeFile('reports/'+(legacy?'legacy':'three')+'-checks.json',JSON.stringify(checks,null,2));
      for(const [name,passed] of Object.entries(checks))assert.equal(passed,true,name);
      assert.deepEqual(errors,[]);
      if(!legacy){
        const text=await page.locator('body').innerText();
        assert.ok(text.includes('three-webgl2')&&text.includes('rapier-static-sweep'),'new engine must initialize, not silently fall back');
      }
    }finally{await page.close();}
  }
}finally{await browser.close();}
