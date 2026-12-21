const assert = require('node:assert/strict');
let playwright;
try { playwright = require('playwright'); }
catch { playwright = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'); }
const bank = require('../kanken10/data/kanken10-questions.json');
const curriculum = require('../data/curriculum.json');
const {glyphs} = curriculum;
const kana = require('../data/kana.json').glyphs;
const base = new URL(process.env.APP_URL || 'http://127.0.0.1:8897/');
const site = new URL('kanji-hint-drill/',base);
const key = 'kanken-drill-v1-grade10';

async function draw(page,answer,remove = false) {
  for (const [index,char] of [...answer].entries()) {
    const paths = glyphs[char]?.paths;
    assert.ok(paths,'missing reference for '+char+' in '+answer);
    const points = await page.evaluate(async ({url,paths}) => {
      const {referenceStrokes} = await import(url);
      return referenceStrokes(paths);
    },{url:new URL('shared/kanjivg-view.mjs',site).href,paths});
    const canvas = page.locator('#question canvas').nth(index);
    await canvas.scrollIntoViewIfNeeded();
    const guide = canvas.locator('..').locator('.friendly-ink-guide');
    const box = await (await guide.count() ? guide : canvas).boundingBox();
    const strokes = remove && index === 0 ? points.slice(0,-1) : points;
    for (const stroke of strokes) {
      const move = point => page.mouse.move(box.x + point.x / 109 * box.width,box.y + point.y / 109 * box.height);
      await move(stroke[0]);
      await page.mouse.down();
      for (const point of stroke.slice(1)) await move(point);
      await page.mouse.up();
    }
  }
}

async function drawReading(page,reading,part = 0) {
  const strokes = await page.evaluate(async ({url,paths}) => {
    const {referenceStrokes} = await import(url);
    return paths.map(referenceStrokes);
  },{url:new URL('shared/kanjivg-view.mjs',site).href,paths:[...reading].map(char => kana[char].paths)});
  const canvas = page.locator('#question .kana-writing canvas').nth(part);
  await canvas.scrollIntoViewIfNeeded();
  const guide = canvas.locator('..').locator('.friendly-ink-guide');
  const box = await (await guide.count() ? guide : canvas).boundingBox();
  for (const [index,character] of strokes.entries()) {
    for (const stroke of character) {
      const move = point => page.mouse.move(box.x + point.x / 109 * box.width,
        box.y + (index + point.y / 109) / 3 * box.height);
      await move(stroke[0]);
      await page.mouse.down();
      for (const point of stroke.slice(1)) await move(point);
      await page.mouse.up();
    }
  }
}

async function load(page,suffix = 'kanken10/') {
  await page.goto(new URL(suffix,site).href);
  if (suffix) await page.locator('#home h1').waitFor();
}

async function fit(page) {
  for (const [width,height] of [[1366,768],[1024,600],[768,1024],[390,844]]) {
    await page.setViewportSize({width,height});
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),width + 'px');
    for (const locator of await page.locator('main button:visible').all()) {
      const b = await locator.boundingBox();
      if (b) assert.ok(b.x >= 0 && b.x + b.width <= width + 1);
    }
  }
}

