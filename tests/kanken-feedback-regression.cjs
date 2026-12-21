const assert = require('node:assert/strict');
let playwright;
try { playwright = require('playwright'); }
catch { playwright = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'); }
const root = new URL(process.env.APP_URL || 'http://127.0.0.1:8897/');
const kana = require('../data/kana.json').glyphs;
(async () => {
  const browser = await playwright.chromium.launch({headless:true,channel:'msedge'});
  try {
    const page = await browser.newPage({viewport:{width:1024,height:600}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const readBank = grade => grade === 10 ? require('../kanken10/data/kanken10-questions.json') : require('../kanken9/data/questions.json');
    const start = async grade => {
      await page.goto(new URL('kanken'+grade+'/',root).href);
      await page.locator('#home h1').waitFor();
      await page.click('#open-settings');
      await page.selectOption('#kana-mode','handwriting');
      await page.locator('#settings button.primary').click();
      await page.evaluate(() => { Math.random = () => .999999; });
      await page.click('#start-mock');
      const id = await page.locator('#question').getAttribute('data-question');
      return readBank(grade).questions.find(q=>q.id===id);
    };
    const write = async (text,canvasIndex,rows) => {
      const canvas = page.locator('#question .kana-writing canvas').nth(canvasIndex);
      await canvas.scrollIntoViewIfNeeded();
      const guide = canvas.locator('..').locator('.friendly-ink-guide');
      const box = await (await guide.count() ? guide : canvas).boundingBox();
      const paths = [...text].map(char=>kana[char].paths);
      const samples = await page.evaluate(async ({url,paths})=>{
        const {referenceStrokes} = await import(url);
        return paths.map(referenceStrokes);
      },{url:new URL('shared/kanjivg-view.mjs',root).href,paths});
      for (const [row,strokes] of samples.entries()) for (const stroke of strokes) {
        const move = p => page.mouse.move(box.x+p.x*box.width/109,box.y+(row+p.y/109)*box.height/rows);
        await move(stroke[0]);
        await page.mouse.down();
        for (const p of stroke.slice(1)) await move(p);
        await page.mouse.up();
      }
    };
    const q10 = await start(10);
    const field = page.locator('#question .reading-input').first();
    await write(q10.answer,0,3);
    // Actual model, with no click on the recognition button.
    await page.waitForFunction(answer=>document.querySelector('#question .reading-input').value===answer,q10.answer);
    await write('あ',0,3);
    await field.fill('てがき');
    await page.waitForTimeout(1100);
    assert.equal(await field.inputValue(),'てがき','automatic recognition must not overwrite keyboard edits');
    await page.click('#next');
    assert.notEqual(await page.locator('#question').getAttribute('data-question'),q10.id);
    for (const grade of [5,6,7,8]) {
      await page.setViewportSize({width:1024,height:600});
      await start(grade);
      for (const [width,height] of [[1024,600],[390,844],[320,650]]) {
        await page.setViewportSize({width,height});
        await page.evaluate(()=>scrollTo(0,0));
        assert.equal(await page.locator('#question .kana-wrap canvas').count(),2);
        const next=await page.locator('#next').boundingBox();
        assert.ok(next.y>=0 && next.y+next.height<=height+1,'grade '+grade+' next visible at '+width);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'grade '+grade+' fits at '+width);
      }
      if (grade === 5) {
        await page.setViewportSize({width:1024,height:600});
        await write('あ',0,4);
        await page.waitForFunction(()=>document.querySelector('#question .reading-input').value==='あ');
      }
    }
    const q9 = await start(9);
    const boxes = page.locator('#question .kana-wrap canvas');
    assert.equal(await boxes.count(),2);
    for (const [width,height] of [[1024,600],[1366,768],[390,844],[320,650]]) {
      await page.setViewportSize({width,height});
      await page.evaluate(()=>scrollTo(0,0));
      const a=await boxes.nth(0).boundingBox(), b=await boxes.nth(1).boundingBox();
      assert.ok(a.x > b.x,'first vertical column is on the right');
      assert.ok(Math.abs(a.y-b.y)<2,'both handwriting columns begin at the same height');
      assert.ok(a.width>=70 && b.width>=70,'writing width kept');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' fits');
      const next=await page.locator('#next').boundingBox();
      assert.ok(next.y>=0 && next.y+next.height<=height+1,'next visible at '+width+'×'+height);
      assert.ok(await page.locator('#next').evaluate(button=>{
        const b=button.getBoundingClientRect();
        return button.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
      }));
    }
    await page.setViewportSize({width:1024,height:600});
    await write('あ',0,4);
    await write('い',1,3);
    // Both columns are merged before running the existing recognizer.
    await page.locator('.kana-wrap .kana-tools button').first().click();
    await page.waitForFunction(()=>document.querySelector('#question .reading-input').value==='あい');
    await page.click('#next');
    assert.notEqual(await page.locator('#question').getAttribute('data-question'),q9.id);
    assert.deepEqual(errors,[]);
    console.log('PASS: grades 5–10 real-model handwriting; grades 5–9 two-column input and visible next at narrow and wide sizes');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
