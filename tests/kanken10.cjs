const assert = require('node:assert/strict');
let playwright;
try { playwright = require('playwright'); }
catch { playwright = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'); }
const bank = require('../kanken10/data/kanken10-questions.json');
const {glyphs} = require('../data/curriculum.json');
const kana = require('../data/kana.json').glyphs;
const base = new URL(process.env.APP_URL || 'http://127.0.0.1:8897/');
const site = new URL('kanji-hint-drill/',base);
const key = 'kanken-drill-v1-grade10';
const byId = new Map(bank.questions.map(q => [q.id,q]));

async function draw(page,char,remove = false) {
  const points = await page.evaluate(async ({url,paths}) => {
    const {referenceStrokes} = await import(url);
    return referenceStrokes(paths);
  },{url:new URL('shared/kanjivg-view.mjs',site).href,paths:glyphs[char].paths});
  const canvas = page.locator('#question canvas').first();
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  for (const stroke of remove ? points.slice(0,-1) : points) {
    const move = point => page.mouse.move(box.x + point.x / 109 * box.width,box.y + point.y / 109 * box.height);
    await move(stroke[0]);
    await page.mouse.down();
    for (const point of stroke.slice(1)) await move(point);
    await page.mouse.up();
  }
}

async function drawReading(page,reading,part = 0) {
  const strokes = await page.evaluate(async ({url,paths}) => {
    const {referenceStrokes} = await import(url);
    return paths.map(referenceStrokes);
  },{url:new URL('shared/kanjivg-view.mjs',site).href,paths:[...reading].map(char => kana[char].paths)});
  const canvas = page.locator('#question .kana-writing canvas').nth(part);
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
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
  const browser = await playwright.chromium.launch({headless:true,channel:'msedge'});
  try {
    const context = await browser.newContext({viewport:{width:1366,height:768}});
    await context.route(site.href + '**', async route => {
      // Mount the existing local server underneath a Pages-style repository path.
      const relative = route.request().url().slice(site.href.length);
      await route.fulfill({response:await route.fetch({url:new URL(relative,base).href})});
    });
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
        const groups = await page.locator('#question .options').all();
        for (const [i,part] of (q.pair || [q]).entries()) {
          await groups[i].getByRole('button',{name:String(part.answer),exact:true}).click();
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
    assert.equal(first.answer,'いち');
    await fit(page);
    await page.setViewportSize({width:1024,height:600});
    const nextButton = await page.locator('#next').boundingBox();
    assert.ok(nextButton.y+nextButton.height <= 600,'模試の「つぎへ」は1024×600の初期画面に収まる');
    assert.equal(await page.locator('#question .prompt').evaluate(node => getComputedStyle(node).writingMode),'vertical-rl');
    assert.equal(await page.locator('#question .options').count(),0);
    await drawReading(page,first.answer);
    await page.getByRole('button',{name:'まとめて よみとる'}).click();
    await page.waitForFunction(answer => document.querySelector('#question .reading-input').value === answer,first.answer);
    await page.click('#toggle-clock');
    assert.ok(await page.locator('#timer').isHidden());
    await page.click('#toggle-timer');
    await page.click('#leave-play');
    await page.reload();
    await page.click('#resume-mock');
    assert.equal(await page.locator('#question .reading-input').inputValue(),first.answer);
    assert.equal(await page.locator('#question .kana-writing .ink-tools span').textContent(),'4かく');
    await page.click('#jump');
    assert.equal(await page.locator('#jump-list button').count(),77);
    await page.locator('#jump-list button').nth(12).click();
    await page.setViewportSize({width:1024,height:600});
    await drawReading(page,'きゅう');
    await page.getByRole('button',{name:'まとめて よみとる'}).click();
    await page.waitForFunction(() => document.querySelector('#question .reading-input').value === 'きゅう');
    await page.click('#jump');
    await page.locator('#jump-list button').nth(32).click();
    assert.equal(await page.locator('#question .kana-writing canvas').count(),2);
    await fit(page);
    await drawReading(page,'みず',1);
    await page.click('#jump');
    await page.locator('#jump-list button').last().click();
    assert.match(await page.locator('#play-title').innerText(),/だいもん 7/);
    await draw(page,byId.get(await page.locator('#question').getAttribute('data-question')).answer);
    await page.click('#jump');
    await page.locator('#jump-list button').first().click();
    // Traverse all sections and ensure that blanks do not block navigation.
    for (let i = 0; i < 76; i++) await page.click('#next');
    await page.click('#submit');
    await page.click('#confirm-ok');
    await page.locator('#result-title').waitFor();
    assert.match(await page.locator('#result-score').innerText(),/[68] \/ 150てん/);
    assert.equal(await page.locator('#review details').count(),77);
    await page.locator('#review details').last().locator('summary').click();
    assert.equal(await page.locator('#review details').last().locator('.review-images canvas').count(),1);
    await page.reload();
    const saved = await page.evaluate(k => JSON.parse(localStorage.getItem(k)),key);
    assert.equal(saved.history.length,1);
    assert.equal(saved.saved,null);
    assert.equal(saved.lastResult.rows.length,77);
    assert.deepEqual(saved.lastResult.rows[32].answer,[null,'みず']);
    assert.equal(await page.evaluate(() => localStorage.getItem('kanji-hint-drill-v1')),rootKey);
    assert.deepEqual(errors,[]);
    console.log('PASS: Pages subpath, existing model, seven practice sections, vertical multi-kana mock reading, four viewport sizes, mock navigation, timers, resume and saved history');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

