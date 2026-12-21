import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
let playwright;
try { playwright=require(process.env.PLAYWRIGHT_MODULE || 'playwright'); }
catch { playwright=require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'); }

const root = new URL(process.env.APP_URL || 'http://127.0.0.1:8861/kanji-hint-drill/');
const browser = await playwright.chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge',headless:true});
const page = await browser.newPage({viewport:{width:1024,height:600}});
await page.route('https://**',route=>route.abort());
let errors=[];
page.on('pageerror',error=>errors.push(error.message));
try {
  for(const grade of ['10','9','8','7','6','5','4','3','-pre2','2','-pre1']) {
    await page.goto(new URL('kanken'+grade+'/',root).href);
    await page.locator('#home h1').waitFor();
    await page.selectOption('#section',grade==='10'?'sec7-sentence-write':'sentence-writing');
    await page.locator('#start-practice').click();
    const q=page.locator('#question');
    const canvas=q.locator('.friendly-ink-frame canvas').first();
    const guide=canvas.locator('..').locator('.friendly-ink-guide');
    await guide.waitFor();
    for(const [width,height] of [[1024,600],[390,844],[320,650]]) {
      await page.setViewportSize({width,height});
      const a=await canvas.boundingBox(), g=await guide.boundingBox();
      assert.ok(a.width>g.width+12 && g.width>=140, JSON.stringify({grade,width,a,g}));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),grade+' width '+width);
    }
    await page.setViewportSize({width:1024,height:600});
    await canvas.scrollIntoViewIfNeeded();
    const a=await canvas.boundingBox(),g=await guide.boundingBox();
    await page.mouse.move(g.x+g.width*.6,g.y+g.height*.55);
    await page.mouse.down();
    await page.mouse.move(a.x+a.width-3,g.y+g.height*.55,{steps:5});
    await page.mouse.up();
    const ink=canvas.locator('../..').locator('.ink-tools');
    assert.equal(await ink.locator('span').innerText(),'1かく',grade);
    const pixels=await canvas.evaluate((node,inset)=>{
      const start=Math.floor(node.width*inset)+5;
      const sample=node.getContext('2d').getImageData(start,0,node.width-start,node.height);
      return sample.data.some((v,i)=>i%4===3&&v>0);
    },(g.x+g.width-a.x)/a.width);
    assert.ok(pixels,grade+' extra margin must retain ink');
    const other=q.locator('.friendly-ink-frame canvas').nth(1);
    if(await other.count()) assert.equal(await other.locator('../..').locator('.ink-tools span').innerText(),'0かく',grade);
    await ink.getByRole('button',{name:'ひとつ もどす',exact:true}).click();
    assert.equal(await ink.locator('span').innerText(),'0かく',grade);
    console.log('PASS',grade);
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
