const assert = require('node:assert/strict');
let playwright;
try { playwright = require('playwright'); }
catch { playwright = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'); }
const base = new URL(process.env.APP_URL || 'http://127.0.0.1:8897/');
const {glyphs} = require('../data/curriculum.json');

async function ink(page,canvas,char) {
  const points = await page.evaluate(async ({paths,url}) => {
    const {referenceStrokes} = await import(url);
    return referenceStrokes(paths);
  },{url:new URL('shared/kanjivg-view.mjs',base).href,paths:glyphs[char].paths});
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  for (const stroke of points) {
    const move = p => page.mouse.move(box.x+p.x*box.width/109,box.y+p.y*box.height/109);
    await move(stroke[0]);
    await page.mouse.down();
    for (const p of stroke.slice(1)) await move(p);
    await page.mouse.up();
  }
}

(async()=>{
  const browser = await playwright.chromium.launch({headless:true,channel:'msedge'});
  try {
    const page = await browser.newPage({viewport:{width:1024,height:600}});
    const errors = [];
    page.on('pageerror',error => errors.push(error.message));
    for (const grade of [9,8,7,6,5]) {
      const bank = require('../kanken'+grade+'/data/questions.json');
      const byId = new Map(bank.questions.map(q=>[q.id,q]));
      const url = new URL('kanken'+grade+'/',base).href;
      await page.goto(url);
      await page.locator('#home h1').waitFor();
      assert.match(await page.locator('#grade-scope').innerText(),new RegExp(String(bank.targetCount)));
      assert.match(await page.locator('#mock-details').innerText(),new RegExp(String(bank.maxScore)));
      assert.equal(await page.locator('#exam-outline li').count(),bank.sections.length);
      await page.setViewportSize({width:390,height:844});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
      await page.setViewportSize({width:1024,height:600});
      await page.click('#start-mock');
      const first = byId.get(await page.locator('#question').getAttribute('data-question'));
      await page.locator('#question .reading-input').fill(first.answer);
      await page.click('#jump');
      const slots = bank.sections.filter(s=>s.mockCount).reduce((sum,s)=>sum+s.mockCount,0);
      assert.equal(await page.locator('#jump-list button').count(),slots);
      await page.locator('#jump-list button').last().click();
      await page.click('#leave-play');
      await page.reload();
      await page.click('#resume-mock');
      await page.click('#jump');
      await page.locator('#jump-list button').first().click();
      assert.equal(await page.locator('#question .reading-input').inputValue(),first.answer);
      await page.click('#submit');
      await page.click('#confirm-ok');
      await page.locator('#result-title').waitFor();
      assert.match(await page.locator('#result-score').innerText(),new RegExp('1 / '+bank.maxScore+'てん'));
      const result = await page.evaluate(grade => JSON.parse(localStorage.getItem('kanken-drill-v1-grade'+grade)).lastResult,grade);
      assert.equal(result.rows[0].marks[0].status,'correct');
      assert.ok(result.rows.slice(1).flatMap(row=>row.marks).every(mark=>mark.status==='blank'));
      await page.click('#result-home');
      const section = grade === 9 ? 'kana-fill' : grade === 8 ? 'okurigana' : grade === 7 ? 'stroke-pair' : grade === 6 ? 'radical-pair' : 'compound';
      await page.selectOption('#section',section);
      await page.click('#start-practice');
      const question = byId.get(await page.locator('#question').getAttribute('data-question'));
      for (const [width,height] of [[320,700],[390,844],[768,1024],[1024,600]]) {
        await page.setViewportSize({width,height});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),grade + '級 ' + width);
      }
      if (grade === 9) await page.locator('#question .reading-input').fill(question.answer);
      if (grade === 8) {
        await ink(page,page.locator('#question canvas'),question.answer);
        await page.locator('#question').getByRole('textbox',{name:'送り仮名',exact:true}).fill(question.kanaTail);
      }
      if (grade === 7 || grade === 6) {
        for (const [i,part] of question.items.entries()) {
          await page.locator('#question .problem-part').nth(i).getByRole('button',{name:String(part.answer),exact:true}).click();
        }
      }
      if (grade === 5) {
        for (const [i,char] of [...question.answer].entries()) {
          await page.locator('#question .options').nth(i).getByRole('button',{name:char,exact:true}).click();
        }
      }
      await page.click('#check');
      await page.locator('#feedback p').waitFor();
      const verdict = await page.locator('#feedback').innerText();
      assert.match(verdict,grade === 8 ? /○|△/ : /○ ばっちり！/,question.id + ' ' + verdict);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS: all five grade entry points, official mock counts and scores, saved attempts, fill, okurigana handwriting, paired strokes, radical selection and two-character construction');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
