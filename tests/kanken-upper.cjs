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
  const {addPracticeContent} = await import('../kanken/shared/kanken-practice-content.mjs');
  const {expandDedicatedSections} = await import('../kanken/shared/kanken-dedicated-sections.mjs');
  const {expandFinalQuestions} = await import('../kanken/shared/kanken-final-questions.mjs');
  const {expandWritingPools} = await import('../kanken/shared/kanken-writing-pools.mjs');
  const {expandGradePools} = await import('../kanken/shared/kanken-grade-pools.mjs');
  const {expandMockBank} = await import('../kanken/shared/kanken-mock-content.mjs');
  const curriculum = require('../data/curriculum.json');
  const browser = await playwright.chromium.launch({headless:true,channel:'msedge'});
  try {
    const page = await browser.newPage({viewport:{width:1024,height:600}});
    const errors = [];
    page.on('pageerror',error => errors.push(error.message));
    for (const grade of [9,8,7,6,5]) {
      const rawBank = require('../kanken'+grade+'/data/questions.json');
      const bank = expandDedicatedSections(expandFinalQuestions(expandWritingPools(expandGradePools(expandMockBank(addPracticeContent(rawBank,curriculum),curriculum),curriculum),curriculum),curriculum),curriculum);
      const byId = new Map(bank.questions.map(q=>[q.id,q]));
      const url = new URL('kanken'+grade+'/',base).href;
      await page.goto(url);
      await page.locator('#home h1').waitFor();
      assert.match(await page.locator('#grade-scope').innerText(),new RegExp(String(bank.targetCount)));
      assert.match(await page.locator('#mock-details').innerText(),new RegExp(String(bank.maxScore)));
      assert.equal(await page.locator('#exam-outline li').count(),bank.sections.filter(s=>s.mockCount).length);
      await page.setViewportSize({width:390,height:844});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
      await page.setViewportSize({width:1024,height:600});
      await page.evaluate(() => {
        let seed = 17;
        Math.random = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 2**32;
      });
      await page.click('#start-mock');
      const first = byId.get(await page.locator('#question').getAttribute('data-question'));
      const firstAnswer = first.items?.[0].answer ?? first.answer;
      await page.locator('#question .reading-input').first().fill(firstAnswer);
      await page.click('#jump');
      const slots = bank.sections.filter(s=>s.mockCount).reduce((sum,s)=>sum+(s.examSizes?.length ?? s.mockCount),0);
      assert.equal(await page.locator('#jump-list button').count(),slots);
      if (grade === 9) {
        const section = page.locator('#jump-list section').filter({hasText:'同じなかまの漢字'});
        assert.deepEqual(await section.getByRole('button').allTextContents(),['1・2','3・4','5・6','7・8','9・10']);
        await section.getByRole('button').first().click();
        const question = byId.get(await page.locator('#question').getAttribute('data-question'));
        const clue = page.locator('#question .shared-radical');
        const {hints,labels} = await import('../kanken/shared/radical-hints/index.mjs');
        assert.equal(await clue.textContent(),labels[hints[question.id]]);
        const image = clue.locator('img');
        await image.evaluate(node=>node.decode());
        assert.match(await image.getAttribute('src'),new RegExp('/'+hints[question.id]+'[.]svg$'));
        const canvases = page.locator('#question canvas');
        assert.equal(await canvases.count(),2);
        for (const [width,height] of [[320,700],[1024,600]]) {
          await page.setViewportSize({width,height});
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          const first = await canvases.first().boundingBox();
          const second = await canvases.last().boundingBox();
          assert.ok(first.x > second.x + second.width);
          assert.equal(first.y,second.y);
        }
        await canvases.first().click();
        await page.click('#leave-play');
        await page.reload();
        await page.click('#resume-mock');
        assert.equal(await page.locator('#question').getAttribute('data-question'),question.id);
        const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('kanken-drill-v1-grade9')).saved);
        assert.ok(saved.answers[question.id][0][0].length > 0);
        assert.ok(saved.answers[question.id][1] == null);
        await page.locator('#question .ink-tools button').first().click();
        await page.click('#jump');
      }
      await page.locator('#jump-list button').last().click();
      await page.click('#leave-play');
      await page.reload();
      await page.click('#resume-mock');
      await page.click('#jump');
      await page.locator('#jump-list button').first().click();
      assert.equal(await page.locator('#question .reading-input').first().inputValue(),firstAnswer);
      await page.click('#submit');
      await page.click('#confirm-ok');
      await page.locator('#result-title').waitFor();
      assert.match(await page.locator('#result-score').innerText(),new RegExp('1 / '+bank.maxScore+'てん'));
      const result = await page.evaluate(grade => JSON.parse(localStorage.getItem('kanken-drill-v1-grade'+grade)).lastResult,grade);
      assert.equal(result.rows[0].marks[0].status,'correct');
      assert.ok(result.rows.slice(1).flatMap(row=>row.marks).every(mark=>mark.status==='blank'));
      await page.click('#result-home');
      if (grade === 7 || grade === 6) {
        const example = grade === 7 ? bank.questions.find(q => q.cue?.endsWith('最低')) :
          bank.questions.find(q => q.sectionId === 'relations' && q.retired && q.sampleGroup === '類義語');
        await page.click('#start-mock');
        await page.click('#leave-play');
        await page.evaluate(({grade,example}) => {
          const key = 'kanken-drill-v1-grade'+grade;
          const state = JSON.parse(localStorage.getItem(key));
          const saved = state.saved;
          saved.reviewRevision = 2;
          saved.examRevision = 1;
          saved.ids[0] = example.id;
          saved.choices[example.id] = [null];
          saved.answers[example.id] = [[[{x:12,y:15}]]];
          localStorage.setItem(key,JSON.stringify(state));
        },{grade,example});
        await page.reload();
        await page.click('#resume-mock');
        const shown = byId.get(await page.locator('#question').getAttribute('data-question'));
        const saved = await page.evaluate(grade => JSON.parse(localStorage.getItem('kanken-drill-v1-grade'+grade)).saved,grade);
        assert.equal(saved.answers[example.id],undefined);
        if (grade === 7) {
          assert.equal(shown.id,example.id);
          assert.equal(await page.locator('#question .prompt').last().textContent(),'最□こう');
        } else {
          assert.notEqual(shown.id,example.id);
          assert.equal(shown.sampleGroup,'類義語');
        }
        await page.click('#leave-play');
      }
      if (grade === 9) {
        await page.selectOption('#mock-format','stroke-ending');
        assert.match(await page.locator('#exam-outline li').nth(3).textContent(),/とめ・はね/);
        await page.click('#start-mock');
        await page.click('#jump');
        await page.locator('#jump-list section').nth(3).getByRole('button').first().click();
        const ending = byId.get(await page.locator('#question').getAttribute('data-question'));
        assert.equal(ending.type,'exam-ink');
        assert.equal(await page.locator('#question .exam-ink-guide circle').count(),1);
        const canvas = page.locator('#question canvas');
        await canvas.click();
        await page.click('#leave-play');
        await page.reload();
        await page.click('#resume-mock');
        assert.equal(await page.locator('#question').getAttribute('data-question'),ending.id);
        await page.click('#submit');
        await page.click('#confirm-ok');
        await page.locator('#result-title').waitFor();
        assert.match(await page.locator('#result-score').innerText(),/0 \/ 150.*要確認 1問/);
        await page.locator('#review details').filter({hasText:'だいもん 4 ・ 1'}).locator('summary').click();
        await page.locator('#review select').selectOption('yes');
        assert.match(await page.locator('#result-score').innerText(),/1 \/ 150/);
        await page.click('#result-home');
        await page.click('#open-settings');
        await page.selectOption('#kana-mode','keyboard');
        await page.locator('#settings button.primary').click();
      }
      const section = grade === 9 ? 'kana-fill' : grade === 8 ? 'okurigana' : grade === 7 ? 'stroke-pair' : grade === 6 ? 'radical-pair' : 'compound';
      await page.selectOption('#section',section);
      await page.click('#start-practice');
      const question = byId.get(await page.locator('#question').getAttribute('data-question'));
      for (const [width,height] of [[320,700],[390,844],[768,1024],[1024,600]]) {
        await page.setViewportSize({width,height});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),grade + '級 ' + width);
      }
      if (grade === 9) {
        if (question.subtype === 'one-kana-fill') {
          await page.locator('#question .options').getByRole('button',{name:question.answer,exact:true}).click();
        } else {
          await page.locator('#question .reading-input').fill(question.answer);
        }
      }
      if (grade === 8) {
        await ink(page,page.locator('#question canvas'),question.answer);
        await page.locator('#question').getByRole('textbox',{name:'送り仮名',exact:true}).fill(question.kanaTail);
      }
      if (grade === 7) {
        for (const [i,part] of question.items.entries()) {
          await page.locator('#question .problem-part').nth(i).getByRole('button',{name:String(part.answer),exact:true}).click();
        }
      }
      if (grade === 6) {
        const [name,shape] = question.items;
        await page.locator('#question .problem-part').first().getByRole('button',{name:name.answer,exact:true}).click();
        const samples = await page.evaluate(async ({paths,url}) => {
          const {referenceStrokes} = await import(url);
          return referenceStrokes(paths);
        },{url:new URL('shared/kanjivg-view.mjs',base).href,paths:shape.indices.map(i=>glyphs[shape.char].paths[i-1])});
        const canvas = page.locator('#question canvas');
        const box = await canvas.boundingBox();
        for (const stroke of samples) {
          const move = p => page.mouse.move(box.x+p.x*box.width/109,box.y+p.y*box.height/109);
          await move(stroke[0]);
          await page.mouse.down();
          for (const point of stroke.slice(1)) await move(point);
          await page.mouse.up();
        }
      }
      if (grade === 5) {
        for (const [i,char] of [...question.answer].entries()) {
          if (question.examGroup) await page.locator('#question .options').last().getByRole('button',{name:new RegExp(char+'$')}).click();
          else await page.locator('#question .options').nth(i).getByRole('button',{name:char,exact:true}).click();
        }
      }
      await page.click('#check');
      await page.locator('#feedback > p').first().waitFor();
      const verdict = await page.locator('#feedback').innerText();
      assert.match(verdict,grade === 8 ? /○|△/ : /○ ばっちり！/,question.id + ' ' + verdict);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS: all five grade entry points, official mock counts and scores, saved attempts, fill, okurigana handwriting, paired strokes, radical selection and two-character construction');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
