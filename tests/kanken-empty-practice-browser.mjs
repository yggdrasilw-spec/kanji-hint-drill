import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); }
catch { playwright = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'); }

const root = new URL(process.env.APP_URL || 'http://127.0.0.1:8898/');
const browser = await playwright.chromium.launch({channel:'chrome',headless:true});
const reading = 'k8-unit-coverage3-r-6cb9';
const writing = 'k8-unit-coverage3-w-6cb9';
const secondReading = 'k8-unit-coverage3-r-5f79';
const storageKey = 'kanken-drill-v1-grade8';
const noScore = 'ひとりで答えた問題の点数は、まだありません。';
const hint = 'ヒントを見て練習したよ。';
const pending = 'まだ、答えを確認できていない問題があるよ。';

async function practice(items, heading, counts, reviewMarks) {
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  try {
    await page.addInitScript(({storageKey,ids}) => {
      if (localStorage.getItem(storageKey)) return;
      // Seed only the existing retry queue. Questions and answers run through the real UI.
      const weak = Object.fromEntries(ids.map((id,index) => [id,ids.length-index]));
      localStorage.setItem(storageKey,JSON.stringify({version:1,weak,settings:{kanaMode:'keyboard'}}));
    },{storageKey,ids:items.map(({id}) => id)});
    await page.route('**/*',route => {
      const url = new URL(route.request().url());
      // Deterministically exercise the real handwriting-recognition failure path.
      if (url.origin === root.origin && !url.pathname.endsWith('/assets/labels.json')) return route.continue();
      return route.abort();
    });
    await page.goto(new URL('kanken8/',root).href);
    await page.locator('#start-weak').click();
    for (const item of items) {
      const question = page.locator('#question');
      assert.equal(await question.getAttribute('data-question'),item.id);
      if (item.hint) {
        await page.getByRole('button',{name:'ことばの意味',exact:true}).click();
        await page.locator('#practice-word-meaning').getByText(/石油/).waitFor();
      }
      if (item.ink) {
        const canvas = question.locator('canvas').first();
        await canvas.scrollIntoViewIfNeeded();
        const box = await canvas.boundingBox();
        await page.mouse.move(box.x+box.width*.3,box.y+box.height*.3);
        await page.mouse.down();
        await page.mouse.move(box.x+box.width*.7,box.y+box.height*.7,{steps:5});
        await page.mouse.up();
      } else {
        await question.locator('input').fill(item.answer);
      }
      await page.locator('#check').click();
      if (item.hint) await page.locator('#feedback').getByText('○ ばっちり！').waitFor();
      await page.locator('#next').click();
    }
    await page.locator('#result').waitFor();
    const score = page.locator('#result-score');
    const check = async () => {
      assert.match(await score.innerText(),heading);
      assert.doesNotMatch(await score.innerText(),/0 \/ 0点/);
      const marks = await page.locator('#review details > summary').allTextContents();
      assert.deepEqual(marks.map(mark => mark.split('　').at(-1)),reviewMarks);
      assert.equal(await score.evaluate(el=>el.scrollWidth<=el.clientWidth),true);
    };
    await check();
    const saved = await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);
    const {lastResult,assessmentsV1,history} = saved;
    assert.deepEqual(history,[]);
    assert.equal(lastResult.assessmentMode,'practice');
    assert.equal(lastResult.score,counts.reading?.correct || 0);
    assert.equal(lastResult.sections.reduce((sum,row)=>sum+row.possible,0),(counts.reading?.correct || 0)+(counts.reading?.wrong || 0));
    assert.equal(lastResult.pending,counts['sentence-writing']?.pending || 0);
    assert.deepEqual(assessmentsV1.practice,counts);
    await page.reload();
    await page.locator('#last-result').click();
    await check();
    console.log('390px',await score.innerText());
  } finally {
    await page.close();
  }
}

const assisted = {id:reading,answer:'ゆでん',hint:true};
const unconfirmed = {id:writing,ink:true};
const tally = (correct,wrong,assisted,pending) => ({correct,wrong,blank:0,pending,assisted});

try {
  await practice([assisted],new RegExp(hint+noScore),{reading:tally(0,0,1,0)},['○']);
  await practice([unconfirmed],new RegExp(pending+noScore),{'sentence-writing':tally(0,0,0,1)},['ようかくにん']);
  await practice([assisted,unconfirmed],new RegExp(hint+pending+noScore),
    {reading:tally(0,0,1,0),'sentence-writing':tally(0,0,0,1)},['○','ようかくにん']);
  await practice([assisted,{id:secondReading,answer:'やく'},unconfirmed],/1 \/ 1点/,
    {reading:tally(1,0,1,0),'sentence-writing':tally(0,0,0,1)},['○','○','ようかくにん']);
  await practice([{id:reading,answer:'あぶらだ'}],/0 \/ 1点/,{reading:tally(0,1,0,0)},['×']);
} finally {
  await browser.close();
}
