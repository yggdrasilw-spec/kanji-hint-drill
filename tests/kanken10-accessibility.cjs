const assert=require('node:assert/strict');
let playwright;
try { playwright=require('playwright'); }
catch { playwright=require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'); }

(async()=>{
  const browser=await playwright.chromium.launch({headless:true,channel:process.env.KANKEN_TEST_BROWSER || 'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1024,height:600}}), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(new URL('kanken10/',process.env.APP_URL || 'http://127.0.0.1:8897/').href);
    await page.locator('#start-mock').click();
    const panel=page.locator('.grade10-step-panel');
    await panel.waitFor();
    const prompt=page.locator('.context-prompt'), before=await prompt.innerText();
    const field=panel.locator('input:visible');
    await field.fill('あお');
    await page.getByRole('button',{name:'つぎの よみ',exact:true}).click();
    assert.equal(await field.inputValue(),'');
    assert.equal(await prompt.innerText(),before);
    assert.equal(await page.locator('[data-reading-slot][aria-current="true"]').getAttribute('data-reading-slot'),'1');
    await page.getByRole('button',{name:'ひとつ まえ',exact:true}).click();
    assert.equal(await field.inputValue(),'あお');
    for(const [width,height] of [[1024,600],[390,844],[320,650]]){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>scrollTo(0,0));
      const a=await prompt.boundingBox(),c=await field.boundingBox();
      assert.ok(a.y+a.height<=height && c.y+c.height<=height,JSON.stringify({width,height,prompt:a,answer:c}));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    await page.setViewportSize({width:1024,height:600});
    await page.locator('#jump').click();
    await page.locator('#jump-list button').last().click();
    await page.locator('#open-settings').click();
    await page.locator('[data-setting=left]').check();
    await page.locator('#settings button.primary').click();
    await page.setViewportSize({width:320,height:650});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'phone writing pads must not overlap');
    await page.setViewportSize({width:1024,height:600});
    const [a,c]=await page.locator('.friendly-ink-frame canvas').all();
    await a.scrollIntoViewIfNeeded();
    const x=await a.boundingBox(),y=await c.boundingBox();
    await page.mouse.move(x.x+x.width/2,x.y+x.height/2);
    await page.mouse.down();
    await page.mouse.move(y.x+y.width/2,y.y+y.height/2,{steps:10});
    await page.mouse.up();
    const aTools=a.locator('../..').locator('.ink-tools'), cTools=c.locator('../..').locator('.ink-tools');
    assert.equal(await aTools.locator('span').innerText(),'1かく');
    assert.equal(await cTools.locator('span').innerText(),'0かく');
    await aTools.getByRole('button',{name:'ひとつ もどす',exact:true}).click();
    assert.equal(await aTools.locator('span').innerText(),'0かく');
    assert.deepEqual(errors,[]);
    console.log('PASS: 10級 reading stays in view; cross-square strokes and undo stay with one answer.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