(async () => {
  const {addPracticeContent} = await import('../kanken/shared/kanken-practice-content.mjs');
  const {expandGradePools} = await import('../kanken/shared/kanken-grade-pools.mjs');
  const {expandFinalQuestions} = await import('../kanken/shared/kanken-final-questions.mjs');
  const {expandWritingPools} = await import('../kanken/shared/kanken-writing-pools.mjs');
  const {expandDedicatedSections} = await import('../kanken/shared/kanken-dedicated-sections.mjs');
  const {expandMockBank} = await import('../kanken/shared/kanken-mock-content.mjs');
  const source = {...bank,questions:[...bank.questions,
    ...require('../kanken10/data/whole-practice.json'),...require('../kanken10/data/unit-practice.json')]};
  let testBank = addPracticeContent(source,curriculum);
  for (const expand of [expandMockBank,expandGradePools,expandWritingPools,expandFinalQuestions,expandDedicatedSections]) {
    testBank = expand(testBank,curriculum);
  }
  const allQuestions = testBank.questions;
  const byId = new Map(allQuestions.map(q => [q.id,q]));
  const browser = await playwright.chromium.launch({headless:true,channel:process.env.KANKEN_TEST_BROWSER || 'msedge'});
  try {
    const context = await browser.newContext({viewport:{width:1366,height:768}});
    await context.route(site.href + '**', async route => {
      // Mount the existing local server underneath a Pages-style repository path.
      const relative = route.request().url().slice(site.href.length);
      await route.fulfill({response:await route.fetch({url:new URL(relative,base).href})});
    });
    // This local regression does not exercise Firebase or optional external typography.
    await context.route('https://yggdrasilw-spec.github.io/sonohoka/edu-feedback/v1/feedback.mjs*',
      route => route.fulfill({contentType:'text/javascript',body:''}));
    await context.route('https://fonts.googleapis.com/**',
      route => route.fulfill({contentType:'text/css',body:''}));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror',error => errors.push(error.message));
    page.on('response',response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
    page.on('requestfailed',request => errors.push(request.failure()?.errorText + ' ' + request.url()));
    await load(page,'');
    await page.waitForFunction(() => /使えます/.test(document.getElementById('modelStatus').textContent));
    const rootKey = await page.evaluate(() => localStorage.getItem('kanji-hint-drill-v1'));
    await load(page);
    await fit(page);
    for (const section of bank.sections) {
      // Restrict only these two practice pools for repeatable real-model checks.
      if (section.module === 'handwriting') {
        const practice = bank.questions.filter(q => q.sectionId !== section.id || q.answer === '木');
        await page.route('**/kanken10-questions.json*',route => route.fulfill({json:{...bank,questions:practice}}));
        await load(page);
        await page.locator('#count').evaluate(select => select.add(new Option('1もん','1')));
        await page.selectOption('#count','1');
        // Keep the controlled 木 sample ahead of the added practice examples.
        await page.evaluate(() => {Math.random = () => .999999;});
      }
      await page.selectOption('#section',section.id);
      await page.click('#start-practice');
      const id = await page.locator('#question').getAttribute('data-question');
      const q = byId.get(id);
      if (q.type === 'handwriting') {
        await fit(page);
        await page.click('#open-settings');
        await page.locator('[data-setting=vertical]').check();
        await page.locator('[data-setting=left]').check();
        await page.locator('#settings button.primary').click();
        await fit(page);
        await draw(page,q.answer);
      } else {
        if (q.subtype === 'which-stroke') {
          assert.equal(await page.locator('.highlight-stroke').count(),1);
          assert.equal(await page.locator('.highlight-stroke').getAttribute('d'),glyphs[q.char].paths[q.highlightStroke - 1]);
        }
        const groups = await page.locator('#question .problem-part').all();
        for (const [i,part] of (q.items || q.pair || [q]).entries()) {
          const field = groups[i].locator('input:visible');
          if (await field.count()) await field.first().fill(String(part.answer));
          else await groups[i].getByRole('button',{name:String(part.answer),exact:true}).click();
        }
      }
      await page.click('#check');
      await page.waitForFunction(() => document.querySelector('#feedback').textContent.includes('ばっちり') ||
        document.querySelector('#feedback').textContent.includes('こたえ') || /△|×/.test(document.querySelector('#feedback').textContent));
      assert.match(await page.locator('#feedback').innerText(),/○ ばっちり！/,q.id);
      if (q.type === 'handwriting') {
        await page.click('#next');
        await page.getByRole('button',{name:'ホームへ',exact:true}).click();
        await page.selectOption('#section',section.id);
        await page.click('#start-practice');
        await draw(page,q.answer,true);
        await page.click('#check');
        await page.waitForFunction(() => /△|×/.test(document.querySelector('#feedback').textContent));
        assert.ok(await page.locator('#feedback svg').count() > 0);
        await page.unroute('**/kanken10-questions.json*');
      }
      await load(page);
    }
    await page.evaluate(() => { Math.random = () => .999999; });
    await page.click('#start-mock');
    assert.match(await page.locator('#timer').innerText(),/40:00|39:59/);
    const first = byId.get(await page.locator('#question').getAttribute('data-question'));
    assert.equal(first.items.length,4);
    const firstAnswer = first.items[0].answer;
    await fit(page);
    await page.setViewportSize({width:1024,height:600});
    const nextButton = await page.locator('#next').boundingBox();
    assert.ok(nextButton.y+nextButton.height <= 600,'模試の「つぎへ」は1024×600の初期画面に収まる');
    assert.equal(await page.locator('#question .context-prompt').evaluate(node => getComputedStyle(node).writingMode),'vertical-rl');
    assert.equal(await page.locator('#question .options').count(),0);
    await drawReading(page,firstAnswer);
    await page.getByRole('button',{name:'まとめて よみとる'}).first().click();
    await page.waitForFunction(answer => document.querySelector('#question .reading-input').value === answer,firstAnswer);
    const prompt = await page.locator('#question .context-prompt').innerText();
    assert.equal(await page.locator('#question .reading-input:visible').count(),1);
    await page.getByRole('button',{name:'つぎの よみ',exact:true}).click();
    assert.equal(await page.locator('[data-reading-slot][aria-current="true"]').getAttribute('data-reading-slot'),'1');
    assert.equal(await page.locator('#question .reading-input:visible').inputValue(),'');
    assert.equal(await page.locator('#question .context-prompt').innerText(),prompt);
    await page.getByRole('button',{name:'ひとつ まえ',exact:true}).click();
    assert.equal(await page.locator('#question .reading-input:visible').inputValue(),firstAnswer);
    for (const [width,height] of [[1024,600],[390,844],[320,650]]) {
      await page.setViewportSize({width,height});
      await page.evaluate(()=>scrollTo(0,0));
      const promptBox = await page.locator('#question .context-prompt').boundingBox();
      const activeInput = await page.locator('#question .reading-input:visible').boundingBox();
      assert.ok(promptBox.y >= 0 && promptBox.y + promptBox.height <= height + 1, 'prompt fits '+width);
      assert.ok(activeInput.y >= 0 && activeInput.y + activeInput.height <= height + 1, 'answer fits '+width);
    }
    await page.setViewportSize({width:1024,height:600});
    await page.click('#toggle-clock');
    assert.ok(await page.locator('#timer').isHidden());
    await page.click('#toggle-timer');
    await page.click('#leave-play');
    await page.reload();
    await page.click('#resume-mock');
    assert.equal(await page.locator('#question .reading-input').first().inputValue(),firstAnswer);
    assert.equal(await page.locator('#question .kana-writing .ink-tools span').first().textContent(),
      [...firstAnswer].reduce((total,char)=>total+kana[char].paths.length,0)+'かく');
    await page.click('#jump');
    const count = bank.sections.reduce((total,section)=>total+(section.examSizes?.length ?? section.mockCount),0);
    assert.equal(await page.locator('#jump-list button').count(),count);
    await page.locator('#jump-list section').nth(2).getByRole('button').first().click();
    const pair = byId.get(await page.locator('#question').getAttribute('data-question'));
    assert.equal(await page.locator('#question .kana-writing canvas').count(),2);
    await fit(page);
    await drawReading(page,pair.pair[1].answer,1);
    await page.click('#jump');
    await page.locator('#jump-list button').last().click();
    assert.match(await page.locator('#play-title').innerText(),/だいもん 7/);
    const last = byId.get(await page.locator('#question').getAttribute('data-question'));
    const [origin,destination] = await page.locator('.friendly-ink-frame canvas').all();
    await origin.scrollIntoViewIfNeeded();
    const po = await origin.boundingBox(), pd = await destination.boundingBox();
    await page.mouse.move(po.x + po.width / 2,po.y + po.height / 2);
    await page.mouse.down();
    await page.mouse.move(pd.x + pd.width / 2,pd.y + pd.height / 2,{steps:8});
    await page.mouse.up();
    assert.equal(await origin.locator('../..').locator('.ink-tools span').innerText(),'1かく');
    assert.equal(await destination.locator('../..').locator('.ink-tools span').innerText(),'0かく');
    await origin.locator('../..').getByRole('button',{name:'ひとつ もどす',exact:true}).click();
    await draw(page,last.items[0].answer);
    await page.click('#jump');
    await page.locator('#jump-list button').first().click();
    // Traverse all sections and ensure that blanks do not block navigation.
    for (let i = 0; i < count-1; i++) await page.click('#next');
    await page.click('#submit');
    await page.click('#confirm-ok');
    await page.locator('#result-title').waitFor();
    assert.match(await page.locator('#result-score').innerText(),/6 \/ 150てん/);
    assert.equal(await page.locator('#review details').count(),count);
    await page.locator('#review details').last().locator('summary').click();
    assert.equal(await page.locator('#review details').last().locator('.review-images canvas').count(),last.items.length);
    await page.reload();
    const saved = await page.evaluate(k => JSON.parse(localStorage.getItem(k)),key);
    assert.equal(saved.history.length,1);
    assert.equal(saved.saved,null);
    assert.equal(saved.lastResult.rows.length,count);
    assert.deepEqual(saved.lastResult.rows.find(row=>row.id===pair.id).answer,[null,pair.pair[1].answer]);
    assert.equal(await page.evaluate(() => localStorage.getItem('kanji-hint-drill-v1')),rootKey);
    assert.deepEqual(errors,[]);
    console.log('PASS: Pages subpath, existing model, seven practice sections, vertical multi-kana mock reading, four viewport sizes, mock navigation, timers, resume and saved history');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

