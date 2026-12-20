const assert = require('node:assert/strict');
let playwright;
try { playwright = require('playwright'); }
catch { playwright = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'); }

const base = new URL(process.env.APP_URL || 'http://127.0.0.1:8897/');
const version = grade => '20261219-k'+grade+(grade === 6 ? '-4' : '-3');

(async () => {
  const {addPracticeContent} = await import('../kanken/shared/kanken-practice-content.mjs');
  const {expandDedicatedSections} = await import('../kanken/shared/kanken-dedicated-sections.mjs');
  const {expandFinalQuestions} = await import('../kanken/shared/kanken-final-questions.mjs');
  const {expandWritingPools} = await import('../kanken/shared/kanken-writing-pools.mjs');
  const {expandGradePools} = await import('../kanken/shared/kanken-grade-pools.mjs');
  const {expandMockBank} = await import('../kanken/shared/kanken-mock-content.mjs');
  const curriculum = require('../data/curriculum.json');
  const browser = await playwright.chromium.launch({headless:true,channel:'msedge'});
  try {
    for (const grade of [10,9,8,7,6,5]) {
      const page = await browser.newPage({viewport:{width:390,height:844}});
      const requests = [], errors = [];
      page.on('request',request=>requests.push(request.url()));
      page.on('pageerror',error=>errors.push(error.message));
      const rawBank = grade === 10 ? require('../kanken10/data/kanken10-questions.json') :
        require('../kanken'+grade+'/data/questions.json');
      const bank = expandDedicatedSections(expandFinalQuestions(expandWritingPools(expandGradePools(expandMockBank(addPracticeContent(rawBank,curriculum),curriculum),curriculum),curriculum),curriculum),curriculum);
      const byId = new Map(bank.questions.map(q=>[q.id,q]));
      const response = await page.goto(new URL('kanken'+grade+'/?verify='+Date.now(),base).href);
      assert.equal(response.status(),200);
      await page.locator('#home h1').waitFor();
      const mount = page.locator('[data-edu-feedback]');
      assert.equal(await mount.getAttribute('data-edu-version'),version(grade));
      const feedback = mount.locator('button').first();
      await feedback.waitFor();
      assert.ok(!requests.some(url=>/gstatic\.com\/firebasejs|firestore\.googleapis\.com/.test(url)));
      await feedback.click();
      const modal = page.getByRole('dialog').filter({visible:true});
      await modal.waitFor();
      await page.keyboard.press('Escape');
      await modal.waitFor({state:'hidden'});
      await page.evaluate(() => {
        let seed = 17;
        Math.random = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 2**32;
      });
      await page.click('#start-mock');
      const open = async (section,index = 0) => {
        await page.click('#jump');
        const list = page.locator('#jump-list section').nth(section-1).getByRole('button');
        const labels = await list.allTextContents();
        await list.nth(index).click();
        const question = byId.get(await page.locator('#question').getAttribute('data-question'));
        assert.ok(question,grade + ' section '+section);
        return {question,labels};
      };
      const root = page.locator('#question');
      const fit = async () => {
        for (const [width,height] of [[320,700],[390,844],[1024,600]]) {
          await page.setViewportSize({width,height});
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),grade+'級 '+width);
          const actual = await root.locator('canvas, .word-slots button, input.stroke-number').all();
          for (const control of actual) {
            const box = await control.boundingBox();
            assert.ok(box && box.width >= 30 && box.x >= 0 && box.x+box.width <= width+1,
              grade+'級 control '+width);
          }
        }
      };
      const shelf = () => root.locator('.shared-word-choices > div').last().locator('button');
      if (grade >= 9) {
        const {question} = await open(1);
        assert.equal(await root.locator('u').count(),question.items.length);
        assert.equal(await root.locator('.reading-input').count(),question.items.length);
        await fit();
        await open(grade === 10 ? 5 : 3,grade === 10 ? 4 : 1);
        assert.equal(await root.locator('canvas').count(),2);
        assert.equal(await root.locator('.options button').count(),0);
        await fit();
        await open(grade === 10 ? 7 : 8);
        assert.equal(await root.locator('.context-slot').count(),2);
        assert.equal(await root.locator('.writing-board canvas').count(),2);
      }
      if (grade === 8 || grade === 7 || grade === 9) {
        const {labels} = await open({7:8,8:4,9:6}[grade]);
        assert.deepEqual(labels,grade === 7 ? ['1〜3','4〜6','7〜10'] : ['1・2','3・4','5・6','7・8','9・10']);
        assert.equal(await root.locator('.shared-radical').count(),1);
        assert.equal(await root.locator('.radical-name').count(),1);
        await root.locator('.shared-radical img').evaluate(image=>image.decode());
        await fit();
      }
      if (grade <= 7) {
        await open(grade === 7 ? 6 : 7);
        assert.equal(await root.locator('.shared-exam-clue').textContent().then(text=>text.split('・').length),5);
        assert.equal(await root.locator('ruby').count(),0);
        await fit();
      }
      if (grade === 7) {
        const {labels} = await open(4);
        assert.deepEqual(labels,['1〜5','6〜10']);
        assert.equal(await root.locator('input.stroke-number').count(),5);
        await fit();
        await open(10);
        assert.equal(await shelf().count(),5);
      }
      if (grade <= 6) {
        const section = grade === 6 ? 3 : 2;
        await open(section);
        assert.equal(await root.locator('.shared-radical').count(),0);
        const current = await root.locator('.options').first().getByRole('button').allTextContents();
        assert.equal(current.length,10);
        await open(section,1);
        assert.deepEqual(await root.locator('.options').first().getByRole('button').allTextContents(),current);
        if (grade === 5) {
          await open(5);
          assert.match(await root.locator('.prompt').textContent(),/^\p{Script=Han}{2}$/u);
        } else {
          const {question} = await open(8);
          assert.equal(await shelf().count(),10);
          assert.equal(await root.locator('.word-slots button').count(),3);
          const choices = await shelf().allTextContents();
          for (const part of question.items) {
            await shelf().filter({hasText:new RegExp('　'+part.answer+'$')}).click();
          }
          await page.click('#leave-play');
          await page.reload();
          await page.click('#resume-mock');
          assert.deepEqual(await shelf().allTextContents(),choices);
          const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('kanken-drill-v1-grade6')).saved);
          assert.deepEqual(saved.answers[question.id],question.items.map(part=>part.answer));
          await open(8,1);
          assert.deepEqual(await shelf().allTextContents(),choices);
          const {labels} = await open(10);
          assert.deepEqual(labels,['1・2','3・4','5・6','7〜9']);
        }
      }
      await fit();
      assert.deepEqual(errors,[]);
      console.log('PASS '+grade+'級 出題形式・手書き欄・共有候補・フィードバック '+version(grade));
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
