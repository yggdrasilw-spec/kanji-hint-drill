import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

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

function checkPdf(buffer) {
  const text = buffer.toString('latin1');
  const pages = text.match(/\/Type\s*\/Page\b/g);
  assert.equal(pages?.length, 1, 'exactly one page');
  const box = text.match(/\/MediaBox\s*\[\s*0\s+0\s+([.\d]+)\s+([.\d]+)/);
  assert.ok(box, 'PDF media dimensions present');
  assert.ok(Math.abs(Number(box[1]) * 25.4 / 72 - 257) < 1, box[0]);
  assert.ok(Math.abs(Number(box[2]) * 25.4 / 72 - 364) < 1, box[0]);
}

try {
  await page.goto(new URL('kanken5/', root).href);
  await page.getByRole('link', {name:'B4プリント（印刷・PDF）'}).click();
  assert.match(page.url(), /kanken5\/print\.html$/);
  await page.locator('#print:enabled').waitFor();
  assert.equal(await page.locator('.question').count(), 16);
  assert.equal(await page.locator('.response .answer').count(), 0);
  assert.equal(await page.locator('.response .square').count(), 16);
  assert.equal(await page.locator('.response .read-line').count(), 8);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);

  await page.evaluate(() => { window.print = () => { window.printRequested = true; }; });
  await page.getByRole('button', {name:'問題を印刷・PDF保存'}).click();
  assert.equal(await page.evaluate(() => window.printRequested), true);

  for (const set of ['1','2']) {
    await page.locator('#set').selectOption(set);
    for (const side of ['pupil','key']) {
      await page.locator('#side').selectOption(side);
      assert.match(await page.locator('.paper-meta').innerText(), new RegExp('第' + set + '回｜' + (side === 'key' ? '解答' : '問題')));
      const expectedAnswers = side === 'key' ? 24 : 0;
      assert.equal(await page.locator('.response .answer').count(), expectedAnswers);
      assert.equal(await page.locator('.name-line').count(), side === 'key' ? 0 : 1);
      const target = process.env.B4_PDF_DIR ? {path:process.env.B4_PDF_DIR + '/b4-' + set + '-' + side + '.pdf'} : {};
      checkPdf(await page.pdf({...target, preferCSSPageSize:true, displayHeaderFooter:false}));
    }
  }
  await page.locator('#side').selectOption('pupil');
  assert.equal(await page.locator('.response .answer').count(), 0);
  assert.deepEqual(errors, []);
  console.log('5級→B4ページ・印刷ボタン・問題/解答の分離・4種類のJIS B4 PDFを検証済み');
} finally {
  await browser.close();
}
