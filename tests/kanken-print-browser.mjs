import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {grades, gradeInfo} from '../kanken/print-questions.mjs';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); }
catch { playwright = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'); }
const root = new URL(process.env.APP_URL || 'http://127.0.0.1:8897/');
const browser = await playwright.chromium.launch({headless:true, channel:process.env.BROWSER_CHANNEL || 'msedge'});
const page = await browser.newPage({viewport:{width:390,height:840}});
const errors = [];
page.on('pageerror', error => errors.push(error.message));
await page.route('**/*', route => new URL(route.request().url()).origin === root.origin ? route.continue() : route.abort());

function checkPdf(buffer, description) {
  const text = buffer.toString('latin1');
  assert.equal(text.match(/\/Type\s*\/Page\b/g)?.length, 1, description + ': exactly one page');
  const box = text.match(/\/MediaBox\s*\[\s*0\s+0\s+([.\d]+)\s+([.\d]+)/);
  assert.ok(box, description + ': PDF media dimensions present');
  assert.ok(Math.abs(Number(box[1]) * 25.4 / 72 - 257) < 1, description + ' ' + box[0]);
  assert.ok(Math.abs(Number(box[2]) * 25.4 / 72 - 364) < 1, description + ' ' + box[0]);
}

try {
  for (const grade of grades) {
    const {folder, title} = gradeInfo(grade);
    await page.goto(new URL(folder + '/', root).href);
    const link = page.getByRole('link', {name:'B4プリント（印刷・PDF）'});
    await link.click();
    assert.match(page.url(), /kanken\/print\.html\?grade=/);
    assert.equal(new URL(page.url()).searchParams.get('grade'), grade);
    await page.locator('#print:enabled').waitFor();
    assert.match(await page.locator('#print-title').innerText(), new RegExp(title));
    assert.equal(await page.locator('#back').getAttribute('href'), new URL(folder + '/', root).href);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await page.evaluate(() => { window.print = () => { window.printRequested = true; }; });
    await page.getByRole('button', {name:'問題を印刷・PDF保存'}).click();
    assert.equal(await page.evaluate(() => window.printRequested), true);

    let foundDifferentSet = false;
    let firstPrompts;
    for (const set of ['1','2']) {
      await page.locator('#set').selectOption(set);
      for (const side of ['pupil','key']) {
        await page.locator('#side').selectOption(side);
        const key = side === 'key';
        assert.match(await page.locator('.paper-meta').innerText(), new RegExp('第' + set + '回｜' + (key ? '解答' : '問題')));
        assert.equal(await page.locator('.question').count(), 16);
        assert.equal(await page.locator('.response .read-line').count(), key ? 0 : 8);
        assert.equal(await page.locator('.response .answer:not(.square)').count(), key ? 8 : 0);
        assert.equal(await page.locator('.response .square.answer').count(), key ? await page.locator('.response .square').count() : 0);
        assert.equal(await page.locator('.name-line').count(), key ? 0 : 1);
        const prompts = await page.locator('.prompt').allTextContents();
        if (!key && set === '1') firstPrompts = prompts;
        if (!key && set === '2') foundDifferentSet = prompts.every(p=>!firstPrompts.includes(p));
        const desc = 'b4-' + grade + '-' + set + '-' + side;
        const target = process.env.B4_PDF_DIR ? {path:process.env.B4_PDF_DIR + '/' + desc + '.pdf'} : {};
        checkPdf(await page.pdf({...target, preferCSSPageSize:true, displayHeaderFooter:false}), desc);
      }
    }
    assert.ok(foundDifferentSet, grade);
    await page.locator('#side').selectOption('pupil');
    assert.equal(await page.locator('.response .answer').count(), 0);
    console.log(title + ': 2回 × 問題/解答、JIS B4 PDF 4面');
  }
  await page.goto(new URL('kanken5/print.html', root).href);
  await page.waitForURL('**/kanken/print.html?grade=5');
  await page.locator('#print:enabled').waitFor();
  await page.goto(new URL('kanken/print.html?grade=abc', root).href);
  await page.getByText('級を確認してください。', {exact:false}).waitFor();
  assert.equal(await page.locator('#print:enabled').count(), 0);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
